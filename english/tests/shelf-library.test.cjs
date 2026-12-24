const test=require('node:test'),assert=require('node:assert/strict');
const Shelf=require('../shelf-library.js'),BP=require('../book-progress.js');
const options={plans:{plans:[]},directory:{books:[]},catalog:{series:[]},liao:{books:[{title:'Already Here'}]}};
function book(bookId,extra={}){return {bookId,appBookId:String(bookId.charCodeAt(0)),title:'Book '+bookId,language:'英文',read:false,isCollection:false,...extra};}
function snapshot(books){return {schemaVersion:1,sourceKind:'xiaohuasheng_bookcase_read',authenticated:true,complete:true,accountId:'owner',snapshotId:'shelf-1',fetchedAt:'2026-11-09T00:00:00Z',wholeBookcaseCount:books.length,books:books.filter(b=>b.read).map(b=>({bookId:b.bookId,appBookId:b.appBookId,title:b.title})),shelfCatalog:{version:1,complete:true,total:books.length,books}};}
test('用户指定的Lovevery和工地展示归组复用单册完成，标签只留在私人元信息',()=>{
  const entries=[book('a',{catalogTags:['英文','lovevery绘本'],read:true}),book('b',{publisher:'Lovevery.com'}),book('c',{seriesTitle:'Lovevery'}),book('d',{title:'Mighty, Mighty Construction Site'}),book('e',{series:{id:'set',appBookId:'901',title:'晚安工地上的车'}}),book('f',{title:'Construction Site: Road Crew, Coming Through!'}),book('g',{title:'A Lovevery Review'})];
  const first=Shelf.apply({},snapshot(entries),options),records={...first.changes,...BP.manualUpdate({},'shelf-book-owner-b',true)},before=structuredClone(records),groups=Shelf.groups(records,options);
  const love=groups.find(group=>group.title==='Lovevery'),site=groups.find(group=>group.title==='Construction Site');
  assert.equal(love.total,3);assert.equal(love.completed,2);assert.equal(site.total,3);assert.equal(site.completed,0);
  assert.equal(groups.length,3,'题名含品牌但无标签或出版依据不自动归组');
  assert.deepEqual(records,before);assert.deepEqual(Shelf.metadata(records).find(b=>b.bookId==='a').catalogTags,['英文','lovevery绘本']);
  assert.deepEqual(Shelf.apply(records,snapshot(entries),options).changes,{});
});
test('培生上辑48册外站身份逐册回归同版公共目录，旧私人勾选同步后复用',()=>{
  const directory=require('../data/resource-books.json'),books=directory.books.filter(book=>book.sourceIds?.includes('pearson-basic-upper-xhs-20261114'));
  assert.equal(books.length,48);assert.equal(new Set(books.map(book=>book.externalIdentityEvidence.xiaohuasheng.bookNumber)).size,48);
  const entries=books.map((b,i)=>book(b.externalIds.xiaohuasheng.at(-1),{appBookId:b.externalIdentityEvidence.xiaohuasheng.appBookId,title:b.externalIdentityEvidence.xiaohuasheng.originalTitle,read:i===0})),snap=snapshot(entries);
  const config={...options,directory};
  for(const entry of entries)assert.equal(BP.matchEntry(options.plans,entry,directory,options.catalog).candidates.length,1);
  const legacy=Shelf.apply({},snap,options).changes,manual=BP.manualUpdate({},'shelf-book-owner-'+entries[1].bookId,true),saved={...legacy,...manual};
  const result=Shelf.apply(saved,snap,config),records={...saved,...result.changes};
  assert.equal(Shelf.groups(records,config).length,0,'公共目录身份去除全部培生基础词汇书架');
  const state0=BP.bookState(records,books[0].id,config.directory);assert.equal(state0.done,true,'第一条基础词汇应沿用外部事实:'+JSON.stringify(state0));
  const state1=BP.bookState(records,books[1].id,config.directory);assert.equal(state1.manual,true,'第二条基础词汇应沿用手工事实:'+JSON.stringify(state1));
  assert.equal(BP.bookState(records,books[2].id,config.directory).done,false);
});
test('旧快照缺少新增元信息时保留已核标签，显式空值可撤回且不同身份不继承',()=>{
  const first=Shelf.apply({},snapshot([book('a',{catalogTags:['Lovevery'],publisher:'Lovevery.com'})]),options).changes;
  assert.deepEqual(Shelf.apply(first,snapshot([book('a')]),options).changes,{});
  const cleared=Shelf.apply(first,snapshot([book('a',{catalogTags:[],publisher:''})]),options).changes;
  assert.deepEqual(Shelf.metadata({...first,...cleared})[0].catalogTags,[]);
  assert.equal(Shelf.metadata({...first,...cleared})[0].publisher,'');
  const changed=Shelf.apply(first,snapshot([book('a',{appBookId:'999'})]),options).changes;
  assert.equal(Shelf.metadata({...first,...changed})[0].catalogTags,undefined);
});
test('英文版本按真实套系归组，中文、双语、未知语言与廖彩杏作品不进入其他',()=>{
  const series={id:'set',appBookId:'901',title:'A Real Series'};
  const snap=snapshot([book('a',{series,read:true}),book('b',{series}),book('c',{language:'中文'}),book('d',{language:''}),book('e',{language:'中英双语'}),book('f',{title:'双语故事'}),book('g',{title:'Already Here'})]);
  const r=Shelf.apply({},snap,options),groups=Shelf.groups(r.changes,options);
  assert.equal(groups.length,1);assert.equal(groups[0].total,2);assert.equal(groups[0].completed,1);assert.equal(groups[0].status,'using');
  assert.equal(BP.bookState(r.changes,'shelf-book-owner-a').external.length,1);
  assert.ok(!JSON.stringify(r.changes).includes('Book c'));
});
test('公共单册只排除本册，公共套系来源不隐藏未收录的同套或另版单册',()=>{
  const series={id:'set',appBookId:'901',title:'Set'},snap=snapshot([book('a',{series}),book('b',{series})]);
  const config={...options,directory:{books:[{id:'public-a',resourceId:'r',title:'Public A',externalIds:{xiaohuasheng:['a']}}]}};
  const remaining=Shelf.groups(Shelf.apply({},snap,config).changes,config);
  assert.equal(remaining.length,1);assert.deepEqual(remaining[0].books.map(b=>b.bookId),['b']);
  const source={...options,resources:[{id:'r',title:'Other name',appearances:[{}]}],catalog:{series:[{resourceId:'r',sources:[{url:'https://www.xiaohuasheng.cn/series/set'}]}]}};
  assert.equal(Shelf.groups(Shelf.apply({},snap,source).changes,source)[0].total,2);
});
test('有内容专区但没有公共单册完成映射的套系仍保留书架与阅读状态',()=>{
  const series={id:'hello-set',appBookId:'901',title:'Magazine Collection'};
  const config={...options,collections:[{externalIds:{xiaohuashengSeries:['hello-set']}}]};
  const saved=Shelf.apply({},snapshot([book('a',{series,read:true}),book('b',{series})]),config).changes;
  const groups=Shelf.groups(saved,config);
  assert.equal(groups.length,1);assert.equal(groups[0].total,2);assert.equal(groups[0].completed,1);
  assert.equal(BP.bookState(saved,'shelf-book-owner-a').done,true);
});

