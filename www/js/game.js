/* De potrero a la final · v1.0
   Motor del juego. El contenido (zonas, preguntas, textos, datos curiosos) se carga desde /data.
   Los textos de la interfaz están en data/lang/<idioma>.json. */
(async()=>{
const getJSON=p=>fetch(p).then(r=>{if(!r.ok)throw new Error(p);return r.json()});
const D=await getJSON("data/theme.json");
/* ===== estado guardado en el celular, sin registro ===== */
const KEY="potrero-v1",OLDKEY="potrero-proto-v1";
const DEF={lives:5,lifeT:0,stars:{},coins:500,played:0,streak:0,lastDaily:"",seen:{},onb:false,lang:"es",country:"",
  a11y:{cb:false,big:false,calm:false,sound:true,vib:true},name:"",tut:false,ach:{},st:{goals:0,long:0,perfect:0,correct:0,answered:0},
  noAds:false,week:"",weekStars:0,chatSeen:{}};
let save=JSON.parse(JSON.stringify(DEF));
try{const s=JSON.parse(localStorage.getItem(KEY));if(s)save={...save,...s};
  else{const o=JSON.parse(localStorage.getItem(OLDKEY));if(o){["stars","coins","streak","lastDaily","played","noAds","weekStars","week"].forEach(k=>{if(o[k]!==undefined)save[k]=o[k]});if(o.me&&o.me.name&&o.me.name!=="Vos")save.name=o.me.name}}}catch(e){}
save.a11y={...DEF.a11y,...save.a11y};save.st={...DEF.st,...save.st};
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}};
/* idiomas: textos en data/lang/<idioma>.json; preguntas por ID con todas las traducciones adentro.
   Español: voseo para AR/UY/PY, tuteo (es-tu) para el resto, y jerga por país (slang.es.json). */
const LANGS=[["es","Español","🇪🇸"],["en","English","🇬🇧"],["de","Deutsch","🇩🇪"],["fr","Français","🇫🇷"],["it","Italiano","🇮🇹"]];
const VOSEO=["AR","UY","PY"];
const fresh=!localStorage.getItem(KEY);
if(fresh){const nl=(navigator.language||"es").slice(0,2).toLowerCase();if(LANGS.some(x=>x[0]===nl))save.lang=nl;for(const l of [...(navigator.languages||[]),navigator.language||""]){const m=/[-_]([A-Za-z]{2})$/.exec(l),c=m&&m[1].toUpperCase();if(c&&"AR UY CL PY MX CO PE EC BO VE ES US BR DE FR IT GB".split(" ").includes(c)){save.country=c;break}}}
if(!LANGS.some(x=>x[0]===save.lang))save.lang="es";
const LG=save.lang;
const deepMerge=(a,b)=>{const o=Array.isArray(a)?a.slice():{...a};for(const[k,v]of Object.entries(b||{}))o[k]=(v&&typeof v==="object"&&!Array.isArray(v)&&a&&typeof a[k]==="object")?deepMerge(a[k],v):v;return o};
let L=await getJSON("data/lang/es.json");
if(LG!=="es")L=deepMerge(L,await getJSON(`data/lang/${LG}.json`).catch(()=>({})));
const ctry=()=>save.country||"AR";
let SL=null;
if(LG==="es"&&!VOSEO.includes(ctry())){L=deepMerge(L,await getJSON("data/lang/es-tu.json").catch(()=>({})))}
if(LG==="es"){const all=await getJSON("data/lang/slang.es.json").catch(()=>({}));const m=all[ctry()];
  if(m&&Object.keys(m).length){const keys=Object.keys(m).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"));SL={re:new RegExp("(?<![\\p{L}])("+keys.join("|")+")(?![\\p{L}])","gu"),m}}}
const sl=s=>SL&&typeof s==="string"?s.replace(SL.re,w=>SL.m[w]??w):s;
const slDeep=v=>typeof v==="string"?sl(v):Array.isArray(v)?v.map(slDeep):v&&typeof v==="object"?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,slDeep(x)])):v;
if(SL){const t=L.title;L=slDeep(L);L.title=t}
const T=(k,v)=>{let s=L[k]??k;if(v)for(const[a,b]of Object.entries(v))s=String(s).replace("{"+a+"}",b);return s};
const FACTS=slDeep(await getJSON(`data/facts.${LG}.json`).catch(()=>getJSON("data/facts.es.json")));
const toQ=x=>{const tr=x[LG]||x.es;return {q:sl(tr.q),o:tr.o.map(sl),c:x.c,t:(L.topics&&L.topics[x.t])||x.t,id:x.id,d:x.d||1}};
const GENERAL=(await getJSON("data/questions/general.json")).filter(x=>x[LG]||LG==="es").map(toQ);
const LOCAL_AR=(LG==="es"&&ctry()==="AR")?(await getJSON("data/questions/local.AR.es.json")).map(x=>({...x,d:x.d||1})):[];
const QBYID=Object.fromEntries(GENERAL.map(q=>[q.id,q]));
if(L.zones)D.zones=D.zones.map((z,i)=>({...z,...(L.zones[i]||{})}));
if(SL)D.zones=D.zones.map(z=>{const o={...z};for(const k of ["name","sub","rivals","prize"])if(o[k]!=null)o[k]=slDeep(o[k]);return o});
const ZS=D.zones,ZL=20,NLV=ZS.length*ZL;
const ONLINE=await getJSON("data/online.json").catch(()=>({enabled:false}));
if(window.NativeAds)NativeAds.init();
const CAP=window.Capacitor&&Capacitor.Plugins||{};
/* países: los que tienen preguntas propias van primero */
const COUNTRIES0=[["AR","Argentina","🇦🇷",1],["UY","Uruguay","🇺🇾"],["CL","Chile","🇨🇱"],["PY","Paraguay","🇵🇾"],["MX","México","🇲🇽"],["CO","Colombia","🇨🇴"],["PE","Perú","🇵🇪"],["EC","Ecuador","🇪🇨"],["BO","Bolivia","🇧🇴"],["VE","Venezuela","🇻🇪"],["ES","España","🇪🇸"],["US","Estados Unidos","🇺🇸"],["BR","Brasil","🇧🇷"],["DE","Alemania","🇩🇪"],["FR","Francia","🇫🇷"],["IT","Italia","🇮🇹"],["GB","Reino Unido","🇬🇧"],["XX","Otro país","🌎"]];
const COUNTRIES=COUNTRIES0.map(([k,n,f,x])=>[k,(L.countries&&L.countries[k])||n,f,x]);
const detectCountry=()=>{const ls=[...(navigator.languages||[]),navigator.language||""];for(const l of ls){const m=/[-_]([A-Za-z]{2})$/.exec(l);if(m){const c=m[1].toUpperCase();if(COUNTRIES.some(x=>x[0]===c))return c}}return "AR"};
const cname=c=>(COUNTRIES.find(x=>x[0]===c)||COUNTRIES[COUNTRIES.length-1]);
function relaunch(){const u=location.pathname+"?rapido"+(location.hash||"");location.replace(u)}
/* ===== utilidades ===== */
const $=s=>document.querySelector(s);
const esc=t=>String(t).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dkey=d=>d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();
const today=dkey(new Date());
const rng=seed=>()=>{seed=(seed*9301+49297)%233280;return seed/233280};
const shuffle=(a,r=Math.random)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const IC=(n,c="")=>`<img class="ic ${c}" src="img/icons/${n}.webp" alt="">`;
const untilMidnight=()=>{const n=new Date(),m=new Date(n);m.setHours(24,0,0,0);const d=m-n;return `${Math.floor(d/36e5)}h ${Math.floor(d%36e5/6e4)}m`};
const weekKey=()=>{const d=new Date(),j=new Date(d.getFullYear(),0,1);return d.getFullYear()+"-"+Math.ceil(((d-j)/864e5+j.getDay()+1)/7)};
const totalStars=()=>Object.values(save.stars).reduce((a,b)=>a+b,0);
const curLevel=()=>{let g=0;while(save.stars[g]>0&&g<NLV-1)g++;return g};
const zoneOpen=z=>z===0||save.stars[z*ZL-1]>0;
const zShort=z=>(z.name.split("·")[1]||z.name).trim();
function applyA11y(){const b=document.body.classList;b.toggle("cb",save.a11y.cb);b.toggle("big",save.a11y.big);b.toggle("calm",save.a11y.calm)}
applyA11y();
/* vidas: se recarga 1 cada 20 minutos hasta 5 */
const LIFE_MS=20*60e3;
function regen(){if(save.lives>=5){save.lifeT=0;return}if(!save.lifeT)save.lifeT=Date.now();const n=Math.floor((Date.now()-save.lifeT)/LIFE_MS);if(n>0){save.lives=Math.min(5,save.lives+n);save.lifeT=save.lives>=5?0:save.lifeT+n*LIFE_MS;persist()}}
regen();

