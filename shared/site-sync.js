/* 三个分类入口共用的同步状态、本人登录与首次迁入预览。 */
(function (root) {
  'use strict';
  const M = root.XiaoyaSyncModel;
  const names = { profile: '宝宝档案', growth: '成长记录 · 毛老师版', health: '卫健委观察记录', vision: '视力检查记录', english: '英语记录' };
  let singleton;
  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function createClient({ siteRoot = './', profileClient }) {
    if (singleton) return singleton;
    let apiBase = '', token = '', user = null, configurationError = '', dialog, popup, nonce, authTimer, engine, sessionKey;
    let initialized = false, verifiedToken = '', authTask, sessionStatus = 'checking', sessionError = '';
    let allSyncTask;
    let allSync = { busy: false, results: [], skipped: [] };
    const applying = new Set();
    const buttons = new Set(), listeners = new Set();
    const renderedConflicts = new WeakMap();
    const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('xiaoya-data-changed') : null;
    const lock = (key, job) => root.navigator?.locks ? root.navigator.locks.request(key, job) : Promise.reject(new Error('此浏览器缺少安全同步所需的 Web Locks，请使用新版浏览器。'));
    const emit = area => { if (area === 'auth') publishVisionAccess(); for (const callback of listeners) callback(area); };
    const adapters = root.XiaoyaSyncAdapters.createAdapters({
      indexedDB: root.indexedDB, localStorage: root.localStorage, profileClient,
      notify(area) { emit(area); channel?.postMessage({ area }); },
    });
    function savedToken() {
      try { const saved = root.localStorage?.getItem(sessionKey); if (saved) return saved; } catch { /* 受限存储回退至当前标签页。 */ }
      try { return sessionStorage.getItem(sessionKey) || ''; } catch { return ''; }
    }
    function saveToken(value) {
      // @CfSecAICode 遵循消费金融安全编码 BE-SECRET-001 规范: 本机仅保存短期本站会话令牌，不保存 GitHub OAuth 凭据或私人账号。
      try { root.localStorage?.setItem(sessionKey, value); } catch { /* 保留标签页／内存会话。 */ }
      try { sessionStorage.setItem(sessionKey, value); } catch { /* 保留内存会话。 */ }
    }
    function canSeeVision() {
      if (getSessionState().authenticated) return true;
      if (!sessionKey || !apiBase) return false;
      try { return /^[A-Za-z0-9_-]{43}$/.test(root.localStorage?.getItem(sessionKey) || ''); }
      catch { return false; }
    }
    function publishVisionAccess() {
      root.document?.documentElement.toggleAttribute('data-xiaoya-vision', canSeeVision());
    }
    function getSessionState() {
      const messages = {
        checking: '正在自动核验本地登录状态…', restored: '已恢复本人登录',
        'signed-out': '请使用本人 GitHub 登录。', expired: '登录已过期，请重新登录本人 GitHub。',
        'verification-error': '登录状态暂未核验成功，本地登录缓存已保留。',
        'not-configured': '同步服务尚未配置。', 'configuration-error': '同步配置暂不可用。',
      };
      return { sessionStatus, authenticated: sessionStatus === 'restored' && !!user,
        canLogin: ['signed-out', 'expired'].includes(sessionStatus), canRetry: sessionStatus === 'verification-error',
        message: messages[sessionStatus], ...(sessionError ? { error: sessionError } : {}) };
    }
    function clearSession(expected = token, status = 'signed-out') {
      if (token !== expected) return;
      token = ''; verifiedToken = ''; user = null; sessionStatus = status; sessionError = ''; engine?.authenticate(false);
      try { if (root.localStorage?.getItem(sessionKey) === expected) root.localStorage.removeItem(sessionKey); } catch { /* 仍清除内存。 */ }
      try { sessionStorage.removeItem(sessionKey); } catch { /* 仍清除内存。 */ }
      updateButtons(); emit('auth');
      if (dialog?.open) void open();
    }
    async function request(area, method, body) {
      if (!token) throw Object.assign(new Error('请登录本人 GitHub 账号后同步。'), { code: 'AUTH_REQUIRED' });
      const requestToken = token;
      let response;
      const photo = area === 'vision-photo';
      const path = photo ? '/api/vision/photos/' + body.visit + (body.photo ? '/' + body.photo : '') : { 'book-accounts': '/api/book-finder/accounts', 'assistant': '/api/assistant', 'assistant-search': '/api/assistant/search', 'assistant-memory': '/api/assistant/memory', 'xhs-sync': '/api/xiaohuasheng/sync', 'xhs-backup': '/api/xiaohuasheng/backup' }[area] || (['session', 'logout'].includes(area) ? '/api/' + area : '/api/data/' + area);
      try {
        // @CfSecAICode 遵循消费金融安全编码 BE-SECRET-001 规范: 只有短期会话令牌进入固定 API 授权头，GitHub 密钥不进入前端。
        response = await fetch(apiBase + path + (area === 'assistant-memory' && method === 'GET' && body?.conversationId ? '?conversationId=' + encodeURIComponent(body.conversationId) : ''), { method, redirect: 'error', cache: 'no-store', credentials: 'omit', headers: { Accept: 'application/json', Authorization: 'Bearer ' + requestToken, ...(body && method !== 'GET' ? { 'Content-Type': 'application/json' } : {}) }, ...(body && method !== 'GET' ? { body: JSON.stringify(photo ? body.image : body) } : {}), signal: AbortSignal.timeout(area.startsWith('assistant') ? 40000 : 25000) });
      } catch { throw new Error(photo ? '报告图片传输失败，请稍后重试。' : area === 'session' ? '登录状态核验连接失败，请重试；本地登录缓存已保留。' : area.startsWith('assistant') ? '智能服务连接未完成，已保留站内结果；不会自动重试。' : '云端连接失败，记录已保存在本机，将自动重试。'); }
      if (response.status === 401) {
        clearSession(requestToken, 'expired');
        throw Object.assign(new Error('登录已过期，本机记录保留，重新登录后继续。'), { code: 'AUTH_REQUIRED' });
      }
      let value;
      try { value = photo && method === 'GET' && response.ok ? await response.blob() : await response.json(); } catch { throw new Error('同步服务响应无效，记录仍在本机。'); }
      if (!response.ok) throw Object.assign(new Error(value.message || '同步失败，记录仍在本机。'), { code: response.status === 409 ? 'VERSION_CONFLICT' : response.status === 403 ? 'ACCESS_DENIED' : value.code });
      // @CfSecAICode 遵循消费金融安全编码 BE-AUTH-001 规范: 会话变更后丢弃旧请求的成功响应。
      if (token !== requestToken) throw Object.assign(new Error('登录会话已变更，请重试。'), { code: 'AUTH_REQUIRED' });
      return value;
    }
    function label() {
      if (!apiBase) return '仅本机';
      if (sessionStatus === 'checking') return '正在恢复登录';
      if (sessionStatus === 'verification-error') return '登录核验待重试';
      if (!user) return '登录同步';
      const states = Object.values(engine?.states() || {});
      if (states.some(state => state.conflict)) return '同步冲突';
      if (states.some(state => state.error)) return '同步待重试';
      if (states.some(state => state.syncing)) return '正在同步';
      if (states.some(state => state.enabled && state.pending)) return '待同步';
      if (states.some(state => !state.enabled)) return '待连接记录';
      return '已同步';
    }
    function updateButtons() {
      const syncAllButton = dialog?.querySelector('[data-sync-all]');
      if (syncAllButton) {
        syncAllButton.disabled = allSync.busy || !getSessionState().authenticated;
        syncAllButton.textContent = allSync.busy ? '同步中…' : user && !Object.values(engine?.states() || {}).some(state => state.enabled) ? '连接并同步' : '一键同步';
      }
      const syncAllStatus = dialog?.querySelector('[data-sync-all-status]');
      if (syncAllStatus) {
        const labels = { synced: '已同步', conflict: '有冲突，请核对', error: '失败，请重试', pending: '等待云端确认', syncing: '仍在同步', 'auth-required': '请重新登录', 'connection-required': '尚未连接', 'configuration-error': '配置异常', 'not-configured': '服务未配置' };
        syncAllStatus.textContent = user && !Object.values(engine?.states() || {}).some(state => state.enabled) ? '首次使用此浏览器，请点击“连接并同步”预览全部记录，确认后开始同步。' : (allSync.busy ? '正在同步已连接记录… ' : '') + allSync.results.map(({ area, status }) => names[area] + '：' + (labels[status] || '未完成')).join('；') + (!allSync.busy && allSync.skipped.length ? '。未连接或已暂停的记录未同步。' : '');
      }
      for (const button of buttons) {
        if (!button.isConnected) { buttons.delete(button); continue; }
        button.title = label(); button.setAttribute('aria-label', '记录同步：' + label());
        button.querySelector('span').textContent = label();
        button.dataset.status = label();
      }
      for (let card of dialog?.querySelectorAll('[data-sync-area]') || []) {
        const area = card.dataset.syncArea;
        const state = engine?.states()[area] || {};
        // 状态文字与选择表单必须展示同一份快照；普通轮询不重建未变化的表单。
        if (!sameConflict(renderedConflicts.get(card), state.conflict)) {
          const focused = card.contains(document.activeElement);
          const next = createCard(area);
          if (state.conflict) {
            const notice = element('p', '记录已更新，请核对以下差异后重新选择。');
            notice.setAttribute('role', 'status');
            next.querySelector('[data-sync-state]').after(notice);
          }
          card.replaceWith(next);
          card = next;
          if (focused) {
            const heading = card.querySelector('h3');
            heading.tabIndex = -1; heading.focus({ preventScroll: true });
          }
        }
        card.querySelector('[data-sync-state]').textContent = state.error || (state.conflict ? state.conflict.conflicts.length + ' 项冲突，选择后点击确认。' : state.enabled ? state.syncing ? '正在同步' : state.pending ? '本机已保存，等待同步' : '已与云端同步' : '尚未连接；先预览再确认。');
        const saved = card.querySelector('[data-sync-saved]');
        saved.hidden = !state.savedAt;
        saved.textContent = state.savedAt ? '最近云端确认：' + new Date(state.savedAt).toLocaleString('zh-CN') : '';
      }
    }
    async function init() {
      try {
        if (location.protocol !== 'file:') {
          const response = await fetch(siteRoot + 'cloud-config.json', { cache: 'no-store' });
          if (!response.ok) throw new Error('同步配置暂时无法读取；本机保存可继续。');
          const config = await response.json();
          if (config.apiBase) {
            const url = new URL(config.apiBase);
            const local = ['127.0.0.1', 'localhost'].includes(url.hostname) && ['127.0.0.1', 'localhost'].includes(location.hostname);
            if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) || url.username || url.password || url.pathname !== '/' || url.hash || url.search) throw new Error('同步服务地址无效；本机记录未改动。');
            apiBase = url.origin;
          }
        }
        const journal = root.XiaoyaSyncEngine.createJournal(root.indexedDB);
        const scope = apiBase || 'local-only';
        engine = root.XiaoyaSyncEngine.createEngine({
          autoRestoreAreas: ['english', 'vision'],
          journal: { get: area => journal.get(scope + '|' + area), update: (area, change) => journal.update(scope + '|' + area, change) },
          request, lock,
          onStatus() { updateButtons(); emit('sync-state'); },
        });
        for (const [area, adapter] of Object.entries(adapters)) await engine.register(area, {
          read: adapter.read,
          async apply(next, base) { applying.add(area); try { return await adapter.apply(next, base); } finally { applying.delete(area); } },
        });
        sessionKey = 'xiaoya-cloud-session-v2:' + apiBase;
        token = savedToken();
        sessionStatus = !apiBase ? 'not-configured' : token ? 'checking' : 'signed-out';
      } catch (error) { configurationError = error.message; sessionStatus = 'configuration-error'; }
      initialized = true; publishVisionAccess();
      if (!configurationError && apiBase && token) {
        try { await authenticate(); } catch { /* 核验结果由共享会话状态呈现，临时失败不清除令牌。 */ }
      }
      updateButtons(); emit('auth');
    }
    function authenticate() {
      // @CfSecAICode 遵循消费金融安全编码 BE-AUTH-001 规范: 仅复用本页面已由服务端核验的同一令牌，不用本地缓存身份放行私人功能。
      if (sessionStatus === 'restored' && user && verifiedToken === token) return Promise.resolve();
      const currentToken = token;
      if (authTask?.token === currentToken) return authTask.promise;
      if (!currentToken) return Promise.resolve();
      sessionStatus = 'checking'; sessionError = ''; updateButtons(); emit('auth');
      const promise = (async () => {
        const result = await request('session', 'GET');
        if (token !== currentToken) return;
        if (!Number.isSafeInteger(result.user?.id) || typeof result.user.login !== 'string') throw new Error('登录身份响应无效。');
        user = result.user; verifiedToken = currentToken; saveToken(currentToken);
        await engine.authenticate(true);
        if (token !== currentToken) return;
        sessionStatus = 'restored';
        updateButtons(); emit('auth');
        if (dialog?.open) void open();
      })().catch(error => {
        if (token === currentToken) {
          user = null; verifiedToken = ''; sessionStatus = 'verification-error'; sessionError = error.message;
          engine?.authenticate(false); updateButtons(); emit('auth');
          if (dialog?.open) void open();
        }
        throw error;
      }).finally(() => { if (authTask?.token === currentToken) authTask = null; });
      authTask = { token: currentToken, promise }; return promise;
    }
    async function retryAuthentication() {
      await ready;
      try { await authenticate(); } finally { if (dialog?.open) await open(); }
      return getSessionState();
    }
    function login() {
      if (!apiBase) return;
      if (popup && !popup.closed) { popup.focus(); return; }
      nonce = crypto.randomUUID();
      popup = root.open(apiBase + '/auth/login?' + new URLSearchParams({ request: nonce, origin: location.origin }), 'xiaoya-github-login', 'popup,width=560,height=720');
      if (!popup) { showError('请允许登录弹窗后重试。'); return; }
      clearTimeout(authTimer);
      authTimer = setTimeout(() => { nonce = null; popup?.close(); popup = null; showError('登录等待已结束，请重新登录。'); }, 600000);
    }
    root.addEventListener('message', async event => {
      // @CfSecAICode 遵循消费金融安全编码 BE-AUTH-001 规范: 登录消息须同时来自固定后端、原弹窗及本次随机请求。
      if (!apiBase || event.origin !== apiBase || event.source !== popup || !nonce || event.data?.type !== 'xiaoya-auth' || event.data.request !== nonce) return;
      nonce = null; clearTimeout(authTimer); popup?.close(); popup = null;
      if (event.data.error || !/^[A-Za-z0-9_-]{43}$/.test(event.data.token || '')) { showError('登录未完成，请使用指定的本人 GitHub 账号重试。'); return; }
      token = event.data.token; verifiedToken = ''; user = null; engine?.authenticate(false);
      saveToken(token);
      try { await authenticate(); await open(); } catch (error) { await open(); showError(error.message); }
    });
    function showError(message) {
      if (dialog?.open) dialog.querySelector('[data-sync-error]').textContent = message;
    }
    function action(text, callback) {
      const button = element('button', text, 'site-sync-action'); button.type = 'button';
      button.addEventListener('click', async () => {
        button.disabled = true; showError('');
        try { await callback(); } catch (error) { showError(error.message); }
        finally { button.disabled = false; }
      });
      return button;
    }
    function summary(area, data) {
      if (!data) return '暂无记录';
      if (area === 'profile') return data.name;
      if (area === 'growth') return Object.values(data.records).filter(r => r.completedAt).length + ' 项完成 · ' + Object.values(data.records).filter(r => r.note).length + ' 篇手记';
      if (area === 'vision') return Object.values(data.records).filter(r => !r.deleted).length + ' 次检查 · ' + Object.values(data.records).filter(r => r.deleted).length + ' 条可恢复记录';
      if (area === 'health') return Object.values(data.records).filter(r => r.status === 'observed').length + ' 项已观察到 · ' + Object.values(data.records).filter(r => r.status === 'not-yet').length + ' 项暂未观察到 · ' + Object.values(data.records).filter(r => r.note).length + ' 篇手记';
      return data.profile.vocabulary + ' 听力词汇 · ' + Object.keys(data.records).length + ' 份素材记录';
    }
    function sameConflict(left, right) {
      if (!left || !right) return !left && !right;
      return M.equal(left.local, right.local) && M.equal(left.remote, right.remote) && M.equal(left.base, right.base) && Boolean(left.applying) === Boolean(right.applying);
    }
    function createCard(area) {
      const card = element('section', undefined, 'site-sync-card');
      card.dataset.syncArea = area;
      const state = engine.states()[area] || {};
      const status = element('p'); status.dataset.syncState = '';
      const saved = element('small'); saved.dataset.syncSaved = '';
      card.append(element('h3', names[area]), status, saved);
      if (state.conflict) {
        const form = element('form'); const choices = {};
        const selection = element('p'); selection.setAttribute('role', 'status');
        const updateSelection = () => { selection.textContent = '已选择 ' + Object.keys(choices).length + ' / ' + state.conflict.conflicts.length + ' 项；确认后生效'; };
        const bulk = element('div', undefined, 'site-sync-bulk');
        bulk.setAttribute('role', 'group'); bulk.setAttribute('aria-label', names[area] + '批量选择');
        for (const side of ['remote', 'local']) bulk.append(action(side === 'remote' ? '全部选云端' : '全部选本机', () => {
          for (const item of state.conflict.conflicts) choices[item.key] = side;
          for (const input of form.querySelectorAll('input[type="radio"]')) input.checked = input.value === side;
          updateSelection();
        }));
        updateSelection(); form.append(bulk, selection);
        state.conflict.conflicts.forEach((item, index) => {
          const field = element('fieldset'); field.append(element('legend', item.path.join(' / ')));
          for (const side of ['local', 'remote']) {
            const label = element('label'); const input = element('input');
            input.type = 'radio'; input.name = area + '-' + index; input.value = side; input.required = true;
            input.addEventListener('change', () => { choices[item.key] = side; updateSelection(); });
            label.append(input, element('span', (side === 'local' ? '本机：' : '云端：') + (item[side] === undefined ? '清空／未完成' : String(item[side])))); field.append(label);
          }
          form.append(field);
        });
        form.append(action('确认选择并继续同步', async () => { if (!form.reportValidity()) return; await engine.resolve(area, { ...choices }, state.conflict); await open(); }));
        form.addEventListener('submit', e => e.preventDefault()); card.append(form);
      } else if (!state.enabled) card.append(action('预览并连接', async () => {
        const preview = await engine.preview(area);
        const details = element('div', undefined, 'site-sync-preview');
        details.append(element('p', '本机：' + summary(area, preview.local)), element('p', '云端：' + summary(area, preview.remote.snapshot)), element('p', preview.conflicts.length ? '存在相同字段的差异，连接后须逐项选择，暂不覆盖。' : '不同记录会合并；空云端可接收本机记录。'));
        details.append(action('确认连接这类记录', async () => { await engine.enable(area, preview); await open(); }));
        card.querySelector('.site-sync-preview')?.remove(); card.append(details);
      }));
      else card.append(action('立即同步', async () => { await engine.sync(area); await open(); }), action('暂停同步', async () => { await engine.disable(area); await open(); }));
      renderedConflicts.set(card, state.conflict || null);
      return card;
    }
    async function previewAllConnections() {
      const target = dialog;
      const previews = [];
      const status = target.querySelector('[data-sync-all-status]');
      status.textContent = '正在读取本机与云端记录，尚未连接或写入…';
      target.querySelector('[data-sync-connect-all]')?.remove();
      for (const area of Object.keys(names)) {
        if (!engine.states()[area]?.enabled) previews.push({ area, preview: await engine.preview(area) });
      }
      if (target !== dialog || !target.open || !user) return;
      const panel = element('section', undefined, 'site-sync-card'); panel.dataset.syncConnectAll = '';
      panel.append(element('h3', '连接全部记录前，请核对'), element('p', '确认后合并无冲突的记录；有差异的字段仍需逐项选择，不自动覆盖。'));
      for (const { area, preview } of previews) panel.append(element('h4', names[area]), element('p', '本机：' + summary(area, preview.local)), element('p', '云端：' + summary(area, preview.remote.snapshot)), element('p', preview.conflicts.length ? preview.conflicts.length + ' 项差异，连接后继续核对。' : '无字段冲突，可合并。'));
      panel.append(action('确认连接全部并同步', async () => {
        for (const { area, preview } of previews) if (!engine.states()[area]?.enabled) await engine.enable(area, preview);
        await syncAll(); await open();
      }));
      status.textContent = '已读取全部记录，尚未连接；请核对下方摘要后确认。';
      status.after(panel); panel.tabIndex = -1; panel.focus(); panel.scrollIntoView({ block: 'nearest' });
    }
    async function open() {
      if (!initialized) await ready;
      if (dialog?.open) dialog.close();
      dialog?.remove();
      dialog = element('dialog', undefined, 'site-sync-dialog');
      const header = element('header');
      const title = element('h2', '记录同步与迁移'); title.id = 'site-sync-title'; dialog.setAttribute('aria-labelledby', title.id);
      const close = action('关闭', () => dialog.close()); close.setAttribute('aria-label', '关闭同步面板');
      const syncAllButton = action('一键同步', () => Object.values(engine?.states() || {}).some(state => state.enabled) ? syncAll() : previewAllConnections()); syncAllButton.dataset.syncAll = '';
      header.append(title, syncAllButton, close);
      const body = element('div', undefined, 'site-sync-body');
      const errorNode = element('p', configurationError, 'site-sync-error'); errorNode.dataset.syncError = ''; errorNode.setAttribute('role', 'alert');
      body.append(element('p', '修改先保存在本机。连接后自动同步到 GitHub 私有仓库；断网可继续记录。'), errorNode);
      body.append(element('p', '一键同步已连接的档案与记录；重新抓取小花生书架请使用“小花生同步”。'));
      const syncAllStatus = element('p'); syncAllStatus.dataset.syncAllStatus = ''; syncAllStatus.setAttribute('role', 'status'); body.append(syncAllStatus);
      if (!apiBase) body.append(element('p', '同步服务尚未配置，当前仅保存在此浏览器。请继续保留 JSON 备份。'));
      else if (!getSessionState().authenticated) {
        body.append(element('p', getSessionState().message));
        if (getSessionState().canLogin) body.append(action('使用本人 GitHub 登录', login));
        if (getSessionState().canRetry) body.append(action('重试登录核验', retryAuthentication));
      }
      else {
        body.append(element('p', '已登录：' + user.login));
        for (const area of Object.keys(names)) {
          body.append(createCard(area));
        }
        body.append(action('退出登录（保留本机记录）', async () => {
          const currentToken = token; await request('logout', 'POST'); clearSession(currentToken); await open();
        }));
      }
      dialog.append(header, body); document.body.append(dialog);
      const focus = document.activeElement;
      dialog.addEventListener('click', event => { const bounds = dialog.getBoundingClientRect(); if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) dialog.close(); });
      dialog.addEventListener('close', () => { focus?.isConnected && focus.focus({ preventScroll: true }); });
      dialog.showModal();
      updateButtons();
    }
    async function changed(area, options) {
      await ready;
      await engine?.changed(area, options);
      channel?.postMessage({ area });
      updateButtons();
    }
    function areaState(area) {
      if (!Object.hasOwn(names, area)) throw new Error('未知记录分类。');
      const state = engine?.states()[area] || {};
      const session = getSessionState();
      const status = configurationError ? 'configuration-error' : !apiBase ? 'not-configured' : sessionStatus === 'checking' ? 'auth-checking' : sessionStatus === 'verification-error' ? 'auth-error' : !session.authenticated ? 'auth-required' : !state.enabled ? 'connection-required' : state.conflict ? 'conflict' : state.error ? 'error' : state.syncing ? 'syncing' : state.pending ? 'pending' : 'synced';
      return { ...state, ...session, status, configured: !!apiBase, ok: status === 'synced', ...(configurationError ? { error: configurationError } : {}) };
    }
    async function getState(area) { await ready; return areaState(area); }
    async function sync(area) {
      await ready;
      const before = areaState(area);
      // 未登录或未确认连接时不擅自迁入；调用方可打开原同步面板继续原有确认流程。
      if (!before.authenticated || before.status === 'connection-required') return before;
      await engine.sync(area);
      updateButtons();
      // 引擎将网络错误与冲突保存在分类状态中；Promise结束不代表同步成功。
      return areaState(area);
    }
    function syncAll() {
      if (allSyncTask) return allSyncTask;
      allSyncTask = (async () => {
        await ready;
        const connected = Object.keys(names).filter(area => engine?.states()[area]?.enabled);
        allSync = { busy: true, results: [], skipped: Object.keys(names).filter(area => !connected.includes(area)) };
        updateButtons();
        try {
          for (const area of connected) {
            let result;
            try { result = await sync(area); }
            catch (error) { result = { ok: false, status: 'error', error: error.message }; }
            allSync.results.push({ area, ...result }); updateButtons();
          }
          return { ok: connected.length > 0 && allSync.results.every(result => result.ok), results: allSync.results, skipped: allSync.skipped };
        } finally { allSync.busy = false; allSyncTask = null; updateButtons(); }
      })();
      return allSyncTask;
    }
    async function readXiaohuasheng({ onProgress = () => {} } = {}) {
      await ready;
      let job = await request('xhs-sync', 'POST', {});
      const deadline = Date.now() + 16 * 60_000;
      while (['queued', 'running'].includes(job.status)) {
        onProgress(job.progress || { phase: 'queued' });
        if (Date.now() >= deadline) throw Object.assign(new Error('云端读取仍在进行，请稍后再次同步；原进度保留。'), { code: 'XHS_TIMEOUT' });
        await new Promise(resolve => setTimeout(resolve, 2000));
        job = await request('xhs-sync', 'GET');
      }
      if (job.status !== 'complete' || !job.snapshot) throw Object.assign(new Error(job.message || '云端未返回完整小花生书架，原进度保留。'), { code: job.code || 'XHS_INCOMPLETE' });
      return job.snapshot;
    }
    async function backupEnglish(snapshot) {
      await ready;
      const result = await request('xhs-backup', 'POST', { snapshot });
      if (result.saved !== true) throw new Error('云端备份未确认，未更新进度。');
    }
    // 打开页面在 authenticate 中读取一次；不因定时、切回页面或焦点变化轮询私人记录。
    // 断网恢复只续传尚未保存的修改，不重复检查已同步记录。
    root.addEventListener('online', () => {
      if (engine && user) for (const [area,state] of Object.entries(engine.states())) if (state.enabled && state.pending && !state.conflict) void engine.sync(area);
    });
    if (channel) channel.onmessage = event => { if (names[event.data?.area]) { emit(event.data.area); void engine?.changed(event.data.area); } };
    root.addEventListener('storage', event => {
      if (sessionKey && (event.key === sessionKey || event.key === null)) {
        let next = ''; try { next = root.localStorage?.getItem(sessionKey) || ''; } catch { return; }
        if (next === token) return;
        token = next; verifiedToken = ''; user = null; engine?.authenticate(false);
        try { sessionStorage.removeItem(sessionKey); } catch { /* 清除本标签页的旧令牌。 */ }
        if (token) void authenticate().catch(showError);
        else clearSession(next);
        return;
      }
      if (event.key === 'little-leaf-english-v1') { emit('english'); void engine?.changed('english'); } });
    profileClient.subscribe((profile, error) => { if (!error && !applying.has('profile')) void changed('profile').catch(showError); });
    const ready = init();
    singleton = {
      ready, open, changed, sync, syncAll, getState, getSessionState, retryAuthentication, canSeeVision,
      async visionPhoto(visit, photo, image) {
        await ready;
        if (!getSessionState().authenticated) throw new Error('请先使用本人 GitHub 登录，再传输报告图片。');
        if (!/^vision-[a-zA-Z0-9-]{1,80}$/.test(visit) || (photo && !/^[a-f0-9-]{36}\.(?:jpg|png|webp)$/.test(photo))) throw new Error('报告图片标识无效。');
        return request('vision-photo', image ? 'POST' : 'GET', { visit, photo, image });
      },
      async bookFinderAccounts() {
        await ready;
        const currentToken = token;
        const result = await request('book-accounts', 'GET');
        // @CfSecAICode 遵循消费金融安全编码 BE-AUTH-001 规范: 退出或更换会话后，迟到的私人账号响应失效。
        if (!currentToken || token !== currentToken || !user) throw Object.assign(new Error('请重新登录本人 GitHub 账号。'), { code: 'AUTH_REQUIRED' });
        return result;
      },
      async askAssistant(question) { await ready; return request('assistant', 'POST', question); },
      async searchAssistant(question) { await ready; return request('assistant-search', 'POST', question); },
      async assistantMemory(conversationId) { await ready; return request('assistant-memory', 'GET', { conversationId }); },
      async forgetAssistantMemory(change) { await ready; return request('assistant-memory', 'POST', change); },
      async assistantStatus() { await ready; return request('assistant', 'GET'); },
      async readAssistantRecords(onlyArea) { await ready; return Object.fromEntries(await Promise.all(Object.entries(adapters).filter(([area]) => area !== 'profile' && (area !== 'vision' || canSeeVision()) && (!onlyArea || area === onlyArea)).map(async ([area, adapter]) => [area, await adapter.read()]))); }, readXiaohuasheng, backupEnglish, subscribe(callback) { listeners.add(callback); return () => listeners.delete(callback); },
      createButton() {
        const button = element('button', undefined, 'site-sync-button'); button.type = 'button';
        button.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M20 7h-6m6 0V1M4 17h6m-6 0v6M5 8a8 8 0 0 1 14-3l1 2M4 17l1 2a8 8 0 0 0 14-3"/></svg><span></span>';
        button.querySelector('span').textContent = label(); button.setAttribute('aria-label', '记录同步：' + label()); button.title = label();
        button.addEventListener('click', () => void open()); buttons.add(button); return button;
      },
    };
    return singleton;
  }
  root.XiaoyaSync = { createClient };
})(typeof window === 'object' ? window : globalThis);
