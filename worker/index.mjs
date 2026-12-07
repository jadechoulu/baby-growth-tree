import catalog from '../data/catalog.json' with { type: 'json' };
import { validateBackup } from '../lib/model.mjs';
import SyncModel from '../shared/sync-model.js';
import { SESSION_TTL } from '../shared/auth-policy.mjs';

const VALID_IDS = new Set(catalog.map((skill) => skill.id));
const MAX_BYTES = 1_048_576;
const STATE_TTL = 10 * 60_000;
const COOKIE = '__Host-xiaoya-oauth';
const NONCE = /^[A-Za-z0-9_-]{43}$/;
const REQUEST_NONCE = /^[A-Za-z0-9_-]{32,128}$/;
const SHA = /^[a-f0-9]{40,64}$/;
const encoder = new TextEncoder();

class HttpError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}

function json(value, status = 200, headers = {}) {
  return new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers } });
}

function randomNonce() {
  // @CfSecAICode 遵循消费金融安全编码 BE-SECRET-002 规范: OAuth 和会话使用 256 位密码学随机值。
  return toBase64(crypto.getRandomValues(new Uint8Array(32))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

async function digest(value) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value))), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function constantEqual(left, right) {
  const a = encoder.encode(left || '');
  const b = encoder.encode(right || '');
  let difference = a.length ^ b.length;
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) difference |= (a[index] || 0) ^ (b[index] || 0);
  return difference === 0;
}

function toBase64(bytes) {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 8192) binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  return btoa(binary);
}

function decodeContent(content) {
  if (typeof content !== 'string' || content.length > MAX_BYTES * 1.5) throw new HttpError(502, 'INVALID_CLOUD_DATA', '云端记录格式异常，请保留本机记录并检查仓库文件。');
  try { return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(content.replace(/\s/g, '')), (char) => char.charCodeAt(0))); }
  catch { throw new HttpError(502, 'INVALID_CLOUD_DATA', '云端记录格式异常，请保留本机记录并检查仓库文件。'); }
}

async function readJson(request, maxBytes = MAX_BYTES, limitMessage = maxBytes === MAX_BYTES ? '记录文件不能超过 1 MiB。' : '提问内容不能超过16 KiB。') {
  if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) throw new HttpError(415, 'JSON_REQUIRED', '请求需要使用 JSON。');
  if (Number(request.headers.get('Content-Length')) > maxBytes) throw new HttpError(413, 'BODY_TOO_LARGE', limitMessage);
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, 'INVALID_JSON', '请求内容无效。');
  let bytes = 0;
  const chunks = [];
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > maxBytes) { await reader.cancel(); throw new HttpError(413, 'BODY_TOO_LARGE', limitMessage); }
    chunks.push(value);
  }
  const combined = new Uint8Array(bytes);
  let offset = 0;
  for (const chunk of chunks) { combined.set(chunk, offset); offset += chunk.length; }
  try { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(combined)); }
  catch { throw new HttpError(400, 'INVALID_JSON', '请求内容不是有效的 JSON。'); }
}

function configuration(env) {
  try {
    const frontend = new URL(env.FRONTEND_URL);
    const worker = new URL(env.WORKER_URL);
    if (frontend.protocol !== 'https:' || worker.protocol !== 'https:' || frontend.username || frontend.password || worker.username || worker.password || frontend.hash || frontend.search || worker.pathname !== '/' || worker.search || worker.hash) throw new Error();
    if (!/^\d+$/.test(env.GITHUB_ALLOWED_USER_ID) || !env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET || !env.GITHUB_DATA_TOKEN || !env.AUTH_STATE) throw new Error();
    if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(env.GITHUB_DATA_REPO) || !env.GITHUB_DATA_BRANCH || !env.GITHUB_DATA_PATH) throw new Error();
    const segments = env.GITHUB_DATA_PATH.split('/');
    if (segments.some((part) => !part || part === '.' || part === '..')) throw new Error();
    const origins = new Set([frontend.origin]);
    const devOrigins = [...(env.DEV_FRONTEND_ORIGIN ? [env.DEV_FRONTEND_ORIGIN] : []), ...JSON.parse(env.DEV_FRONTEND_ORIGINS || '[]')];
    for (const value of devOrigins) {
      const dev = new URL(value);
      if (dev.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(dev.hostname) || dev.origin !== value) throw new Error();
      origins.add(dev.origin);
    }
    return { frontend, worker, origins, callback: `${worker.origin}/auth/callback`, ...env };
  } catch { throw new HttpError(503, 'NOT_CONFIGURED', '云端服务尚未完成配置。'); }
}