/* ===== sonido (sintetizado, sin archivos) y vibración ===== */
let AC=null;
const ac=()=>{if(!AC){const C=window.AudioContext||window.webkitAudioContext;if(C)AC=new C()}if(AC&&AC.state==="suspended")AC.resume();return AC};
function noise(a,dur){const b=a.createBuffer(1,a.sampleRate*dur,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=a.createBufferSource();s.buffer=b;return s}
function env(a,g,t0,peak,att,dec){g.gain.setValueAtTime(0.0001,t0);g.gain.exponentialRampToValueAtTime(peak,t0+att);g.gain.exponentialRampToValueAtTime(0.0001,t0+att+dec)}
const SFX={
  whistle(n=1){const a=ac();if(!a)return;for(let k=0;k<n;k++){const t=a.currentTime+k*.42,o=a.createOscillator(),g=a.createGain(),l=a.createOscillator(),lg=a.createGain();
    o.frequency.value=2750;l.frequency.value=32;lg.gain.value=140;l.connect(lg).connect(o.frequency);o.connect(g).connect(a.destination);env(a,g,t,.16,.02,k===n-1&&n>1?.7:.3);o.start(t);l.start(t);o.stop(t+1.2);l.stop(t+1.2)}},
  kick(){const a=ac();if(!a)return;const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.frequency.setValueAtTime(160,t);o.frequency.exponentialRampToValueAtTime(50,t+.12);o.connect(g).connect(a.destination);env(a,g,t,.5,.005,.14);o.start(t);o.stop(t+.2);
    const s=noise(a,.06),f=a.createBiquadFilter(),g2=a.createGain();f.type="bandpass";f.frequency.value=1200;s.connect(f).connect(g2).connect(a.destination);env(a,g2,t,.25,.002,.05);s.start(t)},
  net(){const a=ac();if(!a)return;const t=a.currentTime,s=noise(a,.6),f=a.createBiquadFilter(),g=a.createGain();f.type="lowpass";f.frequency.setValueAtTime(5000,t);f.frequency.exponentialRampToValueAtTime(400,t+.5);s.connect(f).connect(g).connect(a.destination);env(a,g,t,.35,.01,.5);s.start(t);SFX.crowd(1.8)},
  crowd(d=1.4){const a=ac();if(!a)return;const t=a.currentTime,s=noise(a,d),f=a.createBiquadFilter(),g=a.createGain();f.type="bandpass";f.frequency.value=900;f.Q.value=.6;s.connect(f).connect(g).connect(a.destination);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.3,t+.35);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.start(t)},
  ok(){const a=ac();if(!a)return;[660,990].forEach((fq,i)=>{const t=a.currentTime+i*.09,o=a.createOscillator(),g=a.createGain();o.type="triangle";o.frequency.value=fq;o.connect(g).connect(a.destination);env(a,g,t,.22,.01,.18);o.start(t);o.stop(t+.3)})},
  bad(){const a=ac();if(!a)return;const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type="square";o.frequency.setValueAtTime(220,t);o.frequency.linearRampToValueAtTime(130,t+.3);o.connect(g).connect(a.destination);env(a,g,t,.12,.01,.3);o.start(t);o.stop(t+.4)},
  coin(){const a=ac();if(!a)return;[988,1319].forEach((fq,i)=>{const t=a.currentTime+i*.08,o=a.createOscillator(),g=a.createGain();o.type="square";o.frequency.value=fq;o.connect(g).connect(a.destination);env(a,g,t,.07,.005,.15);o.start(t);o.stop(t+.25)})}};
const sfx=(k,...x)=>{if(save.a11y.sound)try{SFX[k](...x)}catch(e){}};
function haptic(kind){if(!save.a11y.vib)return;const H=CAP.Haptics;
  try{if(H){if(kind==="ok")H.impact({style:"LIGHT"});else if(kind==="bad")H.notification({type:"ERROR"});else if(kind==="goal")H.notification({type:"SUCCESS"});else H.impact({style:"MEDIUM"});return}
    if(navigator.vibrate)navigator.vibrate(kind==="bad"?[60,40,60]:kind==="goal"?[40,30,40,30,120]:25)}catch(e){}}
function sparkle(el,n=16){if(save.a11y.calm||!el)return;const r=el.getBoundingClientRect();for(let i=0;i<n;i++){const s=document.createElement("i");s.className="spark";const a=Math.random()*Math.PI*2,d=40+Math.random()*70;
  s.style.left=(r.left+r.width*(.2+Math.random()*.6))+"px";s.style.top=(r.top+r.height/2)+"px";s.style.setProperty("--dx",Math.cos(a)*d+"px");s.style.setProperty("--dy",Math.sin(a)*d+"px");
  if(i%3===0)s.style.background="var(--ok)";document.body.appendChild(s);setTimeout(()=>s.remove(),900)}}
function banner(txt,cls=""){const b=document.createElement("div");b.className="banner "+cls;b.textContent=txt;document.body.appendChild(b);setTimeout(()=>b.remove(),1600)}

/* ===== logros ===== */
const ACH=["gol1","hat","muro","perf","perf10","canon","remo","racha7","a100","a500","zona1","est60"];
const ACH_ICON={gol1:"pelota",hat:"rayo",muro:"escudo",perf:"estrella",perf10:"estrella",canon:"llama",remo:"rayo",racha7:"llama",a100:"moneda",a500:"trofeo",zona1:"trofeo",est60:"estrella"};
let newAch=[];
function unlock(id){if(save.ach[id])return;save.ach[id]=today;newAch.push(id);persist();setTimeout(()=>toast(id),400+newAch.length*900)}
function toast(id){const[n,d]=L.achList[id];const t=document.createElement("div");t.className="toast";t.innerHTML=`${IC(ACH_ICON[id])}<div><b>${T("ach")}</b><span>${esc(n)}</span></div>`;document.body.appendChild(t);sfx("coin");haptic("ok");setTimeout(()=>t.remove(),3300)}
function checkGlobalAch(){if(save.st.correct>=100)unlock("a100");if(save.st.correct>=500)unlock("a500");if(save.streak>=7)unlock("racha7");if(totalStars()>=60)unlock("est60");if(save.stars[ZL-1]>0)unlock("zona1");if(save.st.perfect>=10)unlock("perf10");if(save.st.long>=3)unlock("canon")}

