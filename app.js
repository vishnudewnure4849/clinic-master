'use strict';const $=id=>document.getElementById(id),D=window.CLINIC_DEPARTMENTS,E=window.CLINIC_ENTRIES;let stream='',mode='all';function get(k,d){try{return JSON.parse(localStorage.getItem('clinic-'+k))??d}catch{return d}}function put(k,v){try{localStorage.setItem('clinic-'+k,JSON.stringify(v))}catch{}}function el(tag,t,cls){let n=document.createElement(tag);n.textContent=t;if(cls)n.className=cls;return n}function btn(t,fn){let n=el('button',t);n.onclick=fn;return n}function render(){let q=$('search').value.trim().toLowerCase();$('detail').hidden=true;$('departments').replaceChildren();$('results').replaceChildren();let show=mode==='all'&&!stream&&!q;$('sectionTitle').textContent=show?'14 training departments':mode==='saved'?'Bookmarks':mode==='recent'?'Recently viewed':stream?D.find(x=>x[0]===stream)[1]:'Search results';if(show){for(let [id,name,desc] of D){let b=btn('',()=>{stream=id;render()});b.className='tile';b.append(el('span',id,'code'),el('strong',name),el('small',desc),el('small',E.filter(x=>x.stream===id).length+' entries'));$('departments').append(b)}return}let a=E.filter(x=>(!stream||x.stream===stream)&&(!q||[x.id,x.title,...(x.keywords||[]),...(x.sections||[]).map(s=>s.text)].join(' ').toLowerCase().includes(q)));if(mode==='saved')a=a.filter(x=>get('saved',[]).includes(x.id));if(mode==='recent'){let ids=get('recent',[]);a=a.filter(x=>ids.includes(x.id)).sort((x,y)=>ids.indexOf(x.id)-ids.indexOf(y.id))}if(!a.length)$('results').append(el('p',q?'No matching reviewed entries.':'No entries yet. Completed, reviewed learning topics will be added here.'));for(let x of a){let n=el('div','','entry');n.append(el('small',x.id+' · '+x.stream),el('h3',x.title),btn('Read topic',()=>detail(x)));$('results').append(n)}}
// Render plain-text educational notes safely; preserve clinical wording and units.
function clinicalPoints(value){
 const text=String(value??'').replace(/\r\n?/g,'\n').trim();
 if(!text)return [];
 const out=[];
 for(const line of text.split(/\n+/)){
  const clean=line.trim().replace(/^(?:[•●▪*-]\s+|\d+[.)]\s+)/u,'');
  if(!clean)continue;
  // Explicit lines are preferred; older prose is split at conservative sentence boundaries.
  const parts=clean.split(/(?<=;)\s+|(?<=[.!?])\s+(?=[A-Z\u0C80-\u0CFF])/u);
  let pending='';
  for(const part of parts){
   pending+=(pending?' ':'')+part;
   if(/(?:\b(?:Dr|Mr|Mrs|Ms|Prof|vs|approx|Fig|No|e\.g|i\.e|et al|H|S|E|U)\.|\b[A-Z]\.)$/i.test(pending))continue;
   out.push(pending);pending='';
  }
  if(pending)out.push(pending);
 }
 return out;
}
function renderSection(section){
 const heading=String(section.heading??'');const key=heading.toLowerCase();
 const wrap=el('section','','clinical-section');
 if(key==='red flags')wrap.classList.add('clinical-alert');
 if(key==='clinical pearls')wrap.classList.add('clinical-pearls');
 wrap.append(el('h3',heading));
 const points=clinicalPoints(section.text);
 const list=el(/^(management|prescription|investigations|follow-up|differential diagnoses)$/.test(key)?'ol':'ul','','clinical-points');
 for(const point of points){const item=el('li','');
  if(key==='references'){
   const re=/https?:\/\/[^\s<>]+/g;let start=0;
   for(const match of point.matchAll(re)){const url=match[0].replace(/[.,;:)]+$/,'');item.append(document.createTextNode(point.slice(start,match.index)));const a=el('a',url);a.href=url;a.target='_blank';a.rel='noopener noreferrer';item.append(a);start=match.index+url.length;}
   item.append(document.createTextNode(point.slice(start)));
  }else item.textContent=point;
  list.append(item);
 }
 wrap.append(list);return wrap;
}

