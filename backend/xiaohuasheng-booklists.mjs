// 本人创建／收藏的原站可见书单。与单册详情中的社区推荐书单分开。
const id = value => /^[1-9][0-9]{0,19}$/.test(String(value));
const guid = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(value);
const fail = () => { throw new Error('XHS_BOOKLISTS_INCOMPLETE'); };
export async function fetchOwnBooklists({ owner, network = fetch, now = Date.now, history = async () => {} }) {
  if (!id(owner)) fail();
  async function json(url, options = {}) {
    // @CfSecAICode 遵循消费金融安全编码 BE-SECRET-001 规范: 只访问固定原站可见书单接口，不把App授权、GitHub会话或Cookie传给网页端。
    const response = await network(url, { ...options, redirect: 'error', credentials: 'omit', signal: AbortSignal.timeout(25000) });
    if (!response.ok) fail();
    const text = await response.text(); if (text.length > 8 * 1024 * 1024) fail();
    const value = JSON.parse(text); await history(value); return value;
  }
  const found = new Map(), pages = [];
  for (const [type, kind] of [[1, 'created'], [2, 'favorite']]) {
    const seen = new Set(); let offset = 0, complete = false;
    for (let page = 0; page < 100; page++) {
      const value = await json('https://www.xiaohuasheng.cn/My/QueryMyBookListMore', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ visitUserId: String(owner), type: String(type), offset: String(offset), limit: '30' }).toString() });
      if (!Array.isArray(value) || value.length !== 2 || typeof value[0] !== 'string' || !/^\d+$/.test(String(value[1]))) fail();
      const count = Number(value[1]), ids = [...new Set([...value[0].matchAll(/\/read\/userbooklist_([1-9][0-9]{0,19})(?=["'/?#\s<])/g)].map(match => match[1]))];
      if (count > 30 || ids.length !== count || ids.some(key => seen.has(key))) fail();
      pages.push({ kind, offset, returned: count });
      for (const key of ids) { seen.add(key); if (!found.has(key)) found.set(key, { id: key, kinds: [] }); found.get(key).kinds.push(kind); }
      offset += count;
      if (count < 30) { complete = true; break; }
    }
    if (!complete) fail();
  }
  const lists = [];
  for (const list of found.values()) {
    const value = await json('https://m.xiaohuasheng.cn/api/mobileSite/getBooklistReviewWithUser/' + list.id);
    if (String(value?.pk) !== list.id || list.kinds.includes('created') && String(value.userId) !== String(owner) || typeof value.name !== 'string' || !value.name.trim() || value.name.length > 1000 || !Number.isSafeInteger(value.bookCount) || value.bookCount < 0 || !Array.isArray(value.listUserBooklistBook) || value.listUserBooklistBook.length !== value.bookCount) fail();
    const seen = new Set();
    // @CfSecAICode 遵循消费金融安全编码 BE-AUTH-002 规范: 成员仅保留书目身份、题名，不带创建者、孩子、评论或书单中的用户状态。
    const books = value.listUserBooklistBook.map(book => {
      if (!id(book.bookId) || !guid(book.guid) || typeof book.name !== 'string' || !book.name.trim() || book.name.length > 1000 || seen.has(book.guid)) fail();
      seen.add(book.guid); return { bookId: book.guid, appBookId: String(book.bookId), title: book.name, isCollection: book.isTaoxiBook === 1 || book.isTaoxiBook === true };
    });
    lists.push({ ...list, title: value.name, bookCount: books.length, books });
  }
  return { version: 1, accountId: String(owner), fetchedAt: new Date(now()).toISOString(), complete: true, visibility: 'public', pages, lists };
}

// 本机Python执行器复用同一读取器；原始证据只写入调用方指定的私有历史目录。
if (process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href) {
  const { writeFile } = await import('node:fs/promises');
  const { join } = await import('node:path');
  let index = 0;
  try {
    const result = await fetchOwnBooklists({ owner: process.argv[2], history: value => writeFile(join(process.argv[3], 'booklists-response-' + index++ + '.json'), JSON.stringify(value), { mode: 0o600, flag: 'wx' }) });
    process.stdout.write(JSON.stringify(result));
  } catch { process.stdout.write(JSON.stringify({ version: 1, complete: false, visibility: 'public' })); process.exitCode = 1; }
}