/* ===== recordatorio diario de la racha (notificación local) ===== */
async function scheduleStreak(){const LN=CAP.LocalNotifications;if(!LN)return;
  try{const p=await LN.checkPermissions();if(p.display!=="granted"){const r=await LN.requestPermissions();if(r.display!=="granted")return}
    await LN.cancel({notifications:[{id:7001}]}).catch(()=>{});
    const at=new Date();at.setHours(19,0,0,0);if(save.lastDaily===today||at<=new Date())at.setDate(at.getDate()+1);
    await LN.schedule({notifications:[{id:7001,title:T("notifT"),body:T("notifB"),schedule:{at,allowWhileIdle:true}}]})}catch(e){}}

/* ===== íconos de la interfaz (SVG propios) ===== */
const SV={
 home:'<path d="M4 11l8-7 8 7v9h-5v-6h-6v6H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
 pitch:'<rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 12h18" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/>',
 swords:'<path d="M4 4l9 9M4 4h4M4 4v4M20 4l-9 9M20 4h-4M20 4v4M8 15l-3 3 1 1 3-3M16 15l3 3-1 1-3-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
 bag:'<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 016 0v2" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
 user:'<circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6" fill="none" stroke="currentColor" stroke-width="2"/>',
 short:'<circle cx="6" cy="17" r="3" fill="#fff"/><path d="M10 15l8-6" stroke="#00E676" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="3 3"/><path d="M15 8h4v4" fill="none" stroke="#00E676" stroke-width="2.5" stroke-linecap="round"/>',
 long:'<circle cx="5" cy="19" r="3" fill="#fff"/><path d="M8 16C10 6 16 4 20 6" fill="none" stroke="#FFD600" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="3 3"/><path d="M17 3l3 3-3 3" fill="none" stroke="#FFD600" stroke-width="2.5" stroke-linecap="round"/>',
 shot:'<rect x="13" y="4" width="9" height="16" fill="none" stroke="#fff" stroke-width="2"/><path d="M13 8h9M13 12h9M13 16h9M17 4v16" stroke="#ffffff55" stroke-width="1"/><circle cx="5" cy="13" r="3" fill="#fff"/><path d="M8 13h4" stroke="#FF4D5A" stroke-width="3" stroke-linecap="round"/>'};
const sv=(k,w=24)=>`<svg viewBox="0 0 24 24" width="${w}" height="${w}">${SV[k]}</svg>`;

/* ===== pantallas comunes ===== */
let tab="inicio",G=null,tick=null,busy=false,mapZone=Math.floor(curLevel()/ZL);
function topbar(){const lv=curLevel(),z=ZS[Math.floor(lv/ZL)];regen();
  return `<header class="top"><div class="av">${esc((save.name||"?").slice(0,2).toUpperCase())}</div><div class="who"><b>${esc(save.name||"")}</b><small>${T("levelT",{n:lv+1})} · ${esc(zShort(z))}</small></div>
  <span class="chip gold">${IC("moneda")}${save.coins.toLocaleString("es-AR")}</span><span class="chip">${IC("corazon")}${save.lives}</span>
  <button class="gear" data-tab="perfil" aria-label="${T("profile")}">⚙</button></header>`}
function nav(){return `<nav class="nav">${[["inicio","home","navHome"],["cancha","pitch","navMap"],["desafios","swords","navChallenges"],["tienda","bag","navShop"],["perfil","user","navProfile"]]
  .map(([k,i,l])=>`<button class="ni" data-tab="${k}" aria-pressed="${tab===k}">${sv(i)}<span>${T(l)}</span></button>`).join("")}</nav>`}
function modal(html){closeModal();const v=document.createElement("div");v.className="veil";v.innerHTML=`<div class="modal" role="dialog">${html}</div>`;document.body.appendChild(v);const b=v.querySelector("button:not(:disabled)");if(b)b.focus()}
function closeModal(){document.querySelectorAll(".veil").forEach(v=>v.remove())}

/* ===== intro VM Games ===== */
const VMB=[[40,40,"#ff4f6d"],[170,40,"#3fd17a"],[128,40,"#ff4f6d"],[258,40,"#3fd17a"],[40,62,"#ffb13a"],[170,62,"#3aa8ff"],[192,62,"#3aa8ff"],[236,62,"#3aa8ff"],[128,62,"#ffb13a"],[258,62,"#3aa8ff"],[40,84,"#3fd17a"],[170,84,"#a46bff"],[214,84,"#a46bff"],[128,84,"#3fd17a"],[258,84,"#a46bff"],[170,106,"#ff4f6d"],[62,106,"#3aa8ff"],[106,106,"#3aa8ff"],[258,106,"#ff4f6d"],[170,128,"#ffb13a"],[84,128,"#a46bff"],[258,128,"#ffb13a"]];
function intro(){const r=rng(7),order=shuffle(VMB,r);let last=0;
  const blocks=order.map((b,i)=>{const d=.25+i*.07;last=d;return `<div class="b" style="left:${b[0]}px;top:${b[1]}px;background:${b[2]};--d:${d.toFixed(2)}s;--h:calc(-55vh - ${b[1]}px - ${Math.floor(r()*160)}px);--r:${(r()<.5?-1:1)*Math.floor(4+r()*10)}deg"></div>`}).join("");
  const g0=last+.9,el=document.createElement("div");el.className="vm";el.setAttribute("aria-label","VM Games");
  el.innerHTML=`<div class="stage">${blocks}<div class="g">${[..."GAMES"].map((c,i)=>`<span style="animation-delay:${(g0+i*.08).toFixed(2)}s">${c}</span>`).join("")}</div></div>`;
  document.body.appendChild(el);let gone=false;const end=()=>{if(gone)return;gone=true;el.classList.add("out");setTimeout(()=>el.remove(),500);titleScreen()};
  el.addEventListener("click",end);setTimeout(end,save.a11y.calm?900:(g0+1.6)*1000)}
function titleScreen(){const[a,b,c,d]=L.title;const el=document.createElement("div");el.className="title";
  el.innerHTML=`<div class="logo"><div class="s">${esc(a)}</div><div class="w ${b.length>8?"lg":""}" style="background-image:url(img/fondo-potrero.webp)">${esc(b)}</div><div class="s">${esc(c)}</div><div class="w" style="background-image:url(img/zonas/mundial.webp);background-position:center 25%">${esc(d)}</div></div><div class="tap">${T("tapToPlay")}</div>`;
  document.body.appendChild(el);el.addEventListener("click",()=>{ac();sfx("whistle");el.remove();if(!save.onb)onboarding(save.onbStep||0);else render()})}