function detail(x){let n=$('detail');n.replaceChildren();n.hidden=false;let ids=get('recent',[]).filter(i=>i!==x.id);put('recent',[x.id,...ids].slice(0,30));let save=btn(get('saved',[]).includes(x.id)?'Remove bookmark':'Bookmark',()=>{let a=get('saved',[]);put('saved',a.includes(x.id)?a.filter(i=>i!==x.id):[...a,x.id]);save.textContent=get('saved',[]).includes(x.id)?'Remove bookmark':'Bookmark'});n.append(btn('Back',render),save,el('h2',x.title),el('small',x.id+' · Reviewed: '+(x.reviewed||'Not recorded')));for(let s of x.sections||[])n.append(renderSection(s));for(let r of x.references||[]){try{let u=new URL(r.url);if(u.protocol==='https:'){let a=el('a',r.label);a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';n.append(a,el('p',''))}}catch{}}n.scrollIntoView({behavior:'smooth'})}for(let id of ['all','saved','recent'])$(id).onclick=()=>{stream='';mode=id;$('search').value='';render()};$('search').oninput=()=>{stream='';mode='all';render()};$('tracker').onclick=()=>{$('trackerPanel').hidden=!$('trackerPanel').hidden};function tracker(){let u=get('tracker','');$('trackerUrl').value=u;$('openTracker').hidden=!u;if(u)$('openTracker').href=u} $('saveTracker').onclick=()=>{let u=$('trackerUrl').value.trim();try{let v=new URL(u);if(v.origin!=='https://docs.google.com'||!/^\/spreadsheets\/d\/[\w-]+/.test(v.pathname))throw 0;put('tracker',v.href);tracker()}catch{alert('Enter a valid Google Sheets URL.')}};tracker();render();if('serviceWorker'in navigator){navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{$('offline').textContent='Offline cache prepared'}).catch(()=>{$('offline').textContent='Offline setup unavailable'})}

// Public educational library only. Private tracker is never queried or transmitted.
const LIBRARY_ID='10D9qdrovxAWFjVrlw3pNZCUWoWWoeVjtgXdEVIg9Y5w';
const HEADERS=['Case ID','Stream ID','Title','Keywords','Kannada symptoms','Clinical presentation','Clinical assessment','Differential diagnoses','Red flags','Investigations','Management','Prescription','Counselling','Follow-up','Clinical pearls','References','Reviewed date'];
const BASE_ENTRIES=E.slice();
const STORE='clinic-library-snapshot-v1';
const STORE_KEY=new URL('./library-snapshot.json',location.href).href;
let syncing=false,lastSync=null;
function mapLibrary(response){
 if(response.status!=='ok'||!response.table)throw Error('Google Sheets did not return library data');
 const {cols,rows}=response.table;
 if(!HEADERS.every((h,i)=>cols[i]&&cols[i].label.trim()===h))throw Error('Library column headings changed');
 const ids=new Set(),out=[];
 for(const row of rows){
  const v=HEADERS.map((_,i)=>{const c=row.c?.[i];return c?String(c.f??c.v??'').trim():''});
  if(v.every(x=>!x))continue;
  if(!v[0]||!v[2]||!D.some(d=>d[0]===v[1])||!v[0].startsWith(v[1]+'-')||ids.has(v[0]))throw Error('Invalid or duplicate library entry');
  ids.add(v[0]);
  out.push({id:v[0],stream:v[1],title:v[2],keywords:[v[3],v[4]],sections:HEADERS.slice(4,16).map((heading,i)=>({heading,text:v[i+4]})).filter(x=>x.text),reviewed:v[16]});
 }
 return out;
}
function applyLibrary(snapshot){
 const merged=new Map(BASE_ENTRIES.map(x=>[x.id,x]));for(const x of snapshot.entries)merged.set(x.id,x);
 E.splice(0,E.length,...merged.values());lastSync=snapshot.time;
 if($('detail').hidden)render();
}
async function readSnapshot(){try{const c=await caches.open(STORE);const r=await c.match(STORE_KEY);if(r){const s=await r.json();if(Array.isArray(s.entries)&&s.time) return s;}}catch{}return null;}
async function saveSnapshot(s){try{const c=await caches.open(STORE);await c.put(STORE_KEY,new Response(JSON.stringify(s),{headers:{'Content-Type':'application/json'}}));return true;}catch{return false;}}
function requestLibrary(){return new Promise((resolve,reject)=>{
 const callback='clinicLibraryResponse_'+Date.now();const script=document.createElement('script');let timer;
 function cleanup(){clearTimeout(timer);script.remove();delete window[callback];}
 window[callback]=r=>{cleanup();try{resolve(mapLibrary(r))}catch(e){reject(e)}};
 script.onerror=()=>{cleanup();reject(Error('Library connection failed'))};
 timer=setTimeout(()=>{cleanup();reject(Error('Library request timed out'))},20000);
 const params=new URLSearchParams({gid:'0',range:'A1:Q',headers:'1',tqx:'out:json;responseHandler:'+callback,cacheBust:String(Date.now())});
 script.src='https://docs.google.com/spreadsheets/d/'+LIBRARY_ID+'/gviz/tq?'+params;
 script.referrerPolicy='no-referrer';document.head.append(script);
 });}
function stamp(){return lastSync?new Date(lastSync).toLocaleString():'never';}
async function syncLibrary(){if(syncing)return;syncing=true;$('syncLibrary').disabled=true;$('syncStatus').textContent='Refreshing educational library…';
 try{if(!navigator.onLine)throw Error('Offline');const entries=await requestLibrary();if(!entries.length&&E.length)throw Error('Unexpected empty library');const snapshot={entries,time:new Date().toISOString()};applyLibrary(snapshot);const saved=await saveSnapshot(snapshot);$('syncStatus').textContent=E.length+' entries · Updated '+stamp()+(saved?' · Offline copy saved':' · Offline copy could not be saved');}
 catch(e){$('syncStatus').textContent=(navigator.onLine?'Refresh unsuccessful':'Offline')+' · '+E.length+' available entries · Last sync: '+stamp();}
 finally{syncing=false;$('syncLibrary').disabled=false;}}
$('syncLibrary').onclick=syncLibrary;
(async()=>{const s=await readSnapshot();if(s)applyLibrary(s);await syncLibrary();window.addEventListener('online',syncLibrary);document.addEventListener('visibilitychange',()=>{if(!document.hidden&&navigator.onLine)syncLibrary()});})();
