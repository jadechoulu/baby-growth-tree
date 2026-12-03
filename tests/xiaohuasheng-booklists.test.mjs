import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchOwnBooklists } from '../backend/xiaohuasheng-booklists.mjs';
const listing = (id = '10', extra = {}) => ({ pk: Number(id), userId: 123, name: 'Test list', bookCount: 1, listUserBooklistBook: [{ pk: 999, bookId: 100, guid: 'test-guid', name: 'A Test Book', userName: 'private' }], ...extra });
function network({created=['10'],favorite=[],details={},repeat=false}={}) {
  return async (url, options) => {
    assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');assert.equal(options.headers?.Authorization,undefined);
    if(url.includes('QueryMyBookListMore')){
      const form=new URLSearchParams(options.body),ids=form.get('type')==='1'?created:favorite;
      const offset=Number(form.get('offset')),page=repeat?ids:ids.slice(offset,offset+30);
      return Response.json([page.map(id=>`<a href="/read/userbooklist_${id}">list</a>`).join(''),String(page.length)]);
    }
    const id=url.split('/').at(-1);return Response.json(details[id]||listing(id));
  };
}
test('自建和收藏去重、分页完整，白名单保留成员双ID而非关系ID',async()=>{
  const result=await fetchOwnBooklists({owner:'123',network:network({favorite:['10']}),now:()=>0});
  assert.equal(result.complete,true);assert.deepEqual(result.lists[0].kinds,['created','favorite']);
  assert.deepEqual(result.lists[0].books,[{bookId:'test-guid',appBookId:'100',title:'A Test Book',isCollection:false}]);
  assert.doesNotMatch(JSON.stringify(result),/userName|userId|999|private/);
  const ids=Array.from({length:31},(_,i)=>String(10+i));
  assert.equal((await fetchOwnBooklists({owner:'123',network:network({created:ids})})).lists.length,31);
});
test('缺成员、错误创建者和重复分页不标完整',async()=>{
  for(const details of [{10:listing('10',{bookCount:2})},{10:listing('10',{userId:456})}])await assert.rejects(fetchOwnBooklists({owner:'123',network:network({details})}),/INCOMPLETE/);
  await assert.rejects(fetchOwnBooklists({owner:'123',network:network({created:Array.from({length:30},(_,i)=>String(i+1)),repeat:true})}),/INCOMPLETE/);
  await assert.rejects(fetchOwnBooklists({owner:'123',network:async()=>Response.json(['<a href="/read/userbooklist_10">x</a>','2'])}),/INCOMPLETE/);
});
