import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const M = require('../shared/sync-model.js');
const { createEngine } = require('../shared/sync-engine.js');
const growth = records => ({ version: 1, records });
const english = (vocabulary = 70, favorites = [], records = {}) => ({ version: 1, profile: { vocabulary, mode: 'audio' }, favorites, records });
const copy = value => structuredClone(value);
function harness(initial, cloud = null, area = 'growth') {
  let disk = copy(initial), remote = copy(cloud), rev = remote ? 1 : 0, offline = false;
  const entries = new Map(), requests = [];
  const empty = () => ({ enabled: false, base: null, incoming: null, conflict: null });
  const journal = {
    get: async key => copy(entries.get(key) || empty()),
    update: async (key, fn) => { const value = fn(copy(entries.get(key) || empty())); entries.set(key, copy(value)); return copy(value); },
  };
  const envelope = () => ({ snapshot: copy(remote), revision: remote ? String(rev) : null, savedAt: remote ? '2026-10-29T01:00:00Z' : null });
  let onPut = async () => {}, onGet = async () => {}, applyFailure = false;
  const adapter = {
    read: async () => copy(disk),
    apply: async (snapshot, base) => {
      if (applyFailure) throw new Error('模拟回执后页面关闭');
      const merged = M.merge(base, disk, snapshot);
      if (merged.conflicts.length) throw Object.assign(new Error('冲突'), { code: 'MERGE_CONFLICT', conflicts: merged.conflicts });
      disk = copy(merged.snapshot); return copy(disk);
    },
  };
  const request = async (_, method, body) => {
    requests.push({ method, body: copy(body) });
    if (offline) throw new Error('离线');
    if (method === 'GET') { await onGet(); return envelope(); }
    await onPut(body);
    if (body.revision !== (remote ? String(rev) : null)) throw Object.assign(new Error('并发'), { code: 'VERSION_CONFLICT' });
    remote = copy(body.snapshot); rev++;
    return envelope();
  };
  const make = async (options = {}) => {
    const engine = createEngine({ journal, request, debounceMs: 60000, retryMs: 60000, ...options });
    await engine.register(area, adapter); return engine;
  };
  return {
    area, make, entries, journal, requests, adapter,
    remote: () => copy(remote), disk: () => copy(disk), edit: value => { disk = copy(value); },
    offline: value => { offline = value; }, remoteEdit: value => { remote = copy(value); rev++; },
    onPut: fn => { onPut = fn; }, failApply: value => { applyFailure = value; },
    onGet: fn => { onGet = fn; },
  };
}
async function connect(h, engine) {
  engine.authenticate(true); await engine.enable(h.area, await engine.preview(h.area));
}

test('验证本人身份后，英语和成长等分类均自动接回既有云端，不上传空本机',async t=>{
  const h=harness(null,english(70,[],{book:{status:'done'}}),'english');
  const e=await h.make({autoConnect:true});t.after(()=>e.destroy());
  assert.equal(h.requests.length,0);
  await e.authenticate(true);
  assert.deepEqual(h.disk(),h.remote());
  assert.equal(e.states().english.enabled,true);
  assert.equal(e.states().english.pending,false);
  assert.equal(h.requests.some(item=>item.method==='PUT'),false);
  const other=harness(null,growth({book:{note:'keep'}}));
  const g=await other.make({autoConnect:true});t.after(()=>g.destroy());
  await g.authenticate(true);
  assert.equal(other.requests.length,1);
  assert.equal(g.states().growth.enabled,true);
  assert.deepEqual(other.disk(), other.remote());
});

test('首次自动接回保留双方独立记录；同字段差异交给原冲突流程',async t=>{
  const h=harness(english(70,[],{local:{status:'done'}}),english(70,[],{remote:{status:'done'}}),'english');
  const e=await h.make({autoConnect:true});t.after(()=>e.destroy());
  await e.authenticate(true);
  assert.deepEqual(Object.keys(h.disk().records).sort(),['local','remote']);
  assert.deepEqual(h.disk(),h.remote());
  const c=harness(english(70,[],{book:{note:'local'}}),english(70,[],{book:{note:'remote'}}),'english');
  const conflict=await c.make({autoConnect:true});t.after(()=>conflict.destroy());
  await conflict.authenticate(true);
  assert.equal(conflict.states().english.conflict.conflicts.length,1);
  assert.equal(c.disk().records.book.note,'local');
  assert.equal(c.remote().records.book.note,'remote');
  assert.equal(c.requests.some(item=>item.method==='PUT'),false);
});