test('同名不同外部身份不硬绑；无套系依据保留独立单本',()=>{
  const snap=snapshot([book('a',{title:'Same'}),book('b',{title:'Same'})]);
  const config={...options,directory:{books:[{id:'public',title:'Same',externalIds:{xiaohuasheng:['other']}}]}};
  assert.equal(Shelf.groups(Shelf.apply({},snap,config).changes,config).length,2);
});
test('已核ISBN的大猫外站身份复用公共单册，历史书架入口不重复保留套系',()=>{
  const directory=require('../data/resource-books.json');
  const ids=['751ac6c5ea923304','c6a797906f523304','699a5ecd0ac38d17','bfbca1953089c4a7','ab52f82fbf170c73'];
  const series={id:'synthetic-series',appBookId:'901',title:'Synthetic Series'};
  const entries=ids.map((id,i)=>book(id,{appBookId:String(directory.books.find(b=>b.externalIds?.xiaohuasheng?.includes(id))?.appBookId||9000+i),title:'Synthetic Book '+i,series,read:i===0}));
  const config={...options,directory};
  const legacy=Shelf.apply({},snapshot(entries),options).changes;
  assert.equal(Shelf.groups(legacy,options).length,1);
  assert.equal(Shelf.groups(legacy,config).length,0,'公共身份补齐后旧私人目录也即时去重');
  const result=Shelf.apply(legacy,snapshot(entries),config),records={...legacy,...result.changes};
  assert.equal(result.matched.length,1,'只导入合成快照中标为已读的一册');
  assert.ok(entries.every(entry=>BP.matchEntry(options.plans,entry,directory,options.catalog).candidates.length===1));
  assert.equal(Shelf.groups(records,config).length,0);
  assert.equal(BP.bookState(records,'book-0060dd08ba449561').done,true);
  assert.equal(BP.bookState(records,'book-7050d391b5ec6563').done,false);
});
test('反复同步幂等，手工勾选共用记录；原站改为未读只撤回外部勾选',()=>{
  const snap=snapshot([book('a',{read:true}),book('b')]),first=Shelf.apply({},snap,options),records={...first.changes,...BP.manualUpdate({},'shelf-book-owner-b',true)};
  assert.deepEqual(Shelf.apply(records,snap,options).changes,{});
  const next=Shelf.apply(records,snapshot([book('a'),book('b')]),options),saved={...records,...next.changes};
  assert.equal(BP.bookState(saved,'shelf-book-owner-a').done,false);assert.equal(BP.bookState(saved,'shelf-book-owner-b').done,true);
});
test('旧快照不清空私人目录，缺页、重复ID和跨源图片均拒绝整个事务',()=>{
  const snap=snapshot([book('a')]),first=Shelf.apply({},snap,options).changes;
  const old={...snap};delete old.shelfCatalog;
  assert.ok(!Object.keys(Shelf.apply(first,old,options).changes).some(key=>key.startsWith(Shelf.PREFIX)));
  for(const change of [s=>s.shelfCatalog.complete=false,s=>s.shelfCatalog.books.push(book('a')),s=>s.shelfCatalog.books[0].cover='https://evil.example/img',s=>s.shelfCatalog.books[0].read=true]){
    const bad=structuredClone(snap);change(bad);assert.throws(()=>Shelf.apply(first,bad,options));assert.equal(Object.values(first)[0].status,'using');
  }
});
test('离开书架只隐藏元信息，旧完成与手工记录不丢失；扩展公共目录沿身份复用完成',()=>{
  const first=Shelf.apply({},snapshot([book('a',{read:true}),book('b')]),options).changes;
  const saved={...first,...BP.manualUpdate({},'shelf-book-owner-a',true)};
  const next=Shelf.apply(saved,snapshot([book('b')]),options);
  assert.equal(Shelf.groups({...saved,...next.changes},options).length,1);assert.equal(BP.bookState(saved,'shelf-book-owner-a').done,true);
  const expanded={...options,directory:{books:[{id:'public-a',resourceId:'r',title:'A',externalIds:{xiaohuasheng:['a']}}]}};
  const migrated=Shelf.apply(saved,snapshot([book('a',{read:true})]),expanded),records={...saved,...migrated.changes};
  assert.equal(BP.bookState(records,'public-a').done,true);assert.equal(BP.bookState(records,'public-a').manual,true);
  assert.equal(Shelf.groups(records,expanded).length,0);
  const bad=snapshot([book('a',{read:true,appBookId:'999'})]),conflict=Shelf.apply(saved,bad,expanded);
  assert.equal(conflict.ambiguous.length,1);assert.ok(!conflict.changes[BP.MANUAL+'public-a']);
});
test('私人书架元信息通过英语备份与云端规范化，不混入公共目录',()=>{
  const Sync=require('../../shared/sync-model.js');
  const records=Shelf.apply({},snapshot([book('a',{read:true,cover:'https://img.xiaohuasheng.cn/test.jpg'})]),options).changes;
  const normalized=Sync.normalize('english',{version:1,profile:{vocabulary:0,mode:"audio"},favorites:[],records});
  assert.deepEqual(normalized.records,records);assert.equal(Shelf.groups(normalized.records,options)[0].completed,1);
});
test('套装完整目录展开，套装已读不能完成子册，同册在书架和套装只计一次',()=>{
  const parent=book('p',{isCollection:true,read:true}),child=book('a',{read:true}),snap=snapshot([parent,child]);
  const series={id:'p',appBookId:parent.appBookId,title:parent.title};
  snap.shelfCatalog.collections=[{parentId:'p',appBookId:parent.appBookId,title:parent.title,total:2,complete:true,books:[{...child,series},book('b',{series})]}];
  const groups=Shelf.groups(Shelf.apply({},snap,options).changes,options);
  assert.equal(groups.length,1);assert.equal(groups[0].total,2);assert.equal(groups[0].completed,1);
  delete snap.shelfCatalog.collections;assert.throws(()=>Shelf.apply({},snap,options));
});
test('同步进度一次备份保存书架与勾选，云端失败仍保留本机；校验失败不保存',async()=>{
  const X=require('../xiaohuasheng-sync.js'),snap=snapshot([book('a',{read:true})]);
  Object.assign(snap,{transport:'xiaohuasheng-app-api',predicate:'readedFlag=1'});
  let records={},backups=0,saves=0;
  const input={location:{protocol:'http:',hostname:'localhost'},getRecords:()=>records,read:async()=>snap,apply:(records,snapshot)=>Shelf.apply(records,snapshot,options),backup:async base=>{assert.equal(base,records);backups++;},save:changes=>{records={...records,...changes};saves++;return true;},cloud:{sync:async()=>({ok:false,status:'auth-required'})}};
  const result=await X.synchronize(input);
  assert.equal(backups,1);assert.equal(saves,1);assert.equal(result.receipt.shelf.books,1);assert.equal(result.cloud.ok,false);
  assert.equal(Shelf.groups(records,options)[0].completed,1);
  snap.shelfCatalog.complete=false;
  await assert.rejects(X.synchronize(input));assert.equal(saves,1);
  await assert.rejects(X.synchronize({...input,read:async()=>({...snap,accountId:'other'})}),error=>error.code==='ACCOUNT_MISMATCH');
});