/* ===== bienvenida: idioma, país, accesibilidad y nombre ===== */
let onbCountry=save.country||detectCountry();
function onboarding(step){const dots=`<div class="dots">${[0,1,2,3].map(i=>`<i class="${i<=step?"on":""}"></i>`).join("")}</div>`;let h="";
  if(step===0)h=`${dots}<h2>${T("onbLangT")}</h2><p>${T("onbLangP")}</p><div class="opts">${LANGS.map(([k,n,f])=>`<button class="opt" data-act="lang" data-v="${k}" aria-pressed="${save.lang===k}"><span class="fl">${f}</span>${n}</button>`).join("")}</div><button class="bigbtn" data-act="onb" data-v="1">${T("next")}</button>`;
  if(step===1){const det=detectCountry();h=`${dots}<h2>${T("onbCountryT")}</h2><p>${T("onbCountryP")}</p><div class="opts">${COUNTRIES.map(([k,n,f])=>`<button class="opt" data-act="country" data-v="${k}" aria-pressed="${onbCountry===k}"><span class="fl">${f}</span>${n}${k===det?`<span class="pill g">${T("detected")}</span>`:""}</button>`).join("")}</div><button class="bigbtn" data-act="onb" data-v="2">${T("next")}</button>`}
  if(step===2)h=`${dots}<h2>${T("onbA11yT")}</h2><p>${T("onbA11yP")}</p>${a11yOpts()}<button class="bigbtn" data-act="onb" data-v="3">${T("next")}</button>`;
  if(step===3)h=`${dots}<h2>${T("onbNameT")}</h2><p>${T("onbNameP")}</p><input class="inp" id="nm" maxlength="14" placeholder="${T("namePh")}" value="${esc(save.name)}" autocomplete="off"><div style="flex:1"></div><button class="bigbtn" data-act="onbend">${IC("pelota")}${T("letsGo")}</button>`;
  $("#app").innerHTML=`<div class="onb">${h}</div>`;scrollTo(0,0);if(step===1){const s=document.querySelector(`[data-v="${onbCountry}"]`);if(s)s.scrollIntoView({block:"center"})}}
const a11yOpts=()=>`<div class="opts">${[["cb","a11yCb"],["big","a11yBig"],["calm","a11yCalm"],["sound","a11ySound"],["vib","a11yVib"]].map(([k,l])=>`<button class="opt" data-act="a11y" data-v="${k}" aria-pressed="${!!save.a11y[k]}"><div>${T(l)}<small>${T(l+"D")}</small></div><span class="sw"></span></button>`).join("")}</div>`;

/* ===== inicio ===== */
function render(){clearInterval(tick);G=null;busy=false;if(save.week!==weekKey()){save.week=weekKey();save.weekStars=0;persist()}
  let body="";
  if(tab==="inicio")body=home();
  else if(tab==="cancha")body=mapView();
  else if(tab==="desafios")body=challenges();
  else if(tab==="tienda")body=shop();
  else body=profile();
  $("#app").innerHTML=`<main class="scr ${tab==="inicio"?"home":tab==="cancha"?"mapv":""}">${body}</main>${nav()}`;scrollTo(0,0);
  if(tab==="desafios"&&ONLINE.enabled)loadDuel();
  if(tab==="cancha"){const c=document.querySelector(".nd.cur");if(c)c.scrollIntoView({block:"center"})}}
function home(){const lv=curLevel(),zi=Math.floor(lv/ZL),z=ZS[zi],inZ=lv%ZL,fin=inZ===ZL-1,done=save.lastDaily===today;
  const zStars=[...Array(ZL)].reduce((a,_,i)=>a+(save.stars[zi*ZL+i]||0),0),acc=save.st.answered?Math.round(save.st.correct/save.st.answered*100):0;
  return `<div class="panor"><i class="pa" style="background-image:url(${z.background})"></i><i class="pb" style="background-image:url(img/zonas/mundial.webp)"></i><svg viewBox="0 0 390 470" preserveAspectRatio="none"><line x1="148" y1="0" x2="242" y2="470" stroke="#FFD600" stroke-width="3" opacity=".85"/></svg></div>
  ${topbar()}<div class="lbls"><span class="lbl l">${T("today")}: ${esc(zShort(z).toUpperCase())}</span><span class="lbl r">${T("goal")} ★</span></div>
  <section class="hero"><div class="tag">${T("zone")} ${zi+1}</div><div class="ht">${esc(zShort(z))}</div><div class="sub">${esc(z.sub.split("·")[0])}</div>
  <div class="prog"><i style="width:${inZ/ZL*100}%"></i></div><div class="pl"><span>${T("levelOf",{n:inZ+1,t:ZL})}</span><b>${IC("estrella")}${zStars}/${ZL*3}</b></div>
  <button class="bigbtn" data-act="playnext">${IC("pelota")}${fin?T("final")+" · ":""}${T("playLevel",{n:lv+1})}</button></section>
  <div class="row2"><button class="card" data-act="daily"><div class="ct">${IC("llama")}${T("daily")}</div><div class="cv">${T("dailyStreak",{n:save.streak,d:T(save.streak===1?"day":"days")})}</div><div class="cs">${done?T("dailyDone",{t:untilMidnight()}):`${T("dailyQ")} ${IC("moneda")}`}</div></button>
  <button class="card" data-tab="desafios"><div class="ct" style="color:var(--green)">${sv("swords",18)}${T("duels")}</div><div class="cv">${ONLINE.enabled?(duels.filter(d=>window.Duel&&Duel.myTurn(d)).length+" ⚔"):"—"}</div><div class="cs">${ONLINE.enabled?"":T("duelsSoon")}</div></button></div>
  <div class="stats"><div><b>${acc}%</b><span>${T("precision")}</span></div><div><b>${save.st.correct}</b><span>${T("hits")}</span></div><div><b>${Object.keys(save.ach).length}/${ACH.length}</b><span>${T("medals")}</span></div></div>`}

/* ===== mapa: cancha con el camino de niveles, sin jugadores ===== */
function mapView(){const zi=mapZone,z=ZS[zi],cur=curLevel(),dirt=z.look==="potrero";
  const W=390,H=640,nodes=[...Array(ZL)].map((_,i)=>[195+Math.sin(i*.9)*95,H-36-i*29.5,i]);
  const path="M"+nodes.map(([x,y])=>`${x.toFixed(0)} ${y.toFixed(0)}`).join(" L");
  const c1=dirt?"#7a4424":"#1f6b37",c2=dirt?"#4a2612":"#124526";
  let ns="";for(const[x,y,i]of nodes){const lv=zi*ZL+i,st=save.stars[lv]>0?"done":lv===cur?"cur":"lock",r=lv===cur?20:14;
    let stars="";if(st==="done")stars=[0,1,2].map(j=>`<path transform="translate(${(x-14+j*10).toFixed(0)} ${(y+r-2).toFixed(0)}) scale(.42)" d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z" class="${j<save.stars[lv]?"sf":"se"}"/>`).join("");
    ns+=`<g class="nd ${st}" ${st!=="lock"?`data-lv="${lv}" role="button" tabindex="0" aria-label="${T("levelT",{n:lv+1})}"`:""}><circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r}"/><text x="${x.toFixed(0)}" y="${(y+5).toFixed(0)}">${st==="lock"?"🔒":lv+1}</text>${stars}</g>`;
    if(i===ZL-1)ns+=`<text class="goaltxt" x="${W-36}" y="${(y+5).toFixed(0)}">${T("finalZone")}</text>`}
  const stripes=[...Array(9)].map((_,i)=>`<rect x="18" y="${10+i*70}" width="${W-36}" height="35" fill="#fff" opacity=".03"/>`).join("");
  return `${topbar()}<div class="mhead"><div><div class="tag">${T("zone")} ${zi+1} · ${esc(zShort(z))}</div><div class="mt">${T("mapT")}</div></div></div>
  <div class="zones">${ZS.map((q,k)=>`<button data-act="zone" data-v="${k}" aria-pressed="${k===zi}" ${zoneOpen(k)?"":"disabled"}>${zoneOpen(k)?k+1:"🔒"}</button>`).join("")}</div>
  <div class="pw"><svg class="pitch" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet"><defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
  <rect x="18" y="10" width="${W-36}" height="${H-20}" rx="14" fill="url(#pg)"/>${stripes}
  <g stroke="#fff" stroke-opacity="${dirt?.28:.22}" stroke-width="2" fill="none"><rect x="30" y="22" width="${W-60}" height="${H-44}" rx="4"/><line x1="30" y1="${H/2}" x2="${W-30}" y2="${H/2}"/><circle cx="195" cy="${H/2}" r="48"/>
  <rect x="105" y="22" width="180" height="80"/><rect x="150" y="22" width="90" height="30"/><rect x="105" y="${H-102}" width="180" height="80"/><rect x="150" y="${H-52}" width="90" height="30"/></g>
  <path d="${path}" class="trail"/><path d="${path}" class="trail2"/>${ns}</svg></div>`}

