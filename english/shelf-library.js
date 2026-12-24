/* 本人英文书架：私人元信息随英语records往返，逐本状态仍由BookProgress维护。 */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./book-progress.js'));
  else root.EnglishShelfLibrary=factory(root.EnglishBookProgress);
})(typeof globalThis!=='undefined'?globalThis:this,function(BP){
'use strict';
const PREFIX='reading.shelf.v1:';
const LIST='reading.booklist.v1:',MEMBER='reading.booklist-book.v1:';
const parse=value=>{try{return JSON.parse(value);}catch{return null;}};
const identity=value=>typeof value==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(value);
const text=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max;
const englishEdition=book=>book.language==='英文'&&!/双语|中英对照|中英文|bilingual/i.test(book.title+' '+(book.series?.title||''));
function validateBook(book){
  if(!book||!identity(book.bookId)||typeof book.appBookId!=='string'||!/^[1-9]\d{0,19}$/.test(book.appBookId)||!text(book.title,1000)||typeof book.language!=='string'||typeof book.read!=='boolean'||typeof book.isCollection!=='boolean')throw Error('小花生书架目录字段不完整，原书目保留。');
  if(book.cover!==undefined){
    let url;try{url=new URL(book.cover);}catch{throw Error('小花生封面地址无效。');}
    if(book.cover.length>1500||url.origin!=='https://img.xiaohuasheng.cn'||url.username||url.password)throw Error('小花生封面来源无效。');
  }
  if(book.series&&(!identity(book.series.id)||typeof book.series.appBookId!=='string'||!/^[1-9]\d{0,19}$/.test(book.series.appBookId)||!text(book.series.title,500)))throw Error('小花生套系身份不完整。');
  for(const [field,max] of [['author',300],['publisher',300],['isbn',300],['seriesTitle',500]])if(book[field]!==undefined&&(typeof book[field]!=='string'||book[field].length>max))throw Error('小花生书目说明字段无效。');
  if(book.catalogTags!==undefined&&(!Array.isArray(book.catalogTags)||book.catalogTags.length>100||book.catalogTags.some(tag=>!text(tag,2000))))throw Error('小花生书目标签无效。');
}
function metadata(records){
  return Object.entries(records||{}).flatMap(([key,record])=>{
    if(!key.startsWith(PREFIX)||record.status!=='using')return [];
    const book=parse(record.note);
    if(book?.version!==1||!englishEdition(book)||!/^[-a-zA-Z0-9_]{1,40}$/.test(book.accountId)||key!==PREFIX+book.accountId+':'+book.bookId)return [];
    try{validateBook(book);}catch{return [];}
    return [book];
  });
}
function exclusions(books,options){
  const publicIds=new Set(),identities=new Map(),works=new Set((options.liao?.books||[]).concat(options.liao?.supplementaryBooks||[]).map(b=>BP.normalize(b.title)));
  for(const book of options.directory?.books||[])for(const guid of book.externalIds?.xiaohuasheng||[]){
    if(book.isCollection)continue;
    if(!identities.has(guid))identities.set(guid,new Map());
    identities.get(guid).set(book.id,book);
  }
  for(const book of books){
    const exact=identities.get(book.bookId);
    if(exact?.size){
      // 单册身份必须唯一；双ID冲突不退回题名或套系名隐藏另一版。
      if(exact.size===1){const found=[...exact.values()][0];if(found.appBookId===undefined||String(found.appBookId)===book.appBookId)publicIds.add(book.bookId);}
      continue;
    }
    const match=BP.matchEntry(options.plans,book,options.directory,options.catalog);
    if(match.candidates.length===1&&!match.conflicts.length||works.has(BP.normalize(book.title)))publicIds.add(book.bookId);
  }
  // 公共套系存在不等于其书架每一册、版次均已收录；只排除逐册已匹配身份。
  return book=>publicIds.has(book.bookId);
}
function apply(records,snapshot,options={}){
  const {owner}=BP.validateSnapshot(snapshot),catalog=snapshot.shelfCatalog;
  if(catalog===undefined)return BP.applyReadSnapshot(records,options.plans,snapshot,options);
  if(catalog?.version!==1||catalog.complete!==true||!Array.isArray(catalog.books)||catalog.total!==catalog.books.length||catalog.total!==snapshot.wholeBookcaseCount)throw Error('小花生全书架目录不完整，未更新书目或进度。');
  const seen=new Set(),appIds=new Set(),readIds=new Set(snapshot.books.map(book=>book.bookId)),readEntries=new Map(snapshot.books.map(book=>[book.bookId,book]));
  const english=[];
  for(const book of catalog.books){
    validateBook(book);
    if(seen.has(book.bookId)||appIds.has(book.appBookId)||book.read!==readIds.has(book.bookId))throw Error('小花生目录身份或已读状态冲突，未更新。');
    if(readEntries.has(book.bookId)&&String(readEntries.get(book.bookId).appBookId)!==book.appBookId)throw Error('书架目录与已读快照的App身份不一致。');
    seen.add(book.bookId);appIds.add(book.appBookId);
    if(englishEdition(book))english.push(book);
  }
  if([...readIds].some(id=>!seen.has(id)))throw Error('已读书目缺少目录身份，未更新。');
  const byId=new Map(english.map(book=>[book.bookId,book]));
  for(const collection of catalog.collections||[]){
    const parent=catalog.books.find(book=>book.bookId===collection.parentId);
    if(!parent?.isCollection||parent.appBookId!==collection.appBookId||collection.complete!==true||!Array.isArray(collection.books)||!collection.books.length||collection.books.length!==collection.total)throw Error('套系目录不完整，原书目保留。');
    const children=new Set();
    for(const child of collection.books){
      validateBook(child);
      if(children.has(child.bookId)||child.isCollection||child.read!==readIds.has(child.bookId)||child.series?.id!==parent.bookId||child.series?.appBookId!==parent.appBookId)throw Error('套系单册身份或已读状态冲突。');
      children.add(child.bookId);
      const existing=catalog.books.find(book=>book.bookId===child.bookId);
      if(existing&&existing.appBookId!==child.appBookId)throw Error('套系单册与书架身份冲突。');
      if(englishEdition(parent)&&englishEdition(child))byId.set(child.bookId,child);
    }
  }
  for(const parent of english.filter(book=>book.isCollection))if(!(catalog.collections||[]).some(item=>item.parentId===parent.bookId))throw Error('英文套装缺少完整单册目录，未更新。');
  english.splice(0,english.length,...byId.values());
  const excluded=exclusions(english,options),shelfMatches=new Map();
  for(const book of english)if(!excluded(book)&&!book.isCollection)shelfMatches.set(book.bookId,{publicBookId:'shelf-book-'+owner+'-'+book.bookId,title:book.title});
  const result=BP.applyReadSnapshot(records,options.plans,snapshot,{...options,shelfMatches});
  // 公共目录补齐身份后，原站未读的手工勾选也要迁接；不等待该册出现于已读快照。
  for(const book of english){
    const privateId='shelf-book-'+owner+'-'+book.bookId,old=records?.[BP.MANUAL+privateId];
    const previous=parse(records?.[PREFIX+owner+':'+book.bookId]?.note);
    if(!old||previous?.appBookId!==book.appBookId)continue;
    const exact=(options.directory?.books||[]).some(item=>item.externalIds?.xiaohuasheng?.includes(book.bookId));
    if(!exact)continue;
    const match=BP.matchEntry(options.plans,book,options.directory,options.catalog);
    if(match.candidates.length!==1||match.conflicts.length)continue;
    const key=BP.MANUAL+match.candidates[0].publicBookId;
    if(!records?.[key]&&!result.changes[key])result.changes[key]={...old};
  }
  const active=new Set();
  for(const book of english){
    const key=PREFIX+owner+':'+book.bookId;
    // @CfSecAICode 遵循消费金融安全编码 BE-AUTH-002 规范: 私人目录只保留固定书目字段，外站对象不能覆盖账号、版本或进度键。
    const previous=parse(records?.[key]?.note),fallback=previous?.appBookId===book.appBookId?previous:{};
    const descriptions=Object.fromEntries(['author','publisher','isbn','seriesTitle','catalogTags'].filter(field=>book[field]!==undefined||fallback[field]!==undefined).map(field=>[field,book[field]??fallback[field]]));
    const note=JSON.stringify({version:1,accountId:owner,bookId:book.bookId,appBookId:book.appBookId,title:book.title,language:book.language,read:book.read,isCollection:book.isCollection,...descriptions,...(book.cover?{cover:book.cover}:{}),...(book.series?{series:{id:book.series.id,appBookId:book.series.appBookId,title:book.series.title}}:{})});
    if(note.length>4000)throw Error('书架元信息超出保存容量，原记录保留。');
    active.add(key);
    if(records?.[key]?.status!=='using'||records[key].note!==note)result.changes[key]={status:'using',note};
    // 未读仅撤回同身份的私人导入事实，不删除手工勾选或公共书目事实。
    const externalKey=BP.EXTERNAL+owner+':'+book.bookId,old=records?.[externalKey],fact=parse(old?.note);
    if(!book.read&&old?.status==='done'&&fact?.publicBookId==='shelf-book-'+owner+'-'+book.bookId)result.changes[externalKey]={...old,status:'not-started'};
  }
  for(const [key,record] of Object.entries(records||{}))if(key.startsWith(PREFIX+owner+':')&&record.status==='using'&&!active.has(key))result.changes[key]={...record,status:'not-started'};
  result.shelf={english:english.length,books:english.filter(book=>!excluded(book)&&!book.isCollection).length};
  if(catalog.booklists){
    if(catalog.booklists.complete!==true)result.shelf.booklists={status:'error'};
    else{
      const source=catalog.booklists,activeLists=new Set(),activeMembers=new Set();
      if(source.version!==1||source.visibility!=='public'||String(source.accountId)!==owner||!Number.isFinite(Date.parse(source.fetchedAt))||!Array.isArray(source.lists))throw Error('书单身份或范围不完整，原记录保留。');
      for(const list of source.lists){
        if(!/^[1-9]\d{0,19}$/.test(list.id)||!text(list.title,1000)||!Array.isArray(list.kinds)||!list.kinds.length||list.kinds.some(kind=>!['created','favorite'].includes(kind))||!Array.isArray(list.books)||list.bookCount!==list.books.length)throw Error('书单目录不完整，原记录保留。');
        const key=LIST+owner+':'+list.id;if(activeLists.has(key))throw Error('书单身份重复。');activeLists.add(key);
        result.changes[key]={status:'using',note:JSON.stringify({version:1,accountId:owner,id:list.id,title:list.title,kinds:list.kinds,bookCount:list.bookCount,fetchedAt:source.fetchedAt,visibility:source.visibility})};
        const seen=new Set();
        for(const book of list.books){
          validateBook(book);if(seen.has(book.bookId))throw Error('书单成员重复。');seen.add(book.bookId);if(!englishEdition(book))continue;
          const memberKey=MEMBER+owner+':'+list.id+':'+book.bookId;
          // @CfSecAICode 遵循消费金融安全编码 BE-AUTH-002 规范: 书单成员仅存书目白名单，不把书单成员关系当作已读／拥有事实。
          const fields=Object.fromEntries(['bookId','appBookId','title','language','isCollection','cover','author','publisher','isbn','seriesTitle','catalogTags','series'].filter(field=>book[field]!==undefined).map(field=>[field,book[field]]));
          const note=JSON.stringify({version:1,accountId:owner,listId:list.id,...fields});if(note.length>4000)throw Error('书单元信息超出保存容量。');
          activeMembers.add(memberKey);result.changes[memberKey]={status:'using',note};
        }
      }
      for(const [key,record]of Object.entries(records||{}))if((key.startsWith(LIST+owner+':')&&!activeLists.has(key)||key.startsWith(MEMBER+owner+':')&&!activeMembers.has(key))&&record.status==='using')result.changes[key]={...record,status:'not-started'};
      result.shelf.booklists={status:'synced',lists:source.lists.length,visibility:source.visibility};
    }
  }
  return result;
}
function groups(records,options={}){
  const all=metadata(records),excluded=exclusions(all,options),groups=new Map();
  for(const book of all){
    if(excluded(book))continue;
    const series=displaySeries(book),key=series?'shelf-series-'+series.id:'shelf-book-'+book.accountId+'-'+book.bookId;
    if(!groups.has(key))groups.set(key,{id:key,title:series?.title||book.title,series:!!series,books:[],cover:book.cover});
    const group=groups.get(key);
    if(!book.isCollection)group.books.push({...book,id:'shelf-book-'+book.accountId+'-'+book.bookId});
  }
  return [...groups.values()].filter(group=>group.books.length).map(group=>{
    const completed=group.books.filter(book=>BP.bookState(records,book.id).done).length,total=group.books.length;
    return {...group,completed,total,status:completed===total?'done':completed?'using':'not-started'};
  }).sort((a,b)=>a.title.localeCompare(b.title,'zh-CN'));
}
function entries(records,options={}){
  const topics=options.topics,classifier=options.titleClassifier,index=topicIndex(options);
  const byExternal=new Map(),byIsbn=new Map(),isbnKey=value=>String(value||'').replace(/[^0-9X]/gi,'').toUpperCase();
  for(const book of options.directory?.books||[]){
    for(const id of book.externalIds?.xiaohuasheng||[])byExternal.set(id,[...(byExternal.get(id)||[]),book]);
    const isbn=isbnKey(book.isbn);if(isbn.length>=10)byIsbn.set(isbn,[...(byIsbn.get(isbn)||[]),book]);
  }
  return groups(records,options).flatMap(group=>group.books.map(book=>{
    // 只沿精确外站身份或唯一ISBN借用公共单册分类；同名或同套不建立关系。
    const isbn=isbnKey(book.isbn),matches=[...new Set([...(byExternal.get(book.bookId)||[]),...(isbn.length>=10?byIsbn.get(isbn)||[]:[])])];
    const publicBook=matches.length===1?matches[0]:null;
    const publicRecord=publicBook&&topics?.entryTopics('book',publicBook).length?{...topics.entryEvidence('book',publicBook),topics:topics.entryTopics('book',publicBook),patterns:topics.patterns('book',publicBook)}:null;
    const indexed=index.get(book.bookId);
    const record=indexed?{...(publicRecord||{}),topics:[...new Set([...(publicRecord?.topics||[]),...indexed.topics])],patterns:publicRecord?.patterns||[],status:indexed.topicStatus,topicStatus:indexed.topicStatus,evidence:[...(publicRecord?.evidence||[]),...indexed.topicEvidence]}:publicRecord||classifier?.classify(book);
    return {...book,searchLabels:[book.seriesTitle,book.series?.title,...(book.catalogTags||[])].filter(Boolean),privateShelf:true,shelfGroupId:group.id,resourceId:group.id,resourceIds:[group.id],seriesTitle:group.title,edition:'私人小花生书架',level:'',appearances:[],resource:{id:group.id,title:group.title,type:'book',aliases:[],appearances:[]},topicRecord:record||{topics:[],patterns:[],status:'pending'},sourceIds:[],topics:record?.topics||[]};
  }));
}
// 本人明确要求的展示归组；不推定出版目录、跨版身份或完成事实。
function displaySeries(book){
  const labels=[book.series?.title,book.seriesTitle,book.author,book.publisher,...(book.catalogTags||[])];
  if(labels.some(label=>/^lovevery(?:\.com|绘本)?$/i.test(String(label||'').trim())))return {id:'curated-lovevery',title:'Lovevery'};
  if([book.title,book.series?.title].some(label=>/construction\s+site|晚安工地上的车/i.test(label||'')))return {id:'curated-construction-site',title:'Construction Site'};
  return book.series;
}
function booklistGroups(records,options={}){
  const lists=Object.entries(records||{}).flatMap(([key,record])=>{
    const list=key.startsWith(LIST)&&record.status==='using'?parse(record.note):null;
    return list?.version===1&&key===LIST+list.accountId+':'+list.id?[list]:[];
  });
  const shelf=metadata(records),childrenByCollection=new Map();
  for(const child of shelf)if(!child.isCollection&&child.series){
    if(!childrenByCollection.has(child.series.id))childrenByCollection.set(child.series.id,[]);
    childrenByCollection.get(child.series.id).push(child);
  }
  return lists.flatMap(list=>{
    const sourceBooks=Object.entries(records||{}).flatMap(([key,record])=>{
      if(!key.startsWith(MEMBER+list.accountId+':'+list.id+':')||record.status!=='using')return [];
      const book=parse(record.note);if(book?.accountId!==list.accountId||book.listId!==list.id||key!==MEMBER+list.accountId+':'+list.id+':'+book.bookId)return [];
      try{validateBook({...book,read:false});}catch{return [];}
      return [book];
    });
    // 原书单的一项可以是套装；只沿已核套装GUID及App ID展开，套装已读不传播给成员。
    // 原站isTaoxiBook偶有漏标，公共逐册身份中明确的seriesGuid同样可作严格依据。
    const expanded=[];
    for(const book of sourceBooks){
      const publicChildren=(options.directory?.books||[]).filter(child=>child.externalIdentityEvidence?.seriesGuid===book.bookId&&String(child.externalIdentityEvidence?.seriesAppBookId)===String(book.appBookId)).map(child=>({...child,bookId:child.externalIds?.xiaohuasheng?.[0]||child.id,...(child.appBookId!==undefined?{appBookId:String(child.appBookId)}:{}),publicDirectoryId:child.id}));
      const privateChildren=book.isCollection?(childrenByCollection.get(book.bookId)||[]).filter(child=>child.series.appBookId===book.appBookId):[];
      expanded.push(...(publicChildren.length?publicChildren:privateChildren.length?privateChildren:book.isCollection?[]:[book]));
    }
    const books=[...expanded.reduce((all,book)=>{
      const {publicDirectoryId,...source}=book;
      const match=publicDirectoryId?null:BP.matchEntry(options.plans,source,options.directory,options.catalog);
      const publicId=publicDirectoryId||(match.candidates.length===1&&!match.conflicts.length?match.candidates[0].publicBookId:null);
      const entry={...source,id:publicId||'shelf-book-'+list.accountId+'-'+source.bookId,privateShelf:true,shelfGroupId:'shelf-booklist-'+list.accountId+'-'+list.id,seriesTitle:list.title};
      const equivalentIds=options.directory?.readingEquivalences?.find(group=>group.bookIds.includes(entry.id))?.bookIds||[entry.id];
      const key=equivalentIds.slice().sort().join(',');
      if(!all.has(key))all.set(key,entry);
      return all;
    },new Map()).values()];
    const completed=books.filter(book=>BP.bookState(records,book,options.directory,options.catalog).done).length;
    return books.length?[{...list,booklistId:list.id,id:'shelf-booklist-'+list.accountId+'-'+list.id,series:true,books,total:books.length,completed,cover:books.find(book=>book.cover)?.cover,status:completed===books.length?'done':completed?'using':'not-started',booklist:true}]:[];
  });
}
function topicIndex(options={}){
  const index=new Map();
  for(const book of [...(options.directory?.books||[]),...(options.topicDirectory?.books||[])]){
    if(!['content-verified','classification-verified','title-inferred'].includes(book.topicStatus))continue;
    const topics=(options.topics?.entryTopics('book',book)||[]).filter(id=>options.topics.node(id));
    const rank=book.topicStatus==='title-inferred'?1:2;
    for(const id of book.externalIds?.xiaohuasheng||[]){
      const existing=index.get(id);
      if(existing&&existing.rank>rank)continue;
      index.set(id,{topics:[...new Set((existing?.rank===rank?existing.topics:[]).concat(topics))],rank,topicStatus:book.topicStatus,topicEvidence:book.topicEvidence||[]});
    }
  }
  return index;
}
function filterGroups(groups,filters={},options={}){
  const words=(filters.query||'').trim().toLowerCase().split(/\s+/).filter(Boolean),index=topicIndex(options);
  return groups.flatMap(group=>{
    if(filters.status&&filters.status!=='all'&&group.status!==filters.status)return [];
    const matchingBooks=group.books.filter(book=>{
      if(!words.every(word=>(group.title+' '+book.title).toLowerCase().includes(word)))return false;
      const topics=index.get(book.bookId)?.topics||[];
      return filters.topic==='pending'?topics.length===0:!filters.topic||filters.topic==='all'||!!options.topics?.matches(topics,filters);
    }).map(book=>({...book,...index.get(book.bookId),topics:index.get(book.bookId)?.topics||[]}));
    return matchingBooks.length?[{...group,matchingBooks,matchedTotal:matchingBooks.length}]:[];
  });
}
return {PREFIX,metadata,apply,groups,displaySeries,entries,topicIndex,filterGroups,booklistGroups};
});
