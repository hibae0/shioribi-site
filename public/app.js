(function(){
'use strict';
const $=(s,r)=>(r||document).querySelector(s);
const $$=(s,r)=>Array.prototype.slice.call((r||document).querySelectorAll(s));
const DK='shiori-draft-v1';
const NAV=[['about','關於我','ABOUT ME'],['works','作品','WORKS'],['donate','抖內','DONATE']];
const DEFTHEME={about:'light',works:'dark',donate:'light',rules:'dark'};
const SP='M12 0C12.9 7.4 16.6 11.1 24 12C16.6 12.9 12.9 16.6 12 24C11.1 16.6 7.4 12.9 0 12C7.4 11.1 11.1 7.4 12 0Z';
const STARS='<svg class="stars" viewBox="0 0 42 28" fill="currentColor" aria-hidden="true"><path transform="translate(0 2)" d="'+SP+'"/><path transform="translate(14 0) scale(1.1667)" d="'+SP+'"/></svg>';
const STAR1='<svg class="star1" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="'+SP+'"/></svg>';
const ICONS={
  ig:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.2"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none"/></svg>',
  th:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M17.6 8.6C16.7 5.9 14.7 4.5 12 4.5c-3.7 0-6.1 2.7-6.1 7.5s2.4 7.5 6.1 7.5c3 0 5.3-1.6 5.3-4 0-2.2-1.8-3.3-4.3-3.3-1.9 0-3.1.8-3.1 2 0 1.1.9 1.9 2.2 1.9 1.9 0 3.3-1.5 3.3-4.2V11c0-.9-.2-1.7-.5-2.4"/></svg>',
  x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 4l14 16M19 4L5 20"/></svg>',
  fb:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z"/></svg>',
  yt:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.2v5.6l5-2.8z" fill="currentColor"/></svg>'
};
function iconFor(label){
  const k=String(label||'').trim().toLowerCase();
  if(/^(ig|instagram)$/.test(k))return ICONS.ig;
  if(/^(@|threads)$/.test(k))return ICONS.th;
  if(/^(x|twitter)$/.test(k))return ICONS.x;
  if(/^(fb|facebook)$/.test(k))return ICONS.fb;
  if(/^(yt|youtube)$/.test(k))return ICONS.yt;
  return '';
}
function wDark(w){return w.dark!==undefined?!!w.dark:!w.flip}
function isDark(r){
  if(r.page==='works'&&r.id){const w=(S.works||[]).find(x=>x.id===r.id);if(w)return wDark(w)}
  const t=S.theme||{};return (t[r.page]||DEFTHEME[r.page]||'light')==='dark';
}
function themeTools(k,i){
  if(!editing())return '';
  const dark=k==='work'?wDark(S.works[i]):((S.theme&&S.theme[k])||DEFTHEME[k])==='dark';
  const at=`data-act="theme" data-k="${k}" data-i="${i==null?'':i}"`;
  return `<div class="wtools thm"><div class="wrow"><span class="wl">頁面底色</span><span class="seg"><button type="button" ${at} data-v="light" class="${dark?'':'on'}">白底</button><button type="button" ${at} data-v="dark" class="${dark?'on':''}">黑底</button></span></div></div>`;
}
const CN=['一','二','三','四','五','六','七','八','九','十','十一','十二','十三','十四','十五','十六','十七','十八','十九','二十','二十一','二十二','二十三','二十四'];
const ROM=['壹','貳','參','肆','伍','陸','柒','捌','玖','拾'];
const BT={cover:'封面',intro:'作品簡介',characters:'角色介紹',platforms:'連載平台',text:'文字區塊',image:'圖片區塊'};
const SPANL={4:'窄',6:'中',8:'寬',12:'滿版'};
const RESET='html{color-scheme:light}:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0;font:14px/1.5 system-ui,sans-serif}img{max-width:100%}[hidden]{display:none!important}';
const ENV={canEdit:false,editing:false,preview:false,dirty:false,busy:false,assets:null,artifact:null,msg:''};
let S=JSON.parse($('#state').textContent);
const urls={};
let don={amt:100,custom:'',nick:'',msg:'',agree:false};
let pendingImg=null;
let draftTimer=0;

/* ---------- 小工具 ---------- */
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=u=>{u=String(u||'').trim();return /^https?:\/\/[^\s]+$/i.test(u)?u:''};
const normUrl=u=>{u=String(u||'').trim();if(!u)return '';if(/^https?:\/\//i.test(u))return u;if(/^[\w-]+(\.[\w-]+)+([\/?#]|$)/.test(u))return 'https://'+u;return u};
const hostOf=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return ''}};
const uid=p=>p+Math.random().toString(36).slice(2,7);
const get=p=>p.split('.').reduce((o,k)=>o==null?o:o[k],S);
const put=(p,v)=>{const k=p.split('.');const last=k.pop();k.reduce((o,x)=>o[x],S)[last]=v};
const has=p=>String(get(p)==null?'':get(p)).trim()!=='';
const lines=v=>String(v||'').split('\n').map(s=>s.trim()).filter(Boolean);
const editing=()=>ENV.canEdit&&ENV.editing&&!ENV.preview;
const EXT={"0d5f05be06509290da65668cdf99ab0c": "webp", "1e5690a2557ac8da9824c031d596f9ac-1": "jpg", "1e5690a2557ac8da9824c031d596f9ac-2": "jpg", "1e5690a2557ac8da9824c031d596f9ac-3": "jpg", "1e5690a2557ac8da9824c031d596f9ac-4": "jpg", "253c778f12314dd171f8d97b2ec0ea98": "webp", "2ffd40eec583c039f388fb542641fe19": "webp", "331ef8a0c5817afece2361d94ab99ae9-1": "jpg", "331ef8a0c5817afece2361d94ab99ae9-2": "jpg", "331ef8a0c5817afece2361d94ab99ae9-3": "jpg", "331ef8a0c5817afece2361d94ab99ae9-4": "jpg", "68a6fd402eada1a99a726184de372547": "jpg", "68ae333d43308e063f062909c4fa55c7-1": "jpg", "68ae333d43308e063f062909c4fa55c7-2": "jpg", "68ae333d43308e063f062909c4fa55c7-3": "jpg", "68ae333d43308e063f062909c4fa55c7-4": "jpg", "b05fb97ed5b126b614d122f132ba4f54-1": "jpg", "b05fb97ed5b126b614d122f132ba4f54-2": "jpg", "b05fb97ed5b126b614d122f132ba4f54-3": "jpg", "b05fb97ed5b126b614d122f132ba4f54-4": "jpg", "bc5e085beb1e094998077ef8a5344817-1": "jpg", "bc5e085beb1e094998077ef8a5344817-2": "jpg", "bc5e085beb1e094998077ef8a5344817-3": "jpg", "bc5e085beb1e094998077ef8a5344817-4": "jpg", "c103f47d2f43a9d0c841935e92ab4495": "webp", "cebb52b1b43c17b3c09c4165f3c4b536": "webp", "d90e2b51e2811829d85fee43616c24c6-1": "jpg", "d90e2b51e2811829d85fee43616c24c6-2": "jpg", "d90e2b51e2811829d85fee43616c24c6-3": "jpg", "d90e2b51e2811829d85fee43616c24c6-4": "jpg", "db0c9c6cd6e51ee98587d074a1738483-1": "jpg", "db0c9c6cd6e51ee98587d074a1738483-2": "jpg", "db0c9c6cd6e51ee98587d074a1738483-3": "jpg", "db0c9c6cd6e51ee98587d074a1738483-4": "jpg", "f7182f5be37dbab391825b782ca3576a-1": "jpg", "f7182f5be37dbab391825b782ca3576a-2": "jpg", "f7182f5be37dbab391825b782ca3576a-3": "jpg", "f7182f5be37dbab391825b782ca3576a-4": "jpg"};
const imgSrc=id=>urls[id]||(EXT[id]?('assets/'+id+'.'+EXT[id]):('/api/img/'+id));
const presetsOf=()=>String(S.donate.presets||'').split(/[,，、\s]+/).map(Number).filter(n=>Number.isInteger(n)&&n>0).slice(0,8);

/* 文字欄位：編輯時可直接修改，瀏覽時空白就不顯示 */
function T(p,o){
  o=o||{};
  const v=get(p)==null?'':String(get(p));
  const ed=editing();
  if(!ed&&!v.trim())return '';
  const tag=o.tag||'span';
  const cls=[o.cls||'',o.single?'':'ml',ed?'ed':''].filter(Boolean).join(' ');
  if(ed)return `<${tag} class="${cls}" contenteditable="plaintext-only" spellcheck="false" data-p="${p}" data-ph="${esc(o.ph||'點此輸入')}"${o.single?' data-single="1"':''}>${esc(v)}</${tag}>`;
  let h=esc(v);
  if(o.mark)h=h.replace(/【([^】]*)】/g,'<mark class="phm">【$1】</mark>');
  return `<${tag} class="${cls}">${h}</${tag}>`;
}
function U(p,ph){
  if(!editing())return '';
  return `<input class="url" type="url" inputmode="url" data-p="${p}" data-url="1" placeholder="${esc(ph||'https://')}" value="${esc(get(p)||'')}" aria-label="連結網址">`;
}
function rowTools(p,i,n){
  return `<span class="rt"><button type="button" data-act="mv" data-p="${p}" data-i="${i}" data-d="-1" ${i===0?'disabled':''} aria-label="上移">↑</button><button type="button" data-act="mv" data-p="${p}" data-i="${i}" data-d="1" ${i===n-1?'disabled':''} aria-label="下移">↓</button><button type="button" class="danger" data-act="del" data-p="${p}" data-i="${i}" aria-label="刪除">×</button></span>`;
}
function IMG(p,o){
  o=o||{};
  const id=get(p);const ed=editing();
  if(!ed&&!id&&!S.sample&&!o.always)return '';
  const auto=o.ratio==='auto';
  const rc=auto?(id?'rauto':'rauto '+(o.phr||'r43')):(o.ratio==='fill'?'rfill':('r'+(o.ratio||'34')));
  const inner=id?`<img src="${esc(imgSrc(id))}" alt="${esc(o.alt||'')}" decoding="async">`:`<div class="ph-tile"><span>${esc(o.label||'圖片')}</span></div>`;
  const ctl=ed?`<div class="imgctl ${o.ctl||''}"><button type="button" data-act="img" data-p="${p}">${id?'更換圖片':'上傳圖片'}</button>${id?`<button type="button" data-act="imgdel" data-p="${p}">移除</button>`:''}</div>`:'';
  return `<div class="frame ${rc} ${o.cls||''}">${inner}${o.badge?`<span class="badge">${esc(o.badge)}</span>`:''}${ctl}</div>`;
}
function barcode(seed){
  let h=2166136261>>>0;
  for(const ch of String(seed||'栞日')){h^=ch.codePointAt(0);h=Math.imul(h,16777619)>>>0}
  const rnd=()=>{h^=h<<13;h>>>=0;h^=h>>>17;h^=h<<5;h>>>=0;return h};
  let x=0,r='';
  for(let i=0;i<44;i++){const w=1+rnd()%3;if(i%2===0)r+=`<rect x="${x}" width="${w}" height="24"/>`;x+=w}
  return `<svg class="bc" viewBox="0 0 ${x} 24" preserveAspectRatio="none" aria-hidden="true" fill="currentColor">${r}</svg>`;
}
function KV(p,addLabel,kPh,vPh){
  const rows=get(p)||[];const ed=editing();
  const h=rows.map((r,i)=>{
    if(!ed&&!String(r.v||'').trim())return '';
    return `<div class="drow"><dt>${T(p+'.'+i+'.k',{single:1,ph:kPh})}</dt><dd>${T(p+'.'+i+'.v',{ph:vPh,mark:1})}</dd>${ed?rowTools(p,i,rows.length):''}</div>`;
  }).join('');
  if(!h.trim()&&!ed)return '';
  return `<dl class="dl">${h}</dl>${ed?`<button type="button" class="tbtn add" data-act="add" data-p="${p}" data-t="kv">＋ ${addLabel}</button>`:''}`;
}
function BULLETS(p,cls,ph){
  if(editing())return T(p,{tag:'div',cls:cls+'-ed',ph:ph});
  const ls=lines(get(p));
  return ls.length?`<ul class="${cls}">${ls.map(l=>`<li>${esc(l)}</li>`).join('')}</ul>`:'';
}

/* ---------- 範本 ---------- */
const TPL={
  kv:()=>({k:'',v:''}),
  link:()=>({label:'',url:''}),
  rule:()=>({title:'',body:''}),
  plat:()=>({id:uid('pl'),label:'',url:''}),
  donor:()=>{const d=new Date();return {id:uid('dn'),month:d.getFullYear()+' 年 '+(d.getMonth()+1)+' 月',names:''}},
  card:()=>({id:uid('cd'),img:null,heading:'',body:''}),
  ep:()=>({id:uid('e'),title:'',date:'',thumb:null,pages:[]}),
  work:()=>({id:uid('w'),name:'新作品',flip:false,tab:'連載作品',title:'',status:'連載中',banner:null,cover:null,platforms:[TPL.plat()],cards:[TPL.card(),TPL.card()]})
};

/* ---------- 路由與外框 ---------- */
function route(){
  const h=(location.hash||'').slice(1);
  if(h.indexOf('works')===0){const q=h.slice(6).split('-');return {page:'works',id:q[0],ep:q[1]||''}}
  if(h==='rules')return {page:'donate',scroll:'rules-sec'};
  if(h==='donate'||h==='about')return {page:h};
  return {page:'about'};
}
function shell(r){
  const ed=editing();
  const wk=(r.page==='works'&&r.id)?(S.works||[]).find(x=>x.id===r.id):null;
  const navItem=NAV.find(n=>n[0]===r.page)||NAV[0];
  const mlabel=wk?(wk.name||'未命名作品'):navItem[2];
  const brand=ed?T('site.brand',{single:1,ph:'左上角文字'}):esc(S.site.brand||'');
  const sampleNote=(ENV.canEdit&&!ENV.editing&&S.sample)?'<div class="note">這是範例內容。按右下角的齒輪圖示開始修改，改好再按「儲存並發布」。</div>':'';
  return `${sampleNote}<div class="wrap${ed?' pe':''}"><header class="top">${ed?`<div class="tl">${brand}</div>`:`<a class="tl" href="#about">${brand}</a>`}<a class="tc" href="#about" aria-label="回到首頁">${STAR1}</a><div class="menu"><button type="button" class="mbtn" data-act="menu" aria-haspopup="true" aria-expanded="false"><span>${esc(mlabel)}</span></button><nav class="mpop" aria-label="主選單">${NAV.map(n=>`<a href="#${n[0]}"${r.page===n[0]&&!(n[0]==='works'&&r.id)?' aria-current="page"':''}><span>${n[2]}</span><small>${n[1]}</small></a>`+(n[0]==='works'?(S.works||[]).map(x=>`<a class="sub" href="#works-${esc(x.id)}"${r.page==='works'&&r.id===x.id?' aria-current="page"':''}><span>${esc(x.name||'未命名作品')}</span></a>`).join(''):'')).join('')}</nav></div></header><main>${view(r)}</main><footer class="foot">${T('site.footer',{tag:'div',ph:'頁尾文字'})}</footer></div>`;
}

function view(r){return view0(r)}
function view0(r){
  if(r.page==='works')return vWorks(r);
  if(r.page==='donate')return vDonate();
  return vAbout();
}

/* ---------- 關於我 ---------- */
function sqHTML(){
  const ed=editing();
  return (S.about.links||[]).map(r=>{
    const u=safeUrl(r.url);const raw=r.label||hostOf(u)||'';const l=esc(raw);
    if(!l)return '';
    const inner=`<span>${l}</span>`;
    const cls='sqb';
    if(ed)return `<span class="${cls}" title="${l}">${inner}</span>`;
    if(u)return `<a class="${cls}" href="${esc(u)}" target="_blank" rel="noopener noreferrer" aria-label="${l}" title="${esc(hostOf(u))}">${inner}</a>`;
    return S.sample?`<span class="${cls} dim">${inner}</span>`:'';
  }).join('');
}
function refreshLinks(){const el=$('.sqrow');if(el)el.innerHTML=sqHTML()}
function coverList(){
  const ws=S.works||[];
  let list=ws.filter(w=>w.cover).map(w=>({id:w.id,name:w.name,img:w.cover}));
  if(!list.length&&(S.sample||editing()))list=ws.slice(0,3).map(w=>({id:w.id,name:w.name,img:null}));
  return list;
}
function thumbOf(c){return c.img?`<img src="${esc(imgSrc(c.img))}" alt="${esc(c.name||'')}" decoding="async">`:'<div class="ph-tile"><span>封面</span></div>'}
function showcaseHTML(){
  const mode=S.about.showcase||'both';
  if(mode!=='both'&&mode!=='cards')return '';
  const list=coverList();
  if(!list.length)return '';
  return `<div class="showcase"><div class="wcards">${list.map(c=>`<a class="wcard" href="#works-${esc(c.id)}"><div class="frame r57">${thumbOf(c)}</div><span class="wcn">${esc(c.name||'')}</span></a>`).join('')}</div></div>`;
}
function slidesHTML(){
  const mode=S.about.showcase||'both';
  if(mode!=='both'&&mode!=='slide')return '';
  const list=coverList();
  if(!list.length)return '';
  return `<div class="slides" role="group" aria-roledescription="carousel" aria-label="作品封面"><div class="sview">${list.map((c,i)=>`<a class="slide${i?'':' on'}" href="#works-${esc(c.id)}"><div class="frame r57">${thumbOf(c)}</div><span class="scap">${esc(c.name||'')}</span></a>`).join('')}</div>${list.length>1?`<div class="sdots">${list.map((c,i)=>`<button type="button" class="sdot${i?'':' on'}" data-act="slide" data-i="${i}" aria-label="第 ${i+1} 部作品"></button>`).join('')}</div>`:''}</div>`;
}
let slideTimer=0,slideIdx=0,slidePaused=false;
function stopSlides(){clearInterval(slideTimer);slideTimer=0}
function gotoSlide(i,user){
  const sl=$$('.slide');if(!sl.length)return;
  slideIdx=(i+sl.length)%sl.length;
  sl.forEach((e,k)=>e.classList.toggle('on',k===slideIdx));
  $$('.sdot').forEach((e,k)=>{e.classList.toggle('on',k===slideIdx);e.setAttribute('aria-current',k===slideIdx?'true':'false')});
  if(user)startSlides(true);
}
function startSlides(keep){
  stopSlides();
  const sl=$$('.slide');
  if(!keep)slideIdx=0;
  if(sl.length<2)return;
  gotoSlide(slideIdx);
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const secs=Math.min(30,Math.max(2,Number(S.about.slideSecs)||4));
  slideTimer=setInterval(()=>{if(!slidePaused&&!document.hidden)gotoSlide(slideIdx+1)},secs*1000);
}
document.addEventListener('mouseover',e=>{if(e.target.closest&&e.target.closest('.slides'))slidePaused=true});
document.addEventListener('mouseout',e=>{if(e.target.closest&&e.target.closest('.slides')&&!(e.relatedTarget&&e.relatedTarget.closest&&e.relatedTarget.closest('.slides')))slidePaused=false});
function vAbout(){
  const ed=editing();
  const hasAv=!!S.about.avatar||ed||S.sample;
  const links=S.about.links||[];
  const mode=S.about.showcase||'both';
  const sq=sqHTML();
  const sl=slidesHTML();
  const cards=showcaseHTML();
  const il=String(S.about.intro||'').split('\n').map(s=>s.trim()).filter(Boolean);
  const linkPanel=ed?`<div class="wtools"><div class="wn"><span>社群連結（按鈕上會直接顯示你填的文字，例：IG、X、Threads）</span>${links.map((r,i)=>`<div class="prow2"><input class="in" data-p="about.links.${i}.label" value="${esc(r.label)}" maxlength="8" placeholder="按鈕文字（例：IG）" aria-label="按鈕文字"><input class="url" type="url" inputmode="url" data-p="about.links.${i}.url" data-url="1" value="${esc(r.url)}" placeholder="連結網址 https://…" aria-label="連結網址">${rowTools('about.links',i,links.length)}</div>`).join('')}<button type="button" class="tbtn add" data-act="add" data-p="about.links" data-t="link">＋ 新增連結</button></div></div>`:'';
  const showPanel=ed?`<div class="wtools"><div class="wrow"><span class="wl">作品展示</span><span class="seg">${[['both','小卡片＋幻燈片'],['cards','只有小卡片'],['slide','只有幻燈片'],['none','不顯示']].map(x=>`<button type="button" data-act="show" data-v="${x[0]}" class="${mode===x[0]?'on':''}">${x[1]}</button>`).join('')}</span></div><label class="wn"><span>幻燈片幾秒換一張（2～30）</span><input class="in" type="number" min="2" max="30" step="1" data-p="about.slideSecs" data-num="1" value="${esc(S.about.slideSecs||4)}"></label><p class="help">在「作品」上傳封面後，這部作品就會自動出現在右側下方。沒有封面的作品不會顯示。</p></div>`:'';
  const left=ed
    ?`<div class="a2-top">${T('about.intro',{tag:'div',cls:'prose',ph:'寫下自我介紹'})}<p class="help">第一行會顯示在頭像上方，其餘各行顯示在頭像下方。</p></div>`
    :`<div class="a2-top">${il[0]?esc(il[0]):''}</div>`;
  const bot=ed?'':(il.length>1?`<div class="a2-bot">${il.slice(1).map(x=>`<div>${esc(x)}</div>`).join('')}</div>`:'');
  const av=hasAv?`<div class="a2-av">${IMG('about.avatar',{ratio:'auto',phr:'r57',label:'頭貼',alt:S.site.name})}</div>`:'';
  return `${themeTools('about')}<div class="a2">
    <section class="a2-l">${left}${av}${bot}</section>
    <section class="a2-r">
      ${ed?`<label class="wn a2-name"><span>筆名</span> ${T('site.name',{single:1,ph:'筆名'})}</label>`:`<h1 class="sr">${esc(S.site.name||'')}</h1>`}
      ${(sq||ed)?`<div class="sqrow">${sq}</div>`:''}
      ${linkPanel}
      ${KV('about.facts','新增資料項目','項目','內容')}
      ${showPanel}
      ${sl?`<div class="a2-sl">${sl}</div>`:''}${cards}
    </section>
  </div>`;
}

/* ---------- 作品 ---------- */
function platHTML(w){
  return (w.platforms||[]).map(p=>{
    const u=safeUrl(p.url);const l=esc(p.label||hostOf(u)||'');
    if(!l)return '';
    return u?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${l} ↗</a>`:`<span>${l}</span>`;
  }).filter(Boolean).join('<span class="sep">｜</span>');
}
function stLine(w){return [w.tab,w.status].map(x=>String(x||'').trim()).filter(Boolean).join('｜')}
function refreshBar(p){
  const m=String(p).match(/^works\.(\d+)\.(status|tab|genre|platforms)/);if(!m)return;
  const w=S.works[+m[1]];if(!w)return;
  const ed=editing();
  const st=$('.wd-st');if(st)st.innerHTML=esc(stLine(w))||(ed?'<span class="gph">連載狀態</span>':'');
  const pl=$('.wd-pl');if(pl)pl.innerHTML=platHTML(w)||(ed?'<span class="gph">連載平台</span>':'');
  const ge=$('.wd-genre');if(ge)ge.innerHTML=esc(w.genre||'')||(ed?'<span class="gph">類型</span>':'');
}
function workCard(x){
  const nm=esc(x.name||'未命名作品');
  const pic=x.cover?`<img src="${esc(imgSrc(x.cover))}" alt="${nm}" decoding="async">`:`<div class="ph-tile"><span>${nm}</span></div>`;
  return `<a class="wk" href="#works-${esc(x.id)}" role="listitem"><div class="frame r57">${pic}</div>${x.cover?`<span class="wkn">${nm}</span>`:''}</a>`;
}
function initCar(){
  const t=$('.track');if(!t)return;
  const b=$$('.car-b');
  const upd=()=>{if(b.length<2)return;b[0].disabled=t.scrollLeft<4;b[1].disabled=t.scrollLeft+t.clientWidth>=t.scrollWidth-4};
  t.addEventListener('scroll',upd,{passive:true});upd();
  const go=d=>t.scrollBy({left:d*t.clientWidth,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
  b.forEach(x=>x.addEventListener('click',()=>go(Number(x.dataset.dir))));
  t.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();go(1)}else if(e.key==='ArrowLeft'){e.preventDefault();go(-1)}});
}
function vWorks(r){
  const ed=editing();const ws=S.works||[];
  const w=r.id?ws.find(x=>x.id===r.id):null;
  if(w){w.eps=w.eps||[];const wi=ws.indexOf(w);if(r.ep){const ei=w.eps.findIndex(x=>x.id===r.ep);if(ei>-1)return vEp(w,wi,ei)}return vWork(w,wi)}
  const many=ws.length>3;
  return `<section class="wl2"><h1 class="bigt">WORKS</h1>
    ${ed?`<div class="wtools thm-wrap"><div class="wrow"><span class="wl">頁面底色</span><span class="seg">${[['light','白底'],['dark','黑底']].map(x=>`<button type="button" data-act="theme" data-k="works" data-i="" data-v="${x[0]}" class="${((S.theme&&S.theme.works)||DEFTHEME.works)===x[0]?'on':''}">${x[1]}</button>`).join('')}</span></div><p class="help">點作品圖卡進入作品頁，就能編輯內容、更換圖片、調整順序或刪除。一次最多顯示三部，超過會變成可左右滑動。</p></div>`:''}
    ${ws.length?`<div class="car${many?' many':''}"><div class="track" tabindex="0" role="list" aria-label="作品圖卡">${ws.map(workCard).join('')}</div>${many?'<div class="car-nav"><button type="button" class="car-b" data-dir="-1" aria-label="上一頁">←</button><button type="button" class="car-b" data-dir="1" aria-label="下一頁">→</button></div>':''}</div>`:`<p class="empty">${ed?'還沒有作品，按下方「新增作品」開始。':'作品整理中，敬請期待。'}</p>`}
    ${ed?'<div><button type="button" class="tbtn add" data-act="add" data-p="works" data-t="work">＋ 新增作品</button></div>':''}
  </section>`;
}
function epsHTML(w,wi){
  const ed=editing();const eps=w.eps||[];const b='works.'+wi+'.eps';
  if(!ed&&!eps.length)return '';
  const rows=eps.map((e,ei)=>{
    const p=b+'.'+ei;
    const thumb=ed?IMG(p+'.thumb',{ratio:'43',label:'縮圖',alt:''}):(e.thumb?`<div class="frame r43"><img src="${esc(imgSrc(e.thumb))}" alt="" decoding="async" loading="lazy"></div>`:`<div class="frame r43"><div class="ph-tile"><span>EP.${String(ei+1).padStart(2,'0')}</span></div></div>`);
    const n=`EP.${String(ei+1).padStart(2,'0')}`;
    const body=`<div class="ep-th">${thumb}</div><div class="ep-tx"><span class="ep-n">${n}</span><span class="ep-t">${T(p+'.title',{single:1,ph:'這一集的標題'})||'<span class="gph">（未命名）</span>'}</span><span class="ep-d">${T(p+'.date',{single:1,ph:'日期，例：2027.01.01'})}</span></div><span class="ep-f">免費</span>`;
    if(ed)return `<div class="ep ed-ep">${body}<div class="ep-tools">${rowTools(b,ei,eps.length)}<a class="tbtn" href="#works-${esc(w.id)}-${esc(e.id)}">開啟閱讀頁（上傳漫畫圖片）</a><span class="help">${(e.pages||[]).length} 頁</span></div></div>`;
    return `<a class="ep" href="#works-${esc(w.id)}-${esc(e.id)}">${body}</a>`;
  }).join('');
  return `<section class="eps" aria-label="集數"><div class="eps-h"><h2 class="eps-t">EPISODES</h2><span class="eps-c">${eps.length?eps.length+' 話':''}</span></div>${rows||(ed?'<p class="help">還沒有集數。按下方「新增一集」開始。</p>':'')}${ed?`<div><button type="button" class="tbtn add" data-act="add" data-p="${b}" data-t="ep">＋ 新增一集</button></div>`:''}</section>`;
}
function vEp(w,wi,ei){
  const ed=editing();const eps=w.eps;const e=eps[ei];const b='works.'+wi+'.eps.'+ei;
  const pg=e.pages||[];
  const nav=`<nav class="rd-nav" aria-label="集數導覽"><a href="#works-${esc(w.id)}">← 回作品頁</a><span class="rd-pn">${ei>0?`<a href="#works-${esc(w.id)}-${esc(eps[ei-1].id)}">上一話</a>`:'<span class="dim">上一話</span>'}${ei<eps.length-1?`<a href="#works-${esc(w.id)}-${esc(eps[ei+1].id)}">下一話</a>`:'<span class="dim">下一話</span>'}</span></nav>`;
  const imgs=pg.map((id,k)=>`<div class="rd-pgw"><img class="rd-img" src="${esc(imgSrc(id))}" alt="第 ${k+1} 頁" decoding="async" loading="lazy">${ed?`<div class="imgctl tr">${rowTools(b+'.pages',k,pg.length)}</div>`:''}</div>`).join('');
  const empty=pg.length?'':`<p class="rd-empty">${ed?'還沒有圖片。按下方「上傳漫畫圖片」，可以一次選很多張，會依檔名順序加入。':'這一集還沒有內容。'}</p>`;
  return `${ed?`<div class="wtools"><div class="wn"><span>這一集的標題與日期直接點下面文字修改。圖片由上到下排列，可用 ↑↓ 調整順序。</span></div><div><button type="button" class="tbtn add" data-act="pgadd" data-p="${b}.pages">＋ 上傳漫畫圖片（可多選）</button></div></div>`:''}
  <article class="rd">${nav}
    <header class="rd-h"><div class="rd-n">EP.${String(ei+1).padStart(2,'0')}</div><h1 class="rd-t">${T(b+'.title',{single:1,ph:'這一集的標題'})}</h1><div class="rd-d">${T(b+'.date',{single:1,ph:'日期'})}</div></header>
    <div class="rd-pages">${imgs}${empty}</div>
    ${likeHTML(w,e)}
    ${nav}
  </article>`;
}
/* ───── 點閱與愛心（資料存在 Cloudflare，後台登入時不計數） ───── */
const STATS={};
const HEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.2-9.2C1.6 8 3.6 4.8 7 4.8c2 0 3.7 1.1 5 3 1.3-1.9 3-3 5-3 3.4 0 5.4 3.2 4.2 6.5-1.7 4.6-9.2 9.2-9.2 9.2z"/></svg>';
const fmt=n=>Number(n||0).toLocaleString('en-US');
const isAdminPage=()=>document.documentElement.getAttribute('data-admin')==='1';
const ssGet=k=>{try{return sessionStorage.getItem(k)}catch(e){return null}};
const ssSet=k=>{try{sessionStorage.setItem(k,'1')}catch(e){}};
async function apiPost(path,body){const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw new Error(String(r.status));return r.json()}
function paintStats(w){
  const s=STATS[w];if(!s)return;
  document.querySelectorAll('.wd-stats').forEach(el=>{if(el.dataset.w!==w)return;el.querySelector('.stv').textContent=fmt(s.views);el.querySelector('.stl').textContent=fmt(s.likes);el.classList.add('on')});
  document.querySelectorAll('.lc').forEach(el=>{if(el.dataset.w!==w)return;const x=(s.eps||{})[el.dataset.e];el.textContent=fmt(x?x.likes:0)});
}
async function loadStats(w){
  if(STATS[w])paintStats(w);
  try{const r=await fetch('/api/stats?w='+encodeURIComponent(w));if(!r.ok)return;STATS[w]=await r.json();paintStats(w)}catch(e){}
}
function trackRoute(r){
  if(r.page!=='works'||!r.id)return;
  const w=(S.works||[]).find(x=>x.id===r.id);if(!w)return;
  if(isAdminPage()){loadStats(r.id);return}
  const key=r.ep?r.id+':'+r.ep:r.id;
  if(r.ep&&!(w.eps||[]).some(x=>x.id===r.ep))return;
  if(ssGet('hit:'+key)){loadStats(r.id);return}
  ssSet('hit:'+key);
  apiPost('/api/hit',r.ep?{w:r.id,e:r.ep}:{w:r.id}).catch(()=>{}).then(()=>loadStats(r.id));
}
function statsHTML(w){return `<div class="wd-stats" data-w="${esc(w.id)}"><span>點閱 <b class="stv">–</b></span><span>${HEART}<b class="stl">–</b></span></div>`}
function likeHTML(w,e){
  const adm=isAdminPage();let on='';try{on=localStorage.getItem('liked:'+w.id+':'+e.id)?' on':''}catch(x){}
  return `<div class="rd-like"><button type="button" class="likeb${on}" data-act="like" data-w="${esc(w.id)}" data-e="${esc(e.id)}"${adm?' disabled title="後台登入時不能按愛心"':''} aria-label="喜歡這一集">${HEART}<span class="lc" data-w="${esc(w.id)}" data-e="${esc(e.id)}">–</span></button><span class="rd-lt">喜歡這一集，就按個愛心吧</span></div>`;
}
function vWork(w,wi){
  const ed=editing();const b='works.'+wi;
  const banner=IMG(b+'.banner',{ratio:'auto',phr:'r27',label:'橫幅圖片',always:1,ctl:'tr',alt:''});
  const st=stLine(w);const pl=platHTML(w);
  const top=`<div class="wd-top"><span class="wd-st">${esc(st)||(ed?'<span class="gph">連載狀態</span>':'')}</span>${STAR1}<span></span></div>`;
  const dy=Number(w.bannerDy)||0;
  const head=`<div class="wd-head" style="${dy?`--dy:${dy}px`:''}">${banner}</div>`;
  const bandw=`<div class="wd-bandw"><div class="wd-pl">${pl||(ed?'<span class="gph">連載平台</span>':'')}</div><div class="wd-band">${STAR1}<span class="wd-genre">${esc(w.genre||'')||(ed?'<span class="gph">類型</span>':'')}</span></div></div>`;
  const stats=statsHTML(w);
  const cardsArr=(w.cards||[]).map((c,ci)=>{
    const cp=b+'.cards.'+ci;
    const pic=IMG(cp+'.img',{ratio:'11',label:'圖片',alt:c.heading||''});
    const hd=T(cp+'.heading',{single:1,ph:'標題'});
    const bd=T(cp+'.body',{tag:'div',cls:'cb',ph:'內容文字（空一行可分段）'});
    if(!ed&&!hd&&!bd&&!pic)return '';
    return `<article class="wc${ci%2?' rev':''}${pic?'':' nopic'}">${pic?`<div class="wc-pic">${pic}</div>`:''}<div class="wc-text">${ed?`<div class="btools ctools"><span class="bt-name">卡片 ${ci+1}</span>${rowTools(b+'.cards',ci,w.cards.length)}</div>`:''}${hd?`<h3>${hd}</h3>`:''}${bd}</div></article>`;
  });
  const bat=Math.max(0,Math.min(cardsArr.length,Number(w.bannerAt)||0));
  const cover=IMG(b+'.cover',{ratio:'57',label:'封面（直式）',alt:(w.name||'')+' 封面'});
  const creator=T('site.creator',{single:1,tag:'div',cls:'creator',ph:'署名文字'});
  const blocks=cardsArr.slice();blocks.splice(bat,0,head);
  if(!cover)blocks.splice(bat+1,0,stats+bandw);
  const mainHTML=top+blocks.map((x,i)=>i===0?x.replace(/^<(\w+) class="/,'<$1 class="fst '):x).join('');
  return `${ed?wtools(w,wi):''}<div class="wd${w.flip?' flip':''}${cover?'':' nocover'}"><div class="wd-main">${mainHTML}${ed?`<div class="wd-add"><button type="button" class="tbtn add" data-act="add" data-p="${b}.cards" data-t="card">＋ 新增卡片</button></div>`:''}</div>${cover?`<div class="wd-cover">${cover}${stats}${bandw}${creator}</div>`:''}</div>${epsHTML(w,wi)}`;
}
function wtools(w,wi){
  const n=S.works.length;const b='works.'+wi;
  const plats=(w.platforms||[]).map((p,i)=>`<div class="prow2"><input class="in" data-p="${b}.platforms.${i}.label" value="${esc(p.label)}" maxlength="24" placeholder="平台名稱" aria-label="平台名稱"><input class="url" type="url" inputmode="url" data-p="${b}.platforms.${i}.url" data-url="1" value="${esc(p.url)}" placeholder="連載網址 https://…" aria-label="連載網址">${rowTools(b+'.platforms',i,w.platforms.length)}</div>`).join('');
  return `<div class="wtools">
    <label class="wn"><span>作品名稱（顯示在右上角選單與作品圖卡）</span><input class="in" data-p="${b}.name" value="${esc(w.name)}" maxlength="24" placeholder="作品名稱"></label>
    <div class="wrow"><span class="wl">封面位置</span><span class="seg"><button type="button" data-act="flip" data-v="0" data-i="${wi}" class="${w.flip?'':'on'}">封面在右</button><button type="button" data-act="flip" data-v="1" data-i="${wi}" class="${w.flip?'on':''}">封面在左</button></span></div>
    <div class="wrow"><span class="wl">頁面底色</span><span class="seg"><button type="button" data-act="theme" data-k="work" data-i="${wi}" data-v="light" class="${wDark(w)?'':'on'}">白底</button><button type="button" data-act="theme" data-k="work" data-i="${wi}" data-v="dark" class="${wDark(w)?'on':''}">黑底</button></span></div>
    <div class="wrow"><span class="wl">橫幅位置</span><span class="seg"><button type="button" data-act="bmv" data-i="${wi}" data-d="-1">橫幅區塊 ↑</button><button type="button" data-act="bmv" data-i="${wi}" data-d="1">橫幅區塊 ↓</button><button type="button" data-act="bdy" data-i="${wi}" data-d="-5">微調 −5px</button><button type="button" data-act="bdy" data-i="${wi}" data-d="5">微調 +5px</button><button type="button" data-act="bdy" data-i="${wi}" data-d="0">歸零</button></span></div>
    <label class="wn"><span>標籤（顯示在橫幅上方，例：連載作品）</span><input class="in" data-p="${b}.tab" value="${esc(w.tab)}" maxlength="20" placeholder="例：連載作品"></label>
    <label class="wn"><span>連載狀態</span><input class="in" data-p="${b}.status" value="${esc(w.status)}" maxlength="20" placeholder="例：連載中、完結、休刊中"></label>
    <label class="wn"><span>類型（顯示在橫幅下方的細框右側，可留空）</span><input class="in" data-p="${b}.genre" value="${esc(w.genre||'')}" maxlength="24" placeholder="例：奇幻、BL、日常"></label>
    <div class="wn"><span>連載平台（可放多個，填了網址就會變成連結）</span>${plats}<button type="button" class="tbtn add" data-act="add" data-p="${b}.platforms" data-t="plat">＋ 新增平台</button></div>
    <div class="wrow"><span class="wl">這部作品</span><span class="seg"><button type="button" data-act="mv" data-p="works" data-i="${wi}" data-d="-1" ${wi===0?'disabled':''}>← 往前</button><button type="button" data-act="mv" data-p="works" data-i="${wi}" data-d="1" ${wi===n-1?'disabled':''}>往後 →</button><button type="button" class="danger" data-act="del" data-p="works" data-i="${wi}">刪除作品</button></span></div>
    <p class="help">圖片：點橫幅、封面、卡片上的「上傳圖片」。卡片文字直接點文字就能改。要回到作品圖卡，用右上角選單選「WORKS」。</p>
  </div>`;
}

/* ---------- 抖內 ---------- */
function amtNow(){const c=String(don.custom).trim();return c!==''?Number(c):don.amt}
function dState(){
  const n=amtNow();const D=S.donate;
  const ok=Number.isInteger(n)&&n>=D.min&&n<=D.max;
  const ep=safeUrl(D.endpoint);
  let msg='';
  if(!ok)msg=`金額需為整數，介於 NT$ ${D.min} 至 NT$ ${D.max}`;
  else if(!ep)msg='付款功能尚未開放';
  else if(!don.agree)msg='請先勾選同意《抖內規範》';
  return {n:n,ok:ok,ep:ep,msg:msg};
}
function payUrl(){
  const ep=safeUrl(S.donate.endpoint);if(!ep)return '';
  const m={amount:String(amtNow()),nickname:don.nick.trim(),message:don.msg.trim()};
  return ep.replace(/\{(amount|nickname|message)\}/g,(x,k)=>encodeURIComponent(m[k]));
}
function updateDonate(){
  if(!$('#pay'))return;
  const presets=presetsOf();
  if(presets.length&&!presets.includes(don.amt)&&String(don.custom).trim()==='')don.amt=presets[0];
  const st=dState();
  $('#r-amt').textContent=st.ok?String(st.n):(String(don.custom).trim()||'—');
  $('#r-nick').textContent=don.nick.trim()||'匿名';
  $('#r-msg').textContent=don.msg.trim()||'—';
  $$('.chip').forEach(c=>c.classList.toggle('on',String(don.custom).trim()===''&&Number(c.dataset.v)===don.amt));
  const pay=$('#pay');
  $('.ca',pay).textContent=st.ok?('NT$ '+st.n+' →'):'';
  if(st.msg){pay.setAttribute('aria-disabled','true');pay.removeAttribute('href');pay.tabIndex=-1}
  else{pay.removeAttribute('aria-disabled');pay.href=payUrl();pay.tabIndex=0}
  $('#hint').textContent=st.msg;
}
function vDonate(){
  const D=S.donate;const ed=editing();const presets=presetsOf();
  if(!Array.isArray(D.donors))D.donors=[];
  if(presets.length&&!presets.includes(don.amt)&&String(don.custom).trim()==='')don.amt=presets.includes(100)?100:presets[0];
  const settings=ed?`<div class="settings"><h2>金流設定（只有編輯時看得到）</h2>
    <label class="fld"><span>付款連結網址</span><input class="in" data-p="donate.endpoint" data-url="1" placeholder="https://你的主機網址/donate?amt={amount}&nick={nickname}&msg={message}" value="${esc(D.endpoint)}"></label>
    <p class="help">按下付款按鈕時，會在新分頁開啟這個網址。網址中的 {amount}、{nickname}、{message} 會換成訪客填的金額、暱稱與留言。這個網址要指向你自己的藍新金流串接程式，請見我另外提供的串接範例。<br><b>請不要在這裡填 HashKey、HashIV 或任何金鑰</b>，這個頁面的內容所有人都看得到。</p>
    <label class="fld"><span>快速金額（用逗號分隔，最多 8 個）</span>${T('donate.presets',{single:1,ph:'50,100,200,500,1000'})}</label>
    <div class="row2"><label class="fld"><span>單筆最低金額（NT$）</span><input class="in" type="number" min="1" step="1" data-p="donate.min" data-num="1" value="${esc(D.min)}"></label><label class="fld"><span>單筆最高金額（NT$）</span><input class="in" type="number" min="1" step="1" data-p="donate.max" data-num="1" value="${esc(D.max)}"></label></div>
    <p class="help">最低與最高金額請依藍新金流後台的限制設定，並同步修改「抖內規範」裡的金額說明。</p></div>`:'';
  return `${themeTools('donate')}<div class="d2">
  <div class="d2-l">
    <h1 class="ptitle half">${T('donate.title',{single:1,ph:'標題'})}</h1>
    ${(ed||has('donate.lead'))?`<div class="lead">${T('donate.lead',{tag:'p',ph:'一小段說明'})}</div>`:''}
    ${settings}
    <section class="step"><div class="sl"><b>01</b>選擇金額</div>
      <div class="chips" role="group" aria-label="快速金額">${presets.map(a=>`<button type="button" class="chip" data-act="amt" data-v="${a}">${a} 元</button>`).join('')}</div>
      <label class="fld"><span>或自訂金額</span><span class="money"><span class="nt">NT$</span><input class="in" id="d-custom" data-d="custom" type="number" inputmode="numeric" min="${esc(D.min)}" max="${esc(D.max)}" step="1" placeholder="輸入金額" value="${esc(don.custom)}"></span></label>
    </section>
    <section class="step"><div class="sl"><b>02</b>暱稱與留言（選填）</div>
      <label class="fld"><span>暱稱</span><input class="in" data-d="nick" maxlength="20" autocomplete="nickname" placeholder="不填會顯示為匿名" value="${esc(don.nick)}"></label>
      <p class="help">填寫的暱稱會列入頁面下方的感謝名單。</p>
      <label class="fld"><span>想說的話</span><textarea class="in" data-d="msg" rows="3" maxlength="100" placeholder="最多 100 字">${esc(don.msg)}</textarea></label>
    </section>
    <section class="step"><div class="sl"><b>03</b>確認並付款</div>
      <label class="chk"><input type="checkbox" data-d="agree" ${don.agree?'checked':''}><span>我已閱讀並同意<a href="#rules">《抖內規範》</a></span></label>
      <a class="cta" id="pay" target="_blank" rel="noopener noreferrer"><span>前往藍新金流付款</span><span class="ca"></span></a>
      <p class="hint" id="hint" aria-live="polite"></p>
    </section>
  </div>
  <div class="d2-r">
    <div class="bigt" aria-hidden="true">DONATE</div>
    <aside class="receipt" aria-label="抖內明細">
      <div class="rh">抖內明細</div>
      <div class="amount"><small>NT$</small><span id="r-amt">100</span></div>
      <dl class="rl"><div><dt>暱稱</dt><dd id="r-nick">匿名</dd></div><div><dt>留言</dt><dd id="r-msg">—</dd></div><div><dt>付款方式</dt><dd>藍新金流結帳頁面</dd></div></dl>
      ${barcode('donate'+amtNow())}
      ${BULLETS('donate.notes','rnotes','每行一則說明')}
    </aside>
  </div>
  </div>
  ${thanksHTML()}
  <section class="rules-in" id="rules-sec" aria-label="抖內規範">${vRules()}</section>`;
}
function namesOf(s){return String(s||'').split(/[\n、,，;；]+/).map(x=>x.trim()).filter(Boolean)}
function thanksHTML(){
  const D=S.donate;const ed=editing();const list=D.donors||[];
  const shown=ed?list:list.filter(m=>namesOf(m.names).length);
  if(!ed&&!shown.length)return '';
  const cards=shown.map((m,i)=>{
    const real=list.indexOf(m);
    const ns=namesOf(m.names);
    return `<article class="mcard"><header><h3>${T('donate.donors.'+real+'.month',{single:1,ph:'例：2026 年 12 月'})}</h3>${ed?rowTools('donate.donors',real,list.length):`<span class="mc">${ns.length} 位</span>`}</header>${ed?T('donate.donors.'+real+'.names',{tag:'div',cls:'mnames',ph:'一行一個暱稱'}):`<ul class="mnames">${ns.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>`}</article>`;
  }).join('');
  return `<section class="thanks" aria-labelledby="thx"><div class="thx-h"><h2 id="thx">感謝名單</h2></div>${ed?'<p class="help">每個月一張卡片，暱稱一行一個。新增的月份會排在最上面。</p>':''}<div class="mgrid">${cards}</div>${ed?'<button type="button" class="tbtn add" data-act="add" data-p="donate.donors" data-t="donor">＋ 新增月份</button>':''}</section>`;
}

/* ---------- 抖內規範 ---------- */
function vRules(){
  const R=S.rules;const ed=editing();
  const secs=R.sections.map((s,i)=>`<section class="rule" id="rule-${i}"><h3><span class="rn">${CN[i]||i+1}、</span>${T('rules.sections.'+i+'.title',{single:1,ph:'條款標題'})}</h3>${ed?`<div class="btools">${rowTools('rules.sections',i,R.sections.length)}</div>`:''}${T('rules.sections.'+i+'.body',{tag:'div',cls:'rbody',ph:'條款內容',mark:1})}</section>`).join('');
  return `<div class="r2">
    <div class="r2-l">
      <div class="kick"><span>金流規章與聲明</span></div>
      <h1 class="rtitle">${T('rules.title',{single:1,ph:'標題'})}</h1>
      <div class="opinfo">${KV('rules.info','新增資料項目','項目','內容')}</div>
      <div class="rsecs">${secs}</div>
      ${ed?'<button type="button" class="tbtn add" data-act="add" data-p="rules.sections" data-t="rule">＋ 新增條款</button>':''}
    </div>
    <aside class="r2-r">
      <div class="bigt" aria-hidden="true">RULES</div>
      <div class="r2-star">${STAR1}</div>
      <ol class="toc" aria-label="條款目錄">${R.sections.map((s,i)=>`<li><button type="button" data-act="goto" data-i="${i}">${CN[i]||i+1}、${esc(s.title||'未命名條款')}</button></li>`).join('')}</ol>
    </aside>
  </div>`;
}

/* ---------- 繪製 ---------- */
function render(keep){
  const y=window.scrollY;const r=route();
  document.documentElement.classList.toggle('dark',isDark(r));
  $('#app').innerHTML=shell(r);
  if(r.page==='donate')updateDonate();
  if(r.page==='about')startSlides();else stopSlides();
  initCar();
  trackRoute(r);
  window.scrollTo(0,keep?y:0);
  if(r.scroll){const t=document.getElementById(r.scroll);if(t)t.scrollIntoView({block:'start'})}
}
function setStatus(m){
  if(m!==undefined)ENV.msg=m;
  const el=$('#st');if(!el)return;
  el.textContent=ENV.msg||(ENV.dirty?'有尚未儲存的變更':'點選文字即可直接修改');
  const d=$('[data-act="discard"]');
  if(d&&!d.dataset.armed)d.textContent=ENV.dirty?'放棄變更':'結束編輯';
}
function drawBar(){
  const el=$('#bar');if(!el)return;
  if(!ENV.canEdit){el.innerHTML='';return}
  if(!ENV.editing){el.innerHTML='<button type="button" class="fab" data-act="edit" aria-label="編輯網站" title="編輯網站"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></button>';return}
  el.innerHTML=`<div class="barin"><div class="bl"><b>編輯模式</b><span id="st" class="st"></span></div><div class="br"><button type="button" class="bb" data-act="preview">${ENV.preview?'繼續編輯':'預覽'}</button><button type="button" class="bb" data-act="discard">放棄變更</button><button type="button" class="bb pri" data-act="save">儲存並發布</button></div></div>`;
  setStatus();
}
function dirty(){
  ENV.dirty=true;ENV.msg='';setStatus();
  clearTimeout(draftTimer);
  draftTimer=setTimeout(()=>{try{localStorage.setItem(DK,JSON.stringify({rev:S.rev,state:S}))}catch(e){}},600);
}
function clearDraft(){try{localStorage.removeItem(DK)}catch(e){}}
function restoreDraft(){
  try{
    const d=JSON.parse(localStorage.getItem(DK)||'null');
    if(d&&d.rev===S.rev&&d.state){S=d.state;ENV.dirty=true;ENV.msg='已還原上次尚未儲存的草稿';return true}
  }catch(e){}
  return false;
}

/* ---------- 漫畫頁：過高的長圖自動切成 6400px 一段並轉成 JPEG ---------- */
async function slicePage(file){
  if(file.type==='image/gif')return [file];
  const bmp=await createImageBitmap(file);
  const W=bmp.width,H=bmp.height,SL=6400;
  if(H<=SL&&file.type==='image/jpeg'&&file.size<6*1024*1024){bmp.close&&bmp.close();return [file]}
  const parts=[];
  for(let y=0;y<H;y+=SL){
    const h=Math.min(SL,H-y);
    const cv=document.createElement('canvas');cv.width=W;cv.height=h;
    const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,W,h);cx.drawImage(bmp,0,y,W,h,0,0,W,h);
    const b=await new Promise(res=>cv.toBlob(res,'image/jpeg',0.85));
    if(!b)throw Object.assign(new Error('slice'),{msg:'圖片處理失敗，請換一張或縮小尺寸'});
    parts.push(b);
  }
  bmp.close&&bmp.close();
  return parts;
}
/* ---------- 儲存 ---------- */
function buildDoc(state){
  const heads=$$('head style').map(s=>s.textContent).filter(t=>t.indexOf('safe-area-inset')>-1);
  const reset=heads[0]||RESET;
  const keep=['t','m1','m2','fonts','css'].map(id=>$('#'+id).outerHTML).join('');
  const json=JSON.stringify(state).replace(/</g,'\\u003c');
  return '<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><style>'+reset+'</style></head><body>'+keep+'<div id="app"></div><script type="application/json" id="state">'+json+'<\/script><script src="app.js"><\/script></body></html>';
}
function errMsg(e){
  if(e&&e.msg)return e.msg;
  const c=e&&e.code;
  return ({too_large:'檔案太大（圖片上限 32MB）',unsupported_type:'不支援這種檔案格式',quota_or_state:'儲存空間已滿',rate_limited:'操作太頻繁，請稍候再試',not_granted:'目前沒有這個操作的權限',not_writer:'你沒有編輯這個網站的權限',conflict:'已有新版本發布，頁面即將重新載入',invalid_content:'內容格式有誤，無法儲存'})[c]||('發生錯誤'+(c?'（'+c+'）':'，請稍後再試'));
}
async function save(){
  if(ENV.busy)return;
  if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
  if(!ENV.publishState){setStatus('目前無法儲存，請確認你已登入後台');return}
  ENV.busy=true;setStatus('儲存中…');
  try{
    const out=JSON.parse(JSON.stringify(S));
    out.rev=(S.rev||1)+1;out.sample=false;
    await ENV.publishState(out);
    clearDraft();
    setStatus('已發布，頁面重新載入中…');
  }catch(e){
    setStatus(errMsg(e));
  }finally{ENV.busy=false}
}

/* ---------- 事件 ---------- */
/* 防止直接存圖：停用右鍵選單、拖曳圖片與手機長按（無法阻擋截圖或開發者工具） */
document.addEventListener('contextmenu',e=>{
  if(editing()&&e.target.closest&&e.target.closest('input,textarea,[contenteditable]'))return;
  e.preventDefault();
});
document.addEventListener('dragstart',e=>{if(e.target&&e.target.tagName==='IMG')e.preventDefault()});
document.addEventListener('click',e=>{
  if(!(e.target.closest&&e.target.closest('.menu')))$$('.menu.open').forEach(m=>{m.classList.remove('open');const bt=$('.mbtn',m);if(bt)bt.setAttribute('aria-expanded','false')});
  const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;
  const a=b.dataset.act;const p=b.dataset.p;const i=Number(b.dataset.i);
  if(a==='edit'){ENV.editing=true;ENV.preview=false;restoreDraft();drawBar();render(true);return}
  if(a==='preview'){ENV.preview=!ENV.preview;drawBar();render(true);return}
  if(a==='save'){save();return}
  if(a==='discard'){
    if(ENV.dirty&&!b.dataset.armed){b.dataset.armed='1';b.textContent='確定放棄？';setTimeout(()=>{if(b.isConnected){delete b.dataset.armed;b.textContent=ENV.dirty?'放棄變更':'結束編輯'}},3000);return}
    S=JSON.parse($('#state').textContent);ENV.dirty=false;ENV.msg='';ENV.editing=false;ENV.preview=false;clearDraft();drawBar();render(true);return;
  }
  if(a==='amt'){don.amt=Number(b.dataset.v);don.custom='';const c=$('#d-custom');if(c)c.value='';updateDonate();return}
  if(a==='goto'){const el=document.getElementById('rule-'+i);if(el)el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'});return}
  if(a==='img'){if(!ENV.assets){setStatus('目前無法上傳圖片，請確認你有編輯權限');return}pendingImg=p;$('#file').click();return}
  if(a==='imgdel'){put(p,null);dirty();render(true);return}
  if(a==='like'){
    if(b.disabled)return;
    const w=b.dataset.w,e=b.dataset.e,c=b.querySelector('.lc');
    const cur=Number(String(c.textContent).replace(/,/g,''))||0;
    c.textContent=fmt(cur+1);b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop','on');
    try{localStorage.setItem('liked:'+w+':'+e,'1')}catch(x){}
    apiPost('/api/like',{w,e}).then(res=>{c.textContent=fmt(res.likes);if(STATS[w]){STATS[w].eps=STATS[w].eps||{};STATS[w].eps[e]={views:(STATS[w].eps[e]||{}).views||0,likes:res.likes}}}).catch(()=>{c.textContent=fmt(Math.max(0,(Number(String(c.textContent).replace(/,/g,''))||1)-1))});
    return;
  }
  if(a==='menu'){const m=b.closest('.menu');const o=!m.classList.contains('open');m.classList.toggle('open',o);b.setAttribute('aria-expanded',o?'true':'false');return}
  if(a==='theme'){
    if(b.dataset.k==='work'){S.works[i].dark=b.dataset.v==='dark'}
    else{S.theme=S.theme||{};S.theme[b.dataset.k]=b.dataset.v}
    dirty();render(true);return;
  }
  if(a==='flip'){if(S.works[i].dark===undefined)S.works[i].dark=wDark(S.works[i]);S.works[i].flip=b.dataset.v==='1';dirty();render(true);return}
  if(a==='pgadd'){if(!ENV.assets){setStatus('目前無法上傳圖片，請確認你有編輯權限');return}pendingImg='__pg:'+p;$('#file').multiple=true;$('#file').click();return}
  if(a==='bmv'){const w=S.works[i];const n=(w.cards||[]).length;w.bannerAt=Math.max(0,Math.min(n,(Number(w.bannerAt)||0)+Number(b.dataset.d)));dirty();render(true);return}
  if(a==='bdy'){const w=S.works[i];const d=Number(b.dataset.d);w.bannerDy=d===0?0:Math.max(-60,Math.min(120,(Number(w.bannerDy)||0)+d));dirty();render(true);return}
  if(a==='slide'){gotoSlide(i,true);return}
  if(a==='show'){S.about.showcase=b.dataset.v;dirty();render(true);return}
  if(a==='mv'){
    const arr=get(p);const j=i+Number(b.dataset.d);
    if(j<0||j>=arr.length)return;
    const t=arr[i];arr[i]=arr[j];arr[j]=t;dirty();render(true);return;
  }
  if(a==='add'){
    const arr=get(p);const t=b.dataset.t;const item=TPL[t]();if(t==='donor')arr.unshift(item);else arr.push(item);dirty();
    if(t==='work'){location.hash='#works-'+item.id}else render(true);
    return;
  }
  if(a==='del'){
    if(!b.dataset.armed){b.dataset.armed='1';b.dataset.label=b.textContent;b.textContent='確定刪除？';setTimeout(()=>{if(b.isConnected){delete b.dataset.armed;b.textContent=b.dataset.label}},3000);return}
    get(p).splice(i,1);dirty();
    if(p==='works'){location.hash='#works'}
    render(true);return;
  }
});
document.addEventListener('focusout',e=>{
  const el=e.target;
  if(!el||!el.matches||!el.matches('[contenteditable][data-p]'))return;
  const p=el.dataset.p;
  let v=el.innerText.replace(/\u00a0/g,' ');
  if(el.dataset.single)v=v.replace(/\s*\n\s*/g,' ').trim();
  else v=v.replace(/^\n+/,'').replace(/\n{3,}/g,'\n\n').replace(/\s+$/,'');
  if(get(p)!==v){
    put(p,v);dirty();
    $$('[data-p="'+p+'"]').forEach(x=>{if(x!==el&&x.matches('[contenteditable]'))x.textContent=v});
  }
});
document.addEventListener('input',e=>{
  const t=e.target;if(!t||!t.matches)return;
  if(t.matches('[contenteditable]')){if(t.textContent===''&&t.innerHTML!=='')t.innerHTML='';return}
  if(t.matches('input[data-p]')){
    const p=t.dataset.p;
    put(p,t.dataset.num?(Number(t.value)||0):t.value);dirty();
    if(/^works\.\d+\.name$/.test(p)){const on=$('.mbtn span');if(on&&route().page==='works'&&route().id)on.textContent=t.value||'未命名作品'}
    if(/^works\.\d+\.(status|tab|genre|platforms)/.test(p))refreshBar(p);
    if(/^about\.links\./.test(p))refreshLinks();
    return;
  }
  if(t.matches('[data-d]')){
    const k=t.dataset.d;
    if(k==='agree')don.agree=t.checked;else don[k]=t.value;
    updateDonate();
  }
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t||!t.matches)return;
  if(t.matches('input[data-url]')){const v=normUrl(t.value);t.value=v;put(t.dataset.p,v);dirty();refreshBar(t.dataset.p);refreshLinks();return}
  if(t.matches('input[data-num]')&&/^donate\./.test(t.dataset.p)){const D=S.donate;if(D.min<1)D.min=1;if(D.max<D.min)D.max=D.min;t.value=get(t.dataset.p)}
  if(t.matches('[data-d="agree"]')){don.agree=t.checked;updateDonate()}
});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.matches&&e.target.matches('[data-single]')){e.preventDefault();e.target.blur()}
  if(e.key==='Escape')$$('.menu.open').forEach(m=>{m.classList.remove('open');const bt=$('.mbtn',m);if(bt){bt.setAttribute('aria-expanded','false');bt.focus()}});
});
document.addEventListener('error',e=>{
  const t=e.target;
  if(t&&t.tagName==='IMG'){const f=t.closest('.frame');if(f)f.classList.add('broken')}
},true);
window.addEventListener('hashchange',()=>render(false));

/* ---------- 啟動 ---------- */
document.body.insertAdjacentHTML('beforeend','<div id="bar"></div><input type="file" id="file" hidden accept="image/png,image/gif,image/jpeg,image/webp">');
$('#file').addEventListener('change',async()=>{
  const fl=[...$('#file').files];$('#file').value='';const multi=$('#file').multiple;$('#file').multiple=false;
  if(multi&&pendingImg&&pendingImg.indexOf('__pg:')===0){
    const pp=pendingImg.slice(5);pendingImg=null;
    fl.sort((x,y)=>x.name.localeCompare(y.name,undefined,{numeric:true}));
    let n=0;
    for(const g of fl){
      if(!/^image\/(png|gif|jpeg|webp)$/.test(g.type)||g.size>32*1024*1024)continue;
      setStatus('上傳中 '+(n+1)+' / '+fl.length+'…');
      try{for(const part of await slicePage(g)){const rr=await ENV.assets.upload(part);urls[rr.id]=rr.url;get(pp).push(rr.id);dirty()}n++}catch(err){setStatus(errMsg(err));break}
    }
    render(true);setStatus('已加入 '+n+' 張圖片，記得按「儲存並發布」');return;
  }
  const f=fl[0];
  if(!f||!pendingImg)return;
  const p=pendingImg;pendingImg=null;
  if(!/^image\/(png|gif|jpeg|webp)$/.test(f.type)){setStatus('請選擇 PNG 或 GIF 圖片（也可用 JPG、WebP）');return}
  if(f.size>32*1024*1024){setStatus('檔案太大（圖片上限 32MB）');return}
  setStatus('圖片上傳中…');
  try{
    const r=await ENV.assets.upload(f);
    urls[r.id]=r.url;
    put(p,r.id);
    dirty();render(true);
    setStatus('圖片已上傳，記得按「儲存並發布」');
  }catch(err){setStatus(errMsg(err))}
});
render(false);
(async()=>{
  try{
    if(document.documentElement.getAttribute('data-admin')!=='1')return;
    ENV.canEdit=true;
    const ERR={too_large:'檔案太大（單張上限 24MB），請先壓縮或切開再上傳',unsupported_type:'不支援這種檔案格式（可用 PNG、JPG、WebP、GIF）',unauthorized:'登入已過期，請重新整理頁面再登入',no_storage:'後台儲存空間尚未設定，請檢查 KV 綁定',bad_origin:'來源不符，請重新整理頁面'};
    const fail=(r,j)=>{const code=(j&&j.error)||(r.status===401?'unauthorized':'');const e=new Error(code);e.msg=ERR[code]||('操作失敗（'+r.status+'）');throw e};
    ENV.assets={upload:async blob=>{
      const r=await fetch('/api/admin/upload',{method:'POST',headers:{'content-type':blob.type||'application/octet-stream'},body:blob,credentials:'same-origin'});
      let j=null;try{j=await r.json()}catch(_){}
      if(!r.ok||!j||!j.id)fail(r,j);
      return j;
    }};
    ENV.publishState=async state=>{
      const r=await fetch('/api/admin/content',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(state),credentials:'same-origin'});
      let j=null;try{j=await r.json()}catch(_){}
      if(!r.ok)fail(r,j);
      setTimeout(()=>location.reload(),700);
    };
    drawBar();render(true);
  }catch(e){}
})();
})();