/* ===== desafíos: diario, duelos y ranking ===== */
let duels=[],online=false,duelLoading=false;
function challenges(){const done=save.lastDaily===today,c=cname(save.country||"AR");
  return `${topbar()}<div class="sect">${T("dailyT")}</div><div class="card" style="margin-top:10px"><div class="ct">${IC("llama")}${T("dailyStreak",{n:save.streak,d:T(save.streak===1?"day":"days")})}</div><p class="mut" style="margin-top:8px;font-size:14px">${T("dailyP")}</p>
  <button class="bigbtn gold" data-act="daily" ${done?"disabled":""}>${done?T("dailyDoneB")+" · "+untilMidnight():T("dailyPlay")}</button></div>
  <div class="sect">${T("duels")}</div><div id="duelbox">${duelBox()}</div>
  <div class="sect">${T("rankCountry",{c:c[2]+" "+c[1]})}</div><div class="list"><div class="offer">${IC("trofeo")}<div><b>${esc(save.name)}</b><small>${T("rankWeek")}</small></div><b style="margin-left:auto;font-size:22px">${save.weekStars}</b></div>
  <div class="offer">${IC("estrella")}<div><b>${T("rankTotal")}</b></div><b style="margin-left:auto;font-size:22px">${totalStars()}</b></div></div><p class="note">${T("rankSoon")}</p>`}
function loadDuel(){if(window.Duel||duelLoading)return;duelLoading=true;const sc=document.createElement("script");sc.src="js/duel.js";
  sc.onload=()=>{Duel.init(ONLINE.firebase).then(()=>{online=true;Duel.saveProfile({nick:save.name});Duel.watchMine(list=>{duels=list;const b=$("#duelbox");if(b)b.innerHTML=duelBox()});registerPush()}).catch(()=>{})};document.head.appendChild(sc)}
function registerPush(){const PN=CAP.PushNotifications;if(!PN)return;PN.addListener("registration",t=>Duel.saveToken(t.value,"android"));
  PN.addListener("pushNotificationActionPerformed",()=>{tab="desafios";render()});PN.requestPermissions().then(r=>{if(r.receive==="granted")PN.register()})}
function duelBox(){if(!ONLINE.enabled)return `<div class="card" style="margin-top:10px"><div class="ct" style="color:var(--green)">${sv("swords",18)}${T("duels")}</div><p class="mut" style="margin-top:8px;font-size:14px">${T("duelsSoon")}</p></div>`;
  if(!online)return `<p class="note">${T("loading")}</p>`;
  const row=d=>{const o=d.players.find(u=>u!==Duel.me),on=o?d.names[o]:"…",m=Duel.score(d,Duel.me),os=o?Duel.score(d,o):0,mine=Duel.myTurn(d);
    return `<div class="offer"><div><b>${esc(on)}</b><small>${d.status==="done"?`${m} - ${os}`:mine?"¡Te toca!":"Esperando"}</small></div>${mine?`<button class="bigbtn gold" data-act="duelplay" data-v="${d.id}">${T("play")}</button>`:""}</div>`};
  return `<div class="row2"><button class="bigbtn ghost" data-act="duelrandom">Rival al azar</button><button class="bigbtn ghost" data-act="duelinvite">Invitar</button></div><div class="list">${duels.map(row).join("")}</div>`}

/* ===== tienda ===== */
function shop(){return `${topbar()}<div class="sect">${T("navShop")}</div><div class="list">
  <div class="offer prem">${IC("trofeo")}<div><b>${T("shopPremium")}</b><small>${T("shopPremiumD")}</small></div><button class="bigbtn gold" data-act="buy" data-v="prem" ${save.noAds?"disabled":""}>${save.noAds?T("bought"):"4,99 USD"}</button></div>
  <div class="offer">${IC("moneda")}<div><b>${T("shopCoins1")}</b><small>${T("shopCoins1D")}</small></div><button class="bigbtn" data-act="buy" data-v="c1">0,99 USD</button></div>
  <div class="offer">${IC("moneda")}<div><b>${T("shopCoins2")}</b><small>${T("shopCoins2D")}</small></div><button class="bigbtn" data-act="buy" data-v="c2">3,99 USD</button></div>
  <div class="offer">${IC("corazon")}<div><b>${T("shopRefill")}</b><small>${T("shopRefillD")}</small></div><button class="bigbtn" data-act="buy" data-v="refill">${IC("moneda")} 300</button></div></div>
  <p class="note">${T("fakeBuy")}</p>`}

/* ===== perfil: logros, idioma, país y accesibilidad ===== */
function profile(){const c=cname(save.country||"AR");
  return `${topbar()}<div class="sect">${T("medals")} · ${Object.keys(save.ach).length}/${ACH.length}</div><div class="medals">${ACH.map(id=>{const[n,d]=L.achList[id];return `<div class="medal ${save.ach[id]?"on":""}"><img src="img/icons/${ACH_ICON[id]}.webp" alt=""><b>${esc(n)}</b><small>${esc(d)}</small></div>`}).join("")}</div>
  <div class="sect">${T("profile")}</div><input class="inp" id="nm" maxlength="14" value="${esc(save.name)}" aria-label="${T("name")}" style="margin-top:10px">
  <div class="list"><button class="opt" data-act="pickcountry"><span class="fl">${c[2]}</span><div>${T("country")}<small>${c[1]}</small></div></button>
  <button class="opt" data-act="picklang"><span class="fl">🇪🇸</span><div>${T("language")}<small>Español</small></div></button>
  <button class="opt" disabled><span class="fl">☁</span><div>${T("saveGoogle")}<small>${T("saveGoogleD")}</small></div><span class="pill">${T("soon")}</span></button></div>
  <div class="sect">${T("a11y")}</div>${a11yOpts()}<button class="bigbtn ghost" data-act="reset" style="margin-top:18px">${T("resetB")}</button><p class="note">${T("version")} ${esc(String(D.version||""))}</p>`}

/* ===== preguntas sin repetir, según dificultad ===== */
function pickQ(d,key="m"){const local=LOCAL_AR.length&&Math.random()<.25,pool=local?LOCAL_AR:GENERAL,seen=new Set(save.seen[key]||[]);
  for(const dd of [d,d-1,d+1,d-2,d+2]){const c=pool.filter(q=>q.d===dd&&!seen.has(q.id));if(c.length){const q=c[Math.floor(Math.random()*c.length)];save.seen[key]=[...seen,q.id];persist();return q}}
  save.seen[key]=[];persist();return pool[Math.floor(Math.random()*pool.length)]}
