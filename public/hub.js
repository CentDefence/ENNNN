/* Спільне для всіх сторінок: баланс XP, профіль, магазин, пошук Ctrl+F */
(function(){
const q=s=>document.querySelector(s),el=(h)=>{const d=document.createElement('div');d.innerHTML=h;return d.firstElementChild};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ls=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch{return d}};
const key=()=>{try{return localStorage.getItem('eiu_sk')||''}catch{return ''}};
const ITEMS={
 frame:[['f_red','Red Neon',60,'#ff3b4e,#ff8a5c'],['f_green','Emerald',60,'#12c46b,#b8f35a'],['f_gold','Golden',150,'#f7c948,#fff1a8,#c98a10'],['f_rain','Rainbow',300,'#ff4d4d,#ffe14a,#3ddc84,#2ea8ff,#d946ef']],
 banner:[['b_sun','Sunset',80,'#ff7a18,#d946ef'],['b_sea','Ocean',80,'#0b3d91,#27b6ff'],['b_cine','Cinema',150,'#3a0d12,#c1272d,#0f5b35'],['b_sky','Aurora',250,'#061a2b,#12c46b,#7a5cff']],
 name:[['n_pink','Neon Pink',60,'#ff3b8d,#ff9ac6'],['n_ice','Ice Blue',100,'#27b6ff,#c4f1ff'],['n_gold','Pure Gold',150,'#f7c948,#fff1a8,#e0a21a'],['n_rain','Rainbow',250,'#ff4d4d,#ffe14a,#3ddc84,#2ea8ff,#d946ef']],
 theme:[['t_green','Green',120,'#19b36b'],['t_red','Red',120,'#e5383b'],['t_violet','Violet',120,'#8b5cf6'],['t_orange','Orange',120,'#f08c00']],
 badge:[['g_star','⭐ Star',40],['g_fire','🔥 On Fire',70],['g_book','📚 Bookworm',90],['g_crown','👑 Queen',400]]};
const CAT={frame:'Avatar Frames',banner:'Banners',name:'Usernames',theme:'Themes',badge:'Badges'};
const ALL={};for(const t in ITEMS)for(const [id,n,p,c] of ITEMS[t])ALL[id]={id,n,p,c,t};
const REG=Object.keys(ALL),RARE=[['r_aur','Aurora Ring',420,'#27b6ff,#7a5cff,#3ddc84','frame'],['r_neb','Nebula Banner',520,'#1a0b4a,#d946ef,#27b6ff','banner'],['r_lava','Lava Name',380,'#ff3b4e,#ffb020,#fff1a8','name'],['r_ice','Frost Theme',450,'#5ad1ff','theme'],['r_dr','🐉 Dragon',600,'','badge'],['r_gem','💎 Diamond',700,'','badge']];
for(const [id,n,p,c,t] of RARE)ALL[id]={id,n,p,c,t,rare:1};
const WK=6048e5,wkN=()=>Math.floor((Date.now()-3456e5)/WK),wkEnd=()=>(wkN()+1)*WK+3456e5,rr=s=>{s=Math.sin(s*9301+49297)*233280;return s-Math.floor(s)};
function merchant(){const w=wkN();return{id:RARE[Math.floor(rr(w+7)*RARE.length)][0],until:wkEnd()}}
function sale(id){const w=wkN(),L=REG.map((i,k)=>[rr(w*31+k),i]).sort((a,b)=>a[0]-b[0]).slice(0,3).map(x=>x[1]),k=L.indexOf(id);return k<0?null:{pct:[15,25,35][k],until:wkEnd()}}
function price(id){const s=sale(id);return s?Math.round(ALL[id].p*(1-s.pct/100)):ALL[id].p}
function season(){let o='';try{o=localStorage.getItem('eiu_season')||''}catch{}const m=new Date().getMonth();return o||(m>10||m<2?'winter':m<5?'spring':m<8?'summer':'autumn')}
function preview(id){const x=ALL[id],eq={...H.eq};if(x.t!=='badge')eq[x.t]=id;const th=eq.theme?ALL[eq.theme].c.split(',')[0]:'#e8336d',bn=eq.banner?grad(ALL[eq.banner].c):grad('#5865f2,#1d9bf0'),fr=eq.frame?grad(ALL[eq.frame].c):'transparent',nm=eq.name?`background:linear-gradient(90deg,${ALL[eq.name].c});-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent`:'',bd=[...H.own.filter(i=>ALL[i]?.t==='badge'),...(x.t==='badge'?[id]:[])];
return `<div class="pv" style="--th:${th}"><div class="pvb" style="background:${img(H.banner)&&x.t!=='banner'?`url(${H.banner}) center/cover`:bn}"></div><div class="pvm"><span class="hb-av" style="background:${fr}"><i style="background:${th}">${img(H.avatar)?`<img src="${H.avatar}" alt="">`:esc(H.name[0]||'Ю')}</i></span><h3 style="margin:6px 0 0;${nm}">${esc(H.name)}</h3><div class="hb-mut">@yulia</div>${[...new Set(bd)].map(i=>`<span class="hb-tag">${ALL[i].n}</span>`).join('')}</div></div>`}
let H=Object.assign({t:0,base:null,spent:0,own:[],wish:[],bonus:0,eq:{badges:[]},name:'Юля',bio:'',status:'',avatar:'',banner:''},ls('eiu_hub',{}));
let S={grades:ls('eiu_v2',{}).G||{},topics:ls('eiu_v2',{}).T||{},vocab:ls('eiu_v2',{}).VOC||[],homework:ls('eiu_v2',{}).HW||[],news:ls('eiu_v2',{}).N||[]};
const grades=()=>Object.values(S.grades).filter(g=>+g.g>0);
const earned=()=>grades().reduce((a,g)=>a+g.g*5,0)+(+ls('eiu_train',{}).xp||0);
const base=()=>H.base??earned();
const bal=()=>Math.max(0,earned()-base()-H.spent+(+H.bonus||0));
function save(){H.t=Date.now();try{localStorage.setItem('eiu_hub',JSON.stringify(H))}catch{toast('Сховище браузера заповнене')}paint();
 if(key())fetch('/api/train',{method:'POST',headers:{'Content-Type':'application/json','x-student':key()},body:JSON.stringify({key:'hub',data:JSON.stringify(H)})}).then(r=>{if(!r.ok)throw 0}).catch(()=>toast('Збережено лише на цьому пристрої'))}
function toast(t){const e=el(`<div class="hb-toast">${esc(t)}</div>`);document.body.append(e);setTimeout(()=>e.remove(),2600)}
const grad=c=>`linear-gradient(135deg,${c})`;
const img=s=>/^data:image\/[a-z+]+;base64,[A-Za-z0-9+\/=]+$/.test(s)?s:'';
const avatar=()=>`<span class="hb-av" style="background:${H.eq.frame?grad(ALL[H.eq.frame].c):'transparent'}"><i>${img(H.avatar)?`<img src="${H.avatar}" alt="">`:esc(H.name[0]||'Ю')}</i></span>`;

document.head.append(el(`<style>
.hb-bal{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:auto;padding:7px 12px;border-radius:99px;border:1px solid #ffffff40;background:#0003;color:#fff;font:800 13px Manrope,sans-serif;cursor:pointer}
.side .hb-bal~.me,.side .hb-bal~.user{margin-top:0;cursor:pointer}
.hb-float{position:fixed;right:14px;top:calc(12px + env(safe-area-inset-top,0px));z-index:40;background:#14141bdd}
@media(min-width:901px){.side~* .hb-float,.hb-hide{display:none}}
.hb-shop{display:flex;gap:11px;align-items:center;padding:9px 12px;border-radius:12px;color:#fff;font-weight:800;text-decoration:none;background:linear-gradient(135deg,#d7263d,#138a50);white-space:nowrap}
.hb-ov{position:fixed;inset:0;z-index:100;background:#000b;display:flex;justify-content:center;align-items:flex-start;padding:5vh 12px;overflow:auto;font:15px/1.45 Manrope,system-ui,sans-serif}
.hb-box{width:min(520px,100%);background:#17171f;color:#f2f2f7;border-radius:20px;overflow:hidden;border:1px solid #ffffff1f}
.hb-box input,.hb-box textarea,.hb-box select{width:100%;box-sizing:border-box;background:#0f0f15;color:#fff;border:1px solid #ffffff26;border-radius:10px;padding:10px;font:inherit;margin:4px 0}
.hb-b{border:0;border-radius:10px;padding:9px 14px;font:700 13px inherit;cursor:pointer;background:#2b2b38;color:#fff}.hb-b.go{background:#138a50}
.hb-ban{height:150px;background-size:cover;background-position:center}
.hb-pad{padding:0 18px 18px}.hb-av{display:inline-block;width:92px;height:92px;padding:5px;border-radius:50%;margin-top:-48px}
.hb-av i{display:grid;place-items:center;width:100%;height:100%;border-radius:50%;overflow:hidden;background:#e8336d;border:4px solid #17171f;box-sizing:border-box;font:800 30px Manrope,sans-serif;color:#fff}.hb-av img{width:100%;height:100%;object-fit:cover}
.hb-stats{display:flex;gap:22px;margin:12px 0;border-block:1px solid #ffffff1a;padding:10px 0}.hb-stats b{display:block;font-size:19px}.hb-mut{color:#9a9aae;font-size:13px}
.hb-tag{display:inline-block;background:#ffffff14;border-radius:8px;padding:3px 9px;margin:6px 6px 0 0;font-size:13px}
.hb-r{display:block;padding:10px 16px;border-top:1px solid #ffffff14;color:#fff;text-decoration:none}.hb-r:hover{background:#ffffff12}
.hb-toast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:120;background:#138a50;color:#fff;padding:10px 18px;border-radius:12px;font:700 14px Manrope,sans-serif}
</style>`));

const nameCss=()=>{const n=H.eq.name&&ALL[H.eq.name];return n?`background:linear-gradient(90deg,${n.c});-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent`:''};
function theme(){const c=H.eq.theme&&ALL[H.eq.theme].c,r=document.documentElement.style;for(const v of ['--pk','--pk2','--b1','--ac'])c?r.setProperty(v,c):r.removeProperty(v)}
function paint(){theme();document.querySelectorAll('.hb-bal').forEach(b=>b.textContent=bal()+' XP');
 document.querySelectorAll('.side .me b:first-child,.side .user .av').forEach(a=>{if(img(H.avatar)){a.style.background=`center/cover url(${H.avatar})`;a.style.color='transparent'}a.style.boxShadow=H.eq.frame?'0 0 0 3px '+ALL[H.eq.frame].c.split(',')[0]:''});
 dispatchEvent(new Event('hub'))}

function overlay(cls){q('.hb-ov')?.remove();const o=el(`<div class="hb-ov"><div class="hb-box ${cls||''}"></div></div>`);o.onclick=e=>{if(e.target===o)o.remove()};document.body.append(o);return o.firstElementChild}
function profile(edit){const b=overlay(),bn=H.eq.banner?grad(ALL[H.eq.banner].c):grad('#5865f2,#1d9bf0');
 b.innerHTML=`<div class="hb-ban" style="background-image:${img(H.banner)?`url(${H.banner})`:bn}"></div><div class="hb-pad">
 <div style="display:flex;justify-content:space-between;align-items:flex-start">${avatar()}<button class="hb-b" data-a="edit" style="margin-top:10px">${edit?'Назад':'Редагувати профіль'}</button></div>`+
 (edit?`<label>Ім’я<input id="pn" maxlength="30" value="${esc(H.name)}"></label><label>Статус<input id="ps" maxlength="60" value="${esc(H.status)}"></label><label>Про себе<textarea id="pb" maxlength="200">${esc(H.bio)}</textarea></label>
 <label>Аватарка<input type="file" accept="image/*" data-img="avatar"></label><label>Свій банер<input type="file" accept="image/*" data-img="banner"></label>
 ${['frame','banner','name','theme'].map(t=>`<label>${CAT[t]}<select data-eq="${t}"><option value="">Стандарт</option>${H.own.filter(i=>ALL[i]?.t===t).map(i=>`<option value="${i}"${H.eq[t]===i?' selected':''}>${ALL[i].n}</option>`).join('')}</select></label>`).join('')}
 <button class="hb-b go" data-a="save">Зберегти</button> <button class="hb-b" data-a="clear">Прибрати фото й банер</button>`
 :`<h2 style="margin:6px 0 0;${nameCss()}">${esc(H.name)}</h2><div class="hb-mut">@yulia · учениця EnglishInUA</div>${H.status?`<div class="hb-tag">💬 ${esc(H.status)}</div>`:''}<p>${esc(H.bio||'Тут буде розповідь про себе.')}</p>
 <div class="hb-stats"><span><b>${bal()}</b>XP</span><span><b>${grades().length}</b>оцінок</span><span><b>${S.vocab.length}</b>слів</span></div>
 ${H.own.filter(i=>ALL[i]?.t==='badge').map(i=>`<span class="hb-tag">${ALL[i].n}</span>`).join('')||'<span class="hb-mut">Значки з’являться після покупки в магазині.</span>'}<p><a class="hb-b go" style="text-decoration:none" href="/shop/">Відкрити магазин</a></p>`)+'</div>';
 b.onclick=e=>{const a=e.target.dataset.a;if(a==='edit')profile(!edit);if(a==='clear'){H.avatar=H.banner='';save();location.reload()}if(a==='save'){H.name=q('#pn').value.trim()||'Юля';H.status=q('#ps').value.trim();H.bio=q('#pb').value.trim();save();profile()}};
 b.onchange=e=>{const t=e.target;if(t.dataset.eq){H.eq[t.dataset.eq]=t.value;if(t.dataset.eq==='banner')H.banner='';save()}
  if(t.dataset.img&&t.files[0]){const k=t.dataset.img,i=new Image();i.onload=()=>{const [w,h]=k==='avatar'?[180,180]:[640,220],c=document.createElement('canvas');c.width=w;c.height=h;const s=Math.max(w/i.width,h/i.height);c.getContext('2d').drawImage(i,(w-i.width*s)/2,(h-i.height*s)/2,i.width*s,i.height*s);H[k]=c.toDataURL('image/jpeg',.78);URL.revokeObjectURL(i.src);save();toast('Фото додано')};i.onerror=()=>toast('Не вдалося прочитати фото');i.src=URL.createObjectURL(t.files[0])}}}

function search(){const b=overlay();b.innerHTML='<div style="padding:12px"><input id="sq" placeholder="Слова, теми уроків, оцінки, домашні завдання…"></div><div id="sr"></div>';
 const data=[...S.vocab.map(v=>['Слово',v.word+' — '+v.translation]),...Object.entries(S.topics).map(([k,t])=>['Тема уроку',t+' · '+k.replace('|',' · ')]),
  ...Object.entries(S.grades).map(([k,g])=>['Оцінка',k.split('|').slice(1).join(' · ')+' · '+(g.a?'н':g.g)+(g.n?' · '+g.n:'')]),...S.homework.map(h=>['Домашнє',h.title+' · '+(h.subject||'')+' · '+(h.date||'')]),...S.news.map(n=>['Новина',n.t+' '+(n.x||'')])];
 const i=q('#sq');i.oninput=()=>{const v=i.value.trim().toLowerCase(),f=v?data.filter(d=>d.join(' ').toLowerCase().includes(v)).slice(0,30):[];
  q('#sr').innerHTML=f.map(d=>`<a class="hb-r" href="/diary/"><span class="hb-mut">${d[0]}</span><br>${esc(d[1])}</a>`).join('')||`<div class="hb-r hb-mut">${v?'Нічого не знайдено':'Почни вводити. Esc закриває пошук.'}</div>`};i.oninput();i.focus()}
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.code==='KeyF'){e.preventDefault();search()}if(e.key==='Escape')q('.hb-ov')?.remove()},true);