test('空库先连接并在首次编辑后上传，旧暂停重新接通，退出后丢弃迟到结果',async t=>{
  const h=harness(null,null,'english');const e=await h.make({autoConnect:true});t.after(()=>e.destroy());
  await e.authenticate(true);
  assert.equal(e.states().english.enabled,true);
  assert.equal(h.requests.some(item=>item.method==='PUT'),false);
  h.edit(english()); await e.changed('english', { delay: 0 }); await e.sync('english');
  assert.deepEqual(h.remote(), english());
  const paused=harness(null,english(),'english');const p=await paused.make({autoConnect:true});t.after(()=>p.destroy());
  await p.disable('english');await p.authenticate(true);
  assert.equal(paused.requests.length,1);
  assert.equal(p.states().english.enabled,true);
  assert.deepEqual(paused.disk(), paused.remote());
  const late=harness(null,english(),'english');const l=await late.make({autoConnect:true});t.after(()=>l.destroy());
  let release,entered;const started=new Promise(resolve=>entered=resolve);
  late.onGet(async()=>{entered();await new Promise(resolve=>release=resolve);});
  const restoring=l.authenticate(true);await started;await l.authenticate(false);release();await restoring;
  assert.equal(l.states().english.enabled,false);
  assert.equal(late.disk(),null);
  assert.equal(late.requests.length,1);
});

test('已连接设备重新打开，身份确认即读取云端，不依赖轮询计时器', async t => {
  const h = harness(growth({})); let e = await h.make(); await connect(h, e); e.destroy();
  h.remoteEdit(growth({ a: { completedAt: '2026-10-29' } }));
  e = await h.make(); t.after(() => e.destroy());
  t.mock.timers.enable({ apis: ['setTimeout'] });
  await e.authenticate(true);
  assert.deepEqual(h.disk(), h.remote());
  assert.equal(e.states().growth.pending, false);
});

test('完成状态落库后直接上传；英语手记可单独防抖，不等待15秒', async t => {
  const h = harness(growth({})); const e = await h.make({ debounceMs: 0 });
  t.after(() => e.destroy()); await connect(h, e);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  h.edit(growth({ a: { completedAt: '2026-10-29' } }));
  await e.changed('growth'); await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(h.remote(), h.disk());
  h.edit(growth({ a: { completedAt: '2026-10-29', note: '输入中' } }));
  await e.changed('growth', { delay: 800 });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.remote().records.a.note, undefined);
  t.mock.timers.tick(800); await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(h.remote(), h.disk());
});

test('首次读取尚未返回时发生编辑，读完立即续传，不在请求期间忙循环', async t => {
  const h = harness(growth({})); const e = await h.make({ debounceMs: 0 });
  t.after(() => e.destroy()); await connect(h, e);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let release, entered;
  const started = new Promise(resolve => { entered = resolve; });
  h.onGet(async () => { entered(); await new Promise(resolve => { release = resolve; }); });
  const pulling = e.sync('growth'); await started;
  h.edit(growth({ a: { completedAt: '2026-10-29' } }));
  await e.changed('growth');
  t.mock.timers.tick(15000); await new Promise(resolve => setImmediate(resolve));
  h.onGet(async () => {}); release(); await pulling;
  t.mock.timers.tick(0); await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(h.remote(), h.disk());
  assert.equal(e.states().growth.pending, false);
});

test('三方合并分离完成日期、手记与删除，不丢掉另一端新增字段', () => {
  const base = growth({ a: { completedAt: '2026-10-28', note: '原文' } });
  const local = growth({ a: { note: '原文' } });
  const remote = growth({ a: { completedAt: '2026-10-28', note: '新手记' }, b: { note: '另一项' } });
  assert.deepEqual(M.merge(base, local, remote), { snapshot: growth({ a: { note: '新手记' }, b: { note: '另一项' } }), conflicts: [] });
});