const effD=(base,zi)=>Math.min(3,base+Math.floor(zi/2));

/* ===== partido de 90 minutos =====
   La cancha tiene 5 tramos: 0 tu área, 1 defensa, 2 mitad, 3 ataque, 4 área rival.
   Con la pelota elegís pase corto (fácil, +1), pase largo (media, +2) o remate (difícil; más lejos, más difícil).
   Si errás, el rival contraataca: pregunta de defensa. Cada pregunta son 10 minutos. */
function startLevel(lv){regen();if(save.lives<=0)return modal(`<h2>${T("noLivesT")}</h2><p>${T("noLivesP")}</p><button class="bigbtn gold" data-act="adlife">${T("adLife")}</button><button class="bigbtn ghost" data-act="close">${T("back")}</button>`);
  const zi=Math.floor(lv/ZL),z=ZS[zi];
  G={mode:"level",lv,zi,z,fin:lv%ZL===ZL-1,rival:z.rivals[lv%z.rivals.length],us:0,them:0,min:0,sec:2,phase:"act",errors:0,longGoals:0,behind:false,half:false,extra:false};
  loader(()=>{if(!save.tut)return tutorial(0);kickoff()})}
function loader(then){const f=FACTS[Math.floor(Math.random()*FACTS.length)],el=document.createElement("div");el.className="loader";
  el.innerHTML=`<img class="spin" src="img/icons/pelota.webp" alt=""><h3>${T("fact")}</h3><p>${esc(f)}</p><small>${T("tapToPlay")}</small>`;document.body.appendChild(el);
  let gone=false;const go=()=>{if(gone)return;gone=true;el.remove();then()};el.addEventListener("click",go);setTimeout(go,3800)}
function tutorial(i){const s=[["⏱","tutT1","tutP1"],["⚽","tutT2","tutP2"],["🛡","tutT3","tutP3"]][i];
  modal(`<div class="coach">${s[0]}</div><h2>${T(s[1])}</h2><p>${T(s[2])}</p><button class="bigbtn" data-act="tut" data-v="${i+1}">${i<2?T("next"):T("gotIt")}</button>`)}
function kickoff(){sfx("whistle");renderMatch()}
function matchHead(){const g=G,mode=g.mode==="level";
  return `<div class="mbg" style="background-image:url(${mode?g.z.background:ZS[0].background})"></div>
  <div class="qtop"><button class="back" data-act="quit" aria-label="${T("quit")}">‹</button><div class="score"><span>${T("us")}</span><b>${g.us} – ${g.them}</b><span>${esc(g.rival.toUpperCase())}</span></div><span class="clock">${Math.min(90,g.min)}'</span></div>
  ${mode?`<div class="strip ${g.z.look==="potrero"?"dirt":""}"><span class="gl"></span><span class="gr"></span>${[0,1,2,3,4].map(i=>`<i class="${i===g.sec?"on":""}"></i>`).join("")}<span class="ball" style="left:${10+g.sec*20}%"><img src="img/icons/pelota.webp" alt=""></span></div>
  <div class="secname"><span>${T("sec")[g.sec]}</span><b>${g.phase==="def"?"🛡 "+T("defendT"):""}</b></div>`:""}`}
function renderMatch(){busy=false;clearInterval(tick);const g=G;let body="";
  if(g.phase==="act"){const s=g.sec,shotD=s===4?2:3,shotL=s===4?"aShotNear":s===3?"aShotFar":s===2?"aShotMid":"aShotNo";
    const lvl=d=>`<span class="lvl l${d}">${T(["","easy","medium","hard"][d])}</span>`;
    const act=(k,off,desc,why,d)=>`<button class="act slidein" data-act="play" data-v="${k}" ${off?"disabled":""}><span class="ai">${sv(k,30)}</span><div><b>${T({short:"aShort",long:"aLong",shot:"aShot"}[k])}</b><small>${T(off?why:desc)}</small></div>${off?`<span class="lock">🔒 ${T("notNow")}</span>`:lvl(d)}</button>`;
    body=`<div class="phase">${T("chooseAction")}</div><div class="acts">
    ${act("short",s>=4,"aShortD","noShort",effD(1,g.zi))}${act("long",s>=3,"aLongD","noLong",effD(2,g.zi))}${act("shot",s<2,shotL,"aShotNo",effD(shotD,g.zi))}</div>`}
  else body=qCard();
  $("#app").innerHTML=`<main class="scr match">${matchHead()}${body}</main>`;
  if(g.phase!=="act")startTimer()}
function qCard(){const g=G,q=g.q,order=shuffle([0,1,2,3]);g.order=order;
  const lbl=g.mode==="level"?(g.phase==="def"?T("defendT"):T({short:"aShort",long:"aLong",shot:"aShot"}[g.action])):T("question",{i:g.i+1,n:g.qs.length});
  return `<div class="qcard slidein"><div class="qcat"><span>${esc(lbl)}</span><span>${esc(q.t)}</span></div><div class="qq">${esc(q.q)}</div><div class="tbar"><i id="tb"></i></div></div>
  <div class="answers">${order.map((k,i)=>`<button class="ans slidein" data-act="ans" data-v="${k}"><span class="lt">${"ABCD"[i]}</span><span class="tx">${esc(q.o[k])}</span><span class="mk"></span></button>`).join("")}</div>`}
function startTimer(){const per=D.perQ||15;let t=per;const tb=$("#tb");tick=setInterval(()=>{t-=.1;if(tb)tb.style.width=Math.max(0,t/per*100)+"%";if(t<=0){clearInterval(tick);answer(-1)}},100)}
function choose(a){const g=G,s=g.sec;g.action=a;const base=a==="short"?1:a==="long"?2:(s===4?2:3);g.q=pickQ(effD(base,g.zi));g.phase="q";sfx("kick");renderMatch()}
function answer(k){if(busy||!G)return;busy=true;clearInterval(tick);const g=G,q=g.q||g.qs[g.i],right=k===q.c;
  save.st.answered++;if(right)save.st.correct++;persist();
  document.querySelectorAll(".ans").forEach(b=>{b.disabled=true;const bk=+b.dataset.v,mk=b.querySelector(".mk");if(bk===q.c){b.classList.add("ok");mk.textContent="✓"}else if(bk===k){b.classList.add("bad");mk.textContent="✗"}else b.classList.add("dim")});
  if(right){sfx("ok");haptic("ok");sparkle(document.querySelector(".ans.ok"))}
  else{sfx("bad");haptic("bad");const b=document.querySelector(".ans.bad")||document.querySelector(".answers");if(b&&!save.a11y.calm)b.classList.add("shake");if(k<0)banner(T("timeUp"),"small bad")}
  if(g.mode!=="level"){if(right)g.ok++;g.res.push(right);setTimeout(nextQuiz,1300);return}
  if(!right)g.errors++;
  setTimeout(()=>resolve(right),1300)}