function cookieValue(request, name) {
  return request.headers.get('Cookie')?.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${name}=`))?.slice(name.length + 1) || '';
}

function allowedFrontendOrigin(origin, config) {
  if (config.origins.has(origin)) return true;
  if (config.DEV_FRONTEND_ANY_PORT !== 'true' || typeof origin !== 'string') return false;
  try {
    const url = new URL(origin);
    // @CfSecAICode 遵循消费金融安全编码 FE-CSRF-001 规范: 开发入口仅允许规范化的HTTP回环来源，端口不限；回执仍绑定实际发起来源，不使用CORS通配符。
    return url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) && url.origin === origin;
  } catch { return false; }
}

const clearCookie = `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

function responseHeaders(response, origin) {
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'no-store');
  headers.set('Pragma', 'no-cache');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'no-referrer');
  if (origin) { headers.set('Access-Control-Allow-Origin', origin); headers.set('Vary', 'Origin'); }
  return new Response(response.body, { status: response.status, headers });
}

function popupResponse(message, origin, clear = true) {
  const nonce = randomNonce();
  const inline = (value) => JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`);
  // @CfSecAICode 遵循消费金融安全编码 BE-AUTH-001 规范: 登录结果只发往固定前端来源，令牌不进入 URL。
  const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>小芽 · GitHub 登录</title><body><p>${message.error ? '登录未完成，请关闭窗口后重试。' : '登录成功，可以关闭此窗口。'}</p><script nonce="${nonce}">if(window.opener){window.opener.postMessage(${inline(message)},${inline(origin)});window.close();}</script></body></html>`;
  return new Response(html, { status: message.error ? 400 : 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'`, ...(clear ? { 'Set-Cookie': clearCookie } : {}) } });
}

/** SQLite Durable Object：只有 Worker 绑定可调用；状态消费与删除属于同一原子事务。 */
export class AuthState {
  constructor(ctx) {
    this.storage = ctx.storage;
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS auth_items (kind TEXT NOT NULL, key TEXT NOT NULL, payload TEXT NOT NULL, expires_at INTEGER NOT NULL, PRIMARY KEY(kind, key))');
  }

  async fetch(request) {
    const { operation, kind, key, payload, expiresAt, now } = await request.json();
    if (!['state', 'session'].includes(kind) || !/^[a-f0-9]{64}$/.test(key) || !Number.isFinite(now)) return json({ code: 'INVALID_INTERNAL_REQUEST' }, 400);
    // @CfSecAICode 遵循消费金融安全编码 BE-SQL-001 规范: 状态和会话键均通过绑定参数进入固定 SQL。
    const result = this.storage.transactionSync(() => {
      this.sql.exec('DELETE FROM auth_items WHERE expires_at <= ?', now);
      if (operation === 'put') {
        this.sql.exec('INSERT OR REPLACE INTO auth_items (kind, key, payload, expires_at) VALUES (?, ?, ?, ?)', kind, key, JSON.stringify(payload), expiresAt);
        return { ok: true };
      }
      const row = this.sql.exec('SELECT payload FROM auth_items WHERE kind = ? AND key = ?', kind, key).toArray()[0];
      if (operation === 'consume' || operation === 'delete') this.sql.exec('DELETE FROM auth_items WHERE kind = ? AND key = ?', kind, key);
      return operation === 'delete' ? { ok: true } : row ? JSON.parse(row.payload) : null;
    });
    return json(result);
  }
}

export function createWorker({ fetch: network = globalThis.fetch, now = Date.now } = {}) {
  async function stateStore(config, operation, kind, key, payload, expiresAt) {
    const stub = config.AUTH_STATE.get(config.AUTH_STATE.idFromName('xiaoya-auth'));
    const response = await stub.fetch(new Request('https://auth.internal/', { method: 'POST', body: JSON.stringify({ operation, kind, key, payload, expiresAt, now: now() }) }));
    if (!response.ok) throw new HttpError(503, 'AUTH_UNAVAILABLE', '登录服务暂时不可用。');
    return response.json();
  }

  async function github(config, path, options = {}) {
    // @CfSecAICode 遵循消费金融安全编码 BE-SECRET-001 规范: 私有仓库凭据只用于服务端 GitHub API，不进入响应或日志。
    let response;
    try { response = await network(`https://api.github.com${path}`, { ...options, redirect: 'error', headers: { Authorization: `Bearer ${config.GITHUB_DATA_TOKEN}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'xiaoya-growth-worker', ...options.headers } }); }
    catch { throw new HttpError(502, 'GITHUB_UNAVAILABLE', 'GitHub 暂时不可用，修改仍需保留，稍后重试。'); }
    return response;
  }

  function repoPath(config) { return `/repos/${config.GITHUB_DATA_REPO}`; }
  function contentPath(config, area) {
    // @CfSecAICode 遵循消费金融安全编码 BE-AUTH-001 规范: 客户端分类只能映射到固定文件，不接受任意仓库路径。
    const file = area === 'legacy' ? config.GITHUB_DATA_PATH : { profile: 'records/profile.json', growth: 'records/growth.json', health: 'records/health.json', vision: 'records/vision.json', english: 'records/english.json' }[area];
    return `${repoPath(config)}/contents/${file.split('/').map(encodeURIComponent).join('/')}`;
  }

  async function privateRepo(config) {
    const response = await github(config, repoPath(config));
    if (!response.ok) throw new HttpError(502, 'GITHUB_UNAVAILABLE', '无法确认记录仓库，请检查服务端配置。');
    const repo = await response.json();
    // @CfSecAICode 遵循消费金融安全编码 BE-AUTH-001 规范: 仅向已确认的私有仓库读写个人记录。
    if (repo.private !== true) throw new HttpError(503, 'PRIVATE_REPO_REQUIRED', '记录仓库必须为私有仓库。');
  }

  async function visionPhoto(request, config, visit, photo) {
    const types = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
    const folder = repoPath(config) + '/contents/private/vision-photos/' + visit;
    const maxBytes = 3 * 1024 * 1024;
    if (request.method === 'GET' && photo) {
      const response = await github(config, folder + '/' + photo + '?ref=' + encodeURIComponent(config.GITHUB_DATA_BRANCH), {
        cache: 'no-store', headers: { Accept: 'application/vnd.github.raw+json' },
      });
      if (!response.ok) throw new HttpError(response.status === 404 ? 404 : 502, 'PHOTO_UNAVAILABLE', '报告图片暂不可读取。');
      const type = types[photo.split('.').at(-1)];
      // 用站内固定的图片类型返回，禁止缓存或嗅探。
      return new Response(response.body, { headers: { 'Content-Type': type } });
    }
    if (request.method !== 'POST' || photo) throw new HttpError(405, 'METHOD_NOT_ALLOWED', '请求方法不支持。');
    const raw = await readJson(request, Math.ceil(maxBytes / 3) * 4 + 256, '报告图片每张不能超过 3 MiB。');
    const { extension, type, content } = raw ?? {};
    // @CfSecAICode 遵循消费金融安全编码 BE-FILE-001 规范: 核对扩展名、MIME、图片文件头和大小，用随机文件名写入已核验私有仓。
    if (!Object.hasOwn(types, extension) || types[extension] !== type || typeof content !== 'string' || content.length > Math.ceil(maxBytes / 3) * 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(content)) {
      throw new HttpError(400, 'INVALID_PHOTO', '请上传 3 MiB 以内的 JPEG、PNG 或 WebP 图片。');
    }
    let binary;
    try { binary = atob(content); } catch { throw new HttpError(400, 'INVALID_PHOTO', '图片内容无效。'); }
    const validHeader = extension === 'jpg' ? binary.startsWith('\xff\xd8\xff') && binary.endsWith('\xff\xd9')
      : extension === 'png' ? binary.startsWith('\x89PNG\r\n\x1a\n') : binary.startsWith('RIFF') && binary.slice(8, 12) === 'WEBP';
    if (!validHeader || binary.length > maxBytes) throw new HttpError(400, 'INVALID_PHOTO', '图片内容与格式不符，或超过大小限制。');
    const id = crypto.randomUUID() + '.' + extension;
    const response = await github(config, folder + '/' + id, {
      method: 'PUT', body: JSON.stringify({ message: '保存小芽视力报告图片', branch: config.GITHUB_DATA_BRANCH, content }),
      headers: { 'Content-Type': 'application/json' },
    });
    if (!response.ok) throw new HttpError(502, 'PHOTO_SAVE_FAILED', '报告图片未保存，请稍后重试。');
    return json({ photo: id }, 201);
  }

  function assistantRepository(config) {
    let verified;
    const check = () => verified ||= privateRepo(config);
    const path = `${repoPath(config)}/contents/assistant/memory-v1.json`;
    return {
      async read() {
        await check();
        const response = await github(config, path + '?ref=' + encodeURIComponent(config.GITHUB_DATA_BRANCH));
        if (response.status === 404) return { data: null, revision: null };
        if (!response.ok) throw new Error('MEMORY_READ_FAILED');
        const file = await response.json();
        if (!SHA.test(file.sha) || file.encoding !== 'base64') throw new Error('MEMORY_INVALID');
        return { data: JSON.parse(decodeContent(file.content)), revision: file.sha };
      },
      async write(data, revision) {
        await check();
        const response = await github(config, path, { method: 'PUT', body: JSON.stringify({ message: '更新小芽助手私人记忆', branch: config.GITHUB_DATA_BRANCH, content: toBase64(encoder.encode(JSON.stringify(data))), ...(revision ? { sha: revision } : {}) }), headers: { 'Content-Type': 'application/json' } });
        if ([409, 422].includes(response.status)) return false;
        if (!response.ok) throw new Error('MEMORY_WRITE_FAILED');
        return true;
      },
    };
  }

  async function loadRecords(config, area) {
    const response = await github(config, `${contentPath(config, area)}?ref=${encodeURIComponent(config.GITHUB_DATA_BRANCH)}`);
    if (response.status === 404) return { snapshot: null, revision: null, savedAt: null };
    if (!response.ok) throw new HttpError(502, 'GITHUB_UNAVAILABLE', '读取云端记录失败，请稍后重试。');
    try {
      const file = await response.json();
      if (file.encoding !== 'base64' || !SHA.test(file.sha)) throw new Error();
      const raw = JSON.parse(decodeContent(file.content));
      const { savedAt: ignoredTime, ...document } = raw;
      const snapshot = area === 'legacy' ? validateBackup(raw, VALID_IDS) : SyncModel.normalize(area, document, VALID_IDS);
      const savedAt = typeof raw.savedAt === 'string' && Number.isFinite(Date.parse(raw.savedAt)) ? raw.savedAt : null;
      return { snapshot, revision: file.sha, savedAt };
    } catch { throw new HttpError(502, 'INVALID_CLOUD_DATA', '云端记录格式异常，未覆盖任何记录，请检查仓库文件。'); }
  }

  async function saveRecords(config, area, incoming) {
    const savedAt = new Date(now()).toISOString();
    const file = { ...incoming.snapshot, savedAt };
    const body = { message: area === 'legacy' ? '保存宝宝成长记录' : `保存小芽${({ profile: '档案', growth: '成长', health: '卫健委观察', vision: '视力', english: '英语' })[area]}记录`, branch: config.GITHUB_DATA_BRANCH, content: toBase64(encoder.encode(JSON.stringify(file, null, 2))), ...(incoming.revision ? { sha: incoming.revision } : {}) };
    const saved = await github(config, contentPath(config, area), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (saved.status === 409 || saved.status === 422) return { conflict: true, ...(await loadRecords(config, area)) };
    if (!saved.ok) throw new HttpError(502, 'GITHUB_UNAVAILABLE', '保存云端记录失败，当前修改尚未同步，请稍后重试。');
    const confirmed = await saved.json();
    if (!SHA.test(confirmed.content?.sha)) throw new HttpError(502, 'SAVE_NOT_CONFIRMED', '云端保存结果未确认，请重新读取后重试。');
    return { snapshot: incoming.snapshot, revision: confirmed.content.sha, savedAt };
  }

  async function bookFinderAccounts(config) {
    await privateRepo(config);
    // @CfSecAICode 遵循消费金融安全编码 BE-AUTH-001 规范: 本人会话验证后只读取固定私人文件，不接受客户端仓库或路径。
    const response = await github(config, `${repoPath(config)}/contents/private/book-finder.json?ref=${encodeURIComponent(config.GITHUB_DATA_BRANCH)}`, { cache: 'no-store' });
    if (response.status === 404) return { accounts: {} };
    if (!response.ok) throw new HttpError(502, 'BOOK_ACCOUNTS_UNAVAILABLE', '账号暂时无法读取，请稍后重试。');
    try {
      const file = await response.json();
      if (file.encoding !== 'base64' || !SHA.test(file.sha)) throw new Error();
      const data = JSON.parse(decodeContent(file.content));
      if (data.version !== 1 || !data.accounts || typeof data.accounts !== 'object') throw new Error();
      const accounts = {};
      for (const provider of ['epic', 'overdrive']) {
        const value = data.accounts[provider];
        if (value === undefined) continue;
        if (typeof value !== 'string' || !value.trim() || value.length > 320 || /[\r\n\0]/.test(value)) throw new Error();
        accounts[provider] = value;
      }
      return { accounts };
    } catch {
      // @CfSecAICode 遵循消费金融安全编码 BE-SECRET-001 规范: 私人账号及原始响应不进入错误消息。
      throw new HttpError(502, 'INVALID_BOOK_ACCOUNTS', '账号配置暂不可用，请检查私人配置。');
    }
  }

  async function session(request, config) {
    const authorization = request.headers.get('Authorization') || '';
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
    // @CfSecAICode 遵循消费金融安全编码 BE-AUTH-001 规范: 每次私有 API 请求校验服务端会话与允许的稳定 GitHub 身份。
    if (!NONCE.test(token)) throw new HttpError(401, 'LOGIN_REQUIRED', '请先登录本人 GitHub 账号。');
    const hash = await digest(token);
    const data = await stateStore(config, 'get', 'session', hash);
    if (!data || String(data.user?.id) !== config.GITHUB_ALLOWED_USER_ID) throw new HttpError(401, 'SESSION_EXPIRED', '登录已过期，请重新登录。');
    return { hash, ...data };
  }

  async function login(url, config) {
    const requestNonce = url.searchParams.get('request') || '';
    if (!REQUEST_NONCE.test(requestNonce)) throw new HttpError(400, 'INVALID_LOGIN_REQUEST', '登录请求无效，请从页面重新登录。');
    const frontendOrigin = url.searchParams.get('origin') || config.frontend.origin;
    if (!allowedFrontendOrigin(frontendOrigin, config)) throw new HttpError(400, 'ORIGIN_NOT_ALLOWED', '请从受信页面发起登录。');
    const state = randomNonce();
    const browser = randomNonce();
    // @CfSecAICode 遵循消费金融安全编码 GO-OAUTH-001 规范: state 与浏览器、客户端和固定回调绑定，十分钟过期且仅消费一次。
    await stateStore(config, 'put', 'state', await digest(state), { browserHash: await digest(browser), request: requestNonce, clientId: config.GITHUB_CLIENT_ID, callback: config.callback, frontendOrigin }, now() + STATE_TTL);
    const authorize = new URL('https://github.com/login/oauth/authorize');
    authorize.search = new URLSearchParams({ client_id: config.GITHUB_CLIENT_ID, redirect_uri: config.callback, scope: 'read:user', state }).toString();
    // @CfSecAICode 遵循消费金融安全编码 FE-CSRF-001 规范: OAuth 绑定 cookie 禁止脚本读取，仅 HTTPS，回调使用 Lax 同站策略。
    return new Response(null, { status: 302, headers: { Location: authorize.href, 'Set-Cookie': `${COOKIE}=${state}.${browser}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${STATE_TTL / 1000}` } });
  }

  async function callback(request, url, config) {
    const state = url.searchParams.get('state') || '';
    const [cookieState = '', browser = ''] = cookieValue(request, COOKIE).split('.');
    let pending = null;
    try {
      // @CfSecAICode 遵循消费金融安全编码 GO-OAUTH-001 规范: 在交换 code 前常量时间校验绑定，并原子消费一次性 state。
      const matches = NONCE.test(state) && NONCE.test(browser) && constantEqual(state, cookieState);
      if (NONCE.test(state)) pending = await stateStore(config, 'consume', 'state', await digest(state));
      if (!matches || !pending || !constantEqual(pending.browserHash, await digest(browser)) || pending.clientId !== config.GITHUB_CLIENT_ID || pending.callback !== config.callback || !allowedFrontendOrigin(pending.frontendOrigin, config)) throw new HttpError(400, 'INVALID_OAUTH_STATE', '登录请求无效或已过期，请重新登录。');
      const code = url.searchParams.get('code');
      if (!code || code.length > 512 || url.searchParams.has('error')) throw new HttpError(400, 'OAUTH_CANCELLED', 'GitHub 登录未完成。');
      let exchange;
      try { exchange = await network('https://github.com/login/oauth/access_token', { method: 'POST', redirect: 'error', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify({ client_id: config.GITHUB_CLIENT_ID, client_secret: config.GITHUB_CLIENT_SECRET, code, redirect_uri: config.callback }) }); }
      catch { throw new HttpError(502, 'OAUTH_UNAVAILABLE', 'GitHub 登录暂时不可用。'); }
      const authorization = await exchange.json();
      if (!exchange.ok || typeof authorization.access_token !== 'string' || authorization.error) throw new HttpError(502, 'OAUTH_EXCHANGE_FAILED', 'GitHub 授权未完成，请重新登录。');
      const identity = await network('https://api.github.com/user', { redirect: 'error', headers: { Authorization: `Bearer ${authorization.access_token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'xiaoya-growth-worker', 'X-GitHub-Api-Version': '2022-11-28' } });
      const user = await identity.json();
      // @CfSecAICode 遵循消费金融安全编码 BE-AUTH-001 规范: OAuth 只验证身份，只有指定 numeric ID 可获个人数据会话。
      if (!identity.ok || !Number.isSafeInteger(user.id) || String(user.id) !== config.GITHUB_ALLOWED_USER_ID || typeof user.login !== 'string') throw new HttpError(403, 'IDENTITY_NOT_ALLOWED', '此 GitHub 账号无权访问个人记录。');
      const token = randomNonce();
      await stateStore(config, 'put', 'session', await digest(token), { user: { id: user.id, login: user.login } }, now() + SESSION_TTL);
      return popupResponse({ type: 'xiaoya-auth', request: pending.request, token }, pending.frontendOrigin);
    } catch (error) {
      const code = error instanceof HttpError ? error.code : 'OAUTH_UNAVAILABLE';
      return popupResponse({ type: 'xiaoya-auth', ...(pending ? { request: pending.request } : {}), error: code }, pending?.frontendOrigin || config.frontend.origin);
    }
  }

  return {
    // @CfSecAICode 遵循消费金融安全编码 BE-AUTH-001 规范: 仅供服务端任务，固定私人英语文件并复用私有仓校验及SHA条件保存，不新增公网免登录入口。
    englishRepository(config) {
      return {
        async read() { await privateRepo(config); return loadRecords(config, 'english'); },
        async write(snapshot, revision) {
          if (!SHA.test(revision || '')) throw new HttpError(400, 'INVALID_REVISION', '不能创建或覆盖未连接的英语记录。');
          const value = SyncModel.normalize('english', snapshot, VALID_IDS);
          if (!value) throw new HttpError(400, 'INVALID_SNAPSHOT', '不能清空私人英语记录。');
          await privateRepo(config);
          const result = await saveRecords(config, 'english', { snapshot: value, revision });
          if (result.conflict) throw new HttpError(409, 'VERSION_CONFLICT', '私人记录已更新，须重新合并。');
          return result;
        },
      };
    },
    async fetch(request, env) {
      let origin;
      try {
        const config = configuration(env);
        const url = new URL(request.url);
        if (url.origin !== config.worker.origin) throw new HttpError(400, 'INVALID_HOST', '服务地址无效。');
        if (url.pathname === '/auth/login' && request.method === 'GET') return responseHeaders(await login(url, config));
        if (url.pathname === '/auth/callback' && request.method === 'GET') return responseHeaders(await callback(request, url, config));
        if (!url.pathname.startsWith('/api/')) throw new HttpError(404, 'NOT_FOUND', '接口不存在。');
        const requestOrigin = request.headers.get('Origin');
        // @CfSecAICode 遵循消费金融安全编码 FE-CSRF-001 规范: 私有 API 同时校验允许的来源和显式 Bearer，不以 CORS 或 cookie 代替鉴权。
        if (!allowedFrontendOrigin(requestOrigin, config)) throw new HttpError(403, 'ORIGIN_NOT_ALLOWED', '此页面来源无权访问个人记录。');
        origin = requestOrigin;
        if (request.method === 'OPTIONS') return responseHeaders(new Response(null, { status: 204, headers: { 'Access-Control-Allow-Methods': 'GET, PUT, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '600' } }), origin);
        const current = await session(request, config);
        if (url.pathname === '/api/session' && request.method === 'GET') return responseHeaders(json({ user: current.user }), origin);
        if (url.pathname === '/api/logout' && request.method === 'POST') {
          await stateStore(config, 'delete', 'session', current.hash);
          return responseHeaders(json({ ok: true, revoked: true }), origin);
        }
        const reportPhoto = /^\/api\/vision\/photos\/(vision-[a-zA-Z0-9-]{1,80})(?:\/([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.(?:jpg|png|webp)))?$/.exec(url.pathname);
        if (reportPhoto) {
          // @CfSecAICode 遵循消费金融安全编码 BE-AUTH-001 规范: 先校验本人会话和私有仓，再进入固定视力附件目录。
          await privateRepo(config);
          return responseHeaders(await visionPhoto(request, config, reportPhoto[1], reportPhoto[2]), origin);
        }
        if (url.pathname === '/api/book-finder/accounts') {
          if (request.method !== 'GET') throw new HttpError(405, 'METHOD_NOT_ALLOWED', '请求方法不支持。');
          return responseHeaders(json(await bookFinderAccounts(config)), origin);
        }
        if (['/api/assistant', '/api/assistant/memory', '/api/assistant/search'].includes(url.pathname)) {
          // @CfSecAICode 遵循消费金融安全编码 BE-AUTH-001 规范: 全站检索、模型及记忆均通过同一固定本人numeric ID会话校验，客户端不能选择账号。
          const search = url.pathname.endsWith('/search');
          if (search ? request.method !== 'POST' : !['GET', 'POST'].includes(request.method)) throw new HttpError(405, 'METHOD_NOT_ALLOWED', '请求方法不支持。');
          if (typeof config.ASSISTANT !== 'function') throw new HttpError(503, 'AI_NOT_CONFIGURED', '全站搜索与智能服务尚未启用。');
          const memory = url.pathname.endsWith('/memory');
          const payload = request.method === 'POST' ? await readJson(request, 16_384) : memory ? { conversationId: url.searchParams.get('conversationId') || '' } : undefined;
          const result = await config.ASSISTANT(search ? 'search' : memory ? request.method === 'GET' ? 'remember' : 'forget' : request.method === 'GET' ? 'status' : 'ask', payload, assistantRepository(config));
          return responseHeaders(json(result.value || { code: result.code, message: result.message }, result.status || 200), origin);
        }
        if (['/api/xiaohuasheng/sync', '/api/xiaohuasheng/backup'].includes(url.pathname)) {
          if (typeof config.XIAOHUASHENG_SYNC !== 'function') throw new HttpError(503, 'XHS_NOT_CONFIGURED', '此后端尚未配置云端小花生读取。');
          const backup = url.pathname.endsWith('/backup');
          if (backup ? request.method !== 'POST' : !['GET', 'POST'].includes(request.method)) throw new HttpError(405, 'METHOD_NOT_ALLOWED', '请求方法不支持。');
          let snapshot;
          if (request.method === 'POST') {
            const raw = await readJson(request);
            if (backup) {
              try { snapshot = SyncModel.normalize('english', raw.snapshot, VALID_IDS); }
              catch { throw new HttpError(400, 'INVALID_SNAPSHOT', '英语备份格式无效，未更新任何记录。'); }
              if (!snapshot) throw new HttpError(400, 'INVALID_SNAPSHOT', '不能保存空备份。');
            } else if (!raw || typeof raw !== 'object' || Array.isArray(raw) || Object.keys(raw).length) throw new HttpError(400, 'INVALID_REQUEST', '同步不接受客户端账号或地址。');
          }
          const result = await config.XIAOHUASHENG_SYNC(backup ? 'backup' : request.method === 'GET' ? 'status' : 'start', snapshot);
          return responseHeaders(json(result.ok ? result.value : { code: result.code, message: result.message }, result.ok ? 200 : 503), origin);
        }
        const area = url.pathname === '/api/records' ? 'legacy' : /^\/api\/data\/(profile|growth|health|vision|english)$/.exec(url.pathname)?.[1];
        if (!area) throw new HttpError(404, 'NOT_FOUND', '接口不存在。');
        if (!['GET', 'PUT'].includes(request.method)) throw new HttpError(405, 'METHOD_NOT_ALLOWED', '请求方法不支持。');
        let incoming;
        if (request.method === 'PUT') {
          const raw = await readJson(request);
          if (!raw || typeof raw !== 'object' || !Object.hasOwn(raw, 'revision') || (raw.revision !== null && (typeof raw.revision !== 'string' || !SHA.test(raw.revision)))) throw new HttpError(400, 'INVALID_REVISION', '云端版本无效，请重新读取记录。');
          try { incoming = { snapshot: area === 'legacy' ? validateBackup(raw.snapshot, VALID_IDS) : SyncModel.normalize(area, raw.snapshot, VALID_IDS), revision: raw.revision }; }
          catch { throw new HttpError(400, 'INVALID_SNAPSHOT', '宝宝资料或技能记录格式无效。'); }
        }
        if (incoming?.snapshot === null) throw new HttpError(400, 'INVALID_SNAPSHOT', '不能用空文档覆盖记录。');
        await privateRepo(config);
        if (request.method === 'GET') return responseHeaders(json(await loadRecords(config, area)), origin);
        const result = await saveRecords(config, area, incoming);
        return responseHeaders(json(result.conflict ? { code: 'VERSION_CONFLICT', snapshot: result.snapshot, revision: result.revision, savedAt: result.savedAt } : result, result.conflict ? 409 : 200), origin);
      } catch (error) {
        // @CfSecAICode 遵循消费金融安全编码 BE-SECRET-001 规范: 对外错误只返回固定消息，不回显第三方响应、请求内容或凭据。
        const known = error instanceof HttpError;
        return responseHeaders(json({ code: known ? error.code : 'SERVICE_UNAVAILABLE', message: known ? error.message : '云端服务暂时不可用，请保留当前修改并稍后重试。' }, known ? error.status : 503), origin);
      }
    },
  };
}

export default createWorker();