test('英语收藏按成员合并，取消收藏与另一设备新增收藏同时保留', () => {
  const merged = M.merge(english(70, ['a']), english(70, ['b']), english(80, ['a', 'c'], { book: { note: '手记' } }));
  assert.deepEqual(merged, { snapshot: english(80, ['b', 'c'], { book: { note: '手记' } }), conflicts: [] });
});

test('两端分别删除最后两条记录时保留合法空记录表', () => {
  const base = growth({ a: { note: '甲' }, b: { note: '乙' } });
  const merged = M.merge(base, growth({ b: { note: '乙' } }), growth({ a: { note: '甲' } }));
  assert.deepEqual(merged, { snapshot: growth({}), conflicts: [] });
  assert.deepEqual(M.normalize('growth', merged.snapshot), growth({}));
});

test('预览只读，首次连接需要确认；空库不自动写默认资料', async t => {
  const h = harness(growth({ a: { note: '本机' } })); const e = await h.make(); t.after(() => e.destroy());
  e.authenticate(true); await e.sync('growth'); await e.preview('growth');
  assert.equal(h.requests.filter(r => r.method === 'PUT').length, 0);
  await e.enable('growth', await e.preview('growth'));
  assert.deepEqual(h.remote(), h.disk()); assert.equal(e.states().growth.pending, false);
});

test('预览后本机或云端变化必须重新预览，不能连接旧快照', async t => {
  const h = harness(growth({})); const e = await h.make(); t.after(() => e.destroy());
  const preview = await e.preview('growth'); h.edit(growth({ a: { note: '新内容' } }));
  await assert.rejects(e.enable('growth', preview), /记录已变化/);
  assert.equal(h.remote(), null);
});

test('断网编辑已存领域库，关闭重开后从持久基线恢复并重试', async t => {
  const h = harness(growth({})); let e = await h.make();
  await connect(h, e); h.offline(true); h.edit(growth({ a: { note: '离线保存' } }));
  await e.changed('growth'); await e.sync('growth'); assert.equal(e.states().growth.pending, true);
  assert.deepEqual(h.remote(), growth({})); e.destroy();
  e = await h.make(); t.after(() => e.destroy()); assert.equal(e.states().growth.pending, true);
  h.offline(false); e.authenticate(true); await e.sync('growth');
  assert.deepEqual(h.remote(), h.disk()); assert.equal(e.states().growth.pending, false);
});

test('双设备修改不同技能可合并；409重新读版本后再提交', async t => {
  const h = harness(growth({})); const e = await h.make(); t.after(() => e.destroy()); await connect(h, e);
  h.edit(growth({ a: { note: '本机新增' } }));
  let once = true; h.onPut(async () => { if (once) { once = false; h.remoteEdit(growth({ b: { note: '另一设备' } })); } });
  await e.sync('growth');
  assert.deepEqual(h.disk(), growth({ a: { note: '本机新增' }, b: { note: '另一设备' } }));
  assert.deepEqual(h.remote(), h.disk());
});

test('同字段冲突保持双方，选云端后保留其他本机字段', async t => {
  const h = harness(growth({ a: { note: '原文' } })); const e = await h.make(); t.after(() => e.destroy()); await connect(h, e);
  h.edit(growth({ a: { note: '本机' }, b: { note: '本机新增' } })); h.remoteEdit(growth({ a: { note: '云端' } }));
  await e.sync('growth'); const conflict = e.states().growth.conflict;
  assert.equal(conflict.conflicts.length, 1); assert.equal(h.disk().records.a.note, '本机'); assert.equal(h.remote().records.a.note, '云端');
  await e.resolve('growth', { [conflict.conflicts[0].key]: 'remote' });
  assert.deepEqual(h.disk(), growth({ a: { note: '云端' }, b: { note: '本机新增' } }));
  assert.equal(e.states().growth.conflict, null);
});