function resolve(right){const g=G;if(!g)return;g.min+=10;
  if(g.phase==="q"){
    if(right&&g.action==="shot"){g.us++;if(g.sec<=3){g.longGoals++;save.st.long++}save.st.goals++;persist();unlock("gol1");banner(T("goalUs"));sfx("net");haptic("goal");sparkle($(".score b"),30);g.sec=2;g.phase="def";g.q=pickQ(effD(2,g.zi));return after(1700)}
    if(right){g.sec=Math.min(4,g.sec+(g.action==="long"?2:1));sfx("kick");g.phase="act";return after(200)}
    banner(g.action==="shot"?T("saved"):T("lost"),"small bad");g.phase="def";g.sec=Math.max(1,g.sec-2);g.q=pickQ(effD(2,g.zi));return after(1300)}
  if(g.phase==="def"){
    if(right){banner(T("recovered"),"small good");g.sec=1;g.phase="act";return after(1100)}
    g.them++;if(g.them>g.us)g.behind=true;banner(T("goalThem"),"bad");sfx("crowd",1);haptic("bad");g.sec=2;g.phase="act";return after(1600)}}
function after(ms,msg){setTimeout(()=>{if(!G)return;const g=G;
  if(g.extra&&g.phase==="def")return finish();
  if(g.min>=90&&!g.extra){sfx("whistle",3);return finish()}
  if(g.min>=50&&!g.half){g.half=true;sfx("whistle",2);return halftime()}
  renderMatch();if(g.phase!=="act")return},ms)}
function halftime(){const f=FACTS[Math.floor(Math.random()*FACTS.length)];
  modal(`<h2>${T("halfT")}</h2><div class="fscore">${G.us} – ${G.them}</div><p style="color:var(--gold);font-weight:700;margin-top:14px">${T("fact")}</p><p>${esc(f)}</p><button class="bigbtn" data-act="second">${T("secondHalf")}</button>`)}
function starsFor(g){const d=g.us-g.them;return d<=0?0:d>=2&&g.them===0?3:d>=2?2:1}
function finish(){const g=G;clearInterval(tick);const d=g.us-g.them,stars=starsFor(g),win=d>0,prev=save.stars[g.lv]||0;
  newAch=[];
  if(win){save.stars[g.lv]=Math.max(prev,stars);save.weekStars+=Math.max(0,stars-prev);if(g.them===0)unlock("muro");if(g.errors===0){save.st.perfect++;unlock("perf")}if(g.us>=3)unlock("hat");if(g.behind)unlock("remo")}
  const coins=Math.max(0,stars*20+g.us*10+(g.fin&&win?200:0)-(g.paid||0));g.paid=(g.paid||0)+coins;save.coins+=coins;
  if(d<0&&!g.lifeTaken){save.lives=Math.max(0,save.lives-1);g.lifeTaken=true}else if(d>=0&&g.lifeTaken){save.lives=Math.min(5,save.lives+1);g.lifeTaken=false}
  if(save.lives<5&&!save.lifeT)save.lifeT=Date.now();
  if(!g.counted){save.played++;g.counted=true}persist();checkGlobalAch();
  const last=g.lv===NLV-1,title=win?(g.fin?(last?T("champion"):T("wonFinal")):T("won")):d===0?T("drew"):T("lostM");
  const share=`De potrero a la final ⚽ ${T("levelT",{n:g.lv+1})}: ${g.us}-${g.them} ${"⭐".repeat(stars)}`;G.share=share;
  modal(`<h2>${title}</h2><div class="fscore">${g.us} – ${g.them}</div><div class="stars">${[0,1,2].map(k=>`<img class="${k<stars?"on":""}" src="img/icons/estrella.webp" alt="">`).join("")}</div>
  ${coins?`<div class="coins">${IC("moneda")}+${coins}</div>`:""}${d<0?`<p>${T("lifeLost")}</p>`:""}${win&&g.fin?`<p><b>${esc(g.z.prize)}</b></p>`:""}
  ${newAch.length?`<div class="achrow">${IC("trofeo")}${newAch.map(a=>esc(L.achList[a][0])).join(" · ")}</div>`:""}
  ${win&&!last?`<button class="bigbtn" data-act="nextlv">${T("nextLevel")}</button>`:""}
  ${!win&&!g.extra?`<button class="bigbtn gold" data-act="extra"><span>${T("extraTime")}</span></button><p style="margin-top:4px;font-size:13px">${T("extraTimeD")}</p>`:""}
  ${!win?`<button class="bigbtn ghost" data-act="retry">${T("retry")}</button>`:""}
  <button class="bigbtn ghost" data-act="share">${T("share")}</button><button class="bigbtn ghost" data-act="tomap">${T("toMap")}</button><p class="note" id="cp"></p>`);
  if(win){sfx("crowd",2);haptic("goal")}}
/* tiempo de descuento: una jugada más en ataque, después de mirar un video */
function extraTime(){const g=G;closeModal();g.extra=true;g.sec=3;g.phase="act";sfx("whistle");renderMatch()}

/* ===== desafío diario y duelos: preguntas en fila ===== */
function startDaily(){if(save.lastDaily===today)return;const seed=[...today].reduce((a,c)=>(a*31+c.charCodeAt(0))%233280,7),r=rng(seed);
  const qs=shuffle(GENERAL,r).slice(0,5);G={mode:"daily",qs,i:0,ok:0,res:[],us:0,them:0,min:0,rival:T("daily"),phase:"q"};loader(()=>{G.q=G.qs[0];renderMatch()})}
function nextQuiz(){const g=G;if(!g)return;g.i++;g.us=g.ok;if(g.i<g.qs.length){g.q=g.qs[g.i];return renderMatch()}
  if(g.mode==="duel"){const id=g.duel,ok=g.ok,n=g.qs.length,res=g.res;G=null;Duel.submit(id,res).then(r=>modal(`<h2>${r.done?"¡Terminó el duelo!":"Turno jugado"}</h2><p>${ok} / ${n}</p><button class="bigbtn" data-act="closerender">${T("back")}</button>`)).catch(e=>modal(`<p>${esc(e.message)}</p><button class="bigbtn" data-act="closerender">${T("back")}</button>`));return}
  save.streak=(save.lastDaily?save.streak:0)+1;save.lastDaily=today;save.coins+=50;persist();newAch=[];checkGlobalAch();scheduleStreak();
  modal(`<h2>${T("dailyT")}</h2><div class="fscore">${g.ok}/${g.qs.length}</div><div class="coins">${IC("moneda")}+50</div><p>${T("dailyStreak",{n:save.streak,d:T(save.streak===1?"day":"days")})} ${IC("llama")}</p><button class="bigbtn" data-act="closerender">${T("continue")}</button>`)}
function duelQids(){return shuffle(GENERAL.filter(q=>q.d>=2)).slice(0,9).map(q=>q.id)}
function startDuel(d){const t=Duel.myTurn(d);if(!t)return;const o=d.players.find(u=>u!==Duel.me);G={mode:"duel",duel:d.id,qs:t.qids.map(id=>QBYID[id]).filter(Boolean),i:0,ok:0,res:[],us:0,them:0,min:0,rival:o?d.names[o]:"Rival",phase:"q"};G.q=G.qs[0];renderMatch()}

/* ===== anuncios ===== */
function fakeAd(label,then){closeModal();if(window.NativeAds&&NativeAds.ready){const inter=label==="inter";NativeAds.show(inter?"interstitial":"rewarded").then(ok=>{if(ok||inter)then()});return}
  modal(`<div class="ad">${T("adTest")}<br><span id="adc">3</span></div>`);let c=3;const iv=setInterval(()=>{c--;const e=$("#adc");if(e)e.textContent=c;if(c<=0){clearInterval(iv);closeModal();then()}},1000)}
function maybeInter(then){const g=G;if(!save.noAds&&g&&g.mode==="level"&&g.lv>=D.interstitial.fromLevel-1&&!g.fin&&save.played%D.interstitial.every===0)fakeAd("inter",then);else then()}