const chip=()=>{const c=el('<button class="hb-bal" title="Баланс і профіль"></button>');c.onclick=()=>profile();return c};
const me=q('.side .me,.side .user');
if(me){const a=el('<a class="hb-shop" href="/shop/">Shop</a>'),c=chip();me.before(a,c);a.style.marginTop='8px';c.style.marginTop='auto';me.onclick=()=>profile()}

window.HUB={price,sale,merchant,season,preview,wishHas:i=>(H.wish||[]).includes(i),wishToggle(i){H.wish=H.wish||[];const k=H.wish.indexOf(i);k<0?H.wish.push(i):H.wish.splice(k,1);save()},addBonus(n){H.bonus=(+H.bonus||0)+n;save()},nameCss,avatar,img,stats(){const g=grades();return{n:g.length,avg:g.length?g.reduce((a,x)=>a+ +x.g,0)/g.length:0,words:S.vocab.length,earned:earned()}},ITEMS,CAT,ALL,base,bal,toast,overlay,esc,state:()=>H,buy(id){const x=ALL[id],pr=price(id);if(H.own.includes(id)||bal()<pr)return false;H.spent+=pr;H.own.push(id);H.wish=(H.wish||[]).filter(w=>w!==id);if(x.t!=='badge')H.eq[x.t]=id;if(x.t==='banner')H.banner='';save();return true}};
paint();
if(!key()&&H.base==null){H.base=earned();H.local=1;save()}
setInterval(()=>document.querySelectorAll('.hb-bal').forEach(b=>b.textContent=bal()+' XP'),2000);
if(key())fetch('/api/state',{cache:'no-store',headers:{'x-student':key()}}).then(r=>r.ok?r.json():Promise.reject()).then(j=>{const p=o=>{const x={};for(const k in o||{})try{x[k]=JSON.parse(o[k])}catch{}return x};
 S={grades:p(j.grades),topics:j.topics||{},vocab:Object.values(p(j.vocab)),homework:Object.values(p(j.homework)),news:Object.values(p(j.news))};
 const tr=p(j.train),r=tr.hub;if(r&&(H.local||H.base==null||r.t>H.t)){H.local=0;Object.assign(H,r);localStorage.setItem('eiu_hub',JSON.stringify(H))}
 if(tr.main&&tr.main.xp>(+ls('eiu_train',{}).xp||0))localStorage.setItem('eiu_train',JSON.stringify(tr.main));
 if(H.base==null||H.local){H.base=earned();H.local=0;save()}else paint()}).catch(()=>{});
})();