test('选择冲突后远端再变，过期选择不会覆盖新手记', async t => {
  const h = harness(growth({ a: { note: '原文' } })); const e = await h.make(); t.after(() => e.destroy()); await connect(h, e);
  h.edit(growth({ a: { note: '本机' } })); h.remoteEdit(growth({ a: { note: '云端一' } })); await e.sync('growth');
  const key = e.states().growth.conflict.conflicts[0].key;
  h.remoteEdit(growth({ a: { note: '云端二' } })); await e.resolve('growth', { [key]: 'local' });
  assert.equal(e.states().growth.conflict.conflicts[0].remote, '云端二'); assert.equal(h.remote().records.a.note, '云端二');
});

test('定时检查进行中确认云端选择，决议不会被旧检查覆盖，刷新后也不再冲突', async t => {
  const h = harness(growth({ a: { note: '原文' } })); let e = await h.make(); await connect(h, e);
  t.after(() => e.destroy());
  h.edit(growth({ a: { note: '本机' }, b: { note: '保留新增' } })); h.remoteEdit(growth({ a: { note: '云端' } }));
  await e.sync('growth');
  const reviewed = e.states().growth.conflict;
  let release, started;
  const entered = new Promise(resolve => { started = resolve; });
  h.onGet(async () => { started(); await new Promise(resolve => { release = resolve; }); });
  const polling = e.sync('growth'); await entered;
  const resolving = e.resolve('growth', { [reviewed.conflicts[0].key]: 'remote' }, reviewed);
  // 让确认操作与已读旧日志、尚未完成的定时请求交错。
  await new Promise(resolve => setImmediate(resolve)); h.onGet(async () => {}); release();
  await Promise.all([polling, resolving]);
  assert.equal(e.states().growth.conflict, null);
  assert.deepEqual(h.disk(), growth({ a: { note: '云端' }, b: { note: '保留新增' } }));
  e.destroy(); e = await h.make(); t.after(() => e.destroy()); e.authenticate(true); await e.sync('growth');
  assert.equal(e.states().growth.conflict, null); assert.equal(e.states().growth.pending, false);
  assert.deepEqual(h.disk(), h.remote());
});

test('请求期间继续编辑，在回执合入时保留新输入并再次排队', async t => {
  const h = harness(growth({ a: { note: '原文' } })); const e = await h.make(); t.after(() => e.destroy()); await connect(h, e);
  h.edit(growth({ a: { note: '第一版' } })); h.onPut(async () => { h.edit(growth({ a: { note: '继续输入' } })); });
  await e.sync('growth');
  assert.equal(h.disk().records.a.note, '继续输入'); assert.equal(h.remote().records.a.note, '第一版'); assert.equal(e.states().growth.pending, true);
  h.onPut(async () => {}); await e.sync('growth'); assert.deepEqual(h.disk(), h.remote());
});

test('批量决议可逐项覆盖，合入失败后刷新继续原回执，不重新要求选择', async t => {
  const h = harness(growth({ a: { note: '原文', completedAt: '2026-10-26' } })); let e = await h.make(); t.after(() => e.destroy()); await connect(h, e);
  h.edit(growth({ a: { note: '本机', completedAt: '2026-10-27' } }));
  h.remoteEdit(growth({ a: { note: '云端', completedAt: '2026-10-28' } })); await e.sync('growth');
  const reviewed = e.states().growth.conflict;
  const choices = Object.fromEntries(reviewed.conflicts.map(item => [item.key, 'remote']));
  choices[JSON.stringify(['records', 'a', 'note'])] = 'local';
  h.failApply(true); await e.resolve('growth', choices, reviewed);
  assert.ok((await h.journal.get('growth')).incoming);
  e.destroy(); h.failApply(false); e = await h.make(); e.authenticate(true); await e.sync('growth');
  assert.deepEqual(h.disk(), growth({ a: { note: '本机', completedAt: '2026-10-28' } }));
  assert.deepEqual(h.disk(), h.remote()); assert.equal(e.states().growth.conflict, null);
});