test('私人单册主题派生与公共筛选共用，套系主题不传播，完成与元信息不被修改',()=>{
  const T=require('../topics.js'),LB=require('../library-books.js'),classifier=require('../title-topic-rules.js').create(require('../data/material-topic-rules.json'),T);
  const series={id:'set',appBookId:'901',title:'Animal Series'};
  const entries=[book('a',{title:'Wake Up!',series,read:true}),book('b',{title:'My Shoes',series}),book('c',{title:'Mystery Title',series})];
  const records=Shelf.apply({},snapshot(entries),options).changes,before=structuredClone(records);
  const derived=Shelf.entries(records,{...options,topics:T,titleClassifier:classifier});
  assert.equal(derived.length,3);assert.equal(derived[0].id,'shelf-book-owner-a');
  const selected=LB.seriesFilter(derived,{topic:'daily',subtopic:'daily.wake'});
  assert.deepEqual(selected.map(book=>book.bookId),['a']);assert.equal(BP.bookState(records,selected[0].id).done,true);
  assert.equal(LB.seriesFilter(derived,{topic:'animals'}).length,0,'套系题名不被当作所有单册主题');
  assert.equal(LB.seriesFilter(derived,{topic:'clothing',subtopic:'clothing.shoes'}).length,1);
  assert.equal(LB.seriesFilter(derived,{topic:'daily',subtopic:'clothing.shoes'}).length,0);
  assert.equal(LB.seriesGroups(derived,{sources:[]}).length,1);
  assert.deepEqual(T.patterns('book',derived[0]),[]);assert.equal(T.entryEvidence('book',derived[0]).status,'title-fallback');
  assert.deepEqual(records,before);assert.ok(!JSON.stringify(records).includes('topicRecord'));
});
test('私人书目只在唯一精确ISBN时复用已核单册主题，同名与多版不借用',()=>{
  const T=require('../topics.js'),classifier=require('../title-topic-rules.js').create(require('../data/material-topic-rules.json'),T);
  const entries=[book('a',{title:'Unknown Story',isbn:'9781234567897'}),book('b',{title:'Public Book'})],records=Shelf.apply({},snapshot(entries),options).changes;
  const publicBook={id:'public',resourceId:'public-series',title:'Public Book',isbn:'9781234567897',topics:['daily.wake'],topicStatus:'content-verified'};
  const derived=Shelf.entries(records,{...options,directory:{books:[publicBook]},topics:T,titleClassifier:classifier});
  assert.deepEqual(T.entryTopics('book',derived.find(book=>book.bookId==='a')),['daily.wake']);
  assert.deepEqual(T.entryTopics('book',derived.find(book=>book.bookId==='b')),[]);
  const multiple=Shelf.entries(records,{...options,directory:{books:[publicBook,{...publicBook,id:'second'}]},topics:T,titleClassifier:classifier});
  assert.deepEqual(T.entryTopics('book',multiple.find(book=>book.bookId==='a')),[]);
});
test('其他书架共用两级主题，主题与搜索状态取交集，完整进度分母不随筛选变化',()=>{
  const topics=require('../topics.js'),series={id:'set',appBookId:'901',title:'A Real Series'};
  const records=Shelf.apply({},snapshot([book('a',{series,read:true}),book('b',{series,title:'Banana Picnic'}),book('c')]),options).changes;
  const groups=Shelf.groups(records,options),original=JSON.stringify({records,groups});
  const config={...options,topics,topicDirectory:{books:[
    {title:'Verified Animal',topics:['animals.pets'],topicStatus:'content-verified',externalIds:{xiaohuasheng:['a']}},
    {title:'Verified Food',topics:['food.fruit'],topicStatus:'classification-verified',externalIds:{xiaohuasheng:['b']}},
    {title:'Book c',topics:['animals.pets'],topicStatus:'title-fallback',externalIds:{xiaohuasheng:['wrong-id']}}
  ]}};
  const animals=Shelf.filterGroups(groups,{topic:'animals',status:'using',query:'real'},config);
  assert.equal(animals.length,1);assert.equal(animals[0].matchedTotal,1);
  assert.equal(animals[0].matchingBooks[0].bookId,'a');assert.equal(animals[0].total,2);assert.equal(animals[0].completed,1);
  assert.equal(Shelf.filterGroups(groups,{topic:'animals',subtopic:'animals.sea'},config).length,0);
  assert.equal(Shelf.filterGroups(groups,{topic:'animals',subtopic:'animals.pets',status:'done'},config).length,0);
  assert.equal(Shelf.filterGroups(groups,{topic:'animals',query:'picnic'},config).length,0,'不同单册的搜索与主题不能拼成一次命中');
  assert.deepEqual(Shelf.filterGroups(groups,{topic:'pending'},config).flatMap(g=>g.matchingBooks.map(b=>b.bookId)),['c']);
  assert.equal(Shelf.filterGroups(groups,{topic:'all'},config).reduce((n,g)=>n+g.matchedTotal,0),3);
  assert.equal(JSON.stringify({records,groups}),original,'筛选不修改个人记录或原完整套系');
});

