(async function(){
'use strict';
const C=EnglishModel.normalize(window.ROADMAP_RAW);
const SSS=window.ROADMAP_RAW.sssSongs;
const LIAO=window.ROADMAP_RAW.liaoReading;
function liaoResource(id){return C.resources.find(resource=>resource.liaoBookId===id);}
function openLiaoResource(id){openModal('resource',liaoResource(id)?.id);}
const LB=window.EnglishLibraryBooks,BOOKS=window.ROADMAP_RAW.resourceBooks;
const bookLoader=window.EnglishCatalogLoader.catalog(BOOKS,window.ROADMAP_BOOKS_URL,window.fetch.bind(window));
const helloLoader=window.EnglishCatalogLoader.create(window.ROADMAP_RAW.helloReading,window.ROADMAP_CHUNKS?.helloReading,window.fetch.bind(window),{validate:data=>Array.isArray(data?.books)&&Array.isArray(data.rhymes)});
const bookDetailLoader=window.EnglishCatalogLoader.details(BOOKS,window.ROADMAP_RAW.topicTaxonomy,window.fetch.bind(window));
const resourceTopicLoader=window.EnglishCatalogLoader.resourceTopics(window.ROADMAP_RAW.topicTaxonomy,window.ROADMAP_CHUNKS?.resourceTopics,window.fetch.bind(window));
const deferredLoads=new WeakMap();
function deferredContent(loader,refresh){
  let state=deferredLoads.get(loader);if(!state){state={error:'',pending:false,refreshers:new Set()};deferredLoads.set(loader,state);}
  state.refreshers.add(refresh);
  const notify=()=>{const callbacks=[...state.refreshers];state.refreshers.clear();callbacks.forEach(callback=>callback());};
  const load=()=>{if(state.pending)return;state.pending=true;state.error='';loader.load().then(()=>{state.pending=false;notify();}).catch(error=>{state.pending=false;state.error=error.message;notify();});};
  if(!state.error)load();
  return h('div',{class:'loading',role:state.error?'alert':'status'},state.error||'正在加载资料…',state.error?h('button',{type:'button',class:'button',onclick:()=>{load();refresh();}},'重试'):null);
}
let bookLoading=false,bookLoadError='';
function requestBooks(){
  if(bookLoading||bookLoader.ready)return;
  bookLoading=true;bookLoadError='';
  bookLoader.load().then(()=>{bookLoading=false;render();if(S.modal)renderModal();}).catch(error=>{bookLoading=false;bookLoadError=error.message;render();if(S.modal)renderModal();});
}
function bookLoadingContent(){
  if(!bookLoadError)requestBooks();
  return h('div',{class:'loading',role:bookLoadError?'alert':'status'},bookLoadError||'正在加载书目…',bookLoadError?h('button',{type:'button',class:'button',onclick:()=>{bookLoadError='';requestBooks();render();if(S.modal)renderModal();}},'重试'):null);
}
const TOPICS=window.EnglishTopics,topicUI=window.EnglishTopicUI.create({h,topics:TOPICS});
const P=window.EnglishPractice;
const BP=window.EnglishBookProgress,READING=window.ROADMAP_RAW.readingPlans;
const LC=window.EnglishLibraryCustom;
C.routes.forEach(r=>{r.color=({banana:'#bd943d',xu:'#8171ae',qing:'#478c91','low-age':'#a5744e'})[r.id];});
const TYPES={book:'绘本 / 读物',reader:'分级',animation:'动画',song:'儿歌',flashcard:'闪卡',other:'其他'};
const materialUI=window.EnglishMaterialUI.create({h,roles:EnglishModel.materialRoles,levelNodes,types:TYPES});
const NAV=[['baby','宝宝视角','sprout'],['qing-progress','庆爸进度','clock'],['xu-progress','许密杉进度','check'],['low-age-progress','低幼进度','sprout'],['routes','路线全景','route'],['library','素材图鉴','book'],['relations','关系地图','network'],['sources','原始资料','source']];
const ICONS={copy:'M9 9h12v12H9ZM15 5V3H3v12h2',sync:'M20 7h-5m5 0V2M4 17h5m-5 0v5M5 8a7.5 7.5 0 0 1 12.5-3L20 7M4 17l2.5 2A7.5 7.5 0 0 0 19 16',gourd:'M12 4c-2-2 0-3 2-3M12 4c-4 0-6 4-3 7-5 2-7 5-5 8 3 4 13 4 16 0 2-3 0-6-5-8 3-3 1-7-3-7Z',legend:'M3 4h4v4H3ZM3 10h4v4H3ZM3 16h4v4H3ZM11 6h10M11 12h10M11 18h10',layers:'m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5',cards:'M4 3h12v16H4ZM16 7h4v14H8',grid:'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',references:'M6 3H4v18h16V7h-4V3ZM16 3l4 4',menu:'M4 6h16M4 12h16M4 18h16',sprout:'M12 21V11M12 16C5 17 2 12 3 7c6-1 10 3 9 9ZM12 12c-1-7 3-10 9-9 1 6-3 10-9 9Z',route:'M6 3v12a4 4 0 0 0 4 4h8M6 3l-3 3m3-3 3 3M18 19l-3-3m3 3-3 3M18 4v6a4 4 0 0 1-4 4H6',book:'M12 6v15M12 6C8 3 4 3 2 4v15c3-1 6-1 10 2 4-3 7-3 10-2V4c-3-1-6-1-10 2Z',network:'M12 8V5M8 16l-3 3M16 16l3 3M12 8l-4 8h8l-4-8ZM9 2h6v3H9ZM2 19h6v3H2ZM16 19h6v3h-6Z',source:'M14 3H4v18h16V9ZM14 3v6h6M8 13h8M8 17h5',search:'M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15ZM16 16l5 5',arrow:'M4 12h16m-6-6 6 6-6 6',chevron:'m9 5 7 7-7 7',close:'m6 6 12 12M6 18 18 6',settings:'M4 7h16M4 17h16M8 4v6M16 14v6',play:'m9 5 11 7-11 7Z',music:'M9 18V5l11-3v13M9 8l11-3M9 18a3 3 0 1 1-3-3h3M20 15a3 3 0 1 1-3-3h3',hand:'M8 13V6a2 2 0 0 1 4 0v6-8a2 2 0 0 1 4 0v8-5a2 2 0 0 1 4 0v8c0 4-3 7-7 7-3 0-5-2-7-5l-3-4a2 2 0 0 1 3-3l2 3Z',headphones:'M3 14v-3a9 9 0 0 1 18 0v3M3 13h4v8H3ZM17 13h4v8h-4Z',info:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM12 11v6M12 7h.01',help:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM9 8a3 3 0 0 1 6 0c0 2-3 2-3 5M12 17h.01',calendar:'M3 5h18v16H3ZM7 2v6M17 2v6M3 10h18M7 14h3M14 14h3',check:'m5 12 4 4L19 6',download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',star:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',collapse:'M3 8h5V3M21 8h-5V3M16 21v-5h5M8 21v-5H3',expand:'M8 3H3v5M16 3h5v5M21 16v5h-5M3 16v5h5',clock:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM12 6v6l4 2'};
let saved={};try{saved=JSON.parse(localStorage.getItem('little-leaf-english-v1'))||{};}catch{}
const sharedProfile=window.XiaoyaBabyProfile.createClient();
let profileReady=false;const commonProfile=sharedProfile.get();
const sharedProfileReady=sharedProfile.init();sharedProfileReady.catch(()=>{});
let profileEditBase=null;
let siteSync=null;
const S={view:'baby',route:'all',type:'all',search:'',age:'all',sharedOnly:false,roadmapMode:'compare',compareRoute:'xu',compareStage:null,routeDomain:'listening',relationMode:'resource',focus:null,relationPage:0,libraryLimit:18,libraryKey:'',libraryLayout:'covers',profile:Object.assign({name:'宝宝',birthDate:'',vocabulary:0,mode:'audio'},saved.profile||{},commonProfile),records:saved.records||{},modal:null,preview:null,songCategory:'all',songScene:'all',songSearch:'',soundBookOverlap:'all',songSoundBookOnly:false};
Object.assign(S,{libraryStageScope:'lower',libraryTopic:'all',librarySubtopic:'all',librarySeries:'all',librarySeriesScroll:0,songTopic:'all',songSubtopic:'all',songActivity:'all',libraryBookMode:false,materialStatus:'all',practiceStages:{},practiceDomain:'listening',practiceSearch:'',practiceLogLimit:12});
// 已下线收藏功能；旧字段只随保存、同步与备份原样往返，避免丢失历史数据。
let legacyFavorites=saved.favorites||[];
const songResources=EnglishModel.getSongResources(C,SSS);
const songResourceIds=new Set(songResources.map(r=>r.id));
const modalTrail=[];
const byId=new Map(C.resources.map(r=>[r.id,r]));const stages=new Map(C.stages.map(s=>[s.id,s]));const routes=new Map(C.routes.map(r=>[r.id,r]));
for(const resource of C.resources)for(const id of resource.mergedResourceIds||[])byId.set(id,resource);
// 无档案时也默认进入宝宝视角，不改变已指定的深链接。
// 兼容既有笔记：同书别名归并后仍沿用用户原记录。
for(const [oldId,newId] of Object.entries(C.legacyResourceIds||{})){
  if(S.records[oldId]){const old=S.records[oldId],current=S.records[newId];S.records[newId]=current?Object.assign({},old,current,{note:Array.from(new Set([current.note,old.note].filter(Boolean))).join('\n')}):old;delete S.records[oldId];}
}
const el=document.getElementById('app');const overlay=document.getElementById('overlay');const previewRoot=document.getElementById('preview');let lastFocus=null;let toastTimer=null;const blobs={};
function h(tag,attrs,...kids){const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs||{})){if(v===null||v===undefined||v===false)continue;if(k==='class')n.className=v;else if(k==='style'&&typeof v==='object'){for(const [key,value] of Object.entries(v)){if(key.startsWith('--'))n.style.setProperty(key,value);else n.style[key]=value;}}else if(k.startsWith('on')&&typeof v==='function')n.addEventListener(k.slice(2),v);else if(k==='value')n.value=v;else if(k==='checked')n.checked=!!v;else if(k==='disabled')n.disabled=!!v;else n.setAttribute(k,v===true?'':v);}for(const x of kids.flat(Infinity)){if(x===null||x===undefined||x===false)continue;n.append(x instanceof Node?x:document.createTextNode(String(x)));}return n;}
function icon(name){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');s.setAttribute('stroke-width','1.6');s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');s.setAttribute('class','icon');s.setAttribute('aria-hidden','true');const p=document.createElementNS(s.namespaceURI,'path');p.setAttribute('d',ICONS[name]||ICONS.book);s.append(p);return s;}
function btn(label,action,attrs={},cls='button'){return h('button',Object.assign({type:'button',class:cls,'data-action':action},attrs),label);}
function routeChip(id){return h('span',{class:'chip '+id},routes.get(id)?.name||id);}
function src(id){return C.sources.find(x=>x.id===id);}
function asset(path){if(!path)return '';const item=window.ROADMAP_ASSETS?.[path];if(!item)return path;if(!item.startsWith('data:application/pdf'))return item;if(!blobs[path]){const data=atob(item.slice(item.indexOf(',')+1));const b=new Uint8Array(data.length);for(let i=0;i<data.length;i++)b[i]=data.charCodeAt(i);blobs[path]=URL.createObjectURL(new Blob([b],{type:'application/pdf'}));}return blobs[path];}
window.EnglishFilePreview=window.EnglishFilePreview.install({h,asset,externalUrls:[...window.ROADMAP_RAW.helloReading.books.flatMap(book=>book.resources),...(window.ROADMAP_RAW.helloReading.supplements||[]),...LIAO.books.flatMap(book=>book.package.shares||[]),...READING.plans.flatMap(plan=>plan.mediaSources||[])].map(item=>item.url).filter(Boolean),originalPath:href=>{
  const [url,hash]=href.split('#'),path=Object.keys(blobs).find(path=>blobs[path]===url)||Object.keys(window.ROADMAP_ASSETS||{}).find(path=>window.ROADMAP_ASSETS[path]===url);
  return path?path+(hash?'#'+hash:''):null;
},onMinimize:()=>{if(!closeModal())return false;if(S.preview)closePreview();return document.body.style.overflow;}});
function sourcePage(id,page){const s=src(id);return s?.previews.find(p=>p.page===Number(page))||s?.previews[0];}
function bookVideoEntry(book){
  const plan=READING.plans.find(plan=>plan.books.some(item=>item.id===book.id)),entry=plan?.books.find(item=>item.id===book.id),video=entry?.videos?.[0],source=plan?.mediaSources?.find(item=>item.id===video?.sourceId);
  return {plan,video,source};
}
function bookVideoButton(book){
  const {video,source}=bookVideoEntry(book);
  if(!video||!source)return null;
  return h('button',{type:'button',class:'icon-button book-video-play',title:'播放'+video.label+' · '+book.title,'aria-label':'播放'+video.label+'：'+book.title,onclick:event=>{event.stopPropagation();window.EnglishFilePreview.openFile(source.url,{name:video.filename,path:video.path,note:video.note,width:video.width,height:video.height},book.title+' · '+video.label,event.currentTarget);}},icon('play'));
}
function sourceBtn(id,page,label){const source=src(id),caption=label||(id==='low-age'?'查看低幼路线原文':((source?.title||'原文')+' · 第 '+page+' 页'));return source?.file&&!source.previews?.length&&id!=='low-age'?h('a',{class:'text-link',href:asset(source.file),target:'_blank',rel:'noopener'},icon('source'),caption):btn([icon('source'),caption],'preview',{'data-source':id,'data-page':page},'text-link');}
function stageSourceLinks(st){const refs=st.pages.map(page=>({id:st.sourceId||st.routeId,page}));for(const m of st.materials){const id=m.sourceId||st.sourceId||st.routeId,page=m.page||st.pages[0]||1;if(!refs.some(ref=>ref.id===id&&ref.page===page))refs.push({id,page});}for(const ref of st.raw.referenceSources||[]){if(!refs.some(item=>item.id===ref.sourceId&&item.page===ref.page))refs.push({id:ref.sourceId,page:ref.page,label:ref.label});}return refs.map(ref=>sourceBtn(ref.id,ref.page,ref.label));}
function persist({delay=0}={}){resourceProgressCache=null;practiceSessionCache=null;try{const {name,birthDate,...englishProfile}=S.profile;if(!sharedProfile.get().birthDate&&saved.profile){if(saved.profile.name)englishProfile.name=saved.profile.name;if(saved.profile.birthDate)englishProfile.birthDate=saved.profile.birthDate;}localStorage.setItem('little-leaf-english-v1',JSON.stringify({profile:englishProfile,favorites:legacyFavorites,records:S.records}));void siteSync?.changed('english',{delay}).catch(error=>toast('本机已保存，同步暂不可用：'+error.message));return true;}catch{toast('当前浏览器未能保存，请保持页面打开或导出备份。');return false;}}
function toast(text){clearTimeout(toastTimer);document.getElementById('toast')?.remove();const n=h('div',{id:'toast',class:'toast',role:'status'},text);document.body.append(n);toastTimer=setTimeout(()=>n.remove(),2800);}
function age(){return S.profile.birthDate?EnglishModel.getAge(S.profile.birthDate):null;}
function lowAgeRecommendation(){return window.EnglishLowAge.recommend(C,{...S.profile,listeningWords:listeningWords(),wordsKnown:V.initialized(S.records)||Number(S.profile.vocabulary)>0},S.records);}
function rec(){const result=EnglishModel.recommend({...S.profile,listeningWords:listeningWords()},C),low=lowAgeRecommendation();if(low){result.routeStages['low-age']=low.currentStageId;if(result.underThree){result.suggested=low.suggested;result.reason=low.reason;}}return result;}
function namePart(){return S.profile.name||'宝宝';}
function shortStage(s){return s.title.replace(/第[一二三四五六]阶段\s*[·：:]?\s*/,'').replace(/常规\s*(\d)\s*[·：:]?\s*/,'常规$1 · ');}
// 窄屏按任务展开；展开偏好只在本次浏览中保留，不写入宝宝档案。
const readingFolds=new Map();
function readingFold(key,title,children,initial=false,cls=''){
  const classes=cls.split(' '),routeStage=classes.includes('route-stage-fold'),scoped=classes.includes('series-evidence')||classes.includes('series-route-use')||classes.includes('stage-match-evidence'),wide=window.matchMedia('(min-width:901px)').matches;
  const body=h('div',{class:'reading-fold-body'});let built=false;
  const fill=()=>{if(!built){built=true;body.append(...[typeof children==='function'?children():children].flat(Infinity).filter(item=>item!==null&&item!==undefined&&item!==false));}};
  const fold=h('details',{class:'reading-fold '+cls,'data-fold-key':key,open:scoped?(readingFolds.get(key)??initial):routeStage?(readingFolds.get(key)??(wide||initial)):wide||(readingFolds.get(key)??initial),ontoggle:e=>{if(e.target!==e.currentTarget||!e.currentTarget.isConnected)return;if(e.currentTarget.open)fill();if(routeStage||scoped||window.matchMedia('(max-width:900px)').matches)readingFolds.set(key,e.currentTarget.open);}},h('summary',{},title),body);
  if(fold.open||typeof children!=='function')fill();return fold;
}
function foldSection(section,key,initial=false){
  const title=section.querySelector(':scope > h3,:scope > h4,:scope > .panel-title');
  if(!title)return section;
  title.remove();
  const folded=readingFold(key,title,Array.from(section.childNodes),initial,section.className);
  section.replaceWith(folded);return folded;
}
function organizePage(content){
  if(S.view==='relations'){
    const positions=content.querySelector('.match-page-grid');if(positions)positions.previousElementSibling?.classList.add('relation-positions-heading');
    const preview=content.querySelector('.reference-preview')?.closest('button');if(preview){const parent=preview.parentElement,next=preview.nextSibling;parent.insertBefore(readingFold('reference-'+S.relationMode,'查看完整原图',preview),next);}
  }
  if(S.view==='routes'){
    const legend=content.querySelector('.comparison-legend');if(legend)content.querySelector('.route-help>div')?.append(legend.cloneNode(true));
    const controls=content.querySelector('.comparison-controls'),picker=content.querySelector('.mobile-stage-picker');
    if(controls&&picker){const selection=h('div',{class:'comparison-selection'});controls.before(selection);selection.append(controls,picker);const stageSelect=picker.querySelector('select');selection.append(h('p',{class:'comparison-current-stage'},stageSelect.selectedOptions[0].textContent));}
    const overview=content.querySelector('.alignment-overview');
    if(overview)overview.parentElement.classList.add('comparison-panel');
  }
  if(S.view==='baby'){
    const supplement=content.querySelector('.baby-supplement');
    if(supplement){const title=supplement.querySelector('h3');title.remove();supplement.replaceWith(readingFold('baby-supplement',title,Array.from(supplement.childNodes)));}
    content.querySelectorAll('.two-col > .panel').forEach((panel,i)=>foldSection(panel,'baby-panel-'+i));
    const hero=content.querySelector('.hero'),recommendation=content.querySelector('.recommend-strip');
    if(hero){const summary=h('span',{class:'baby-profile-summary'},h('strong',{},namePart()+' · 英语偏好'),h('small',{},'听力约 '+S.profile.vocabulary+' 词 · 资料与呈现偏好'));
      const overview=readingFold('baby-profile-overview',summary,[hero,recommendation],false,'baby-profile-overview');
      content.prepend(h('h1',{class:'mobile-baby-title'},'今天的启蒙小计划'),overview);}
    const supplementFold=content.querySelector('[data-fold-key="baby-supplement"]');
    if(supplementFold)content.querySelector('.chain')?.after(supplementFold);
  }
  if(S.view==='library')content.querySelector('.library-filters>.reading-fold-body')?.append(content.querySelector('.material-legend'));
  if(S.view==='sources')content.querySelectorAll('.source-card').forEach(card=>{const note=card.querySelector('.source-card-head p');if(note)card.querySelector('.source-pages>.reading-fold-body')?.prepend(note);});
  return content;
}
function organizeDetail(body,kind,id){
  if(!['stage','resource'].includes(kind))return body;
  const aliases=body.querySelector(':scope > [data-fold-key^="aliases-"]');if(aliases){const series=body.querySelector(':scope > .resource-version-details');series?.append(aliases);}
  body.querySelectorAll(':scope > .detail-section').forEach((section,i)=>{
    if(section.classList.contains('reading-reference-books'))return;
    const title=section.querySelector(':scope > h3')?.textContent||'';
    if(kind==='stage'&&title.startsWith('全部素材'))section.querySelectorAll(':scope > .detail-section').forEach((group,j)=>foldSection(group,'stage-material-'+id+'-'+j));
    foldSection(section,kind+'-'+id+'-'+i,kind==='stage'?title.startsWith('全部素材'):section.classList.contains('series-progression'));
  });
  return body;
}
window.matchMedia('(min-width:901px)').addEventListener('change',e=>document.querySelectorAll('.reading-fold[data-fold-key]').forEach(fold=>{const saved=readingFolds.get(fold.dataset.foldKey),scoped=fold.classList.contains('series-route-use')||fold.classList.contains('series-evidence');fold.open=scoped?(saved??false):fold.classList.contains('route-stage-fold')?(saved??e.matches):e.matches||(saved??false);}));
function heading(kicker,title,sub,action){return h('div',{class:'page-heading'},h('div',{},h('div',{class:'eyebrow'},h('span',{class:'dot'}),kicker),h('h1',{},title),sub?h('p',{class:'sub'},sub):null),action);}
function section(title,sub,action,num){return h('div',{class:'section-head'},h('div',{},h('h2',{},num?h('span',{class:'num'},num):null,title),sub?h('p',{},sub):null),action);}
let siteShell;
function englishNavigation(){return [
  {id:'views',title:'一起探索语言',items:NAV.map(([id,label,ic],i)=>({id,label,icon:ic,shortcut:['baby','qing-progress','xu-progress','low-age-progress','library'].includes(id)}))},
];}
function navigateEnglish(id){
  if(id==='profile'){openModal('profile');return;}
  if(id.startsWith('route:')){S.route=id.slice(6);mobileRouteTab=S.route;S.compareRoute=S.route;S.compareStage=null;S.view='routes';render();window.scrollTo(0,0);history.replaceState(null,'','#routes');return;}
  navigate(id);
}
let readingSync={busy:false,result:null,error:null};
async function backupEnglishBeforeSync(records){
  const content=JSON.stringify({version:1,exportedAt:new Date().toISOString(),profile:S.profile,favorites:legacyFavorites,records},null,2);
  const response=await fetch('/__local-backup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({filename:'小芽英语-启蒙记录备份.json',content})});
  if(!response.ok)throw new Error('同步前备份未能保存，未更新进度。请检查本机备份服务。');
  const value=await response.json();if(!value.saved||!value.path)throw new Error('同步前备份未收到确认，未更新进度。');
}
async function syncXiaohuashengRead({automatic=false}={}){
  if(readingSync.busy)return;
  readingSync={busy:true,result:null,error:null};render();if(!automatic)openModal('xhs-sync');
  try{
    await bookLoader.load();
    const result=await window.EnglishXiaohuashengSync.synchronize({location,getRecords:()=>S.records,cloud:siteSync,
      apply:(records,snapshot)=>window.EnglishShelfLibrary.apply(records,snapshot,{...shelfOptions(),sourcePriority:true}),
      backup:backupEnglishBeforeSync,cloudBackup:records=>siteSync.backupEnglish({version:1,profile:{vocabulary:S.profile.vocabulary,mode:S.profile.mode},favorites:legacyFavorites,records}),save:savePracticeRecords,
      onProgress:progress=>{readingSync.progress=progress;if(S.modal?.kind==='xhs-sync')renderModal();}});
    readingSync={busy:false,result,error:null};
  }catch(error){readingSync={busy:false,result:null,error};}
  render();if(S.modal?.kind==='xhs-sync')renderModal();else if(!automatic)openModal('xhs-sync');
  if(automatic&&readingSync.error)toast('小花生自动同步未完成，原进度保留；可点击同步图标重试。');
  if(!automatic&&readingSync.result?.mode==='cloud'&&['auth-required','auth-error','auth-checking','connection-required','conflict'].includes(readingSync.result.cloud.status))await siteSync.open();
}
function readingSyncDetail(){
  const {busy,result,error}=readingSync,X=window.EnglishXiaohuashengSync,local=X.localEntry(location),meta=result?.receipt||X.receipt(S.records);
  const cloudMessages={'not-configured':'此入口尚未配置私人同步服务。','configuration-error':'私人同步配置暂不可用。','auth-checking':'正在自动核验本地登录状态，请稍候。','auth-error':'登录状态暂未核验成功，本地登录缓存已保留；请重试登录核验。','auth-required':'请先在记录同步中登录本人 GitHub，完成后返回此处重新获取小花生。','connection-required':'请先在记录同步中预览并连接英语记录，完成后返回此处重新获取小花生。',conflict:'私人记录存在冲突，请核对选择后再重新获取小花生。',error:'云端暂未确认，请打开记录同步重试。',pending:'本机记录已保留，仍在等待云端确认。',syncing:'私人记录仍在同步，请稍后重试。'};
  const progress=readingSync.progress,phase=progress?.phase;
  const progressText=phase==='local'?'正在通过本机授权读取小花生完整书架…':phase==='bookcase'?'云端正在读取书架，已取得 '+progress.books+' 本…':phase==='catalog'?'云端正在核对书目 '+progress.resolved+'／'+progress.total+' 本…':phase==='collections'?'云端正在核对套系 '+progress.resolved+'／'+progress.total+'…':phase==='queued'?'云端正在准备读取小花生完整书架…':'正在准备同步进度…';
  return h('div',{class:'reading-sync-detail'},h('h2',{},'同步小花生进度'),
    busy?h('p',{role:'status'},progressText):null,
    error?h('p',{role:'alert'},error.message):null,
    error?h('p',{class:'small-note'},'未完成导入，原进度保留。'+(error.code==='AUTH_REQUIRED'?'本机 App 授权需要重新核对；登录小花生网页不能修复此授权。':'')):null,
    ['local','cloud-live'].includes(result?.mode)?h('p',{role:'status'},'已'+(result.mode==='cloud-live'?'通过云端':'')+'实时读取完整书架 '+meta.wholeBookcaseCount+' 本，其中已读 '+meta.total+' 本；已关联进度 '+meta.matched+' 本，未找到对应书目 '+meta.unmatched+' 本，匹配有歧义 '+meta.ambiguous+' 本。已关联的共用素材进度已保存到本机。'+(meta.shelf?'其他书架同步 '+meta.shelf.books+' 本英文书。':'')):null,
    result?.mode==='cloud'&&result.cloud.ok?h('p',{role:'status'},meta?'已获取云端快照并合入共用进度。此次未实时访问小花生。':'已完成私人记录同步，但云端尚无 App 已读快照。'):null,
    meta?h('p',{class:'small-note'},'小花生抓取时间：'+new Date(meta.fetchedAt).toLocaleString('zh-CN')+' · 已读 '+meta.total+' 本 · 匹配 '+meta.matched+' 本'):null,
    result?.cloud&&!result.cloud.ok?h('p',{role:'status'},cloudMessages[result.cloud.status]||'云端尚未确认，已保存的本机记录保留。'):null,
    result?.cloud?.status==='conflict'?h('p',{class:'small-note'},'这是本机与云端同一记录的修改冲突，与书目匹配数量无关。请点击下方“核对同步冲突”，在英语记录中选择保留本机或云端值，再点击“确认选择并继续同步”；完成后重新获取小花生。'):null,
    ['local','cloud-live'].includes(result?.mode)&&result.cloud.ok?h('p',{class:'small-note'},'私人云端已确认，其他设备可同步获取。'):null,
    h('p',{class:'small-note'},'登录并连接私人英语记录后，每次打开英语启蒙自动同步一次；云端另在北京时间每天 03:00、10:00 同步书架、阅读状态与次数。无需打开网站或让 Mac 开机；失败保留原进度。'+(local?'未连接私人同步时仍可使用本机授权读取。':'')),
    ['local','cloud-live'].includes(result?.mode)&&result.unmatched.length?h('details',{},h('summary',{},'未找到对应书目 · '+result.unmatched.length+' 本'),h('p',{class:'small-note'},'这些书已从小花生读取，但未能关联到英语公共目录或“其他”英文书架的单册进度；也可能是中文、双语书或尚未收录的版本。不代表抓取失败，无需回小花生重新标记已读。若某本应出现在英语素材中，可打开原站核对具体版本；系统不会按同名强行关联。'),h('ul',{},result.unmatched.map(book=>h('li',{},h('a',{href:'https://www.xiaohuasheng.cn/book/'+encodeURIComponent(book.bookId),target:'_blank',rel:'noopener noreferrer'},book.title+' ↗'))))):null,
    ['local','cloud-live'].includes(result?.mode)&&result.ambiguous.length?h('details',{},h('summary',{},'匹配有歧义 · '+result.ambiguous.length+' 本'),h('p',{class:'small-note'},'存在多个候选书目，或外站身份／旧映射不一致；为避免串版，本次未自动关联新的单册进度，原有记录保留。可打开原站确认版本，后续需核对目录映射；这里不要求你选择本机或云端记录。'),h('ul',{},result.ambiguous.map(book=>h('li',{},h('a',{href:'https://www.xiaohuasheng.cn/book/'+encodeURIComponent(book.bookId),target:'_blank',rel:'noopener noreferrer'},book.title+' ↗'),' · '+({'multiple-books':'多个候选书目','public-app-id-conflict':'公共目录的外站身份不一致','existing-app-id-conflict':'外站身份与已有记录不一致','existing-mapping-conflict':'新旧书目映射不一致'}[book.reason]||'版本或书目身份待核对'))))):null,
    h('div',{class:'form-actions'},h('button',{type:'button',class:'button',disabled:busy,onclick:()=>siteSync.open()},result?.cloud?.status==='conflict'?'核对同步冲突':'打开记录同步'),h('button',{type:'button',class:'button primary',disabled:busy,onclick:syncXiaohuashengRead},busy?'同步中…':'重新获取小花生')));
}
function focusEnglishSearch(){document.getElementById('library-search')?.focus();}
function askEnglishSearch(event){
  if(event?.isComposing||event?.keyCode===229||(event?.key&&event.key!=='Enter'))return;
  event?.preventDefault();
  const input=document.getElementById('library-search'),query=input?.value??S.search;
  if(event&&window.XiaoyaSearchCore.intent(query)==='results'){
    applyEnglishSearch({target:{value:query}});focusEnglishSearch();return;
  }
  window.XiaoyaSiteSearch.open({query,submit:true,focus:input});
}
function applyEnglishSearch(event){
  if(event.isComposing)return;
  S.search=event.target.value;
  if(S.view!=='library'||libraryCollection!=='all'){navigate('library',{collection:'all'});focusEnglishSearch();return;}
  refreshLibraryTopicResults();
}
const BOOK_FINDERS=[{id:'epic',name:'Epic',url:'https://www.getepic.com/'},{id:'overdrive',name:'首都图书馆 · OverDrive',url:'https://clcn.overdrivechina.cn/'}];
function openBookFinder(){openModal('book-finder');void loadBookFinder(S.modal);}
function refreshBookFinder(){const focused=overlay.contains(document.activeElement);renderModal();if(focused)overlay.querySelector('button')?.focus({preventScroll:true});}
async function loadBookFinder(modal){
  const attempt=modal.attempt=(modal.attempt||0)+1;
  modal.available=[];modal.error='';modal.loading=true;refreshBookFinder();
  try{
    if(!siteSync)return;
    const state=await siteSync.getState('english');
    if(!state.authenticated)return;
    const result=await siteSync.bookFinderAccounts();
    // @CfSecAICode 遵循消费金融安全编码 BE-SECRET-001 规范: 仅保留可复制的入口名，不将私人账号放入页面状态、DOM或个人记录。
    if(S.modal===modal&&modal.attempt===attempt)modal.available=BOOK_FINDERS.filter(item=>typeof result.accounts?.[item.id]==='string').map(item=>item.id);
  }catch(error){if(S.modal===modal&&modal.attempt===attempt&&!['AUTH_REQUIRED','ACCESS_DENIED'].includes(error.code))modal.error='账号暂时无法读取，请稍后重试。';}
  finally{if(S.modal===modal&&modal.attempt===attempt){modal.loading=false;refreshBookFinder();}}
}
async function copyBookFinderAccount(provider,event){
  const modal=S.modal,button=event.currentTarget;
  if(modal?.kind!=='book-finder'||!modal.available?.includes(provider))return;
  button.disabled=true;button.setAttribute('aria-busy','true');
  try{
    if(!navigator.clipboard)throw new Error('当前浏览器无法复制账号，请使用 HTTPS 页面。');
    const account=siteSync.bookFinderAccounts().then(result=>{
      // @CfSecAICode 遵循消费金融安全编码 BE-AUTH-001 规范: 复制前实时验证本人会话；关闭浮层或退出后不接纳迟到账号。
      if(S.modal!==modal||!modal.available?.includes(provider))throw new Error('请重新打开找书后复制。');
      const value=result.accounts?.[provider];
      if(typeof value!=='string'||!value)throw new Error('账号暂不可用，请重新打开找书。');
      return value;
    });
    // Promise 形式保留移动端剪贴板所需的本次点击手势。
    if(window.ClipboardItem&&navigator.clipboard.write){
      const content=account.then(value=>new Blob([value],{type:'text/plain'}));content.catch(()=>{});
      await navigator.clipboard.write([new ClipboardItem({'text/plain':content})]);
    }else await navigator.clipboard.writeText(await account);
    toast('账号已复制');
  }catch(error){toast(error.code==='AUTH_REQUIRED'?'请登录本人 GitHub 后重新复制。':error.message||'复制未完成，请重试。');}
  finally{if(button.isConnected){button.disabled=false;button.removeAttribute('aria-busy');}}
}
function bookFinderDetail(){
  const modal=S.modal;
  return h('div',{class:'book-finder'},h('div',{class:'book-finder-links'},BOOK_FINDERS.map(item=>h('div',{class:'book-finder-row'},
    h('a',{class:'book-finder-link',href:item.url,target:'_blank',rel:'noopener noreferrer','aria-label':item.name+'（新页面打开）'},icon('book'),h('span',{},item.name),h('span',{'aria-hidden':'true'},'↗')),
    modal.available?.includes(item.id)?h('button',{type:'button',class:'icon-button book-finder-copy',title:'复制'+item.name+'账号','aria-label':'复制'+item.name+'账号',onclick:event=>copyBookFinderAccount(item.id,event)},icon('copy')):null))),
    modal.loading?h('p',{class:'small-note',role:'status'},'正在读取账号…'):null,
    modal.error?h('p',{class:'small-note',role:'alert'},modal.error,h('button',{type:'button',class:'text-link',onclick:()=>loadBookFinder(modal)},'重试')):null,
    !modal.loading&&!modal.error&&!modal.available?.length?ownerAuthNotice('登录本人 GitHub 后可复制账号。'):null);
}
function englishActions(){return h('div',{class:'top-actions'},h('label',{class:'english-site-search'},icon('search'),h('input',{id:'library-search',type:'search',value:S.search,placeholder:'搜索全部素材，提问按回车…','aria-label':'搜索素材或输入问题后按回车',oninput:applyEnglishSearch,oncompositionend:applyEnglishSearch,onkeydown:askEnglishSearch})),h('button',{id:'book-finder',type:'button',class:'button english-book-finder','aria-haspopup':'dialog','aria-label':'找书',onclick:openBookFinder},icon('book'),h('span',{},'找书')),h('button',{id:'reading-sync',type:'button',class:'button english-reading-sync',disabled:!profileReady||readingSync.busy,'aria-label':readingSync.busy?'正在同步小花生阅读进度':'同步小花生阅读进度',title:readingSync.busy?'正在同步小花生阅读进度':'同步小花生阅读进度','aria-busy':String(readingSync.busy),onclick:syncXiaohuashengRead},icon('sync')));}
function englishGlobalActions(){return window.XiaoyaSite.createActionMenu(h('div',{class:'top-actions'},siteSync?.createButton(),btn([icon('settings'),h('span',{},'宝宝资料')],'profile',{'aria-label':'编辑宝宝资料',disabled:!profileReady},'icon-button'),btn([icon('download'),h('span',{},'备份')],'backup',{'aria-label':'备份英语启蒙记录'},'icon-button')));}
function footer(){return h('footer',{class:'page-foot'},h('span',{},'根据 '+C.sources.length+' 份来源资料整理 · '+C.stages.length+' 个阶段 / 节点 · '+C.resources.length+' 个素材系列'),h('span',{},'陪伴有节奏，成长不赶路。'));}
let renderMemo=null;
function renderValue(key,read){if(!renderMemo)return read();if(!renderMemo.has(key))renderMemo.set(key,read());return renderMemo.get(key);}
function renderBatch(read){
  if(renderMemo)return read();
  renderMemo=new Map();try{return BP.withReadScope(read);}finally{renderMemo=null;}
}
function render(){return renderBatch(renderContent);}
function automaticListTail(options){return window.EnglishAutomaticList.tail({...options,load:(from,to)=>renderBatch(()=>options.load(from,to))});}
function renderContent(){const active=document.activeElement;const id=active?.id;const pos=active?.selectionStart;const x=window.scrollX,y=window.scrollY;const content=!bookLoader.ready&&window.EnglishCatalogLoader.needsBooks(S.view,libraryCollection)?(S.view==='library'?h('div',{class:'library-view'},libraryCollectionTabs(),bookLoadingContent()):bookLoadingContent()):({baby:babyView,'qing-progress':()=>practiceView('qing'),'xu-progress':()=>practiceView('xu'),'low-age-progress':()=>practiceView('low-age'),routes:routesView,library:libraryView,relations:relationsView,sources:sourcesView})[S.view]();organizePage(content);
if(!siteShell){siteShell=window.XiaoyaSite.createShell({sectionId:'english',siteRoot:window.XIAOYA_SITE_ROOT,onNavigate:navigateEnglish,getSearchQuery:()=>S.search});el.replaceChildren(siteShell.element);}
siteShell.update({navigation:englishNavigation(),activeId:S.view,title:NAV.find(x=>x[0]===S.view)?.[1]||''});
siteShell.globalActions.replaceChildren(englishGlobalActions());siteShell.actions.replaceChildren(englishActions());siteShell.content.replaceChildren(h('div',{class:'content'},content,footer()));clearTimeout(window.EnglishStartupTimer);syncRouteTabs();if(S.view==='baby')syncVocabularyFoldToggle();
if(lastFocus?.id&&!lastFocus.isConnected)lastFocus=document.getElementById(lastFocus.id)||lastFocus;
if(id){const target=document.getElementById(id);if(target){target.focus({preventScroll:true});if(typeof pos==='number'&&target.setSelectionRange)try{target.setSelectionRange(pos,pos);}catch{}}}window.scrollTo(x,y);}

function leafArt(){const w=h('div',{class:'hero-art','aria-hidden':'true'});w.innerHTML='<svg viewBox="0 0 270 180" fill="none"><circle cx="201" cy="48" r="28" fill="#dce5ba"/><path d="M12 154C65 135 89 169 141 141c43-23 77-7 121-15" stroke="#b6c8a3" stroke-width="1.5" stroke-dasharray="4 5"/><path d="M38 142h43v-23h43V96h43V72h43" stroke="#a3bb91" stroke-width="2" stroke-linecap="round"/><rect x="49" y="91" width="27" height="28" rx="3" transform="rotate(-9 49 91)" fill="#e0c28a"/><path d="M62 94l3 19M54 98l5-1M67 96l5-1" stroke="#b29966"/><rect x="125" y="69" width="29" height="25" rx="4" transform="rotate(7 125 69)" fill="#b6c5d4"/><path d="M139 73l-2 16m-9-13 6 1m8 0 6 1" stroke="#7b95aa"/><path d="M200 71V39m0 22c-20 0-24-13-20-22 14-1 23 7 20 22Zm0-15c-1-19 8-29 23-27 3 18-7 30-23 27Z" fill="#8fac7c"/><path d="M200 72v-29m0 16-13-12m13-5 14-15" stroke="#6a8c60" stroke-width="1.5"/><ellipse cx="200" cy="75" rx="22" ry="3" fill="#d6e2c9"/><path d="m231 96 2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1 2-5Z" fill="#cfb36f"/><circle cx="91" cy="67" r="2" fill="#b5c89d"/><path d="M27 67v8m-4-4h8M165 31v7m-3-3h6" stroke="#b7c7a5" stroke-width="1.5"/></svg>';w.append(h('span',{class:'hero-art-label'},'ONE LITTLE STEP AT A TIME'));return w;}
function findResource(names){for(const name of names){const n=String(name).toLowerCase().trim();const exact=C.resources.find(r=>[r.title,...(r.aliases||[])].some(t=>t.toLowerCase()===n));if(exact)return exact;const r=C.resources.find(r=>[r.title,...(r.aliases||[])].some(title=>r.levels.some(level=>(title+' '+level).toLowerCase().includes(n))));if(r)return r;const partial=C.resources.find(r=>[r.title,...(r.aliases||[])].some(t=>t.toLowerCase().includes(n)));if(partial)return partial;}return null;}
function roleLabel(value,role){return EnglishModel.materialUsageLabel(value,role);}
function defaultChain(){if(age()?.totalMonths<36)return lowAgeRecommendation().steps;const e=window.ROADMAP_RAW.editorial?.recommendation;if(e?.steps?.length)return e.steps;return [{title:'把儿歌唱成游戏',description:'选一首熟悉的 SSS 儿歌，跟着唱、做动作。',minutes:'3 分钟',materialNames:['SSS'],routeId:'xu',stageId:'xu-1',actionTips:['先示范动作，再在熟悉的节奏中重复。']},{title:'在生活里听懂词',description:'指真实物品、做动作，让名词和动词有具体含义。',minutes:'3 分钟',materialNames:['名词卡','动词卡'],routeId:'xu',stageId:'xu-1',actionTips:['从熟悉的身体、食物、玩具和动作开始。']},{title:'一本很短的共读',description:'试读闪卡式绘本；读图、指物、读短句，兴趣优先。',minutes:'3–5 分钟',materialNames:['培生词汇妙趣屋'],routeId:'xu',stageId:'xu-2',actionTips:['这是可选试读，不要求先完成一套。']},{title:'把熟悉的声音再听一次',description:'重听刚唱过、读过的内容，能关联画面和动作就好。',minutes:'2–3 分钟',materialNames:['SSS'],routeId:'xu',stageId:'xu-1',actionTips:['从见过、玩过的内容开始，愿意听再继续。']}];}
function coverLabel(r){return r.coverSource?({program:'节目宣传图',reference:'素材参考图','series-example':'套系示例封面','series-cover':'套装封面','individual-book':'单本封面'}[r.coverSource.kind]||'素材图片'):'原资料封面';}
function thumb(r,cls='mini-thumb'){if(r.cover)return h('img',{class:cls,src:asset(r.cover),alt:r.title+'，'+coverLabel(r),loading:'lazy'});return h('span',{class:cls,style:{display:'grid',placeItems:'center',background:r.type==='reader'?'#ede9f5':'#edf1e5',color:r.type==='reader'?'#9b8fbb':'#86a277'}},icon(r.type==='song'?'music':r.type==='animation'?'play':'book'));}
// 词汇属于个人英语 records；公开页面只包含通用分类和交互。
const V=window.EnglishVocabulary;
const vocabState={channel:'listening',type:'word',category:'all',search:'',folds:new Map(),filteredFolds:new Map(),limits:new Map(),drafts:{}};
let englishOwnerAuthenticated=false,englishOwnerAuthVersion=0;
function ownerAuthNotice(loginMessage){
  const session=siteSync?.getSessionState()||{message:'正在自动核验本地登录状态…'};
  return h('p',{class:'small-note',role:'status'},session.canLogin?loginMessage:session.message,
    session.canLogin||session.canRetry?h('button',{type:'button',class:'text-link',onclick:()=>session.canRetry?void siteSync.retryAuthentication().catch(error=>toast(error.message)):void siteSync.open()},session.canRetry?'重试登录核验':'登录 GitHub'):null);
}
function requireVocabularyAuth(){if(!englishOwnerAuthenticated)throw new Error('请先使用本人 GitHub 登录后查看和编辑语言记录。');}
async function refreshEnglishOwnerAuth(){
  const version=++englishOwnerAuthVersion;
  // @CfSecAICode 遵循消费金融安全编码 BE-AUTH-001 规范: 只采用现有服务端本人会话验证结果，不按本机记录或客户端用户名放行。
  englishOwnerAuthenticated=false;vocabState.drafts={};
  if(S.modal?.kind?.startsWith('vocab-')){S.modal=null;overlay.replaceChildren();if(!S.preview)document.body.style.overflow='';}
  for(let i=modalTrail.length-1;i>=0;i--)if(modalTrail[i].modal.kind.startsWith('vocab-'))modalTrail.splice(i,1);
  if(S.view==='baby'||S.view==='library')render();
  try{const state=await siteSync.getState('english');if(version!==englishOwnerAuthVersion)return;englishOwnerAuthenticated=state.authenticated===true;}catch{/* 验证失败时保持隐藏。 */}
  if(version===englishOwnerAuthVersion&&(S.view==='baby'||S.view==='library'))render();
}
function listeningWords(){return !englishOwnerAuthenticated?0:V.initialized(S.records)?V.summary(S.records).listening.word.unique:Number(S.profile.vocabulary)||0;}
function vocabularyOptions(selected){selected=V.resolveCategory(S.records,selected);return V.categories(S.records).map(c=>h('option',{value:c.id,selected:c.id===selected},c.name));}
function vocabSave(changes,base){
  requireVocabularyAuth();
  if(base&&Object.entries(base).some(([key,value])=>value!==JSON.stringify(S.records[key]||null)))throw new Error('相关记录已被其他页面更新，输入已保留，请关闭后重新核对。');
  if(!savePracticeRecords(changes))throw new Error('保存失败，输入已保留，请重试或导出备份。');
}
function vocabBase(keys){return Object.fromEntries(keys.map(key=>[key,JSON.stringify(S.records[key]||null)]));}
function vocabularyFolds(){return vocabState.search.trim()||vocabState.category!=='all'?vocabState.filteredFolds:vocabState.folds;}
function syncVocabularyFoldToggle(){
  const button=document.getElementById('vocabulary-fold-toggle');if(!button)return;
  const folds=[...document.querySelectorAll('#vocabulary-results .vocabulary-fold')],expand=folds.some(fold=>!fold.open),label=expand?'全部展开':'全部折叠';
  button.textContent=expand?'＋':'−';button.title=label;button.setAttribute('aria-label',label);button.setAttribute('aria-expanded',String(folds.length>0&&!expand));button.disabled=!folds.length;
}
function vocabularyQuickAdd(category,pos){return h('button',{type:'button',class:'vocabulary-quick-add','data-action':'vocab-new','data-type':'word','data-category':category,'data-pos':pos,title:'在当前分类新增单词','aria-label':'在'+V.POS[pos]+'／'+(V.categories(S.records).find(c=>c.id===category)?.name||'其他')+'中新增单词',onclick:e=>{e.preventDefault();e.stopPropagation();vocabularyAction(e.currentTarget);}},'＋');}
function vocabularyFold(key,label,content,kind,add=null){
  const folds=vocabularyFolds();
  return h('details',{class:'vocabulary-fold '+kind,'data-vocab-fold':key,open:folds.get(key)??true,ontoggle:e=>{if(e.currentTarget.isConnected){folds.set(key,e.currentTarget.open);syncVocabularyFoldToggle();}}},h('summary',{},label,add),content);
}
function vocabularyResults(){
  const groups=V.groupEntries(S.records,{channel:vocabState.channel,type:vocabState.type,categoryId:vocabState.category,search:vocabState.search});
  const total=groups.reduce((n,g)=>n+g.total,0);
  const categoryList=group=>group.categories.map(cat=>{
    const key=JSON.stringify([vocabState.channel,vocabState.type,group.id,cat.id]),limit=vocabState.limits.get(key)||30;
    const row=e=>h('li',{class:'vocabulary-row'},btn([h('span',{class:'vocabulary-text'},e.text),e.aliases.length?h('small',{},e.aliases.join(' / ')):null],'vocab-edit',{id:'vocabulary-entry-'+e.key,'data-key':e.key,'aria-label':'编辑词条 '+e.text},'vocabulary-name'));
    const list=h('ul',{class:'vocabulary-list'+(vocabState.type==='word'?' vocabulary-word-list':'')},cat.entries.slice(0,limit).map(row));
    const tail=limit<cat.entries.length?automaticListTail({total:cat.entries.length,limit,step:30,load:(from,to)=>{vocabState.limits.set(key,to);list.append(...cat.entries.slice(from,to).map(row));if(to>=cat.entries.length)tail.remove();}}):null;
    const content=h('div',{},list,tail);
    if(vocabState.type!=='word')return content;
    return vocabularyFold(key,[h('strong',{},cat.name),h('small',{},cat.entries.length)],content,'vocabulary-category-fold',vocabularyQuickAdd(cat.id,group.id));
  });
  return h('div',{id:'vocabulary-results'},vocabState.search||vocabState.category!=='all'?h('p',{class:'vocabulary-count',role:'status'},'筛选出 '+total+' 条'):null,
    groups.length?groups.map(group=>vocabState.type==='word'?vocabularyFold(JSON.stringify([vocabState.channel,vocabState.type,group.id]),[h('span',{class:'vocabulary-pos-label vocabulary-pos-'+group.id},group.label),h('small',{},group.total)],h('div',{class:'vocabulary-category-groups'},categoryList(group)),'vocabulary-pos-fold'):categoryList(group)):h('p',{class:'empty'},V.entries(S.records).length?'暂无匹配词条，可调整筛选或点击“新增”。':'点击“新增”，选择单词词性、短语或句型。'));
}
function vocabularyPopover(id,trigger,content){
  const panel=h('div',{id,class:'vocabulary-popover',popover:'auto',ontoggle:e=>{
    const open=e.newState==='open';trigger.setAttribute('aria-expanded',String(open));
    if(open){const rect=trigger.getBoundingClientRect(),width=panel.getBoundingClientRect().width;panel.style.left=Math.max(8,Math.min(rect.right-width,innerWidth-width-8))+'px';panel.style.top=Math.max(8,Math.min(rect.bottom+5,innerHeight-panel.getBoundingClientRect().height-8))+'px';panel.querySelector('input,button,select')?.focus({preventScroll:true});}
  },onkeydown:e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();panel.hidePopover();trigger.focus({preventScroll:true});}}},content);
  return panel;
}
function vocabularyToolbar(stats){
  const add=btn('＋新增','vocab-add-menu',{id:'vocabulary-add-toggle',popovertarget:'vocabulary-add-menu','aria-label':'新增单词、短语、句型或管理分类','aria-expanded':'false'},'vocabulary-add-toggle');
  const menu=vocabularyPopover('vocabulary-add-menu',add,Object.entries(V.TYPES).map(([type,label])=>btn('＋ '+label,'vocab-new',{'data-type':type},'vocabulary-new-choice')).concat(btn('＋ 分类 / 管理分类','vocab-categories',{},'vocabulary-new-choice')));
  const search=btn(icon('search'),'vocab-search-menu',{id:'vocabulary-search-toggle',popovertarget:'vocabulary-search-popover','aria-label':'搜索词条与筛选分类',title:'搜索 / 分类筛选','aria-expanded':'false'},'icon-button');
  const update=()=>{vocabState.filteredFolds.clear();document.getElementById('vocabulary-results')?.replaceWith(vocabularyResults());syncVocabularyFoldToggle();search.classList.toggle('active',!!vocabState.search||vocabState.category!=='all');};
  const input=h('input',{id:'vocabulary-search',type:'search',value:vocabState.search,placeholder:'搜索词条或分类','aria-label':'搜索词条',oninput:e=>{if(!e.isComposing){vocabState.search=e.target.value;update();}},oncompositionend:e=>{vocabState.search=e.target.value;update();}});
  const select=h('select',{hidden:vocabState.type!=='word',id:'vocabulary-category-filter','aria-label':'按分类查看词条',onchange:e=>{vocabState.category=e.target.value;update();}},h('option',{value:'all',selected:vocabState.category==='all'},'全部分类'),vocabularyOptions(vocabState.category));
  const filters=vocabularyPopover('vocabulary-search-popover',search,h('div',{class:'vocabulary-search-fields'},input,select,h('button',{type:'button',class:'text-link',onclick:()=>{vocabState.search='';vocabState.category='all';input.value='';select.value='all';update();input.focus();}},'清除筛选')));
  search.classList.toggle('active',!!vocabState.search||vocabState.category!=='all');
  return h('div',{class:'vocabulary-toolbar'},h('div',{class:'vocabulary-type-tabs',role:'group','aria-label':'语言内容类型'},Object.entries(V.TYPES).map(([id,label])=>btn([label,h('small',{},stats[vocabState.channel][id].unique)],'vocab-type',{'data-type':id,id:'vocab-type-'+id,'aria-pressed':id===vocabState.type},id===vocabState.type?'active':''))),h('div',{class:'vocabulary-toolbar-actions'},btn('−','vocab-folds',{id:'vocabulary-fold-toggle','aria-label':'全部折叠',title:'全部折叠','aria-controls':'vocabulary-results'},'icon-button'),add,search),menu,filters);
}
function vocabularyPanel(){
  if(!englishOwnerAuthenticated)return h('section',{class:'vocabulary-panel'},h('h1',{id:'vocabulary-title'},'宝宝的语言记录'),ownerAuthNotice('请使用本人 GitHub 登录后查看和编辑语言记录。'));
  const stats=V.summary(S.records),ch=vocabState.channel;
  return h('section',{class:'vocabulary-panel','aria-labelledby':'vocabulary-title'},
    h('div',{class:'vocabulary-heading'},h('h1',{id:'vocabulary-title'},'宝宝的语言记录'),h('div',{class:'vocabulary-tools'},btn(icon('download'),'vocab-import',{'aria-label':'批量导入词汇',title:'批量导入'},'icon-button'))),
    h('div',{class:'vocabulary-channels',role:'group','aria-label':'记录能力'},Object.entries(V.CHANNELS).map(([id,label])=>btn([h('strong',{},label),h('span',{},stats[id].word.unique+'词 · '+stats[id].phrase.unique+'短语 · '+stats[id].pattern.unique+'句型')],'vocab-channel',{'data-channel':id,id:'vocab-channel-'+id,'aria-pressed':id===ch},'vocabulary-channel'+(id===ch?' active':'')))),
    vocabularyToolbar(stats),vocabularyResults(),
    h('details',{class:'vocabulary-notes'},h('summary',{},'计数规则与英语偏好'),h('p',{class:'small-note'},'同一能力、同一类型内去重，重复输入不增加数量。foot/feet、toe/toes、tooth/teeth视为同词。短语不拆入单词，听懂与会说独立。'),h('p',{class:'small-note'},V.initialized(S.records)?'浏览建议采用听懂单词明细 '+stats.listening.word.unique+' 词；历史估计 '+S.profile.vocabulary+' 词保留在资料中，不据词数自动晋级。':'明细尚未建立，浏览建议暂沿用历史听力估计 '+S.profile.vocabulary+' 词。'),h('div',{class:'profile-mode'},'素材呈现偏好',h('div',{class:'mode-switch'},btn('共读与音频','mode',{'data-mode':'audio','aria-pressed':S.profile.mode==='audio'},S.profile.mode==='audio'?'active':''),btn('也查看动画','mode',{'data-mode':'video','aria-pressed':S.profile.mode==='video'},S.profile.mode==='video'?'active':''))),btn('宝宝资料与备份','profile',{},'text-link')));
}
function vocabularyAddForm(){
  const m=S.modal,label=V.TYPES[m.type],draft=m.draft;
  draft.channels??=[draft.channel];
  draft.items??=[draft.text||''];
  const rows=h('div',{class:'vocabulary-entry-inputs'});
  const updateFeedback=()=>{
    const channels=Object.keys(V.CHANNELS),items=[...rows.children];
    items.forEach(row=>{row.querySelector('.vocabulary-entry-feedback').textContent='';});
    try{
      const data=V.parseImport(draft.items,{type:m.type,channels,categoryId:draft.categoryId,pos:draft.pos},''),plan=V.additionPlan(S.records,data);
      let offset=0;
      for(const row of items){
        if(!V.canonical(row.querySelector('input').value,m.type))continue;
        const results=plan.results.slice(offset,offset+channels.length);offset+=channels.length;
        const names=state=>results.filter(result=>result.state===state&&(state==='existing'||draft.channels.includes(result.entry.channel))).map(result=>V.CHANNELS[result.entry.channel]);
        const existing=names('existing'),repeated=names('repeated'),added=names('added');
        row.querySelector('.vocabulary-entry-feedback').textContent=[existing.length?'已记录：'+existing.join('、'):null,repeated.length?'本次重复：'+repeated.join('、')+'（只添加一次）':null,added.length?'将新增：'+added.join('、'):null].filter(Boolean).join('；');
      }
    }catch{/* 空行及未完成输入在提交时统一校验，不打断录入。 */}
  };
  const syncRows=()=>{draft.items=[...rows.querySelectorAll('input')].map(e=>e.value);[...rows.children].forEach((row,i)=>{const input=row.querySelector('input'),remove=row.querySelector('.vocabulary-entry-remove'),feedback=row.querySelector('.vocabulary-entry-feedback');input.id=i?'vocabulary-text-'+i:'vocabulary-text';input.setAttribute('aria-label','第'+(i+1)+'条'+label);feedback.id='vocabulary-feedback-'+i;input.setAttribute('aria-describedby',feedback.id);remove.disabled=rows.children.length===1;remove.setAttribute('aria-label','删除第'+(i+1)+'条'+label);});updateFeedback();};
  const addRow=(after)=>{const row=makeRow('');after.after(row);syncRows();rows.closest('form').dataset.dirty='true';row.querySelector('input').focus();};
  const makeRow=value=>h('div',{class:'vocabulary-entry-input-row'},h('input',{name:'text',type:'search',value,maxlength:100,placeholder:'输入'+label,onkeydown:e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();addRow(e.currentTarget.parentElement);}}}),h('button',{type:'button',class:'icon-button',title:'再加一条','aria-label':'再加一条'+label,onclick:e=>addRow(e.currentTarget.parentElement)},'＋'),h('button',{type:'button',class:'icon-button vocabulary-entry-remove',title:'删除这一条',onclick:e=>{const row=e.currentTarget.parentElement,target=row.nextElementSibling||row.previousElementSibling;row.remove();syncRows();rows.closest('form').dataset.dirty='true';target.querySelector('input').focus();}},'−'),h('small',{class:'vocabulary-entry-feedback','aria-live':'polite'}));
  rows.append(...draft.items.map(makeRow));syncRows();
  const updateDraft=e=>{e.currentTarget.dataset.dirty='true';if(e.isComposing)return;if(e.target.name==='text')syncRows();else if(e.target.name==='channel'){draft.channels=new FormData(e.currentTarget).getAll('channel');updateFeedback();}else if(e.target.name)draft[e.target.name]=e.target.value;e.currentTarget.querySelector('.form-error').textContent='';};
  return h('form',{id:'vocabulary-add',class:'practice-form',oninput:updateDraft,onchange:updateDraft,oncompositionend:updateDraft},h('h2',{},'新增'+label),
    h('input',{type:'hidden',name:'type',value:m.type}),
    h('fieldset',{class:'form-row vocabulary-entries'},h('legend',{},label+'内容'),rows),
    h('div',{class:'practice-form-grid'},h('fieldset',{class:'form-row vocabulary-channel-field'},h('legend',{},'能力（可多选）'),h('div',{class:'vocabulary-channel-tags'},Object.entries(V.CHANNELS).map(([id,label])=>h('label',{},h('input',{type:'checkbox',name:'channel',value:id,checked:draft.channels.includes(id)}),label)))),(m.type==='word'?h('label',{class:'form-row'},'分类',h('select',{name:'categoryId'},vocabularyOptions(draft.categoryId))):null),m.type==='word'?h('label',{class:'form-row'},'词性',h('select',{name:'pos'},Object.entries(V.POS).map(([id,label])=>h('option',{value:id,selected:id===draft.pos},label)))):null),
    h('p',{class:'form-error',role:'alert'}),h('button',{type:'submit',class:'button primary'},'添加'+label));
}
function vocabularyShowAdded(entries){
  if(!entries.some(entry=>entry.channel===vocabState.channel))vocabState.channel=entries[0].channel;
  vocabState.type=entries[0].type;vocabState.category='all';vocabState.search='';
  const keys=new Set(entries.map(entry=>entry.key));
  for(const group of V.groupEntries(S.records,{channel:vocabState.channel,type:vocabState.type}))for(const category of group.categories){
    const index=category.entries.reduce((last,entry,i)=>keys.has(entry.key)?i:last,-1);if(index<0)continue;
    const groupKey=JSON.stringify([vocabState.channel,vocabState.type,group.id]),key=JSON.stringify([vocabState.channel,vocabState.type,group.id,category.id]);
    vocabState.folds.set(groupKey,true);vocabState.folds.set(key,true);
    vocabState.limits.set(key,Math.max(vocabState.limits.get(key)||30,Math.ceil((index+1)/30)*30));
  }
  render();
  const entry=entries.find(entry=>entry.channel===vocabState.channel),target=document.getElementById('vocabulary-entry-'+entry.key);
  target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest'});
}
function vocabularyEditForm(){
  const m=S.modal,e=V.entries(S.records).find(e=>e.key===m.id);if(!e)return h('p',{},'这条记录已被删除。');
  m.base??=vocabBase([e.key]);
  return h('form',{id:'vocabulary-edit',class:'practice-form',oninput:e=>e.currentTarget.dataset.dirty='true'},h('h2',{},'编辑'+V.CHANNELS[e.channel]+V.TYPES[e.type]),
    h('label',{class:'form-row'},'内容',h('input',{name:'text',value:e.text,required:true,maxlength:100})),
    (e.type==='word'?h('label',{class:'form-row'},'分类',h('select',{name:'categoryId'},vocabularyOptions(e.categoryId))):null),
    e.type==='word'?h('label',{class:'form-row'},'词性',h('select',{name:'pos'},h('option',{value:'',selected:!e.pos},'不标注'),Object.entries(V.POS).map(([id,label])=>h('option',{value:id,selected:e.pos===id},label)))):null,
    h('p',{class:'form-error',role:'alert'}),h('div',{class:'form-actions'},btn('删除词条','vocab-delete',{'data-key':e.key},'button practice-delete'),h('button',{type:'submit',class:'button primary'},'保存修改')));
}
function vocabularyImportFields(form){const word=form.elements.type.value==='word';for(const name of ['categoryId','pos']){const field=form.elements[name];field.disabled=!word;field.closest('label').hidden=!word;}}
function vocabularyImportForm(){return h('form',{id:'vocabulary-import',class:'practice-form',oninput:e=>{e.currentTarget.dataset.dirty='true';S.modal.plan=null;vocabularyImportFields(e.currentTarget);e.currentTarget.querySelector('.vocabulary-import-preview')?.replaceChildren();e.currentTarget.querySelector('[data-action="vocab-import-save"]').hidden=true;},onchange:e=>{e.currentTarget.dataset.dirty='true';S.modal.plan=null;vocabularyImportFields(e.currentTarget);e.currentTarget.querySelector('.vocabulary-import-preview')?.replaceChildren();e.currentTarget.querySelector('[data-action="vocab-import-save"]').hidden=true;}},
  h('h2',{},'批量导入语言记录'),h('p',{class:'small-note'},'每条用换行、逗号或顿号分隔；短语内保留空格。下列选项用于普通文本，也可粘贴带分类的JSON。'),
  h('div',{class:'practice-form-grid'},h('label',{class:'form-row'},'能力',h('select',{name:'channel'},Object.entries(V.CHANNELS).map(([id,label])=>h('option',{value:id,selected:id===vocabState.channel},label)))),h('label',{class:'form-row'},'内容类型',h('select',{name:'type'},Object.entries(V.TYPES).map(([id,label])=>h('option',{value:id,selected:id===vocabState.type},label)))),h('label',{class:'form-row',hidden:vocabState.type!=='word'},'分类',h('select',{name:'categoryId',disabled:vocabState.type!=='word'},vocabularyOptions('uncategorized'))),h('label',{class:'form-row',hidden:vocabState.type!=='word'},'词性（可选）',h('select',{name:'pos',disabled:vocabState.type!=='word'},h('option',{value:''},'不标注'),Object.entries(V.POS).map(([id,label])=>h('option',{value:id},label))))),
  h('label',{class:'form-row'},'要导入的内容',h('textarea',{name:'text',rows:8,required:true,maxlength:300000,'aria-label':'批量导入内容',placeholder:'每行一条，或用逗号分隔'})),
  h('details',{},h('summary',{},'结构化JSON格式'),h('p',{class:'small-note'},'version为1，batchId为唯一批次编号，entries数组每项包含text、channel（listening/speaking）、type（word/phrase/pattern）、categoryId、pos。同一能力和类型内重复内容只算一条，历史count字段保留但不累计。分类编号可在管理分类中查看。')),
  h('div',{class:'vocabulary-import-preview','aria-live':'polite'}),h('p',{class:'form-error',role:'alert'}),h('div',{class:'form-actions'},h('button',{type:'submit',class:'button'},'预览导入'),btn('确认导入','vocab-import-save',{hidden:true},'button primary')));
}
function vocabularyCategoryForm(){return h('div',{class:'vocabulary-category-manager'},h('h2',{},'新增 / 管理分类'),h('p',{class:'small-note'},'分类只分一级；单词另外选择名词、动词、形容词、副词等词性。删除分类后，词条保留在其他分类。'),
  h('form',{id:'vocabulary-category-add',class:'vocabulary-category-row practice-form',oninput:e=>e.currentTarget.dataset.dirty='true'},h('label',{},h('span',{class:'sr-only'},'新分类名称'),h('input',{name:'name',placeholder:'新分类名称',required:true,maxlength:30})),h('button',{type:'submit',class:'button primary'},'添加分类'),h('p',{class:'form-error',role:'alert'})),
  V.categories(S.records).filter(c=>c.id!=='uncategorized').map(c=>h('form',{class:'vocabulary-category-row practice-form','data-category-id':c.id,oninput:e=>e.currentTarget.dataset.dirty='true'},h('label',{},h('span',{class:'sr-only'},'分类名称 '+c.name),h('input',{name:'name',value:c.name,maxlength:30,required:true})),h('small',{},c.id),h('button',{type:'submit',class:'button'},'保存'),btn('删除','vocab-category-delete',{'data-id':c.id,'aria-label':'删除分类 '+c.name},'text-link'),h('p',{class:'form-error',role:'alert'}))));
}
function vocabularySubmit(form){try{
  requireVocabularyAuth();
  const f=new FormData(form),m=S.modal;form.querySelector('.form-error').textContent='';
  if(form.id==='vocabulary-import'){
    const data=V.parseImport(f.get('text'),Object.fromEntries(f),crypto.randomUUID()),changes=V.importPlan(S.records,data),after=V.summary({...S.records,...changes}),before=V.summary(S.records);
    m.plan={changes,base:vocabBase(Object.keys(changes))};const area=form.querySelector('.vocabulary-import-preview');area.replaceChildren(h('h3',{},'导入预览'),h('p',{},Object.keys(V.CHANNELS).map(ch=>V.CHANNELS[ch]+'：'+Object.keys(V.TYPES).map(t=>V.TYPES[t]+' '+after[ch][t].unique+'（新增'+(after[ch][t].unique-before[ch][t].unique)+'）').join(' / ')).join('；')),h('p',{class:'small-note'},'本批包含 '+data.entries.length+' 条输入；重复词条去重，其他个人记录保留。'),h('p',{class:'small-note'},data.entries.slice(0,12).map(e=>e.text).join(' · ')+(data.entries.length>12?' …':'')));form.querySelector('[data-action="vocab-import-save"]').hidden=false;return;
  }
  if(form.id==='vocabulary-edit'){
    const e=V.entries(S.records).find(e=>e.key===m.id);if(!e)throw new Error('词条已被删除，请重新核对。');const input={...e,...Object.fromEntries(f)},newKey=V.entryKey(input.text,input.type,input.channel);if(newKey!==m.id&&S.records[newKey])throw new Error('该词条已有历史记录，请用新增记录恢复，避免覆盖。');vocabSave(V.edit(S.records,m.id,input),m.base);form.dataset.dirty='false';closeModal();render();toast('词条已更新');return;
  }
  if(form.id==='vocabulary-add'){
    const channels=f.getAll('channel'),data=V.parseImport(f.getAll('text'),{...Object.fromEntries(f),channels},''),plan=V.additionPlan(S.records,data);
    if(!plan.added.length)throw new Error('所选能力下均已记录，无需重复添加；可修改内容或切换听懂／会说。');
    vocabSave(plan.changes);m.draft.text='';m.draft.items=[''];form.dataset.dirty='false';closeModal();vocabularyShowAdded(plan.added);
    const counts=entries=>Object.keys(V.CHANNELS).map(channel=>{const count=entries.filter(entry=>entry.channel===channel).length;return count?V.CHANNELS[channel]+count+'条':null;}).filter(Boolean).join('、');
    toast('已新增：'+counts(plan.added)+(plan.existing.length?'；已存在：'+counts(plan.existing)+'（未重复添加）':'')+(plan.repeated.length?'；本次重复输入已合并':''));return;
  }
  const id=form.dataset.categoryId||crypto.randomUUID();
  if(form.dataset.categoryId&&S.modal.categoryBase?.[V.CATEGORY+id]!==JSON.stringify(S.records[V.CATEGORY+id]||null))throw new Error('分类已在其他页面更新，请重新打开核对。');
  vocabSave(V.categoryChange(S.records,id,f.get('name')));form.dataset.dirty='false';m.categoryBase[V.CATEGORY+id]=JSON.stringify(S.records[V.CATEGORY+id]);if(form.id==='vocabulary-category-add'){const newRow=vocabularyCategoryForm().querySelector('[data-category-id="'+id+'"]');form.after(newRow);form.reset();}render();toast('分类已保存');
}catch(error){form.querySelector('.form-error').textContent=error.message;}}
function vocabularyAction(button){const action=button.dataset.action,key=button.dataset.key;try{
  requireVocabularyAuth();
  if(action==='vocab-folds'){const folds=[...document.querySelectorAll('#vocabulary-results .vocabulary-fold')],expand=folds.some(fold=>!fold.open),state=vocabularyFolds();for(const fold of folds){state.set(fold.dataset.vocabFold,expand);fold.open=expand;}syncVocabularyFoldToggle();return;}
  if(action==='vocab-channel'||action==='vocab-type'){vocabState[action==='vocab-channel'?'channel':'type']=button.dataset[action==='vocab-channel'?'channel':'type'];if(vocabState.type!=='word')vocabState.category='all';render();return;}
  if(action==='vocab-edit'){openModal('vocab-edit',key);return;}
  if(action==='vocab-import'){openModal('vocab-import');return;}
  if(action==='vocab-new'||action==='vocab-categories'){document.getElementById('vocabulary-add-menu')?.hidePopover();document.getElementById('vocabulary-add-toggle')?.focus({preventScroll:true});}
  if(action==='vocab-new'){const type=button.dataset.type,channel=vocabState.channel,categoryId=button.dataset.category||(vocabState.category!=='all'?vocabState.category:'uncategorized'),pos=type==='word'?(button.dataset.pos||'noun'):'',draftKey=JSON.stringify([channel,type,categoryId,pos]);const draft=vocabState.drafts[draftKey]??={text:'',channel,categoryId,pos};openModal('vocab-add',null,{type,draft});return;}
  if(action==='vocab-categories'){openModal('vocab-categories',null,{categoryBase:vocabBase(V.categories(S.records).map(c=>V.CATEGORY+c.id))});return;}
  if(action==='vocab-import-save'){const plan=S.modal.plan;if(!plan)throw new Error('请先预览当前内容。');vocabSave(plan.changes,plan.base);overlay.querySelector('form').dataset.dirty='false';closeModal();render();toast('导入完成；已保存到个人英语记录');return;}
  if(action==='vocab-delete'){if(!confirm('删除这个词条？可在本次操作后撤销。'))return;const old=S.records[key];vocabSave(V.remove(S.records,key),S.modal.base);overlay.querySelector('form').dataset.dirty='false';closeModal();render();toast('词条已删除');const tombstone=JSON.stringify(S.records[key]);document.getElementById('toast').append(h('button',{class:'text-link',type:'button',onclick:()=>{try{vocabSave({[key]:old},{[key]:tombstone});render();toast('已撤销删除');}catch(error){toast(error.message);}}},'撤销'));return;}
  if(action==='vocab-category-delete'){const id=button.dataset.id,form=button.closest('form');if(!confirm('删除该分类？词条将保留在其他分类中。'))return;vocabSave(V.categoryChange(S.records,id,'',{deleted:true}),{[V.CATEGORY+id]:S.modal.categoryBase[V.CATEGORY+id]});form.remove();S.modal.categoryBase[V.CATEGORY+id]=JSON.stringify(S.records[V.CATEGORY+id]);if(vocabState.category===id)vocabState.category='all';render();toast('分类已删除，词条仍保留');}
}catch(error){const form=button.closest('form'),alert=form?.querySelector('.form-error');if(alert)alert.textContent=error.message;else toast(error.message);}}

function babyView(){const a=age();const r=rec();const v=listeningWords();const low=v<300;const editorial=window.ROADMAP_RAW.editorial?.recommendation;const chain=defaultChain();const suggests=(r.suggested||[]).map(id=>byId.get(id)).filter(Boolean);let ready=suggests.length?suggests.slice(0,3):[findResource(['SSS']),findResource(['时光学名词卡']),findResource(['培生词汇妙趣屋'])].filter(Boolean);if(S.profile.mode==='video'){const lowStage=a?.totalMonths<36?stages.get(lowAgeRecommendation().trialStageId):null;const animation=lowStage?stageMaterials(lowStage).find(item=>item.resource.type==='animation')?.resource:findResource(['Yakka Dee']);if(animation)ready=ready.slice(0,2).concat(animation);}return h('div',{},vocabularyPanel(),h('div',{class:'recommend-strip'},icon('sprout'),h('span',{},h('strong',{},low?'当前建议：先把词和生活连起来':'当前建议：先试读、试听，再确认下一步'),'　·　'+(a?.totalMonths<36?'以低幼路线安排当下活动，结合实际理解调整。':'词数用于筛选候选，不能替代实际理解和 Phase 测试。'))),babySupplement(),section(low?'今天从这条小链路出发':'保留日常小循环，再试下一个节点','每次选一两项，1–3分钟起，愿意再继续',btn(['看完整路线 ',icon('arrow')],'view',{'data-view':'routes'},'text-link'),'01'),h('div',{class:'chain'},chain.map((item,i)=>{const resource=findResource(item.materialNames||[]);return h('article',{class:'chain-card'},h('div',{class:'step-number'},'0'+(i+1),h('span',{},item.minutes+(typeof item.minutes==='number'?' 分钟':''))),h('span',{class:'step-symbol'},icon(['music','hand','book','headphones'][i]||'book')),h('h3',{},item.title.replace(/^\d+\s*·\s*/,'')),h('p',{},item.description),btn(['活动与对应素材',icon('arrow')],'activity',{'data-id':i},'text-link'));})),h('div',{class:'two-col'},h('section',{class:'panel'},h('div',{class:'panel-title'},h('h3',{},'在四条路线里，找到此刻的位置'),h('span',{class:'chip edited'},'浏览建议')),h('div',{class:'route-match'},C.routes.map(route=>{const st=stages.get(r.routeStages?.[route.id])||route.stages[0];return btn([h('span',{class:'match-name'},h('i',{class:'dot',style:{'--route':route.color}}),route.name),h('span',{class:'match-body'},h('strong',{},shortStage(st)),h('p',{},route.id==='qing'&&routeAgeCase('qing').status!=='matched'?'原方案面向 3–4 岁，当前仅作资料参考':route.id==='banana'?ageCaseLabel('banana'):route.id==='low-age'?'按已保存的练习与阶段记录定位，年龄不决定进度':low?'闪卡与闪卡式绘本并行，向约300听力词积累':'目标词数用于浏览，需试读核验理解')),icon('chevron')],'stage',{'data-id':st.id},'match-row');})),h('p',{class:'small-note'},'四条路线保留各自的进阶标准；共用一本书，不表示整个阶段等价。')),h('section',{class:'panel'},h('div',{class:'panel-title'},h('h3',{},'先观察这些小信号'),icon('sprout')),h('div',{class:'practice-list'},(a?.totalMonths<36?lowAgeRecommendation().signals.map((text,i)=>({n:'观察'+(i+1),title:text,text:'在日常玩耍中观察即可；不抽考、不要求翻译或开口。'})):[{n:'先做',title:'听到词，能在生活里找到它',text:'借助实物、图片、动作理解；不要求每次口头回答。'},{n:'再看',title:'重复的短句，越来越熟悉',text:'能跟随熟悉的指令或看图理解句子，愿意再次翻阅。'},{n:low?'并行':'下一站',title:low?'闪卡式绘本，现在就可以共读':'选择相邻阶段的一份素材',text:low?'培生词汇妙趣屋、大猫预备级等，先选一份感兴趣的试读。':'看图能理解、愿意听完，再决定是否逐步增加难度。'}]).map(x=>h('div',{class:'practice-row'},h('span',{},x.n),h('div',{},h('strong',{},x.title),h('p',{},x.text))))),h('p',{class:'small-note'},r.reason||'词汇量来自家长估计；推荐是整理建议，不是测评结论。'))),section('先备好这几份，就可以开始','选孩子喜欢的一两份，不需要把整份书单全部备齐。',btn(['打开素材图鉴 ',icon('arrow')],'view',{'data-view':'library'},'text-link'),'02'),h('div',{class:'ready-materials'},ready.map(x=>btn([thumb(x),h('span',{class:'mini-title'},h('h4',{},x.title),h('p',{},TYPES[x.type]+' · '+Array.from(new Set(x.appearances.map(a=>routes.get(a.routeId)?.name))).filter(Boolean).join(' / '))),icon('chevron')],'resource',{'data-id':x.id},'material-mini'))),S.profile.mode==='video'?h('p',{class:'small-note'},'动画可从素材图鉴查看原表组合；是否使用屏幕由家长决定，儿歌和熟悉内容也可仅用音频与动作。'):null);}


function xuVariant(id=routes.get('xu').defaultVariantId||'xu-listening'){return routes.get('xu').variants?.find(v=>v.id===id)||{id:'xu-listening',label:'听力进阶',sourceId:'xu',stages:routes.get('xu').stages};}
function stageVariant(st){return st.routeId==='xu'?xuVariant(st.variantId||'xu-listening'):null;}
function versionLabel(st){return stageVariant(st)?.label||'';}
function stageName(st){if(!st)return '';return st.shortTitle||(st.routeId==='xu'?'第 '+st.order+' 阶段':st.routeId==='qing'?(st.order===7?'准桥梁':'常规 '+st.order):st.title.split(' · ')[0]);}
function stageLocation(st){return st?(versionLabel(st)?versionLabel(st)+' · ':'')+st.title:'';}
function viewedRoute(route){const plan=EnglishModel.getRoutePlan(C,route.id,S.routeDomain,S.profile);return plan?{...route,stages:plan.stages,summary:plan.summary,notes:[],sourceId:plan.sourceId,plan}:route;}
function comparisonCatalog(){return renderValue('comparison-catalog',()=>({...C,routes:C.routes.map(viewedRoute)}));}
function compareStage(id){return renderValue('compare-stage:'+id,()=>EnglishModel.compareStages(comparisonCatalog(),id));}
function xuVerification(){
  const evidence=window.ROADMAP_RAW.xuCurrent?.verification;if(!evidence)return null;
  return h('details',{class:'version-differences'},h('summary',{},'来源时间线 · 核对于 '+evidence.checkedAt),h('p',{},evidence.conclusion),h('ul',{},evidence.items.map(item=>h('li',{},h('strong',{},item.date+' · '+item.kind),h('p',{},h('a',{href:item.url,target:'_blank',rel:'noopener'},item.title)),h('p',{class:'small-note'},item.note)))),h('p',{class:'small-note'},evidence.limitation));
}
function availableRouteDomains(routeId){
  return window.ROADMAP_RAW.routePlan.domains.filter(domain=>{const plan=EnglishModel.getRoutePlan(C,routeId,domain.id,S.profile);return plan&&(plan.stages.length||plan.supportingStages.length);});
}
function ensureRouteDomain(routeId){
  const domains=availableRouteDomains(routeId);
  if(!domains.some(domain=>domain.id===S.routeDomain)){S.routeDomain=domains[0]?.id||'listening';S.compareStage=null;}
}
function routeDomainPanel(){
  const route=browseRoute(),domains=availableRouteDomains(route.id),current=domains.find(d=>d.id===S.routeDomain);
  const sourceLabel='查看'+route.name+' · '+(S.routeDomain==='listening'?'听力主线':current.label)+'原文';
  const original=sourceBtn(route.plan.sourceId,route.plan.page,sourceLabel);
  original.className='icon-button route-domain-source';original.replaceChildren(icon('source'));
  original.setAttribute('aria-label',sourceLabel);original.title=sourceLabel;
  original.addEventListener('click',event=>{event.stopPropagation();if(original.dataset.action==='preview'){event.preventDefault();showPreview(route.plan.sourceId,route.plan.page);}});
  const fold=h('details',{class:'route-domain-panel domain-reference-fold',open:S.routeDomain!=='listening'||readingFolds.get('route-domain-reference'),ontoggle:e=>{if(e.target===e.currentTarget&&e.currentTarget.isConnected)readingFolds.set('route-domain-reference',e.currentTarget.open);}},
    h('summary',{},h('span',{class:'route-domain-label'},'按能力查资料',h('small',{},'当前：'+(S.routeDomain==='listening'?'听力主线':current.label))),original),
    h('p',{},'这些是能力领域，可交叉发展；具体先后与并行安排见阶段内容。'),
    h('div',{class:'route-domain-options'},domains.map(d=>{const plan=EnglishModel.getRoutePlan(C,route.id,d.id,S.profile);return btn([d.id==='listening'?'听力主线':d.label,h('small',{},plan.stages.length?(d.id==='listening'?'阶段推进':'能力分支'):'原文方法')],'route-domain',{'data-domain':d.id,'aria-pressed':String(d.id===S.routeDomain)},d.id===S.routeDomain?'active':'');})),h('p',{},current.description));
  return fold;
}
function browseRoute(){return viewedRoute(routes.get(S.roadmapMode==='compare'?S.compareRoute:S.route==='all'?S.compareRoute:S.route));}
function browseStage(route){return route.stages.find(st=>st.id===S.compareStage)||route.stages[0];}
function openBrowseStage(id){
  readingFolds.set('origin-'+id,true);readingFolds.set('stage-card-'+id,true);
  for(const routeId of ['xu','qing','low-age','banana'])readingFolds.set('target-'+id+'-'+routeId,true);
}
function selectBrowseAuthor(id){
  const previous=browseRoute(),selected=browseStage(previous),all=!!readingFolds.get(routeExpansionKey());
  const mapped=selected?EnglishModel.libraryStageForRoute(C,'stage:'+selected.id,id,S.profile):'all';
  S.compareRoute=id;S.route=id;mobileRouteTab=id;
  ensureRouteDomain(id);
  const next=browseRoute();S.compareStage=next.stages.find(stage=>'stage:'+stage.id===mapped)?.id||next.stages[0]?.id||null;
  readingFolds.set(routeExpansionKey(),all);if(S.compareStage)openBrowseStage(S.compareStage);
  render();document.getElementById('browse-author-'+id)?.focus({preventScroll:true});
}
function authorPicker(legend){
  const selected=browseRoute(),comparison=S.roadmapMode==='compare',label=comparison?'当前为阶段对照，切换为独立排列':'当前为独立排列，切换为阶段对照';
  return h('section',{class:'route-author-picker','aria-label':'选择路线与查看模式'},h('div',{class:'route-author-options',onkeydown:e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)||!e.target.dataset.browseAuthor)return;
    const tabs=Array.from(e.currentTarget.querySelectorAll('[data-browse-author]')),index=tabs.indexOf(e.target);
    e.preventDefault();tabs[e.key==='Home'?0:e.key==='End'?tabs.length-1:(index+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length].click();
  }},['xu','qing','low-age','banana'].map(id=>h('button',{type:'button',id:'browse-author-'+id,'data-browse-author':id,'aria-pressed':String(selected.id===id),style:{'--route':routes.get(id).color},onclick:()=>selectBrowseAuthor(id)},routes.get(id).name)),
    btn(icon(comparison?'network':'layers'),'roadmap-mode',{'data-mode':comparison?'complete':'compare','aria-label':label,title:label,id:'route-mode-toggle'},'icon-button route-mode-toggle'),legend));
}
function routeJourney(route){
  if(!route.stages.length)return null;
  const selected=browseStage(route),sequential=S.routeDomain==='listening',all=!!readingFolds.get(routeExpansionKey());
  return h('nav',{class:'route-journey'+(sequential?' sequential':''),style:{'--route':route.color},'aria-label':sequential?'路线阶段选择':'能力分支资料'},
    h('ol',{},h('li',{class:'journey-all'},h('button',{id:'stage-step-all',type:'button',class:all?'active':'','aria-label':'查看全部阶段','aria-pressed':String(all),onclick:()=>setRouteStagesOpen(true)},'全部')),route.stages.map(st=>{const target=st.raw.listeningTargetWords,label=target?(route.stages[0].id===st.id?'0–':'')+target+'词':st.title.replace(/^常规\s*(\d+)\s*·\s*积累/,'常规$1 · ').replace(/^听力节点\s*·\s*/,'');return h('li',{},btn(label,'select-compare-stage',{id:'stage-step-'+st.id,'data-id':st.id,'data-journey':true,'aria-current':!all&&st.id===selected.id?'step':null,'aria-label':st.title},!all&&st.id===selected.id?'active':''));})));
}
function routeSourcesPanel(){
  return h('details',{class:'route-sources-panel'},h('summary',{},'资料来源与整理依据'),h('p',{},'每位作者一条路线。许密杉以全景图组织听、说、读、写，听力采用闪卡与绘本并行起步；执行表补充做法。各份原表的编号、词数和用量分别保留。'),
    h('div',{class:'links-inline'},sourceBtn('xu-panorama',1,'许密杉 · 听说读写全景图'),sourceBtn('xu-thousand',1,'许密杉 · 四阶段执行表'),sourceBtn('xu',1,'许密杉 · 六阶段组合表'),sourceBtn('banana',routeAgeCase('banana').ageCase?.sourcePage||1,'香蕉妈妈 · 当前年龄参考'),sourceBtn('qing',1,'庆爸 · 听力专项表')),xuVerification(),crossScaleResearch());
}
function crossScaleResearch(){
  const research=window.ROADMAP_RAW.editorial?.stageComparisonResearch;if(!research)return null;
  return h('details',{class:'version-differences'},h('summary',{},'跨尺度对照依据 · '+research.checkedAt),h('p',{},research.conclusion),
    h('ul',{},research.findings.map(item=>h('li',{},h('strong',{},item.status+' · '+item.title),h('p',{},item.result),h('a',{href:item.url,target:'_blank',rel:'noopener'},item.sourceTitle)))),h('p',{class:'small-note'},research.nextStep));
}
function routeAgeCase(routeId){return EnglishModel.getRouteAgeCase(C,routeId,S.profile);}
function currentSchedules(st){return EnglishModel.getStageSchedules(C,st,S.profile).schedules;}
function ageCaseLabel(routeId){
  const context=routeAgeCase(routeId),label=context.ageCase?.label;
  return context.status==='matched'?'当前年龄方案 · '+label:context.status==='below'?'低龄参考 · '+label:context.status==='outside'?'原表年龄范围外 · 仅作资料参考':context.status==='unknown'?'完善宝宝生日后匹配年龄方案':'';
}
function ageCaseNotice(routeId){
  const context=routeAgeCase(routeId);
  return context.status==='below'?'当前尚未到原表最小年龄；以下仅作低龄参考，用量、输出与自拼不直接作为当前任务。':context.status==='outside'?'现有资料没有覆盖当前年龄的方案，保留原文参考，不套用其他年龄的任务。':context.status==='unknown'?'请先完善宝宝生日，再查看对应年龄的执行安排。':'';
}
function stageAgeLabel(st){if(st.routeId==='low-age')return st.ageLabel;return routeAgeCase(st.routeId).status==='general'?st.ageLabel:ageCaseLabel(st.routeId);}
function scheduleSummary(st){
  const sc=currentSchedules(st)[0];if(!sc)return null;
  return h('p',{class:'small-note stage-age-plan'},[sc.daily&&'每日 '+sc.daily,sc.gradedCount!=null&&'分级 '+sc.gradedCount+(sc.gradedCountQualifier||'册'),sc.storyCount!=null&&'故事 '+sc.storyCount+(sc.storyCountQualifier||'本')].filter(Boolean).join(' · '));
}
function domainMethod(route){return h('div',{class:'domain-method'},ageCaseLabel(route.id)?h('p',{class:'small-note'},ageCaseLabel(route.id)):null,ageCaseNotice(route.id)?h('p',{class:'small-note'},ageCaseNotice(route.id)):null,h('p',{},route.summary),sourceBtn(route.plan.sourceId,route.plan.page,'查看领域原文'));}
function domainMethodsPanel(){
  const plans=['xu','qing','low-age','banana'].map(id=>viewedRoute(routes.get(id))).filter(r=>r.plan.supportingStages.length);
  if(!plans.length)return null;
  return h('details',{class:'domain-methods-panel'},h('summary',{},'配套执行安排 · 当前年龄方案与方法'),plans.map(route=>h('section',{},h('h3',{},routeChip(route.id)),ageCaseLabel(route.id)?h('p',{class:'small-note'},ageCaseLabel(route.id)):null,ageCaseNotice(route.id)?h('p',{class:'small-note'},ageCaseNotice(route.id)):null,route.plan.supportingStages.map(st=>h('div',{class:'domain-method-item'},btn([st.variantId==='xu-thousand'?'执行表 · ':null,st.title,icon('chevron')],'stage',{'data-id':st.id},'text-link'),st.schedules.length?currentSchedules(st).filter(sc=>S.routeDomain==='speaking'?/跟读/.test(sc.output||''):/自拼|自主阅读/.test(sc.output||'')).map(sc=>h('p',{},sc.output)):h('p',{},st.goal),sourceBtn(st.sourceId,currentSchedules(st)[0]?.sourcePage||st.pages[0]||1,'对应原页'))))));
}
function lowAgeGuide(st){
  const choiceGroups=st.materials.reduce((groups,item)=>{for(const group of item.selection?.groupPath||[])if(!groups.has(group.id))groups.set(group.id,group);return groups;},new Map());
  return h('section',{class:'low-age-guide panel'},h('h3',{},st.title+' · 陪玩建议'),
    h('p',{},h('strong',{},'适合：'),st.entry),h('p',{},h('strong',{},'目标：'),st.goal.replace(/^目标：/,'')),h('p',{},st.ageLabel+' · '+st.raw.method),
    h('p',{class:'small-note'},'观察：'+st.raw.signals.join('；')+'。'),
    h('details',{class:'low-age-stage-rules'},h('summary',{role:'button'},'本阶段选材与用量'),h('div',{},h('p',{},'同类先按选择组选一份；若孩子喜欢且能理解，再叠加。'),h('ul',{class:'low-age-choice-summary'},[...choiceGroups.values()].sort((a,b)=>a.order-b.order).map(group=>h('li',{},h('strong',{},group.title),group.rule?h('span',{},'：'+group.rule):null))),h('p',{class:'small-note'},'用量：每次1–3分钟起，愿意继续再延长；素材未列总量时记录状态，不套用整套分母。'))),
    h('details',{},h('summary',{role:'button'},'素材与匹配依据'),h('p',{class:'small-note'},'同类先选一份，素材完成与阶段确认分别记录。'),st.raw.sourceGroups.map(group=>h('section',{class:'low-age-source-group'},h('h4',{},group.label),h('small',{},'活动复盘表!'+group.range),h('p',{class:'stage-detail-text'},group.text==='/'?'未安排':group.text))),h('h4',{},'素材对应'),st.materials.map(m=>h('p',{class:'small-note'},h('strong',{},(m.displayTitle||byId.get(m.resourceId).title)+(m.level?' · '+m.level:'')), '：'+(m.roleEvidence.kind==='main'?'主线':m.selection.label)+'；'+m.matchBasis+' 来源：'+m.sourceCell))),sourceBtn('low-age',1));
}
function babySupplement(){
  if(age()?.totalMonths<36){const low=lowAgeRecommendation(),current=stages.get(low.currentStageId),trial=stages.get(low.trialStageId);return h('section',{class:'baby-supplement'},h('div',{},h('h3',{},'低幼路线，今天怎么用'),h('p',{},low.reason),h('p',{},'记录位置：'+current.title+(trial.id!==current.id?'；可试内容：'+trial.title+'（浏览候选，未标记完成）':'')),h('p',{class:'small-note'},'先选家里已有、宝宝喜欢的一份素材。若能理解但不喜欢，换同级主题；若难以跟随，减少句长、回到实物动作。')),h('div',{class:'links-inline'},btn('打开低幼进度','view',{'data-view':'low-age-progress'},'button'),btn('本次活动与选材依据','stage',{'data-id':trial.id},'text-link')));}
  return h('section',{class:'baby-supplement'},h('div',{},h('h3',{},'按理解选择当前内容'),h('p',{},rec().reason)),btn('查看各路线准入与进阶','view',{'data-view':'routes'},'text-link'));
}
function levelText(value,resource){return EnglishModel.formatLevel(value,resource);}
function materialTitle(resource,level){return EnglishModel.materialTitle(resource,level);}
function materialLegend(){return materialUI.legend();}
function materialEvidence(role){return materialUI.evidence(role,{sourceLink:ref=>{
  const source=src(ref.sourceId);if(!source)return h('span',{class:'small-note'},ref.sourceId);
  if(source.previews.length)return sourceBtn(ref.sourceId,ref.page||1,source.title+' · 第 '+(ref.page||1)+' 页');
  return source.file?sourceBtn(ref.sourceId,ref.page||1,source.title):h('span',{class:'small-note'},source.title);
}});}
function materialEvidenceFold(id,role,label){
  const content=materialEvidence(role);if(!content)return null;
  const fold=readingFold(id,icon('info'),content,false,'series-evidence');
  fold.querySelector('summary').setAttribute('aria-label',label+'的用途依据');fold.querySelector('summary').title=label+'的用途依据';return fold;
}
const stageMaterialCache=new Map();
function stageMaterials(st,comparisonStages){const contextual=items=>items.map(item=>({...item,stageId:st.id}));if(comparisonStages)return contextual(EnglishModel.getStageMaterials(C,st,comparisonStages));if(!stageMaterialCache.has(st.id))stageMaterialCache.set(st.id,contextual(EnglishModel.getStageMaterials(C,st)));return stageMaterialCache.get(st.id);}
function materialUse(resource,appearance){const st=stages.get(appearance.stageId);const item=st?stageMaterials(st).find(item=>item.resource.id===resource.id&&item.materials.some(material=>material.level===appearance.level&&(appearance.roles||[appearance.role]).includes(material.role))):null;return item?{...item,levelSegments:EnglishModel.levelSegments(appearance.level,resource.appearances.filter(peer=>peer.routeId!==st.routeId),resource,{expandRanges:true})}:null;}
function materialLevelQuantity(r,a){
  if(!a.level)return null;
  const scopes=EnglishModel.publicationLevelScopes(window.ROADMAP_RAW.resourceVolumes,r.id,[a.level],a.stageId);
  if(!scopes.length)return null;
  const selected=scopes.filter(s=>s.default),display=selected.length?selected:scopes;
  const quantities=[...new Set(display.map(s=>s.total+s.unit))];
  return h('small',{class:'publication-level-count',title:display.map(s=>s.edition+'：'+s.total+s.unit).join('；')},(selected.length?'':'可选版 ')+quantities.join('／'));
}
function materialStageLink(r,a){const use=materialUse(r,a),role=use?.role;return btn([h('span',{},h('strong',{},stageLocation(stages.get(a.stageId))||a.stageId),h('small',{},[...new Set([levelText(a.level,r),role?.label,roleLabel(a.role,role)].filter(Boolean))].join(' · ')),materialLevelQuantity(r,a)),icon('chevron')],'stage',{'data-id':a.stageId,'data-material-role':role?.kind||'reference',title:role?.basis||''},'detail-resource-row material-role-'+(role?.kind||'reference'));}
function levelNodes(parts){return parts.map(part=>h(part.shared?'b':'span',{class:'material-level-part'+(part.shared?' level-overlap':'')},part.text));}
function materialLevelParts(item){const parts=item.levelSegments.map(part=>({...part})),scale=item.resource.title.match(/\b(GK70|GK|G\d)\s*$/i);if(scale&&parts.length)parts[0].text=parts[0].text.replace(new RegExp('^'+scale[1]+'\\s+'),'');return parts;}
function materialLabel(item){return materialUI.title({name:item.resource.title,shared:item.shared,levels:materialLevelParts(item),selection:item.role.selection});}
function stageMaterialAttrs(item){return {'data-id':item.resource.id,'data-stage':item.stageId,'data-material-index':item.originalIndex};}
function materialTag(item){const {material:m,resource:r,role,shared}=item,level=materialLevelParts(item).map(part=>part.text).join('');return btn(materialLabel(item),'resource',{...stageMaterialAttrs(item),'data-material-role':role.kind,title:[...new Set([role.label,roleLabel(m.role,role)].filter(Boolean))].join(' · ')+'；'+role.basis+(shared?'；共用套系':'')+(item.overlap?'；加粗级别为重叠部分':''),'aria-label':r.title+(level?' · '+level:'')+'，'+role.label},'material-role-'+role.kind);}

function seriesGroups(r){
  return EnglishModel.getSeriesProgression(C,r.id).map(group=>{const rows=[];for(const a of group.stages){const sourceId=a.sourceId||group.routeId;let row=rows.find(b=>a.stageId===b.stageId&&a.level===b.level&&b.sourceId===sourceId);if(!row){row={...a,sourceId,roles:[],pages:[]};rows.push(row);}if(!row.roles.includes(a.role))row.roles.push(a.role);if(!row.pages.includes(a.page||1))row.pages.push(a.page||1);}return {...group,stages:rows};});
}
function variantRows(rows){const groups=[];for(const row of rows){const id=row.variantId||'base';let g=groups.find(x=>x.id===id);if(!g){g={id,label:row.variantLabel||versionLabel(stages.get(row.stageId)),rows:[]};groups.push(g);}g.rows.push(row);}return groups;}
function sharedRoutes(r){return Array.from(new Set(r.appearances.map(a=>a.routeId)));}
function compareAction(st,label='对照其他路线'){if(!window.ROADMAP_RAW.routePlan.domains.some(d=>EnglishModel.getRoutePlan(C,st.routeId,d.id)?.stageIds.includes(st.id)))label='返回所属领域的路线';return btn([icon('network'),label],'compare-stage',{'data-id':st.id},'text-link');}
function stageSongLink(st){return st.materials.some(m=>songResourceIds.has(m.resourceId))?btn([icon('music'),'SSS 分类歌单 · '+SSS.songs.length+'首 →'],'sss-songs',{'data-stage':st.id},'text-link stage-song-link'):null;}
function stageGoal(st){
  const compact=value=>String(value||'').replace(/[\s\p{P}]/gu,'');
  const goal=compact(st.goal);
  return goal&&!compact(st.title).includes(goal)?h('p',{},st.goal):null;
}
function stageFlow(st){
  if(st.routeId==='low-age')return h('p',{class:'small-note'},'生活互动、儿歌、共读可并行，每次选一两项。');
  const flow=EnglishModel.getStageFlow(C,st,S.profile);if(!flow)return null;
  const source=(item)=>sourceBtn(item.sourceId||flow.sourceId,item.page||flow.page,'原文');
  const activities=flow.parallel.filter(item=>item.resourceIds),parallel=flow.parallel.filter(item=>!item.resourceIds);
  return h('div',{class:'stage-flow'},
    flow.parallel.length?h('section',{class:'stage-flow-parallel'},h('h4',{},'同阶段安排',flow.referenceOnly?h('small',{},'原表年龄方案参考'):null),h('ul',{},activities.length?h('li',{},activities.map(item=>item.text).join(' ＋ '),source(activities[0])):null,parallel.map(item=>h('li',{},h('span',{},item.text),source(item))))):null,
    flow.later.length||flow.laterNote?h('details',{class:'stage-flow-later',open:readingFolds.get('stage-flow-later-'+st.id),ontoggle:e=>{if(e.target===e.currentTarget&&e.currentTarget.isConnected)readingFolds.set('stage-flow-later-'+st.id,e.currentTarget.open);}},h('summary',{},flow.laterLabel,flow.referenceOnly?h('small',{},'原表参考'):null),flow.later.map(item=>h('p',{},compareAction(stages.get(item.stageId),stages.get(item.stageId).title),'：',item.text,source(item))),flow.laterNote?h('p',{},flow.laterNote,source(flow)):null,
      flow.domains.length?h('div',{class:'links-inline'},flow.domains.map(id=>btn(window.ROADMAP_RAW.routePlan.domains.find(d=>d.id===id).label+'参考','route-domain',{'data-domain':id,'data-route-context':st.routeId},'text-link'))):null):null,
    st.exit&&flow.advance===st.exit?null:h('section',{class:'stage-flow-next'},h('h4',{},flow.advance?'进入下一阶段的条件':'往后怎么看'),h('p',{},flow.advance||flow.advanceNote,source(flow)),flow.nextStageId?btn(['下一阶段：',stages.get(flow.nextStageId).title,icon('chevron')],'compare-stage',{'data-id':flow.nextStageId},'text-link flow-next-link'):null));
}
function stageReference(st){return st.routeId==='xu'?({'xu-current':'并行起步整理','xu-listening':'六阶段原表','xu-thousand':'阶段执行原表','xu-panorama':'听说读写全景图'}[st.variantId||'xu-listening']):'';}
function stageCard(st,comparisonStages,embedded=false){
  const route=routes.get(st.routeId),recommendation=rec().routeStages?.[st.routeId]===st.id,materials=stageMaterials(st,comparisonStages);
  const reference=stageReference(st);
  return h('article',{class:'stage-card '+(recommendation?'recommended ':'')+(embedded?'embedded-stage':''),style:{'--route':route.color}},
    !embedded?h('div',{class:'stage-meta'},h('strong',{},[reference,stageName(st)].filter(Boolean).join(' · ')),recommendation?h('span',{class:'route-progress-tag'},'当前浏览起点'):h('span',{},materials.length+' 项资料')):null,
    !embedded?h('h3',{},st.title):null,stageAgeLabel(st)?h('div',{class:'age-band'},stageAgeLabel(st)):null,scheduleSummary(st),st.duration?h('p',{class:'stage-duration'},'原计划用时：'+st.duration):null,stageGoal(st),
    st.entry||st.hours||st.exit?h('div',{class:'stage-criteria'},st.entry?h('p',{},h('b',{},st.routeId==='low-age'?'适合：':'准入：'),st.entry):null,st.routeId==='low-age'?h('p',{},h('b',{},'玩法：'),st.raw.method):null,st.hours?h('p',{},h('b',{},'投入：'),st.hours):null,st.exit?h('p',{},h('b',{},'进阶：'),st.exit):null):null,
    materialUI.roleGroups(materials,materialTag),
    stageSongLink(st),stageFlow(st),h('div',{class:'stage-comparison-entry'},compareAction(st)),btn(['阶段详解与全部素材',icon('arrow')],'stage',{'data-id':st.id},'stage-open'));
}
function evidenceRows(focus,target,evidence){
  // 相同级别在不同年龄计划中重复引用时，原页均保留，主列表仅展示一次。
  const unique=evidence.filter((a,i,all)=>all.findIndex(b=>a.resourceId===b.resourceId&&a.focusLevel===b.focusLevel&&a.targetLevel===b.targetLevel&&a.kind===b.kind)===i);
  return unique.map(e=>{const resource=byId.get(e.resourceId),left=levelText(e.focusLevel,resource),right=levelText(e.targetLevel,resource);const levels=e.kind==='exact'?h('span',{},'共用级别：',h('b',{class:'level-overlap'},left)):h('div',{class:'evidence-levels'},left?h('div',{},routes.get(focus.routeId).name+'：',levelNodes(EnglishModel.levelSegments(e.focusLevel,[{level:e.targetLevel}],resource))):null,right?h('div',{},routes.get(target.routeId).name+'：',levelNodes(EnglishModel.levelSegments(e.targetLevel,[{level:e.focusLevel}],resource))):null);return h('div',{class:'match-evidence-detail'},
    btn([h('strong',{class:'shared-material'},e.title),levels,e.kind==='overlap'?h('small',{},e.label.replace('同套系，','')):e.kind==='different'?h('small',{},'同套系 · 级别不同'):null],'resource',stageMaterialAttrs(stageMaterials(focus).find(item=>item.resource.id===e.resourceId&&item.materials.some(material=>material.level===e.focusLevel))||{resource,stageId:focus.id}),'match-evidence'),
    h('details',{class:'match-more'},h('summary',{},'双方原页'),Array.from(new Set(evidence.filter(x=>x.resourceId===e.resourceId&&x.focusLevel===e.focusLevel&&x.targetLevel===e.targetLevel&&x.kind===e.kind).map(x=>x.focusPage||1))).map(page=>sourceBtn(e.focusSourceId||focus.sourceId||focus.routeId,page,routes.get(focus.routeId).name+' · 第 '+page+' 页')),Array.from(new Set(evidence.filter(x=>x.resourceId===e.resourceId&&x.focusLevel===e.focusLevel&&x.targetLevel===e.targetLevel&&x.kind===e.kind).map(x=>x.targetPage||1))).map(page=>sourceBtn(e.targetSourceId||target.sourceId||target.routeId,page,routes.get(target.routeId).name+' · 第 '+page+' 页'))));});
}
function vocabularyMatchEvidence(focus,target,alignment){
  return h('div',{class:'alignment-match-label'},h('p',{},'词数参考：'+alignment.focus.label+' ↔ '+alignment.target.label),
    h('details',{class:'match-more'},h('summary',{},'词数范围与依据'),h('p',{},alignment.basis),
      [[focus,alignment.focus],[target,alignment.target]].map(([stage,band])=>h('div',{},h('strong',{},routes.get(stage.routeId).name+' · '+stage.title),
        band.basis?h('p',{},band.basis):null,
        band.estimated?h('p',{class:'small-note'},'本站估计'+(band.confidence==='low'?' · 低置信度':'')+'，不是作者给出的词数。'):null,
        (band.anchors||[]).map(anchor=>h('div',{},h('p',{},'锚点：'+anchor.title+' · '+anchor.band.label),anchor.materials.length?h('p',{class:'small-note'},'共用级别：'+anchor.materials.map(material=>material.title+(material.level?' '+material.level:'')+' ↔ '+(material.targetLevel||'未标级')).join('；')):null,sourceBtn(anchor.sourceId,anchor.pages?.[0]||1))),
        (band.sources||[]).map(source=>h('p',{},source.quote,sourceBtn(source.sourceId,source.page))),
        sourceBtn(stage.sourceId,stage.pages?.[0]||1)))));
}
function stageMatch(focus,match,mode='direct',complete=false,comparisonStages){
  const target=stages.get(match.stageId),ev=match.evidence.filter(e=>mode==='vocabulary'||mode==='starting'?true:mode==='direct'?e.kind==='exact'||e.kind==='overlap':mode==='uncertain'?e.kind==='unspecified':e.kind==='different');
  const rest=match.evidence.filter(e=>!ev.includes(e));
  const overlapLabel='素材重合参考 · '+match.overlapCount+' 套有级别交集'+(match.unspecifiedCount?'，另有未标级素材':'');
  const evidence=[mode==='vocabulary'?vocabularyMatchEvidence(focus,target,match.vocabularyAlignment):null,
    mode==='vocabulary'||mode==='starting'?(ev.length?h('details',{class:'match-more'},h('summary',{},'共用素材与级别 · '+match.sharedCount+' 套'),evidenceRows(focus,target,ev)):null):ev.length?readingFold('stage-match-evidence-'+focus.id+'-'+target.id+'-'+mode,overlapLabel,evidenceRows(focus,target,ev),false,'match-more stage-match-evidence'):null,
    rest.length?h('details',{class:'match-more'},h('summary',{},'另有 '+new Set(rest.map(e=>e.resourceId)).size+' 套共用材料 · 查看级别差异'),evidenceRows(focus,target,rest)):null];
  if(complete){
    const card=stageCard(target,comparisonStages||[focus]);
    card.classList.add('match-card','complete-stage-match');if(mode!=='direct')card.classList.add(mode);card.dataset.targetStage=target.id;
    if(mode!=='direct'&&mode!=='vocabulary')card.append(h('p',{class:'alignment-match-label match-basis-label',title:mode==='starting'?match.startingAlignment.focus+'；'+match.startingAlignment.target:match.basis},mode==='starting'?'起步方式参考 · 各自路线起点，任务与难度不等同':'共用套系关联 · 不代表阶段等同'));
    evidence.flat().filter(Boolean).forEach(node=>card.append(node));return card;
  }
  return h('div',{class:'match-card '+(mode==='direct'?'':mode),'data-target-stage':target.id},
    h('div',{class:'match-head'},btn([stageName(target),icon('chevron')],'stage',{'data-id':target.id},'text-link'),h('span',{class:'match-count'},mode==='starting'?'起步方式参考':mode==='vocabulary'?'词汇目标参考':mode==='direct'?match.overlapCount+' 套级别有交集':mode==='uncertain'?'共用素材':'同套系 · 不同级别')),
    evidence);
}
function primaryStageMatches(group){return group.stageReferences.slice().sort((a,b)=>stages.get(a.stageId).order-stages.get(b.stageId).order);}
function comparisonTarget(focus,group,complete=false,comparisonStages){
  const primary=primaryStageMatches(group),others=group.matches.filter(m=>!primary.includes(m)).sort((a,b)=>stages.get(a.stageId).order-stages.get(b.stageId).order);
  return h('div',{class:'comparison-target','data-target-route':group.routeId},h('div',{class:'comparison-route'},routeChip(group.routeId)),
    group.referenceNote?h('p',{class:'small-note'},group.referenceNote):null,
    primary.length?primary.map(m=>stageMatch(focus,m,m.materialAlignment?'direct':m.startingAlignment?'starting':'vocabulary',complete,comparisonStages)):h('p',{class:'comparison-empty'},group.referenceNote?'阶段对应待核验':group.materialComparable?'暂无重合的素材级别':group.vocabularyComparable?'暂无相近词汇目标阶段':'尚缺可核验的阶段换算依据'),
    others.length?h('details',{class:'comparison-secondary other-material-matches'},h('summary',{},'其他素材关联 · '+others.length+' 个阶段'),h('p',{class:'small-note'},'以下仅列素材交集，书目重叠不代表阶段对应。'),others.map(m=>stageMatch(focus,m,m.overlapCount?'direct':m.unspecifiedCount?'uncertain':'different'))):null);
}
function comparisonDomain(st,index,list){return st.group&&list.some(item=>item.group!==st.group)&&(index===0||list[index-1].group!==st.group)?h('div',{class:'comparison-domain'},h('strong',{},st.group),h('small',{},'独立领域；不与其他领域按阶段序号衔接')):null;}
function phaseOverview(route,targets){
  return h('section',{class:'phase-overview','aria-label':'跨路线阶段关联速览'},h('h2',{},'阶段关联速览'),h('p',{},'四条路线按词数积累区间对照；香蕉妈妈的词数按共用级别或初章目标估计。原目标和进阶条件各自保留。'),
    h('div',{class:'phase-overview-row phase-overview-head'},h('strong',{},route.name),targets.map(r=>h('strong',{},r.name))),
    route.stages.map((st,index)=>{const groups=compareStage(st.id);return [comparisonDomain(st,index,route.stages),h('div',{class:'phase-overview-row','data-overview-stage':st.id},compareAction(st,stageName(st)),targets.map(r=>{
      const group=groups.find(g=>g.routeId===r.id),confirmed=primaryStageMatches(group);
      return h('div',{class:'phase-overview-links'},h('small',{class:'overview-route'},r.name),group.materialComparable?h('small',{class:'alignment-basis'},'素材重合参考'):group.startingComparable?h('small',{class:'alignment-basis'},'起步方式参考'):group.vocabularyComparable?h('small',{class:'alignment-basis'},'词汇目标参考'):null,
        group.referenceNote?h('small',{class:'small-note'},group.referenceNote):null,
        confirmed.map(m=>btn(stageName(stages.get(m.stageId)),'stage',{'data-id':m.stageId},'overview-stage'+(group.vocabularyComparable?' vocabulary':''))),
        !confirmed.length?h('span',{class:'overview-none'},group.materialComparable?'暂无素材级别交集':group.vocabularyComparable?'暂无相近词汇目标':'阶段对应待核验'):null);
    }))];}));
}
// 小屏先呈现对应阶段，展开后保留完整卡片和关联证据。
let mobileRouteTab=null;
let observedComparison=null;
const routeComparisonObserver=new ResizeObserver(()=>syncRouteTabs());
function syncRouteTabs(){
  const comparison=document.querySelector('.comparison-panel'),narrow=!comparison||comparison.clientWidth<960;
  if(comparison!==observedComparison){routeComparisonObserver.disconnect();observedComparison=comparison;if(comparison)routeComparisonObserver.observe(comparison);}
  document.querySelectorAll('.complete-comparison>.stage-comparison-row>[data-aligned-route]').forEach(panel=>{
    const active=!narrow||panel.dataset.alignedRoute===S.compareRoute;
    panel.classList.toggle('route-tab-inactive',!active);
    if(active&&!readingFolds.has(panel.dataset.foldKey))panel.open=true;
    if(narrow){panel.setAttribute('role','region');panel.setAttribute('aria-labelledby','browse-author-'+panel.dataset.alignedRoute);}else{panel.removeAttribute('role');panel.removeAttribute('aria-labelledby');}
  });
}
window.matchMedia('(max-width:900px)').addEventListener('change',()=>{if(S.view==='routes'&&S.roadmapMode==='complete')render();else syncRouteTabs();});
function alignedRouteCell(route,focus,group,peers){
  if(!route.stages.length){const cell=readingFold('method-'+route.id+'-'+S.routeDomain,h('span',{class:'origin-stage-title'},routeChip(route.id),h('strong',{},route.plan.domain.label+'安排')),domainMethod(route),false,'aligned-route-cell domain-method-cell route-stage-fold');cell.style.setProperty('--route',route.color);cell.dataset.alignedRoute=route.id;cell.id='route-panel-'+focus.id+'-'+route.id;return cell;}
  const origin=route.id===focus.routeId,linked=origin?[]:primaryStageMatches(group);
  const title=origin?focus.title:linked.length?linked.map(m=>stages.get(m.stageId).title).join('、'):'阶段对应待核验';
  const cell=readingFold((origin?'origin-':'target-')+focus.id+(origin?'':'-'+route.id),h('span',{class:'origin-stage-title'},routeChip(route.id),h('strong',{},title)),
    origin?stageCard(focus,peers):comparisonTarget(focus,group,true,[focus,...peers]),origin,
    'aligned-route-cell route-stage-fold '+(origin?'alignment-origin-cell origin-stage':'alignment-target-details'+(linked.length===1?' alignment-single-stage':'')));
  if(!origin)cell.querySelector(':scope > .reading-fold-body').classList.add('alignment-target-body');
  cell.style.setProperty('--route',route.color);cell.dataset.alignedRoute=route.id;cell.id='route-panel-'+focus.id+'-'+route.id;return cell;
}
function stageComparison(){
  const columns=['xu','qing','low-age','banana'].map(id=>viewedRoute(routes.get(id))),route=columns.find(r=>r.id===S.compareRoute&&r.stages.length)||columns.find(r=>r.stages.length),targets=columns.filter(r=>r.id!==route.id);
  const selected=route.stages.find(st=>st.id===S.compareStage)||route.stages[0];
  const rows=route.stages.map(st=>({stage:st,groups:compareStage(st.id)}));
  const remaining=columns.map(r=>({route:r,stages:r.id===route.id?[]:r.stages.filter(st=>!rows.some(row=>primaryStageMatches(row.groups.find(g=>g.routeId===r.id)).some(m=>m.stageId===st.id)))}));
  return h('div',{class:'comparison-panel'},h('details',{class:'alignment-overview'},h('summary',{},'阶段关联速览 · 查看全部阶段对应'),phaseOverview(route,targets)),h('div',{class:'stage-comparison complete-comparison','aria-label':'四条完整路线的阶段对照'},h('div',{class:'comparison-head'},columns.map(r=>h('div',{style:{'--route':r.color}},routeChip(r.id),h('small',{},r.stages.length?r.stages.length+' 个'+(r.stages.some(st=>st.group)?'节点':'阶段')+(r.id===route.id?' · 按此顺序浏览':' · 显示关联内容'):'本领域原文方法')))),rows.filter(row=>readingFolds.get(routeExpansionKey())||row.stage.id===selected.id).map((row,index)=>{const st=row.stage;return [comparisonDomain(st,index,route.stages),h('article',{class:'stage-comparison-row '+(selected.id===st.id?'mobile-current ':'')+(S.compareStage===st.id?'comparison-focused':''),id:'compare-'+st.id,'data-stage-id':st.id,style:{'--route':route.color}},columns.map(r=>alignedRouteCell(r,st,row.groups.find(g=>g.routeId===r.id),row.groups.flatMap(g=>primaryStageMatches(g).map(m=>stages.get(m.stageId))))))];}),remaining.some(r=>r.stages.length)?h('details',{class:'alignment-remaining'},h('summary',{},'其他未关联阶段 · 展开查看'),h('p',{class:'small-note'},'以下阶段尚未建立有依据的阶段对应或起步参考，仍可按各自路线完整浏览；素材关联另行保留。'),h('div',{class:'alignment-remaining-grid'},remaining.map(({route:r,stages:list})=>h('div',{class:'aligned-route-cell','data-remaining-route':r.id},h('h3',{},routeChip(r.id)),list.length?list.map(st=>compactStage(st)):h('p',{class:'comparison-empty'},'这条路线的全部阶段已在上方展示'))))):null));
}
function routeExpansionKey(){return 'route-expand-all-'+S.roadmapMode+'-'+S.routeDomain+'-'+(S.roadmapMode==='compare'?S.compareRoute:S.route);}
function setRouteStagesOpen(open){
  const view=document.querySelector('.routes-view');if(!view)return;
  readingFolds.set(routeExpansionKey(),open);view.classList.toggle('routes-expanded',open);
  view.querySelectorAll('.route-stage-fold').forEach(fold=>{readingFolds.set(fold.dataset.foldKey,open);fold.open=open;});
  const all=view.querySelector('#stage-step-all');if(all){all.classList.toggle('active',open);all.setAttribute('aria-pressed',String(open));}
  const selected=browseStage(browseRoute());
  for(const stage of browseRoute().stages){readingFolds.set('origin-'+stage.id,open);readingFolds.set('stage-card-'+stage.id,open);for(const route of C.routes)readingFolds.set('target-'+stage.id+'-'+route.id,open);}
  view.querySelectorAll('[data-journey]').forEach(step=>{const active=!open&&step.dataset.id===selected?.id;step.classList.toggle('active',active);if(active)step.setAttribute('aria-current','step');else step.removeAttribute('aria-current');});
  if(open)render();
}
function independentRouteView(route){
  return h('div',{class:'independent-routes'},h('div',{class:'lanes single'},h('section',{class:'route-lane',id:'route-panel-complete-'+route.id,style:{'--route':route.color}},
    route.stages.length?routeStageList(route):domainMethod(route))));
}
function routesView(){
  ensureRouteDomain(browseRoute().id);
  const comparison=S.roadmapMode==='compare',route=browseRoute();
  const legend=libraryPopover('routes-legend','路线素材图例',icon('info'),materialLegend());
  legend.querySelector('button').classList.add('button','icon-button');
  return h('div',{class:'routes-view'+(readingFolds.get(routeExpansionKey())?' routes-expanded':'')},
    heading('THE COMPLETE ROADMAP','四条完整路线',null,btn([icon('book'),'多路线共用书单'],'shared-library')),
    authorPicker(legend),routeJourney(route),
    routeDomainPanel(),comparison&&route.stages.length?stageComparison():independentRouteView(route),
    h('details',{class:'route-reference-panel'},h('summary',{},'执行方法、来源与对照说明'),domainMethodsPanel(),routeSourcesPanel(),
      h('details',{class:'route-help'},h('summary',{},'对照规则与共用素材图例'),h('div',{},h('p',{},'各路线统一按词数积累区间对照，相邻阶段只在端点相接时不算重叠。香蕉妈妈的词数按共用级别估计，听力入章按初章目标估计，依据可展开查看。对照不改原目标、测试、投入时数或个人阶段；听说读写可交叉发展。'),materialLegend()))));
}

// 旋转设备或调整窗口时同步辅助内容折叠；阶段展开选择由 readingFolds 保留。
for(const [query,selector] of [['(min-width:901px)','.version-context']]){
  window.matchMedia(query).addEventListener('change',e=>{document.querySelectorAll(selector).forEach(detail=>{detail.open=e.matches;});syncRouteTabs();});
}

function compactStage(st){
  const selected=browseStage(browseRoute())?.id===st.id,fold=readingFold('stage-card-'+st.id,h('span',{class:'compact-stage-title'},h('strong',{},st.title),h('small',{},[stageMaterials(st).length+' 项素材',stageReference(st)].filter(Boolean).join(' · '))),stageCard(st,undefined,true),selected,'route-stage-fold compact-stage'+(selected?' selected-stage':''));
  fold.dataset.stageId=st.id;fold.style.setProperty('--route',routes.get(st.routeId).color);return fold;
}
function routeStageList(route){
  const visible=route.stages.filter(st=>readingFolds.get(routeExpansionKey())||st.id===browseStage(route)?.id),grouped=route.stages.some(st=>st.group);if(!grouped)return h('div',{class:'stage-list'},visible.map(compactStage));
  const groups=Array.from(new Set(visible.map(st=>st.group||'其他')));
  return h('div',{class:'domain-groups'},groups.map(group=>h('section',{class:'domain-group'+(group==='阅读阶段'?' independent':'')},h('h3',{},group),h('p',{},group==='听力阶段'?'300 → 500 → 800 → 1000 → 2000词：原图听力分支':group==='阅读阶段'?'识字、泛读、精读分别查看；不换算成听力词数':'原图独立领域，未给与其他领域的固定启动年龄'),h('div',{class:'stage-list'},visible.filter(st=>(st.group||'其他')===group).map(compactStage)))));
}


const libraryUsageFolds=new Map();
function seriesProgression(r){
  const groups=seriesGroups(r).sort((a,b)=>['xu','qing','low-age','banana'].indexOf(a.routeId)-['xu','qing','low-age','banana'].indexOf(b.routeId));
  return h('section',{class:'detail-section series-progression'},h('h3',{},'路线使用阶段'),
    groups.length?groups.map(group=>readingFold('series-'+r.id+'-'+group.routeId,routeChip(group.routeId),
      h('div',{class:'series-usage-list'},group.stages.map(a=>{
        const st=stages.get(a.stageId),use=materialUse(r,a),level=levelText(a.level,r);
        const methods=Array.from(new Set((st?.activities||[]).filter(activity=>activity.resourceIds.includes(r.id)&&a.roles.includes(activity.title)).map(activity=>activity.method).filter(Boolean)));
        const refs=r.appearances.filter(ref=>ref.routeId===group.routeId&&ref.stageId===a.stageId&&ref.level===a.level&&(ref.sourceId||st?.sourceId||ref.routeId)===a.sourceId);
        const evidence=refs.length?refs:[a];
        const detail=readingFold('series-evidence-'+r.id+'-'+a.stageId+'-'+group.stages.indexOf(a),icon('info'),
          h('div',{},materialEvidence(use?.role),methods.map(method=>h('p',{class:'series-usage-method'},method)),
            h('ul',{class:'series-evidence-list'},evidence.map(ref=>h('li',{'data-original-role':ref.role},
              h('span',{class:'small-note'},[ref.variantLabel||a.variantLabel,roleLabel(ref.role,use?.role)].filter(Boolean).join(' · ')),
              ref.original?h('p',{},ref.original):null,
              sourceBtn(ref.sourceId||st?.sourceId||group.routeId,ref.page||1,(src(ref.sourceId||st?.sourceId||group.routeId)?.title||'原文')+' · 第 '+(ref.page||1)+' 页'))))),false,'series-evidence');
        const detailLabel=(st?.title||a.stageTitle||a.stageId)+'的用法与出处 · '+evidence.length+'处';
        detail.querySelector('summary').setAttribute('aria-label',detailLabel);detail.querySelector('summary').title=detailLabel;
        return h('article',{class:'series-usage-row'},
          h('div',{class:'series-usage-heading material-role-'+(use?.role.kind||'reference'),'data-material-role':use?.role.kind||'reference',title:[use?.role.label,use?.role.basis].filter(Boolean).join('；')},btn(st?.title||a.stageTitle||a.stageId,'stage',{'data-id':a.stageId,'aria-label':(st?.title||a.stageTitle||a.stageId)+'，'+(use?.role.label||EnglishModel.materialRoles.reference)+(level?'，'+level:'')},'text-link'),
            level&&level!==r.title?h('span',{class:'series-levels'},levelNodes(use?.levelSegments||EnglishModel.levelSegments(a.level,[],r,{expandRanges:true}))):null,
            materialLevelQuantity(r,a),
            a.variantLabel&&a.variantLabel!==routes.get(group.routeId).name+'路线'?h('small',{class:'version-tag'},a.variantLabel):null),detail);
      })),false,'series-route-use')):h('p',{class:'small-note'},'此素材仅见于补充图，已收录路线中未见明确阶段引用。'));
}

function familyCover(r){const div=h('div',{class:'resource-cover cover-type-'+r.type});if(r.cover){div.append(h('img',{src:asset(r.cover),alt:r.title+'，'+coverLabel(r),loading:'lazy'}),h('span',{class:'cover-caption'},coverLabel(r)));}else{div.append(h('span',{class:'generated-cover','aria-hidden':'true'},icon(r.type==='animation'?'play':r.type==='song'?'music':'book'),h('b',{},r.title),h('small',{},'LITTLE LEAF LIBRARY')),h('span',{class:'cover-caption'},'图示 · 点开可看原页'));}if(r.liaoBookId){const badge=bookReadCountBadge(r.liaoBookId);if(badge)div.append(badge);}return div;}
window.matchMedia('(min-width:901px)').addEventListener('change',()=>{if(S.view==='library')render();});
function savePracticeRecords(changes){
  const previous=S.records;S.records={...previous,...changes};
  if(!persist()){S.records=previous;return false;}return true;
}
function liaoBookDone(id){return BP.bookState(S.records,id,BOOKS,window.ROADMAP_RAW.resourceVolumes).done;}
function liaoCompletionLabel(id){return (liaoBookDone(id)?'已阅读，点击取消已阅读：':'标记已阅读：')+window.EnglishLiao.findBook(LIAO,id).title;}
function liaoCompletionControl(id){
  return btn(h('span',{class:'liao-completion-circle','aria-hidden':'true'},icon('check')),'liao-toggle',{'data-id':id,'aria-pressed':String(liaoBookDone(id)),'aria-label':liaoCompletionLabel(id),title:liaoCompletionLabel(id)},'liao-complete');
}
function liaoInternalizationLabel(id){return (BP.internalized(S.records,id)?'已完整内化，点击取消内化：':'标记完整内化：')+window.EnglishLiao.findBook(LIAO,id).title;}
function liaoBookStatusControls(id){
  return h('div',{class:'liao-book-status'},liaoCompletionControl(id),btn(icon('star'),'liao-internalize',{'data-id':id,'aria-pressed':String(BP.internalized(S.records,id)),'aria-label':liaoInternalizationLabel(id),title:liaoInternalizationLabel(id)},'liao-internalize'));
}
function refreshLiaoCompletion(){
  for(const button of document.querySelectorAll('[data-action="liao-toggle"]')){
    const id=button.dataset.id;button.setAttribute('aria-pressed',String(liaoBookDone(id)));button.setAttribute('aria-label',liaoCompletionLabel(id));button.title=liaoCompletionLabel(id);
  }
  for(const button of document.querySelectorAll('[data-action="liao-internalize"]')){
    const id=button.dataset.id;button.setAttribute('aria-pressed',String(BP.internalized(S.records,id)));button.setAttribute('aria-label',liaoInternalizationLabel(id));button.title=liaoInternalizationLabel(id);
  }
  for(const count of document.querySelectorAll('[data-liao-stage]')){
    const stage=LIAO.stages.find(stage=>stage.id===count.dataset.liaoStage),progress=window.EnglishLiao.stageProgress(stage,liaoBookDone);
    count.textContent=progress.completed+'/'+progress.total+'本';count.setAttribute('aria-label',stage.title+'已完成'+progress.completed+'本，共'+progress.total+'本');
  }
}
let resourceProgressCache=null,practiceSessionCache=null;
function practiceSessions(){if(practiceSessionCache?.records!==S.records)practiceSessionCache={records:S.records,entries:P.sessions(S.records)};return practiceSessionCache.entries;}
function resourceRouteEntries(id){
  const profileKey=JSON.stringify(S.profile);
  if(!resourceProgressCache||resourceProgressCache.records!==S.records||resourceProgressCache.profileKey!==profileKey){
    const index=new Map(),seen=new Set(),sessions=practiceSessions();
    for(const routeId of ['xu','qing','low-age'])for(const domain of routeId==='xu'?window.ROADMAP_RAW.routePlan.domains.map(d=>d.id):['listening']){
      const plan=EnglishModel.getRoutePlan(C,routeId,domain,S.profile);
      for(const stage of [...(plan?.stages||[]),...practiceLegacyStages(plan)])for(const unit of practiceGroups(stage)){
        if(plan.legacyStageIds?.includes(stage.id)&&!practiceRawRecord(unit)&&!unit.children?.some(child=>practiceRawRecord(child)))continue;
        if(seen.has(unit.key))continue;seen.add(unit.key);
        const progress=practiceUnitRecord(unit),time=routeId==='qing'?P.materialTime(S.records,unit.key,unit.children?.map(child=>child.key),sessions):null;
        const entry={key:unit.key,materialUnit:unit,stage,routeId,domain,...progress,...time};
        const resourceId=byId.get(unit.resourceId)?.id||unit.resourceId;
        if(!index.has(resourceId))index.set(resourceId,[]);
        index.get(resourceId).push(entry);
      }
    }
    resourceProgressCache={records:S.records,profileKey,index};
  }
  return resourceProgressCache.index.get(id)||[];
}
function readingPlanForResource(id,scope){
  const catalog=window.ROADMAP_RAW.resourceVolumes;
  if(scope===undefined){
    scope=libraryReadingScope(id);
    if(scope===undefined&&!READING.plans.some(plan=>plan.resourceId===id||plan.resourceIds?.includes(id))){
      const entry=EnglishModel.publicationEntry(catalog,id),canonical=entry?.catalogResourceId||id;
      const resourceIds=new Set([canonical,...catalog.series.filter(item=>item.catalogResourceId===canonical).map(item=>item.resourceId)]);
      const plans=BP.catalogPlans(BOOKS,catalog,id),covered=new Set(plans[0]?.books.map(book=>book.id));
      // 套系未选范围时总览全部公共目录，不以第一份级别／选本冒充整套。
      if(plans.length!==1||BOOKS.books.some(book=>resourceIds.has(book.resourceId)&&!covered.has(book.id)))return null;
    }
  }
  return BP.planForResource(READING,id,BOOKS,catalog,scope);
}
function libraryReadingScope(id){
  const catalog=window.ROADMAP_RAW.resourceVolumes;
  const entry=EnglishModel.publicationEntry(catalog,id),options=entry?.recordingEditions;
  if(options?.length){
    const record=P.sharedEditionRecord(S.records,{resourceId:id,key:P.LIBRARY+id},catalog);
    let selected;try{selected=JSON.parse(record?.note)?.recordingEdition;}catch{}
    const old=P.unitBooks(record);
    const edition=options.find(item=>item.id===selected)||(old?.edition&&options.find(item=>(entry.scopes.find(scope=>scope.id===item.scopeId)?.edition||entry.edition)===old.edition))||options.find(item=>item.default)||options[0];
    return P.bookScopes(id,[],catalog).find(item=>item.id===edition.scopeId);
  }
  const resource=byId.get(id),record=S.records[P.LIBRARY+id]||(resource?.mergedResourceIds||[]).map(old=>S.records[P.LIBRARY+old]).find(Boolean);
  let selected;try{selected=JSON.parse(record?.note);}catch{}
  return selected?.version===1&&Object.hasOwn(selected,'scope')?selected.scope:undefined;
}
function readingScopeGroup(plan,scope){return BP.scopeGroup(plan,scope);}
let readingLegacyCache=null;
function sharedReadingLegacy(plan,group='all',baseline={completed:0}){
  // 旧数量仅作下界，不摊派到单册；同版同范围跨路线取较大值。
  if(readingLegacyCache?.records!==S.records)readingLegacyCache={records:S.records,plans:new Map()};
  let totals=readingLegacyCache.plans.get(plan.id);
  if(!totals){
    totals=new Map([['all',0],...plan.groups.map(g=>[g.id,0])]);
    const collect=(scope,quantity)=>{const g=readingScopeGroup(plan,scope);if(g)totals.set(g,Math.max(totals.get(g)||0,quantity.completed||0));};
    for(const id of plan.resourceIds){
      const r=byId.get(id);if(!r)continue;
      const library=libraryQuantityContext(r);collect(library.scope,library);
    }
    for(const stage of C.stages)for(const u of practiceUnits(stage)){
      if(!plan.resourceIds.includes(u.resourceId))continue;
      const scope=practiceBookScope(u);collect(scope,P.sharedQuantity(S.records,u.resourceId,scope,'本',practiceRawRecord(u),byId.get(u.resourceId)?.mergedResourceIds));
    }
    readingLegacyCache.plans.set(plan.id,totals);
  }
  const total=group==='all'?Math.max(totals.get('all'),plan.groups.reduce((n,g)=>n+BP.progress(S.records,plan,g.id,{completed:totals.get(g.id)}).completed,0)):totals.get(group)||0;
  return {...baseline,completed:Math.max(baseline.completed||0,total)};
}
function sharedReadingProgress(plan,group='all'){
  if(Array.isArray(group))return BP.progress(S.records,plan,group,{completed:group.reduce((sum,id)=>sum+sharedReadingProgress(plan,id).completed,0)});
  if(group!=='all')return BP.progress(S.records,plan,group,sharedReadingLegacy(plan,group));
  const split=plan.groups.reduce((n,g)=>n+sharedReadingProgress(plan,g.id).completed,0);
  return BP.progress(S.records,plan,'all',{completed:Math.max(sharedReadingLegacy(plan).completed,split)});
}
function refreshReadingPlan(focusId){
  const scroll=overlay.querySelector('.detail')?.scrollTop||0;
  render();renderModal();overlay.querySelector('.detail')?.scrollTo(0,scroll);
  document.getElementById(focusId)?.focus({preventScroll:true});
}
function bookReadCountBadge(bookId,inline=false){
  // 套系封面不代表某一本，不查询或下传成员册的阅读次数。
  if(!bookId)return null;
  const count=BP.bookState(S.records,bookId,BOOKS,window.ROADMAP_RAW.resourceVolumes).readCount;
  return materialLibrary.readCountBadge(count,inline);
}
function bookCompletionControl(book,id){
  const state=BP.bookState(S.records,book,BOOKS,window.ROADMAP_RAW.resourceVolumes);
  return materialLibrary.completionControl({id,title:book.title,done:state.done,external:state.external.length>0,disabled:state.external.length>0&&!state.manual,onChange:e=>{
      if(!savePracticeRecords(BP.manualUpdate(S.records,book.id,e.target.checked,BOOKS))){e.target.checked=state.done;return;}
      refreshReadingPlan(id);
    }});
}
function readingPlanDetail(resourceId){
  const m=S.modal,scope=m.readingScope??libraryReadingScope(resourceId),plan=readingPlanForResource(resourceId,scope);
  if(!plan)return h('p',{},'这份素材尚未配置逐本书单。');
  const current=BP.scopeGroup(plan,scope)??BP.groupForStage(plan,m.stageId);
  m.readingGroup??=current;
  const editions=plan.catalog?BP.catalogPlans(BOOKS,window.ROADMAP_RAW.resourceVolumes,resourceId):[];
  const orders=plan.readingOrders||[],order=orders.find(item=>item.id===m.readingOrder)||orders[0];
  const sectionFor=book=>plan.catalog?groupLabel(book.group):order?.id==='book'?'':book.patternGroup;
  const group=m.readingGroup,progress=sharedReadingProgress(plan,group),all=sharedReadingProgress(plan);
  const visible=BP.books(plan,group,order?.id);
  const hasPatterns=visible.some(book=>TOPICS.patterns('book',book).length||(!plan.catalog&&book.patterns.length));
  const filters=[{id:'all',label:'全部 '+plan.books.length+'本'},...plan.groups.map(g=>({id:g.id,label:g.label+' '+BP.books(plan,g.id).length+'本'}))];
  const hasGroupChoices=plan.groups.length>1;
  const groupLabel=id=>Array.isArray(id)?id.map(groupLabel).join(' + '):plan.groups.find(group=>group.id===id)?.label||id;
  const groupSelected=id=>group==='all'?id==='all':Array.isArray(group)?group.includes(id):group===id;
  const selectGroup=id=>{
    if(id==='all')m.readingGroup='all';
    else{
      const selected=new Set(group==='all'?[]:Array.isArray(group)?group:[group]);
      if(selected.has(id))selected.delete(id);else selected.add(id);
      const ids=plan.groups.filter(item=>selected.has(item.id)).map(item=>item.id);
      m.readingGroup=!ids.length||ids.length===plan.groups.length?'all':ids.length===1?ids[0]:ids;
    }
    if(m.readingBrowser)m.readingBrowser.limit=24;
    refreshReadingPlan('reading-group-'+id);
  };
  const quantity={total:progress.total,unit:'本',narrowed:true,unknown:[],contextLabel:plan.edition||plan.title,parts:plan.groups.filter(item=>group==='all'||groupSelected(item.id)).map(item=>({edition:plan.edition||plan.title,label:item.label,count:BP.books(plan,item.id).length,unit:'本'}))};
  const orderControl=orders.length>1?h('div',{class:'reading-plan-filters reading-plan-orders',role:'group','aria-label':'书单展示顺序'},orders.map(item=>h('button',{type:'button',id:'reading-order-'+item.id,'aria-label':item.label,title:item.label,'aria-pressed':String(order.id===item.id),onclick:()=>{m.readingOrder=item.id;if(m.readingBrowser)m.readingBrowser.limit=24;refreshReadingPlan('reading-order-'+item.id);}},item.label.replace(/顺序$/,'')))):null;
  return h('div',{class:'reading-plan'},h('h2',{},byId.get(resourceId)?.title||plan.title),resourceBookCatalog(byId.get(resourceId),false,quantity),plan.catalog&&plan.edition&&editions.length<=1?h('p',{class:'small-note reading-edition-note'},plan.edition):null,
    editions.length>1?h('label',{class:'form-row reading-edition-row'},'版本',h('select',{id:'reading-edition','aria-label':'逐本书单版本',title:plan.edition,onchange:e=>{const selected=editions.find(item=>item.id===e.currentTarget.value);m.readingScope={edition:selected.edition,parts:selected.groups.flatMap(group=>group.parts),total:selected.books.length};m.readingGroup='all';refreshReadingPlan('reading-edition');}},editions.map(item=>h('option',{value:item.id,selected:item.id===plan.id},item.edition)))):null,
    hasGroupChoices?h('div',{class:'reading-plan-toolbar'},h('div',{class:'reading-plan-filters',role:'group','aria-label':'阅读范围（可多选）'},filters.map(g=>h('button',{type:'button',id:'reading-group-'+g.id,'aria-pressed':String(groupSelected(g.id)),onclick:()=>selectGroup(g.id)},g.label))),
      current!=='all'?h('button',{type:'button',class:'text-link',onclick:()=>{m.readingGroup=current;refreshReadingPlan('reading-group-'+current);}},(plan.catalog?'当前级别 · ':'当前阶段 · ')+groupLabel(current)):null):null,
    h('p',{class:'reading-plan-summary','aria-live':'polite'},(group==='all'?'全部':groupLabel(group))+' · '+progress.completed+'/'+progress.total+'本 · '+progress.percent+'%',group!=='all'?'　全部 '+all.completed+'/'+all.total+'本':'',h('small',{},'逐本已勾 '+progress.identifiedCompleted+' 本'+(BP.sourcePriority(S.records,plan,group)?'；以小花生逐本记录为准':progress.completed>progress.identifiedCompleted?'；含旧合计记录，未反推单册':''))),
    seriesTopicBrowser(resourceId,visible,(selected,start=0)=>{let lastPattern=start?sectionFor(selected[start-1]):undefined;return h('ol',{class:'reading-book-list'},selected.slice(start).map(book=>{
      const state=BP.bookState(S.records,book,BOOKS,window.ROADMAP_RAW.resourceVolumes),section=sectionFor(book),heading=section&&lastPattern!==section;lastPattern=section;
      const labelId='reading-book-'+book.id;
      const coverBook=book.cover?book:BOOKS.books.find(item=>item.id===book.id);
      const patterns=[...new Set([...TOPICS.patterns('book',book).map(item=>item.text),...(!plan.catalog?book.patterns:[])])];
      return h('li',{class:'reading-book-item'+(state.done?' done':'')},heading?h('h3',{class:'reading-pattern-heading'},section):null,
        h('div',{class:'reading-book-row'},bookCompletionControl(book,labelId),coverBook?.cover?libraryBookCover(coverBook):bookReadCountBadge(book.id,true),h('div',{class:'reading-book-info'},h('label',{for:labelId},h('span',{class:'reading-book-name'},h('small',{},'#'+String(book.number).padStart(2,'0')+' · '+groupLabel(book.group)),book.title)),bookVideoButton(book),
          plan.catalog?h('span',{class:'reading-book-topics'},topicUI.tags(TOPICS.entryTopics('book',book)),studyGuideInfo(book,{showPatterns:false})):null),
          hasPatterns?h('div',{class:'reading-book-pattern-column'},h('small',{},'句型'),h('span',{class:'reading-book-patterns'},patterns.length?patterns.map(pattern=>h('span',{},pattern)):h('span',{class:'small-note'},'原表未列'))):null));
    }));},{toolbarStart:orderControl}),
    h('div',{class:'reading-sync-toolbar'},h('button',{id:'reading-plan-sync',type:'button',class:'button soft',disabled:!profileReady||readingSync.busy,'aria-busy':String(readingSync.busy),onclick:syncXiaohuashengRead},readingSync.busy?'同步中…':'同步小花生进度')),
    readingFold('reading-material-'+plan.id,'素材资料与路线',resourceDetail(byId.get(resourceId),true,{bookCatalog:false}),false,'series-evidence'));
}

function libraryQuantityContext(resource){
  const unit=EnglishModel.publicationEntry(window.ROADMAP_RAW.resourceVolumes,resource.id)?.unit||P.quantityUnit(resource.type),key=P.LIBRARY+resource.id;
  const record=S.records[key]||(resource.mergedResourceIds||[]).map(id=>S.records[P.LIBRARY+id]).find(Boolean);
  const scopes=P.libraryScopes(record,P.bookScopes(resource.id,[],window.ROADMAP_RAW.resourceVolumes),unit);
  const quantity=P.libraryQuantity(record,scopes,unit);
  const shared=P.sharedQuantityKey(resource.id,quantity.scope,unit)?P.sharedQuantity(S.records,resource.id,quantity.scope,unit,record,resource.mergedResourceIds):quantity;
  return {key,record,scopes,unit,...quantity,...BP.projectScopeQuantity(S.records,resource.id,quantity.scope,shared,window.ROADMAP_RAW.resourceVolumes,BOOKS)};
}
function resourceProgress(resource){return renderValue('resource-progress:'+resource.id,()=>computeResourceProgress(resource));}
function computeResourceProgress(resource){
  if(resource.liaoBookId){const completed=liaoBookDone(resource.liaoBookId)?1:0;return {completed,total:1,percent:completed*100,status:completed?'done':'not-started',unit:'本'};}
  const plan=readingPlanForResource(resource.id);
  if(plan){
    const selected=libraryReadingScope(resource.id),group=BP.scopeGroup(plan,selected)||'all';
    const progress={...sharedReadingProgress(plan,group),unit:'本'};
    const publication=EnglishModel.publicationEntry(window.ROADMAP_RAW.resourceVolumes,resource.id);
    // 没有选版时，首份完整目录不能遮住同套系其余部分目录的已读事实。
    if(plan.catalog&&selected===undefined&&!publication?.recordingEditions?.length){
      const directory=BP.directoryProgress(S.records,BOOKS,window.ROADMAP_RAW.resourceVolumes,resource.id);
      const covered=new Set(plan.books.map(book=>book.id));
      if(BOOKS.books.some(book=>book.resourceId===plan.resourceId&&!covered.has(book.id))){
        const completed=Math.max(progress.completed,directory.completed);
        return {...progress,completed,identifiedCompleted:directory.completed,total:null,percent:null,status:completed?'using':'not-started'};
      }
    }
    return progress;
  }
  const entries=resourceRouteEntries(resource.id);
  const quantity=entries.length?{...P.resourceProgress(entries),automatic:true}:libraryQuantityContext(resource);
  const directory=BP.directoryProgress(S.records,BOOKS,window.ROADMAP_RAW.resourceVolumes,resource.id);
  const catalog=window.ROADMAP_RAW.resourceVolumes,canonical=EnglishModel.publicationEntry(catalog,resource.id)?.catalogResourceId||resource.id;
  const resourceIds=new Set([canonical,...catalog.series.filter(item=>item.catalogResourceId===canonical).map(item=>item.resourceId)]);
  if(libraryReadingScope(resource.id)===undefined&&['book','reader'].includes(resource.type)&&BOOKS.books.some(book=>resourceIds.has(book.resourceId)))return {...directory,status:directory.completed||quantity.status!=='not-started'?'using':'not-started'};
  return quantity.status==='not-started'&&directory.completed?{...quantity,status:'using',identifiedCompleted:directory.completed}:quantity;
}
function resourceStatusControl(r,detail=false,compact=false){
  if(r.liaoBookId)return liaoBookStatusControls(r.liaoBookId);
  const progress=resourceProgress(r),label=P.STATUS[progress.status];
  const quantity=progress.automatic?null:progress.completed+(progress.total===null?'':'/'+progress.total)+progress.unit+(progress.percent===null?'':' · '+progress.percent+'%');
  return h('div',{class:'material-status-control'},h('span',{},progress.automatic?'路线汇总':'完成进度'),
    btn(compact?[h('span',{class:'library-status-label'},label),icon('chevron')]:quantity?[h('span',{},label),h('small',{},quantity)]:label,'resource-progress',{'data-id':r.id,id:'status-'+(detail?'detail-':'')+r.id,'aria-label':r.title+'的真实进度：'+label+(quantity?'，'+quantity:'')+'；'+(progress.automatic?'查看各路线阶段进展':'记录完成数量'),'aria-haspopup':'dialog',title:progress.automatic?'由许密杉、庆爸的路线记录自动汇总；点击查看各阶段':quantity+'；点击记录数量'},'material-status '+progress.status+(quantity?' material-quantity-status':'')+(compact?' library-status-action':'')));
}
function practiceScopeReference(unit,compact=false){
  if(unit?.children?.length)return compact?'各级册数':'各级册数见下方';
  const scopes=unit?.bookScopes||[],totals=[...new Set(scopes.map(s=>s.total))];
  return totals.length?(compact?'':'可选版 ')+totals.join('／')+practiceQuantityUnit(unit):'';
}
function resourceProgressText(progress,unit){
  const completed=progress.done??progress.completed;
  const reference=progress.total===null?practiceScopeReference(unit):'';
  return completed+(progress.total===null?'':'/'+progress.total)+(progress.unit||(progress.done!==undefined?'首':'个'))+(progress.percent===null?'':' · '+progress.percent+'%')+(reference?' · '+reference:'');
}
function resourceProgressRows(resource){
  return resourceRouteEntries(resource.id).map(entry=>h('section',{class:'resource-progress-stage'},
    h('div',{class:'resource-progress-heading'},btn(routes.get(entry.routeId).name+' · '+entry.stage.title,'practice-jump',{'data-route':entry.routeId,'data-domain':entry.domain,'data-stage':entry.stage.id},'text-link'),h('span',{class:'progress-state '+(entry.status==='done'?'done':entry.status==='using'||entry.minutes>0||entry.effectiveMinutes>0?'using':'not-started')},P.STATUS[entry.status==='done'?'done':entry.status==='using'||entry.minutes>0||entry.effectiveMinutes>0?'using':'not-started'])),
    h('p',{},practiceBookLabel(entry.materialUnit)+' · '+resourceProgressText(entry,entry.materialUnit)),
    entry.routeId==='qing'?h('p',{class:'small-note'},'实际 '+Number(entry.minutes.toFixed(1))+' 分钟 · 有效 '+Number(entry.effectiveMinutes.toFixed(1))+' 分钟'):null,
    entry.materialUnit.children?.map(child=>{const progress=practiceUnitRecord(child),time=entry.routeId==='qing'?P.materialTime(S.records,child.key):null;return h('div',{class:'resource-progress-child'},h('span',{},practiceBookLabel(child)),h('span',{},resourceProgressText(progress,child)),time?h('small',{},'实际 '+Number(time.minutes.toFixed(1))+' / 有效 '+Number(time.effectiveMinutes.toFixed(1))+' 分钟'):null);})));
}
function libraryQuantityForm(resource){
  const context=libraryQuantityContext(resource),m=S.modal;
  const base=JSON.stringify(S.records[context.key]||null);
  const current=context.scope,match=current&&context.scopes.findIndex(scope=>scope.id===current.id&&scope.edition===current.edition&&scope.total===current.total);
  const initial=current?(match>=0?String(match):'custom'):'count';
  let form;
  const chosenScope=()=>{
    const value=form.elements.scope.value;
    if(value==='count')return null;
    if(value!=='custom')return context.scopes[Number(value)];
    return {id:'personal',label:'本人版本',edition:'本人填写',origin:'personal',unit:context.unit,total:Number(form.elements.total.value)};
  };
  const preview=()=>{
    const scope=chosenScope(),total=scope?.total||null;
    const projected=BP.projectScopeQuantity(S.records,resource.id,scope,{completed:Number(form.elements.completed.value),unit:context.unit},window.ROADMAP_RAW.resourceVolumes,BOOKS);
    form.elements.completed.readOnly=!!projected.sourcePriority;form.elements.completed.title=projected.sourcePriority?'由小花生已读书目自动汇总':'';
    if(projected.sourcePriority)form.elements.completed.value=projected.completed;
    const completed=Number(form.elements.completed.value);
    form.elements.completed.max=total||1000000;
    form.querySelector('.library-scope-caption').textContent=form.elements.scope.selectedOptions[0].textContent;
    form.querySelector('output').textContent=Number.isSafeInteger(completed)&&completed>=0?completed+(total===null?'':'/'+total)+context.unit+(total&&completed<=total?' · '+(completed===total?100:Math.min(99,Math.round(completed/total*100)))+'%':''):'';
  };
  form=h('form',{class:'practice-form library-quantity-form',oninput:()=>{form.dataset.dirty='true';preview();},onsubmit:e=>{
    e.preventDefault();const error=form.querySelector('.form-error');
    try{
      if(base!==JSON.stringify(S.records[context.key]||null))throw new Error('此进度已在其他页面更新，输入已保留，请重新打开核对。');
      const updated=P.libraryQuantityUpdate(S.records[context.key]||context.record,chosenScope(),Number(form.elements.completed.value),context.unit);
      if(!savePracticeRecords({[context.key]:updated,...P.sharedQuantityUpdate(S.records,resource.id,chosenScope(),Number(form.elements.completed.value),context.unit)}))return;
      form.dataset.dirty='false';render();renderModal();toast('完成数量已保存');
    }catch(reason){error.textContent=reason.message;}
  }},h('h2',{},resource.title),h('label',{class:'form-row'},'记录版本与范围',h('select',{name:'scope','aria-label':'记录版本与范围',onchange:()=>{
    const custom=form.elements.scope.value==='custom';form.querySelector('.library-total-row').hidden=!custom;form.elements.total.required=custom;
    const scope=chosenScope();form.elements.completed.value=scope?P.sharedQuantity(S.records,resource.id,scope,context.unit,undefined,resource.mergedResourceIds).completed:P.libraryQuantity(S.records[context.key],[],context.unit,scope).completed;preview();form.dataset.dirty='true';
  }},h('option',{value:'count',selected:initial==='count'},'仅记数量（总数未核实）'),context.scopes.map((scope,index)=>h('option',{value:String(index),selected:initial===String(index)},[scope.edition,scope.label,scope.total+context.unit].filter(Boolean).join(' · '))),h('option',{value:'custom',selected:initial==='custom'},'本人版本 · 填写总数'))),
    h('label',{class:'form-row library-total-row',hidden:initial!=='custom'},'本人版本总数量',h('input',{name:'total',type:'number',min:1,max:10000,step:1,inputmode:'numeric',value:initial==='custom'?current.total:'',required:initial==='custom','aria-label':'本人版本总数量'})),
    h('label',{class:'form-row'},'已完成数量（'+context.unit+'）',h('input',{name:'completed',type:'number',min:0,max:context.total??1000000,step:1,inputmode:'numeric',value:context.completed,required:true,'aria-label':resource.title+'的已完成数量'})),
    h('p',{class:'small-note library-scope-caption'}),h('output',{class:'library-quantity-preview','aria-live':'polite'}),h('p',{class:'small-note'},'有总数时自动计算百分比；未知总数只记录数量。各版本分别保存，切换后回填。本人填写的总数只用于自己的记录。'),
    h('p',{class:'form-error',role:'alert'}),h('div',{class:'form-actions'},h('button',{type:'submit',class:'button primary'},'保存进度')));
  preview();return form;
}
function resourceProgressDetail(id){
  const resource=byId.get(id)||LC.resources(S.records).find(resource=>resource.id===id);
  if(!resource)return h('p',{},'未找到这份素材。');
  const plan=readingPlanForResource(id);if(plan)return readingPlanDetail(id);
  const books=libraryReadingScope(id)===undefined?resourceSeriesBooks(id):null;
  if(books){const progress=BP.directoryProgress(S.records,BOOKS,window.ROADMAP_RAW.resourceVolumes,id);return h('div',{class:'resource-progress-detail'},h('h2',{},resource.title),h('p',{class:'reading-plan-summary'},'已读 '+progress.completed+' 本 · 公共书目总览'),books);}
  const progress=resourceProgress(resource);
  if(!progress.automatic)return libraryQuantityForm(resource);
  return h('div',{class:'resource-progress-detail'},h('h2',{},resource.title),
    h('div',{class:'resource-progress-heading'},h('p',{},h('strong',{},P.STATUS[progress.status]),' · 已完成 '+progress.done+'/'+progress.total+' 项路线范围'),
      libraryPopover('resource-progress-rules','进度汇总规则',icon('info'),h('div',{},h('p',{},'由当前年龄方案下许密杉、庆爸各阶段的真实记录自动汇总，不在图鉴手动修改。'),h('p',{},'任一范围有数量或计时即为进行中；全部列出范围完成才显示已完成，不表示必须读完整套，也不作为晋级条件。'),h('p',{},'各路线分别记录，同一本不跨路线累加；父项与子项取较大值。版本选择和备注不表示开始。')))),
    h('p',{class:'small-note'},'点击阶段名称前往记录，各阶段进展自动同步至此。'),resourceProgressRows(resource));
}
function refreshResourceProgressModal(){
  if(!['resource-progress','reading-plan','library-book'].includes(S.modal?.kind)&&!(S.modal?.kind==='resource'&&(readingPlanForResource(S.modal.id,S.modal.readingScope)||BOOKS.books.some(book=>book.resourceId===S.modal.id)))||overlay.querySelector('.practice-form[data-dirty="true"]')||document.activeElement?.id==='resource-note')return;
  const active=overlay.contains(document.activeElement)?document.activeElement:null;
  const scroll=overlay.querySelector('.detail')?.scrollTop||0;
  const focus=active?{id:active.id,name:active.getAttribute('name'),action:active.dataset.action,stage:active.dataset.stage}:null;
  renderModal();overlay.querySelector('.detail')?.scrollTo(0,scroll);
  if(focus){const target=[...overlay.querySelectorAll('button,input,select')].find(node=>focus.id?node.id===focus.id:focus.name?node.getAttribute('name')===focus.name:focus.action&&node.dataset.action===focus.action&&node.dataset.stage===focus.stage);target?.focus({preventScroll:true});}
}
function practicePlan(routeId){return EnglishModel.getRoutePlan(C,routeId,routeId==='xu'?S.practiceDomain:'listening',S.profile);}
function practiceBaseUnits(st){return stageMaterials(st).map(item=>{
  const unit={item,key:P.unitKey(st,item),label:item.resource.title+(item.levelSegments.map(x=>x.text).join('')?' · '+item.levelSegments.map(x=>x.text).join(''):''),resourceId:item.resource.id,stageId:st.id,recordStageId:item.material.recordStageId||st.id};
  unit.bookScopes=P.bookScopes(unit.resourceId,item.materials.map(m=>st.routeId==='low-age'?m.level:EnglishModel.formatLevel(m.level,item.resource)),window.ROADMAP_RAW.resourceVolumes,unit.recordStageId);
  unit.bookEligible=['book','reader'].includes(item.resource.type);
  return unit;
});}
function practiceUnits(st){return renderValue('practice-units:'+st.id,()=>computePracticeUnits(st));}
function computePracticeUnits(st,deduplicate=true){const units=practiceBaseUnits(st).flatMap(unit=>{
  if(!unit.bookScopes.length&&!(st.routeId==='low-age'&&unit.item.materials.some(m=>m.level)))unit.bookScopes=P.bookScopes(unit.resourceId,[unit.item.levelSegments.map(x=>x.text).join('')],window.ROADMAP_RAW.resourceVolumes,unit.recordStageId);
  return P.expandBookUnits(unit,EnglishModel.getMaterialLevels(unit.item),window.ROADMAP_RAW.resourceVolumes,practiceRawRecord(unit)).map(u=>u.partScope?{...u,label:u.partTitle+' · '+EnglishModel.formatLevel(u.partScope.label,u.item.resource)}:u);
});
  if(!st.sourceStageIds||!deduplicate)return units;
  const seen=new Set();return units.filter(unit=>{
    const scope=practiceBookScope(unit),identity=P.sharedQuantityKey(unit.resourceId,scope,practiceQuantityUnit(unit))||unit.key;
    if(seen.has(identity))return false;seen.add(identity);return true;
  });
}
function practiceGroups(st,units=practiceUnits(st)){return practiceBaseUnits(st).map(parent=>{
  const children=units.filter(u=>u.parentKey===parent.key);
  return children.length?{...parent,children}:units.find(u=>u.key===parent.key);
}).filter(Boolean);}
function practiceFindUnit(st,key){return practiceUnits(st).find(u=>u.key===key)||practiceGroups(st).find(u=>u.key===key);}
function practiceChildQuantities(unit){return unit.children.map(child=>{const scope=practiceBookScope(child);return {key:child.key,scopeIdentity:scope?JSON.stringify([scope.id,scope.label,scope.edition]):'',countOnlyCompatible:!!(scope?.countOnlyCompatible||scope?.automaticDefault),...practiceQuantity(child)};});}
function practiceQuantity(unit){return renderValue('practice-quantity:'+unit.key+':'+(unit.children?.map(child=>child.key).join(',')||''),()=>computePracticeQuantity(unit));}
function computePracticeQuantity(unit){
  const legacy=unit.children?P.groupQuantity(practiceRawRecord(unit),practiceChildQuantities(unit)):P.sharedQuantity(S.records,unit.resourceId,practiceBookScope(unit),practiceQuantityUnit(unit),practiceRawRecord(unit),unit.item.resource.mergedResourceIds);
  const scope=practiceBookScope(unit),plan=readingPlanForResource(unit.resourceId,scope);
  if(!plan)return BP.projectScopeQuantity(S.records,unit.resourceId,scope,legacy,window.ROADMAP_RAW.resourceVolumes,BOOKS);
  return BP.projectQuantity(S.records,plan,scope,sharedReadingLegacy(plan,readingScopeGroup(plan,scope),legacy));
}
function practiceQuantityUnit(unit){return EnglishModel.publicationEntry(window.ROADMAP_RAW.resourceVolumes,unit.resourceId)?.unit||P.quantityUnit(unit.item.resource.type);}
function practiceRawRecord(unit){return P.sharedEditionRecord(S.records,unit,window.ROADMAP_RAW.resourceVolumes);}
function isXuSongUnit(unit){return stages.get(unit.stageId)?.routeId==='xu'&&songResourceIds.has(unit.resourceId);}
function isLowAgeStatusUnit(unit){
  const stage=stages.get(unit.stageId);
  return !unit.children&&stage?.routeId==='low-age'&&!practiceBookScope(unit);
}
function practiceUnitRecord(unit){return renderValue('practice-record:'+unit.key+':'+(unit.children?.map(child=>child.key).join(',')||''),()=>computePracticeUnitRecord(unit));}
function computePracticeUnitRecord(unit){
  const record=P.unitRecord({[unit.key]:practiceRawRecord(unit)},unit.key);
  if(isLowAgeStatusUnit(unit))return record;
  const progress=isXuSongUnit(unit)?{...record,...P.songPlaylistProgress(S.records,SSS)}:{...record,...practiceQuantity(unit)};
  if(stages.get(unit.stageId)?.routeId==='qing'&&progress.status==='not-started'){
    const time=P.materialTime(S.records,unit.key,unit.children?.map(child=>child.key),practiceSessions());
    if(time.minutes>0||time.effectiveMinutes>0)return {...progress,status:'using'};
  }
  return progress;
}
function lowAgeStatusControl(unit,record){
  return h('div',{class:'practice-unit-progress low-age-status-control','aria-label':unit.label+'的进度状态'},Object.entries(P.STATUS).map(([id,label])=>h('button',{
    type:'button',id:'low-age-status-'+unit.key+'-'+id,class:'low-age-status-option '+id,
    'aria-pressed':String(record.status===id),'aria-label':unit.label+'设为'+label,title:'把'+unit.label+'记录为'+label,
    onclick:()=>{if(savePracticeRecords({[unit.key]:P.unitUpdate(id,record.text,record.date||P.today())})){render();document.getElementById('low-age-status-'+unit.key+'-'+id)?.focus({preventScroll:true});}}
  },label)));
}
function practiceBookScope(unit){
  if(unit.partScope)return unit.partScope;
  const scope=P.bookScope(practiceRawRecord(unit),unit.bookScopes,practiceQuantityUnit(unit));
  if(!scope||scope.parts||scope.origin==='personal')return scope;
  const selected=practiceSelectableScopes(unit).find(item=>item.id===scope.id&&item.edition===scope.edition&&item.total===scope.total);
  return selected?{...selected,...scope,parts:selected.parts}:scope;
}
function practiceBookLabel(unit){
  if(unit.children)return unit.label;
  if(unit.parentKey)return unit.label;
  const scope=practiceBookScope(unit),hasLevel=unit.item.levelSegments.some(x=>x.text);
  const chosen=scope&&unit.bookScopes.find(s=>s.id===scope.id&&s.total===scope.total&&s.edition===scope.edition);
  return scope&&!hasLevel&&!chosen?.default&&!chosen?.automaticDefault&&!scope?.automaticDefault?(chosen?.title||unit.label)+' · '+scope.label+'（自选）':unit.label;
}
function practiceMaterialLabel(unit){
  const item=unit.item,label=practiceBookLabel(unit),scope=practiceBookScope(unit),title=unit.partTitle||scope?.title||item.resource.title;
  const peers=item.resource.appearances.filter(peer=>peer.routeId!==stages.get(unit.stageId)?.routeId);
  let parts=materialLevelParts(item);
  if(scope?.title)parts=(scope.displayLevel??scope.label)?[{text:scope.displayLevel??scope.label,shared:false}]:[];
  else if(unit.partLevel)parts=EnglishModel.levelSegments(unit.partLevel.label,peers,item.resource);
  else if(unit.partScope){
    // 出版分装与替代版不构成路线级别交集；仅原文已给级别时核对同标尺。
    parts=item.materials.some(material=>material.level)&&title===item.resource.title?EnglishModel.levelSegments(unit.partScope.label,peers,item.resource):[{text:levelText(unit.partScope.label,item.resource),shared:false}];
  }else if(label!==unit.label)parts=[{text:label.slice(title.length).replace(/^ · /,''),shared:false}];
  return materialUI.title({name:title,shared:item.shared,levels:parts,selection:item.role.selection});
}
function practiceBookButton(unit,caption=''){
  if(isXuSongUnit(unit))return null;
  return btn([icon('info'),caption], 'practice-book-scope',{id:'book-scope-'+unit.key,'data-unit':unit.key,'data-stage':unit.stageId,'aria-label':unit.label+'的数量、计时规则与核对来源',title:[practiceScopeReference(unit),unit.children?'查看汇总规则与原记录':unit.parentKey?'核对分项依据与版本':'核对数量或修改选用范围'].filter(Boolean).join('；')},'practice-book-scope');
}
function practiceLegacyStages(plan){
  const currentKeys=new Set((plan?.stages||[]).flatMap(stage=>[...practiceBaseUnits(stage),...practiceUnits(stage)].map(unit=>unit.key)));
  return (plan?.legacyStages||[]).filter(stage=>P.stageDone(S.records,stage.routeId+':'+(plan?.domain?.id||'listening'),stage.id)||[...practiceBaseUnits(stage),...practiceUnits(stage)].some(unit=>!currentKeys.has(unit.key)&&(S.records[unit.key]||P.materialRecord(S.records,unit))));
}
function practiceStage(routeId,plan){
  const nodes=[...(plan?.stages||[]),...practiceLegacyStages(plan)],key=routeId+':'+(routeId==='xu'?S.practiceDomain:'listening');
  if(!nodes.some(s=>s.id===S.practiceStages[key])){
    if(routeId==='low-age'){S.practiceStages[key]=lowAgeRecommendation().currentStageId;return nodes.find(s=>s.id===S.practiceStages[key]);}
    const recent=routeId==='qing'?P.sessions(S.records)[0]?.stageId:null;
    S.practiceStages[key]=P.defaultStage(plan?.stages||[],S.records,key,stage=>practiceUnits(stage).some(unit=>practiceUnitRecord(unit).status!=='not-started')||routeId==='qing'&&P.summarize(S.records,stage.id).effectiveMinutes>0,recent)?.id;
  }
  return nodes.find(s=>s.id===S.practiceStages[key]);
}
function practiceMeter(value,max,label,visibleLabel=label){return h('div',{class:'practice-meter',title:label},h('progress',{max:max||1,value:Math.min(value,max||1),'aria-label':label}),h('span',{},visibleLabel));}
function practiceQuantityReference(unit){
  const scopes=unit.bookScopes||[],totals=[...new Set(scopes.map(scope=>scope.total))];
  if(totals.length)return {label:'可选'+totals.join('／')+practiceQuantityUnit(unit),note:'已核实的可选版本总量；点击标题旁ⓘ选择目录后，再按该版核算进度。'};
  if(!unit.bookEligible)return {label:'总'+practiceQuantityUnit(unit)+'数待补',note:'当前引用尚未取得可核实的总量，不把季数或级别当作集数。'};
  return LB.quantityReference(BOOKS,unit.item.resource,EnglishModel,window.ROADMAP_RAW.resourceVolumes,unit.partLevel?[{level:unit.partLevel.label}]:unit.item.materials);
}
// 两路线、逐本／歌曲与数量汇总共用同一进度控件；仅数字编辑或打开清单的动作不同。
function practiceProgressControl(quantity,{editor,action,attrs={},reference}={}){
  const {completed,total,unit,percent}=quantity,hasTotal=total!==null;
  const counter=editor?h('label',{class:'practice-percent-editor'},editor,h('span',{},hasTotal?'/ '+total+' '+unit:unit)):
    h('span',{class:'practice-reading-quantity'},h('span',{class:'practice-reading-completed'},completed),h('small',{},'/ '+total+' '+unit));
  const meter=hasTotal?h('span',{class:'practice-count-meter'},h('progress',{max:100,value:percent,'aria-hidden':'true'}),h('span',{},percent+'%')):
    h('span',{class:'practice-count-reference',title:[reference?.label,reference?.note].filter(Boolean).join('；')},reference?.gap?'范围待核':reference?.label);
  const className='practice-unit-progress practice-count-progress'+(hasTotal?' practice-count-known':'')+(action?' practice-book-progress':'');
  const children=[counter,meter,action?icon('chevron'):null];
  return action?btn(children,action,attrs,className):h('div',{...attrs,class:className},children);
}
function practiceUnitPercent(unit){
  const readingScope=practiceBookScope(unit),plan=readingPlanForResource(unit.resourceId,readingScope);
  if(isLowAgeStatusUnit(unit))return lowAgeStatusControl(unit,practiceUnitRecord(unit));
  if(plan&&BP.scopeGroup(plan,readingScope)!==null){const q=practiceQuantity(unit);return practiceProgressControl(q,{action:'reading-plan',attrs:{'data-id':unit.resourceId,'data-stage':unit.recordStageId||unit.stageId,'data-reading-scope':JSON.stringify(readingScope),id:'reading-progress-'+unit.key,'aria-label':unit.label+'已完成'+q.completed+'/'+q.total+'本，点击逐本勾选'}});}
  const record=practiceUnitRecord(unit);
  if(isXuSongUnit(unit))return practiceProgressControl({completed:record.done,total:record.total,percent:record.percent,unit:'首'},{action:'sss-songs',attrs:{'data-id':unit.resourceId,'data-stage':unit.stageId,'data-category':'essential',id:'song-progress-'+unit.key,'aria-label':'必备歌单已完成'+record.done+'/'+record.total+'首，'+record.percent+'%，点击勾选歌曲',title:'按必备歌单完成首数自动计算'}});
  const quantity=practiceQuantity(unit),hasTotal=quantity.total!==null,scope=unit.children?null:practiceBookScope(unit);
  const maximum=quantity.total??1000000;
  const reference=hasTotal?null:practiceQuantityReference(unit);
  const editor=h('input',{id:'count-'+unit.key,type:'number',inputmode:'numeric',min:0,max:maximum,step:1,value:quantity.completed,readonly:quantity.sourcePriority,'aria-label':unit.label+'的已完成数量（'+(hasTotal?'共'+quantity.total:'单位：')+quantity.unit+'）'+(quantity.sourcePriority?'，由小花生已读书目自动汇总':''),title:quantity.sourcePriority?'由小花生已读书目自动汇总；原手填数量保留，不计入当前进度':unit.children?'汇总取父项记录与子项合计中的较大值；子项已记'+quantity.childCompleted+quantity.unit:'填写完成数量',oninput:e=>e.currentTarget.setCustomValidity(''),onkeydown:e=>{if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur();}},onchange:e=>{
    const input=e.currentTarget;
    if(!input.checkValidity()){input.setCustomValidity('请输入0–'+maximum+'之间的整数数量。');input.reportValidity();return;}
    const updated=unit.children?P.groupQuantityUpdate(Number(input.value),practiceChildQuantities(unit),practiceRawRecord(unit)):P.unitQuantityProgressUpdate(Number(input.value),scope,practiceRawRecord(unit),quantity.unit);
    if(savePracticeRecords({[unit.key]:updated,...(!unit.children?P.sharedQuantityUpdate(S.records,unit.resourceId,scope,Number(input.value),quantity.unit):{})}))render();else input.value=quantity.completed;
  }});
  return practiceProgressControl(quantity,{editor,reference});
}
function practiceUnitDate(unit,record){
  if(!record.date)return null;
  return h('input',{class:'practice-unit-date',id:'unit-date-'+unit.key,type:'date',value:record.date,min:'0001-01-01',max:'9999-12-31','aria-label':unit.label+'的记录日期',title:'修改记录日期',oninput:e=>e.currentTarget.setCustomValidity(''),onchange:e=>{
    const input=e.currentTarget;
    if(!P.validDate(input.value)){input.setCustomValidity('请选择有效的记录日期。');input.reportValidity();return;}
    if(savePracticeRecords({[unit.key]:P.unitDateUpdate(input.value,practiceRawRecord(unit))}))render();else input.value=record.date;
  }});
}
function practiceCompletion(units){const known=units.map(practiceUnitRecord).filter(r=>r.percent!==null);return known.length?Math.round(known.reduce((total,r)=>total+r.percent,0)/known.length):null;}
function practiceSelectableScopes(unit){
  if(unit.bookScopes.length||stages.get(unit.stageId)?.routeId!=='low-age')return unit.bookScopes;
  // 同素材的出版候选可供家长核对选用，不因原文描述未匹配就隐藏；不自动绑定阶段。
  return P.bookScopes(unit.resourceId,[],window.ROADMAP_RAW.resourceVolumes);
}
function practiceCatalogChoices(unit){
  const catalog=window.ROADMAP_RAW.resourceVolumes,entry=EnglishModel.publicationEntry(catalog,unit.resourceId);
  const levels=unit.item.materials.some(m=>m.sourceId==='low-age')?unit.item.materials.map(m=>m.level).filter(Boolean):EnglishModel.getMaterialLevels(unit.item).map(level=>level.label);
  const options=[{resourceId:unit.resourceId,scopes:practiceSelectableScopes(unit)},...(entry?.catalogAlternatives||[]).map(alternative=>({
    ...alternative,alternative:true,scopes:P.bookScopes(alternative.resourceId,levels,catalog)
  }))];
  return options.flatMap(option=>option.scopes.filter(scope=>BP.planForResource(READING,option.resourceId,BOOKS,catalog,scope)).map(scope=>({
    ...option,scope,title:EnglishModel.publicationEntry(catalog,option.resourceId)?.displayTitle||byId.get(option.resourceId)?.title||unit.label
  })));
}
function practiceCatalogLinks(unit){
  const choices=practiceCatalogChoices(unit);
  return choices.length?h('div',{class:'practice-catalog-choices'},h('p',{class:'small-note'},'已收录目录；查看和逐本勾选共用素材记录，未确认版次时不代填本阶段总量。'),choices.map(choice=>
    h('div',{},btn([choice.alternative?'候选：':'',choice.title+' · '+choice.scope.label+' · '+choice.scope.total+'本',icon('chevron')],'reading-plan',{
      'data-id':choice.resourceId,'data-reading-scope':JSON.stringify(choice.scope),'aria-label':'查看'+choice.title+' '+choice.scope.label+'的'+choice.scope.total+'本目录'+(choice.alternative?'（候选，未绑定路线）':'')
    },'text-link'),h('p',{class:'small-note'},choice.note||choice.scope.edition)))):null;
}
function practiceEditionControls(units){
  const groups=new Map();
  for(const unit of units){
    if(!unit.editionOptions?.length)continue;
    const key=P.sharedEditionKey(unit.resourceId,unit.editionOptions);
    if(!groups.has(key))groups.set(key,unit);
  }
  return [...groups.values()].map(unit=>{
    return h('div',{class:'practice-edition-choice'},h('div',{class:'practice-edition-switch',role:'group','aria-label':unit.item.resource.title+'的选读版本'},h('span',{},'选读版本'),unit.editionOptions.map(option=>h('button',{
      type:'button',id:'practice-edition-'+unit.parentKey+'-'+option.id,'aria-pressed':String(unit.editionId===option.id),title:option.label+'；切换后显示该版本各辑与本数',
      onclick:e=>{
        if(unit.editionId===option.id)return;
        const id=e.currentTarget.id;
        if(savePracticeRecords({[unit.parentKey]:P.unitEditionUpdate(option.id,S.records[unit.parentKey]),...P.sharedEditionUpdate(unit.resourceId,unit.editionOptions,option.id)})){
          render();
          document.getElementById(id)?.focus({preventScroll:true});
        }
      }
    },option.shortLabel||option.label))));
  });
}
function practiceMaterialSearch(st){
  const trigger=btn(icon('search'),'practice-search-toggle',{id:'practice-search-toggle',popovertarget:'practice-search-popover','aria-label':'搜索本阶段素材',title:'搜索本阶段素材','aria-expanded':'false'},'icon-button practice-search-toggle');
  const update=()=>{
    document.querySelector('.practice-material-results')?.replaceWith(practiceMaterialResults(st,practiceUnits(st)));
    trigger.classList.toggle('active',!!S.practiceSearch.trim());
    trigger.title=S.practiceSearch.trim()?'正在搜索：'+S.practiceSearch:'搜索本阶段素材';
  };
  const input=h('input',{id:'practice-search',type:'search',value:S.practiceSearch,placeholder:'素材名、别名或级别','aria-label':'搜索本阶段素材',oninput:e=>{if(e.isComposing)return;S.practiceSearch=e.target.value;update();},oncompositionend:e=>{S.practiceSearch=e.target.value;update();}});
  const popover=h('div',{id:'practice-search-popover',class:'practice-search-popover',popover:'auto',role:'search','aria-label':'搜索本阶段素材',onkeydown:e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();popover.hidePopover();trigger.focus({preventScroll:true});}
    if(e.key==='Enter'){e.preventDefault();popover.hidePopover();trigger.focus({preventScroll:true});}
  },ontoggle:e=>{
    const open=e.newState==='open';trigger.setAttribute('aria-expanded',String(open));
    if(open){const rect=trigger.getBoundingClientRect(),width=popover.getBoundingClientRect().width;popover.style.left=Math.max(8,Math.min(rect.right-width,window.innerWidth-width-8))+'px';popover.style.top=Math.max(8,Math.min(rect.bottom+6,window.innerHeight-popover.getBoundingClientRect().height-8))+'px';input.focus({preventScroll:true});}
  }},input,h('button',{type:'button',class:'text-link',onclick:()=>{S.practiceSearch='';input.value='';update();input.focus();}},'清空'),h('button',{type:'button',class:'icon-button','aria-label':'关闭素材搜索',popovertarget:'practice-search-popover',popovertargetaction:'hide'},icon('close')),h('small',{class:'practice-search-hint'},'支持简称、别名和多个关键词，实时筛选'));
  trigger.classList.toggle('active',!!S.practiceSearch.trim());
  return h('div',{class:'practice-search-control'},trigger,popover);
}
function practiceRoleLabel(unit){return unit.item.role.label;}
function practiceRoleLegend(units){
  const uses=units.filter((u,i)=>units.findIndex(other=>other.item.role.kind===u.item.role.kind&&practiceRoleLabel(other)===practiceRoleLabel(u))===i);
  return h('div',{},materialLegend(),h('div',{class:'material-legend'},h('span',{},'本阶段用途'),uses.map(u=>materialUI.roleTag(u.item.role))),
    uses.some(u=>u.item.role.kind==='reference')?h('p',{},'灰色表示本次引用尚未核定主辅，不代表作者整条路线没有划分；原图的主节点、配套分支、闪卡或动画分类保留在各素材来源中，不据此增加主线、辅线或选读要求。'):null,
    units.some(u=>u.item.role.selection)?h('div',{},h('h3',{},'本阶段原文选材要求'),h('ul',{},[...new Set(units.filter(u=>u.item.role.selection).map(u=>u.item.role.selection.basis))].map(text=>h('li',{},text)))):null,
    h('p',{},'标题、用途标签与单项进度条使用同一用途色；上方阶段总进度使用路线主题色，不代表主辅线。'));
}
function practiceMaterialList(st,controls=[]){
  const units=practiceUnits(st),counts=Object.fromEntries(Object.keys(P.STATUS).map(s=>[s,units.filter(u=>practiceUnitRecord(u).status===s).length]));
  const percent=practiceCompletion(units);
  const summary=(percent===null?'仅记数量':'分项已知总量平均 '+percent+'%')+' · 完成 '+counts.done+'/'+units.length;
  return h('section',{class:'practice-materials','aria-label':'阶段素材进度'},
    h('div',{class:'practice-material-toolbar practice-controls-toolbar'},controls,percent!==null?practiceMeter(percent,100,summary,percent+'%'):h('span',{class:'small-note',title:summary},units.length?counts.done+'/'+units.length:'方法'),
      practiceMaterialSearch(st),libraryPopover('practice-legend','素材图例与记录说明',icon('info'),h('div',{},practiceRoleLegend(units),h('p',{},'有总量时按完成数量计算进度；未知总量只记数量。阶段摘要只计算分项，不重复计入父项。'),st.routeId==='qing'?h('p',{},'父项数量、实际时间和有效时间，分别取父项单独记录与子项合计中的较大值。投入统计去重，原始时间记录保留；排行中的父项差额只计超出子项合计的部分。跨日期的重叠从父项较早记录扣除，日期筛选与趋势图沿用该分配。'):null))),
    practiceEditionControls(units),
    practiceMaterialResults(st,units),
    h('p',{class:'small-note'},'按本阶段的选材与进阶条件执行；数量仅记录阅读进展，不代表路线达标。图鉴自动汇总，不改写其他路线的记录。'));
}
const practiceMaterialFolds=new Map(),practiceTimeDrafts=new Map();
function practiceTimeOptions(st,u){
  const type=u.item.resource.type,original=u.item.materials.map(m=>m.original||'').join(' ');
  const app=/融合App|融合app/.test(u.item.material.role);
  const hasAnimation=/WPlay|古力小超人/.test(u.item.resource.title);
  return P.timeOptions(st.id,app?'app':type,window.ROADMAP_RAW.qing.timeAccounting,hasAnimation||/动画儿歌/.test(original));
}
function practiceInlineTime(st,u,time){
  const options=practiceTimeOptions(st,u),draft=practiceTimeDrafts.get(u.key)||{mode:options[0].id,minutes:'0'};
  const selected=options.find(option=>option.id===draft.mode)||options[0];
  let form;
  const update=()=>{
    const mode=options.find(option=>option.id===form.elements.mode.value),minutes=Number(form.elements.minutes.value);
    practiceTimeDrafts.set(u.key,{mode:mode.id,minutes:form.elements.minutes.value});
    form.querySelector('button[type=submit]').disabled=!(minutes>0);
    form.querySelector('output').textContent=minutes>0?'本次有效 '+Number((minutes*(mode.qualified?mode.factor:0)).toFixed(1))+'分':'';
    form.elements.mode.title=P.KINDS[mode.kind]+(mode.qualified?' × '+mode.factor:'，本次不计入有效时间')+'；按当前记录阶段，详见标题旁ⓘ';
  };
  form=h('form',{class:'practice-time-inline','aria-label':u.label+'的行内计时',oninput:()=>{form.elements.minutes.setCustomValidity('');update();},onchange:update,onsubmit:e=>{
    e.preventDefault();
    const input=form.elements.minutes;
    try{
      const mode=options.find(option=>option.id===form.elements.mode.value),value=P.inlineSessionRecord({stageId:st.id,unitKey:u.key,unitLabel:u.label,mode:mode.id,minutes:Number(input.value),createdAt:new Date().toISOString()},options);
      const key=P.SESSION+'qing:'+crypto.randomUUID();
      if(!savePracticeRecords({[key]:value}))return;
      practiceTimeDrafts.set(u.key,{mode:mode.id,minutes:'0'});render();document.getElementById('practice-time-'+u.key+'-toggle')?.focus({preventScroll:true});
      toast('已记实际 '+Number(input.value)+'分，有效 '+Number((Number(input.value)*(mode.qualified?mode.factor:0)).toFixed(1))+'分');
      const baseline=JSON.stringify(S.records[key]);document.getElementById('toast').append(h('button',{type:'button',class:'text-link',onclick:()=>{
        if(JSON.stringify(S.records[key])!==baseline){toast('该记录已更新，请在时间明细核对后修改。');return;}
        if(savePracticeRecords({[key]:{...S.records[key],status:'not-started'}})){render();toast('已撤销本次计时');}
      }},'撤销'));
    }catch(error){input.setCustomValidity(error.message);input.reportValidity();}
  }},
    h('div',{class:'practice-time-entry'},h('select',{id:'time-mode-'+u.key,name:'mode','aria-label':u.label+'本次计时方式'},options.map(option=>h('option',{value:option.id,selected:option.id===selected.id},option.label))),
      h('label',{class:'practice-time-minutes'},h('input',{id:'time-'+u.key,name:'minutes',type:'number',inputmode:'numeric',min:0,max:1440,step:1,value:draft.minutes,'aria-label':u.label+'本次实际分钟',title:'填本次实际分钟，回车或点勾保存；保存后归零，不是改累计时间'}),h('span',{},'分')),
      h('button',{type:'submit','aria-label':'保存'+u.label+'本次时间',title:'保存本次时间'},icon('check'))),
    h('div',{class:'practice-time-hint'},h('span',{title:'累计实际 '+Number(time.minutes.toFixed(1))+'分；累计有效 '+Number(time.effectiveMinutes.toFixed(1))+'分'+(u.children?'；父子分别取max':'')},'累计有效 '+Number(time.effectiveMinutes.toFixed(1))+'分'),h('output',{'aria-live':'polite'})));
  update();return form;
}
function practiceMaterialRow(st,u,toggle=null,entries){
  const scope=practiceBookScope(u),reading=st.routeId==='low-age'&&!scope?null:readingPlanForResource(u.resourceId,scope),needsCatalogChoice=!scope&&practiceCatalogChoices(u).length>0&&(st.routeId==='low-age'||!LB.referenceBooks(BOOKS.books,u.item.resource,EnglishModel,u.partLevel?[{level:u.partLevel.label}]:u.item.materials).length);
  const record=practiceUnitRecord(u),time=st.routeId==='qing'?P.materialTime(S.records,u.key,u.children?.map(c=>c.key),entries):null;
  const timer=time?h('span',{class:'practice-time-control'},libraryPopover('practice-time-'+u.key,u.label+'计时 · 累计有效'+Number(time.effectiveMinutes.toFixed(1))+'分',icon('clock'),practiceInlineTime(st,u,time))):null;
  return h('article',{class:'practice-material-row practice-percent-row practice-books-row material-role-'+u.item.role.kind,'data-unit-key':u.key},
    h('div',{class:'practice-label-shell'},h('div',{class:'practice-material-label practice-inline-label'},btn(practiceMaterialLabel(u),isXuSongUnit(u)?'sss-songs':needsCatalogChoice?'practice-book-scope':reading?'reading-plan':'resource',{'data-unit':u.key,'data-stage':reading?u.recordStageId||u.stageId:u.stageId,'data-reading-scope':JSON.stringify(scope),id:'material-'+u.key,'data-id':u.resourceId,title:u.item.role.label+'；'+u.item.role.basis,...(isXuSongUnit(u)?{'data-stage':u.stageId,'data-category':'essential',id:'song-material-'+u.key}:{})},'practice-material-name'),h('div',{class:'practice-material-meta'},materialUI.typeTag(u.item.resource.type),materialUI.roleTag(u.item.role,'practice-material-role'),practiceBookButton(u),needsCatalogChoice?btn('选目录','practice-book-scope',{'data-unit':u.key,'data-stage':u.stageId,'aria-label':u.label+'选择版本并查看逐本目录'},'text-link'):null,timer,toggle))),
    practiceUnitPercent(u),
    record.text?h('details',{class:'practice-material-note practice-legacy-note'},h('summary',{},'既有备注'),h('p',{},record.text)):null);
}
function practiceMaterialResults(st,units){
  const matches=u=>P.matchesMaterialSearch([u.label,practiceBookLabel(u)],S.practiceSearch,u.item.resource.aliases||[]);
  const visible=units.filter(matches),groups=st.routeId==='qing'?practiceGroups(st,units):units,entries=st.routeId==='qing'?P.sessions(S.records):undefined;
  if(units.some(u=>u.item.role.selection?.groupPath?.length))return h('div',{class:'practice-material-results'},
    S.practiceSearch.trim()?h('p',{class:'practice-search-results',role:'status'},'“'+S.practiceSearch.trim()+'” · '+visible.length+' 个分项；保留所属选择组，其他候选已隐藏'):null,
    visible.length?materialUI.selectionGroups(visible,u=>practiceMaterialRow(st,u,null,entries),{itemOf:u=>u.item,contentClass:'practice-material-list'}):h('p',{class:'empty'},'没有符合筛选的素材。'));
  const rows=P.sortMaterialUnits(groups,window.ROADMAP_RAW.resourceVolumes).flatMap(u=>{
    if(!u.children)return matches(u)?[practiceMaterialRow(st,u,null,entries)]:[];
    const children=u.children.filter(matches),parentMatch=matches(u);
    if(!parentMatch&&!children.length)return [];
    const filtering=!!S.practiceSearch.trim(),shown=P.sortMaterialUnits(filtering?children:u.children,window.ROADMAP_RAW.resourceVolumes);
    const open=practiceMaterialFolds.get((filtering?'filter:':'')+u.key)??!!filtering,id='practice-children-'+u.key;
    const content=h('div',{class:'practice-material-children',id,hidden:!open},shown.map(child=>practiceMaterialRow(st,child,null,entries)));
    const toggle=h('button',{id:'practice-group-'+u.key,type:'button',class:'practice-group-toggle','aria-expanded':String(open),'aria-controls':id,'aria-label':(open?'收起':'展开')+u.item.resource.title+'的'+u.children.length+'个分项',title:'分别记录各级数量与时间',onclick:e=>{
      const expanded=e.currentTarget.getAttribute('aria-expanded')!=='true';practiceMaterialFolds.set((filtering?'filter:':'')+u.key,expanded);content.hidden=!expanded;e.currentTarget.textContent=expanded?'−':'＋';e.currentTarget.setAttribute('aria-expanded',String(expanded));e.currentTarget.setAttribute('aria-label',(expanded?'收起':'展开')+u.item.resource.title+'的'+u.children.length+'个分项');
    }},open?'−':'＋');
    return [h('div',{class:'practice-material-group'},practiceMaterialRow(st,u,toggle,entries),content)];
  });
  return h('div',{class:'practice-material-results'},S.practiceSearch.trim()?h('p',{class:'practice-search-results',role:'status'},'“'+S.practiceSearch.trim()+'” · '+visible.length+' 个分项'):null,
    rows.length?h('div',{class:'practice-material-list'},rows):h('p',{class:'empty'},units.length?'没有符合筛选的素材。':'原图未单列素材，可从阶段详解查看原文方法与执行安排。'));
}
const PRACTICE_COLORS=['#ef6b4a','#e9a21c','#49a998','#639dd6','#aa83bd','#de8aa2','#82a94e','#b78a62','#648a8e','#bf6c78','#8c83d2','#ccab4d'];
function practiceStatState(){return S.practiceStats??={scope:'stage',period:'all',metric:'effective',anchor:P.today(),from:P.today().slice(0,7)+'-01',to:P.today(),view:'trend',grain:'day',trendAnchor:P.today(),month:P.today().slice(0,7),group:'',focusFrom:'',focusTo:'',rankLimit:6};}
function practiceStatsChange(values,clear=false){if(values.group||values.focusFrom)readingFolds.set('practice-stat-history',true);Object.assign(practiceStatState(),values);if(clear)Object.assign(S.practiceStats,{group:'',focusFrom:'',focusTo:''});S.practiceLogLimit=12;render();}
function practiceStatData(st){const state=practiceStatState();return P.statistics(S.records,{stageId:state.scope==='stage'?st.id:null,period:state.period,anchor:state.anchor,from:state.from,to:state.to,metric:state.metric});}
function practiceColors(){return new Map([...new Set(P.sessions(S.records).map(P.groupKey))].sort().map((key,i)=>[key,PRACTICE_COLORS[i%PRACTICE_COLORS.length]]));}
function practiceSegments(items,field,value,onchange,label){return h('div',{class:'practice-segments','aria-label':label},items.map(([id,text])=>h('button',{type:'button',id:'practice-'+field+'-'+id,'aria-pressed':String(value===id),onclick:()=>onchange(id)},text)));}
function practiceRangeControls(){
  const s=practiceStatState(),range=P.periodRange(s.period,s.anchor,s.from,s.to);
  const controls=h('div',{class:'practice-date-range'});
  if(s.period==='custom'){
    const setDate=(name,e)=>{const value=e.target.value;if(!P.validDate(value))return;const next={from:s.from,to:s.to,[name]:value};if(next.from>next.to)next[name==='from'?'to':'from']=value;practiceStatsChange({...next,trendAnchor:next.to,month:next.to.slice(0,7)},true);};
    controls.append(h('label',{},'从',h('input',{id:'practice-date-from',type:'date',value:s.from,max:P.today(),onchange:e=>setDate('from',e)})),h('label',{},'至',h('input',{id:'practice-date-to',type:'date',value:s.to,max:P.today(),onchange:e=>setDate('to',e)})));
  }else if(s.period!=='all'){
    const move=delta=>{const anchor=P.shiftDate(s.anchor,s.period==='week'?delta*7:0,s.period==='month'?delta:0,s.period==='year'?delta:0),end=P.periodRange(s.period,anchor).to;practiceStatsChange({anchor,trendAnchor:[end,P.today()].sort()[0],month:anchor.slice(0,7)},true);};
    controls.append(h('button',{type:'button',id:'practice-period-prev',class:'icon-button','aria-label':'上一个统计周期',onclick:()=>move(-1)},'‹'),h('span',{},s.period==='year'?s.anchor.slice(0,4)+'年':s.period==='month'?s.anchor.slice(0,7):range.from+' — '+range.to),h('button',{type:'button',id:'practice-period-next',class:'icon-button','aria-label':'下一个统计周期',disabled:range.to>=P.today(),onclick:()=>move(1)},'›'));
  }
  return controls;
}
function practiceDonut(data,colors){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 220 220');svg.setAttribute('class','practice-donut');svg.setAttribute('role','group');svg.setAttribute('aria-label','素材投入占比，点击扇区筛选记录');
  const make=(tag,attrs)=>{const n=document.createElementNS(ns,tag);for(const [key,value]of Object.entries(attrs))n.setAttribute(key,value);return n;};
  svg.append(make('circle',{cx:110,cy:110,r:84,fill:'none',stroke:'var(--line)','stroke-width':30}));
  let offset=0;const total=2*Math.PI*84,s=practiceStatState();
  for(const g of data.groups.filter(g=>g.minutes>0)){
    const length=g.share*total,circle=make('circle',{id:'practice-sector-'+encodeURIComponent(g.id),cx:110,cy:110,r:84,fill:'none',stroke:colors.get(g.id),'stroke-width':s.group===g.id?36:30,'stroke-dasharray':Math.max(0.05,length-Math.min(2,length*.05))+' '+total,'stroke-dashoffset':-offset,transform:'rotate(-90 110 110)',role:'button',tabindex:0,'aria-pressed':String(s.group===g.id),'aria-label':g.label+'，'+P.hours(g.minutes)+'小时，'+(g.share*100).toFixed(1)+'%','data-action':'practice-stat-group','data-group':g.id});
    circle.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();circle.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});svg.append(circle);offset+=length;
  }
  return h('div',{class:'practice-ring'},svg,h('div',{class:'practice-ring-center'},h('span',{},s.metric==='actual'?'实际投入':'有效投入'),h('strong',{},P.hours(data.minutes)),h('small',{},'小时')));
}
function practiceRanking(data,colors){
  const s=practiceStatState();
  const row=(g,i)=>h('button',{type:'button',id:'practice-rank-'+i,class:'practice-rank-row','aria-pressed':String(s.group===g.id),'data-action':'practice-stat-group','data-group':g.id,style:{'--material-color':colors.get(g.id)}},h('span',{class:'practice-rank-dot','aria-hidden':true}),h('span',{class:'practice-rank-content'},h('span',{class:'practice-rank-name'},g.label,data.groups.some(other=>other.id!==g.id&&other.label===g.label)?h('small',{class:'practice-rank-stage'},stages.get(g.stageId)?.title):null),h('span',{class:'practice-rank-values'},h('b',{},P.hours(g.minutes)+'h'),h('small',{},(g.share*100).toFixed(1)+'%')),h('span',{class:'practice-rank-track'},h('span',{style:{width:(g.share*100)+'%'}}))));
  const list=h('div',{class:'practice-rank-grid'},data.groups.slice(0,s.rankLimit).map(row));
  return h('div',{class:'practice-ranking'},h('div',{class:'practice-section-head'},h('h3',{},'素材投入'),h('span',{class:'small-note'},data.groups.length+' 项 · '+(s.focusFrom?'所选时段':'当前统计范围'))),
    data.groups.length?list:h('p',{class:'small-note'},'记录后，在这里查看各素材的投入占比。'),
    automaticListTail({total:data.groups.length,limit:s.rankLimit,step:12,load:(from,to)=>{s.rankLimit=to;list.append(...data.groups.slice(from,to).map((group,index)=>row(group,from+index)));}}));
}
function practiceTrend(data,colors){
  const s=practiceStatState(),buckets=P.trendBuckets(data.entries,{grain:s.grain,anchor:s.trendAnchor,metric:s.metric,count:s.grain==='month'?6:s.grain==='week'?6:undefined}),max=Math.max(60,Math.ceil(Math.max(0,...buckets.map(b=>b.minutes))/60)*60);
  const step={day:7,week:42,month:6,year:5}[s.grain],move=delta=>practiceStatsChange({trendAnchor:P.shiftDate(s.trendAnchor,['day','week'].includes(s.grain)?step*delta:0,s.grain==='month'?step*delta:0,s.grain==='year'?step*delta:0),focusFrom:'',focusTo:''});
  const title=buckets[0].from+' — '+buckets.at(-1).to;
  return h('div',{class:'practice-trend'},practiceSegments([['day','每日'],['week','每周'],['month','每月'],['year','每年']],'grain',s.grain,id=>practiceStatsChange({grain:id,focusFrom:'',focusTo:''}),'投入趋势粒度'),
    h('div',{class:'practice-chart-navigation'},h('button',{type:'button',id:'practice-trend-prev',class:'icon-button','aria-label':'查看更早的投入趋势',disabled:!!data.range.from&&buckets[0].from<=data.range.from,onclick:()=>move(-1)},'‹'),h('span',{},title),h('button',{type:'button',id:'practice-trend-next',class:'icon-button','aria-label':'查看更晚的投入趋势',disabled:buckets.at(-1).to>=[data.range.to||P.today(),P.today()].sort()[0],onclick:()=>move(1)},'›'),h('button',{type:'button',id:'practice-trend-today',class:'text-link',onclick:()=>practiceStatsChange({trendAnchor:P.today()})},'今天')),
    h('div',{class:'practice-trend-plot'},h('div',{class:'practice-trend-axis','aria-hidden':true},[1,.5,0].map(r=>h('span',{},P.hours(max*r)+'h'))),h('div',{class:'practice-trend-bars',style:{'--bucket-count':buckets.length}},buckets.map((b,i)=>{
      const label=s.grain==='year'?b.from.slice(0,4):s.grain==='month'?b.from.slice(5,7)+'月':b.from.slice(5).replace('-','/');
      return h('button',{type:'button',id:'practice-bucket-'+i,class:'practice-trend-bucket','aria-pressed':String(s.focusFrom===b.from&&s.focusTo===b.to),'aria-label':b.from+(b.to!==b.from?'至'+b.to:'')+'，'+P.hours(b.minutes)+'小时，查看明细',disabled:!!((data.range.from&&b.to<data.range.from)||(data.range.to&&b.from>data.range.to)),'data-action':'practice-stat-range','data-from':b.from,'data-to':b.to},h('span',{class:'practice-trend-value'},b.minutes?P.hours(b.minutes):'·'),h('span',{class:'practice-stack-slot'},h('span',{class:'practice-stack',style:{height:b.minutes/max*100+'%'}},b.groups.filter(g=>g.minutes>0).map(g=>h('span',{style:{height:g.share*100+'%',background:colors.get(g.id),opacity:s.group&&s.group!==g.id?.25:1},title:g.label+' '+P.hours(g.minutes)+'h'})))),h('span',{class:'practice-bucket-label'},label));
    }))),h('p',{class:'small-note'},'本图时段 '+P.hours(buckets.reduce((n,b)=>n+b.minutes,0))+'h · 点击柱形查看该时段素材与明细'));
}
function practiceCalendar(data){
  const s=practiceStatState(),days=P.calendarDays(s.month),weekday=(new Date(days[0]+'T12:00:00Z').getUTCDay()+6)%7,entries=data.entries.filter(e=>!s.group||P.groupKey(e)===s.group),totals=days.map(date=>({...P.aggregate(entries.filter(e=>e.date===date),s.metric),date})),max=Math.max(1,...totals.map(d=>d.minutes));
  return h('div',{class:'practice-calendar'},h('div',{class:'practice-chart-navigation'},h('button',{type:'button',id:'practice-month-prev',class:'icon-button','aria-label':'上一个月',disabled:!!data.range.from&&days[0]<=data.range.from,onclick:()=>practiceStatsChange({month:P.shiftDate(days[0],0,-1).slice(0,7),focusFrom:'',focusTo:''})},'‹'),h('strong',{},s.month),h('button',{type:'button',id:'practice-month-next',class:'icon-button','aria-label':'下一个月',disabled:s.month>=[data.range.to||P.today(),P.today()].sort()[0].slice(0,7),onclick:()=>practiceStatsChange({month:P.shiftDate(days[0],0,1).slice(0,7),focusFrom:'',focusTo:''})},'›'),h('span',{class:'small-note'},'本月 '+P.hours(totals.reduce((n,d)=>n+d.minutes,0))+'h')),
    h('div',{class:'practice-calendar-grid'},['一','二','三','四','五','六','日'].map(d=>h('span',{class:'practice-calendar-weekday'},d)),Array.from({length:weekday},()=>h('span',{'aria-hidden':true})),totals.map(d=>h('button',{type:'button',id:'practice-day-'+d.date,class:'practice-calendar-day','aria-label':d.date+'，'+(d.entries.length?Number(d.minutes.toFixed(1))+'分钟，'+d.entries.length+'条记录':'无记录')+'，查看或补记','aria-pressed':String(s.focusFrom===d.date&&s.focusTo===d.date),disabled:d.date>P.today()||!!((data.range.from&&d.date<data.range.from)||(data.range.to&&d.date>data.range.to)),style:{'--day-intensity':d.minutes?0.1+d.minutes/max*.65:0},'data-action':'practice-stat-range','data-from':d.date,'data-to':d.date},h('b',{},Number(d.date.slice(8))),h('small',{},d.entries.length?(d.minutes?(d.minutes>=600?Number((d.minutes/60).toFixed(1)).toLocaleString('zh-CN',{notation:'compact',maximumFractionDigits:1})+'h':Number(d.minutes.toFixed(1))+'m'):'0m'):'·')))),h('p',{class:'small-note'},'颜色越深投入越多 · m 分钟 / h 小时 · 点击日期查看或补记'));
}
function practiceTimeSummary(st){
  const s=practiceStatState(),data=practiceStatData(st),colors=practiceColors(),total=P.summarize(S.records),current=P.summarize(S.records,st.id);
  const panel=h('section',{class:'practice-review','aria-label':'庆爸投入复盘'},h('div',{class:'practice-review-head'},h('h2',{},'投入复盘'),
    h('select',{id:'practice-stat-scope','aria-label':'投入统计范围',onchange:e=>practiceStatsChange({scope:e.target.value},true)},[['all','全路线'],['stage','当前阶段']].map(([id,text])=>h('option',{value:id,selected:s.scope===id},text))),
    h('select',{id:'practice-stat-metric','aria-label':'时长统计口径',onchange:e=>practiceStatsChange({metric:e.target.value},true)},[['effective','有效时长'],['actual','实际时长']].map(([id,text])=>h('option',{value:id,selected:s.metric===id},text)))),
    h('div',{class:'practice-total-strip'},h('div',{},h('small',{},'全路线有效'),h('strong',{},P.hours(total.effectiveMinutes),h('small',{},' h'))),h('div',{},h('small',{},'当前阶段有效'),h('strong',{},P.hours(current.effectiveMinutes),h('small',{},' h'))),h('div',{},h('small',{},'全路线记录'),h('strong',{},new Set(total.entries.map(e=>e.date)).size,h('small',{},' 天')))),
    practiceSegments([['all','全部'],['year','年'],['month','月'],['week','周'],['custom','自定义']],'period',s.period,id=>practiceStatsChange({period:id,trendAnchor:[P.periodRange(id,s.anchor,s.from,s.to).to||P.today(),P.today()].sort()[0],month:(id==='custom'?s.to:s.anchor).slice(0,7)},true),'统计时间范围'),practiceRangeControls(),
    h('div',{class:'practice-review-context','aria-live':'polite'},h('span',{},(s.scope==='all'?'全路线':'当前阶段')+' · '+(s.period==='all'?'全部时间':data.range.from+' — '+data.range.to)),h('b',{},P.hours(data.minutes)+'h'),h('span',{},data.days+'个记录日 · '+data.entries.length+'条')),
    practiceSegments([['trend','投入趋势'],['allocation','素材占比'],['calendar','投入日历']],'chart',s.view,id=>practiceStatsChange({view:id}),'复盘视图'));
  const selected=data.groups.find(g=>g.id===s.group);
  if(s.group||s.focusFrom)panel.append(h('div',{class:'practice-focus-summary','aria-live':'polite'},h('span',{},[selected?.label,s.focusFrom?(s.focusFrom===s.focusTo?s.focusFrom:s.focusFrom+' — '+s.focusTo):''].filter(Boolean).join(' · ')),h('button',{type:'button',id:'practice-clear-focus',class:'text-link',onclick:()=>practiceStatsChange({group:'',focusFrom:'',focusTo:''})},'清除定位')));
  const timeData=s.focusFrom?P.aggregate(data.entries.filter(e=>e.date>=s.focusFrom&&e.date<=s.focusTo),s.metric):data;
  const visual=s.view==='allocation'?practiceDonut(timeData,colors):s.view==='calendar'?practiceCalendar(data):practiceTrend(data,colors);
  panel.append(h('div',{class:'practice-visual-layout'},visual,practiceRanking(timeData,colors)));
  if(s.metric==='actual'&&data.historyMinutes)panel.append(h('p',{class:'small-note'},'历史补录 '+P.hours(data.historyMinutes)+'h 仅有已折算量，不计入本页实际时长。'));
  if(!data.entries.length)panel.append(h('div',{class:'practice-review-empty'},h('p',{},'这个范围还没有记录。'),btn('记一次时间','practice-add',{'data-stage':st.id},'text-link')));
  panel.append(practiceSessionList(st,data));return panel;
}
function practiceSessionList(st,data=practiceStatData(st)){
  const s=practiceStatState(),entries=data.entries.filter(e=>(!s.group||P.groupKey(e)===s.group)&&(!s.focusFrom||e.date>=s.focusFrom)&&(!s.focusTo||e.date<=s.focusTo)),visible=entries.slice(0,S.practiceLogLimit),group=data.groups.find(g=>g.id===s.group);
  const row=e=>h('article',{class:'practice-log-row'},h('div',{},h('strong',{},e.date+' · '+P.KINDS[e.kind]),h('p',{},e.unitLabel||'未指定素材'),h('small',{},stages.get(e.stageId)?.title||e.stageId),e.content?h('p',{class:'small-note'},e.content):null,h('small',{},(e.kind==='history'?'历史已折算 '+e.minutes+'分钟':'实际 '+e.minutes+'分钟 · 有效 '+Number(e.effectiveMinutes.toFixed(1))+'分钟')+(e.kind==='audio'?'（×'+e.factor+'）':'')),e.rollupParent?h('small',{},'父子取较大值，汇总计入：实际 '+Number(e.countedMinutes.toFixed(1))+' / 有效 '+Number(e.countedEffectiveMinutes.toFixed(1))+' 分钟'):null),btn(icon('settings'),'practice-edit',{'data-id':e.id,'aria-label':'编辑'+e.date+'的'+P.KINDS[e.kind]+'记录'},'icon-button'));
  const more=automaticListTail({total:entries.length,limit:S.practiceLogLimit,step:12,load:(from,to)=>{S.practiceLogLimit=to;more.before(...entries.slice(from,to).map(row));}});
  const detail=h('details',{class:'practice-review-details practice-history',open:readingFolds.get('practice-stat-history')??false,ontoggle:e=>readingFolds.set('practice-stat-history',e.currentTarget.open)},h('summary',{},'时间明细 · '+entries.length+' 条'),
    h('div',{class:'practice-detail-filters'},group?h('span',{},group.label):null,s.focusFrom?h('span',{},s.focusFrom+(s.focusFrom!==s.focusTo?' — '+s.focusTo:'')):null,(s.group||s.focusFrom)?h('button',{type:'button',class:'text-link',onclick:()=>practiceStatsChange({group:'',focusFrom:'',focusTo:''})},'清除定位'):null,
      s.focusFrom&&s.focusFrom===s.focusTo?btn('记这一天','practice-add',{'data-stage':group?.stageId||st.id,'data-unit':group?.unitKey||'','data-date':s.focusFrom},'text-link'):null),
    visible.length?visible.map(row):h('p',{class:'small-note'},'当前选择没有时间记录。'),more);
  return detail;
}
function practiceOverview(routeId,plan){
  const routeKey=routeId+':'+(routeId==='xu'?S.practiceDomain:'listening');
  return readingFold('practice-overview-'+routeKey,'各阶段进度 · '+plan.stages.length+' 个阶段',()=>h('div',{class:'practice-overview'},plan.stages.map(st=>{
    const units=practiceUnits(st),done=units.filter(u=>practiceUnitRecord(u).status==='done').length,using=units.filter(u=>practiceUnitRecord(u).status==='using').length;
    const percent=practiceCompletion(units),completed=P.stageDone(S.records,routeKey,st.id);
    return btn([h('span',{class:'practice-overview-title'},h('strong',{},st.title),completed?h('span',{class:'practice-stage-done-label'},icon('check'),'阶段已完成'):null,percent!==null?h('span',{class:'practice-overview-percent',title:'分项已知总量平均进度'},percent+'%'):null),h('span',{},(units.length?'素材已完成 '+done+'/'+units.length+' · 进行中 '+using:'原文方法')+(routeId==='qing'?' · 有效 '+P.hours(P.summarize(S.records,st.id).effectiveMinutes)+'h':'')),percent!==null?h('progress',{class:'practice-overview-meter',max:100,value:percent,'aria-label':st.title+'：分项已知总量平均进度 '+percent+'%，已完成 '+done+' / '+units.length+' 项'}):null],'practice-stage',{'data-stage':st.id,'data-route-key':routeKey},'practice-overview-row'+(completed?' stage-completed':''));
  })),false,'practice-route-overview');
}
function practiceView(routeId){
  const plan=practicePlan(routeId),st=practiceStage(routeId,plan),key=routeId+':'+(routeId==='xu'?S.practiceDomain:'listening');
  const page=h('div',{class:'practice-page practice-'+routeId},heading('MY ROUTE PROGRESS',routeId==='low-age'?'低幼进度':routeId==='qing'?'庆爸进度':'许密杉进度',routeId==='qing'?'按阶段记录时间与素材，回看自己的积累。':'按原路线的阶段和素材，记录进行到哪里。'));
  const domains=routeId==='xu'?h('div',{class:'practice-domains','aria-label':'许密杉进度的能力领域'},window.ROADMAP_RAW.routePlan.domains.map(d=>{const label=d.label||d.title||({listening:'听力',speaking:'口语',reading:'阅读',writing:'写作'})[d.id];return btn([h('span',{class:'practice-domain-full'},label),h('span',{class:'practice-domain-short'},({listening:'听',speaking:'说',reading:'读',writing:'写'})[d.id]||label)],'practice-domain',{'data-domain':d.id,'aria-label':label,title:label,'aria-pressed':S.practiceDomain===d.id},S.practiceDomain===d.id?'button soft':'button');})):null;
  if(!st){page.append(domains,h('section',{class:'panel'},h('p',{},plan?.summary||'本领域没有独立阶段。'),btn('查看完整路线','view',{'data-view':'routes'},'text-link')));return page;}
  const stagePicker=h('div',{class:'practice-stage-picker'},h('label',{},h('span',{},'记录阶段'),h('select',{'aria-label':'选择记录阶段',onchange:e=>{S.practiceStages[key]=e.target.value;if(routeId==='qing'&&practiceStatState().scope==='stage')Object.assign(S.practiceStats,{group:'',focusFrom:'',focusTo:''});S.practiceLogLimit=12;render();}},plan.stages.map(s=>h('option',{value:s.id,selected:s.id===st.id},s.title.replace(' · 积累',' · ')+(P.stageDone(S.records,key,s.id)?' · 已完成':''))),practiceLegacyStages(plan).length?h('optgroup',{label:'历史阶段记录 · 保留原范围'},practiceLegacyStages(plan).map(s=>h('option',{value:s.id,selected:s.id===st.id},s.title))):null)),h('button',{type:'button',id:'practice-stage-completion',class:'button soft practice-stage-completion','aria-pressed':String(P.stageDone(S.records,key,st.id)),'aria-label':(P.stageDone(S.records,key,st.id)?'撤回':'标记')+st.title+'阶段已完成',title:'阶段完成独立记录，不更改素材已读数量；下次进入默认打开后续未完成阶段',onclick:()=>{const completed=P.stageDone(S.records,key,st.id);if(savePracticeRecords(P.stageCompletionUpdate(S.records,key,st.id,!completed))){render();document.getElementById('practice-stage-completion')?.focus({preventScroll:true});}}},icon('check')),btn(icon('info'),'stage',{'data-id':st.id,'aria-label':'阶段详解',title:'阶段详解'},'icon-button'));
  if(plan.legacyStageIds?.includes(st.id))page.append(h('p',{class:'small-note'},'历史阶段记录，按原素材与版本范围回看。当前安排请在上方选择300／500／800／1000／2000词节点。'));
  if(routeId==='low-age')page.append(lowAgeGuide(st));
  page.append(practiceMaterialList(st,[domains,stagePicker]));
  if(routeId==='qing')page.append(practiceTimeSummary(st));
  page.append(practiceOverview(routeId,plan));
  if(routeId==='qing')page.append(readingFold('practice-qing-rules','时长折算与原文进阶要求',h('div',{},h('p',{},'时长达标和素材完成均不代表自动晋级；还需核对Phase和实际理解。400h、480h是原文累计参考。'),accounting(),st.hours?h('p',{class:'small-note'},'本阶段原文3–4岁投入参考：'+st.hours+'；当前已记有效 '+P.hours(P.summarize(S.records,st.id).effectiveMinutes)+'h。低龄不直接套用该用量。'):null,h('p',{},'本阶段原文进阶：'+st.exit),h('p',{class:'small-note'},'记录页面参考小红书随手记中的共读、动画和分类型素材；有效时间按原PDF计算。'),sourceBtn('qing-xhs-20261030',2,'查看记录方式参考图'))));
  return page;
}
function practiceNoteForm(){
  const m=S.modal,st=stages.get(m.stageId),unit=practiceUnits(st).find(u=>u.key===m.unitKey),record=P.unitRecord(S.records,m.unitKey);
  m.base??=JSON.stringify(S.records[m.unitKey]||null);
  return h('form',{id:'practice-note-form',class:'practice-form',oninput:e=>{e.currentTarget.dataset.dirty='true';}},h('h2',{},unit?.label||'素材进度'),h('p',{class:'small-note'},routes.get(st.routeId).name+' · '+st.title),
    h('label',{class:'form-row'},'状态',h('select',{name:'status','aria-label':'本路线素材状态'},Object.entries(P.STATUS).map(([id,label])=>h('option',{value:id,selected:record.status===id},label)))),
    h('label',{class:'form-row'},'进度备注',h('textarea',{name:'text',maxlength:2000,rows:4,placeholder:'例如：第1级读到第8本，喜欢动物主题。'},record.text)),
    h('p',{class:'form-error',id:'practice-error',role:'alert'}),h('div',{class:'form-actions'},h('button',{type:'submit',class:'button primary'},'保存进度')));
}
function publicationReference(resourceId,count,expanded=false){
  const catalog=window.ROADMAP_RAW.resourceVolumes,entry=EnglishModel.publicationEntry(catalog,resourceId);
  if(!entry&&!count?.parts.length)return null;
  const scopes=EnglishModel.publicationScopes(catalog,resourceId);
  const parts=(count||LB.seriesCount(BOOKS,byId.get(resourceId)||{id:resourceId,type:'book',appearances:[]},EnglishModel,catalog)).parts;
  const editions=LB.levelGroups(parts),notes=[...new Set(scopes.map(s=>s.note).filter(Boolean))];
  const levels=editions.map(edition=>h('section',{class:'publication-level-summary'},h('div',{class:'publication-edition-head'},h('h4',{},edition.edition),h('span',{},edition.total+edition.unit)),
    h('dl',{class:'publication-level-grid'},edition.groups.map(group=>h('div',{},h('dt',{},group.label),h('dd',{},group.count+edition.unit),group.parts.length>1?h('small',{},group.parts.map(part=>part.label+' '+part.count+edition.unit).join('＋')):null)))));
  const evidence=entry?h('details',{class:'practice-book-sources'},h('summary',{},'版本说明与数量来源'),
    h('p',{class:'small-note'},entry.versionNote||entry.edition),entry.note?h('p',{class:'small-note'},entry.note):null,notes.map(note=>h('p',{class:'small-note'},note)),entry.countOnlyReason&&entry.countOnlyReason!==entry.note?h('p',{class:'small-note'},entry.countOnlyReason):null,
    h('p',{class:'small-note'},'各路线共用同版级别与数量；只计读物，重复引用不加数，跨版本合计不代表不同故事数。'),h('p',{class:'small-note'},'核对于 '+(entry.checkedAt||catalog.checkedAt)),entry.sources.map(source=>h('p',{},h('a',{href:asset(source.url),target:'_blank',rel:'noopener noreferrer'},source.title+' ↗'),h('small',{},source.evidence))),
    entry.catalogAudit?.queries?.length?h('details',{},h('summary',{},'本次检索范围'),entry.catalogAudit.queries.map(query=>h('p',{class:'small-note'},query))):null):h('details',{class:'practice-book-sources'},h('summary',{},'数量依据'),h('p',{class:'small-note'},'以上仅为当前目录或路线原文已明确的数量，不代表套系全部出版范围。'),[...new Set(parts.flatMap(part=>part.sourceIds||[]))].map(bookSourceBlock));
  const body=[...levels,!(count?.narrowed)&&(entry?.levelNotes||[]).length?h('details',{class:'practice-book-sources'},h('summary',{},'尚未计入的级别与范围 · '+entry.levelNotes.length),entry.levelNotes.map(note=>h('section',{},h('p',{},h('strong',{},note.label)),h('p',{class:'small-note'},note.edition+'；'+note.note)))):null,evidence];
  return expanded?h('div',{class:'publication-catalog'},body):h('details',{class:'practice-book-sources'},h('summary',{},'各级册数、版本与来源'),body);
}
function practiceHistoricalProgress(unit){
  const raw=practiceRawRecord(unit),record=P.unitRecord({[unit.key]:raw},unit.key),books=P.unitBooks(raw);
  let meta;try{meta=JSON.parse(raw?.note);}catch{}
  return raw&&(books?.mode!=='count'||books.total===null&&Number.isInteger(meta?.percent))?h('p',{class:'small-note'},'原百分比记录：'+(record.percent===null?P.STATUS[record.status]:record.percent+'%')+'；未换算成数量。'):null;
}
function practiceGroupForm(unit){
  const quantity=practiceQuantity(unit),time=P.materialTime(S.records,unit.key,unit.children.map(c=>c.key));
  const old=P.unitRecord(S.records,unit.key),books=P.unitBooks(S.records[unit.key]);
  return h('div',{class:'practice-form'},h('h2',{},unit.label),h('p',{},'汇总取父项单独记录与子项合计中的较大值，不把父项拆摊给子级。'),
    h('p',{},'完成数量：父项 '+quantity.directCompleted+' / 子项合计 '+quantity.childCompleted+' → 汇总 '+quantity.completed+quantity.unit),
    h('p',{},'实际时间：父项 '+Number(time.direct.minutes.toFixed(1))+' / 子项合计 '+Number(time.children.minutes.toFixed(1))+' → 汇总 '+Number(time.minutes.toFixed(1))+'分钟'),
    h('p',{},'有效时间：父项 '+Number(time.direct.effectiveMinutes.toFixed(1))+' / 子项合计 '+Number(time.children.effectiveMinutes.toFixed(1))+' → 汇总 '+Number(time.effectiveMinutes.toFixed(1))+'分钟'),
    h('p',{class:'small-note'},'数量和本次时间可直接在列表填写，时间按所选方式折算。修改或撤回已有时间请使用“时间明细”。各子级分别记录，不跨阶段或路线传播。'),
    unit.children.map(child=>h('p',{class:'small-note'},child.label+' · '+practiceQuantity(child).completed+(practiceQuantity(child).total!==null?'/'+practiceQuantity(child).total:'')+practiceQuantity(child).unit)),
    S.records[unit.key]&&(books||old.text||old.percent)?h('details',{class:'practice-book-sources'},h('summary',{},'原合并记录（保留，未拆摊）'),h('p',{},P.STATUS[old.status]+(old.percent!==null?' · '+old.percent+'%':'')+(old.date?' · '+old.date:'')),books?.mode==='count'?h('p',{},(books.label||'原范围')+' · '+(books.completed??0)+(books.total!==null?'/'+books.total:'')+(books.unit||practiceQuantityUnit(unit))):null,old.text?h('p',{},old.text):null):null,
    publicationReference(unit.resourceId));
}
function practicePartForm(unit){
  const form=h('form',{class:'practice-form',oninput:e=>{e.currentTarget.dataset.dirty='true';},onsubmit:e=>{
    e.preventDefault();
    if(JSON.stringify(S.records[unit.parentKey]||null)!==base){form.querySelector('[role=alert]').textContent='这份记录刚刚发生变化，请重新打开后修改。';return;}
    if(savePracticeRecords({[unit.parentKey]:P.unitEditionUpdate(form.elements.edition.value,S.records[unit.parentKey]),...P.sharedEditionUpdate(unit.resourceId,unit.editionOptions,form.elements.edition.value)})){form.dataset.dirty='false';closeModal();render();const next=practiceUnits(stages.get(unit.stageId)).find(u=>u.parentKey===unit.parentKey);if(next)document.getElementById('book-scope-'+next.key)?.focus({preventScroll:true});}
  }},h('h2',{},unit.label),unit.partScope?h('p',{},unit.partScope.edition+' · '+unit.partScope.total+(unit.partScope.unit||'本')):h('p',{class:'small-note'},'按本级分别记录完成数量；版本或总量未确定时不计算百分比。'),unit.recordingNote?h('p',{class:'small-note'},unit.recordingNote):null,h('details',{class:'practice-book-sources'},h('summary',{},'本阶段原文范围'),unit.item.materials.map(m=>h('div',{},h('p',{},m.original||unit.item.resource.title),src(m.sourceId)?sourceBtn(m.sourceId,m.page||1,'核对路线原图'):null))));
  const base=JSON.stringify(S.records[unit.parentKey]||null);
  if(unit.editionOptions?.length)form.append(h('label',{class:'form-row'},'手头版本',h('select',{name:'edition','aria-label':'素材版本'},unit.editionOptions.map(e=>h('option',{value:e.id,selected:unit.editionId===e.id},e.label)))),h('p',{class:'small-note'},'所选版本的各辑同时平铺，分别记录。切换版本保留各自记录，不换算分辑进度。'),h('p',{role:'alert',class:'form-error'}),h('button',{type:'submit',class:'button primary'},'保存版本'));
  form.append(...[practiceHistoricalProgress(unit),publicationReference(unit.resourceId)].filter(Boolean));
  return form;
}
function practiceTimeRules(unit){
  const t=window.ROADMAP_RAW.qing.timeAccounting,n=t.verifiedNote,st=stages.get(unit.stageId),mode=practiceTimeOptions(st,unit).find(o=>o.id==='audio'),time=P.materialTime(S.records,unit.key,unit.children?.map(c=>c.key));
  return h('section',{class:'practice-time-rules'},h('h2',{},unit.label),h('h3',{},'时间怎么算'),
    h('p',{},'按本次使用方式记录，不是给同一本书固定一个系数。行内填写本次实际分钟，回车或点勾保存后输入归零；累计时间自动更新。'),
    h('p',{},'累计实际 '+Number(time.minutes.toFixed(1))+' 分钟 · 累计有效 '+Number(time.effectiveMinutes.toFixed(1))+' 分钟。'),
    h('ul',{},h('li',{},'共读 ×1：孩子看图并听家长读英文，或看图听完整点读故事。'),h('li',{},'动画 ×1：实际观看符合难度的动画，关注文字时遮字幕；不是所有绘本都有配套动画。'),h('li',{},'纯音频：常规1–2 ×0；常规3 ×0.5；常规4及以后 ×0.8。读同一本书但没看图，也按音频算。'),h('li',{},'不计 ×0：本次不符合有效条件，仍保留实际投入。')),
    mode?h('p',{},'当前记录阶段：'+st.title+'；纯音频 ×'+mode.factor+'。例如听20分钟，计有效'+20*mode.factor+'分钟。系数跟随记录阶段，不按书名里的1、2、A或B推算。'):null,
    h('h3',{},'有效条件与特殊情况'),h('ul',{},n.conditions.map(text=>h('li',{},text))),
    h('p',{},'孩子主动发起的互动可以回应；互动耗时粗略扣除。若用一句英文一句中文的汪培珽共读法，原帖给出“原有效时数加20小时”或“剔除中文部分”两种处理；行内请填扣除后的分钟，不自动给全部中文时段套×1。'),
    h('p',{},'同一时段的动画和声音只记一次；不同时间又听音频可另记。未确认手头有配套音频时，不选音频；选项本身不代表该版本已附带此资源。'),
    h('p',{},n.mediaNote),sourceBtn('qing',4,'核对WPlay／古力媒介说明（PDF第4页）'),
    h('p',{class:'small-note'},'原帖另含TPR、低难度复习上限、阶段共读比例及年龄时数；这些需要按实际情况核对，不由本站自动认定。'+n.versionNote),
    h('h3',{},'作者原帖与原图'),h('p',{class:'small-note'},'庆爸育儿《常规路径，有效时间判定2.0版》；核对于 '+n.checkedAt+'。页面显示“编辑于04-30”，未显示年份，不推定发布时间。'),
    h('a',{href:src(n.sourceId).file,target:'_blank',rel:'noopener noreferrer'},'打开庆爸本人小红书原帖 ↗'),
    h('div',{class:'practice-time-source-links'},[2,3,4,5,6,7,8,9,10,11].map(page=>sourceBtn(n.sourceId,page,page<=4?'规则 Page'+(page-1):page===11?'准桥梁原图':'常规'+(page-4)+'原图'))));
}
function practiceBookForm(){
  const unit=practiceFindUnit(stages.get(S.modal.stageId),S.modal.id),body=practiceBookQuantityForm();
  const evidence=materialEvidence(unit.item.role);
  return unit.stageId.startsWith('qing-')?h('div',{},practiceTimeRules(unit),evidence,h('details',{class:'practice-book-sources'},h('summary',{},'数量、版本与父子汇总'),body)):evidence?h('div',{},evidence,body):body;
}
function practiceBookQuantityForm(){
  const m=S.modal,st=stages.get(m.stageId),unit=practiceFindUnit(st,m.id);
  if(unit.children)return practiceGroupForm(unit);
  const scope=practiceBookScope(unit),books=P.unitBooks(practiceRawRecord(unit));
  if(unit.partScope)return practicePartForm(unit);
  const entry=EnglishModel.publicationEntry(window.ROADMAP_RAW.resourceVolumes,unit.resourceId);
  const selectableScopes=practiceSelectableScopes(unit);
  const matched=selectableScopes.find(s=>s.id===scope?.id&&s.total===scope.total),custom=!!scope&&!matched;
  const base=JSON.stringify(S.records[unit.key]||null);
  const form=h('form',{id:'practice-book-form',class:'practice-form',oninput:e=>{e.currentTarget.dataset.dirty='true';},onsubmit:e=>{
    e.preventDefault();
    const error=form.querySelector('[role=alert]');
    try{
      if(JSON.stringify(S.records[unit.key]||null)!==base)throw new Error('这份记录刚刚发生变化，请关闭后重新打开再修改。');
      const choice=form.elements.scope.value;
      const selected=choice==='quantity'?null:choice==='custom'?{id:'personal',label:form.elements.range.value.trim(),total:Number(form.elements.total.value),edition:'本人选用范围',origin:'personal'}:selectableScopes.find(s=>s.id===choice);
      const update=selected?P.unitBookScopeUpdate(selected,S.records[unit.key]):P.unitQuantityProgressUpdate(P.quantityRecord(practiceRawRecord(unit),null,practiceQuantityUnit(unit)).completed,null,practiceRawRecord(unit),practiceQuantityUnit(unit));
      if(savePracticeRecords({[unit.key]:update})){form.dataset.dirty='false';closeModal();render();document.getElementById('book-scope-'+unit.key)?.focus({preventScroll:true});}
    }catch(err){error.textContent=err.message;}
  }},h('h2',{},unit.label),h('p',{class:'small-note'},entry?.note||'按手头版本与本阶段实际选用范围填写。'),practiceCatalogLinks(unit),
    h('label',{class:'form-row'},'记录方式与范围',h('select',{name:'scope','aria-label':'记录方式与选用范围'},h('option',{value:'quantity',selected:!scope},'只记完成数量（总量未定）'),selectableScopes.map(s=>h('option',{value:s.id,selected:matched?.id===s.id},(s.title?s.title+' · ':'')+s.label+' · '+s.total+(s.unit||practiceQuantityUnit(unit))+' · '+s.edition)),h('option',{value:'custom',selected:custom},'自选范围与总数量'))),
    h('p',{class:'small-note practice-book-selection'}),
    h('div',{class:'practice-custom-books',hidden:!custom},h('label',{class:'form-row'},'实际选用范围',h('input',{name:'range',value:custom?scope.label:'',maxlength:80,placeholder:'例如：1辑、手头版GK，或1级第1辑'})),h('label',{class:'form-row'},'总数量（'+practiceQuantityUnit(unit)+'）',h('input',{name:'total',type:'number',inputmode:'numeric',min:1,max:10000,step:1,value:custom?scope.total:'',placeholder:'不含家长指导册、卡片与光盘'}))),
    h('p',{class:'small-note'},'有总量时按完成数量计算百分比；总量未定只记数量。旧百分比保留，不反推数量。'),
    h('p',{class:'form-error',role:'alert'}),h('div',{class:'form-actions'},h('button',{type:'submit',class:'button primary'},'保存范围')));
  const select=form.elements.scope,update=()=>{
    const isCustom=select.value==='custom',selected=selectableScopes.find(s=>s.id===select.value);
    form.querySelector('.practice-custom-books').hidden=!isCustom;
    for(const name of ['range','total']){form.elements[name].disabled=!isCustom;form.elements[name].required=isCustom;}
    form.querySelector('.practice-book-selection').textContent=selected?selected.edition+' · '+selected.parts.map(p=>p.label+' '+p.count+(selected.unit||practiceQuantityUnit(unit))).join(' + ')+' = '+selected.total+(selected.unit||practiceQuantityUnit(unit)):isCustom?'按本人填写的范围核算。':'仅记录完成数量，不显示百分比或进度条。';
  };
  select.addEventListener('change',update);update();
  if(entry)form.append(...[practiceHistoricalProgress(unit),publicationReference(unit.resourceId)].filter(Boolean));
  if(books?.mode==='count'&&books.total!==null&&books.completed!==null)form.append(h('p',{class:'small-note'},'原记录：'+books.label+' · '+books.completed+' / '+books.total+(books.unit||practiceQuantityUnit(unit))+'。'));
  return form;
}
function practiceSessionUnits(st){return practiceGroups(st).flatMap(u=>u.children?[{...u,label:u.label+'（总项）'},...u.children]:[u]);}
function sessionUnitOptions(st,selected='',old=null){return [h('option',{value:'',selected:!selected},'本阶段 · 未指定素材'),...practiceSessionUnits(st).map(u=>h('option',{value:u.key,selected:u.key===selected},u.label)),...(selected&&!practiceSessionUnits(st).some(u=>u.key===selected)&&old?[h('option',{value:selected,selected:true},old.unitLabel+'（原记录素材）')]:[])];}
function updateSessionForm(form,changeStage=false){
  if(changeStage)form.elements.unitKey.replaceChildren(...sessionUnitOptions(stages.get(form.elements.stageId.value)));
  form.querySelector('.practice-audio-factor').hidden=form.elements.kind.value!=='audio';
  form.elements.minutes.max=form.elements.kind.value==='history'?600000:1440;
  form.querySelector('.practice-minutes-label').textContent=form.elements.kind.value==='history'?'已折算分钟':'实际分钟';
  form.querySelector('.practice-selected-material').textContent='记录到 '+form.elements.stageId.selectedOptions[0].textContent+' / '+(form.elements.unitKey.selectedOptions[0]?.textContent||'');
  const raw=Number(form.elements.minutes.value)||0,factor=form.elements.kind.value==='audio'?Number(form.elements.factor.value):1;
  form.querySelector('output').textContent='本次有效 '+Number((form.elements.qualified.checked?raw*factor:0).toFixed(1))+' 分钟';
}
function practiceSessionForm(){
  const m=S.modal,old=P.sessions(S.records).find(e=>e.id===m.id),stage=stages.get(old?.stageId||m.stageId),date=P.today();
  const materialType=practiceFindUnit(stage,m.unitKey)?.item.resource.type,initialKind=old?.kind||(materialType==='animation'?'animation':materialType==='song'?'audio':'reading');
  m.base??=JSON.stringify(S.records[m.id]||null);
  const form=h('form',{id:'practice-session-form',class:'practice-form',oninput:e=>{e.currentTarget.dataset.dirty='true';updateSessionForm(e.currentTarget);},onchange:e=>{e.currentTarget.dataset.dirty='true';updateSessionForm(e.currentTarget,e.target.name==='stageId');}},
    h('h2',{},old?'编辑时间记录':'记一次时间'),h('div',{class:'practice-form-grid'},
      h('label',{class:'form-row'},'日期',h('input',{name:'date',type:'date',value:old?.date||m.date||date,max:date,required:true})),
      h('label',{class:'form-row'},'阶段',h('select',{name:'stageId',required:true},routes.get('qing').stages.map(st=>h('option',{value:st.id,selected:stage.id===st.id},st.title)))),
      h('label',{class:'form-row'},'活动类型',h('select',{name:'kind'},Object.entries(P.KINDS).map(([id,label])=>h('option',{value:id,selected:initialKind===id},label)))),
      h('label',{class:'form-row'},h('span',{class:'practice-minutes-label'},'实际分钟'),h('input',{name:'minutes',type:'number',min:1,max:1440,step:1,value:old?.minutes??0,placeholder:'例如30',required:true}))),
    h('label',{class:'form-row'},'本次使用素材',h('select',{name:'unitKey'},sessionUnitOptions(stage,old?.unitKey||m.unitKey||'',old))),
    h('p',{class:'small-note practice-selected-material'}),
    h('label',{class:'form-row practice-audio-factor',hidden:old?.kind!=='audio'},'音频折算系数（按当前听力阶段确认）',h('select',{name:'factor'},window.ROADMAP_RAW.qing.timeAccounting.audioFactors.map(f=>h('option',{value:f.factor,selected:(old?.factor??0)===f.factor},f.level+' · ×'+f.factor)))),
    h('label',{class:'practice-qualified'},h('input',{name:'qualified',type:'checkbox',checked:old?.qualified??true}),'本次符合原文有效投入条件，计入有效时长'),
    h('p',{class:'small-note'},'同时听、看只记一次。难度超过能力2级及以上不计入；环境需相对安静。历史补录填已折算分钟，避免与明细重复。'),
    h('label',{class:'form-row'},'内容 / 读到哪里',h('textarea',{name:'content',maxlength:2000,rows:3,placeholder:'例如：读了第1–3本，或动画第5集。'},old?.content||'')),
    h('output',{class:'practice-effective','aria-live':'polite'}),h('p',{class:'form-error',id:'practice-error',role:'alert'}),
    h('div',{class:'form-actions'},old?btn('删除这条记录','practice-delete',{'data-id':m.id},'button practice-delete'):null,h('button',{type:'submit',class:'button primary'},'保存记录')));
  updateSessionForm(form);return form;
}
function savePracticeForm(form){
  try{
    const m=S.modal,f=new FormData(form);let key=m.id,value;
    if(m.base!==JSON.stringify(S.records[m.kind==='practice-note'?m.unitKey:key]||null))throw new Error('这条记录已在另一页面更新，请保留输入并重新核对。');
    if(m.kind==='practice-note'){key=m.unitKey;value=P.unitUpdate(String(f.get('status')),String(f.get('text')));}
    else {const stageId=String(f.get('stageId')),unitKey=String(f.get('unitKey')),unit=practiceFindUnit(stages.get(stageId),unitKey),old=P.sessions(S.records).find(e=>e.id===key);
      if(unitKey&&!unit&&!(old?.stageId===stageId&&old.unitKey===unitKey))throw new Error('请选择当前阶段的素材。');
      value=P.sessionRecord({version:1,routeId:'qing',stageId,date:String(f.get('date')),createdAt:old?.createdAt||new Date().toISOString(),kind:String(f.get('kind')),minutes:Number(f.get('minutes')),factor:Number(f.get('factor')),qualified:f.has('qualified'),unitKey,unitLabel:unitKey?(unit?.label||old?.unitLabel||''):'',content:String(f.get('content'))});
    }
    if(!savePracticeRecords({[key]:value}))return;
    if(m.kind==='practice-entry')S.practiceStages['qing:listening']=String(f.get('stageId'));
    form.dataset.dirty='false';closeModal();render();toast('已保存在本机，登录后沿用英语记录同步');
  }catch(error){form.querySelector('#practice-error').textContent=error.message;}
}
function libraryResources(){return renderValue('library-resources',()=>computeLibraryResources());}
function computeLibraryResources(){return C.resources.concat(LC.resources(S.records)).map(resource=>{
  if(!S.route||S.route==='all')return resource;
  const stageIds=libraryStageIds(),appearances=(resource.appearances||[]).filter(item=>item.routeId===S.route&&(!stageIds?.length||stageIds.includes(item.stageId)));
  const titles=[...new Set(appearances.map(item=>item.displayTitle||resource.title))];
  return titles.length===1&&titles[0]!==resource.title?{...resource,title:titles[0],aliases:[...(resource.aliases||[]),resource.title]}:resource;
});}
function libraryStageIds(){return renderValue('library-stage-ids',computeLibraryStageIds);}
function computeLibraryStageIds(){
  if(S.age==='all')return null;
  if(S.age==='current')return [...new Set(Object.values(rec().routeStages||{}).flatMap(id=>EnglishModel.libraryStageIds(C,id,S.libraryStageScope==='lower',S.profile)))];
  return S.age.startsWith('stage:')?EnglishModel.libraryStageIds(C,S.age.slice(6),S.libraryStageScope==='lower',S.profile):[];
}
function libraryStageScopeFilter(){
  if(S.age==='all')return null;
  const lower=S.libraryStageScope==='lower',label=lower?'包含更低':'当前阶段';
  return h('button',{id:'library-stage-scope',type:'button',class:'library-filter-button library-grouping-toggle library-stage-scope-toggle'+(lower?' active':''),title:label,'aria-label':'阶段范围：'+label,'aria-pressed':String(lower),onclick:()=>libraryFilterApply('libraryStageScope',lower?'current':'lower','library-stage-scope')},icon('layers'));
}
function libraryTopicSummary(state=S){return state.libraryTopic==='all'?null:h('p',{class:'library-topic-summary',role:'status'},h('span',{},'一级主题：'+TOPICS.label(state.libraryTopic)),h('span',{},'二级主题：'+(state.librarySubtopic==='all'?'全部':TOPICS.label(state.librarySubtopic))));}
function libraryStageFilter(){
  const selected=S.age==='all'?'所有阶段':S.age==='current'?'宝宝当前浏览起点':stages.get(S.age.slice(6))?.title||'所有阶段';
  const choices=h('div',{class:'library-filter-choices'},[['all','所有阶段'],['current','宝宝当前浏览起点']].map(([value,label])=>h('button',{type:'button','aria-pressed':String(S.age===value),onclick:()=>libraryFilterApply('age',value,'library-stage-toggle')},label)),
    ['xu','qing','low-age','banana'].filter(id=>S.route==='all'||S.route==='other'||S.route===id).map(id=>{
      const plan=EnglishModel.getRoutePlan(C,id,'listening',S.profile),primary=plan.stages,archived=[...(plan.legacyStageIds||[]),...(plan.supersededStageIds||[])],other=C.stages.filter(st=>st.routeId===id&&!primary.some(p=>p.id===st.id)&&!archived.includes(st.id));
      const choice=st=>h('button',{type:'button','aria-pressed':String(S.age==='stage:'+st.id),onclick:()=>libraryFilterApply('age','stage:'+st.id,'library-stage-toggle')},st.title);
      return h('div',{class:'library-stage-group'},h('strong',{},routes.get(id).name),primary.map(choice),other.length?h('details',{},h('summary',{},'其他资料阶段'),other.map(choice)):null);
    }));
  return libraryPopover('library-stage','按使用阶段筛选：'+selected,'阶段',choices,S.age!=='all');
}
function libraryTopicFilter(){return renderBatch(computeLibraryTopicFilter);}
function computeLibraryTopicFilter(){
  const helloFilters=libraryCollection==='all'&&helloLoader.ready?allHelloFilters(true):null;
  const available=filteredLibraryBooks({allSeries:true,ignoreTopic:true}).flatMap(book=>LB.topicIds(book,BOOKS)).concat(helloFilters?window.EnglishHello.availableTopics(window.ROADMAP_RAW.helloReading,helloFilters):[]);
  const picker=topicUI.picker({id:'library-topic',available,topic:S.libraryTopic,subtopic:S.librarySubtopic,custom:LB.topics(BOOKS,LC.resources(S.records)).filter(t=>!TOPICS.node(t.id)),onchange:(topic,subtopic)=>{
    S.libraryTopic=topic;S.librarySubtopic=subtopic;S.libraryBookMode=topic!=='all';
    if(topic==='all'){S.librarySeries='all';S.librarySeriesScroll=0;}
    document.querySelector('.library-results')?.replaceWith(libraryResults());
    const trigger=document.getElementById('library-topic-toggle'),title='按主题筛选：'+((topic==='all'?'全部主题':TOPICS.label(subtopic!=='all'?subtopic:topic)));
    trigger?.classList.toggle('active',topic!=='all');updatePopoverLabel('library-topic',title);
  }});
  const normalized=picker.sync(S.libraryTopic,S.librarySubtopic);S.libraryTopic=normalized.topic;S.librarySubtopic=normalized.subtopic;
  const label=(S.libraryTopic==='all'?'全部主题':TOPICS.label(S.librarySubtopic!=='all'?S.librarySubtopic:S.libraryTopic));
  return libraryPopover('library-topic','按主题筛选：'+label,'主题',picker.element,S.libraryTopic!=='all');
}
function refreshLibraryTopicResults(){
  document.getElementById('library-topic-toggle')?.closest('.library-filter-control')?.replaceWith(libraryTopicFilter());
  document.querySelector('.library-results')?.replaceWith(libraryResults());
}
function bookTopicStatus(book){const status=window.ROADMAP_RAW.topicTaxonomy.bookOverrides[book.id]?.status;return status&&status!=='pending'?status:book.topicStatus;}
function bookTopicFallbackLabel(book){return window.ROADMAP_RAW.topicTaxonomy.bookOverrides[book.id]?.subtopicStatus==='title-fallback'?'二级主题按书名':bookTopicStatus(book)==='title-fallback'?'书名兜底':'';}
function bookTopicLabel(book){
  return book.custom?'个人分类':({'content-verified':'内容简介已核对','classification-verified':'分类图已核对','description-derived':'按内容简介归类','title-fallback':'仅按书名兜底'})[bookTopicStatus(book)]||'内容主题待核对';
}
function bookSourceBlock(id){
  const source=BOOKS.sources.find(s=>s.id===id);if(!source)return null;
  return h('div',{class:'book-source'},source.url?h('a',{href:source.url,target:'_blank',rel:'noopener noreferrer'},source.title+' ↗'):source.file?h('a',{href:asset(source.file),download:source.title},source.title+' ↓'):h('span',{},source.title),
    h('p',{class:'small-note'},[source.author||source.provider,source.publishedAt,source.note||source.summary].filter(Boolean).join(' · ')),
    source.images?.length?h('div',{class:'links-inline'},source.images.map(image=>btn([icon('source'),image.caption||'原图 '+image.page],'preview',{'data-source':id,'data-page':image.page,'aria-label':source.title+' · '+(image.caption||'原图 '+image.page)},'text-link'))):null);
}
function bookCoverage(){
  const series=new Set(BOOKS.books.map(b=>b.resourceId)),counts={};for(const book of BOOKS.books){const status=bookTopicStatus(book)||'pending';counts[status]=(counts[status]||0)+1;}
  return h('details',{class:'book-coverage'},h('summary',{},'已收录 '+BOOKS.books.length+' 条分版本书目 · 核对范围'),h('p',{},'覆盖 '+series.size+' 个套系的部分版本。内容核对 '+(counts['content-verified']||0)+' 条，分类图核对 '+(counts['classification-verified']||0)+' 条，按简介归类 '+(counts['description-derived']||0)+' 条，标题兜底 '+(counts['title-fallback']||0)+' 条，待归类 '+(counts.pending||0)+' 条。目录收录数不等于套系总量，不同版本也不代表不同故事。'),
    h('p',{},'优先依据明确版本分类表、正文与内容简介归类，缺少内容时按标题兜底并标示。句型仅采用已查到的原表或正文，主题不用于推断作者阶段。'),
    h('details',{},h('summary',{},'尚待补充的书籍套系 · '+BOOKS.coverage.filter(c=>c.status==='pending').length),h('div',{class:'book-pending-list'},BOOKS.coverage.filter(c=>c.status==='pending').map(c=>btn(c.title,'resource',{'data-id':c.resourceId},'text-link')))));
}
function libraryQuery(){return libraryCollection==='routes'?S.libraryRouteSearch||'':S.search;}
function libraryCollectionResources(){return libraryResources().filter(resource=>libraryCollection!=='routes'||resource.appearances?.length);}
function libraryBooks(){return LB.entries(BOOKS,libraryResources(),EnglishModel,window.ROADMAP_RAW.resourceVolumes);}
function libraryTopicEntries(){return renderValue('library-entries:'+libraryCollection+':'+libraryGrouping(),()=>{const entries=LB.materialEntries(BOOKS,libraryCollectionResources(),EnglishModel,window.ROADMAP_RAW.resourceVolumes).concat(libraryCollection==='all'&&englishOwnerAuthenticated&&S.route==='all'&&S.age==='all'&&!S.sharedOnly?shelfSearchEntries():[]);if(libraryGrouping()!=='books')return entries;const seen=new Set();return entries.filter(book=>{if(seen.has(book.id))return false;seen.add(book.id);return true;});});}
function libraryResultRow(entry){
  if(entry.privateShelf)return shelfBookCard(entry);
  if(entry.entryKind!=='resource')return bookRow(entry);
  const card=libraryCard(entry.resource),body=card.querySelector('.resource-body');
  if(entry.resourceTopicFallback&&S.libraryTopic!=='all')body.append(h('p',{class:'small-note'},'系列涉及此主题，具体单册待对应。'));
  body.append(h('div',{class:'library-book-topics'},topicUI.tags(LB.topicIds(entry,BOOKS)),TOPICS.entryEvidence('resource',entry.resource).status==='title-fallback'?h('span',{class:'small-note'},'标题兜底'):null));
  const guide=studyGuideInfo(entry.resource,{domain:'resource',compact:true});if(guide)body.append(guide);
  return card;
}
function libraryBookCover(book){
  return materialLibrary.bookCover({src:book.cover?asset(book.cover):null,title:book.title,caption:book.coverSource?.kind==='official-book-resource-card'?'单册配图':'单册封面',readCount:book.id?BP.bookState(S.records,book.id,BOOKS,window.ROADMAP_RAW.resourceVolumes).readCount:0});
}
function bookRow(book,{detail=false}={}){
  const resource=book.resource,topicIds=LB.topicIds(book,BOOKS);
  const destinations=[...new Map(book.appearances.map(a=>[a.stageId,a])).values()];
  return h('article',{class:'library-book-row'},libraryBookCover(book),h('div',{class:'library-book-body'},h('div',{class:'library-book-title'},materialUI.name(book.title,false,{tag:'strong',className:'library-book-name',role:detail?null:EnglishModel.libraryMaterialRole(C,book,{route:S.route,stageIds:libraryStageIds()})}),h('span',{class:'library-book-actions'},bookVideoButton(book),book.custom?null:bookCompletionControl(book,(detail?'detail-book-':'catalog-book-')+book.id),btn(icon('info'),book.custom?'custom-book-edit':'library-book',{'data-id':book.custom?resource.id:book.id,title:'版本、目录与主题依据','aria-label':book.title+'的版本、目录与主题依据'},'icon-button'))),
    h('div',{class:'library-book-context'},h('span',{},(book.seriesTitle||resource.title)+(book.level?' · '+book.level:'')),h('span',{},book.edition)),
    h('div',{class:'library-book-topics'},topicIds.length?topicUI.tags(topicIds):h('span',{class:'small-note'},'主题待核对'),bookTopicFallbackLabel(book)?h('span',{class:'small-note'},bookTopicFallbackLabel(book)):null),!detail?studyGuideInfo(book,{showOriginal:false}):null,
    detail&&destinations.length?h('details',{class:'library-book-stages',open:libraryUsageFolds.get(book.id)??false,ontoggle:e=>{if(e.target===e.currentTarget&&e.currentTarget.isConnected){libraryUsageFolds.set(book.id,e.currentTarget.open);}}},h('summary',{},book.custom?'个人阶段参考':book.unleveledSeries?'套系使用阶段参考 · '+destinations.length:'路线使用阶段 · '+destinations.length),destinations.map(a=>btn((routes.get(a.routeId)?.name||'')+' · '+(stages.get(a.stageId)?.title||a.stageId),'stage',{'data-id':a.stageId},'text-link')),book.custom?h('p',{class:'small-note'},'个人选用，不代表作者书单。'):null):null));
}
function filteredLibraryBooks({allSeries=false,ignoreTopic=false}={}){return EnglishModel.sortLibraryMaterials(C,LB.filter(libraryTopicEntries(),BOOKS,{route:S.route,stageIds:libraryStageIds(),includeTopicReferences:ignoreTopic,topic:ignoreTopic?'all':S.libraryTopic,subtopic:ignoreTopic?'all':S.librarySubtopic,series:allSeries||ignoreTopic||S.libraryTopic==='all'?'all':S.librarySeries,query:libraryQuery(),queryScope:libraryGrouping()==='books'?'book':'series',type:S.type,sharedOnly:S.sharedOnly}).filter(b=>S.materialStatus==='all'||(b.privateShelf?shelfBookStatus(b):resourceProgress(byId.get(b.resourceId)).status)===S.materialStatus),{route:S.route,stageIds:libraryStageIds(),typeFirst:true});}
function librarySeriesTabs(groups,total,{state=S,prefix='library',refresh=()=>{document.querySelector('.library-results')?.replaceWith(libraryBookResults());}}={}){
  const options=[{id:'all',label:'全部',count:total},...groups];
  function select(index){
    state.librarySeriesScroll=document.querySelector('.library-series-tabs')?.scrollLeft||0;
    state.librarySeries=options[index].id;
    refresh();
    const tabs=document.querySelector('.library-series-tabs');if(tabs)tabs.scrollLeft=state.librarySeriesScroll;
    document.getElementById(prefix+'-series-tab-'+index)?.focus({preventScroll:true});
  }
  const tabs=h('div',{class:'library-series-tabs',role:'tablist','aria-label':'按套系筛选书目',onscroll:e=>{if(e.currentTarget.isConnected)state.librarySeriesScroll=e.currentTarget.scrollLeft;}},options.map((group,index)=>h('button',{
    id:prefix+'-series-tab-'+index,type:'button',role:'tab','aria-selected':String(state.librarySeries===group.id),'aria-controls':prefix+'-topic-books',
    tabindex:state.librarySeries===group.id?0:-1,onclick:()=>select(index),onkeydown:e=>{
      const next=e.key==='ArrowRight'?(index+1)%options.length:e.key==='ArrowLeft'?(index-1+options.length)%options.length:e.key==='Home'?0:e.key==='End'?options.length-1:null;
      if(next!==null){e.preventDefault();select(next);const button=document.getElementById(prefix+'-series-tab-'+next);button?.scrollIntoView({block:'nearest',inline:'nearest'});if(button)state.librarySeriesScroll=button.parentElement.scrollLeft;}
    }},group.label,h('small',{},group.count))));
  requestAnimationFrame(()=>{if(tabs.isConnected){tabs.scrollLeft=state.librarySeriesScroll;const selected=tabs.querySelector('[aria-selected="true"]');if(selected&&(selected.offsetLeft<tabs.scrollLeft||selected.offsetLeft+selected.offsetWidth>tabs.scrollLeft+tabs.clientWidth))tabs.scrollLeft=selected.offsetLeft;}});return tabs;
}
function libraryBookResults(options={}){return renderBatch(()=>computeLibraryBookResults(options));}
function computeLibraryBookResults({search=false}={}){
  const grouped=libraryGrouping()==='series',matching=filteredLibraryBooks({allSeries:true}),groups=LB.seriesGroups(matching,BOOKS),hasTopic=S.libraryTopic!=='all',showSeries=hasTopic||!grouped;
  if(!showSeries||S.librarySeries!=='all'&&!groups.some(group=>group.id===S.librarySeries)){S.librarySeries='all';S.librarySeriesScroll=0;}
  const matched=LB.filter(matching,BOOKS,{series:S.librarySeries});
  const result=grouped?LB.displayGroups(matched):matched;
  const renderEntry=entry=>grouped?(entry.privateShelf?shelfSeriesCard([...shelfGroups(),...shelfBooklists()].find(group=>group.id===entry.id)):libraryCard(entry.resource)):libraryResultRow(entry);
  const key=JSON.stringify(['books',libraryCollection,libraryGrouping(),S.libraryTopic,S.librarySubtopic,S.librarySeries,S.route,S.age,S.libraryStageScope,S.type,libraryQuery(),S.sharedOnly,S.materialStatus]);if(key!==S.libraryKey){S.libraryKey=key;S.libraryLimit=18;}
  const bookList=h('div',{class:grouped?'resource-grid library-grid'+(S.libraryLayout==='covers'?' library-cover-grid':''):'library-book-list'+(S.libraryLayout==='covers'?' library-book-cover-grid library-cover-grid':'')});
  const visible=result.slice(0,S.libraryLimit);
  const stage=S.age.startsWith('stage:')?stages.get(S.age.slice(6))?.title:S.age==='current'?'宝宝当前浏览起点':'';
  return h('div',{class:'library-results'},libraryCollection==='all'&&!englishOwnerAuthenticated?ownerAuthNotice('当前搜索公共素材（含路线、Hello、廖彩杏）；登录本人 GitHub 后纳入“其他”私人书架。'):null,libraryTopicSummary(),showSeries?librarySeriesTabs(groups,matching.length):null,h('div',{class:'library-results-head'},h('p',{class:'result-count',role:'status'},[libraryCollection==='all'?'全部素材':'路线素材',stage,stage&&S.libraryStageScope==='lower'?'含更低阶段':'','匹配 '+result.length+(grouped?' 个套系／素材':' 条书目／素材')+' · 分类型从易到难'].filter(Boolean).join(' · ')),libraryLayoutToggle()),
    h('div',{id:'library-topic-books',role:showSeries?'tabpanel':null,'aria-labelledby':showSeries?'library-series-tab-'+(S.librarySeries==='all'?0:groups.findIndex(group=>group.id===S.librarySeries)+1):null},
    result.length?(bookList.append(...visible.map(renderEntry)),bookList):h('div',{class:'empty'},h('p',{},search?'没有匹配的单册；可调整关键词或切换套系模式。':'当前书目及素材中没有匹配结果，可清除条件或返回套系浏览。'),btn('清除筛选','clear-filters',{},'button soft')),
    automaticListTail({total:result.length,limit:S.libraryLimit,step:18,load:(from,to)=>{S.libraryLimit=to;bookList.append(...result.slice(from,to).map(renderEntry));}})),search&&!hasTopic?librarySearchMaterials(matching):null,libraryCollection==='all'?allHelloResults():null);
}
function librarySeriesCount(resource){
  const volumes=window.ROADMAP_RAW.resourceVolumes,entry=EnglishModel.publicationEntry(volumes,resource.id);
  const selections=resourceRouteEntries(resource.id).flatMap(row=>{
    const units=row.materialUnit.children||[row.materialUnit];
    if(!units.some(u=>u.editionId||practiceBookScope(u)?.automaticDefault||P.unitBooks(practiceRawRecord(u))?.mode==='count'&&P.unitBooks(practiceRawRecord(u)).total!==null))return [];
    const parts=units.flatMap(u=>{
      const scope=practiceBookScope(u);if(!scope)return [];
      const sourceScope=entry?.scopes.find(s=>s.id===u.publicationScopeId),source=sourceScope?.parts.find(p=>p.label===scope.label);
      const components=source?[source]:scope.parts?.length?scope.parts:[{label:scope.label,count:scope.total}];
      return components.map(part=>({...part,edition:scope.edition,unit:scope.unit||practiceQuantityUnit(u),group:part.group||sourceScope?.displayGroup||''}));
    });
    return parts.length?[{routeId:row.routeId,stageId:row.stage.id,parts}]:[];
  });
  return LB.seriesCount(BOOKS,resource,EnglishModel,volumes,{route:S.route,stageIds:libraryStageIds(),selections});
}
function librarySeriesCountSummary(resource,count){
  const stage=S.age.startsWith('stage:')?stages.get(S.age.slice(6))?.title:S.age==='current'?'宝宝当前浏览起点':'全部阶段';
  const route=S.route==='all'?'全部路线':routes.get(S.route)?.name||'其他';
  return h('section',{class:'library-count-summary'},h('p',{class:'small-note'},count.contextLabel||route+' · '+stage),
    count.parts.some(p=>p.source==='selection')?h('p',{class:'small-note'},'当前路线采用进度页实际选用版本，与该页选版同步。'):null,
    publicationReference(resource.id,count,true)||h('p',{},'本套系的版本与各级数量尚未取得明确资料。'),
    count.unknown.length?h('details',{class:'practice-book-sources'},h('summary',{},'路线引用中的未定范围 · '+count.unknown.length),h('p',{class:'small-note'},count.unknown.join('、'))):null);
}
function resourceBookCatalog(resource,expanded=false,scopeCount){
  const quantity=scopeCount||(resource.liaoBookId?{total:1,unit:'本'}:librarySeriesCount(resource));
  const title='册数信息'+(quantity.total?' · '+quantity.total+quantity.unit:'');
  const body=resource.liaoBookId?h('p',{class:'small-note'},'廖彩杏图示书单中的单本作品；图示与52周表分别保留，收录不代表资料齐全，目录核对见书单详情。'):librarySeriesCountSummary(resource,quantity);
  return expanded?h('div',{},h('h2',{},resource.title+' · '+title),body):readingFold('resource-books-'+resource.id,title,body,false,'series-evidence resource-book-catalog');
}
function studyGuideInfo(book,{showPatterns=true,showOriginal=true,domain='book',compact=false}={}){
  const guide=book.studyGuide,patterns=TOPICS.patterns(domain,book).map(item=>item.text);
  if(!(showOriginal&&guide)&&!(showPatterns&&patterns.length))return null;
  const original=[...new Set((guide?.themes||[]).map(item=>item.primary+(item.secondary&&item.secondary!==item.primary?' / '+item.secondary:'')))];
  const patternContent=showPatterns&&patterns.length?h('span',{class:'reading-book-patterns'},'句型：'+patterns.join('；')):null;
  return h('span',{class:'book-study-guide'},showOriginal&&guide?h('span',{class:'small-note'},'原表 #'+guide.number+' · '+original.join('、')):null,
    compact&&patterns.length>3?h('details',{class:'topic-patterns-summary'},h('summary',{},'句型 · '+patterns.length+'条'),patternContent):patternContent);
}
function seriesGuideSources(resourceId){
  const sources=BOOKS.sources.filter(source=>source.resourceId===resourceId&&source.kind==='user-provided-spreadsheet');
  if(!sources.length)return null;
  const link=source=>h('a',{href:asset(source.file),class:'library-filter-button','aria-label':'查看原始表格：'+source.title,title:source.title},icon('references'));
  return sources.length===1?link(sources[0]):libraryPopover('series-guide-sources-'+resourceId,'选择原始表格',icon('references'),h('div',{class:'links-inline'},sources.map(link)));
}
function seriesTopicBrowser(resourceId,books,renderBooks,{editions=false,toolbarStart=null}={}){
  const hasTopics=books.some(book=>TOPICS.entryTopics('book',book).length);
  const m=S.modal,key=editions?'catalogBrowser':'readingBrowser';
  m[key]??={topic:'all',subtopic:'all',edition:'all',limit:24};
  const state=m[key],content=h('div',{}),summary=h('p',{class:'small-note','aria-live':'polite'});
  const more=h('div',{});
  const picker=topicUI.picker({id:'series-topic-'+resourceId,compact:true,available:books.flatMap(book=>TOPICS.entryTopics('book',book)),topic:state.topic,subtopic:state.subtopic,onchange:(topic,subtopic)=>{
    state.topic=topic;state.subtopic=subtopic;state.limit=24;update();
  }});
  const versions=[...new Set(books.map(book=>book.edition))];
  const editionSelect=editions&&versions.length>1?h('label',{class:'form-row'},'目录版本',h('select',{'aria-label':'系列目录版本',value:state.edition,onchange:e=>{state.edition=e.currentTarget.value;state.limit=24;update();}},
    h('option',{value:'all',selected:state.edition==='all'},'全部版本'),versions.map(edition=>h('option',{value:edition,selected:state.edition===edition},edition)))):null;
  function update(append=false){return renderBatch(()=>updateContent(append));}
  function updateContent(append=false){
    const scoped=books.filter(book=>state.edition==='all'||book.edition===state.edition);
    Object.assign(state,picker.sync(state.topic,state.subtopic,scoped.flatMap(book=>TOPICS.entryTopics('book',book))));
    const selected=LB.seriesFilter(books,state),visible=selected.slice(0,state.limit);
    summary.textContent='显示 '+visible.length+'/'+selected.length;
    summary.title='已显示 '+visible.length+'/'+selected.length+' 本';
    summary.setAttribute('aria-label',summary.title);
    const start=append?content.firstElementChild?.children.length||0:0;
    const next=selected.length?renderBooks(visible,start):h('p',{class:'empty'},'此范围内没有匹配的书目，可以切换主题或版本。');
    if(append&&content.firstElementChild)content.firstElementChild.append(...next.children);else content.replaceChildren(next);
    more.replaceChildren(window.EnglishAutomaticList.create({hasMore:selected.length>state.limit,load:()=>{state.limit+=24;update(true);}}));
  }
  update();
  return h('section',{class:'series-topic-browser'},editionSelect,h('div',{class:'series-topic-toolbar'},toolbarStart,hasTopics?picker.element:null,seriesGuideSources(resourceId),filterResetControl('series-reset-'+resourceId,()=>{Object.assign(state,{topic:'all',subtopic:'all',edition:'all',limit:24});if(editionSelect)editionSelect.querySelector('select').value='all';update();}),summary),content,more);
}
function resourceSeriesBooks(resourceId,unit=null){
  const all=libraryBooks().filter(book=>book.resourceIds.includes(resourceId));
  const books=unit?LB.referenceBooks(all,unit.item.resource,EnglishModel,unit.partLevel?[{level:unit.partLevel.label}]:unit.item.materials):all;
  if(!books.length)return null;
  const m=S.modal,levels=[...new Set(books.map(book=>book.level).filter(Boolean))];
  m.referenceLevel??='all';
  if(m.referenceLevel!=='all'&&!levels.includes(m.referenceLevel))m.referenceLevel='all';
  const selected=m.referenceLevel!=='all'?books.filter(book=>book.level===m.referenceLevel):books;
  return h('section',{class:'detail-section'+(unit?' reading-reference-books':'')},h('h3',{},unit?unit.label+' · 参考书目':'逐本书目与主题'),
    unit?h('p',{class:'small-note'},'以下为对应级别的已收录参考目录，尚未逐本核定本阶段的版次及选读范围；已读勾选与素材图鉴共用，不以整级书目计算本阶段总量。'):null,
    levels.length>1?h('div',{class:'reading-plan-filters',role:'group','aria-label':unit?'参考目录级别':'书目级别'},[{id:'all',label:'全部'},...levels.map(level=>({id:level,label:level.toUpperCase()}))].map(level=>h('button',{type:'button',id:'reference-level-'+level.id,'aria-pressed':String(m.referenceLevel===level.id),onclick:()=>{m.referenceLevel=level.id;delete m.catalogBrowser;refreshReadingPlan('reference-level-'+level.id);}},level.label))):null,
    seriesTopicBrowser(resourceId,selected,(visible,start=0)=>h('div',{class:'library-book-list'},visible.slice(start).map(bookRow)),{editions:true}));
}
function libraryBookDetail(id){
  const book=libraryBooks().find(b=>b.id===id);if(!book)return h('p',{},'未找到这本书。');
  const row=bookRow(book,{detail:true});row.querySelector('[data-action="library-book"]')?.remove();
  return h('div',{},row,bookVideoEntry(book).plan?.mediaSources?.length&&!bookVideoEntry(book).video?h('p',{class:'small-note'},'本次分享未收录这册完整版视频。'):null,studyGuideInfo(book),h('p',{},bookTopicLabel(book)),h('p',{},book.topicBasis||BOOKS.topicNote),topicUI.evidence('book',book),
    (book.topicEvidence||[]).map(evidence=>h('section',{class:'book-topic-evidence'},h('p',{},evidence.summary),evidence.originalTopic?h('p',{class:'small-note'},'原分类：'+evidence.originalTopic):null,h('p',{class:'small-note'},evidence.locator||''),bookSourceBlock(evidence.sourceId))),
    book.learningFocus?h('details',{},h('summary',{},'原表学习重点（与内容主题分开）'),h('p',{},book.learningFocus.originalTopic||''),h('p',{class:'small-note'},'原表句型：'+book.learningFocus.sentencePattern+'；仅供原图核对，不作为英语示范。')):null,
    book.chapters?.length?h('details',{},h('summary',{},'分篇内容'),book.chapters.map(chapter=>h('p',{},chapter.title+' · '+TOPICS.labels(TOPICS.entryTopics('book',chapter)).join('、')))):null,book.catalogNote?h('p',{class:'small-note'},book.catalogNote+(book.sourceTitle?' 目录原名：'+book.sourceTitle:'')):null,
    book.coverSource?h('p',{class:'small-note'},book.coverSource.sourceUrl?h('a',{href:book.coverSource.sourceUrl,target:'_blank',rel:'noopener noreferrer'},'单册图片出处 · '+book.coverSource.provider+' ↗'):h('span',{},'单册图片 · '+(book.coverSource.provider||'原书封面页')),'；'+(typeof book.coverSource.evidence==='string'?book.coverSource.evidence:book.coverSource.note||'同名读物图片，装帧与套装版本以手头资料为准。'),book.coverSource.checkedAt?' 核对：'+book.coverSource.checkedAt:null):h('p',{class:'small-note'},'单册图片待补。'),
    book.unleveledSeries&&book.appearances.length?h('p',{class:'small-note'},'原路线按套系选用，未逐本指定难度；阶段筛选保留套系使用参考，不表示每本书难度完全相同。'):null,
    book.editionMatch==='reference-only'?h('p',{class:'small-note'},'这份目录的版本或选读范围未与作者原阶段逐本确认，暂不推定单本阶段。'):null,
    h('h3',{},'书目与主题来源'),(book.sourceIds||[]).filter(id=>!(book.topicEvidence||[]).some(e=>e.sourceId===id)).map(bookSourceBlock),
    h('p',{class:'small-note'},'目录核对：'+BOOKS.checkedAt),btn('查看本套级别与册数','resource-books',{'data-id':book.resourceId},'text-link'));
}
function filteredResources(){const applicable=r=>(r.custom?r.stageRefs:r.appearances).filter(a=>['all','other'].includes(S.route)||a.routeId===S.route);let rr=libraryCollectionResources().filter(r=>(S.type==='all'||r.type===S.type)&&(S.route==='all'||(S.route==='other'?r.custom:r.appearances.some(a=>a.routeId===S.route)))&&(!S.sharedOnly||sharedRoutes(r).length>1)&&(S.materialStatus==='all'||resourceProgress(r).status===S.materialStatus));const q=libraryQuery().trim().toLowerCase();if(q)rr=rr.filter(r=>(r.title+' '+(r.aliases||[]).join(' ')+' '+r.levels.join(' ')+' '+r.appearances.map(a=>a.original||'').join(' ')+' '+(r.topics||[]).join(' ')+' '+TOPICS.labels(TOPICS.expand(TOPICS.entryTopics('resource',r))).join(' ')+' '+(r.text||'')+' '+(songResourceIds.has(r.id)?'SSS Super Simple Songs 3S '+SSS.songs.map(s=>s.title).join(' '):'')).toLowerCase().includes(q));if(S.age==='current'||S.age.startsWith('stage:')){const ids=new Set(libraryStageIds());rr=rr.filter(r=>applicable(r).some(a=>ids.has(a.stageId)));}else if(S.age!=='all'){const route=routes.get('banana');const found=route?.stages.filter(st=>(st.schedules||[]).some(sc=>String(sc.ageGroup||'').includes(S.age)))||[];const ids=new Set(found.map(x=>x.id));rr=rr.filter(r=>applicable(r).some(a=>ids.has(a.stageId)));}return EnglishModel.sortLibraryMaterials(C,rr,{route:S.route,stageIds:libraryStageIds(),typeFirst:true});}
function priceAmount(quote){return '¥'+quote.min+(quote.max!==quote.min?'–'+quote.max:'')+quote.unit;}
function priceGroups(resource){
  const groups=new Map();
  for(const quote of resource.referencePrices){const key=JSON.stringify([quote.label,quote.min,quote.max,quote.unit,quote.edition]);if(!groups.has(key))groups.set(key,{quote,evidence:[]});groups.get(key).evidence.push(quote);}
  return [...groups.values()];
}
function priceReference(resource){
  const groups=priceGroups(resource);if(!groups.length)return null;
  return h('details',{class:'price-reference'},h('summary',{},'历史好价参考 · '+groups.length+'条'),
    h('ul',{class:'price-quotes'},groups.map(({quote})=>h('li',{},
      h('div',{class:'price-quote-heading'},h('span',{class:'price-quote-label'},quote.label||resource.title),h('span',{class:'price-amount'},priceAmount(quote))),
      quote.edition?h('p',{class:'small-note'},quote.edition):null,quote.note?h('p',{class:'small-note'},quote.note):null))));
}

function libraryReferenceCount(count,personal=false){
  const label=count+(personal?' 处个人阶段参考':' 处阶段引用');
  return h('span',{class:'library-reference-count',role:'img','aria-label':label,title:label},icon('references'),h('span',{'aria-hidden':'true'},count));
}
function customLibraryCard(r){
  // @CfSecAICode 遵循消费金融安全编码 FE-XSS-001 规范: 个人标题、主题和备注只经h的文本节点输出。
  const editAttrs={'data-id':r.id},refs=r.stageRefs.filter(ref=>stages.has(ref.stageId));
  return h('article',{class:'resource-card library-card custom-library-card'},h('div',{class:'resource-body'},
    h('div',{class:'library-card-head'},btn(familyCover(r),'custom-book-edit',{id:'library-cover-'+r.id,...editAttrs,'aria-label':'编辑'+r.title+'个人素材','aria-haspopup':'dialog',title:'编辑个人素材'},'card-view-btn library-card-cover'),h('div',{class:'library-card-heading'},
      h('div',{class:'resource-title'},btn(h('h3',{},r.title),'custom-book-edit',{id:'library-title-'+r.id,...editAttrs,'aria-label':'编辑'+r.title,'aria-haspopup':'dialog',title:'编辑个人素材'},'card-view-btn')))),
    h('div',{class:'library-card-tools'},libraryReferenceCount(refs.length,true),resourceStatusControl(r,false,true))));
}
function customBookForm(){
  const m=S.modal,record=S.records[m.id],saved=LC.decode(record);
  if(!saved)return h('p',{},'未找到这份个人素材。');
  m.base??=JSON.stringify(record||null);
  if(saved?.deleted)return h('p',{},'这份个人素材已删除。');
  const stageOptions=['xu','qing','low-age','banana'].flatMap(routeId=>C.stages.filter(st=>st.routeId===routeId));
  const selected=saved?.stageRefs?.[0]?.stageId||'';
  const stageLabel=h('p',{class:'small-note custom-book-stage-text'},selected&&stages.has(selected)?routes.get(stages.get(selected).routeId).name+' · '+stages.get(selected).title:'');
  const topicRows=h('div',{class:'custom-topic-rows'});
  const topicRow=value=>h('div',{class:'custom-topic-row'},h('input',{name:'topic',value,list:'custom-book-topic-options',maxlength:30,'aria-label':'素材主题',placeholder:'例如：身体、交通、动物'}),h('button',{type:'button',class:'icon-button','aria-label':'删除这个主题',onclick:e=>{e.currentTarget.parentElement.remove();form.dataset.dirty='true';}},'−'));
  topicRows.append(...(saved?.topics?.length?saved.topics:['']).map(topicRow));
  const error=()=>{if(m.base!==JSON.stringify(S.records[m.id]||null))throw new Error('这份素材已在其他页面更新，输入已保留，请关闭后重新核对。');};
  const finish=()=>{form.dataset.dirty='false';closeModal();render();(document.getElementById('library-title-'+m.id)||document.getElementById('library-route-toggle'))?.focus({preventScroll:true});};
  const form=h('form',{id:'custom-book-form',class:'practice-form custom-book-form',oninput:e=>e.currentTarget.dataset.dirty='true',onchange:e=>e.currentTarget.dataset.dirty='true',onsubmit:e=>{
    e.preventDefault();try{error();const data=new FormData(form),stage=stages.get(data.get('stage'));
      const changes=LC.save(S.records,m.id.slice(LC.KEY.length),{title:data.get('title'),type:data.get('type'),topics:data.getAll('topic'),text:data.get('text'),stageRefs:stage?[{routeId:stage.routeId,stageId:stage.id}]:[]},C.stages);
      if(!savePracticeRecords(changes))return;
      finish();toast('个人素材已保存');
    }catch(error){form.querySelector('.form-error').textContent=error.message;}
  }},h('h2',{},'编辑个人素材'),
    h('label',{class:'form-row'},'素材名称',h('input',{name:'title',value:saved?.title||'',required:true,maxlength:160,placeholder:'绘本、分级或其他素材名称'})),
    h('div',{class:'practice-form-grid'},h('label',{class:'form-row'},'类型',h('select',{name:'type'},Object.entries(TYPES).map(([value,label])=>h('option',{value,selected:value===(saved?.type||'book')},label)))),
      h('p',{class:'small-note'},'完成数量通过素材卡片的进度标记录，状态自动计算。')),
    h('fieldset',{class:'form-row custom-book-topics'},h('legend',{},'主题（可选）'),h('datalist',{id:'custom-book-topic-options'},TOPICS.roots().flatMap(t=>[t,...TOPICS.children(t.id)]).map(t=>h('option',{value:t.label}))),topicRows,h('button',{type:'button',class:'text-link',onclick:()=>{topicRows.append(topicRow(''));form.dataset.dirty='true';topicRows.lastElementChild.querySelector('input').focus();}},'＋ 添加主题')),
    h('label',{class:'form-row'},'个人阶段参考（可选）',h('select',{name:'stage',onchange:e=>{const st=stages.get(e.currentTarget.value);stageLabel.textContent=st?routes.get(st.routeId).name+' · '+st.title:'';}},h('option',{value:'',selected:!selected},'不指定阶段'),stageOptions.map(st=>h('option',{value:st.id,selected:st.id===selected},routes.get(st.routeId).name+' · '+st.title))),stageLabel),
    h('label',{class:'form-row'},'备注（可选）',h('textarea',{name:'text',maxlength:2500,rows:2,placeholder:'例如：手头版本、孩子感兴趣的内容'},saved?.text||'')),
    h('p',{class:'form-error',role:'alert'}),h('div',{class:'form-actions'},h('button',{type:'button',class:'button practice-delete',onclick:()=>{
      try{error();if(!window.confirm('删除这份个人素材？'))return;if(savePracticeRecords(LC.remove(S.records,m.id))){finish();toast('个人素材已删除');}}catch(error){form.querySelector('.form-error').textContent=error.message;}
    }},'删除素材'),h('button',{type:'submit',class:'button primary'},'保存修改')));
  return form;
}
const materialLibrary=window.XiaoyaMaterialLibrary.create({h,icon});
function libraryCard(r){
  if(r.custom)return customLibraryCard(r);
  const title=materialUI.name(r.title,sharedRoutes(r).length>1,{className:'library-series-name',role:EnglishModel.libraryMaterialRole(C,r,{route:S.route,stageIds:libraryStageIds()})});
  return materialLibrary.card({attrs:{class:sharedRoutes(r).length>1?'shared':''},
    cover:btn(familyCover(r),'resource',{id:'library-cover-'+r.id,'data-id':r.id,'aria-label':'查看'+r.title,'aria-haspopup':'dialog',title:'查看完整详情'},'card-view-btn library-card-cover'),
    title:h('div',{class:'resource-title'},h('h3',{class:'library-series-heading'},h('a',{href:'#library',class:'card-view-btn','data-action':'resource',id:'library-title-'+r.id,'data-id':r.id,'aria-label':r.title+'完整详情','aria-haspopup':'dialog',title:'查看完整详情'},title))),
    tools:[r.liaoBookId?h('span',{class:'small-note'},'廖彩杏书单'):libraryReferenceCount(r.appearances.length),resourceStatusControl(r,false,true),
      songResourceIds.has(r.id)?btn(icon('music'),'sss-songs',{id:'library-songs-'+r.id,'data-id':r.id,'aria-label':r.title+'分类歌单',title:'分类歌单'},'icon-button library-song-link'):null]});
}
function updatePopoverLabel(id,label){
  const trigger=document.getElementById(id+'-toggle'),panel=document.getElementById(id);
  trigger?.setAttribute('aria-label',label);if(trigger)trigger.title=label;
  panel?.setAttribute('aria-label',label);
  const heading=panel?.querySelector('.library-popover-head strong');if(heading)heading.textContent=label;
  panel?.querySelector('.library-popover-head button')?.setAttribute('aria-label','关闭'+label);
}
function libraryPopover(id,label,content,body,active=false){
  const trigger=h('button',{type:'button',id:id+'-toggle',class:'library-filter-button'+(active?' active':''),popovertarget:id,'aria-label':label,title:label,'aria-expanded':'false'},content);
  const position=()=>{
    if(!panel.isConnected){window.removeEventListener('resize',position);return;}
    const rect=trigger.getBoundingClientRect(),bounds=panel.getBoundingClientRect();
    panel.style.left=Math.max(8,Math.min(rect.left,innerWidth-bounds.width-8))+'px';
    panel.style.top=Math.max(8,Math.min(rect.bottom+6,innerHeight-bounds.height-8))+'px';
  };
  const panel=h('div',{id,class:'library-popover',popover:'auto',role:'dialog','aria-label':label,onkeydown:e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();panel.hidePopover();trigger.focus({preventScroll:true});}
  },ontoggle:e=>{
    const open=e.newState==='open';trigger.setAttribute('aria-expanded',String(open));
    window.removeEventListener('resize',position);
    if(open){position();window.addEventListener('resize',position);panel.querySelector('input, .library-popover-head button')?.focus({preventScroll:true});}
  }},h('div',{class:'library-popover-head'},h('strong',{},label),h('button',{type:'button',class:'icon-button','aria-label':'关闭'+label,popovertarget:id,popovertargetaction:'hide'},icon('close'))),body);
  return h('div',{class:'library-filter-control'},trigger,panel);
}
function libraryFilterApply(key,value,triggerId){
  if(key==='route')S.age=EnglishModel.libraryStageForRoute(C,S.age,value,S.profile);
  if(key==='age'||key==='route'&&S.age==='all')S.libraryStageScope='lower';
  S[key]=value;render();document.getElementById(triggerId)?.focus({preventScroll:true});
}
function resetLibraryFilters(){
  if(libraryCollection==='routes')S.libraryRouteSearch='';else S.search='';
  Object.assign(S,{type:'all',route:'all',age:'all',libraryStageScope:'lower',sharedOnly:false,materialStatus:'all',libraryTopic:'all',librarySubtopic:'all',librarySeries:'all',librarySeriesScroll:0,libraryBookMode:false});
  render();document.getElementById('library-reset')?.focus({preventScroll:true});
}
const collectionGrouping=new Map();
function libraryGrouping(collection=libraryCollection){return collectionGrouping.get(collection)||'series';}
function filterResetControl(id,reset,label='重置全部筛选'){
  return materialLibrary.reset({id,onReset:reset,label});
}
function libraryGroupingToggle(collection=libraryCollection){
  return materialLibrary.groupingToggle({value:libraryGrouping(collection),onChange:value=>{collectionGrouping.set(collection,value);S.libraryKey='';render();document.querySelector('.library-grouping-toggle')?.focus({preventScroll:true});}});
}
function libraryLayoutToggle(){
  return materialLibrary.layoutControls({grouping:libraryGrouping(),onGrouping:value=>{collectionGrouping.set(libraryCollection,value);S.libraryKey='';render();document.querySelector('.library-grouping-toggle')?.focus({preventScroll:true});},layout:S.libraryLayout,onLayout:value=>{
    const anchor=[...document.querySelectorAll('.library-results .library-card,.library-results .library-book-row')].find(card=>{const rect=card.getBoundingClientRect();return rect.bottom>200&&rect.top<innerHeight;}),top=anchor?.getBoundingClientRect().top;
    S.libraryLayout=value;
    document.querySelector('.library-grid')?.classList.toggle('library-cover-grid',value==='covers');
    document.querySelector('.library-results .library-book-list')?.classList.toggle('library-book-cover-grid',value==='covers');
    document.querySelector('.library-results .library-book-list')?.classList.toggle('library-cover-grid',value==='covers');
    if(anchor&&top!==undefined)window.scrollBy(0,anchor.getBoundingClientRect().top-top);
  }});
}
function shelfSearchResults(query){
  if(!englishOwnerAuthenticated||S.route!=='all'||S.age!=='all'||S.libraryTopic!=='all'||S.sharedOnly||!['all','reader','book'].includes(S.type))return null;
  const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean),groups=[...shelfGroups(),...shelfBooklists()].filter(group=>(S.materialStatus==='all'||group.status===S.materialStatus)&&words.every(word=>[group.title,...group.books.map(book=>book.title)].join(' ').toLowerCase().includes(word)));
  if(!groups.length)return null;
  const list=h('div',{class:'resource-grid library-grid library-cover-grid other-shelf-grid'},groups.slice(0,18).map(shelfSeriesCard));
  return h('section',{class:'shelf-search-results'},h('p',{class:'result-count',role:'status'},'其他英文书架：'+groups.length+' 个匹配套系／单本'),list,automaticListTail({total:groups.length,limit:18,step:18,load:(from,to)=>list.append(...groups.slice(from,to).map(shelfSeriesCard))}));
}
function librarySearchMaterials(books){
  const represented=new Set(books.concat(libraryGrouping()==='books'?libraryTopicEntries().filter(book=>book.entryKind!=='resource'):[]).flatMap(book=>book.resourceIds||[book.resourceId])),resources=filteredResources().filter(resource=>!represented.has(resource.id));
  const list=h('div',{class:'resource-grid library-grid'+(S.libraryLayout==='covers'?' library-cover-grid':'')},resources.slice(0,18).map(libraryCard));
  return resources.length?h('section',{},h('p',{class:'result-count',role:'status'},'另有 '+resources.length+' 个匹配素材'),list,automaticListTail({total:resources.length,limit:18,step:18,load:(from,to)=>list.append(...resources.slice(from,to).map(libraryCard))})):null;
}
function libraryResults(){return renderBatch(computeLibraryResults);}
function computeLibraryResults(){
  if(libraryGrouping()==='books'||libraryCollection==='all'||S.libraryBookMode||S.libraryTopic!=='all'||libraryQuery().trim())return libraryBookResults({search:!!libraryQuery().trim()});
  const rr=filteredResources(),key=JSON.stringify([S.type,S.route,S.age,S.libraryStageScope,libraryQuery(),S.sharedOnly,S.materialStatus]);
  if(key!==S.libraryKey){S.libraryKey=key;S.libraryLimit=18;}
  const visible=rr.slice(0,S.libraryLimit),list=h('div',{class:'resource-grid library-grid'+(S.libraryLayout==='covers'?' library-cover-grid':'')},visible.map(libraryCard));
  return h('div',{class:'library-results'},h('div',{class:'library-results-head'},h('p',{class:'result-count',role:'status'},rr.length+' 个素材 · '+rr.filter(r=>sharedRoutes(r).length>1).length+' 个多路线共用'+(rr.some(r=>r.custom)?' · '+rr.filter(r=>r.custom).length+' 个个人新增':'')),libraryLayoutToggle()),
    rr.length?list:h('div',{class:'empty'},h('p',{},S.route==='other'?'这里显示已有的个人素材，试试调整筛选条件。':'没有匹配的素材，换个关键词或筛选条件试试。'),libraryQuery().trim()?h('p',{class:'small-note'},'这里仅筛选素材；查路线或问推荐，可按回车或打开小芽助手。'):null,libraryQuery().trim()?h('button',{type:'button',class:'button primary',onclick:()=>askEnglishSearch()},'带着问题打开小芽助手'):null,btn('清除筛选','clear-filters',{},'button soft')),
    automaticListTail({total:rr.length,limit:S.libraryLimit,step:18,load:(from,to)=>{S.libraryLimit=to;list.append(...rr.slice(from,to).map(libraryCard));}}));
}
let libraryCollection='routes';
const otherShelfState={query:'',status:'all',limit:18,libraryTopic:'all',librarySubtopic:'all',librarySeries:'all',librarySeriesScroll:0};
const collectionFilters=new Map(),collectionFilterDefaults={route:'all',type:'all',age:'all',libraryStageScope:'lower',sharedOnly:false,materialStatus:'all',libraryTopic:'all',librarySubtopic:'all',librarySeries:'all',librarySeriesScroll:0,libraryBookMode:false};
function selectLibraryCollection(id){
  if(['routes','all'].includes(libraryCollection))collectionFilters.set(libraryCollection,Object.fromEntries(Object.keys(collectionFilterDefaults).map(key=>[key,S[key]])));
  libraryCollection=id;
  if(['routes','all'].includes(id))Object.assign(S,collectionFilterDefaults,collectionFilters.get(id)||{});
  history.replaceState(null,'','#library'+(id==='routes'?'':'?collection='+id));render();
  document.querySelector('.hello-collection-tabs [aria-pressed="true"]')?.focus({preventScroll:true});
}
let shelfTitleClassifier;
function shelfOptions(){return {plans:READING,directory:BOOKS,catalog:window.ROADMAP_RAW.resourceVolumes,liao:LIAO,resources:C.resources,collections:[window.ROADMAP_RAW.helloReading],topics:TOPICS,topicDirectory:{books:BOOKS.shelfTopicBooks||[]}};}
function shelfGroups(){return renderValue('shelf-groups',()=>window.EnglishShelfLibrary.groups(S.records,shelfOptions()));}
function shelfBooklists(){return renderValue('shelf-booklists',()=>window.EnglishShelfLibrary.booklistGroups(S.records,shelfOptions()).map(group=>({...group,books:group.books.map(book=>{
  shelfTitleClassifier??=window.EnglishTitleTopics.create(window.ROADMAP_RAW.materialTopicRules,TOPICS);
  const publicBook=renderValue('booklist-public-index',()=>new Map(BOOKS.books.map(item=>[item.id,item]))).get(book.id);
  return {...book,resourceId:group.id,resourceIds:[group.id],edition:'小花生个人书单',level:'',appearances:[],resource:{id:group.id,title:group.title,type:'book',appearances:[]},topicRecord:publicBook?{...TOPICS.entryEvidence('book',publicBook),topics:TOPICS.entryTopics('book',publicBook),patterns:TOPICS.patterns('book',publicBook)}:shelfTitleClassifier.classify(book)};
})})));}
function shelfEntries(){
  shelfTitleClassifier??=window.EnglishTitleTopics.create(window.ROADMAP_RAW.materialTopicRules,TOPICS);
  return renderValue('shelf-entries',()=>window.EnglishShelfLibrary.entries(S.records,{...shelfOptions(),topics:TOPICS,titleClassifier:shelfTitleClassifier}));
}
function shelfSearchEntries(){return renderValue('shelf-search-entries',()=>shelfEntries().concat(shelfBooklists().flatMap(group=>group.books)));}
function shelfBookStatus(book){return BP.bookState(S.records,book,BOOKS,window.ROADMAP_RAW.resourceVolumes).done?'done':'not-started';}
function shelfBookCard(book){
  return materialLibrary.bookCard({cover:libraryBookCover(book),title:h('button',{type:'button',class:'text-link library-book-name',onclick:()=>openModal('shelf-series',book.shelfGroupId),'aria-haspopup':'dialog',title:'查看完整详情'},book.title),actions:[bookCompletionControl(book,'shelf-complete-'+book.bookId)],context:book.seriesTitle||book.series?.title||'私人书架',topics:h('div',{class:'library-book-topics'},topicUI.tags(TOPICS.entryTopics('book',book)),book.topicRecord?.status==='title-fallback'?h('span',{class:'small-note'},'书名兜底'):book.topicRecord?.status==='title-inferred'||book.topicStatus==='title-inferred'?h('span',{class:'small-note'},'按标题推测'):null),evidence:topicUI.evidence('book',book)});
}
function shelfSeriesDetail(id){
  const booklist=shelfBooklists().find(group=>group.id===id),books=booklist?.books||shelfEntries().filter(book=>book.shelfGroupId===id);
  if(!books.length)return h('p',{},'此书目已不在当前英文书架中。');
  return h('div',{class:'shelf-series-detail'},h('h2',{},books[0].seriesTitle),h('p',{class:'small-note'},(booklist?'书单英文成员 ':'书架 ')+books.length+' 本 · 已阅读 '+books.filter(book=>shelfBookStatus(book)==='done').length+' 本'),booklist?h('p',{class:'small-note'},'小花生原站可见书单 · '+booklist.kinds.map(kind=>kind==='created'?'我创建的':'我收藏的').join('／')+' · 原书单 '+booklist.bookCount+' 项。书单成员不表示已拥有或已读；阅读状态复用同一单册记录。 ',h('a',{href:'https://www.xiaohuasheng.cn/read/userbooklist_'+booklist.booklistId,target:'_blank',rel:'noopener noreferrer'},'原书单 ↗')):null,seriesTopicBrowser(id,books,(visible,start=0)=>h('div',{class:'library-book-list library-book-cover-grid'},visible.slice(start).map(shelfBookCard))));
}
function shelfSeriesCard(group){return materialLibrary.shelfCard({cover:libraryBookCover({...group,id:group.series?null:group.books[0].id,title:group.books.find(book=>book.cover===group.cover)?.title||group.title}),title:group.title,onOpen:()=>openModal('shelf-series',group.id),completed:group.completed,total:group.total,status:P.STATUS[group.status],progressLabel:group.booklist?'书单':'书架'});}
function shelfBooklistResults(){
  const grouped=libraryGrouping('other')==='series',groups=shelfBooklists().map(group=>({...group,matching:LB.filter(group.books,BOOKS,{topic:otherShelfState.libraryTopic,subtopic:otherShelfState.librarySubtopic,query:otherShelfState.query,queryScope:grouped?'series':'book'}).filter(book=>otherShelfState.status==='all'||shelfBookStatus(book)===otherShelfState.status)})).filter(group=>group.matching.length);
  if(!groups.length)return null;
  const result=grouped?groups:[...new Map(groups.flatMap(group=>group.matching).map(book=>[book.id,book])).values()],card=grouped?shelfSeriesCard:shelfBookCard;
  const list=h('div',{class:grouped?'resource-grid library-grid library-cover-grid other-shelf-grid':'library-book-list library-book-cover-grid'},result.slice(0,18).map(card));
  return h('section',{},h('p',{class:'small-note'},(grouped?'我的书单 · '+groups.length+' 个专辑':'书单成员 · '+result.length+' 本')+' · 原站可见范围'),list,automaticListTail({total:result.length,limit:18,step:18,load:(from,to)=>list.append(...result.slice(from,to).map(card))}));
}
function otherShelfResults(){return renderBatch(computeOtherShelfResults);}
function computeOtherShelfResults(){
  const matching=LB.filter(shelfEntries(),BOOKS,{topic:otherShelfState.libraryTopic,subtopic:otherShelfState.librarySubtopic,query:otherShelfState.query,queryScope:libraryGrouping('other')==='books'?'book':'series'}).filter(book=>otherShelfState.status==='all'||shelfBookStatus(book)===otherShelfState.status);
  const groups=LB.seriesGroups(matching,BOOKS),hasTopic=otherShelfState.libraryTopic!=='all',grouped=libraryGrouping('other')==='series',showSeries=hasTopic||!grouped;
  if(!showSeries||!groups.some(group=>group.id===otherShelfState.librarySeries))otherShelfState.librarySeries='all';
  const matched=LB.filter(matching,BOOKS,{series:otherShelfState.librarySeries});
  const fullGroups=new Map(shelfGroups().map(group=>[group.id,group]));
  const result=grouped?LB.displayGroups(matched):matched;
  const card=entry=>grouped?shelfSeriesCard(fullGroups.get(entry.id)):shelfBookCard(entry);
  const list=h('div',{class:grouped?'resource-grid library-grid library-cover-grid other-shelf-grid':'library-book-list library-book-cover-grid'},result.slice(0,otherShelfState.limit).map(card));
  return h('div',{id:'other-shelf-results'},showSeries?librarySeriesTabs(groups,matching.length,{state:otherShelfState,prefix:'other',refresh:refreshOtherShelf}):null,shelfBooklistResults(),h('p',{class:'result-count',role:'status'},(grouped?result.length+' 个套系／单本 · ':'')+matched.length+' 本 · 已读 '+matched.filter(book=>shelfBookStatus(book)==='done').length+' 本'),h('div',{id:'other-topic-books',role:showSeries?'tabpanel':null},result.length?list:h('p',{class:'empty'},'没有匹配的英文书目，可以同步进度或调整筛选。'),automaticListTail({total:result.length,limit:otherShelfState.limit,step:18,load:(from,to)=>{otherShelfState.limit=to;list.append(...result.slice(from,to).map(card));}})));
}
let otherShelfTopicPicker;
function otherShelfAvailableTopics(){return LB.filter(shelfSearchEntries(),BOOKS,{query:otherShelfState.query,queryScope:libraryGrouping('other')==='books'?'book':'series'}).filter(book=>otherShelfState.status==='all'||shelfBookStatus(book)===otherShelfState.status).flatMap(book=>TOPICS.entryTopics('book',book));}
function syncOtherShelfTopics(){
  if(!otherShelfTopicPicker)return;
  const normalized=otherShelfTopicPicker.sync(otherShelfState.libraryTopic,otherShelfState.librarySubtopic,otherShelfAvailableTopics());
  otherShelfState.libraryTopic=normalized.topic;otherShelfState.librarySubtopic=normalized.subtopic;
}
function refreshOtherShelf(){return renderBatch(()=>{syncOtherShelfTopics();otherShelfState.limit=18;document.getElementById('other-shelf-results')?.replaceWith(otherShelfResults());});}
function collectionSearchControl(collection){
  const label='搜索'+({routes:'路线素材',other:'其他英文书架',all:'全部素材'}[collection]||'当前素材');
  const value=()=>collection==='other'?otherShelfState.query:collection==='routes'?S.libraryRouteSearch||'':S.search;
  const update=query=>{
    if(collection==='other'){otherShelfState.query=query;refreshOtherShelf();}
    else{if(collection==='routes')S.libraryRouteSearch=query;else{S.search=query;const top=document.getElementById('library-search');if(top)top.value=query;}
      refreshLibraryTopicResults();}
    document.getElementById('collection-search-'+collection+'-toggle')?.classList.toggle('active',!!query);
  };
  const input=h('input',{type:'search',value:value(),placeholder:'套系名或书名','aria-label':label,oninput:e=>{if(!e.isComposing)update(e.target.value);},oncompositionend:e=>update(e.target.value),onkeydown:e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();update(e.target.value);}}});
  return libraryPopover('collection-search-'+collection,label,icon('search'),h('div',{class:'library-search-box'},input,h('button',{type:'button',class:'library-filter-button','aria-label':'清除当前集合搜索',onclick:()=>{input.value='';update('');input.focus();}},icon('close'))),!!value());
}
function allHelloFilters(ignoreTopic=false){
  if(S.route!=='all'||S.age!=='all'||S.sharedOnly||(!ignoreTopic&&S.librarySeries!=='all')||!['all','book'].includes(S.type)||S.materialStatus!=='all')return null;
  return {query:libraryGrouping()==='series'?libraryQuery().replace(/hello\s*(杂志)?/ig,'').trim():libraryQuery(),queryScope:libraryGrouping()==='books'?'book':'series',topic:ignoreTopic?'all':S.libraryTopic,subtopic:ignoreTopic?'all':S.librarySubtopic};
}
function allHelloResults(){
  const filters=allHelloFilters();if(!filters)return null;
  if(!helloLoader.ready)return deferredContent(helloLoader,()=>{if(S.view==='library'&&libraryCollection==='all')refreshLibraryTopicResults();});
  const data=window.ROADMAP_RAW.helloReading,matches=window.EnglishHello.filter(data,filters);
  if(!matches.length)return null;
  if(libraryGrouping()==='series')return h('section',{class:'all-hello-results'},h('div',{class:'resource-grid library-grid library-cover-grid'},h('article',{class:'library-card'},h('button',{type:'button',class:'hello-series-open',onclick:()=>selectLibraryCollection('hello'),'aria-label':'查看Hello杂志匹配书册'},h('img',{class:'hello-book-cover',src:asset(matches[0].book.cover),alt:'Hello杂志封面',loading:'lazy'}),h('strong',{},'Hello 杂志'),h('small',{},matches.length+' 本匹配书册')))));
  const list=h('div',{class:'library-book-list library-book-cover-grid library-cover-grid'},matches.slice(0,18).map(row=>card(row)));
  function card({book,parts}){return h('article',{class:'library-book-row'},h('a',{href:'#library?collection=hello&hello='+book.id,onclick:e=>{e.preventDefault();window.EnglishHello.selectBook(book.id);collectionGrouping.set('hello','books');libraryCollection='hello';render();history.replaceState(null,'',e.currentTarget.getAttribute('href'));}},h('img',{src:asset(book.cover),alt:'Hello '+book.title+'封面',loading:'lazy',class:'hello-book-cover'}),h('strong',{},'Hello 杂志 · '+book.title)),h('p',{class:'small-note'},parts.map(part=>part.title||part.scene).join(' · ')));}
  return h('section',{class:'all-hello-results'},h('p',{class:'result-count',role:'status'},'Hello 杂志：'+matches.length+' 本'),list,automaticListTail({total:matches.length,limit:18,step:18,load:(from,to)=>list.append(...matches.slice(from,to).map(card))}));
}
function otherLibraryView(){return renderBatch(computeOtherLibraryView);}
function computeOtherLibraryView(){
  const available=otherShelfAvailableTopics();
  const picker=topicUI.picker({id:'other-topic',compact:true,available,topic:otherShelfState.libraryTopic,subtopic:otherShelfState.librarySubtopic,onchange:(topic,subtopic)=>{otherShelfState.libraryTopic=topic;otherShelfState.librarySubtopic=subtopic;otherShelfState.librarySeries='all';refreshOtherShelf();}});
  otherShelfTopicPicker=picker;syncOtherShelfTopics();
  return h('div',{class:'library-view'},libraryCollectionTabs(),h('div',{class:'library-filterbar other-shelf-filters'},collectionSearchControl('other'),h('select',{'aria-label':'筛选其他书架阅读状态',onchange:e=>{otherShelfState.status=e.target.value;refreshOtherShelf();}},[['all','状态'],...Object.entries(P.STATUS)].map(([value,label])=>h('option',{value,selected:value===otherShelfState.status},label))),picker.element,filterResetControl('other-reset',()=>{Object.assign(otherShelfState,{query:'',status:'all',limit:18,libraryTopic:'all',librarySubtopic:'all',librarySeries:'all',librarySeriesScroll:0});render();document.getElementById('other-reset')?.focus({preventScroll:true});}),libraryGroupingToggle('other')),otherShelfResults());
}
function libraryCollectionTabs(compact=true){return h('div',{class:'toolbar hello-collection-tabs'+(compact?' liao-collection-tabs':''),role:'group','aria-label':'素材集合'},[['routes','路线素材'],['hello','Hello 杂志'],['liao','廖彩杏'],['other','其他'],['all','全部']].map(([id,label])=>h('button',{type:'button',class:'button'+(libraryCollection===id?' primary':''),'aria-pressed':String(libraryCollection===id),onclick:()=>selectLibraryCollection(id),'aria-label':label},compact?[h('span',{class:'liao-collection-full'},label),h('span',{class:'liao-collection-short','aria-hidden':'true'},id==='routes'?'路线':id==='hello'?'Hello':label)]:label)));}
function libraryDetailLegend(){
  return readingFold('library-detail-legend','图例与说明',()=>h('div',{},materialLegend(),topicUI.legend(),
    h('p',{class:'small-note'},'名称用途色对应当前路线阶段；加粗表示多路线共用。书目主题与句型不表示完成或掌握。'),
    h('p',{class:'small-note'},'绿色勾选为手动已读，蓝色为小花生同步已读；大于1次时显示阅读次数。套系进度使用完整目录，筛选不改变分母。'),
    bookCoverage()),false,'series-evidence');
}
function libraryView(){
  if(libraryCollection==='liao')return h('div',{class:'library-view'},window.EnglishLiao.render(LIAO,{h,asset,icon,renderBatch,topics:TOPICS,topicUI,resourceForBook:liaoResource,collectionTabs:libraryCollectionTabs(true),groupingControl:libraryGroupingToggle('liao'),resetControl:filterResetControl,onMethod:()=>openModal('liao-method'),onSoundBook:openSoundBook,soundBookBadges:id=>SSS.soundBook.songs.filter(entry=>entry.liaoBookId===id).map(entry=>soundBookBadge(entry,null,'liao-'+id)),soundBookLegend,popover:libraryPopover,sourceBtn,name:label=>materialUI.name(label,false),onResource:openLiaoResource,isDone:liaoBookDone,completionButton:liaoBookStatusControls,readCountBadge:bookReadCountBadge}));
  if(libraryCollection==='other')return otherLibraryView();
  if(libraryCollection==='hello')return h('div',{class:'library-view'},libraryCollectionTabs(),!helloLoader.ready?deferredContent(helloLoader,()=>{if(S.view==='library'&&libraryCollection==='hello')render();}):window.EnglishHello.render(window.ROADMAP_RAW.helloReading,{h,asset,grouping:libraryGrouping('hello'),groupingControl:libraryGroupingToggle('hello'),resetControl:filterResetControl,onGroupingChange:value=>{collectionGrouping.set('hello',value);render();},onRhymePreview:id=>showPreview(null,1,null,id),onMaterialPreview:id=>showPreview(null,1,null,null,id),soundBookBadges:(name,context)=>window.EnglishHello.soundBookMatches(SSS.soundBook,name).map(({entry,match})=>soundBookBadge(entry,match,'hello-'+context)),soundBookLegend:()=>soundBookLegend('legend-hello')}));
  const options=(key,entries,id)=>h('div',{class:'library-filter-choices'},entries.map(([value,label])=>h('button',{type:'button','aria-pressed':String(S[key]===value),onclick:()=>libraryFilterApply(key,value,id+'-toggle')},label)));
  const types=[['all','类型'],...['reader','book','animation','song','flashcard','other'].map(type=>[type,TYPES[type]])];
  const result=h('div',{class:'library-view'},libraryCollectionTabs(),
    h('div',{class:'library-filterbar library-filterbar-single',role:'group','aria-label':'素材筛选与显示'},collectionSearchControl(libraryCollection),
      libraryPopover('library-route','按路线筛选：'+(S.route==='all'?'全部路线':(S.route==='other'?'其他':routes.get(S.route).name)),'路线',options('route',[['all','全部路线'],...['xu','qing','low-age','banana'].map(id=>[id,routes.get(id).name]),['other','其他']],'library-route'),S.route!=='all'),
      libraryStageFilter(),
      libraryStageScopeFilter(),
      libraryTopicFilter(),
      h('select',{id:'library-type-filter',class:'library-filter-select'+(S.type!=='all'?' active':''),'aria-label':'素材类型',title:'素材类型：'+(TYPES[S.type]||'全部类型'),onchange:e=>libraryFilterApply('type',e.target.value,'library-type-filter')},types.map(([value,label])=>h('option',{value,selected:S.type===value},label))),
      h('select',{id:'library-status-filter',class:'library-filter-select'+(S.materialStatus!=='all'?' active':''),'aria-label':'按套系状态筛选',title:'阅读状态：'+(P.STATUS[S.materialStatus]||'全部状态'),onchange:e=>libraryFilterApply('materialStatus',e.target.value,'library-status-filter')},[['all','状态'],...Object.entries(P.STATUS)].map(([value,label])=>h('option',{value,selected:S.materialStatus===value},label))),
      filterResetControl('library-reset',resetLibraryFilters),
      btn([icon('network'),h('span',{class:'library-filter-text'},'多路线共用')],'shared-filter',{id:'library-shared-filter','aria-label':'仅看多路线共用','aria-pressed':String(S.sharedOnly),title:'仅看多路线共用'},'library-filter-button'+(S.sharedOnly?' active':''))
      ),libraryResults());
  return result;
}
function relationNodes(r){const left=C.routes.map(route=>{const ap=r.appearances.filter(a=>a.routeId===route.id);return ap.length?{kind:'route',id:route.id,title:route.name,sub:ap.length+' 处引用 · '+ap.map(a=>shortStage(stages.get(a.stageId)||{title:a.stageId})).filter((x,i,a)=>a.indexOf(x)===i).join(' / '),color:route.color}:null;}).filter(Boolean);let rel=C.relationships.filter(e=>e.from===r.id||e.to===r.id);if(S.relationMode==='pair')rel=rel.filter(e=>e.type==='pair');const related=[];for(const e of rel){const id=e.from===r.id?e.to:e.from;if(id===r.id||!byId.has(id))continue;if(!related.some(x=>x.id===id))related.push({kind:'resource',id,title:byId.get(id).title,sub:e.label||'原文同阶段组合',type:e.type,edge:e});}return {left,related};}
function relationGraph(r){const {left,related}=relationNodes(r);const page=S.relationPage;const right=related.slice(page*4,page*4+4);const canvas=h('div',{class:'graph-canvas',style:{height:'490px'}});const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 800 490');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('class','relation-lines');const node=(x,y,item)=>{const b=btn([h('small',{},item.kind==='route'?'出现于这条路线':'与此素材的关系'),h('strong',{},item.kind==='route'?h('span',{class:'dot',style:{'--route':item.color}}):null,item.title),h('small',{class:'edge-label'},item.sub)],item.kind==='route'?'resource-route':'graph-focus',{'data-id':r.id,'data-route':item.id,'data-resource':item.id,style:{left:x+'%',top:y+'px'}},'graph-node');return b;};const path=(d,dashed=false)=>{const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',d);if(dashed)p.setAttribute('class','inferred');svg.append(p);};left.forEach((it,i)=>{const y=left.length===1?245:105+i*280/(left.length-1);path('M 215 '+y+' C 285 '+y+',285 245,320 245');canvas.append(node(15,y,it));});right.forEach((it,i)=>{const y=right.length===1?245:85+i*320/(right.length-1);path('M 480 245 C 530 245,515 '+y+',585 '+y,it.type==='reference');canvas.append(node(85,y,it));});canvas.prepend(svg);canvas.append(h('span',{class:'graph-label',style:{left:'5%'}},'路线中的位置'),h('span',{class:'graph-label',style:{right:'5%'}},S.relationMode==='pair'?'分级与动画原文组合':'配套 / 前后衔接'),btn([h('small',{},TYPES[r.type]+' · 中心素材'),h('strong',{},r.title),h('small',{},'点击查看完整套系与全部出处')],'resource',{'data-id':r.id,style:{left:'50%',top:'245px'}},'graph-node focus'));if(!right.length)canvas.append(h('span',{class:'graph-label',style:{right:'5%',top:'245px'}},'此来源未给出逐项配对'));return {canvas,left,related,right};}
function mobileRelations(r,g){
  return h('section',{class:'mobile-relations','aria-label':'素材关联列表'},h('div',{class:'relation-center'},h('small',{},'当前中心素材'),btn([h('strong',{},r.title),icon('chevron')],'resource',{'data-id':r.id},'detail-resource-row'),h('p',{},g.left.length+' 条路线 · '+g.related.length+' 个关联素材')),
    readingFold('relation-routes-'+r.id,'出现在哪些路线 · '+g.left.length,g.left.map(it=>btn([h('span',{},routeChip(it.id),h('small',{},r.appearances.filter(a=>a.routeId===it.id).length+' 处阶段引用 · 查看级别与用途')),icon('chevron')],'resource-route',{'data-id':r.id,'data-route':it.id},'detail-resource-row')),true),
    readingFold('relation-resources-'+r.id,'组合与前后衔接 · '+g.related.length,g.related.length?g.related.map(it=>btn([h('span',{},h('strong',{},it.title),h('small',{},it.sub)),icon('chevron')],'graph-focus',{'data-resource':it.id},'detail-resource-row')):h('p',{class:'small-note'},'当前资料未提供对应组合。')));
}
function relationsView(){if(S.relationMode==='age')return ageView();if(S.relationMode==='reading')return readingView();let candidates=C.resources.filter(r=>S.relationMode!=='pair'||r.type==='reader'||r.type==='book');let r=byId.get(S.focus)||findResource(['SSS'])||candidates[0];if(!candidates.some(x=>x.id===r.id))r=candidates[0];S.focus=r.id;const g=relationGraph(r);return h('div',{},heading('CONNECT THE DOTS','把路线和素材连起来','点一份素材，追踪它在哪些阶段出现、如何与分级或动画配合。'),h('div',{class:'relation-controls'},relationTabs(),h('label',{class:'relation-focus-select',for:'graph-select'},h('span',{class:'relation-filter-label'},'中心素材'),h('select',{id:'graph-select',class:'graph-select','aria-label':'选择关系中心素材',title:r.title+' · '+TYPES[r.type],onchange:e=>{S.focus=e.target.value;S.relationPage=0;render();}},candidates.map(x=>h('option',{value:x.id,selected:x.id===r.id},x.title+' · '+TYPES[x.type]))))),h('div',{class:'graph-legend'},h('span',{},h('i',{class:'line-sample'}),'原文同阶段组合 / 同素材出处'),h('span',{},h('i',{class:'line-sample dashed'}),'参考性关联（如有）')),mobileRelations(r,g),h('div',{class:'relationship-layout'},h('section',{class:'graph-panel','aria-label':r.title+'的关联图'},g.canvas),h('aside',{class:'relation-aside'},h('section',{class:'panel'},h('h3',{},r.title),h('p',{},g.left.length+' 条路线引用 · '+g.related.length+' 个关联素材'),h('p',{},'实线表示资料明确的同阶段组合或同素材引用，不表示相同听力难度。'),btn(['完整套系 ',icon('arrow')],'resource',{'data-id':r.id},'text-link'),g.related.length>4?h('div',{class:'toolbar',style:{marginTop:'14px'}},btn('上一组','graph-page',{'data-delta':-1,disabled:S.relationPage===0}),h('span',{class:'filter-label'},(S.relationPage+1)+' / '+Math.ceil(g.related.length/4)),btn('下一组','graph-page',{'data-delta':1,disabled:(S.relationPage+1)*4>=g.related.length})):null),h('section',{class:'panel'},h('h3',{},'沿着关系继续探索'),h('div',{class:'relation-summary'},g.right.map(it=>btn([it.title,h('br'),h('small',{},it.sub)],'graph-focus',{'data-resource':it.id},''))),h('p',{class:'small-note'},'同阶段是材料组合，原文未给每本书与动画单集的一对一匹配。')))),section('这份素材在各路线中的完整位置','每次出现保留原文级别与用途。'),h('div',{class:'match-page-grid'},C.routes.map(route=>{const ap=r.appearances.filter(a=>a.routeId===route.id);return readingFold('relation-position-'+r.id+'-'+route.id,routeChip(route.id),ap.length?ap.map(a=>materialStageLink(r,a)):h('p',{class:'small-note'},'这份资料中未见明确引用。'));})));}
function relationTabs(){const tabs=[['resource','路线 × 素材'],['pair','绘本 / 分级 × 动画'],['age','年龄关联'],['reading','分级难度参考']];return h('div',{class:'toolbar relation-tabs'},h('label',{class:'mobile-relation-select'},h('span',{class:'relation-filter-label'},'查看关系'),h('select',{'aria-label':'关系查看方式',title:tabs.find(([id])=>id===S.relationMode)?.[1],onchange:e=>{S.relationMode=e.target.value;S.relationPage=0;render();}},tabs.map(([id,label])=>h('option',{value:id,selected:S.relationMode===id},({resource:'路线 × 素材',pair:'绘本 × 动画',age:'年龄关联',reading:'分级难度'})[id])))),h('div',{class:'segmented'},[['resource','路线 × 素材'],['pair','绘本 / 分级 × 动画'],['age','年龄关联'],['reading','分级难度参考']].map(([id,label])=>btn(label,'relation-mode',{'data-mode':id,'aria-pressed':S.relationMode===id},S.relationMode===id?'active':''))));}
function ageView(){const banana=routes.get('banana');return h('div',{},heading('AGE IS A REFERENCE','按当前年龄选方案','用量、节奏、输出与自拼按当前年龄方案查看；能力阶段仍按实际理解判断。'),relationTabs(),h('div',{class:'notice'},icon('info'),'香蕉妈妈按开始启蒙的年龄提供时间表；许密杉未标年龄；庆爸这份版本面向 3–4 岁。三者不能直接按月龄强行对齐。'),h('div',{class:'age-grid'},C.routes.map(r=>h('section',{class:'age-card'},h('h3',{},routeChip(r.id)),h('p',{},r.id==='banana'?ageCaseLabel('banana')+'。'+ageCaseNotice('banana'):r.id==='xu'?'这三份许密杉资料均未标固定年龄。六阶段表词数为积累目标，全景图词数仅保留原节点标签；阶段执行表每阶段3个月是计划用时，均不换算成月龄门槛。':'整套常规路线适用 3–4 岁，阶段间用时间和新版 Phase 测试衔接。'),btn(['查看年龄与阶段 ',icon('arrow')],'stage',{'data-id':rec().routeStages[r.id]||r.stages[0].id},'text-link')))),section('香蕉妈妈 · 当前年龄方案的完整安排',ageCaseLabel('banana')+'；其他年龄计划在详情中作为参考收纳。'),h('div',{class:'age-grid'},banana.stages.map(st=>readingFold('age-stage-'+st.id,h('strong',{},st.title),h('div',{},h('p',{},st.goal),h('div',{class:'stage-resource-tags'},currentSchedules(st).map(sc=>btn(String(sc.ageGroup||'年龄安排')+' · '+String(sc.duration||''),'stage',{'data-id':st.id},''))),btn('看素材与时间表 →','stage',{'data-id':st.id},'text-link'))))),section('独立参考 · 书籍年龄路线概览','原图未能确认作者，保留独立出处，不作为必须达到的年龄进度。'),h('section',{class:'panel'},btn(h('img',{class:'reference-preview',src:asset(sourcePage('age',1)?.path),alt:'书籍年龄路线概览原图',loading:'lazy'}),'preview',{'data-source':'age','data-page':1},'card-view-btn'),sourceBtn('age',1,'放大原始年龄图'),ageIndexRows(),h('div',{class:'links-inline'},(C.ageComparison?.rows||[]).map(row=>{const name=row.title;const r=findResource([name]);return r?btn(name,'resource',{'data-id':r.id},'chip'):null;}))));}
function ageIndexRows(){const rows=C.ageComparison.rows;return h('div',{class:'age-grid',style:{marginTop:'20px'}},rows.map(row=>{const r=byId.get(row.resourceIds?.[0])||findResource([row.title]);return readingFold('age-resource-'+row.title,h('span',{class:'age-detail-heading'},h('strong',{},row.title),h('span',{class:'chip'},row.suggestedAge||'')),h('div',{},h('p',{},row.description),h('p',{class:'small-note'},EnglishModel.getLevelSummary(row.levels,r).join(' / ')),r?btn('查看对应套系与路线 →','resource',{'data-id':r.id},'text-link'):sourceBtn('age',1,'原图套系位置')));}));}
function readingView(){const cmp=window.ROADMAP_RAW.qing.supplement;const rows=cmp.rows;const current=rows.find(r=>r.raz===S.readingLevel)||rows[1];const idx=rows.findIndex(r=>r.raz===current.raz);const covers=Object.entries(cmp.mergedCellCoverage).map(([name,items])=>({name,levels:items.filter(it=>idx>=rows.findIndex(r=>r.raz===it.fromRAZ)&&idx<=rows.findIndex(r=>r.raz===it.toRAZ)).map(it=>it.level)})).filter(it=>it.levels.length);return h('div',{},heading('READING LEVEL REFERENCE','阅读难度，单独对照','RAZ、牛津树、海尼曼、大猫等映射来自补充原图；阅读分级与听力词汇分开查看。'),relationTabs(),h('div',{class:'notice'},icon('info'),'这是阅读难度参考表。AR、Lexile、年级与级别范围不能直接换算为听力词数，也不能据此给当前宝宝定级。'),h('div',{class:'toolbar'},h('label',{class:'filter-label',for:'reading-select'},'选择原图中的 RAZ 行'),h('select',{id:'reading-select',onchange:e=>{S.readingLevel=e.target.value;render();}},rows.map(row=>h('option',{value:row.raz,selected:row.raz===current.raz},'RAZ '+row.raz+' · '+row.grade)))),h('section',{class:'panel'},h('h3',{},'RAZ '+current.raz+' 所在行与原图合并范围'),h('div',{class:'fact-grid'},fact('原图年级（非宝宝年龄）',current.grade),fact('Lexile（按原图）',current.lexile),fact('AR',current.ar),fact('GRL',current.grl)),h('div',{class:'age-grid',style:{marginTop:'18px'}},covers.map(it=>{const r=findResource([it.name]);return h('div',{class:'age-card'},h('h4',{},it.name),h('p',{},EnglishModel.getLevelSummary(it.levels,r).join(' / ')),r?btn('追踪套系与路线 →','resource',{'data-id':r.id},'text-link'):sourceBtn('reading',1,'看原图位置'));})),h('p',{class:'small-note'},'按原图单元格的覆盖范围显示，可能同时覆盖多个级别；保留这种重叠，不作精确等号。')),section('回看整张难度对照表','放大查看原图，核对上下文与合并单元格。'),h('section',{class:'panel'},btn(h('img',{class:'reference-preview',src:asset(sourcePage('reading',1)?.path),alt:'常见英文分级读物难度对照表',loading:'lazy'}),'preview',{'data-source':'reading','data-page':1},'card-view-btn'),sourceBtn('reading',1,'放大完整阅读对照图')),h('p',{class:'small-note'},cmp.attribution));}
function sourceReview(s){
  const review=s.raw?.review;if(!review)return null;
  return readingFold('source-review-'+s.id,'逐项核对结果 · '+review.findings.length+' 项',h('div',{},
    h('p',{class:'small-note'},s.raw.author+' · 发布：'+s.raw.publishedAt.slice(0,10)+' · 核对：'+s.raw.checkedAt),
    h('p',{},s.raw.description),
    review.findings.map(item=>h('section',{class:'detail-section'},h('h4',{},item.title),h('p',{},item.text),
      item.pages.map(page=>sourceBtn(s.id,page,'笔记第'+page+'张')),
      item.primaryPages.map(page=>sourceBtn(review.primarySourceId,page,'PDF第'+page+'页'))))),false,'source-review');
}
function sourcesView(){return h('div',{},xuVerification(),heading('BACK TO THE ORIGINAL','每一步，都能回看原文',C.sources.length+' 份来源，逐页预览保存在本地；资料未提供的封面、分册清单和媒体文件不补造。'),
  h('div',{class:'sources-grid'},C.sources.map(s=>h('article',{class:'source-card'},
    h('div',{class:'source-card-head'},h('div',{class:'eyebrow'},s.raw?.kind==='community-note'?'第三方图文参考':s.id==='sss-playlists'?'补充歌单':s.id==='age'||s.id==='reading'?'独立补充参考':'原作者路线'),h('h3',{},s.title),h('p',{},s.note||'')),
    sourceReview(s),
    readingFold('source-pages-'+s.id,'来源说明与 '+s.previews.length+' 页预览',()=>h('div',{class:'source-thumbs'},s.previews.map(p=>btn([h('img',{src:asset(p.path),alt:s.title+'第'+p.page+'页',loading:'lazy'}),h('span',{},s.previews.length>1?'第 '+p.page+' 页':'原图')],'preview',{'data-source':s.id,'data-page':p.page},''))),false,'source-pages'),
    h('div',{class:'source-card-actions'},sourceBtn(s.id,1,'逐页放大查看'),h('a',{class:'text-link',href:asset(s.file),target:'_blank',rel:'noopener'},icon('expand'),s.raw?.kind==='community-note'?'打开原笔记':'打开原始文件'))))),
  h('p',{class:'small-note'},'许密杉原六阶段组合表 PDF 第 2 页只有署名水印，无路线内容；许密杉阶段执行表 PDF 共 4 页，配套思维导图是同一计划的图解。香蕉妈妈 PDF 第 9、10 页重复。所有页面均保留，方便核对。'));
}
function openModal(kind,id,context={}){
  if(kind.startsWith('vocab-')&&!englishOwnerAuthenticated){toast('请先使用本人 GitHub 登录。');return;}
  if(!S.modal){lastFocus=document.activeElement;modalTrail.length=0;}
  else if(S.modal.kind!==kind||S.modal.id!==id){const active=document.activeElement;modalTrail.push({modal:{...S.modal},scroll:overlay.querySelector('.detail')?.scrollTop||0,filters:[S.songCategory,S.songScene,S.songSearch,S.songTopic,S.songSubtopic,S.songActivity,S.soundBookOverlap,S.songSoundBookOnly],focus:active?.id?{id:active.id}:active?.dataset.action?{dataset:{...active.dataset}}:null});}
  S.modal={kind,id,...context};renderModal();document.body.style.overflow='hidden';overlay.querySelector('button,input,select')?.focus({preventScroll:true});
}
function backModal(){
  if(S.modal?.kind!=='vocab-add'&&overlay.querySelector('.practice-form[data-dirty="true"]')&&!window.confirm('这条记录尚未保存，确定放弃本次输入？'))return;
  const previous=modalTrail.pop();if(!previous)return;
  S.modal=previous.modal;[S.songCategory,S.songScene,S.songSearch,S.songTopic,S.songSubtopic,S.songActivity,S.soundBookOverlap,S.songSoundBookOnly]=previous.filters;renderModal();
  const focus=previous.focus;const target=focus?.id?document.getElementById(focus.id):focus?.dataset?Array.from(overlay.querySelectorAll('[data-action]')).find(node=>Object.entries(focus.dataset).every(([key,value])=>node.dataset[key]===value)):null;
  (target||overlay.querySelector('button'))?.focus({preventScroll:true});overlay.querySelector('.detail')?.scrollTo(0,previous.scroll);
}
function closeModal(){if(S.modal?.kind==='book-finder'){S.modal.available=[];S.modal.attempt++;}if(S.modal?.kind!=='vocab-add'&&overlay.querySelector('.practice-form[data-dirty="true"]')&&!window.confirm('这条记录尚未保存，确定放弃本次输入？'))return false;modalTrail.length=0;S.modal=null;overlay.replaceChildren();if(!S.preview)document.body.style.overflow='';(lastFocus?.isConnected?lastFocus:document.getElementById(lastFocus?.id)||document.getElementById(S.view==='baby'?'vocabulary-add-toggle':'practice-search'))?.focus({preventScroll:true});return true;}
function detailShell(label,content){return h('div',{class:'modal-backdrop','data-action':'backdrop'},h('section',{class:'detail',role:'dialog','aria-modal':'true','aria-label':label},h('header',{class:'detail-head'},modalTrail.length?btn('← 返回','modal-back',{'aria-label':'返回上一层'},'text-link modal-back'):null,h('span',{},label),btn(icon('close'),'close',{'aria-label':'关闭详情'},'icon-button')),h('div',{class:'detail-content'},content)));}
function fact(label,text){return text?h('div',{class:'fact'},h('small',{},label),text):null;}
function textValue(value){if(value===null||value===undefined)return '';if(Array.isArray(value))return value.map(textValue).join('；');if(typeof value==='object')return Object.values(value).map(textValue).join(' · ');return String(value);}
function scheduleBlocks(st){
  const labels={ageGroup:'原表年龄方案',startMonth:'开始时间',time:'从零起点经过的时间',fictionNonfictionRatio:'虚构 / 非虚构比例',nonfictionFlexibility:'非虚构安排',minimumAgeMonths:'原表最早月龄（仅参考）',duration:'本阶段用时',daily:'每日投入',gradedCount:'分级数量',storyCount:'故事数量',weekPlan:'周安排',audio:'音频安排',output:'输出安排',plan:'使用安排',method:'方法',notes:'原文说明',target:'目标'};
  const current=currentSchedules(st),others=st.schedules.filter(sc=>!current.includes(sc));
  const block=(sc,selected)=>h('details',{class:'series-block',open:selected,'data-age-case':sc.ageCaseId||'', 'data-current-age-case':String(selected)},h('summary',{},h('strong',{},String(sc.ageGroup||'原文计划')+' · '+String(sc.duration||'原文计划'))),h('div',{class:'fact-grid'},Object.entries(labels).filter(([k])=>sc[k]!==undefined&&sc[k]!==null&&sc[k]!=='').map(([k,label])=>fact(label,textValue((sc.caseText||{})[k]||sc[k])+(k==='gradedCount'?(sc.gradedCountQualifier||'册'):k==='storyCount'?(sc.storyCountQualifier||'本'):k==='minimumAgeMonths'?'个月':'')))),sourceBtn(st.sourceId||st.routeId,sc.sourcePage||st.pages[0]||1,'查看这组年龄计划原页'));
  return h('div',{},ageCaseLabel(st.routeId)?h('p',{class:'small-note'},ageCaseLabel(st.routeId)):null,ageCaseNotice(st.routeId)?h('p',{class:'small-note'},ageCaseNotice(st.routeId)):null,current.map(sc=>block(sc,true)),others.length?readingFold('other-age-cases-'+st.id,'其他年龄方案 · 仅供参考',others.map(sc=>block(sc,false)),false,'other-age-cases'):null);
}

function activityBlocks(st){
  if(!st.activities?.length)return null;
  return h('section',{class:'detail-section original-activities'},h('h3',{},st.variantId==='xu-listening'?'直播用法与起步安排':['xu-current','xu-word-nodes'].includes(st.variantId)?'同阶段素材与方法 · '+st.activities.length+' 项':st.variantId==='xu-thousand'?'原文执行安排 · '+st.activities.length+' 项':'原图分支与方法 · '+st.activities.length+' 项'),h('p',{class:'small-note'},st.variantId==='xu-listening'?'六阶段原表保留具体材料与级别；以下按直播截图及用户文字笔记整理用法，示例用量不作为晋级条件。':['xu-current','xu-word-nodes'].includes(st.variantId)?'闪卡和闪卡式绘本在起步阶段并行；共读与生活表达结合，具体频率随孩子兴趣调整。':'以下为对应资料的原文内容；未标频率、时长的项目保持空缺。'),st.activities.map((a,i)=>h('article',{class:'original-activity'},h('h4',{},h('span',{},String(i+1).padStart(2,'0')),a.title),h('div',{class:'activity-meta'},a.frequency?h('span',{},'频率：'+a.frequency):null,a.minutes?h('span',{},a.minutes):null),h('p',{class:'stage-detail-text'},a.method||a.description||''),h('div',{class:'stage-resource-tags'},stageMaterials(st).filter(item=>(a.resourceIds||a.materials||[]).some(id=>item.resource.id===id||item.resource.id===C.rawToCanonical['xu:'+id])).map(materialTag)),(a.notes||[]).map(n=>h('p',{class:'small-note'},n)))));
}
function stageMaterialDetail(st,item){
  const {material:m,resource:r,role}=item;
  return h('div',{},btn([h('span',{},h('span',{class:'material-label'},materialLabel(item)),h('small',{},[TYPES[r.type],roleLabel(m.role,role),'第 '+Array.from(new Set(item.materials.map(material=>material.page||st.pages[0]||1))).join('、')+' 页'].filter(Boolean).join(' · '))),icon('chevron')],'resource',{...stageMaterialAttrs(item),'data-material-role':role.kind,title:role.basis},'detail-resource-row material-role-'+role.kind),materialEvidenceFold('stage-role-'+st.id+'-'+r.id+'-'+item.originalIndex,role,r.title));
}
function stageDetail(st){
  if(!st)return h('p',{},'未找到这个阶段。');
  const route=routes.get(st.routeId),variant=stageVariant(st),plan=EnglishModel.getRoutePlan(C,st.routeId,S.routeDomain,S.profile),all=plan?.stages.some(s=>s.id===st.id)?plan.stages:variant?.stages||route.stages,sequence=st.group?all.filter(x=>x.group===st.group):all,index=sequence.findIndex(x=>x.id===st.id),prev=sequence[index-1],next=sequence[index+1],groups={};
  for(const item of stageMaterials(st)){const key=item.role.label;(groups[key]||(groups[key]=[])).push(item);}
  return h('div',{},h('div',{class:'chips'},routeChip(route.id),variant?h('span',{class:'chip version-tag'},variant.label):null,h('span',{class:'chip'},stageName(st))),h('h2',{style:{marginTop:'14px'}},st.title),stageGoal(st),
    (st.raw.detailGoals||[]).map(goal=>h('p',{},h('strong',{},goal.title+'：'),goal.text)),
    st.raw.method?h('p',{class:'stage-detail-text'},st.raw.method):null,
    h('div',{class:'stage-comparison-entry'},compareAction(st,'查看这个节点与其他路线的对应')),
    stageSongLink(st),
    h('div',{class:'fact-grid'},fact(st.routeId==='low-age'?'适合':st.variantId==='xu-current'?'起步／浏览建议':'原文准入',st.entry),fact(st.routeId==='low-age'?'进阶':'原文进阶标准',st.exit),fact('原计划用时',st.duration),fact('原文建议投入',st.hours),fact('年龄方案',stageAgeLabel(st))),
    st.routeId==='qing'?h('p',{class:'small-note'},'这里的词数为阶段积累目标；Phase 为小小优趣新版测试。素材里的成长计划 Phase 另算，不能相互替代。'):st.routeId==='xu'&&(!st.variantId||st.variantId==='xu-listening')?h('p',{class:'small-note'},'目标词数来自原表“目的”栏；原表没有给出刚性准入线或年龄门槛。'):null,
    st.variantId==='xu-thousand'?h('p',{class:'original-plan-note'},'这是许密杉路线的原阶段执行表，包含认读、书写等任务。每阶段3个月及每日用量保留原文，不自动作为'+namePart()+'当前的日程。'):null,
    st.notes.length?h('section',{class:'detail-section'},h('h3',{},st.variantId==='xu-current'?'素材与整理说明':'原文方法与补充说明'),h('ul',{},st.notes.map(n=>h('li',{},n)))):null,
    st.routeId==='low-age'?lowAgeGuide(st):null,
    st.routeId==='low-age'?null:activityBlocks(st),
    st.schedules.length?h('section',{class:'detail-section'},h('h3',{},'当前年龄方案 · 原文执行安排'),scheduleBlocks(st)):null,
    h('section',{class:'detail-section stage-material-list'},h('h3',{},'全部素材 · '+stageMaterials(st).length+' 项'),materialLegend(),stageMaterials(st).some(item=>item.role.selection?.groupPath?.length)?materialUI.selectionGroups(stageMaterials(st),item=>stageMaterialDetail(st,item),{contentClass:'material-choice-details'}):Object.entries(groups).map(([label,items])=>h('div',{class:'stage-material-group'},h('h4',{},label+' · '+items.length),items.map(item=>stageMaterialDetail(st,item))))),
    h('section',{class:'detail-section'},h('h3',{},'来源核对'),stageSourceLinks(st),st.variantId==='xu-thousand'?sourceBtn('xu-thousand-map',1,'同一计划的四阶段图解'):null,h('p',{class:'small-note'},['xu-current','xu-word-nodes'].includes(st.variantId)?'本节点是网站整理视图；词量节点与素材分布参考全景图，起步与GK句子理解要求参考原表和直播资料。':st.variantId&&st.variantId!=='xu-listening'?'本节点保留对应资料的原文目标、级别与执行安排。':'具体选材按本阶段原文要求执行，不由用途标签推定全套必读。')),
    h('section',{class:'detail-section'},h('h3',{},'对应资料的完整说明'),h('ul',{},(variant?.notes||route.notes).map(n=>h('li',{},n))),st.routeId==='qing'?accounting():null),
    h('nav',{class:'detail-nav','aria-label':st.group?'浏览同领域节点':'浏览前后阶段'},prev?btn(['← ',prev.title],'stage',{'data-id':prev.id}):h('span'),next?btn([next.title,' →'],'stage',{'data-id':next.id}):null));
}
function accounting(){const t=window.ROADMAP_RAW.qing.timeAccounting;return h('details',{class:'series-block'},h('summary',{},'有效听力时间如何折算（原文）'),h('div',{class:'small-note'},h('p',{},t.formula),t.audioFactors.map(x=>h('p',{},x.level+'：音频 × '+x.factor+(x.note?'，'+x.note:''))),h('p',{},t.invalidRule),h('p',{},t.environment),t.cumulativeThresholds.map(x=>h('p',{},x.at+'：累计至少 '+x.minHours+'H，且'+x.additional))),sourceBtn('qing',3,'核对时间折算原页'));}
function detailRows(r){
  const out=[];
  for(const raw of r.raw||[]){
    const routeId=raw.sourceId||(raw.preview==='assets/previews/banana-age.jpg'?'age':raw.id?.startsWith('banana-')?'banana':raw.id?.startsWith('qing-')?'qing':raw.id?.startsWith('xu-')?'xu':null);
    const level=levelText(raw.levels||raw.level,r),title=[level&&level!==r.title?level:'',raw.publisher].filter(Boolean).join(' · ')||'原文补充说明';
    const fields=[],values=[];
    for(const key of ['description','count','publisher','audio','ar','lexile','notes','bookTitles','books','titles','mappings','details']){
      const v=raw[key];if(v===undefined||v===null||v===''||Array.isArray(v)&&!v.length)continue;
      const labels={description:'介绍',publisher:'版本 / 出版社',audio:'音频 / 点读',ar:'AR',lexile:'Lexile',count:'原文数量',notes:'备注',bookTitles:'分册',books:'分册',titles:'分册',mappings:'原图对应',details:'补充'};
      const value=key==='count'?levelText(textValue(v),r):textValue(v);values.push(value);fields.push(labels[key]+'：'+value);
    }
    if(!fields.length)continue;
    const text=fields.join('；'),ref={routeId,page:raw.sourcePage||raw.pages?.[0]||raw.page||1};
    const existing=out.find(x=>x.title===title&&x.text===text);
    if(existing){if(!existing.refs.some(x=>x.routeId===ref.routeId&&x.page===ref.page))existing.refs.push(ref);}
    else out.push({title,text,values,refs:[ref]});
  }
  return out;
}
function resourceVersionDetails(r){
  const rows=detailRows(r),details=(r.details||[]).filter(d=>['同套系版本关系','关联边界','补充图建议年龄','原文难度参考','来源说明','资料备注'].includes(d.label));
  const extra=details.filter(d=>{const row=rows.find(row=>row.values.includes(d.text));if(!row)return true;const ref={routeId:d.sourceId||d.routeId,page:d.page||1};if(ref.routeId&&!row.refs.some(x=>x.routeId===ref.routeId&&x.page===ref.page))row.refs.push(ref);return false;});
  const levels=EnglishModel.getLevelSummary(r.levels.filter(level=>!r.appearances.some(a=>levelText(a.level,r)===levelText(level,r))),r);
  if(!rows.length&&!extra.length&&!levels.length)return null;
  return h('section',{class:'detail-section resource-version-details'},h('h3',{},'版本与资料说明'),
    levels.length?h('p',{class:'small-note'},'原资料补充级别：'+levels.join(' / ')):null,
    rows.map(x=>h('div',{class:'resource-version-row'},rows.length>1||x.title!=='原文补充说明'?h('h4',{},x.title):null,h('p',{},x.text),
      h('div',{class:'links-inline'},x.refs.filter(ref=>ref.routeId&&src(ref.routeId)).map(ref=>sourceBtn(ref.routeId,ref.page,'核对'+(src(ref.routeId)?.title||'原文')+' · 第 '+ref.page+' 页'))))),
    extra.map(d=>h('div',{class:'resource-version-row'},h('h4',{},d.label),h('p',{},d.text),(d.sourceId||d.routeId)&&src(d.sourceId||d.routeId)?sourceBtn(d.sourceId||d.routeId,d.page||1,'核对来源'):null)));
}

function songLibraryEntry(resourceId){return h('section',{class:'song-entry'},h('div',{},h('strong',{},'SSS 分类歌单 · 42首'),h('p',{},'必备10首 / 推荐30首 / 大童12首 / 一天8首')),btn([icon('music'),'打开歌单与资源'],'sss-songs',{'data-id':resourceId},'button primary'));}
function isSoundBook(){return S.songCategory==='soundBook';}
function findSong(id){return SSS.songs.find(song=>song.id===id)||SSS.soundBook.songs.find(song=>song.id===id);}
function openSoundBook(){S.songCategory='soundBook';S.songScene='all';S.songSearch='';S.songTopic='all';S.songSubtopic='all';S.songActivity='all';openModal('sss-songs',SSS.resourceId);}
function songDone(song){return S.records[P.SONG+song.id]?.status==='done';}
function songCount(songs){const all=isSoundBook()?SSS.soundBook.songs:SSS.songs;return '当前 '+songs.length+' 首 · 已完成 '+songs.filter(songDone).length+' 首 · '+(isSoundBook()?'慢葫芦 ':'全部 ')+all.filter(songDone).length+'/'+all.length+' 首';}
function songCompletionLabel(song){return (songDone(song)?'已完成，点击撤回：':'标记已完成：')+song.title;}
function songListSongs(){
  if(isSoundBook())return EnglishModel.filterSongs(SSS,{category:'soundBook',query:S.songSearch,overlap:S.soundBookOverlap,topic:S.songTopic,subtopic:S.songSubtopic});
  return P.sortSongsByCompletion(EnglishModel.filterSongs(SSS,{category:S.songCategory,scene:S.songScene,topic:S.songTopic,subtopic:S.songSubtopic,activity:S.songActivity,query:S.songSearch,soundBookOnly:S.songSoundBookOnly}),S.records);
}
function soundBookPage(page,related=false){return h('span',{class:'sound-book-page'+(related?' is-related':''),'aria-hidden':'true'},icon('gourd'),h('span',{},page));}
function soundBookBadge(entry,related=null,context='book'){
  const liaoContext=context.startsWith('liao-'),helloContext=context.startsWith('hello-'),approximate=helloContext?related.kind!=='same-song':!liaoContext&&(!!related||!entry.sssSongId&&!!entry.sssRelated?.length);
  const label='慢葫芦 · 第'+entry.page+'页 · '+(approximate?'改编／同曲调关联':helloContext||liaoContext||entry.sssSongId?'曲目对应':'书内页码');
  const matches=liaoContext||helloContext?[]:related?[related]:entry.sssSongId?[{songId:entry.sssSongId,note:entry.matchNote}]:entry.sssRelated||[];
  const body=h('div',{},h('p',{},SSS.soundBook.title+' · 第'+entry.page+'页'),h('p',{},entry.title),
    helloContext?h('div',{},h('p',{},'Hello套唱曲调：'+related.name),h('p',{},related.note),h('p',{},'这是建议套唱曲调的关联，不表示Hello童谣同文、原声实唱此曲调或发声书使用同一录音。')):null,
    liaoContext?h('p',{},'与廖彩杏书单中的 '+window.EnglishLiao.findBook(LIAO,entry.liaoBookId).title+' 对应同一传统曲目；不代表绘本全文或录音相同。'):null,
    matches.length?matches.map(match=>{const song=SSS.songs.find(song=>song.id===match.songId);return h('div',{},h('p',{},match.note),h('a',{href:song.url,target:'_blank',rel:'noopener noreferrer'},song.title+' ↗'));}):h('p',{},'书内页码按你提供的逐页手录表整理。'),
    h('p',{class:'small-note'},'仅表示曲目或曲调关联；两份素材的勾选各自独立。'),!liaoContext&&!helloContext&&entry.coverPageUrl?h('p',{class:'small-note'},h('a',{href:asset(entry.coverPageUrl),target:'_blank',rel:'noopener noreferrer'},'配图来源 ↗'),' · '+entry.coverNote):null);
  const control=libraryPopover('sound-book-'+context+'-'+entry.page,label,soundBookPage(entry.page,approximate),body);
  control.classList.add('sound-book-badge');return control;
}
function songSoundBookPage(song){
  return SSS.soundBook.songs.filter(entry=>entry.sssSongId===song.id||entry.sssRelated?.some(match=>match.songId===song.id)).map(entry=>soundBookBadge(entry,entry.sssRelated?.find(match=>match.songId===song.id),'sss-'+song.id));
}
function soundBookEvidence(){return h('details',{class:'sound-book-evidence'},h('summary',{},'页码与曲名依据'),h('p',{},'完整50首与2–51页按你提供的逐页手录表整理；原商品内页的2、9、12页与手录一致。'),SSS.soundBook.songs.filter(song=>song.titleNote).map(song=>h('p',{},'第'+song.page+'页：'+song.titleNote)),SSS.soundBook.sources.filter(source=>source.url).map(source=>h('p',{},h('a',{href:source.imageUrl||source.url,target:'_blank',rel:'noopener noreferrer'},source.note))));}
function soundBookLegend(context='legend'){return h('section',{class:'sound-book-legend'},
  h('p',{},soundBookBadge(SSS.soundBook.songs[0],null,context),' 绿色：发声书页码；在SSS和Hello套唱曲调中表示同曲目对应。'),
  h('p',{},soundBookBadge(SSS.soundBook.songs.find(song=>song.page===6),SSS.soundBook.songs.find(song=>song.page===6).sssRelated[0],context),' 橙色：改编或同曲调关联，歌词可能不同。'),
  h('p',{},'点击任一葫芦查看书名、页码与关联说明，手机同样可用。对应福建科学技术出版社52页版；颜色不代表完成状态，也不保证是同一录音。Hello标记仅关联建议套唱曲调，不表示杂志童谣同文或原声实唱此曲调。'),
  h('p',{},'“慢葫芦”Tab独立收录50首，保持页码顺序并单独勾选，不计入“全部”的42首与SSS进度。'),h('p',{},'重叠筛选按现有标签显示：SSS包含同曲目与改编／同曲调关联，廖彩杏为对应独立书目；可与搜索同时使用。SSS工具栏的葫芦可在全部、必备、推荐、大童、一天各分类中筛出与本书关联的歌曲，再点取消；包含两色关联，不改变完成记录。'),soundBookEvidence());}
function songRow(song,i){
  const book=isSoundBook(),reference=book?SSS.songs.find(item=>item.id===(song.sssSongId||song.sssRelated?.[0]?.songId)):song;
  const tags=book?[soundBookBadge(song),reference?h('span',{class:'chip'},'SSS'):null,song.liaoBookId?h('button',{type:'button',class:'sound-book-liao-link',onclick:()=>openLiaoResource(song.liaoBookId),'aria-label':'查看廖彩杏书单中的'+window.EnglishLiao.findBook(LIAO,song.liaoBookId).title},'廖彩杏 ↗'):null]:[SSS.categories.filter(c=>song.categories.includes(c.id)).map(c=>h('span',{class:'chip'+(c.id==='essential'?' song-essential':'')},c.label)),topicUI.tags(TOPICS.entryTopics('song',song)),TOPICS.entryActivities('song',song).includes('tpr')?h('span',{class:'chip activity-tag',title:'活动方式：听指令做动作'},'TPR'):null,song.scene?h('span',{class:'chip song-scene',title:'原歌单生活场景'},song.scene):null,songSoundBookPage(song)];
  return h('li',{class:'song-row'+(book?' sound-book-row':'')+(songDone(song)?' is-done':''),'data-song-id':song.id},
    h('div',{class:'song-marker'},btn(h('span',{class:'song-check'},icon('check')),'song-toggle',{'data-id':song.id,'aria-label':songCompletionLabel(song),'aria-pressed':String(songDone(song)),title:songCompletionLabel(song)},'song-complete'),book?null:h('span',{class:'song-number'},String(i+1).padStart(2,'0'))),
    song.cover?h('a',{href:book?asset(song.coverPageUrl):song.url,target:'_blank',rel:'noopener noreferrer','aria-label':song.title+(book?' 配图来源':' 官方歌曲页')},h('img',{class:'song-cover',src:asset(song.cover),alt:song.title+(book?' 配图':' 官方预览图'),loading:'lazy'})):null,
    h('div',{class:'song-info'},h('h3',{},song.title),h('div',{class:'chips'},tags),song.parentTip?h('p',{class:'small-note'},song.parentTip):null,book?null:topicUI.evidence('song',song)),
    reference?h('div',{class:'song-links'},reference.videoUrl?h('a',{class:'song-link-icon',href:reference.videoUrl,target:'_blank',rel:'noopener noreferrer','aria-label':reference.title+' 官方视频',title:'官方视频'},icon('play')):null,h('a',{class:'song-link-icon',href:reference.url,target:'_blank',rel:'noopener noreferrer','aria-label':reference.title+' 歌曲、歌词与活动',title:'歌曲 / 歌词 / 活动'},icon('music'))):null);
}
function soundBookOverlapFilters(){return h('div',{class:'sound-book-overlap-filters',role:'group','aria-label':'慢葫芦重叠筛选'},[['all','全部'],['sss','SSS重叠'],['liao','廖彩杏重叠']].map(([value,label])=>h('button',{type:'button','data-overlap':value,'aria-pressed':String((S.soundBookOverlap||'all')===value),onclick:()=>{S.soundBookOverlap=value;refreshSongResults();document.querySelector('.sound-book-overlap-filters [data-overlap="'+value+'"]')?.focus({preventScroll:true});}},label)));}
function songResults(){const songs=songListSongs();return h('div',{id:'song-results'},isSoundBook()?soundBookOverlapFilters():null,h('p',{class:'result-count',role:'status','aria-live':'polite'},songCount(songs)),songs.length?h('ol',{class:'song-list'},songs.map(songRow)):h('div',{class:'empty'},h('p',{},'没有匹配的歌曲，试试其他分类、场景或歌名。'),btn('清除歌单筛选','song-clear',{},'button soft')));}
function refreshSongResults(){document.getElementById('song-results')?.replaceWith(songResults());}
function refreshSongCompletion(){
  const results=document.getElementById('song-results');if(!results)return;
  const focused=document.activeElement,scroller=results.closest('.detail-content'),scrollTop=scroller?.scrollTop;
  // 移动原有歌曲行，保留筛选、焦点、滚动位置及其余交互节点。
  for(const button of results.querySelectorAll('[data-action="song-toggle"]')){
    const song=findSong(button.dataset.id);
    button.setAttribute('aria-pressed',String(songDone(song)));button.setAttribute('aria-label',songCompletionLabel(song));button.title=songCompletionLabel(song);
    button.closest('.song-row').classList.toggle('is-done',songDone(song));
  }
  const songs=songListSongs(),list=results.querySelector('.song-list');
  if(list){
    const rows=new Map([...list.children].map(row=>[row.dataset.songId,row]));
    list.append(...songs.map((song,i)=>{const row=rows.get(song.id);const number=row.querySelector('.song-number');if(number)number.textContent=String(i+1).padStart(2,'0');return row;}));
    if(results.contains(focused))focused.focus({preventScroll:true});
    if(scroller)scroller.scrollTop=scrollTop;
  }
  results.querySelector('.result-count').textContent=songCount(songs);
}
function songRouteLinks(){
  return readingFold('song-route-links','关联路线与使用阶段',h('div',{},songResources.flatMap(r=>r.appearances.map(a=>h('div',{class:'song-route-row'},h('div',{},routeChip(a.routeId),h('strong',{},stageLocation(stages.get(a.stageId))),levelText(a.level,r)?h('small',{},r.title+' · '+levelText(a.level,r)):null),h('div',{class:'song-route-actions'},btn('阶段详情','stage',{'data-id':a.stageId},'text-link'),compareAction(stages.get(a.stageId),'定位路线'))))),h('p',{class:'small-note'},'路线引用的是 SSS 系列；以下42首是补充选曲歌单。庆爸保留小小优趣 L1–3 的限定，单曲不自动对应该级别。')),false,'song-route-links');
}
function songFilters(){
  const categories=[{id:'all',label:'全部',songIds:SSS.songs},...SSS.categories,{id:'soundBook',label:'慢葫芦',songIds:SSS.soundBook.songs}];
  const topicLabel=()=> '歌曲主题：'+(S.songTopic==='all'?'全部主题':TOPICS.label(S.songSubtopic!=='all'?S.songSubtopic:S.songTopic))+(S.songActivity==='tpr'?' · TPR':'');
  const updateTopic=()=>{document.getElementById('song-topic-toggle')?.classList.toggle('active',S.songTopic!=='all'||S.songActivity!=='all');updatePopoverLabel('song-topic',topicLabel());};
  const picker=topicUI.picker({id:'song-topic',topic:S.songTopic,subtopic:S.songSubtopic,onchange:(topic,subtopic)=>{
    S.songTopic=topic;S.songSubtopic=subtopic;refreshSongResults();updateTopic();
  }});
  const search=h('input',{id:'song-search',type:'search',value:S.songSearch,placeholder:'英文歌名或生活场景','aria-label':isSoundBook()?'搜索慢葫芦歌曲':'搜索 SSS 歌曲',oninput:e=>{S.songSearch=e.target.value;refreshSongResults();document.getElementById('song-search-panel-toggle')?.classList.toggle('active',!!S.songSearch);}});
  return h('div',{class:'song-filters song-compact-filters'},
    h('div',{class:'song-tabs',role:'group','aria-label':'歌单分类'},categories.map(c=>{
      const name=c.label.replace(/\d+首/,'');
      return btn(['all','soundBook'].includes(c.id)?name:name+c.songIds.length,'song-category',{'data-category':c.id,'aria-label':name+'，'+c.songIds.length+'首',title:name+'，'+c.songIds.length+'首','aria-pressed':String(S.songCategory===c.id)},S.songCategory===c.id?'button primary':'button');
    })),
    h('div',{class:'song-filter-row'},
      !isSoundBook()?h('select',{id:'song-scene','aria-label':'按生活场景筛选歌曲',onchange:e=>{S.songScene=e.target.value;refreshSongResults();}},['all',...SSS.scenes].map(scene=>h('option',{value:scene,selected:S.songScene===scene},scene==='all'?'全部场景':scene))):null,
      libraryPopover('song-topic',topicLabel(),'主题',h('div',{},picker.element,!isSoundBook()?h('label',{class:'topic-activity-filter'},'活动方式',h('select',{id:'song-activity','aria-label':'歌曲活动方式',onchange:e=>{S.songActivity=e.currentTarget.value;refreshSongResults();updateTopic();}},h('option',{value:'all',selected:S.songActivity==='all'},'全部方式'),h('option',{value:'tpr',selected:S.songActivity==='tpr'},'TPR · 听指令做动作'))):null,topicUI.legend()),S.songTopic!=='all'||S.songActivity!=='all'),
      !isSoundBook()?h('button',{type:'button',id:'song-sound-book-filter',class:'library-filter-button'+(S.songSoundBookOnly?' active':''),'aria-label':'筛选慢葫芦重叠歌曲',title:'仅看与慢葫芦重叠的歌曲','aria-pressed':String(S.songSoundBookOnly),onclick:e=>{S.songSoundBookOnly=!S.songSoundBookOnly;const button=e.currentTarget;button.classList.toggle('active',S.songSoundBookOnly);button.setAttribute('aria-pressed',String(S.songSoundBookOnly));refreshSongResults();}},icon('gourd')):null,
      libraryPopover('song-search-panel','搜索歌曲',icon('search'),h('div',{class:'library-search-box'},search),!!S.songSearch),
      btn('↺','song-clear',{'aria-label':'重置歌单筛选',title:'重置歌单筛选'},'icon-button filter-reset'),
      libraryPopover('song-filter-info','歌单筛选说明与图例',icon('info'),h('div',{},h('p',{},'按你提供的图片整理，分类可以交叉；同一首歌只收录一次。'),h('p',{},'未完成在前，已完成在后；同一状态内保留原歌单顺序。“一天”按起床到摇篮曲排列；“大童”沿用图片分类，不作年龄或路线阶段门槛。'),soundBookLegend()))));
}
function songLibrary(){const context=S.modal.stageId?stages.get(S.modal.stageId):null,filters=songFilters(),heading=h('div',{class:'song-heading'+(isSoundBook()?' sound-book-heading':'')},h('div',{class:'eyebrow'},'SING, PLAY & REPEAT'),h('h2',{},isSoundBook()?'慢葫芦 · 听儿歌学英语':'跟着歌单，把儿歌唱进生活'));if(isSoundBook())heading.append(filters.querySelector('.song-filter-row'));return h('div',{class:'song-library'},context?h('div',{class:'song-context'},h('span',{},'来自：'+routes.get(context.routeId).name+' · '+stageName(context)),btn('回到这个阶段','stage',{'data-id':context.id},'text-link')):null,isSoundBook()?null:songRouteLinks(),heading,filters,songResults(),isSoundBook()?soundBookEvidence():h('details',{class:'song-source'},h('summary',{},'歌单出处 · 查看6张原图'),h('p',{class:'small-note'},SSS.attribution),h('div',{class:'source-thumbs'},SSS.source.previews.map(p=>btn([h('img',{src:asset(p.path),alt:'SSS 歌单截图 '+p.page,loading:'lazy'}),h('span',{},'截图 '+p.page)],'preview',{'data-source':SSS.source.id,'data-page':p.page},'')))),h('p',{class:'small-note'},isSoundBook()?'按书内2–51页排列；勾选只记录这本发声书的使用，不改变SSS或廖彩杏的阅读状态。':'资源入口来自 Super Simple 官方网站与视频；打开后可查看视频、歌词及配套活动，需要联网。'));
}
function stageResourceUnit(resourceId){
  const m=S.modal,stage=stages.get(m?.stageId);if(!stage)return null;
  if(m.unitKey)return practiceFindUnit(stage,m.unitKey)||null;
  // 合并节点的进度去重不能抹掉原阶段卡中的具体引用。
  const matches=practiceGroups(stage,computePracticeUnits(stage,false)).filter(unit=>unit.resourceId===resourceId&&(m.materialIndex===undefined||unit.item.originalIndex===Number(m.materialIndex)));
  return matches.length>1?{...matches[0],children:matches.flatMap(unit=>unit.children||[unit])}:matches[0]||null;
}
function stageResourceReading(unit){
  const m=S.modal,stage=stages.get(unit.stageId),units=unit.children||[unit];
  const selected=units.find(child=>child.key===m.stageReadingUnit)||units[0];
  const scope=practiceBookScope(selected),plan=scope&&readingPlanForResource(selected.resourceId,scope),bound=plan&&BP.scopeGroup(plan,scope)!==null;
  const candidates=bound?[]:practiceCatalogChoices(selected),candidate=candidates.length===1&&!candidates[0].alternative?candidates[0]:null;
  const viewingScope=bound?scope:candidate?.scope;
  const context=h('div',{class:'reading-stage-context'},h('p',{class:'small-note'},'来自：'+routes.get(stage.routeId).name+' · '+stage.title+' · '+unit.label),
    units.length>1?h('div',{class:'reading-plan-filters',role:'group','aria-label':'本阶段素材级别'},units.map(child=>h('button',{type:'button','aria-pressed':String(child.key===selected.key),onclick:()=>{
      m.stageReadingUnit=child.key;delete m.readingScope;delete m.readingGroup;delete m.readingBrowser;delete m.catalogBrowser;renderModal();
    }},child.partLevel?.label||child.partScope?.label||child.label))):null);
  if(viewingScope){
    m.readingScope??=viewingScope;
    return h('div',{},context,candidate?h('p',{class:'small-note'},'当前级别只有一份已收录完整书单，先展示该公共目录；未据此改变路线选版或阶段总量。'):null,readingPlanDetail(selected.resourceId));
  }
  const reference=resourceSeriesBooks(selected.resourceId,selected);
  return h('div',{},context,h('h2',{},selected.label),practiceCatalogLinks(selected),reference||h('p',{class:'small-note'},'该阶段引用尚未收录可对应的逐册书单；下方保留原文范围与出版资料，不以其他级别替代。'),
    readingFold('stage-material-info-'+selected.key,'素材资料与路线',()=>resourceDetail(selected.item.resource,true),false,'series-evidence'));
}
function resourceTopicEvidence(resource){
  if(resourceTopicLoader.ready)return topicUI.evidence('resource',resource);
  const modal=S.modal,body=h('div',{});
  const refresh=()=>{
    if(S.modal!==modal||!body.isConnected)return;
    if(resourceTopicLoader.ready){const content=topicUI.evidence('resource',resource);body.replaceChildren(...Array.from(content.childNodes).slice(1));}
    else body.replaceChildren(deferredContent(resourceTopicLoader,refresh));
  };
  return h('details',{class:'topic-evidence',ontoggle:e=>{if(e.target===e.currentTarget&&e.currentTarget.open)refresh();}},h('summary',{},'主题与句型依据'),body);
}
function resourceTopicInfo(resource){
  if(!TOPICS.entryTopics('resource',resource).length)return null;
  return h('section',{class:'detail-section'},h('h3',{},'主题与句型'),h('div',{class:'chips'},topicUI.tags(TOPICS.entryTopics('resource',resource))),studyGuideInfo(resource,{domain:'resource'}),resourceTopicEvidence(resource));
}
function resourceDetail(r,withoutReading=false,{bookCatalog=true}={}){if(!r)return h('p',{},'未找到这个素材。');
  const unit=!withoutReading?stageResourceUnit(r.id):null;
  if(unit?.bookEligible)return stageResourceReading(unit);
  if(!withoutReading&&!unit&&readingPlanForResource(r.id))return readingPlanDetail(r.id);
  if(r.liaoBookId&&!r.appearances.length){
    const book=window.EnglishLiao.findBook(LIAO,r.liaoBookId);
    return h('div',{},h('div',{class:'liao-detail-heading'},h('h2',{},materialUI.name(r.title,false)),liaoBookStatusControls(book.id),bookReadCountBadge(book.id,true)),bookCatalog?resourceBookCatalog(r):null,resourceTopicInfo(r),window.EnglishLiao.detail(LIAO,book,{h,asset,sourceBtn,onResource:openLiaoResource,fold:(key,title,body)=>readingFold(key,title,body,false,'series-evidence')}),r.cover?readingFold('liao-cover-'+book.id,'单本封面与原图',h('div',{},btn(h('img',{class:'detail-preview',src:asset(r.cover),alt:book.title+' 原书书目封面缩图'}),'resource-preview',{'data-id':r.id,'aria-label':'放大查看'+book.title+'的图片'},'detail-preview-trigger'),h('p',{class:'small-note'},book.coverEvidence)),false,'series-evidence'):null);
  }
const rel=C.relationships.filter(e=>e.from===r.id||e.to===r.id);const related=Array.from(new Set(rel.map(e=>e.from===r.id?e.to:e.from))).filter(id=>byId.has(id)&&id!==r.id);const record=S.records[r.id]||(r.mergedResourceIds||[]).map(id=>S.records[id]).find(Boolean)||{};return h('div',{},h('div',{class:'resource-detail-heading'},
    r.cover?h('div',{class:'resource-detail-cover'},btn(h('img',{class:'detail-preview',src:asset(r.cover),alt:r.title+'，'+coverLabel(r)}),'resource-preview',{id:'resource-preview-'+r.id,'data-id':r.id,'aria-label':'放大查看'+r.title+'的图片','aria-haspopup':'dialog',title:'点击放大查看'},'detail-preview-trigger')):null,
    h('div',{class:'resource-detail-title'},h('div',{class:'resource-detail-title-line'},h('h2',{},r.title),h('span',{class:'chip'},TYPES[r.type]||'其他')),
      h('div',{class:'resource-detail-actions',role:'group','aria-label':'素材操作'},btn(icon('network'),'resource-graph',{'data-id':r.id,'aria-label':'查看关联地图',title:'查看关联地图'},'icon-button')))),resourceTopicInfo(r),unit?resourceSeriesBooks(r.id,unit):null,bookCatalog?resourceBookCatalog(r):null,songResourceIds.has(r.id)?songLibraryEntry(r.id):null,priceReference(r),resourceStatusControl(r,true),withoutReading||unit?null:resourceSeriesBooks(r.id),seriesProgression(r),resourceVersionDetails(r),related.length?h('section',{class:'detail-section'},h('h3',{},'相关素材 · '+related.length),h('p',{class:'small-note'},'来自原文同阶段组合或上下阶段衔接，不是逐本与逐集配对。'),related.map(id=>btn([h('span',{},h('strong',{},byId.get(id).title),h('small',{},rel.find(e=>e.from===id||e.to===id)?.label||'原文同阶段组合')),icon('chevron')],'resource',{'data-id':id},'detail-resource-row'))):null,h('section',{class:'detail-section'},h('h3',{},'这份素材的小记录'),h('div',{class:'form-row'},h('label',{for:'resource-note'},'兴趣、已经用到的级别、下次想看的内容'),h('textarea',{id:'resource-note',maxlength:4000,placeholder:'例如：喜欢动物主题，今天读了……',oninput:e=>{S.records[r.id]=Object.assign({},S.records[r.id],{note:e.target.value});persist({delay:800});}},record.note||'')),h('p',{class:'small-note'},'自动保存在当前浏览器；单文件版与本地预览的记录分别保存。可在宝宝资料中导出备份。')));}
function activityDetail(index){const item=defaultChain()[index];const names=item.materialNames||[];return h('div',{},h('div',{class:'chips'},h('span',{class:'chip edited'},'整理建议'),h('span',{class:'chip'},String(item.minutes)+(typeof item.minutes==='number'?' 分钟':''))),h('h2',{style:{marginTop:'14px'}},item.title.replace(/^\d+\s*·\s*/,'')),h('p',{},item.description),names.some(name=>songResourceIds.has(findResource([name])?.id))?btn([icon('music'),'选择 SSS 儿歌 →'],'sss-songs',{'data-stage':item.stageId},'button soft'):null,h('section',{class:'detail-section'},h('h3',{},'可以这样做'),h('ul',{},(item.actionTips||[]).map(x=>h('li',{},x)))),h('section',{class:'detail-section'},h('h3',{},'对应素材'),names.map(name=>{const r=findResource([name]);return r?btn([h('span',{},h('strong',{},name),h('small',{},'查看套系、级别、原文和所有关联')),icon('chevron')],'resource',{'data-id':r.id,'data-stage':item.stageId},'detail-resource-row'):h('p',{class:'small-note'},name+' · 在阶段节点核对原文');})),h('section',{class:'detail-section'},h('h3',{},'回到原路线节点'),btn([h('span',{},h('strong',{},routes.get(item.routeId)?.name+' · '+stages.get(item.stageId)?.title),h('small',{},index===2?'此处是提前少量试读，不表示整个阶段已经适合。':'原文材料入口与完整同阶段组合')),icon('chevron')],'stage',{'data-id':item.stageId},'detail-resource-row')),h('p',{class:'small-note'},'可以只玩一项，或分散到生活中；宝宝愿意时再继续。'));}
function resourceRouteDetail(id,routeId){const r=byId.get(id),route=routes.get(routeId);return h('div',{},h('div',{class:'chips'},routeChip(routeId)),h('h2',{style:{marginTop:'14px'}},r.title),h('p',{},'这份素材在'+route.name+'中的全部引用'),r.appearances.filter(a=>a.routeId===routeId).map(a=>h('div',{class:'series-block'},materialStageLink(r,a),sourceBtn(a.sourceId||routeId,a.page||1))));}
function profileModal(){profileEditBase=sharedProfile.get();return h('div',{class:'modal-backdrop center-backdrop','data-action':'backdrop'},h('section',{class:'detail profile-modal',role:'dialog','aria-modal':'true','aria-labelledby':'profile-title'},h('form',{class:'profile-form',id:'profile-form'},h('div',{class:'profile-site-head'},btn(icon('close'),'close',{'aria-label':'关闭资料'},'icon-button')),h('h2',{id:'profile-title'},'宝宝资料 · 全站共用'),h('p',{},'名字与出生日期全站共用。'),h('div',{class:'form-row'},h('label',{for:'baby-name'},'怎么称呼宝宝'),h('input',{id:'baby-name',name:'name',value:namePart(),maxlength:30,required:true})),h('div',{class:'form-row'},h('label',{for:'baby-birth-date'},'出生日期'),h('input',{id:'baby-birth-date',name:'birthDate',type:'date',value:S.profile.birthDate,readonly:true})),h('div',{id:'profile-error',class:'form-error',role:'alert'}),h('div',{class:'form-actions'},btn([icon('download'),'备份'],'backup'),btn('关闭','close'),h('button',{type:'submit',class:'button primary'},'保存档案')))));}
function renderModal(){return renderBatch(renderModalContent);}
function renderModalContent(){
  if(S.modal?.kind?.startsWith('vocab-')&&!englishOwnerAuthenticated){S.modal=null;overlay.replaceChildren();return;}
  if(S.modal?.kind==='library-book'&&bookLoader.ready){const loader=bookDetailLoader(S.modal.id);if(!loader.ready){overlay.replaceChildren(detailShell('单本目录与主题依据',deferredContent(loader,()=>{if(S.modal?.kind==='library-book')renderModal();})));return;}}
  if(S.modal&&!byId.get(S.modal.id)?.liaoBookId&&!['profile','vocab-add','vocab-edit','vocab-import','vocab-categories','xhs-sync','sss-songs','liao-method','book-finder'].includes(S.modal.kind)&&!bookLoader.ready){overlay.replaceChildren(detailShell('正在加载书目',bookLoadingContent()));return;}if(!S.modal){overlay.replaceChildren();return;}const m=S.modal;if(m.kind==='profile'){overlay.replaceChildren(profileModal());return;}let body,label;if(m.kind==='book-finder'){body=bookFinderDetail();label='找书';}else if(m.kind==='xhs-sync'){body=readingSyncDetail();label='同步小花生进度';}else if(m.kind==='shelf-series'){body=shelfSeriesDetail(m.id);label='书架套系与逐本进度';}else if(m.kind==='liao-method'){body=window.EnglishLiao.method(LIAO,{h,icon,sourceBtn,onResource:openLiaoResource});label='这些素材怎么用';}else if(m.kind==='reading-plan'){body=readingPlanDetail(m.id);label='逐本阅读与进度';}else if(m.kind==='resource-progress'){body=resourceProgressDetail(m.id);label='素材真实进度';}else if(m.kind==='custom-book'){body=customBookForm();label='其他 · 个人素材';}else if(m.kind==='vocab-add'){body=vocabularyAddForm();label='新增语言记录';}else if(m.kind==='vocab-edit'){body=vocabularyEditForm();label='词条记录';}else if(m.kind==='vocab-import'){body=vocabularyImportForm();label='批量导入';}else if(m.kind==='vocab-categories'){m.categoryBase=vocabBase(V.categories(S.records).map(c=>V.CATEGORY+c.id));body=vocabularyCategoryForm();label='词汇分类';}else if(m.kind==='library-book'){body=libraryBookDetail(m.id);label='单本目录与主题依据';}else if(m.kind==='resource-books'){body=resourceBookCatalog(byId.get(m.id),true);label='级别与册数';}else if(m.kind==='practice-books'){body=practiceBookForm();label='数量、记录规则与来源';}else if(m.kind==='practice-entry'){body=practiceSessionForm();label='庆爸 · 时间与素材记录';}else if(m.kind==='practice-note'){body=practiceNoteForm();label='路线素材进度';}else if(m.kind==='sss-songs'){body=songLibrary();label=isSoundBook()?'慢葫芦 · 听儿歌学英语':'SSS 儿歌 · 分类歌单与官方资源';}else if(m.kind==='activity'){body=activityDetail(Number(m.id));label='今天的小链路 · 活动与对应节点';}else if(m.kind==='stage'){body=stageDetail(stages.get(m.id));label='阶段详情 · 完整素材与使用方法';}else if(m.kind==='resource-route'){body=resourceRouteDetail(m.id,m.routeId);label='素材在路线中的位置';}else{body=resourceDetail(byId.get(m.id));label='素材详情 · 套系与关联';}if(['resource','reading-plan','library-book','shelf-series','resource-progress'].includes(m.kind))body.append(libraryDetailLegend());const shell=detailShell(label,organizeDetail(body,m.kind,m.id));if(['book-finder','xhs-sync','shelf-series','liao-method','reading-plan','resource-progress','library-book','resource-books','custom-book','practice-books','vocab-add','vocab-edit','vocab-import','vocab-categories'].includes(m.kind)){shell.classList.add('center-backdrop');shell.querySelector('.detail').classList.add('price-modal');}overlay.replaceChildren(shell);}
let previewFocus=null;
function previewSource(preview){
  if(preview.sourceId==='low-age'){
    const data=window.ROADMAP_RAW['low-age'];
    return {...src('low-age'),title:data.title,previews:data.stages.map((stage,index)=>({page:index+1,title:stage.title,fields:stage.sourceFields,groups:stage.sourceGroups,note:data.notes[0]}))};
  }
  if(preview.helloMaterialId){const item=window.ROADMAP_RAW.helloReading.materialCards?.items.find(item=>item.id===preview.helloMaterialId);if(!item)return null;const path=item.preview||item.file,label=window.EnglishHello.materialLabel(item),basis=typeof item.evidence==='string'?item.evidence:item.evidence?.basis;return {title:item.title.endsWith(' · '+label)?item.title:item.title+' · '+label,file:item.file,previews:[{page:item.sourcePages?.[0]||1,path,alt:item.title+' '+label,note:[item.note,Array.isArray(basis)?basis.join('；'):basis].filter(Boolean).join(' · ')}]};}
  if(preview.helloRhymeId){const rhyme=window.ROADMAP_RAW.helloReading.rhymes.find(r=>r.id===preview.helloRhymeId);return rhyme?.card?.file?{title:rhyme.title+' · 带读汇总页',file:rhyme.card.file,previews:[{page:1,path:rhyme.card.file,alt:rhyme.title+'带读汇总页原图'}]}:null;}
  if(!preview.resourceId){
    const source=BOOKS.sources.find(s=>s.id===preview.sourceId);
    return source?.images?.length?{title:source.title,file:source.images[0].path,previews:source.images.map(image=>({...image,note:image.caption}))}:src(preview.sourceId);
  }
  const resource=byId.get(preview.resourceId);
  return resource?.cover?{title:resource.title,file:resource.cover,previews:[{page:1,path:resource.cover,alt:resource.title+'，'+coverLabel(resource)}]}:null;
}
function showPreview(sourceId,page,resourceId,helloRhymeId,helloMaterialId){
  const source=previewSource({sourceId,resourceId,helloRhymeId,helloMaterialId});
  if(sourceId==='low-age'&&S.view==='routes'&&stages.get(S.compareStage)?.routeId==='low-age')page=stages.get(S.compareStage).order;
  if(helloMaterialId&&/\.pdf(?:[?#]|$)/i.test(source?.file||'')&&window.EnglishFilePreview.open(source.file.split('#')[0]+'#page='+(source.previews[0]?.page||1),source.title))return;
  const p=source?.previews.find(x=>x.page===Number(page))||source?.previews[0];if(!p)return;
  if(!S.preview){previewFocus=document.activeElement;el.inert=true;overlay.inert=true;}
  S.preview={sourceId,resourceId,helloRhymeId,helloMaterialId,page:p.page,zoom:100};document.body.style.overflow='hidden';renderPreview();
  previewRoot.querySelector('[data-action="close-preview"]')?.focus({preventScroll:true});
}
function closePreview(){
  S.preview=null;previewRoot.replaceChildren();el.inert=false;overlay.inert=false;
  if(!S.modal)document.body.style.overflow='';
  if(previewFocus?.isConnected)previewFocus.focus({preventScroll:true});previewFocus=null;
}
function renderPreview(){
  const p=S.preview;if(!p){previewRoot.replaceChildren();return;}
  const source=previewSource(p),index=source.previews.findIndex(x=>x.page===p.page),current=source.previews[index],text=!!current.groups;
  const active=previewRoot.contains(document.activeElement)?document.activeElement:null;
  const focusAction=active?.dataset.action,focusSelect=active?.tagName==='SELECT';
  const previous=previewRoot.querySelector('.preview-scroll'),scroll=previous?{left:previous.scrollLeft,top:previous.scrollTop}:null;
  const width=Math.min(window.innerWidth-32,1100)*p.zoom/100;
  previewRoot.replaceChildren(h('section',{class:'modal-backdrop preview-backdrop',role:'dialog','aria-modal':'true','aria-label':'原始资料放大预览'},
    h('header',{class:'preview-top'},h('h3',{},source.title+' · '+(text?current.title:source.previews.length>1?'第 '+p.page+' 页':'原图')),
      btn(icon('close'),'close-preview',{'aria-label':'关闭预览'},'icon-button preview-close'),
      h('div',{class:'preview-controls'},
        source.previews.length>1?h('div',{class:'preview-control-group'},btn('←','preview-prev',{disabled:index===0,'aria-label':'上一页'}),
          h('select',{'aria-label':text?'选择原文阶段':'选择原文页码',onchange:e=>{S.preview.page=Number(e.target.value);renderPreview();}},source.previews.map(x=>h('option',{value:x.page,selected:x.page===p.page},text?x.title:'第 '+x.page+' 页'))),
          btn('→','preview-next',{disabled:index===source.previews.length-1,'aria-label':'下一页'})):null,
        !text?h('div',{class:'preview-control-group'},btn('−','zoom-out',{disabled:p.zoom===50,'aria-label':'缩小'}),h('output',{'aria-label':'缩放比例'},p.zoom+'%'),btn('+','zoom-in',{disabled:p.zoom===250,'aria-label':'放大'})):null,
        h('a',{class:'button',href:asset(source.file)+(source.file.endsWith('.pdf')?'#page='+p.page:''),download:text?'低幼路线原表.xlsx':null,target:text?null:'_blank',rel:'noopener'},text?'下载 Excel':'原文件'))),
    h('div',{class:'preview-scroll'+(text?' source-text-scroll':''),onclick:e=>{if(e.target===e.currentTarget&&!text)closePreview();}},text?h('article',{class:'source-text-sheet'},h('h2',{},current.title),[...current.fields,...current.groups].map(group=>h('section',{},h('h3',{},group.label),h('small',{},'活动复盘表!'+group.range),h('p',{},group.text==='/'?'／':group.text))),h('details',{},h('summary',{},'使用说明'),h('p',{},current.note))):h('img',{src:asset(current.path),alt:current.alt||source.title+'第'+p.page+'页',style:{width:width+'px'}})),
    h('footer',{class:'preview-footer'},text?'Excel 单元格原文，按阶段阅读。':current.note||((source.previews.length>1?'左右键翻页，':'')+'＋ / － 缩放，Esc 或点击图片外空白关闭。'))));
  if(scroll)previewRoot.querySelector('.preview-scroll').scrollTo(scroll.left,scroll.top);
  const focus=focusAction?previewRoot.querySelector('[data-action="'+focusAction+'"]'):focusSelect?previewRoot.querySelector('select'):null;
  if(active)(focus&&!focus.disabled?focus:previewRoot.querySelector('[data-action="close-preview"]'))?.focus({preventScroll:true});
}
function navigate(view,{keepPracticeStage=false,collection='routes'}={}){if(!keepPracticeStage&&['xu-progress','qing-progress','low-age-progress'].includes(view))delete S.practiceStages[view.replace('-progress','')+':'+(view==='xu-progress'?S.practiceDomain:'listening')];S.view=view;S.route='all';if(view==='library'){libraryCollection=collection;S.type='all';S.age='all';S.libraryStageScope='lower';S.libraryTopic='all';S.librarySubtopic='all';S.librarySeries='all';S.librarySeriesScroll=0;S.libraryBookMode=false;}render();window.scrollTo(0,0);history.replaceState(null,'','#'+view+(view==='library'&&collection!=='routes'?'?collection='+collection:''));}
async function backup(){
  const payload={version:1,exportedAt:new Date().toISOString(),profile:S.profile,favorites:legacyFavorites,records:S.records};
  const content=JSON.stringify(payload,null,2),filename='小芽英语-启蒙记录备份.json';
  if(['127.0.0.1','localhost'].includes(location.hostname)&&location.protocol==='http:'){
    try{
      const response=await fetch('/__local-backup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({filename,content})});
      if(!response.ok)throw new Error('备份未能保存到育儿目录，请确认本地记录服务正在运行后重试。');
      const result=await response.json();if(!result.saved||!result.path)throw new Error('备份未收到保存确认，请重试。');
      toast('备份已保存：'+result.path);
    }catch(error){toast(error.message);}
    return;
  }
  const url=URL.createObjectURL(new Blob([content],{type:'application/json'}));const a=h('a',{href:url,download:filename});a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('已导出宝宝档案和素材小记录');
}
document.addEventListener('click',e=>{const target=e.target.closest('[data-action]');if(!target)return;const action=target.dataset.action;if(target.tagName==='A')e.preventDefault();if(action==='backdrop'){if(e.target!==target)return;closeModal();return;}if(action.startsWith('vocab-')){vocabularyAction(target);return;}const id=target.dataset.id;if(action==='reading-plan'){openModal('reading-plan',id,{stageId:target.dataset.stage,readingScope:target.dataset.readingScope?JSON.parse(target.dataset.readingScope):null});return;}if(action==='resource-progress'){openModal('resource-progress',id);return;}if(action==='library-book'){openModal('library-book',id);return;}if(action==='resource-books'){openModal('resource-books',id);return;}if(action==='custom-book-edit'){openModal('custom-book',id);return;}switch(action){case 'select-compare-stage':{const journeyScroll=target.hasAttribute('data-journey')?target.closest('ol').scrollLeft:null;if(journeyScroll!==null)setRouteStagesOpen(false);S.compareStage=id;openBrowseStage(id);render();if(journeyScroll!==null){const step=document.getElementById('stage-step-'+id);if(step){step.closest('ol').scrollLeft=journeyScroll;step.focus({preventScroll:true});}}break;}case 'view':navigate(target.dataset.view);break;case 'route':S.route=target.dataset.route;mobileRouteTab=S.route==='all'?null:S.route;if(S.route!=='all')S.compareRoute=S.route;S.compareStage=null;S.view='routes';render();window.scrollTo(0,0);break;case 'route-domain':S.routeDomain=target.dataset.domain;if(target.dataset.routeContext){S.compareRoute=target.dataset.routeContext;S.route=target.dataset.routeContext;mobileRouteTab=target.dataset.routeContext;}S.compareStage=null;navigate('routes');requestAnimationFrame(()=>document.querySelector('.route-domain-options [data-domain="'+S.routeDomain+'"]')?.focus({preventScroll:true}));break;case 'roadmap-mode':{const routeId=browseRoute().id,all=!!readingFolds.get(routeExpansionKey());S.route=routeId;S.compareRoute=routeId;S.roadmapMode=target.dataset.mode;readingFolds.set(routeExpansionKey(),all);render();document.getElementById('route-mode-toggle')?.focus({preventScroll:true});break;}case 'compare-stage':{closeModal();const st=stages.get(id);mobileRouteTab=st.routeId;const domains=[...window.ROADMAP_RAW.routePlan.domains].sort((a,b)=>Number(b.id===S.routeDomain)-Number(a.id===S.routeDomain));const domain=domains.find(d=>EnglishModel.getRoutePlan(C,st.routeId,d.id)?.stageIds.includes(id))||domains.find(d=>EnglishModel.getRoutePlan(C,st.routeId,d.id)?.supportingStageIds.includes(id));S.routeDomain=domain?.id||st.domain||'listening';S.compareRoute=st.routeId;const plan=EnglishModel.getRoutePlan(C,st.routeId,S.routeDomain,S.profile);const node=plan.stages.find(s=>s.id===id||s.raw.sourceStageId===id||s.sourceStageIds?.includes(id));S.compareStage=node?.id||null;if(node)openBrowseStage(node.id);S.roadmapMode='compare';navigate('routes');requestAnimationFrame(()=>document.getElementById('compare-'+S.compareStage)?.scrollIntoView({block:'start',behavior:'smooth'}));break;}case 'shared-library':S.sharedOnly=true;S.search='';navigate('library');break;case 'shared-filter':S.sharedOnly=!S.sharedOnly;render();break;case 'profile':openModal('profile');break;case 'close':closeModal();break;case 'modal-back':backModal();break;case 'stage':openModal('stage',id);break;case 'resource':openModal('resource',id,{stageId:target.dataset.stage,unitKey:target.dataset.unit,materialIndex:target.dataset.materialIndex});break;case 'sss-songs':{const parent=S.modal;const stageId=target.dataset.stage||(parent?.kind==='stage'?parent.id:null);if(target.dataset.category){S.songCategory=target.dataset.category;S.songScene='all';S.songSearch='';S.songTopic='all';S.songSubtopic='all';S.songActivity='all';}openModal('sss-songs',id||SSS.resourceId,{stageId});break;}case 'song-category':S.songCategory=target.dataset.category;S.songScene='all';renderModal();overlay.querySelector('[data-category="'+S.songCategory+'"]')?.focus({preventScroll:true});break;case 'song-clear':S.songSoundBookOnly=false;S.soundBookOverlap='all';S.songCategory=isSoundBook()?'soundBook':'all';S.songScene='all';S.songSearch='';S.songTopic='all';S.songSubtopic='all';S.songActivity='all';renderModal();overlay.querySelector('#song-search-panel-toggle')?.focus({preventScroll:true});break;case 'activity':openModal('activity',id);break;case 'resource-route':openModal('resource-route',id,{routeId:target.dataset.route});break;case 'type':S.type=target.dataset.type;render();break;case 'clear-filters':resetLibraryFilters();break;case 'search':focusEnglishSearch();break;case 'preview':showPreview(target.dataset.source,target.dataset.page);break;case 'resource-preview':showPreview(null,1,id);break;case 'hello-rhyme-preview':showPreview(null,1,null,id);break;case 'hello-material-preview':showPreview(null,1,null,null,id);break;case 'close-preview':closePreview();break;case 'preview-prev':case 'preview-next':{const source=previewSource(S.preview);const i=source.previews.findIndex(p=>p.page===S.preview.page);const n=i+(action==='preview-prev'?-1:1);if(source.previews[n]){S.preview.page=source.previews[n].page;renderPreview();}break;}case 'zoom-in':case 'zoom-out':S.preview.zoom=Math.min(250,Math.max(50,S.preview.zoom+(action==='zoom-in'?25:-25)));renderPreview();break;case 'relation-mode':S.relationMode=target.dataset.mode;S.relationPage=0;render();break;case 'age-index':S.relationMode='age';S.view='relations';render();window.scrollTo(0,0);break;case 'resource-graph':closeModal();S.relationMode='resource';S.focus=id;S.relationPage=0;S.view='relations';render();window.scrollTo(0,0);break;case 'graph-focus':S.focus=target.dataset.resource;S.relationPage=0;render();break;case 'graph-page':S.relationPage=Math.max(0,S.relationPage+Number(target.dataset.delta));render();break;case 'mode':S.profile.mode=target.dataset.mode;persist();render();break;case 'backup':backup();break;}});
document.addEventListener('submit',async e=>{if(e.target.id.startsWith('vocabulary-')||e.target.classList.contains('vocabulary-category-row')){e.preventDefault();vocabularySubmit(e.target);return;}if(['practice-session-form','practice-note-form'].includes(e.target.id)){e.preventDefault();savePracticeForm(e.target);return;}if(e.target.id!=='profile-form')return;e.preventDefault();const f=new FormData(e.target),birth=String(f.get('birthDate'));let a=null;try{a=EnglishModel.getAge(birth);}catch{}if(!a){document.getElementById('profile-error').textContent='请检查宝宝的出生日期。';return;}try{await sharedProfile.save({name:String(f.get('name')).trim()||'宝宝',birthDate:birth},profileEditBase);S.profile=Object.assign({},S.profile,sharedProfile.get());if(!persist())return;closeModal();render();toast('已更新全站宝宝资料');}catch(error){document.getElementById('profile-error').textContent=error.message;}});
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-action]');if(!button)return;
  const action=button.dataset.action;
  if(action==='liao-toggle'){
    const id=button.dataset.id;if(!window.EnglishLiao.findBook(LIAO,id))return;
    if(savePracticeRecords(BP.manualUpdate(S.records,id,!liaoBookDone(id),BOOKS))){
      if(S.view==='library'&&['routes','all'].includes(libraryCollection)&&S.materialStatus!=='all'){
        document.querySelector('.library-results')?.replaceWith(libraryResults());
      }
      refreshLiaoCompletion();
    }
  }else if(action==='liao-internalize'){
    const id=button.dataset.id;if(!window.EnglishLiao.findBook(LIAO,id))return;
    if(savePracticeRecords(BP.internalizationUpdate(S.records,id,!BP.internalized(S.records,id))))refreshLiaoCompletion();
  }else if(action==='song-toggle'){
    const song=findSong(button.dataset.id);if(!song)return;
    const key=P.SONG+song.id;
    if(savePracticeRecords({[key]:{...S.records[key],status:songDone(song)?'not-started':'done',note:S.records[key]?.note||''}})){if(S.view==='xu-progress')render();refreshSongCompletion();}
  }else if(action==='practice-add')openModal('practice-entry',P.SESSION+'qing:'+crypto.randomUUID(),{stageId:button.dataset.stage,unitKey:button.dataset.unit||'',date:button.dataset.date||''});
  else if(action==='practice-stat-group'){const s=practiceStatState();practiceStatsChange({group:s.group===button.dataset.group?'':button.dataset.group});}
  else if(action==='practice-stat-range'){const s=practiceStatState(),same=s.focusFrom===button.dataset.from&&s.focusTo===button.dataset.to;practiceStatsChange({focusFrom:same?'':button.dataset.from,focusTo:same?'':button.dataset.to});}
  else if(action==='practice-edit')openModal('practice-entry',button.dataset.id);
  else if(action==='practice-book-scope')openModal('practice-books',button.dataset.unit,{stageId:button.dataset.stage});
  else if(action==='practice-note')openModal('practice-note',button.dataset.unit,{stageId:button.dataset.stage,unitKey:button.dataset.unit});
  else if(action==='practice-domain'){S.practiceDomain=button.dataset.domain;delete S.practiceStages['xu:'+S.practiceDomain];render();}
  else if(action==='practice-stage'){S.practiceStages[button.dataset.routeKey]=button.dataset.stage;if(button.dataset.routeKey==='qing:listening'&&practiceStatState().scope==='stage')Object.assign(S.practiceStats,{group:'',focusFrom:'',focusTo:''});S.practiceLogLimit=12;render();document.querySelector('.practice-stage-picker')?.scrollIntoView({block:'start',behavior:'smooth'});}
  else if(action==='practice-jump'){if(!closeModal())return;const routeId=button.dataset.route,domain=button.dataset.domain;S.practiceDomain=domain;S.practiceStages[routeId+':'+domain]=button.dataset.stage;navigate(routeId+'-progress',{keepPracticeStage:true});}
  else if(action==='practice-history'){const fold=document.querySelector('.practice-history');fold.open=true;readingFolds.set(fold.dataset.foldKey||'practice-stat-history',true);fold.scrollIntoView({block:'start',behavior:'smooth'});}
  else if(action==='practice-delete'){
    const id=button.dataset.id,old=S.records[id];
    if(S.modal.base!==JSON.stringify(old)){document.getElementById('practice-error').textContent='记录已在其他页面更新，请重新核对。';return;}
    if(!savePracticeRecords({[id]:{...old,status:'not-started'}}))return;
    overlay.querySelector('form').dataset.dirty='false';closeModal();render();toast('已删除这条记录');
    document.getElementById('toast')?.append(btn('撤销','practice-undo',{},'text-link'));
    practiceUndo={id,old};
  }else if(action==='practice-undo'&&practiceUndo){const {id,old}=practiceUndo;if(JSON.stringify(S.records[id])!==JSON.stringify({...old,status:'not-started'})){toast('记录已更新，请重新核对。');return;}if(savePracticeRecords({[id]:old})){practiceUndo=null;render();toast('已恢复记录');}}
});
let practiceUndo=null;
window.addEventListener('beforeunload',e=>{if(overlay.querySelector('.practice-form[data-dirty="true"]')){e.preventDefault();e.returnValue='';}});
document.addEventListener('keydown',e=>{if(window.XiaoyaSite.navigationOpen())return;if(e.key==='Escape'){if(S.preview)closePreview();else closeModal();return;}if(S.preview){if(e.key==='Tab'){const nodes=Array.from(previewRoot.querySelectorAll('button:not([disabled]),select,a[href],summary')).filter(n=>n.getClientRects().length);const first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}return;}if(e.target.tagName==='SELECT')return;const map={ArrowLeft:'preview-prev',ArrowRight:'preview-next','+':'zoom-in','=':'zoom-in','-':'zoom-out'};const act=map[e.key];if(act){e.preventDefault();previewRoot.querySelector('[data-action="'+act+'"]')?.click();}return;}if((e.metaKey||e.ctrlKey)&&e.key==='k'){e.preventDefault();focusEnglishSearch();}if(S.modal&&e.key==='Tab'){const nodes=Array.from(overlay.querySelectorAll('button:not([disabled]),input,select,textarea,a[href],summary')).filter(n=>n.getClientRects().length);if(!nodes.length)return;const first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
window.addEventListener('resize',()=>{if(S.preview)renderPreview();});
const [hash,hashQuery='']=location.hash.slice(1).split('?');if(NAV.some(x=>x[0]===hash))S.view=hash;if(hash==='library'&&['routes','hello','liao','other','all'].includes(new URLSearchParams(hashQuery).get('collection')))libraryCollection=new URLSearchParams(hashQuery).get('collection');
const ageCaseKey=()=>JSON.stringify(C.routes.map(r=>{const context=routeAgeCase(r.id);return [r.id,context.status,context.ageCase?.id];}));
let visibleAgeCaseKey=ageCaseKey();
function refreshAgeCases(){const next=ageCaseKey();if(next!==visibleAgeCaseKey){visibleAgeCaseKey=next;resourceProgressCache=null;render();if(S.modal?.kind==='stage')renderModal();else refreshResourceProgressModal();}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshAgeCases();});
window.addEventListener('focus',refreshAgeCases);
window.addEventListener('pageshow',refreshAgeCases);
sharedProfile.subscribe((profile,error)=>{if(error){toast(error.message);return;}if(Object.entries(profile).every(([key,value])=>S.profile[key]===value))return;Object.assign(S.profile,profile);visibleAgeCaseKey=ageCaseKey();render();if(S.modal?.kind==='stage')renderModal();else refreshResourceProgressModal();});
async function openSearchResult(entry){
  if(closeModal()===false)return;
  const params=new URLSearchParams(entry.href.split('?').slice(1).join('?'));
  const book=params.get('book'),resource=params.get('resource'),stage=params.get('stage'),song=params.get('song'),hello=params.get('hello'),custom=params.get('custom'),shelf=params.get('shelf');
  if(book){await bookLoader.load();S.view='library';render();openModal('library-book',book);}
  else if(resource){S.view='library';render();openModal('resource',resource);}
  else if(stage){S.view='routes';render();openModal('stage',stage);}
  else if(song){S.songCategory=SSS.soundBook.songs.some(item=>item.id===song)?'soundBook':'all';S.soundBookOverlap='all';S.songSearch=findSong(song)?.title||'';S.songTopic='all';S.songSubtopic='all';S.songScene='all';openModal('sss-songs',SSS.resourceId);}
  else if(params.get('method')==='liao'){libraryCollection='liao';S.view='library';render();openModal('liao-method');}
  else if(hello){await helloLoader.load();libraryCollection='hello';S.view='library';window.EnglishHello.selectBook(hello);render();}
  else if(custom){libraryCollection='other';S.view='library';render();openModal('custom-book',custom);}
  else if(shelf){await bookLoader.load();const group=shelfGroups().find(item=>item.books.some(book=>book.bookId===shelf));libraryCollection='other';S.view='library';render();if(group)openModal('shelf-series',group.id);else{const entry=window.EnglishShelfLibrary.metadata(S.records).find(book=>book.bookId===shelf),match=entry&&BP.matchEntry(READING,entry,BOOKS,window.ROADMAP_RAW.resourceVolumes).candidates[0];if(match){const resource=C.resources.find(item=>item.liaoBookId===match.publicBookId);openModal(resource?'resource':'library-book',resource?.id||match.publicBookId);}else{const sameTitle=entry&&C.resources.filter(item=>[item.title,...(item.aliases||[])].some(title=>BP.normalize(title)===BP.normalize(entry.title)));if(sameTitle?.length===1){openModal('resource',sameTitle[0].id);toast('打开同名公共资料，请核对版本；未更改阅读记录。');}else toast('当前记录未找到此书，请确认已同步。');}}}
}
window.EnglishApp={catalog:C,state:S,render,asset,openSearchResult};render();
if(['book','resource','stage','song','hello','custom','shelf','method'].some(key=>new URLSearchParams(hashQuery).has(key)))void openSearchResult({href:'?'+hashQuery}).catch(error=>toast(error.message));
try{await sharedProfileReady;}catch(error){toast(error.message);}profileReady=true;
siteSync=window.XiaoyaSync.createClient({siteRoot:window.XIAOYA_SITE_ROOT,profileClient:sharedProfile});
const automaticReadingSync=window.EnglishXiaohuashengSync.onPageOpen({getState:()=>siteSync.getState('english'),synchronize:()=>syncXiaohuashengRead({automatic:true})});
const tryAutomaticReadingSync=()=>void automaticReadingSync().catch(()=>{});
void siteSync.ready.then(()=>{void refreshEnglishOwnerAuth();if(S.modal?.kind==='book-finder')void loadBookFinder(S.modal);tryAutomaticReadingSync();});
siteSync.subscribe(area=>{
  if(area==='auth')void refreshEnglishOwnerAuth();
  if(area==='auth'&&S.modal?.kind==='book-finder')void loadBookFinder(S.modal);
  if(['auth','sync-state','english'].includes(area))tryAutomaticReadingSync();
  if(area!=='english')return;
  try{
    const next=JSON.parse(localStorage.getItem('little-leaf-english-v1'));
    if(!next)return;
    Object.assign(S.profile,next.profile,sharedProfile.get());legacyFavorites=next.favorites||[];S.records=next.records||{};
    render();
    refreshSongCompletion();
    refreshLiaoCompletion();
    // 正在编辑的详情保留 DOM；输入框同步时保留光标。
    const id=S.modal?.kind==='resource'?S.modal.id:null;
    const note=id&&document.getElementById('resource-note');
    if(note&&document.activeElement!==note)note.value=S.records[id]?.note||'';
    const status=id&&document.getElementById('status-detail-'+id);
    if(status)status.closest('.material-status-control').replaceWith(resourceStatusControl(byId.get(id),true));
    refreshResourceProgressModal();
  }catch(error){toast('同步内容未能读取：'+error.message);}
});
siteShell.globalActions.replaceChildren(englishGlobalActions());siteShell.actions.replaceChildren(englishActions());
})().catch(error=>{console.error(error);window.EnglishStartupFailed?.();});
