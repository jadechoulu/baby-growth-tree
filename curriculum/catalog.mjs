// 英语继续引用原公共书目；全科执行状态不代替单册完成事实。
export const englishResources = {
 raz:'resource-1qnd5uh', oxford:'resource-1n3ix1n', 'little-critter':'resource-1hwgnzy',
 'elephant-piggie':'resource-e87t8v', 'pete-cat':'resource-1hwirew', 'fly-guy':'resource-1ukyalh',
 'frog-toad':'resource-var8qr', mercy:'resource-cy521f', winnie:'resource-45qugp', owl:'resource-152pfrt',
 robot:'resource-1b0dlwg', 'press-start':'resource-sfumgq', 'magic-tree':'resource-1mnq6y8', 'dragon-masters':'resource-4meiec',
 'pearson-basic':'resource-1nuqi5t'
};
export const englishPlanSelectors = { 'pearson-basic': plan => /基础词汇/.test(plan.edition) };
export const catalogIds = [...new Set([...Object.keys(englishResources),'little-sheep','mobi-reading','mobi-math','mobi-calculation','shichida','seven-skills','dogman','nate','amelia','zebra','poetry-shelf'])];
const levelCatalogIds=new Set(['raz','oxford']);
const levelRank=value=>{const text=String(value||'').trim().toLowerCase();if(text==='aa')return 0;if(/^[a-z]$/.test(text))return text.charCodeAt(0)-96;const number=Number(text);return Number.isFinite(number)&&text!==''?number:1000;};
const groupLevel=group=>[...(group.levels||[])].sort((a,b)=>levelRank(a)-levelRank(b))[0]??group.books?.find(book=>book.level)?.level??'';
const sortLevels=groups=>[...groups].sort((a,b)=>levelRank(groupLevel(a))-levelRank(groupLevel(b))||String(a.title).localeCompare(String(b.title),'zh-CN'));
export function publicLevelsFor(id, groups) {
 if(!levelCatalogIds.has(id))return [];
 const levels=[...new Set(groups.filter(group=>!group.virtual).flatMap(group=>group.levels||[]))].filter(Boolean);
 return levels.sort((a,b)=>levelRank(a)-levelRank(b)||String(a).localeCompare(String(b),'zh-CN')).map(level=>id==='oxford'?`L${level}`:String(level).toUpperCase());
}
export function groupsFor(groups, item, phase = '', scope = 'planned') {
 let selected=groups.filter(group=>group.grades.includes(item.ref.grade)&&!group.virtual);
 if(scope==='all'){
  if(levelCatalogIds.has(item.id))return sortLevels(selected);
  return selected;
 }
 if(item.id==='raz') {
  const levels={junior:['D','E','F'],middle:['G','H','I','J'],senior:['K','L']}[item.ref.grade];
  selected=selected.filter(group=>group.levels.some(level=>levels.includes(level)));
  if(phase==='autumn')selected=selected.filter(group=>group.levels.includes('D'));
  if(phase==='spring')selected=selected.filter(group=>group.levels.some(level=>['E','F'].includes(level)));
 }
 if(item.id==='oxford') {
  const levels={junior:['3','4','5'],middle:['6','7','8'],senior:['9']}[item.ref.grade];
  selected=selected.map(group=>({...group,books:group.books.filter(book=>levels.includes(book.level)&&(!phase||phase==='autumn'&&['3','4'].includes(book.level)||phase==='spring'&&book.level==='5'))})).filter(group=>group.books.length);
 }
 if(item.id==='little-sheep'&&item.ref.grade==='junior'&&phase)selected=selected.filter(group=>phase==='autumn'?group.title==='第1级':phase==='spring'?['第2级','第3级'].includes(group.title):true);
 return levelCatalogIds.has(item.id)?sortLevels(selected):selected;
}
export const bookKey = book => 'book:'+book.id;
export function ownBookState(records, book) { return records[bookKey(book)]?.status==='done'; }
export function ownBookUpdate(book, done) { return {[bookKey(book)]:{status:done?'done':'planned'}}; }
const requests = new Map();
export function loadCatalog(id) {
 if(!catalogIds.includes(id))return Promise.resolve({groups:[]});
 if(!requests.has(id))requests.set(id,fetch(new URL('./catalogs/'+id+'.json',import.meta.url),{signal:AbortSignal.timeout(20000)}).then(response=>{if(!response.ok)throw new Error('目录读取失败，请重试。');return response.json();}).catch(error=>{requests.delete(id);throw error;}));
 return requests.get(id);
}