test('其他主题只按外站稳定单册身份复用，不借同名、套装或未核主题',()=>{
  const topics=require('../topics.js');
  const config={...options,topics,topicDirectory:{books:[
    {title:'Book a',topics:['animals.pets'],topicStatus:'content-verified',externalIds:{xiaohuasheng:['other']}},
    {title:'parent',topics:['animals.wild'],topicStatus:'content-verified',externalIds:{xiaohuasheng:['parent']}},
    {title:'Book a',topics:['food'],topicStatus:'pending',externalIds:{xiaohuasheng:['a']}}
  ]}};
  const records=Shelf.apply({},snapshot([book('a',{series:{id:'parent',appBookId:'901',title:'parent'}})]),options).changes;
  const groups=Shelf.groups(records,options);
  assert.equal(Shelf.filterGroups(groups,{topic:'animals'},config).length,0);
  assert.equal(Shelf.filterGroups(groups,{topic:'pending'},config).length,1);
});

test('来源分类优先，缺失时题名推测参与筛选并保留可见来源标记',()=>{
  const topics=require('../topics.js'),config={...options,topics,topicDirectory:{books:[
    {topics:['body'],topicStatus:'title-inferred',externalIds:{xiaohuasheng:['a']}},
    {topics:['animals.pets'],topicStatus:'content-verified',externalIds:{xiaohuasheng:['a']}},
    {topics:['transport.land'],topicStatus:'title-inferred',externalIds:{xiaohuasheng:['b']}}
  ]}};
  const records=Shelf.apply({},snapshot([book('a'),book('b')]),options).changes,groups=Shelf.groups(records,options);
  assert.equal(Shelf.filterGroups(groups,{topic:'body'},config).length,0);
  assert.equal(Shelf.filterGroups(groups,{topic:'animals'},config)[0].matchingBooks[0].topicStatus,'content-verified');
  const guessed=Shelf.filterGroups(groups,{topic:'transport'},config)[0].matchingBooks[0];
  assert.equal(guessed.bookId,'b');assert.equal(guessed.topicStatus,'title-inferred');
  assert.equal(Shelf.filterGroups(groups,{topic:'pending'},config).length,0);
});