test('面板打开后另一任务发现新冲突，旧面板确认不能套用到未查看的新内容', async t => {
  const h = harness(growth({ a: { note: '原文' } })); const e = await h.make(); t.after(() => e.destroy()); await connect(h, e);
  h.edit(growth({ a: { note: '本机' } })); h.remoteEdit(growth({ a: { note: '云端一' } })); await e.sync('growth');
  const reviewed = e.states().growth.conflict;
  h.remoteEdit(growth({ a: { note: '云端二' } })); await e.sync('growth');
  await assert.rejects(e.resolve('growth', { [reviewed.conflicts[0].key]: 'local' }, reviewed), /冲突内容已变化/);
  assert.equal(h.remote().records.a.note, '云端二');
});

test('云端已确认而合入本机发生冲突，选择云端后回执清理并可持续同步', async t => {
  const h = harness(growth({ a: { note: '原文', completedAt: '2026-10-26' } })); const e = await h.make(); t.after(() => e.destroy()); await connect(h, e);
  h.edit(growth({ a: { note: '原文', completedAt: '2026-10-27' } }));
  h.remoteEdit(growth({ a: { note: '云端手记', completedAt: '2026-10-26' } }));
  h.onPut(async () => { h.edit(growth({ a: { note: '请求期间输入', completedAt: '2026-10-27' } })); });
  await e.sync('growth'); const reviewed = e.states().growth.conflict;
  assert.equal(reviewed.applying, true); assert.ok((await h.journal.get('growth')).incoming);
  h.onPut(async () => {});
  await e.resolve('growth', Object.fromEntries(reviewed.conflicts.map(item => [item.key, 'remote'])), reviewed);
  assert.equal((await h.journal.get('growth')).incoming, null); assert.equal(e.states().growth.conflict, null);
  await e.sync('growth');
  assert.deepEqual(h.disk(), growth({ a: { note: '云端手记', completedAt: '2026-10-27' } }));
  assert.deepEqual(h.remote(), h.disk());
});

test('云端确认后本机应用失败，重开从回执恢复，不将旧本机当成删除', async t => {
  const h = harness(growth({})); let e = await h.make(); await connect(h, e);
  h.remoteEdit(growth({ b: { note: '云端新增' } })); h.failApply(true); await e.sync('growth');
  assert.ok((await h.journal.get('growth')).incoming); assert.deepEqual(h.disk(), growth({})); e.destroy();
  h.failApply(false); e = await h.make(); t.after(() => e.destroy()); e.authenticate(true); await e.sync('growth');
  assert.equal((await h.journal.get('growth')).incoming, null); assert.deepEqual(h.disk(), h.remote());
});

test('注销与暂停后本机编辑继续保留，不发起云端写入', async t => {
  const h = harness(growth({})); const e = await h.make(); t.after(() => e.destroy()); await connect(h, e);
  e.authenticate(false); h.edit(growth({ a: { note: '未登录' } })); await e.changed('growth'); await e.sync('growth');
  assert.deepEqual(h.remote(), growth({})); e.authenticate(true); await e.disable('growth'); await e.sync('growth'); assert.deepEqual(h.remote(), growth({}));
});

test('档案与英语沿用同一机制，领域文件不会混写', async t => {
  for (const [area, value] of [['english', english(80, ['sss'], { sss: { status: 'using', note: '喜欢' } })], ['profile', { version: 1, name: '测试宝宝', birthDate: '2024-11-24' }]]) {
    const h = harness(value, null, area); const e = await h.make(); t.after(() => e.destroy()); await connect(h, e); assert.deepEqual(h.remote(), value);
  }
});

test('跨边界格式校验拒绝错误生日、未知技能、非法日期及凭据字段', () => {
  assert.throws(() => M.normalize('profile', { version: 1, name: '宝宝', birthDate: '2025-01-01' }));
  assert.throws(() => M.normalize('growth', growth({ unknown: {} }), new Set(['a'])));
  assert.throws(() => M.normalize('growth', growth({ a: { completedAt: '2026-02-30' } })));
  assert.throws(() => M.normalize('english', { ...english(), token: 'fake-NOT-A-CREDENTIAL' }));
  assert.throws(() => M.normalize('english', english(-1)));
});