/* ===== clics ===== */
document.addEventListener("click",e=>{const t=e.target.closest("[data-tab],[data-act],[data-lv]");if(!t||t.disabled)return;ac();
  if(t.dataset.tab){tab=t.dataset.tab;if(tab==="cancha")mapZone=Math.floor(curLevel()/ZL);return render()}
  if(t.dataset.lv!==undefined){const lv=+t.dataset.lv,z=ZS[Math.floor(lv/ZL)];return modal(`<div class="tag">${T("zone")} ${Math.floor(lv/ZL)+1}${lv%ZL===ZL-1?" · "+T("final"):""}</div><h2>${T("levelT",{n:lv+1})}</h2><p>${T("vs")} <b>${esc(z.rivals[lv%z.rivals.length])}</b></p><p>${T("levelP")}</p><button class="bigbtn" data-act="startlv" data-v="${lv}">${IC("pelota")}${T("play")}</button><button class="bigbtn ghost" data-act="close">${T("back")}</button>`)}
  const a=t.dataset.act,v=t.dataset.v;
  if(a==="lang"){if(save.lang===v)return;save.lang=v;save.onbStep=0;persist();return relaunch()}
  if(a==="setlang"){if(save.lang===v)return closeModal();save.lang=v;persist();return relaunch()}
  if(a==="country"){onbCountry=v;if(document.querySelector(".onb"))return onboarding(1);const ch=save.country!==v;save.country=v;persist();closeModal();return ch&&save.lang==="es"?relaunch():render()}
  if(a==="a11y"){save.a11y[v]=!save.a11y[v];persist();applyA11y();t.setAttribute("aria-pressed",save.a11y[v]);if(v==="sound"&&save.a11y.sound)sfx("ok");if(v==="vib")haptic("ok");return}
  if(a==="onb"){if(+v===2){const ch=save.country!==onbCountry;save.country=onbCountry;save.onbStep=2;persist();if(ch&&save.lang==="es")return relaunch()}return onboarding(+v)}
  if(a==="onbend"){const n=($("#nm").value||"").trim().slice(0,14);save.name=n||"Crack";save.country=save.country||onbCountry;save.onb=true;persist();tab="inicio";scheduleStreak();return render()}
  if(a==="playnext")return startLevel(curLevel());
  if(a==="startlv"){closeModal();return startLevel(+v)}
  if(a==="zone"){mapZone=+v;return render()}
  if(a==="tut"){if(+v<3)return tutorial(+v);save.tut=true;persist();closeModal();return kickoff()}
  if(a==="play")return choose(v);
  if(a==="ans")return answer(+v);
  if(a==="second"){closeModal();sfx("whistle");return renderMatch()}
  if(a==="quit"){if(!G||G.mode!=="level"){G=null;return render()}return modal(`<h2>${T("quitT")}</h2><p>${T("quitP")}</p><button class="bigbtn" data-act="close">${T("quitNo")}</button><button class="bigbtn ghost" data-act="quityes">${T("quitYes")}</button>`)}
  if(a==="quityes"){clearInterval(tick);save.lives=Math.max(0,save.lives-1);if(!save.lifeT)save.lifeT=Date.now();save.played++;persist();closeModal();G=null;tab="cancha";return render()}
  if(a==="nextlv"){const lv=G.lv+1;closeModal();return maybeInter(()=>startLevel(lv))}
  if(a==="retry"){const lv=G.lv;closeModal();return startLevel(lv)}
  if(a==="extra")return fakeAd("rewarded",extraTime);
  if(a==="tomap"){closeModal();tab="cancha";mapZone=Math.floor(curLevel()/ZL);return maybeInter(render)}
  if(a==="share"){const s=G&&G.share||"";try{if(navigator.share)navigator.share({text:s}).catch(()=>{});else navigator.clipboard.writeText(s).then(()=>{$("#cp").textContent=T("copied")})}catch(err){$("#cp").textContent=s}return}
  if(a==="daily")return startDaily();
  if(a==="closerender"){closeModal();return render()}
  if(a==="close")return closeModal();
  if(a==="adlife")return fakeAd("rewarded",()=>{save.lives++;persist();render()});
  if(a==="buy"){if(v==="prem"){save.noAds=true;save.coins+=1000}if(v==="c1")save.coins+=1000;if(v==="c2"){save.coins+=5000;save.lives+=3}
    if(v==="refill"){if(save.coins<300)return modal(`<h2>${T("needCoins")}</h2><button class="bigbtn ghost" data-act="close">${T("close")}</button>`);save.coins-=300;save.lives=Math.max(5,save.lives)}
    persist();sfx("coin");return render()}
  if(a==="reset")return modal(`<h2>${T("resetT")}</h2><p>${T("resetP")}</p><button class="bigbtn ghost" data-act="close">${T("cancel")}</button><button class="bigbtn" style="background:var(--bad);box-shadow:0 5px 0 #8a1d26" data-act="resetyes">${T("resetYes")}</button>`);
  if(a==="resetyes"){try{localStorage.removeItem(KEY);localStorage.removeItem(OLDKEY)}catch(e){}location.reload();return}
  if(a==="pickcountry")return modal(`<h2>${T("country")}</h2><div class="opts" style="text-align:left">${COUNTRIES.map(([k,n,f])=>`<button class="opt" data-act="country" data-v="${k}" aria-pressed="${save.country===k}"><span class="fl">${f}</span>${n}</button>`).join("")}</div>`);
  if(a==="picklang")return modal(`<h2>${T("language")}</h2><div class="opts" style="text-align:left">${LANGS.map(([k,n,f])=>`<button class="opt" data-act="setlang" data-v="${k}" aria-pressed="${save.lang===k}"><span class="fl">${f}</span>${n}</button>`).join("")}</div>`);
  if(a==="duelplay"){const d=duels.find(x=>x.id===v);if(d)startDuel(d);return}
  if(a==="duelrandom"){t.disabled=true;Duel.random(save.name,duelQids()).then(id=>Duel.get(id)).then(d=>{if(d&&Duel.myTurn(d))startDuel(d);else render()});return}
  if(a==="duelinvite"){t.disabled=true;Duel.create(save.name,duelQids(),false).then(async id=>{const url=(ONLINE.shareUrl||`https://${ONLINE.firebase.projectId}.web.app/`)+"?duelo="+id,txt=`Te desafío a un duelo en De potrero a la final ⚽ ${url}`;
    try{if(navigator.share)await navigator.share({text:txt});else location.href="https://wa.me/?text="+encodeURIComponent(txt)}catch(e){}const d=await Duel.get(id);if(d)startDuel(d)});return}
});
document.addEventListener("input",e=>{if(e.target.id==="nm"&&save.onb){save.name=e.target.value.trim().slice(0,14)||save.name;persist()}});
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches&&e.target.matches(".nd[data-lv]")){e.preventDefault();e.target.dispatchEvent(new MouseEvent("click",{bubbles:true}))}});
setInterval(()=>{if(!G&&save.lives<5){const b=save.lives;regen();if(save.lives!==b&&document.querySelector(".top"))render()}},60e3);
const skipIntro=new URLSearchParams(location.search).has("rapido");
if(skipIntro){if(!save.onb)onboarding(save.onbStep||0);else render()}else intro();
if(save.onb)scheduleStreak();
})().catch(e=>{document.getElementById('app').textContent='No se pudo cargar el juego: '+e.message});