test('公共单册去重核对双ID与唯一性，冲突和另版仍留在其他',()=>{
  const snap=snapshot([book('a'),book('b'),book('c'),book('d')]);
  const config={...options,directory:{books:[
    {id:'public-a',appBookId:book('a').appBookId,externalIds:{xiaohuasheng:['a']}},
    {id:'public-b',appBookId:'999',externalIds:{xiaohuasheng:['b']}},
    {id:'public-c1',externalIds:{xiaohuasheng:['c']}},
    {id:'public-c2',externalIds:{xiaohuasheng:['c']}}
  ]}};
  const records=Shelf.apply({},snap,config).changes;
  assert.deepEqual(Shelf.groups(records,config).flatMap(g=>g.books.map(b=>b.bookId)).sort(),['b','c','d']);
});

test('其他主题公共索引只含公共元信息，主题与外站身份有效且不公开私人事实',()=>{
  const topics=require('../topics.js'),data=require('../data/shelf-book-topics.json'),guids=new Set();
  assert.equal(data.version,1);assert.ok(data.books.length>0);
  for(const entry of data.books){
    assert.ok(['content-verified','classification-verified','title-inferred'].includes(entry.topicStatus));
    assert.ok(entry.topicEvidence.length>0&&entry.topicEvidence.every(item=>item.basis));
    assert.ok(entry.topics.length>0&&entry.topics.every(id=>topics.node(id)));
    for(const guid of entry.externalIds.xiaohuasheng){assert.equal(guids.has(guid),false);guids.add(guid);}
    assert.ok(Object.keys(entry).every(key=>['title','externalIds','topics','topicStatus','topicEvidence'].includes(key)));
  }
});

test('私人单册检索优先读取已核外站主题，保留推测标记和完整套系进度',()=>{
  const topics=require('../topics.js'),classifier={classify:()=>({topics:['body'],patterns:[],status:'title-fallback'})};
  const records=Shelf.apply({},snapshot([book('a',{read:true}),book('b')]),options).changes,before=structuredClone(records);
  const derived=Shelf.entries(records,{...options,topics,titleClassifier:classifier,topicDirectory:{books:[
    {topics:['animals.pets'],topicStatus:'content-verified',topicEvidence:[{basis:'内容核对'}],externalIds:{xiaohuasheng:['a']}},
    {topics:['transport.land'],topicStatus:'title-inferred',topicEvidence:[{basis:'按标题推测'}],externalIds:{xiaohuasheng:['b']}}
  ]}});
  assert.deepEqual(topics.entryTopics('book',derived.find(b=>b.bookId==='a')),['animals.pets']);
  assert.equal(topics.entryEvidence('book',derived.find(b=>b.bookId==='b')).status,'title-inferred');
  assert.equal(BP.bookState(records,derived.find(b=>b.bookId==='a').id).done,true);
  assert.deepEqual(records,before);
});

test('书单中的套装按已核外站身份展开逐册，沿用成员事实且不重复计数',()=>{
  const series={id:'p',appBookId:'112',title:'Red set'};
  const parent=book('p',{isCollection:true,read:true});
  const children=[book('a',{title:'Red A',series,read:true}),book('b',{title:'Red B',series})];
  const snap=snapshot([parent,...children]);
  snap.shelfCatalog.collections=[{parentId:'p',appBookId:'112',complete:true,total:2,books:children}];
  snap.shelfCatalog.booklists={version:1,accountId:'owner',fetchedAt:snap.fetchedAt,complete:true,visibility:'public',lists:[{id:'11',title:'Red album',kinds:['created'],bookCount:1,books:[parent]}]};
  const records=Shelf.apply({},snap,options).changes,album=Shelf.booklistGroups(records,options)[0];
  assert.equal(album.bookCount,1,'原书单仍保留套装这一项');
  assert.equal(album.total,2,'详情分母来自完整套装成员');
  assert.deepEqual(album.books.map(item=>item.title),['Red A','Red B']);
  assert.equal(album.completed,1,'套装已读不传播给未读成员');
  assert.ok(album.books.every(item=>item.id!=='shelf-book-owner-p'));
  const duplicate=structuredClone(snap);duplicate.shelfCatalog.booklists.lists[0].books=[parent,children[0]];duplicate.shelfCatalog.booklists.lists[0].bookCount=2;
  assert.equal(Shelf.booklistGroups(Shelf.apply({},duplicate,options).changes,options)[0].total,2,'套装与成员同时加入书单时仍只显示一册一次');
  const unmarked=structuredClone(snap);unmarked.shelfCatalog.books[0].isCollection=false;unmarked.shelfCatalog.booklists.lists[0].books[0].isCollection=false;unmarked.shelfCatalog.collections=[];
  const directory={books:[...children.map(child=>({id:'public-'+child.bookId,resourceId:'r',title:child.title,appBookId:Number(child.appBookId),externalIds:{xiaohuasheng:[child.bookId]},externalIdentityEvidence:{seriesGuid:'p',seriesAppBookId:112}})),...['c','d'].map(id=>({id:'public-'+id,resourceId:'r',title:'Red '+id.toUpperCase(),externalIdentityEvidence:{seriesGuid:'p',seriesAppBookId:112}}))]};
  const verified=Shelf.booklistGroups(Shelf.apply({},unmarked,{...options,directory}).changes,{...options,directory})[0];
  assert.equal(verified.total,4,'原站漏标套装时也按精确公共套装身份展开，无外站ID的公共单册不折叠');
  assert.deepEqual(verified.books.map(item=>item.id),['public-a','public-b','public-c','public-d']);
  assert.equal(verified.completed,1,'展开公共单册仍逐册读取完成事实');
});

test('本人书单完整成员作为专辑，复用公共和私人单册进度，不增加拥有册数',()=>{
  const snap=snapshot([book('a',{read:true})]);
  snap.shelfCatalog.booklists={version:1,accountId:'owner',fetchedAt:snap.fetchedAt,complete:true,visibility:'public',lists:[{id:'10',title:'Test album',kinds:['created'],bookCount:2,books:[book('a'),book('b')]}]};
  let records=Shelf.apply({},snap,options).changes;
  assert.equal(Shelf.groups(records,options)[0].total,1);
  let album=Shelf.booklistGroups(records,options)[0];assert.equal(album.total,2);assert.equal(album.completed,1);assert.equal(album.booklistId,'10');
  records={...records,...BP.manualUpdate(records,'shelf-book-owner-b',true)};
  assert.equal(Shelf.booklistGroups(records,options)[0].completed,2);
  const failed=structuredClone(snap);failed.shelfCatalog.booklists={complete:false};
  assert.equal(Shelf.booklistGroups({...records,...Shelf.apply(records,failed,options).changes},options)[0].total,2);
  const removed=structuredClone(snap);removed.shelfCatalog.booklists.lists=[];
  const next={...records,...Shelf.apply(records,removed,options).changes};
  assert.equal(Shelf.booklistGroups(next,options).length,0);assert.equal(BP.bookState(next,'shelf-book-owner-b').done,true);
  const config={...options,directory:{books:[{id:'public-a',title:'Book a',resourceId:'r',externalIds:{xiaohuasheng:['a']}}]}};
  records=Shelf.apply({},snap,config).changes;
  album=Shelf.booklistGroups(records,config)[0];assert.equal(album.books[0].id,'public-a');assert.equal(album.completed,1);
});
