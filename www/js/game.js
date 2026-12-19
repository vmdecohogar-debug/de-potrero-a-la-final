/* Tactix11 (antes "Del potrero a la final") · v1.0
   Motor del juego. El contenido (zonas, preguntas, textos, datos curiosos) se carga desde /data.
   Los textos de la interfaz están en data/lang/<idioma>.json. */
(async()=>{
const getJSON=p=>fetch(p).then(r=>{if(!r.ok)throw new Error(p);return r.json()});
const D=await getJSON("data/theme.json");
/* ===== estado guardado en el celular, sin registro ===== */
const KEY="potrero-v1",OLDKEY="potrero-proto-v1";
const DEF={lives:5,lifeT:0,stars:{},coins:500,gems:60,played:0,streak:0,lastDaily:"",seen:{},onb:false,lang:"es",country:"",
  a11y:{cb:false,big:false,calm:false,sound:true,vib:true},name:"",tut:false,ach:{},st:{goals:0,long:0,perfect:0,correct:0,answered:0},
  noAds:false,week:"",weekStars:0,chatSeen:{},inv:["g0","k0","b0"],eq:{grass:"g0",kit:"k0",board:"b0"},cups:{}};
let save=JSON.parse(JSON.stringify(DEF));
try{const s=JSON.parse(localStorage.getItem(KEY));if(s)save={...save,...s};
  else{const o=JSON.parse(localStorage.getItem(OLDKEY));if(o){["stars","coins","streak","lastDaily","played","noAds","weekStars","week"].forEach(k=>{if(o[k]!==undefined)save[k]=o[k]});if(o.me&&o.me.name&&o.me.name!=="Vos")save.name=o.me.name}}}catch(e){}
save.a11y={...DEF.a11y,...save.a11y};save.eq={...DEF.eq,...save.eq};if(!Array.isArray(save.inv))save.inv=DEF.inv.slice();save.st={...DEF.st,...save.st};
/* t: cuándo cambió el guardado; con Google, el cambio se sube a la nube a los pocos segundos */
let cloudTm=null;const saveT0=save.t||0; // el guardado como estaba al abrir, antes de cualquier cambio
const persist=()=>{save.t=Date.now();try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}if(save.gAcc&&window.Duel){clearTimeout(cloudTm);cloudTm=setTimeout(cloudPush,8000)}};
/* idiomas: textos en data/lang/<idioma>.json; preguntas por ID con todas las traducciones adentro.
   Español: voseo para AR/UY/PY, tuteo (es-tu) para el resto, y jerga por país (slang.es.json). */
const LANGS=[["es","Español","🇪🇸"],["en","English","🇬🇧"],["de","Deutsch","🇩🇪"],["fr","Français","🇫🇷"],["it","Italiano","🇮🇹"],["ar","العربية","🇸🇦"]];
/* Árabe: la interfaz habla en dialecto del Golfo (base saudí en ar.json) y slang.ar.json lo ajusta para Catar y Emiratos.
   Preguntas y datos en árabe estándar, como en los programas de preguntas de la región. Pantalla de derecha a izquierda. */
const GULF=["QA","SA","AE"];
const VOSEO=["AR","UY","PY"];
const fresh=!localStorage.getItem(KEY);
if(fresh){const nl=(navigator.language||"es").slice(0,2).toLowerCase();if(LANGS.some(x=>x[0]===nl))save.lang=nl;for(const l of [...(navigator.languages||[]),navigator.language||""]){const m=/[-_]([A-Za-z]{2})$/.exec(l),c=m&&m[1].toUpperCase();if(c&&"AR UY CL PY MX CO PE EC BO VE ES US BR DE FR IT GB QA SA AE".split(" ").includes(c)){save.country=c;break}}}
if(!LANGS.some(x=>x[0]===save.lang))save.lang="es";
const LG=save.lang;
const deepMerge=(a,b)=>{const o=Array.isArray(a)?a.slice():{...a};for(const[k,v]of Object.entries(b||{}))o[k]=(v&&typeof v==="object"&&!Array.isArray(v)&&a&&typeof a[k]==="object")?deepMerge(a[k],v):v;return o};
let L=await getJSON("data/lang/es.json");
if(LG!=="es")L=deepMerge(L,await getJSON(`data/lang/${LG}.json`).catch(()=>({})));
const ctry=()=>save.country||(LG==="ar"?"SA":"AR");
const RTL=LG==="ar";document.documentElement.lang=LG;document.documentElement.dir=RTL?"rtl":"ltr";
/* números como se usan en cada país: Arabia y Catar con cifras arábigas orientales (١٢٣), Emiratos con 123 */
const LOC=LG==="ar"?"ar-"+(GULF.includes(ctry())?ctry():"SA"):"es-AR";
const EDIG=LG==="ar"&&new Intl.NumberFormat(LOC).resolvedOptions().numberingSystem==="arab";
const toE=t=>t.replace(/[0-9]/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]);
if(EDIG){const fix=n=>{if(n.nodeType===3){const p=n.parentNode&&n.parentNode.nodeName;if(p!=="SCRIPT"&&p!=="STYLE"&&/[0-9]/.test(n.nodeValue))n.nodeValue=toE(n.nodeValue)}else if(n.nodeType===1&&n.nodeName!=="SCRIPT"&&n.nodeName!=="STYLE")n.childNodes.forEach(fix)};
  new MutationObserver(ms=>{for(const m of ms){if(m.type==="characterData")fix(m.target);else m.addedNodes.forEach(fix)}}).observe(document.documentElement,{childList:true,subtree:true,characterData:true})}
let SL=null;
if(LG==="es"&&!VOSEO.includes(ctry())){L=deepMerge(L,await getJSON("data/lang/es-tu.json").catch(()=>({})))}
if(LG==="es"||LG==="ar"){const all=await getJSON(`data/lang/slang.${LG}.json`).catch(()=>({}));const m=all[ctry()];
  if(m&&Object.keys(m).length){const keys=Object.keys(m).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"));SL={re:new RegExp("(?<![\\p{L}])("+keys.join("|")+")(?![\\p{L}])","gu"),m}}}
const sl=s=>SL&&typeof s==="string"?s.replace(SL.re,w=>SL.m[w]??w):s;
const slDeep=v=>typeof v==="string"?sl(v):Array.isArray(v)?v.map(slDeep):v&&typeof v==="object"?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,slDeep(x)])):v;
if(SL){const t=L.title;L=slDeep(L);L.title=t}
const T=(k,v)=>{let s=L[k]??k;if(v)for(const[a,b]of Object.entries(v))s=String(s).replace("{"+a+"}",b);return s};
const FACTS=slDeep(await getJSON(`data/facts.${LG}.json`).catch(()=>getJSON("data/facts.es.json")));
const toQ=x=>{const tr=x[LG]||x.es;return {q:sl(tr.q),o:tr.o.map(sl),c:x.c,t:(L.topics&&L.topics[x.t])||x.t,id:x.id,d:x.d||1}};
const GENERAL=(await getJSON("data/questions/general.json")).filter(x=>x[LG]||LG==="es").map(toQ);
/* preguntas propias del país: Argentina en español; Catar, Arabia y Emiratos en árabe */
const LOCALQ=["AR.es","QA.ar","SA.ar","AE.ar"],lk=ctry()+"."+LG;
const LOCAL_AR=LOCALQ.includes(lk)?(await getJSON(`data/questions/local.${lk}.json`).catch(()=>[])).map(x=>({...x,q:sl(x.q),o:x.o.map(sl),d:x.d||1})):[];
const QBYID=Object.fromEntries(GENERAL.map(q=>[q.id,q]));
if(L.zones)D.zones=D.zones.map((z,i)=>({...z,...(L.zones[i]||{})}));
if(SL)D.zones=D.zones.map(z=>{const o={...z};for(const k of ["name","sub","rivals","prize"])if(o[k]!=null)o[k]=slDeep(o[k]);return o});
const ZS=D.zones,ZLEN=ZS.map(z=>z.levels||20),ZST=ZLEN.map((_,i)=>ZLEN.slice(0,i).reduce((a,b)=>a+b,0)),NLV=ZLEN.reduce((a,b)=>a+b,0);
/* potrero según el país: imágenes de Leonardo para España, Alemania, Francia, Italia y Reino Unido */
{const PC={ES:"es",DE:"de",FR:"fr",IT:"it",GB:"gb",QA:"golfo",SA:"golfo",AE:"golfo"}[ctry()];if(PC)ZS[0]={...ZS[0],background:`img/potreros/${PC}.webp`}}
const zOf=lv=>{let i=0;while(i<ZS.length-1&&lv>=ZST[i+1])i++;return i},iZ=lv=>lv-ZST[zOf(lv)],isFin=lv=>iZ(lv)===ZLEN[zOf(lv)]-1;
/* migración: el potrero pasó de 20 a 12 niveles (12-15). Se reubican las estrellas guardadas. */
if(!save.lay&&Object.keys(save.stars||{}).length){const o=save.stars,n={};for(const[k,v]of Object.entries(o)){const lv=+k,z=Math.floor(lv/20),i=lv%20;
  if(z===0){if(i<ZLEN[0]-1)n[i]=v;else if(i===19)n[ZLEN[0]-1]=v}else n[ZST[z]+i]=v}save.stars=n}
save.lay=2;
const ONLINE=await getJSON("data/online.json").catch(()=>({enabled:false}));
window.AD_AGE=save.byear?new Date().getFullYear()-save.byear:0;if(window.NativeAds)NativeAds.init();
const CAP=window.Capacitor&&Capacitor.Plugins||{};
/* países: los que tienen preguntas propias van primero */
const COUNTRIES0=[["AR","Argentina","🇦🇷",1],["UY","Uruguay","🇺🇾"],["CL","Chile","🇨🇱"],["PY","Paraguay","🇵🇾"],["MX","México","🇲🇽"],["CO","Colombia","🇨🇴"],["PE","Perú","🇵🇪"],["EC","Ecuador","🇪🇨"],["BO","Bolivia","🇧🇴"],["VE","Venezuela","🇻🇪"],["ES","España","🇪🇸"],["US","Estados Unidos","🇺🇸"],["BR","Brasil","🇧🇷"],["DE","Alemania","🇩🇪"],["FR","Francia","🇫🇷"],["IT","Italia","🇮🇹"],["GB","Reino Unido","🇬🇧"],["QA","Catar","🇶🇦",1],["SA","Arabia Saudita","🇸🇦",1],["AE","Emiratos Árabes Unidos","🇦🇪",1],["XX","Otro país","🌎"]];
const COUNTRIES=COUNTRIES0.map(([k,n,f,x])=>[k,(L.countries&&L.countries[k])||n,f,x]);
const detectCountry=()=>{const ls=[...(navigator.languages||[]),navigator.language||""];for(const l of ls){const m=/[-_]([A-Za-z]{2})$/.exec(l);if(m){const c=m[1].toUpperCase();if(COUNTRIES.some(x=>x[0]===c))return c}}return LG==="ar"?"SA":"AR"};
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
const zoneOpen=z=>z===0||save.stars[ZST[z]-1]>0;
const zShort=z=>(z.name.split("·")[1]||z.name).trim();
/* marcos: el jugador elige uno en su perfil; se ven en la tarjeta de la zona (inicio) y en las sedes. El de fábrica está en theme.json (frameDefault) */
const FRAMES=["none","estadio","gema","escudo","estadio-oro","estadio-neon","gema-rubi","gema-zafiro","escudo-plata","escudo-rojo"];
/* los marcos con guion son variantes de color que se compran con gemas; quedan en save.inv como "fr:<id>" */
const frGem=f=>f.includes("-"),frOwn=f=>!frGem(f)||(save.inv||[]).includes("fr:"+f);
const curFrame=()=>FRAMES.includes(save.frame)&&frOwn(save.frame)?save.frame:(FRAMES.includes(D.frameDefault)?D.frameDefault:"none");
const frm=()=>`<i class="frm" aria-hidden="true"><img class="orn" src="img/marcos/escudo-estrella.webp" alt=""></i>`;
function applyFrame(){document.body.dataset.fr=curFrame()}
function framePick(){return `<div class="sect">${T("frameT")}</div><p class="note" style="margin-top:-4px">${T("frameD")}</p><div class="frg">${FRAMES.map(f=>`<button class="frb" data-act="frameset" data-v="${f}" aria-pressed="${curFrame()===f}"><span class="frp" data-fr="${f}"><i class="ph" style="background-image:url(img/zonas/primera.webp)"></i>${frm()}</span><b>${T("frame_"+f)}</b>${frOwn(f)?"":`<small class="gp">${IC("gema")}${GEM.frame}</small>`}</button>`).join("")}</div>`}
function applyA11y(){const b=document.body.classList;b.toggle("cb",save.a11y.cb);b.toggle("big",save.a11y.big);b.toggle("calm",save.a11y.calm)}
applyA11y();
/* vidas: se recarga 1 cada 20 minutos hasta 5 */
const LIFE_MS=20*60e3;
const LMAX=D.maxLives||23,addLives=n=>{save.lives=Math.min(LMAX,save.lives+n)};
function regen(){if(save.lives>=5){save.lifeT=0;return}if(!save.lifeT)save.lifeT=Date.now();const n=Math.floor((Date.now()-save.lifeT)/LIFE_MS);if(n>0){save.lives=Math.min(5,save.lives+n);save.lifeT=save.lives>=5?0:save.lifeT+n*LIFE_MS;persist()}}
regen();

/* ===== sonido (sintetizado, sin archivos) y vibración ===== */
let AC=null;
const ac=()=>{if(!AC){const C=window.AudioContext||window.webkitAudioContext;if(C)AC=new C()}if(AC&&AC.state==="suspended")AC.resume();return AC};
function noise(a,dur){const b=a.createBuffer(1,a.sampleRate*dur,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=a.createBufferSource();s.buffer=b;return s}
function env(a,g,t0,peak,att,dec){g.gain.setValueAtTime(0.0001,t0);g.gain.exponentialRampToValueAtTime(peak,t0+att);g.gain.exponentialRampToValueAtTime(0.0001,t0+att+dec)}
const SFX={
  whoosh(){const a=ac();if(!a)return;const t=a.currentTime,s=noise(a,.45),f=a.createBiquadFilter(),g=a.createGain();f.type="bandpass";f.Q.value=1.4;f.frequency.setValueAtTime(400,t);f.frequency.exponentialRampToValueAtTime(3200,t+.3);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.22,t+.12);g.gain.exponentialRampToValueAtTime(.0001,t+.42);s.connect(f).connect(g).connect(a.destination);s.start(t);s.stop(t+.45)},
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
function checkGlobalAch(){if(save.st.correct>=100)unlock("a100");if(save.st.correct>=500)unlock("a500");if(save.streak>=7)unlock("racha7");if(totalStars()>=60)unlock("est60");if(save.stars[ZLEN[0]-1]>0)unlock("zona1");if(save.st.perfect>=10)unlock("perf10");if(save.st.long>=3)unlock("canon")}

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
 clip:'<rect x="4" y="3" width="16" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 2.5h6v2H9z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M7 9l2.5 2.5M9.5 9L7 11.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="16" r="1.8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 14c1.5 3 3.5 3 5.2 2.3M12.8 14.8l1.4 1.5-1.8.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
 cup:'<path d="M7 4h10v5a5 5 0 01-10 0zM7 6H4v1a3 3 0 003 3M17 6h3v1a3 3 0 01-3 3M12 14v3M8 20h8M9.5 17h5v3h-5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
 user:'<circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6" fill="none" stroke="currentColor" stroke-width="2"/>',
 short:'<circle cx="6" cy="17" r="3" fill="#fff"/><path d="M10 15l8-6" stroke="#00E676" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="3 3"/><path d="M15 8h4v4" fill="none" stroke="#00E676" stroke-width="2.5" stroke-linecap="round"/>',
 long:'<circle cx="5" cy="19" r="3" fill="#fff"/><path d="M8 16C10 6 16 4 20 6" fill="none" stroke="#FFD600" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="3 3"/><path d="M17 3l3 3-3 3" fill="none" stroke="#FFD600" stroke-width="2.5" stroke-linecap="round"/>',
 shot:'<rect x="13" y="4" width="9" height="16" fill="none" stroke="#fff" stroke-width="2"/><path d="M13 8h9M13 12h9M13 16h9M17 4v16" stroke="#ffffff55" stroke-width="1"/><circle cx="5" cy="13" r="3" fill="#fff"/><path d="M8 13h4" stroke="#FF4D5A" stroke-width="3" stroke-linecap="round"/>'};
const sv=(k,w=24)=>`<svg viewBox="0 0 24 24" width="${w}" height="${w}">${SV[k]}</svg>`;

/* ===== pantallas comunes ===== */
let tab="inicio",G=null,tick=null,busy=false,mapZone=zOf(curLevel());
function topbar(){const lv=curLevel(),z=ZS[zOf(lv)];regen();
  return `<header class="top"><div class="av kit">${esc((save.name||"?").slice(0,2).toUpperCase())}</div><div class="who"><b>${esc(save.name||"")}</b><small>${T("levelT",{n:lv+1})} · ${esc(zShort(z))}</small></div>
  <span class="chip gold" data-k="c">${IC("moneda")}<span>${save.coins.toLocaleString(LOC)}</span></span><span class="chip" data-k="l">${IC("corazon")}<span>${save.lives}</span></span><span class="chip gem" data-k="g" data-act="gems" role="button" tabindex="0" aria-label="${T("gems")}">${IC("gema")}<span>${(save.gems||0).toLocaleString(LOC)}</span></span>
  <button class="gear" data-tab="perfil" aria-label="${T("profile")}">⚙</button></header>`}
function nav(){return `<nav class="nav">${[["inicio","home","navHome"],["cancha","pitch","navMap"],["dt","clip","navDT"],["sedes","cup","navSedes"],["desafios","swords","navChallenges"],["tienda","bag","navShop"],["perfil","user","navProfile"]]
  .map(([k,i,l])=>`<button class="ni" data-tab="${k}" aria-pressed="${tab===k}"><img class="nimg" src="img/nav/${k}.webp" alt="" width="34" height="34"><span>${T(l)}</span></button>`).join("")}</nav>`}
/* el borde amarillo de foco solo se ve si se navega con teclado (Tab), no al tocar ni cuando se abre una ventana */
addEventListener("keydown",e=>{if(e.key==="Tab")document.documentElement.classList.add("kb")},true);
addEventListener("pointerdown",()=>document.documentElement.classList.remove("kb"),true);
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
/* portada "Tocá para jugar" (Tactix11): a la izquierda el potrero del país, a la derecha el estadio, con el corte diagonal dorado y el escudo en el centro.
   Argentina, Latinoamérica y el resto usan su propio potrero (img/portadas/ar.webp). */
const PORTADA={ES:"es",DE:"de",FR:"fr",IT:"it",GB:"gb",QA:"golfo",SA:"golfo",AE:"golfo"};
function titleScreen(){const pc=PORTADA[ctry()],left=`img/portadas/${pc||"ar"}.webp`,el=document.createElement("div");el.className="title tx";
  el.innerHTML=`<div class="tbg"><i class="pa" style="background-image:url(${left})"></i><i class="pb" style="background-image:url(img/portadas/estadio.webp)"></i><svg viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="42" y1="0" x2="58" y2="100" stroke="#FFD600" stroke-width=".9" vector-effect="non-scaling-stroke" style="stroke-width:3px"/></svg></div>
  <img class="tlogo" src="img/logo-tactix11${LG==="ar"?"-ar":""}.webp" onerror="this.onerror=null;this.src='img/logo-tactix11.webp'" alt="Tactix11"><div class="tsub">${esc(T("tagline"))}</div><div class="tap">${T("tapToPlay")}</div>`;
  document.body.appendChild(el);el.addEventListener("click",()=>{ac();sfx("whistle");el.remove();if(!save.onb)onboarding(save.onbStep||0);else render()})}

/* ===== bienvenida: idioma, país, accesibilidad y nombre ===== */
let onbCountry=save.country||detectCountry();
/* edad: año de nacimiento con selector neutral; menores de 18 solo frases y emojis en el chat */
const yearSel=()=>{const y=new Date().getFullYear();return `<select class="inp" id="by" aria-label="${T("onbAgeT")}"><option value="">${T("yearPh")}</option>${[...Array(97)].map((_,i)=>y-4-i).map(v=>`<option value="${v}" ${save.byear===v?"selected":""}>${v}</option>`).join("")}</select>`};
const ageNow=()=>save.byear?new Date().getFullYear()-save.byear:0;
const isMinor=()=>!save.byear||ageNow()<18;
const chatMode=()=>{const c=save.chat||(isMinor()?"phrases":"free");return isMinor()&&c==="free"?"phrases":c};
window.CHAT_MODE=()=>chatMode();
function readYear(){const v=+(($("#by")||{}).value||0);if(!v){banner(T("yearPh"),"small bad");return false}save.byear=v;if(isMinor()&&save.chat==="free")save.chat="phrases";persist();return true}
function onboarding(step){const dots=`<div class="dots">${[0,1,2,3,4].map(i=>`<i class="${i<=step?"on":""}"></i>`).join("")}</div>`;let h="";
  if(step===0)h=`${dots}<h2>${T("onbLangT")}</h2><p>${T("onbLangP")}</p><div class="opts">${LANGS.map(([k,n,f])=>`<button class="opt" data-act="lang" data-v="${k}" aria-pressed="${save.lang===k}"><span class="fl">${f}</span>${n}</button>`).join("")}</div><button class="bigbtn" data-act="onb" data-v="1">${T("next")}</button>`;
  if(step===1){const det=detectCountry();h=`${dots}<h2>${T("onbCountryT")}</h2><p>${T("onbCountryP")}</p><div class="opts">${COUNTRIES.map(([k,n,f])=>`<button class="opt" data-act="country" data-v="${k}" aria-pressed="${onbCountry===k}"><span class="fl">${f}</span>${n}${k===det?`<span class="pill g">${T("detected")}</span>`:""}</button>`).join("")}</div><button class="bigbtn" data-act="onb" data-v="2">${T("next")}</button>`}
  if(step===2)h=`${dots}<h2>${T("onbA11yT")}</h2><p>${T("onbA11yP")}</p>${a11yOpts()}<button class="bigbtn" data-act="onb" data-v="3">${T("next")}</button>`;
  if(step===3)h=`${dots}<h2>${T("onbAgeT")}</h2><p>${T("onbAgeP")}</p>${yearSel()}<div style="flex:1"></div><button class="bigbtn" data-act="onbage">${T("next")}</button>`;
  if(step===4)h=`${dots}<h2>${T("onbNameT")}</h2><p>${T("onbNameP")}</p><input class="inp" id="nm" maxlength="14" placeholder="${T("namePh")}" value="${esc(save.name)}" autocomplete="off"><div style="flex:1"></div><button class="bigbtn" data-act="onbend">${IC("pelota")}${T("letsGo")}</button>`;
  $("#app").innerHTML=`<div class="onb">${h}</div>`;scrollTo(0,0);if(step===1){const s=document.querySelector(`[data-v="${onbCountry}"]`);if(s)s.scrollIntoView({block:"center"})}}
const a11yOpts=()=>`<div class="opts">${[["cb","a11yCb"],["big","a11yBig"],["calm","a11yCalm"],["sound","a11ySound"],["vib","a11yVib"]].map(([k,l])=>`<button class="opt" data-act="a11y" data-v="${k}" aria-pressed="${!!save.a11y[k]}"><div>${T(l)}<small>${T(l+"D")}</small></div><span class="sw"></span></button>`).join("")}</div>`;

/* ===== inicio ===== */
function render(){clearInterval(tick);G=null;busy=false;if(save.week!==weekKey()){save.week=weekKey();save.weekStars=0;persist()}
  let body="";
  if(tab==="inicio")body=home();
  else if(tab==="cancha")body=mapView();
  else if(tab==="dt")body=dtView();
  else if(tab==="sedes")body=sedesView();
  else if(tab==="desafios")body=challenges();
  else if(tab==="tienda")body=shop();
  else body=profile();
  $("#app").innerHTML=`<main class="scr ${tab==="inicio"?"home":tab==="cancha"?"mapv":tab==="sedes"?"sedes":""}">${body}</main>${nav()}`;scrollTo(0,0);if(tab==="sedes")sedeInit();
  if(tab==="desafios"&&ONLINE.enabled)loadDuel().catch(()=>{});
  if(tab==="inicio"&&save.onb&&save.byear)setTimeout(()=>{if(tab!=="inicio"||G||document.querySelector(".veil,.penov,.loader"))return;if(save.welcome){save.welcome=false;persist();return modal(`<h2>${T("welcomePackT")}</h2><p>${T("welcomePackP")}</p><button class="bigbtn gold" data-act="pack">${T("packOpen")}</button>`)}if(save.ballDay!==today)dailyBalls()},500);
  if(tab==="cancha"){const c=document.querySelector(".nd.cur");if(c)c.scrollIntoView({block:"center"})}}
function home(){const lv=curLevel(),zi=zOf(lv),z=ZS[zi],ZL=ZLEN[zi],inZ=iZ(lv),fin=inZ===ZL-1,done=save.lastDaily===today;
  const zStars=[...Array(ZL)].reduce((a,_,i)=>a+(save.stars[ZST[zi]+i]||0),0),acc=save.st.answered?Math.round(save.st.correct/save.st.answered*100):0;
  return `<div class="panor"><i class="pa" style="background-image:url(${z.background})"></i><i class="pb" style="background-image:url(img/zonas/mundial.webp)"></i><svg viewBox="0 0 390 470" preserveAspectRatio="none"><line x1="148" y1="0" x2="242" y2="470" stroke="#FFD600" stroke-width="3" opacity=".85"/></svg></div>
  ${topbar()}<div class="lbls"><span class="lbl l">${T("today")}: ${esc(zShort(z).toUpperCase())}</span><span class="lbl r">${T("goal")} ★</span></div>
  <div class="side"><button class="sb" data-act="pen" aria-label="${T("penT")}">${IC("pelota")}<small>${T("penT")}</small>${penLeft()?`<i>${penLeft()}</i>`:""}</button><button class="sb" data-act="${(save.packs||0)>0?"pack":"album"}" aria-label="${T("albumT")}"><span class="pk-ic"></span><small>${T("cardsShort")}</small>${save.packs?`<i>${save.packs}</i>`:""}</button></div><div class="side l"><button class="sb" data-act="login" aria-label="${T("loginT")}">${IC("moneda")}<small>${T("loginS")}</small>${loginReady()?`<i>!</i>`:""}</button><button class="sb evb ${evOn()?"":"off"}" data-act="event" aria-label="${T("evT")}"><img class="ic" src="img/trofeos/${(evOn()?curEv():evAt(evWeek()+1)).cup}.webp" alt=""><small>${T("evT")}</small>${evClaimable()?`<i>${evClaimable()}</i>`:""}</button></div>
  <section class="hero">${frm()}<div class="tag">${T("zone")} ${zi+1}</div><div class="ht">${esc(zShort(z))}</div><div class="sub">${esc(z.sub.split("·")[0])}</div>
  <div class="prog"><i style="width:${inZ/ZL*100}%"></i></div><div class="pl"><span>${T("levelOf",{n:inZ+1,t:ZL})}</span><b>${IC("estrella")}${zStars}/${ZL*3}</b></div>
  <button class="bigbtn" data-act="playnext">${IC("pelota")}${fin?T("final")+" · ":""}${T("playLevel",{n:lv+1})}</button></section>
  <div class="row2"><button class="card" data-act="daily"><div class="ct">${IC("llama")}${T("daily")}</div><div class="cv">${T("dailyStreak",{n:save.streak,d:T(save.streak===1?"day":"days")})}</div><div class="cs">${done?T("dailyDone",{t:untilMidnight()}):`${T("dailyQ")} ${IC("moneda")}`}</div></button>
  <button class="card" data-tab="desafios"><div class="ct" style="color:var(--green)">${sv("swords",18)}${T("duels")}</div><div class="cv">${ONLINE.enabled?(duels.filter(d=>window.Duel&&Duel.myTurn(d)).length+" ⚔"):"—"}</div><div class="cs">${ONLINE.enabled?"":T("duelsSoon")}</div></button></div>
  <div class="stats"><div><b>${acc}%</b><span>${T("precision")}</span></div><div><b>${save.st.correct}</b><span>${T("hits")}</span></div><div><b>${Object.keys(save.ach).length}/${ACH.length}</b><span>${T("medals")}</span></div></div>`}

/* ===== mapa: cancha con el camino de niveles, sin jugadores ===== */
function mapView(){const zi=mapZone,z=ZS[zi],cur=curLevel(),dirt=z.look==="potrero";
  const ZL=ZLEN[zi],W=390,M=z.map,H=M?Math.round(W*1344/756):640;let nodes;
  if(M){/* niveles solo dentro de las líneas de la cancha: zigzag de filas desde abajo y el último (la final) frente al arco */
    const k=W/756,[x0,y0,x1,y1]=M.box.map(v=>v*k),cols=ZL>12?4:3,n=ZL-1,rows=Math.ceil(n/cols),top=y0+62,rh=rows>1?(y1-top)/(rows-1):0,cw=(x1-x0)/(cols-1);
    nodes=[...Array(n)].map((_,i)=>{const r=Math.floor(i/cols),c=i%cols,cc=r%2?cols-1-c:c;return [x0+cc*cw,y1-r*rh+(c%2?-10:10)*(r<rows-1?1:0),i]});nodes.push([(x0+x1)/2,y0,n])}
  else{const stp=(H-72)/(ZL-1);nodes=[...Array(ZL)].map((_,i)=>[195+Math.sin(i*.9)*95,H-36-i*stp,i])}
  const path="M"+nodes.map(([x,y])=>`${x.toFixed(0)} ${y.toFixed(0)}`).join(" L");
  const gi=dirt&&save.eq.grass==="g0"?["dirt",0,"#7a4424","#4a2612","rayas"]:eqItem("grass"),gl=grassLayer(gi,18,10,W-36,H-20,"m");
  let ns="";for(const[x,y,i]of nodes){const lv=ZST[zi]+i,st=save.stars[lv]>0?"done":lv===cur?"cur":"lock",r=lv===cur?20:14;
    let stars="";if(st==="done")stars=[0,1,2].map(j=>`<path transform="translate(${(x-14+j*10).toFixed(0)} ${(y+r-2).toFixed(0)}) scale(.42)" d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z" class="${j<save.stars[lv]?"sf":"se"}"/>`).join("");
    ns+=`<g class="nd ${st}" ${st!=="lock"?`data-lv="${lv}" role="button" tabindex="0" aria-label="${T("levelT",{n:lv+1})}"`:""}><circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r}"/><text x="${x.toFixed(0)}" y="${(y+5).toFixed(0)}">${st==="lock"?"🔒":lv+1}</text>${stars}</g>`;
    if(i===ZL-1)ns+=M?`<text class="goaltxt" x="${x.toFixed(0)}" y="${(y+r+(st==="done"?24:16)).toFixed(0)}" text-anchor="middle">${T("finalZone")}</text>`:`<text class="goaltxt" x="${W-36}" y="${(y+5).toFixed(0)}">${T("finalZone")}</text>`}
  return `${topbar()}<div class="mhead"><div><div class="tag">${T("zone")} ${zi+1} · ${esc(zShort(z))}</div><div class="mt">${T("mapT")}</div></div></div>
  <div class="zones">${ZS.map((q,k)=>`<button data-act="zone" data-v="${k}" aria-pressed="${k===zi}" ${zoneOpen(k)?"":"disabled"}>${zoneOpen(k)?k+1:"🔒"}</button>`).join("")}</div>
  <div class="pw"><svg class="pitch${M?" art":""}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${M?`<image href="${M.img}" width="${W}" height="${H}"/>`:`<defs>${gl.defs}</defs>${gl.body}
  <g stroke="#fff" stroke-opacity="${dirt?.28:.22}" stroke-width="2" fill="none"><rect x="30" y="22" width="${W-60}" height="${H-44}" rx="4"/><line x1="30" y1="${H/2}" x2="${W-30}" y2="${H/2}"/><circle cx="195" cy="${H/2}" r="48"/>
  <rect x="105" y="22" width="180" height="80"/><rect x="150" y="22" width="90" height="30"/><rect x="105" y="${H-102}" width="180" height="80"/><rect x="150" y="${H-52}" width="90" height="30"/></g>`}
  <path d="${path}" class="trail"/><path d="${path}" class="trail2"/>${ns}</svg></div>`}

/* ===== desafíos: diario, duelos y ranking ===== */
let duels=[],online=false,duelLoading=false;
function challenges(){const done=save.lastDaily===today,c=cname(save.country||"AR");
  return `${topbar()}<div class="sect">${T("dailyT")}</div><div class="card" style="margin-top:10px"><div class="ct">${IC("llama")}${T("dailyStreak",{n:save.streak,d:T(save.streak===1?"day":"days")})}</div><p class="mut" style="margin-top:8px;font-size:14px">${T("dailyP")}</p>
  <button class="bigbtn gold" data-act="daily" ${done?"disabled":""}>${done?T("dailyDoneB")+" · "+untilMidnight():T("dailyPlay")}</button></div>
  <div class="sect">${T("cupsT")}</div>${cupsBox()}
  <div class="sect">${T("duels")}</div><div id="duelbox">${duelBox()}</div>${ONLINE.enabled?`<div class="sect">${T("tFriendsT")}</div><div id="tbox">${tBox()}</div><div class="sect">${T("frT")}</div><div id="frbox">${frBox()}</div><div class="sect">${T("grT")}</div><div id="grbox">${grBox()}</div><div class="sect">${T("tmT")}</div><div id="tmbox">${tmBox()}</div>`:""}
  <div class="sect">${T("rankCountry",{c:c[2]+" "+c[1]})}</div><div class="list"><div class="offer">${IC("trofeo")}<div><b>${esc(save.name)}</b><small>${T("rankWeek")}</small></div><b style="margin-inline-start:auto;font-size:22px">${save.weekStars}</b></div>
  <div class="offer">${IC("estrella")}<div><b>${T("rankTotal")}</b></div><b style="margin-inline-start:auto;font-size:22px">${totalStars()}</b></div></div><p class="note">${T("rankSoon")}</p>`}
let duelP=null;
function loadDuel(){if(duelP)return duelP;duelLoading=true;return duelP=new Promise((res,rej)=>{const sc=document.createElement("script");sc.src="js/duel.js";sc.onerror=rej;
  sc.onload=()=>{Duel.init(ONLINE.firebase).then(()=>{online=true;res();cloudStart();Duel.saveProfile({nick:save.name,cm:chatMode()});Duel.watchMine(list=>{duels=list;if(CHAT)chatSeenUpd();socialRefresh()});repFlush();if(new URLSearchParams(location.search).has("denuncias"))setTimeout(admOpen,800);socialInit();registerPush();smpLoad();Duel.watchInvites(liveInvited);
    const dl=new URLSearchParams(location.search).get("duelo");if(dl)Duel.join(dl,save.name).then(()=>Duel.get(dl)).then(d=>{if(d&&Duel.myTurn(d))turnPlay(d,false)}).catch(()=>{})}).catch(rej)};document.head.appendChild(sc)})}

/* ===== progreso guardado con Google (src/duel.js: google, cloudLoad, cloudSave) =====
   Al abrir: si la nube tiene un guardado más nuevo (se jugó en otro celular), se trae; si no, se sube el de acá. */
function cloudPush(){clearTimeout(cloudTm);cloudTm=null;if(save.gAcc&&window.Duel&&online)Duel.cloudSave(JSON.stringify(save),save.t||Date.now()).catch(()=>{})}
function cloudStart(){const a=Duel.account();if(!a){if(save.gAcc){delete save.gAcc;persist()}return}
  if(!save.gAcc||save.gAcc.email!==a.email){save.gAcc={email:a.email};try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}}
  Duel.cloudLoad().then(c=>{if(c&&c.d&&c.t>saveT0+2000)useCloud(c);else cloudPush()}).catch(()=>{})}
function useCloud(c){try{const o=JSON.parse(c.d);o.t=c.t;o.gAcc=save.gAcc;localStorage.setItem(KEY,JSON.stringify(o));sessionStorage.setItem("gSynced","1")}catch(e){return}location.reload()}
const gSum=o=>T("gSum",{s:Object.values(o.stars||{}).reduce((a,b)=>a+b,0),c:o.coins||0});
let gPend=null;
async function googleGo(){
  try{await Promise.race([loadDuel(),new Promise((_,r)=>setTimeout(()=>r(new Error("offline")),20000))]);
    const r=await Duel.google();save.gAcc={email:r.email};
    // esa cuenta ya tenía progreso (otro celular): se elige con cuál seguir
    const c=r.switched?await Duel.cloudLoad():null;let o=null;try{o=c&&c.d&&JSON.parse(c.d)}catch(e){}
    if(o){gPend=c;return modal(`<h2>${T("gPickT")}</h2><p>${T("gPickP",{a:gSum(o),b:gSum(save)})}</p><button class="bigbtn gold" data-act="gcloud">${T("gUseCloud")}</button><button class="bigbtn ghost" data-act="glocal">${T("gUseLocal")}</button>`)}
    if(r.switched)return gKeep()
    persist();cloudPush();sfx("coin");banner(T("gDone"));render()}
  catch(e){if(/cancel|closed-by-user|12501/i.test(String(e&&(e.code||e.message)||"")))return;console.warn("google",e);banner(T("gErr"),"small bad")}}
/* se sigue con el progreso de este celular en la cuenta de Google a la que se entró (otro uid: se recarga) */
async function gKeep(){persist();clearTimeout(cloudTm);cloudTm=null;await Duel.cloudSave(JSON.stringify(save),save.t).catch(()=>{});banner(T("gDone"));setTimeout(()=>location.reload(),900)}
function googleRow(){const ic=`<span class="fl">☁</span>`;
  if(!ONLINE.enabled)return `<button class="opt" disabled>${ic}<div>${T("saveGoogle")}<small>${T("saveGoogleD")}</small></div><span class="pill">${T("soon")}</span></button>`;
  if(save.gAcc)return `<div class="opt" aria-pressed="true">${ic}<div>${T("gOn")}<small>${esc(save.gAcc.email||"")}</small></div><span class="pill">✓</span></div>`;
  return `<button class="opt" data-act="google">${ic}<div>${T("saveGoogle")}<small>${T("saveGoogleD")}</small></div></button>`}
function registerPush(){const PN=CAP.PushNotifications;if(!PN)return;PN.addListener("registration",t=>Duel.saveToken(t.value,(window.Capacitor&&Capacitor.getPlatform&&Capacitor.getPlatform())||"android"));
  PN.addListener("pushNotificationActionPerformed",()=>{tab="desafios";render()});PN.requestPermissions().then(r=>{if(r.receive==="granted")PN.register()})}
function duelBox(){if(!ONLINE.enabled)return `<div class="card" style="margin-top:10px"><div class="ct" style="color:var(--green)">${sv("swords",18)}${T("duels")}</div><p class="mut" style="margin-top:8px;font-size:14px">${T("duelsSoon")}</p></div>`;
  if(!online)return `<p class="note">${T("loading")}</p>`;
  const row=d=>{const o=d.players.find(u=>u!==Duel.me),on=o?(d.names||{})[o]||d.oname||"…":d.oname||"…",m=Duel.score(d,Duel.me),os=o?Duel.score(d,o):0,mine=Duel.myTurn(d);
    return `<div class="offer"><div><b>${esc(on)}</b><small>${d.md==="dt"?"📋 "+T("navDT")+" · ":""}${d.status==="done"?`${m} - ${os}`:mine?T("duelYourTurn"):T("duelWaiting")}</small></div>${chatOk(d)?`<button class="bigbtn ghost sm chatb" data-act="chat" data-v="${d.id}" aria-label="${T("chatOpen")}">💬${chatNew(d)?`<i class="dot"></i>`:""}</button>`:""}${mine?`<button class="bigbtn gold" data-act="duelplay" data-v="${d.id}">${T("play")}</button>`:""}</div>`};
  return `<div class="row2"><button class="bigbtn gold" data-act="honline">⚡ ${T("hOnline")}</button><button class="bigbtn ghost" data-act="duelinvite">${T("duelInvite")}</button></div><p class="note">${T("hOnlineP")} <button class="lnk" data-act="hhow">${T("hHow")}</button></p><div class="list">${duels.map(row).join("")}</div>`}

/* ===== chat de los duelos con amigos (src/duel.js: duels/{id}/chat) =====
   Respeta el ajuste de chat: libre (frases + texto filtrado), solo frases (menores) o apagado.
   El texto se filtra al mandar y otra vez al mostrar. Cada mensaje del otro se puede denunciar. */
let CHAT=null;
const chatPh=()=>L.chatPhrases||D.chat||[];
const chatOk=d=>online&&window.Duel&&chatMode()!=="off"&&d&&d.players&&d.players.length===2&&friends.some(f=>f.ok&&d.players.includes(f.uid));
const chatNew=d=>!!(d.lc&&d.lc.u!==Duel.me&&d.lc.t>((save.chatSeen||{})[d.id]||0));
function chatSeenUpd(){if(!CHAT)return;const d=CHAT.col==="groups"?groups.find(x=>x.id===CHAT.id):CHAT.col==="teams"?(team&&team.id===CHAT.id?team:null):duels.find(x=>x.id===CHAT.id);if(d&&d.lc){save.chatSeen=save.chatSeen||{};if((save.chatSeen[d.id]||0)<d.lc.t){save.chatSeen[d.id]=d.lc.t;persist()}}}
function chatOpen(id){const d=duels.find(x=>x.id===id);if(!chatOk(d))return;
  const o=d.players.find(u=>u!==Duel.me);chatRoom("duels",id,(d.names||{})[o]||d.oname||"Rival")}
/* sala de chat: duels, groups o teams (mismo formato de mensajes en {col}/{id}/chat) */
function chatRoom(col,id,name,names){if(!online||!window.Duel||chatMode()==="off")return;chatClose();const free=chatMode()==="free";CHAT={col,id,msgs:null,un:null,name,names:names||null,last:0};
  modal(`<div class="chat"><h2>💬 ${esc(name)}</h2><div class="chatlog" id="chatlog"><p class="note">${T("loading")}</p></div>
  <div class="chatph">${chatPh().map((p,k)=>`<button class="chip" data-act="chatph" data-v="${k}">${esc(p)}</button>`).join("")}</div>
  ${free?`<div class="chatin"><input class="inp" id="chatx" maxlength="120" placeholder="${T("chatHint")}" autocomplete="off"><button class="bigbtn sm" data-act="chatsend" aria-label="${T("chatSend")}">➤</button></div>`:`<p class="note">${T(isMinor()?"chatMinor":"chatPhrOnly")}</p>`}
  <button class="bigbtn ghost" data-act="chatx">${T("close")}</button></div>`);
  Duel.watchChat(id,l=>{if(!CHAT||CHAT.id!==id)return;if(!$("#chatlog"))return chatClose();CHAT.msgs=l;chatDraw()},col).then(un=>{if(CHAT&&CHAT.id===id)CHAT.un=un;else un()});
  chatSeenUpd();const b=$("#duelbox");if(b)b.innerHTML=duelBox()}
function chatClose(){if(CHAT&&CHAT.un)CHAT.un();CHAT=null}
function chatDraw(){const box=$("#chatlog");if(!box||!CHAT)return;const l=CHAT.msgs,hid=save.chatHid||{};
  if(l===null){box.innerHTML=`<p class="note">${T("chatErr")}</p>`;return}
  const rows=l.filter(m=>!hid[m.id]).map(m=>{const mine=m.u===Duel.me;let tx;
    if(m.k!=null)tx=chatPh()[m.k];else if(m.x&&(mine||chatMode()==="free"))tx=Duel.cleanText(m.x);
    if(!tx)return "";
    return `<div class="cmsg ${mine?"me":""}"><span>${CHAT.names&&!mine?`<b class="cwho">${esc(CHAT.names[m.u]||"…")}</b>`:""}${esc(tx)}</span>${mine?"":`<button class="crep" data-act="chatrep" data-v="${m.id}" aria-label="${T("repMsg")}" title="${T("repMsg")}">⚑</button>`}</div>`}).join("");
  box.innerHTML=rows||`<p class="note">${T("chatEmpty",{n:esc(CHAT.name)})}</p>`;box.scrollTop=box.scrollHeight;chatSeenUpd()}
function chatSend(m){if(!CHAT)return;const now=Date.now();if(now-CHAT.last<1200)return;
  if(m.x!=null){const i=$("#chatx");m.x=Duel.cleanText(m.x);if(!m.x)return;if(i)i.value=""}
  CHAT.last=now;sfx("kick");Duel.sendChat(CHAT.id,m,CHAT.col).catch(()=>banner(T("chatErr"),"small bad"))}
function chatRep(mid){if(!CHAT||!CHAT.msgs)return;const m=CHAT.msgs.find(x=>x.id===mid);if(!m)return;
  const tx=m.k!=null?chatPh()[m.k]:Duel.cleanText(m.x||"");
  sheet(`<h2>⚑ ${T("repMsg")}</h2><p class="mut">${T("repMsgP",{n:esc(CHAT.name)})}</p><blockquote class="repq">${esc(tx||"")}</blockquote>
  <button class="bigbtn" data-act="chatrepok" data-v="${mid}">${T("repSend")}</button><button class="bigbtn ghost" data-act="sheetx">${T("cancel")}</button>`)}
function chatRepOk(mid){if(!CHAT||!CHAT.msgs)return;const m=CHAT.msgs.find(x=>x.id===mid);if(!m)return;
  save.chatHid=save.chatHid||{};save.chatHid[mid]=1;persist();sheetX();chatDraw();
  repSend({ty:{groups:"gchat",teams:"tchat"}[CHAT.col]||"chat",ref:mid,d:CHAT.id,who:m.u,x:m.x||"",k:m.k!=null?m.k:-1,nm:String(CHAT.names&&CHAT.names[m.u]||CHAT.name).slice(0,30)})}

/* ventana encima de otra (sin cerrar la de abajo), para denunciar desde la pantalla final o el chat */
function sheet(html){sheetX();const v=document.createElement("div");v.className="veil top";v.innerHTML=`<div class="modal" role="dialog">${html}</div>`;document.body.appendChild(v);const b=v.querySelector("button:not(:disabled)");if(b)b.focus()}
function sheetX(){document.querySelectorAll(".veil.top").forEach(v=>v.remove())}

/* ===== denuncias de preguntas: al final de cada partida se puede marcar una respuesta que está mal =====
   RQ junta las preguntas que se vieron en la partida actual (cambia sola cuando empieza otra partida). */
let RQ={g:null,l:[]},RQSEL=null;
function rqAdd(q,dt){if(!q||!G)return;if(RQ.g!==G)RQ={g:G,l:[]};if(RQ.l.some(x=>x.q===q))return;RQ.l.push({q,dt:!!dt});if(RQ.l.length>40)RQ.l.shift()}
const rqText=x=>x.dt&&x.q.type==="err"?T("dtErrQ",{f:x.q.f}):x.q.q||"";
const rqAns=x=>{const q=x.q;if(!x.dt)return (q.o||[])[q.c]||"";if(q.r&&q.o)return q.o[q.r.indexOf(2)]||"";return ""};
const rqId=x=>{const q=x.q;if(q.id)return (x.dt?"dt-":"")+q.id;let h=0;for(const c of rqText(x))h=(h*31+c.charCodeAt(0))>>>0;return "h"+h.toString(36)};
function repBtn(){return RQ.l.length?`<button class="lnk qrepb" data-act="qrep">⚑ ${T("repQB")}</button>`:""}
function qRep(){const l=RQ.l;if(!l.length)return;RQSEL=null;const done=save.repDone||{};
  sheet(`<h2>⚑ ${T("repQT")}</h2><p class="mut">${T("repQP")}</p><div class="list repl">${l.map((x,i)=>{const id=rqId(x);return `<button class="opt repo" data-act="qrepq" data-v="${i}" ${done[id]?"disabled":""}><div><b>${i+1}. ${esc(rqText(x))}</b>${rqAns(x)?`<small>✓ ${esc(rqAns(x))}</small>`:""}${done[id]?`<small>${T("repDone")}</small>`:""}</div></button>`}).join("")}</div>
  <button class="bigbtn ghost" data-act="sheetx">${T("cancel")}</button>`)}
const REP_WHY=["repW1","repW2","repW3","repW4"];
function qRepQ(i){const x=RQ.l[+i];if(!x)return;RQSEL={x,why:null};
  sheet(`<h2>⚑ ${T("repQT")}</h2><blockquote class="repq">${esc(rqText(x))}${rqAns(x)?`<small>✓ ${esc(rqAns(x))}</small>`:""}</blockquote>
  <div class="sub">${T("repWhy")}</div><div class="opts">${REP_WHY.map((k,j)=>`<button class="opt" data-act="qrepw" data-v="${j}" aria-pressed="false"><div>${T(k)}</div></button>`).join("")}</div>
  <textarea class="inp repnt" id="repnt" maxlength="200" rows="2" placeholder="${T("repNote")}"></textarea>
  <button class="bigbtn" data-act="qrepok" id="repok" disabled>${T("repSend")}</button><button class="bigbtn ghost" data-act="qrep">${T("back")}</button>`)}
function qRepOk(){const s=RQSEL;if(!s||s.why==null)return;const x=s.x,id=rqId(x),nt=String(($("#repnt")||{}).value||"").replace(/\s+/g," ").trim().slice(0,200);
  save.repDone=save.repDone||{};save.repDone[id]=1;persist();sheetX();RQSEL=null;
  repSend({ty:"q",ref:id,qt:rqText(x).slice(0,400),ok:rqAns(x).slice(0,150),opts:(x.q.o||[]).slice(0,4).map(o=>String(o).slice(0,150)),why:s.why,nt,lg:LG,md:(RQ.g&&RQ.g.mode)||""})}
/* las denuncias quedan en el teléfono hasta que se pueden subir (sin internet se mandan después) */
function repSend(r){save.repQ=(save.repQ||[]).concat([r]).slice(-30);persist();banner(T("repThanks"),"small good");
  if(online)repFlush();else if(ONLINE.enabled)loadDuel().catch(()=>{})}
function repFlush(){if(!online||!window.Duel||!Duel.report||repFlush.busy)return;const q=(save.repQ||[]).slice();if(!q.length)return;repFlush.busy=true;
  (async()=>{for(const r of q){try{await Duel.report(r)}catch(e){if(!String(e.code||e.message).includes("permission"))break}save.repQ=(save.repQ||[]).filter(x=>x!==r&&JSON.stringify(x)!==JSON.stringify(r));persist()}})().finally(()=>{repFlush.busy=false})}

/* ===== revisión de denuncias (solo administradores: su ID va en la colección admins de Firestore) =====
   Se abre tocando 5 veces la tarjeta "Tu ID" en Desafíos, o con ?denuncias en la web. */
let ADM={taps:0,t:0,l:null,tab:"q",all:false};
function admTap(){const n=Date.now();ADM.taps=n-ADM.t<1500?ADM.taps+1:1;ADM.t=n;if(ADM.taps>=5){ADM.taps=0;admOpen()}}
function admOpen(){if(!online||!window.Duel)return banner(T("hOffline"),"small bad");
  modal(`<h2>Denuncias</h2><p class="note">${T("loading")}</p>`);
  Duel.isAdmin().then(ok=>{if(!ok)return modal(`<h2>Denuncias</h2><p>Esta pantalla es solo para quien administra el juego.</p><p class="mut">Para habilitar este teléfono, en la consola de Firebase andá a Firestore, creá la colección <b>admins</b> y agregá un documento con este ID:</p><p class="admid">${esc(Duel.me)}</p><button class="bigbtn" data-act="admcopy">Copiar ID</button><button class="bigbtn ghost" data-act="close">${T("close")}</button>`);
    return Duel.reports().then(l=>{ADM.l=l;admDraw()})}).catch(e=>modal(`<h2>Denuncias</h2><p>${esc(e.message)}</p><button class="bigbtn ghost" data-act="close">${T("close")}</button>`))}
function admDraw(){const l=(ADM.l||[]).filter(r=>r.ty===ADM.tab&&(ADM.all||r.st==="new")),WHY=["Respuesta incorrecta","Más de una correcta","Desactualizada","Error de texto o traducción"];
  const fecha=t=>t?new Date(t).toLocaleString():"";let body="";
  if(ADM.tab==="q"){const g={};l.forEach(r=>{(g[r.ref]=g[r.ref]||[]).push(r)});
    body=Object.values(g).sort((a,b)=>b.length-a.length||b[0].t-a[0].t).map(rs=>{const r=rs[0];
      return `<div class="admit"><div class="admh"><b>${esc(r.ref)}</b><span class="pill">${rs.length} ${rs.length===1?"denuncia":"denuncias"}</span><small>${esc(r.lg||"")} · ${esc(r.md||"")}</small></div><p>${esc(r.qt||"")}</p>${r.ok?`<p class="admok">✓ ${esc(r.ok)}</p>`:""}${(r.opts||[]).length?`<small class="mut">${r.opts.map(esc).join(" · ")}</small>`:""}
      <ul>${rs.map(x=>`<li><b>${WHY[x.why]||"Otro"}</b>${x.nt?`: ${esc(x.nt)}`:""} <small>${fecha(x.t)}${x.st!=="new"?" · "+(x.st==="ok"?"resuelta":"descartada"):""}</small></li>`).join("")}</ul>
      ${rs.some(x=>x.st==="new")?`<div class="row2"><button class="bigbtn sm" data-act="admset" data-v="ok|${rs.map(x=>x.id).join(",")}">Resuelta</button><button class="bigbtn ghost sm" data-act="admset" data-v="no|${rs.map(x=>x.id).join(",")}">Descartar</button></div>`:""}</div>`}).join("")}
  else body=l.map(r=>`<div class="admit"><div class="admh"><b>${esc(r.nm||"…")}</b><small>${fecha(r.t)}</small></div><p>“${esc(r.k>=0?(D.chat||[])[r.k]||"":r.x||"")}”</p><small class="mut">Jugador ${esc(r.who||"")} · duelo ${esc(r.d||"")}</small>
    ${r.st==="new"?`<div class="row2"><button class="bigbtn sm" data-act="admset" data-v="ok|${r.id}">Resuelta</button><button class="bigbtn ghost sm" data-act="admset" data-v="no|${r.id}">Descartar</button></div>`:`<small> · ${r.st==="ok"?"resuelta":"descartada"}</small>`}</div>`).join("");
  const n=t=>(ADM.l||[]).filter(r=>r.ty===t&&r.st==="new").length;
  modal(`<h2>Denuncias</h2><div class="evtabs"><button class="chip" data-act="admtab" data-v="q" aria-pressed="${ADM.tab==="q"}">Preguntas (${n("q")})</button><button class="chip" data-act="admtab" data-v="chat" aria-pressed="${ADM.tab==="chat"}">Chat (${n("chat")})</button></div>
  <label class="admall"><input type="checkbox" data-act="admall" ${ADM.all?"checked":""}> Ver también las ya revisadas</label><div class="adml">${body||`<p class="note">No hay denuncias pendientes.</p>`}</div><button class="bigbtn ghost" data-act="close">${T("close")}</button>`)}
function admSet(v){const[st,ids]=v.split("|"),l=ids.split(",");Duel.reportSet(l,st).then(()=>{(ADM.l||[]).forEach(r=>{if(l.includes(r.id))r.st=st});admDraw()}).catch(e=>banner(e.message,"small bad"))}

/* ===== amigos y torneos entre amigos (Firebase, src/duel.js) ===== */
let friends=[],tourneys=[],frRes=null,TN=null,rivals=[];
function socialInit(){Duel.profile(save.name,save.fcode).then(r=>{if(r.code){save.fcode=r.code;persist()}socialRefresh()}).catch(()=>{});
  Duel.recentRivals().then(l=>{rivals=l;socialRefresh()}).catch(()=>{});frLink();
  Duel.watchFriends(l=>{friends=l;socialRefresh()});Duel.watchTourneys(l=>{tourneys=l;socialRefresh()});
  Duel.watchGroups(l=>{groups=l;socialRefresh();if(GT&&$("#grview"))grDraw()});Duel.myTeam().then(teamWatch).catch(()=>{})}
function socialRefresh(){const f=$("#frbox"),t=$("#tbox"),db=$("#duelbox");if(db)db.innerHTML=duelBox();if(f){const q=($("#frq")||{}).value||"",fo=document.activeElement&&document.activeElement.id==="frq";f.innerHTML=frBox();const i=$("#frq");if(i){i.value=q;if(fo)i.focus()}}if(t)t.innerHTML=tBox();const gb=$("#grbox"),tb=$("#tmbox");if(gb)gb.innerHTML=grBox();if(tb)tb.innerHTML=tmBox();weekPub()}
function frBox(){if(!online)return `<p class="note">${T("loading")}</p>`;
  const req=friends.filter(f=>!f.ok&&!f.mine),sent=friends.filter(f=>!f.ok&&f.mine),ok=friends.filter(f=>f.ok).sort((a,b)=>a.name.localeCompare(b.name));
  const av=n=>`<span class="frav">${esc((n||"?").slice(0,2).toUpperCase())}</span>`;
  return `<div class="card frid" data-act="adm"><div><small>${T("frMyId")}</small><b>${Duel.code||save.fcode||"……"}</b></div><button class="bigbtn ghost sm" data-act="frcopy">${T("frCopy")}</button></div>
  <button class="bigbtn wa" data-act="frwa">${T("frWa")}</button>
  <div class="frs"><input class="inp" id="frq" maxlength="14" placeholder="${T("frSearchPh")}" autocomplete="off"><button class="bigbtn sm" data-act="frsearch">${T("frSearch")}</button></div>
  <div id="frres">${frRes===null?"":frRes.length?`<div class="list">${frRes.map(r=>{const f=friends.find(x=>x.uid===r.uid);return `<div class="offer fr">${av(r.nick)}<div><b>${esc(r.nick)}</b><small>ID ${esc(r.code||"")}</small></div>${f?`<span class="pill">${T(f.ok?"frIsFriend":"frPending")}</span>`:`<button class="bigbtn sm" data-act="fradd" data-v="${r.uid}">${T("frAdd")}</button>`}</div>`}).join("")}</div>`:`<p class="note">${T("frNoRes")}</p>`}</div>
  ${frSugBox(av)}
  ${req.length?`<div class="sub">${T("frReq")}</div><div class="list">${req.map(f=>`<div class="offer fr">${av(f.name)}<div><b>${esc(f.name)}</b><small>${T("frWants")}</small></div><button class="bigbtn sm" data-act="fracc" data-v="${f.id}">${T("frAccept")}</button><button class="bigbtn ghost sm x" data-act="frno" data-v="${f.id}" aria-label="${T("frDecline")}">✕</button></div>`).join("")}</div>`:""}
  <div class="sub">${T("frList")} · ${ok.length}</div><div class="list">${ok.length?ok.map(f=>`<div class="offer fr">${av(f.name)}<div><b>${esc(f.name)}</b></div><button class="bigbtn sm" data-act="hchal" data-v="${f.uid}">⚔ ${T("hChalB")}</button><button class="bigbtn ghost sm x" data-act="frdel" data-v="${f.id}" aria-label="${T("frRemove")}">✕</button></div>`).join(""):`<p class="note">${T("frNone")}</p>`}
  ${sent.map(f=>`<div class="offer fr dim">${av(f.name)}<div><b>${esc(f.name)}</b><small>${T("frSentS")}</small></div><button class="bigbtn ghost sm x" data-act="frno" data-v="${f.id}" aria-label="${T("cancel")}">✕</button></div>`).join("")}</div>`}
/* sugerencias de a quién agregar: rivales de partidos en vivo y duelos, y los que jugaron torneos con tus amigos.
   No se leen los contactos del teléfono: solo gente con la que ya cruzaste en el juego. */
function frSug(){const me=Duel.me,known=new Set(friends.map(f=>f.uid).concat(me,save.frHide||[])),out=new Map();
  const add=(uid,name,why,w)=>{if(!uid||known.has(uid)||!name||name==="…")return;const c=out.get(uid);if(c){c.w+=w;return}out.set(uid,{uid,name,why,w})};
  rivals.forEach(r=>add(r.uid,r.name,T("frWhyLive"),3));
  duels.forEach(d=>{const o=(d.players||[]).find(u=>u!==me);if(o)add(o,(d.names||{})[o],T("frWhyDuel"),3)});
  tourneys.forEach(t=>{const h=(t.names||{})[t.host]||"…",fr=friends.some(f=>f.ok&&f.uid===t.host);(t.inv||[]).forEach(u=>add(u,(t.names||{})[u],u===t.host?T("frWhyTourney"):fr?T("frWhyFof",{n:h}):T("frWhyTourney"),2))});
  return [...out.values()].sort((a,b)=>b.w-a.w).slice(0,5)}
function frSugBox(av){const l=frSug();if(!l.length)return "";
  return `<div class="sub">${T("frSug")}</div><div class="list">${l.map(r=>`<div class="offer fr">${av(r.name)}<div><b>${esc(r.name)}</b><small>${esc(r.why)}</small></div><button class="bigbtn sm" data-act="frsugadd" data-v="${r.uid}">${T("frAdd")}</button><button class="bigbtn ghost sm x" data-act="frsughide" data-v="${r.uid}" aria-label="${T("frHide")}">✕</button></div>`).join("")}</div>`}
/* invitación por WhatsApp con tu ID; el link ?amigo=ID abre la app y ofrece agregarte */
function frWa(){const c=Duel.code||save.fcode;if(!c)return;const url=(ONLINE.shareUrl||`https://${ONLINE.firebase.projectId}.web.app/`)+"?amigo="+c;
  window.open("https://wa.me/?text="+encodeURIComponent(T("frWaText",{c,u:url})),"_blank")}
function frLink(){const c=new URLSearchParams(location.search).get("amigo");if(!c||save.frLinked===c)return;save.frLinked=c;persist();
  Duel.byCode(c).then(p=>{if(!p||friends.some(f=>f.uid===p.uid))return;frRes=[p];
    modal(`<span class="frav big">${esc(p.nick.slice(0,2).toUpperCase())}</span><h2>${T("frLinkT",{n:esc(p.nick)})}</h2><p class="mut">ID ${esc(p.code||"")}</p><button class="bigbtn gold" data-act="fraddm" data-v="${p.uid}">${T("frAdd")}</button><button class="bigbtn ghost" data-act="close">${T("cancel")}</button>`)}).catch(()=>{})}
/* ===== grupos de amigos (src/duel.js: groups) =====
   Un grupo tiene nombre, su tabla de la semana (estrellas de cada uno) y su chat. Sirve también para armar un torneo con un toque. */
let groups=[],GN=null,GT=null;
function grBox(){if(!online)return `<p class="note">${T("loading")}</p>`;const nf=friends.filter(f=>f.ok).length;
  return `<button class="bigbtn gold" data-act="grnew" ${nf?"":"disabled"}>${T("grNew")}</button>${nf?"":`<p class="note">${T("grNeedFr")}</p>`}
  <div class="list">${groups.slice().sort((a,b)=>((b.lc||{}).t||0)-((a.lc||{}).t||0)).map(g=>`<div class="offer gr" data-act="grview" data-v="${g.id}"><span class="frav grav">${esc(g.name.slice(0,2).toUpperCase())}</span><div><b>${esc(g.name)}</b><small>${T("grMembers",{n:g.members.length})}</small></div>${chatMode()!=="off"?`<button class="bigbtn ghost sm chatb" data-act="grchat" data-v="${g.id}" aria-label="${T("chatOpen")}">💬${chatNew(g)?`<i class="dot"></i>`:""}</button>`:""}</div>`).join("")}</div>
  ${groups.length?"":`<p class="note">${T("grNone")}</p>`}`}
/* elegir amigos: para crear un grupo o sumar gente a uno */
function grPick(title,sub,btn,act,skip){if(!GN)GN={sel:new Set(),name:""};const ok=friends.filter(f=>f.ok&&!(skip||[]).includes(f.uid)).sort((a,b)=>a.name.localeCompare(b.name));
  modal(`<h2>${title}</h2>${sub}<div class="sub">${T("grPick",{n:GN.sel.size})}</div><div class="list tfr">${ok.map(f=>`<button class="opt" data-act="grpf" data-v="${f.uid}" aria-pressed="${GN.sel.has(f.uid)}"><span class="frav">${esc(f.name.slice(0,2).toUpperCase())}</span><div>${esc(f.name)}</div><span class="ck">${GN.sel.has(f.uid)?"✓":""}</span></button>`).join("")||`<p class="note">${T("frNone")}</p>`}</div>
  <button class="bigbtn gold" data-act="${act}" ${GN.sel.size?"":"disabled"}>${btn}</button><button class="bigbtn ghost" data-act="close">${T("cancel")}</button>`);
  const i=$("#grname");if(i){i.value=GN.name;i.oninput=()=>{GN.name=i.value}}}
function grNew(){grPick(T("grNew"),`<p class="mut">${T("grNewP")}</p><input class="inp" id="grname" maxlength="24" placeholder="${T("grNamePh")}" autocomplete="off">`,T("grCreate"),"grcreate")}
function grAddOpen(id){const g=groups.find(x=>x.id===id);if(!g)return;GN.gid=id;grPick(T("grAdd"),`<p class="mut">${esc(g.name)} · ${T("grMembers",{n:g.members.length})}</p>`,T("grAdd"),"graddok",g.members)}
function grCreate(btn){const name=(GN.name||"").trim()||T("grNamePh"),fr=friends.filter(f=>f.ok&&GN.sel.has(f.uid)).map(f=>({uid:f.uid,name:f.name}));if(!fr.length)return;btn.disabled=true;
  Duel.groupCreate(name,save.name,fr).then(id=>{GN=null;closeModal();banner(T("grCreated",{n:name}),"small good");setTimeout(()=>grView(id),300)}).catch(e=>{btn.disabled=false;banner(T(e.message==="name"?"grBadName":"chatErr"),"small bad")})}
function grView(id){const g=groups.find(x=>x.id===id);if(!g)return;GT={id,rows:null};grDraw();
  Duel.profiles(g.members).then(l=>{if(!GT||GT.id!==id)return;const wk=String(weekKey());GT.rows=g.members.map(u=>{const p=l.find(x=>x.uid===u);return {u,name:(p&&p.nick)||(g.names||{})[u]||"…",s:u===Duel.me?save.weekStars:p&&p.wk===wk?p.ws|0:0}}).sort((a,b)=>b.s-a.s||a.name.localeCompare(b.name));grDraw()}).catch(()=>{})}
function grDraw(){if(!GT)return;const g=groups.find(x=>x.id===GT.id);if(!g)return closeModal();const own=g.owner===Duel.me,n=g.members.length;
  const rows=GT.rows?GT.rows.map((r,k)=>`<div class="trow ${r.u===Duel.me?"me":""}"><span>${k<3&&r.s?["🥇","🥈","🥉"][k]:k+1}</span><b>${esc(r.name)}${r.u===g.owner?` <small class="pill">${T("grOwner")}</small>`:""}</b><i>${r.s} ★</i>${own&&r.u!==Duel.me?`<button class="lnk x" data-act="grkick" data-v="${r.u}" aria-label="${T("tmKick")}">✕</button>`:"<small></small>"}</div>`).join(""):`<p class="note">${T("loading")}</p>`;
  modal(`<div id="grview"></div><span class="frav big grav">${esc(g.name.slice(0,2).toUpperCase())}</span><h2>${esc(g.name)}</h2><p class="mut">${T("grMembers",{n})}</p>
  <div class="sub">${T("grWeek")}</div><div class="ttable">${rows}</div>
  <div class="row2">${chatMode()!=="off"?`<button class="bigbtn" data-act="grchat" data-v="${g.id}">${T("grChat")}${chatNew(g)?` <i class="dot"></i>`:""}</button>`:""}<button class="bigbtn gold" data-act="grtour" data-v="${g.id}">${T("grTourney")}</button></div>
  <div class="row2"><button class="bigbtn ghost" data-act="gradd" data-v="${g.id}" ${n>=20?"disabled":""}>${T("grAdd")}</button>${own?`<button class="bigbtn ghost" data-act="grren" data-v="${g.id}">${T("grRename")}</button>`:""}</div>
  <button class="lnk" data-act="grleave" data-v="${g.id}">${T("grLeave")}</button><button class="bigbtn ghost" data-act="close">${T("back")}</button>`)}
function grChat(id){const g=groups.find(x=>x.id===id);if(g)chatRoom("groups",id,g.name,g.names)}
/* torneo del grupo: abre el armado de torneo con los integrantes que son tus amigos ya elegidos */
function grTour(id){const g=groups.find(x=>x.id===id);if(!g)return;TN={cup:0,sel:new Set(g.members.filter(u=>u!==Duel.me&&friends.some(f=>f.ok&&f.uid===u)).slice(0,7))};tNew()}

/* ===== equipos (src/duel.js: teams) =====
   Hasta 20 jugadores con capitán. El capitán arma el escudo combinando forma, borde, franjas, colores, símbolo y cinta.
   Los puntos del equipo son las estrellas de la semana de todos; hay ranking semanal. Un jugador está en un solo equipo. */
let team=null,teamUn=null,TE=null,TR=null;
function teamWatch(id){if(teamUn){teamUn();teamUn=null}team=null;if(!id){socialRefresh();return}
  Duel.watchTeam(id,d=>{if(d&&!d.members.includes(Duel.me))d=null;team=d;if(!d&&teamUn){teamUn();teamUn=null}weekPub(true);socialRefresh();if($("#tmview"))tmView()}).then(un=>{teamUn=un})}
/* publica las estrellas de la semana (perfil público y puntos del equipo) cuando cambian */
function weekPub(force){if(!online||!window.Duel||!Duel.pubWeek)return;const k=weekKey()+":"+save.weekStars+":"+(team?team.id:"");if(!force&&weekPub.k===k)return;weekPub.k=k;
  Duel.pubWeek(weekKey(),save.weekStars).catch(()=>{});if(team)Duel.teamScore(team.id,weekKey(),save.weekStars).catch(()=>{})}
const tmPts=t=>t&&t.wk===String(weekKey())?t.ws|0:0;
function tmBox(){if(!online)return `<p class="note">${T("loading")}</p>`;
  if(team)return `<div class="offer tm" data-act="tmview">${crestSVG(team.crest,team.name,"crs")}<div><b>${esc(team.name)}</b><small>${T("tmPts",{n:tmPts(team)})} · ${team.members.length}/20</small>${team.cap===Duel.me?`<small class="won">${T("tmCap")}${Object.keys(team.req||{}).length?` · ${T("tmReqN",{n:Object.keys(team.req).length})}`:""}</small>`:""}</div>${chatMode()!=="off"?`<button class="bigbtn ghost sm chatb" data-act="tmchat" aria-label="${T("chatOpen")}">💬${chatNew(team)?`<i class="dot"></i>`:""}</button>`:""}</div>
    <button class="bigbtn ghost" data-act="tmrank">${T("tmRank")}</button>`;
  return `<p class="note">${T("tmNone")}</p><div class="row2"><button class="bigbtn gold" data-act="tmnew">${T("tmNew")}</button><button class="bigbtn ghost" data-act="tmrank">${T("tmRank")}</button></div>`}
function tmView(){const t=team;if(!t)return closeModal();const cap=t.cap===Duel.me,wk=String(weekKey()),sc=t.sc||{},req=Object.entries(t.req||{});
  const rows=t.members.map(u=>({u,name:(t.names||{})[u]||"…",s:sc[u]&&sc[u].w===wk?sc[u].s|0:0})).sort((a,b)=>b.s-a.s||a.name.localeCompare(b.name))
    .map((r,k)=>`<div class="trow ${r.u===Duel.me?"me":""}"><span>${k+1}</span><b>${esc(r.name)}${r.u===t.cap?` <small class="pill">🎖 ${T("tmCap")}</small>`:""}</b><i>${r.s} ★</i>${cap&&r.u!==Duel.me?`<span class="tmact"><button class="lnk" data-act="tmcapq" data-v="${r.u}" aria-label="${T("tmMakeCap")}" title="${T("tmMakeCap")}">🎖</button><button class="lnk x" data-act="tmkickq" data-v="${r.u}" aria-label="${T("tmKick")}">✕</button></span>`:"<small></small>"}</div>`).join("");
  modal(`<div id="tmview"></div><div class="crbig">${crestSVG(t.crest,t.name)}</div><h2>${esc(t.name)}</h2><p class="mut">${T("tmPts",{n:tmPts(t)})} · ${t.members.length}/20 · ${T(t.open?"tmOpenL":"tmClosedL")}</p>
  ${cap&&req.length?`<div class="sub">${T("tmReq")}</div><div class="list">${req.map(([u,n])=>`<div class="offer fr"><span class="frav">${esc(String(n).slice(0,2).toUpperCase())}</span><div><b>${esc(n)}</b></div><button class="bigbtn sm" data-act="tmacc" data-v="${u}">${T("frAccept")}</button><button class="bigbtn ghost sm x" data-act="tmdec" data-v="${u}" aria-label="${T("frDecline")}">✕</button></div>`).join("")}</div>`:""}
  <div class="sub">${T("grWeek")}</div><div class="ttable">${rows}</div>
  <div class="row2">${chatMode()!=="off"?`<button class="bigbtn" data-act="tmchat">${T("grChat")}</button>`:""}<button class="bigbtn ghost" data-act="tmrank">${T("tmRank")}</button></div>
  ${cap?`<div class="row2"><button class="bigbtn gold" data-act="tmedit">${T("tmEdit")}</button><button class="bigbtn ghost" data-act="tmopen">${T(t.open?"tmMakeClosed":"tmMakeOpen")}</button></div>`:""}
  <button class="lnk" data-act="tmleaveq">${T("tmLeave")}</button><button class="bigbtn ghost" data-act="close">${T("back")}</button>`)}
function tmConfirm(msg,act,v,yes){modal(`<h2>${msg}</h2><button class="bigbtn" data-act="${act}" data-v="${v||""}">${yes}</button><button class="bigbtn ghost" data-act="tmview">${T("cancel")}</button>`)}
/* ranking de la semana y buscador; tocando un equipo se ve su escudo y se puede entrar o pedir entrar */
function tmRank(){TR={l:null,res:null};tmRankDraw();Duel.teamRank(weekKey()).then(l=>{if(TR){TR.l=l;tmRankDraw()}}).catch(()=>{if(TR){TR.l=[];tmRankDraw()}})}
const tmRow=(t,k)=>`<div class="offer tm ${team&&team.id===t.id?"me":""}" data-act="tmpeek" data-v="${t.id}">${k!=null?`<span class="tmk">${k<3?["🥇","🥈","🥉"][k]:k+1}</span>`:""}${crestSVG(t.crest,t.name,"crs")}<div><b>${esc(t.name)}</b><small>${(t.members||[]).length}/20 · ${T(t.open?"tmOpenL":"tmClosedL")}</small></div><b class="tmws">${tmPts(t)} ★</b></div>`;
function tmRankDraw(){if(!TR)return;const q=($("#tmq")||{}).value||"";
  modal(`<h2>${T("tmRank")}</h2><p class="mut">${T("tmRankP")}</p>
  <div class="frs"><input class="inp" id="tmq" maxlength="20" placeholder="${T("tmSearchPh")}" autocomplete="off"><button class="bigbtn sm" data-act="tmsearch">${T("frSearch")}</button></div>
  ${TR.res?`<div class="list">${TR.res.map(t=>tmRow(t)).join("")||`<p class="note">${T("tmNoRes")}</p>`}</div>`:""}
  <div class="sub">${T("tmWeekT")}</div><div class="list">${TR.l===null?`<p class="note">${T("loading")}</p>`:TR.l.map((t,k)=>tmRow(t,k)).join("")||`<p class="note">${T("tmRankNone")}</p>`}</div>
  <button class="bigbtn ghost" data-act="close">${T("back")}</button>`);const i=$("#tmq");if(i)i.value=q}
function tmPeek(id){Duel.teamGet(id).then(t=>{if(!t)return;const mine=team&&team.id===id;if(mine)return tmView();const asked=!!(t.req||{})[Duel.me],full=t.members.length>=20;
  modal(`<div class="crbig">${crestSVG(t.crest,t.name)}</div><h2>${esc(t.name)}</h2><p class="mut">${T("tmPts",{n:tmPts(t)})} · ${t.members.length}/20 · ${T(t.open?"tmOpenL":"tmClosedL")}</p>
  <div class="ttable">${t.members.map(u=>`<div class="trow"><span>·</span><b>${esc((t.names||{})[u]||"…")}${u===t.cap?` <small class="pill">🎖 ${T("tmCap")}</small>`:""}</b><i></i><small></small></div>`).join("")}</div>
  ${team?`<p class="note">${T("tmAlready")}</p>`:full?`<p class="note">${T("tmFull")}</p>`:asked?`<p class="note">${T("tmAsked",{n:esc(t.name)})}</p>`:`<button class="bigbtn gold" data-act="tmjoin" data-v="${id}">${T(t.open?"tmJoin":"tmAsk")}</button>`}
  <button class="bigbtn ghost" data-act="tmrank">${T("back")}</button>`)}).catch(()=>{})}
function tmJoin(id,btn){btn.disabled=true;Duel.teamJoin(id,save.name).then(r=>{if(r==="in"){teamWatch(id);closeModal();banner(T("tmJoined"),"small good")}else{banner(T("tmAskedS"),"small");tmPeek(id)}})
  .catch(e=>{btn.disabled=false;banner(T(e.message==="full"?"tmFull":"chatErr"),"small bad")})}

/* ===== escudo: forma, borde, franjas, 3 colores, símbolo y cinta con el nombre =====
   Piezas low poly hechas en Gemini (arte-gemini/escudos), recortadas en www/img/escudo:
   s0-s8 formas en grises (se tiñen con el color de fondo), bg/bs bordes dorado y plateado (misma caja que su forma),
   y0-y15 símbolos y r0-r5 cintas (se tiñen con el color de la cinta). [ancho, alto] de cada pieza en CR_SZ. */
const CR_COL=["#d32f2f","#c2185b","#7b1fa2","#303f9f","#1976d2","#4fc3f7","#00897b","#2e7d32","#9ccc65","#fdd835","#fb8c00","#6d4c41","#b9c2cb","#212121","#ffffff","#0d1b3d"];
const CR_SZ={"s":[[221,249],[254,253],[268,234],[249,284],[222,260],[246,246],[227,257],[209,266],[245,246]],"y":[[222,221],[271,151],[240,232],[137,230],[222,255],[294,220],[214,255],[245,243],[256,254],[283,177],[247,205],[182,246],[246,228],[161,235],[194,250],[254,158]],"r":[[654,125],[660,158],[660,174],[655,105],[656,146],[654,125]]};
const CR_SH=CR_SZ.s,CR_SY=CR_SZ.y.concat([null]),CR_RB=[null].concat(CR_SZ.r),CR_BD=[null,"bg","bs","bs"];
const CR_PT=["","M16 0h13v124h-13zM43.5 0h13v124h-13zM71 0h13v124h-13z","M0 42h100v26h-100z","M-10 96L96 -10L110 4L4 110z","M50 0h50v124h-50z","M50 0h50v58h-50zM0 58h50v66h-50z","M0 38L50 72L100 38V60L50 94L0 60z"];
const CR_RBY=[.42,.4,.5,.5,.52,.5];
const CR_DEF={s:0,b:1,y:4,r:1,p:1,c1:3,c2:9,c3:14,c4:12};
let crN=0;
const lum=h=>{const n=parseInt(h.slice(1),16);return (0.299*(n>>16)+0.587*(n>>8&255)+0.114*(n&255))/255};
const crFit=(sz,mw,mh)=>{const k=Math.min(mw/sz[0],mh/sz[1]);return [sz[0]*k,sz[1]*k]};
function crestSVG(c,name,cls){c={...CR_DEF,...(c||{})};const k="cr"+(++crN),I="img/escudo/",nm=String(name||"").toUpperCase().slice(0,20);
  const c1=CR_COL[c.c1]||CR_COL[3],c2=CR_COL[c.c2]||CR_COL[9],c3=CR_COL[c.c3]||CR_COL[14],s=Math.min(8,c.s|0),rb=nm?CR_RB[c.r]:null;
  const [sw,shh]=crFit(CR_SH[s],86,rb?100:112),sx=50-sw/2,sy=2,img=(f,x,y,w,h,ex)=>`<image href="${I}${f}.webp" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" ${ex||""}/>`;
  const tint=(id,col)=>`<filter id="${id}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feFlood flood-color="${col}"/><feComposite in2="SourceAlpha" operator="in"/><feBlend in2="SourceGraphic" mode="multiply"/></filter>`;
  let out=`<svg class="crest ${cls||""}" viewBox="0 0 100 124" role="img" aria-label="${esc(name||"")}"><defs><mask id="${k}m" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="124">${img("s"+s,sx,sy,sw,shh)}</mask>${tint(k+"b","#d08a4a")}${tint(k+"r",c3)}${tint(k+"y",CR_COL[c.c4]||CR_COL[12])}</defs>
  <g style="isolation:isolate"><g mask="url(#${k}m)"><rect width="100" height="124" fill="${c1}"/>${CR_PT[c.p]?`<path d="${CR_PT[c.p]}" fill="${c2}"/>`:""}</g>${img("s"+s,sx,sy,sw,shh,`style="mix-blend-mode:multiply"`)}</g>`;
  if(CR_BD[c.b])out+=img(CR_BD[c.b]+s,sx,sy,sw,shh,c.b===3?`filter="url(#${k}b)"`:"");
  const y=CR_SY[c.y];if(y){const [w,h]=crFit(y,sw*.5,shh*.42);out+=`<g class="crsy">${img("y"+c.y,50-w/2,sy+shh*(rb?.44:.5)-h/2,w,h,`filter="url(#${k}y)"`)}</g>`}
  if(rb){const [w,h]=crFit(rb,96,40),ry=124-h-1;out+=img("r"+(c.r-1),50-w/2,ry,w,h,`filter="url(#${k}r)"`);
    const ty=ry+h*CR_RBY[c.r-1],fs=Math.min(h*.36,10);
    out+=`<text x="50" y="${ty.toFixed(1)}" font-size="${fs.toFixed(1)}"${nm.length>8?` textLength="${Math.min(w*.62,nm.length*fs*.62).toFixed(1)}" lengthAdjust="spacingAndGlyphs"`:""} font-weight="800" text-anchor="middle" dominant-baseline="central" fill="${lum(c3)>.6?"#14202e":"#fff"}" font-family="Lilita One,Montserrat,sans-serif" letter-spacing="${/[\u0600-\u06FF]/.test(nm)?0:.4}">${esc(nm)}</text>`}
  return out+`</svg>`}
/* editor del escudo (capitán al crear o editar).
   Entra entero en la pantalla: arriba el escudo, abajo las pestañas con arte y las opciones con su propio scroll.
   Al tocar una opción no se vuelve a armar la ventana (eso la hacía parpadear): se cambia solo el escudo grande y la marca. */
function crEdit(newTeam){const t=team;TE={tab:"s",nw:!!newTeam,name:newTeam?"":t.name,open:newTeam?true:!!t.open,crest:{...CR_DEF,...(newTeam?{}:t.crest)}};crDraw(true)}
const CR_TABS=[["s","crShape"],["b","crBorder"],["p","crStripes"],["col","crColors"],["y","crSymbol"],["r","crRibbon"]];
const CR_TIC={s:`<img src="img/escudo/s0.webp" alt="">`,b:`<img src="img/escudo/bg0.webp" alt="">`,y:`<img src="img/escudo/y4.webp" alt="">`,r:`<img src="img/escudo/r0.webp" alt="" class="w">`,
  p:`<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" fill="#1e5bd6"/><path d="M7.5 3h3v18h-3zM13.5 3h3v18h-3z" fill="#ffd54f"/><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="#fff" stroke-width="1.6"/></svg>`,
  col:`<svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="5" fill="#e53935"/><circle cx="16" cy="8" r="5" fill="#fdd835"/><circle cx="8" cy="16" r="5" fill="#1e88e5"/><circle cx="16" cy="16" r="5" fill="#43a047"/><g fill="none" stroke="#fff" stroke-width="1.2"><circle cx="8" cy="8" r="5"/><circle cx="16" cy="8" r="5"/><circle cx="8" cy="16" r="5"/><circle cx="16" cy="16" r="5"/></g></svg>`};
/* "Abierto: entra cualquiera" -> rótulo corto "Abierto" y aclaración "entra cualquiera" */
const crPriv=k=>{const s=T(k),i=s.indexOf(":");return i<0?[s,""]:[s.slice(0,i).trim(),s.slice(i+1).trim()]};
function crOpts(){const c=TE.crest,tb=TE.tab;
  if(tb==="col")return [["c1","crC1"],["c2","crC2"],["c4","crC4"],["c3","crC3"]].map(([key,l])=>`<div class="sub">${T(l)}</div><div class="crcols">${CR_COL.map((h,i)=>`<button class="crcol" style="background:${h}" data-act="crset" data-v="${key}:${i}" aria-pressed="${c[key]===i}" aria-label="${h}"></button>`).join("")}</div>`).join("");
  const n={s:CR_SH.length,b:CR_BD.length,p:CR_PT.length,y:CR_SY.length,r:CR_RB.length}[tb];
  return `<div class="cropts">${[...Array(n)].map((_,i)=>`<button class="crop" data-act="crset" data-v="${tb}:${i}" aria-pressed="${c[tb]===i}">${crestSVG({...c,[tb]:i},TE.name||T("tmNamePh"),"crs")}</button>`).join("")}</div>`}
/* cambia el contenido de una caja cuando sus imágenes ya están listas, así no queda un cuadro vacío por un instante */
function crSwap(el,html){if(!el)return;const tmp=document.createElement("div");tmp.innerHTML=html;
  const srcs=[...new Set([...tmp.querySelectorAll("image,img")].map(x=>x.getAttribute("href")||x.getAttribute("src")))];
  const tk=el._tk=(el._tk||0)+1;
  Promise.all(srcs.map(u=>{const im=new Image();im.src=u;return (im.decode?im.decode():Promise.resolve()).catch(()=>{})})).then(()=>{if(el._tk===tk&&el.isConnected)el.replaceChildren(...tmp.childNodes)})}
function crDraw(full){if(!TE)return;const c=TE.crest,tb=TE.tab,nm=TE.name||T("tmNamePh"),box=document.querySelector(".modal.crm");
  if(box&&!full){
    crSwap(box.querySelector(".crbig"),crestSVG(c,nm));
    box.querySelectorAll(".crtb").forEach(b=>b.setAttribute("aria-pressed",b.dataset.v===tb));
    box.querySelectorAll("[data-act=crop]").forEach(b=>b.setAttribute("aria-pressed",(b.dataset.v==="1")===TE.open));
    const h=box.querySelector(".crhint");if(h)h.textContent=crPriv(TE.open?"tmOpen":"tmClosed")[1];
    const o=box.querySelector(".crbody");
    if(o.dataset.tab!==tb){o.dataset.tab=tb;crSwap(o,crOpts());o.scrollTop=0}
    else o.querySelectorAll("[data-act=crset]").forEach(b=>{const[k,i]=b.dataset.v.split(":");b.setAttribute("aria-pressed",c[k]===+i)});
    return}
  modal(`<div class="cred"><h2>${T(TE.nw?"tmNew":"tmEdit")}</h2>${TE.nw?`<p class="mut crp">${T("tmNewP")}</p>`:""}
  <div class="crhead ${TE.nw?"":"solo"}"><div class="crbig">${crestSVG(c,nm)}</div>
  ${TE.nw?`<div class="crside"><input class="inp" id="tmname" maxlength="20" placeholder="${T("tmNamePh")}" autocomplete="off"><div class="crpv">${[["1","tmOpen"],["0","tmClosed"]].map(([v,k])=>`<button data-act="crop" data-v="${v}" aria-pressed="${(v==="1")===TE.open}">${esc(crPriv(k)[0])}</button>`).join("")}</div><small class="crhint">${esc(crPriv(TE.open?"tmOpen":"tmClosed")[1])}</small></div>`:""}</div>
  <div class="crtabs">${CR_TABS.map(([k,l])=>`<button class="crtb t-${k}" data-act="crtab" data-v="${k}" aria-pressed="${tb===k}"><i>${CR_TIC[k]}</i><span>${T(l)}</span></button>`).join("")}</div>
  <div class="crbody" data-tab="${tb}">${crOpts()}</div>
  <div class="brow"><button class="bigbtn ghost" data-act="${TE.nw?"close":"tmview"}">${T("cancel")}</button><button class="bigbtn gold" data-act="crsave">${T(TE.nw?"tmCreate":"tmSave")}</button></div></div>`);
  document.querySelector(".modal")?.classList.add("crm");
  const i=$("#tmname");if(i){i.value=TE.name;i.oninput=()=>{TE.name=i.value;const b=document.querySelector(".crbig");if(b)b.innerHTML=crestSVG(TE.crest,TE.name||T("tmNamePh"))}}}
function crSave(btn){if(!TE)return;btn.disabled=true;const e=TE;
  if(e.nw){const nm=(e.name||"").trim();if(nm.length<2){btn.disabled=false;return banner(T("tmNameShort"),"small bad")}
    Duel.teamCreate(nm,save.name,e.crest,e.open).then(id=>{TE=null;teamWatch(id);closeModal();banner(T("tmCreated",{n:nm}),"small good")}).catch(x=>{btn.disabled=false;banner(T(x.message==="name"?"grBadName":"chatErr"),"small bad")});return}
  Duel.teamEdit(team.id,{crest:e.crest}).then(()=>{TE=null;tmView()}).catch(()=>{btn.disabled=false;banner(T("chatErr"),"small bad")})}
/* estado de un torneo de amigos: posiciones, si terminó y el premio de cada uno */
function tState(t){const res=t.res||{},played=Object.keys(res),done=played.length>=t.inv.length||Date.now()>t.ends;
  const pts=r=>r.us!=null?(r.us-r.them)*100+r.us:r.ok,rank=played.map(u=>({u,...res[u]})).sort((a,b)=>pts(b)-pts(a)||a.ms-b.ms),my=rank.findIndex(r=>r.u===Duel.me);
  const n=played.length,prize=!done||my<0?0:n<2?t.fee:my<3?Math.round(t.fee*n*CUP_SPLIT[my]):0;
  return {done,played:n,rank,my,prize,mine:!!res[Duel.me],claimed:!!(save.tcl||{})[t.id]}}
function tBox(){if(!online)return `<p class="note">${T("loading")}</p>`;const nf=friends.filter(f=>f.ok).length;
  return `<button class="bigbtn gold" data-act="tnew" ${nf?"":"disabled"}>${T("tNew")}</button>${nf?"":`<p class="note">${T("tNeedFriends")}</p>`}
  <div class="list">${tourneys.map(t=>{const s=tState(t),act=!s.done&&!s.mine?`<button class="bigbtn gold sm" data-act="tplay" data-v="${t.id}">${T("play")}</button>`:s.done&&s.prize&&!s.claimed?`<button class="bigbtn gold sm" data-act="tclaim" data-v="${t.id}">${IC("moneda")}+${s.prize}</button>`:"";
    const st=s.done?(s.my>=0?(s.played<2?T("tRefund"):T("tPlace",{n:s.my+1})):T("tOver")):s.mine?T("tWaiting",{n:t.inv.length-s.played}):T("tLeft",{h:Math.max(1,Math.ceil((t.ends-Date.now())/3600000))});
    return `<div class="offer cup tr" data-act="tview" data-v="${t.id}"><img class="cupimg" src="${cupImg(t.cup)}" alt=""><div><b>${esc(T("tOf",{n:(t.names||{})[t.host]||"…"}))}</b><small>${T("cupEntry")}: ${IC("moneda")}${t.fee} · ${s.played}/${t.inv.length}</small><small class="${s.done?"won":""}">${st}</small></div>${act}</div>`}).join("")}</div>`}
function tView(id){const t=tourneys.find(x=>x.id===id);if(!t)return;const s=tState(t),n=t.qids.length;
  const rows=s.rank.map((r,k)=>`<div class="trow ${r.u===Duel.me?"me":""}"><span>${k<3&&s.played>1?["🥇","🥈","🥉"][k]:k+1}</span><b>${esc((t.names||{})[r.u]||"…")}</b><i>${r.us!=null?`${r.us}-${r.them}`:`${r.ok}/${n}`}</i><small>${Math.round(r.ms/1000)} s</small></div>`).join("")
    +t.inv.filter(u=>!(t.res||{})[u]).map(u=>`<div class="trow dim"><span>·</span><b>${esc((t.names||{})[u]||"…")}</b><i>${T(s.done?"tDidnt":"tNotYet")}</i><small></small></div>`).join("");
  const pool=t.fee*Math.max(s.played,2);
  modal(`<img class="cupbig" src="${cupImg(t.cup)}" alt=""><h2>${esc(T("tOf",{n:(t.names||{})[t.host]||"…"}))}</h2><p class="mut">${T("tRules",{n})}</p>
  <div class="prz"><div><span>🥇</span><b>${IC("moneda")}${Math.round(pool*CUP_SPLIT[0])}</b></div><div><span>🥈</span><b>${IC("moneda")}${Math.round(pool*CUP_SPLIT[1])}</b></div><div><span>🥉</span><b>${IC("moneda")}${Math.round(pool*CUP_SPLIT[2])}</b></div></div>
  <div class="ttable">${rows}</div>${!s.done&&!s.mine?`<button class="bigbtn gold" data-act="tplay" data-v="${t.id}">${T("cupPay")} ${IC("moneda")}${t.fee}</button>`:""}${s.done&&s.prize&&!s.claimed?`<button class="bigbtn gold" data-act="tclaim" data-v="${t.id}">${T("tClaim")} ${IC("moneda")}${s.prize}</button>`:""}<button class="bigbtn ghost" data-act="close">${T("back")}</button>`)}
function tNew(){if(!TN)TN={cup:0,sel:new Set()};const ok=friends.filter(f=>f.ok).sort((a,b)=>a.name.localeCompare(b.name));
  modal(`<h2>${T("tNew")}</h2><p class="mut">${T("tNewP")}</p><div class="sub">${T("tPickCup")}</div><div class="tcups">${CUPS.map((c,i)=>`<button class="tcup" data-act="tncup" data-v="${i}" aria-pressed="${TN.cup===i}"><img src="${cupImg(i)}" alt=""><small>${esc(cupName(i))}</small><b>${IC("moneda")}${c.fee}</b></button>`).join("")}</div>
  <div class="sub">${T("tPickFr",{n:TN.sel.size})}</div><div class="list tfr">${ok.map(f=>`<button class="opt" data-act="tnf" data-v="${f.uid}" aria-pressed="${TN.sel.has(f.uid)}"><span class="frav">${esc(f.name.slice(0,2).toUpperCase())}</span><div>${esc(f.name)}</div><span class="ck">${TN.sel.has(f.uid)?"✓":""}</span></button>`).join("")}</div>
  <button class="bigbtn gold" data-act="tncreate" ${TN.sel.size?"":"disabled"}>${T("tCreate")}</button><button class="bigbtn ghost" data-act="close">${T("cancel")}</button>`)}
function tCreate(btn){const c=CUPS[TN.cup],fr=friends.filter(f=>f.ok&&TN.sel.has(f.uid)).map(f=>({uid:f.uid,name:f.name}));if(!fr.length)return;btn.disabled=true;
  const qids=shuffle(GENERAL.filter(q=>c.d.includes(q.d))).slice(0,10).map(q=>q.id);
  Duel.createTourney({cup:TN.cup,fee:c.fee,qids,friends:fr,nick:save.name}).then(()=>{TN=null;closeModal();banner(T("tCreated"))}).catch(e=>{btn.disabled=false;banner(e.message,"small bad")})}
function tPlay(id){const t=tourneys.find(x=>x.id===id);if(!t||tState(t).mine)return;if(save.coins<t.fee)return needCoins();
  save.coins-=t.fee;save.tpaid=save.tpaid||{};save.tpaid[id]=1;persist();sfx("coin");closeModal();
  const t0=Date.now(),c=CUPS[t.cup]||CUPS[0];h2hStart({opp:botOpp(botName(hHash(id)),c.acc,id),seed:id,tag:T("tOf",{n:(t.names||{})[t.host]||"…"}),boost:c.d[3]>=3?1:0,onEnd:r=>tDone({tid:id,t0,us:r.us,them:r.them},r.quit)});G.tid=id;G.ft=true}
function tDone(g,quit){G=null;clearInterval(tick);const ms=Date.now()-g.t0+(quit?600000:0);
  Duel.tourneyResult(g.tid,{us:g.us,them:quit?g.us+3:g.them,ms}).then(()=>{if(quit){tab="desafios";return render()}modal(`<h2>${T("tPlayed")}</h2><div class="fscore">${g.us} – ${g.them}</div><p>${T("tPlayedP")}</p><button class="bigbtn" data-act="tviewc" data-v="${g.tid}">${T("tTable")}</button><button class="bigbtn ghost" data-act="closerender">${T("back")}</button>${repBtn()}`)})
  .catch(e=>modal(`<p>${esc(e.message)}</p><button class="bigbtn" data-act="closerender">${T("back")}</button>`))}

/* ===== sedes (estilo Pool): 12 sedes con entrada y premio. Alternan trivia y Modo DT, y se juegan 1 vs 1 o de a 4 (semifinal y final).
   La casa se queda con el 10 %: el 1 vs 1 paga 1,8 veces la entrada y el de a 4 paga 3,6 veces, solo al campeón.
   Una sede se abre al ganar un partido en la anterior. Los rivales salen de sedeOpp: hoy son bots; para jugar contra personas
   alcanza con devolver ahí un rival en vivo (como liveOpp en los duelos) en lugar del bot. */
const SEDES=[["potrero",0,50],["uruguay",1930,100],["brasil",1950,250],["inglaterra",1966,500],["argentina",1978,1000],["mexico",1986,1500],["italia",1990,2500],["francia",1998,4000],["japon",2002,6000],["alemania",2006,8000],["catar",2022,12000],["eeuu",2026,20000]];
const SEDE_HOUSE=.10,sedeDT=i=>i%2===1,sedePrize=(i,n)=>Math.round(SEDES[i][2]*n*(1-SEDE_HOUSE)),sedeAcc=i=>Math.min(.78,.45+i*.03),
  sedeZ=i=>Math.min(ZS.length-1,Math.floor(i/2)),sedeImg=i=>`img/sedes/${SEDES[i][0]}.webp`,sedeName=i=>(L.sedes||[])[i]||SEDES[i][0],
  sedeTitle=i=>SEDES[i][1]?`${SEDES[i][1]} · ${sedeName(i)}`:sedeName(i),fmtN=n=>n.toLocaleString(LOC);
save.sede=save.sede||{at:0,won:{}};save.sede.won=save.sede.won||{};
const sedeOpen=i=>i===0||(save.sede.won[i-1]||0)>0;
const sedeOpp=(name,acc)=>botOpp(name,acc);
let SEDE=null;
function sedesView(){return `${topbar()}<div class="sdh"><h1>${T("sedesT")}</h1><p>${T("sedesP")}</p></div>
  <div class="sdc" id="sdc">${SEDES.map((s,i)=>{const op=sedeOpen(i);return `<div class="sdk ${op?"":"lock"}" data-i="${i}"><div class="sdi" style="background-image:url(${sedeImg(i)})"></div>${frm()}<span class="sdn">${T("sedeN",{n:i+1,t:SEDES.length})}</span>
    <div class="sdb"><span class="sdt ${sedeDT(i)?"dt":""}">${sedeDT(i)?T("navDT"):T("sedeTrivia")}</span>${s[1]?`<b class="sdy">${s[1]}</b>`:""}<h2>${esc(sedeName(i))}</h2>
    <div class="sdm"><div><small>${T("cupEntry")}</small><b>${IC("moneda")}${fmtN(s[2])}</b></div><div><small>${T("sedePrize1")}</small><b class="g">${IC("moneda")}${fmtN(sedePrize(i,2))}</b></div></div></div>
    ${op?"":`<div class="sdl"><span>🔒</span><small>${T("sedeLock",{s:esc(sedeName(i-1))})}</small></div>`}</div>`}).join("")}</div>
  <div class="sdbtns"><button class="sdg g" data-act="sedego" data-v="2" id="sd2"></button><button class="sdg y" data-act="sedego" data-v="4" id="sd4"></button></div>
  <div class="sddots">${SEDES.map(()=>`<i></i>`).join("")}</div>`}
const sedeCur=()=>+(($("#sdc")||{}).dataset?.cur||0);
function sedeInit(){const c=$("#sdc");if(!c)return;const cards=[...c.querySelectorAll(".sdk")],dots=[...document.querySelectorAll(".sddots i")];
  const center=k=>k.offsetLeft-(c.clientWidth-k.offsetWidth)/2;
  const sync=()=>{const mid=c.scrollLeft+c.clientWidth/2;let best=0,bd=1e9;cards.forEach((k,i)=>{const d=Math.abs(k.offsetLeft+k.offsetWidth/2-mid);if(d<bd){bd=d;best=i}});
    if(c.dataset.cur===String(best))return;c.dataset.cur=best;save.sede.at=best;cards.forEach((k,i)=>k.classList.toggle("on",i===best));dots.forEach((d,i)=>d.classList.toggle("on",i===best));
    const op=sedeOpen(best);[2,4].forEach(n=>{const b=$("#sd"+n);b.disabled=!op;b.innerHTML=`<b>${n===2?T("sede1v1"):T("sede4")}</b><small>${T("sedePrizeS",{n:fmtN(sedePrize(best,n))})}</small>`})};
  c.scrollLeft=center(cards[Math.min(save.sede.at||0,cards.length-1)]);sync();
  c.addEventListener("scroll",()=>requestAnimationFrame(sync),{passive:true});
  cards.forEach((k,i)=>k.addEventListener("click",()=>{if(c.dataset.cur!==String(i))c.scrollTo({left:center(k),behavior:save.a11y.calm?"auto":"smooth"})}))}
function sedeGo(i,n){if(!sedeOpen(i))return;const fee=SEDES[i][2];if(save.coins<fee)return needCoins();save.coins-=fee;save.sede.at=i;persist();sfx("coin");closeModal();
  const base=Math.floor(Math.random()*1e6);SEDE={i,n,round:0,seed:base,opps:[0,1].map(k=>botName(base+k*7919))};sedeSearch()}
/* espera de rivales: la camiseta de cada rival va cambiando de color, cada vez más lento, hasta que queda la que eligió.
   Hoy los rivales son bots y la camiseta sale al azar; con rivales en vivo, alcanza con poner en S.kits la camiseta equipada de cada uno. */
let sdTimers=[];
const sdStop=()=>{sdTimers.forEach(clearTimeout);sdTimers=[]};
function sedeSearch(){const S=SEDE;if(!S)return;sdStop();const i=S.i,mine=eqItem("kit"),pool=shuffle(COS.kit.filter(k=>k[0]!==mine[0])),rn=S.n===4?3:1;
  const names=S.n===4?[S.opps[0],S.opps[1],botName(S.seed+2*7919)]:[S.opps[0]];S.kits=pool.slice(0,rn);
  pool.forEach(k=>{const im=new Image();im.src=`img/camisetas/${k[0]}.webp`});
  const slot=(k,nm,cls)=>`<div class="rw ${cls}"><div class="rwk">${shirt(k,64)}</div><b>${nm}</b></div>`;
  modal(`<div class="sdmini" style="background-image:url(${sedeImg(i)})"></div><div class="tag">${esc(sedeTitle(i))} · ${sedeDT(i)?T("navDT"):T("sedeTrivia")}</div>
    <h2 id="rwh">${T("sedeSearch")}</h2><div class="rws ${S.n===4?"four":""}">${slot(mine,esc(T("sedeYou")),"me")}<span class="rwvs">VS</span>${names.map((_,j)=>slot(pool[(j*5)%pool.length],"···","spin")).join("")}</div>
    <button class="bigbtn ghost" data-act="sedecancel">${T("cancel")}</button>`);
  const els=[...document.querySelectorAll(".rw.spin")],calm=save.a11y.calm;let done=0;
  els.forEach((el,j)=>{const img=el.querySelector("img"),stopAt=calm?500+j*300:1700+j*750;let t=0,d=70,k=j*5;
    const step=()=>{if(SEDE!==S)return;if(t>=stopAt){img.src=`img/camisetas/${S.kits[j][0]}.webp`;el.classList.remove("spin");el.classList.add("got");el.querySelector("b").textContent=names[j];sfx("ok");
        if(++done===els.length){const h=$("#rwh");if(h)h.textContent=T(rn>1?"sedeFoundN":"sedeFound");const c=document.querySelector('[data-act="sedecancel"]');if(c)c.remove();
          sdTimers.push(setTimeout(()=>{if(SEDE===S)sedeMatch()},calm?700:1300))}return}
      k=(k+1)%pool.length;img.src=`img/camisetas/${pool[k][0]}.webp`;if(!calm)sfx("tap");t+=d;d=Math.min(260,d*1.09);sdTimers.push(setTimeout(step,d))};
    sdTimers.push(setTimeout(step,d))})}
function sedeCancel(){const S=SEDE;sdStop();if(!S)return closeModal();SEDE=null;save.coins+=SEDES[S.i][2];persist();sfx("coin");closeModal();render()}
const sedeRound=S=>S.n===4?(S.round?T("sedeFinal"):T("sedeSemi")):T("sede1v1");
function sedeMatch(){const S=SEDE;if(!S)return;const i=S.i,opp=S.opps[S.round],acc=sedeAcc(i)+(S.round?.04:0),tag=`${sedeTitle(i)} · ${sedeRound(S)}`;G=null;
  S.go=()=>{if(sedeDT(i))return sedeDtStart(i,opp,acc);
    h2hStart({opp:sedeOpp(opp,acc),zi:sedeZ(i),ko:true,boost:i>=8?1:0,tag,onEnd:x=>sedeEnd(x.win,x)});G.sede=true;G.z={...G.z,background:sedeImg(i)}};
  modal(`<div class="sdmini" style="background-image:url(${sedeImg(i)})"></div><div class="tag">${esc(sedeTitle(i))} · ${sedeDT(i)?T("navDT"):T("sedeTrivia")}</div><h2>${sedeRound(S)}</h2><p>${T("vs")} <b>${esc(opp)}</b></p>
    ${S.n===4?`<div class="brk"><i class="${S.round?"ok":"cur"}">${T("sedeSemi")}</i><i class="${S.round?"cur":""}">${T("sedeFinal")}</i></div>`:""}<button class="bigbtn" data-act="sedeplay">${T("play")}</button>`)}
/* Modo DT en la sede: las mismas jugadas del DT (una de cada tipo) y el rival responde a la par; gana el que acierta más. Si empatan, desempate de a una */
function sedeDtStart(i,opp,acc){const z=sedeZ(i),qs=dtMix(Math.min(6,z+1));
  G={mode:"dt",lv:z*DT_ZL,qs,i:0,conf:100,good:0,zi:Math.min(3,z),phase:"q",rival:opp,bg:sedeImg(i),sede:{i,opp,acc,bot:qs.map(()=>Math.random()<acc),extra:0}};
  loader(()=>handPick(()=>{sfx("whistle");dtRender()}))}
const sedeBot=(g,n)=>g.sede.bot.slice(0,n).filter(Boolean).length;
function sedeDtEnd(g){const s=g.sede,us=g.good,them=sedeBot(g,g.qs.length);
  if(us===them&&s.extra<3){s.extra++;const q=shuffle(dtMix(Math.min(6,sedeZ(s.i)+1)))[0];if(q){g.qs.push(q);s.bot.push(Math.random()<s.acc);banner(T("cupPenT"));return dtRender()}}
  clearInterval(tick);G=null;sedeEnd(us===them?Math.random()<.5:us>them,{us,them})}
function sedeEnd(win,r={}){const S=SEDE;G=null;clearInterval(tick);if(!S)return render();
  const score=r.us!=null&&!r.quit?`<div class="fscore">${r.us} – ${r.them}${r.pen?` <small>(${T("hPens")})</small>`:""}</div>`:"";
  if(S.n===4&&S.round===0&&win&&!r.quit){S.round=1;sfx("crowd",2);return modal(`<h2>${T("cupWinT")}</h2>${score}<p>${T("sedeToFinal")}</p><button class="bigbtn" data-act="sedenext">${T("cupNext")}</button>${repBtn()}`)}
  SEDE=null;
  if(win&&!r.quit){const p=sedePrize(S.i,S.n),first=!save.sede.won[S.i];save.coins+=p;save.sede.won[S.i]=(save.sede.won[S.i]||0)+1;const unl=first&&S.i+1<SEDES.length;if(unl)save.sede.at=S.i+1;
    persist();sfx("crowd",2);haptic("goal");
    modal(`<div class="sdmini" style="background-image:url(${sedeImg(S.i)})"></div><h2>${S.n===4?T("sedeChamp"):T("won")}</h2>${score}<div class="coins">${IC("moneda")} +${fmtN(p)}</div>${unl?`<p>${T("sedeUnlock",{s:esc(sedeTitle(S.i+1))})}</p>`:""}<button class="bigbtn" data-act="closerender">${T("continue")}</button>${repBtn()}`);
    return prizeFly(save.coins-p,S.n===4?"campeon":null)}
  persist();sfx("bad");
  return modal(`<h2>${r.quit?T("hQuitT"):T("lostM")}</h2>${score}<p>${T("sedeLostP")}</p><button class="bigbtn" data-act="sedeagain" data-v="${S.i}:${S.n}">${T("sedeAgain",{n:fmtN(SEDES[S.i][2])})}</button><button class="bigbtn ghost" data-act="closerender">${T("continue")}</button>${repBtn()}`)}

/* ===== tienda ===== */
function shop(){return `${topbar()}<div class="sect">${T("navShop")}</div><div class="list">
  <div class="offer prem">${IC("trofeo")}<div><b>${T("shopPremium")}</b><small>${T("shopPremiumD")}</small><small class="gp">+${IC("gema")}${GEM.packs.prem}</small></div><button class="bigbtn gold" data-act="buy" data-v="prem" ${save.noAds?"disabled":""}>${save.noAds?T("bought"):"2,99 USD"}</button></div>
  <div class="offer">${IC("moneda")}<div><b>${T("shopCoins1")}</b><small>${T("shopCoins1D")} <span class="gp">+${IC("gema")}${GEM.packs.c1}</span></small></div><button class="bigbtn" data-act="buy" data-v="c1">0,99 USD</button></div>
  <div class="offer">${IC("moneda")}<div><b>${T("shopCoins2")}</b><small>${T("shopCoins2D")} <span class="gp">+${IC("gema")}${GEM.packs.c2}</span></small></div><button class="bigbtn" data-act="buy" data-v="c2">3,99 USD</button></div>
  <div class="offer gemo">${IC("gema")}<div><b>${T("shopGems",{n:GEM.buy})}</b><small>${T("shopGemsD")}</small></div><button class="bigbtn gemb" data-act="buy" data-v="g1">1,99 USD</button></div>
  <div class="offer">${IC("corazon")}<div><b>${T("shopRefill")}</b><small>${T("shopRefillD",{n:LMAX})}</small></div><button class="bigbtn" data-act="buy" data-v="refill">${IC("moneda")} 300</button></div></div>
  <div class="sect">${T("cardsShort")}</div><div class="list"><div class="offer"><span class="pk-ic big"></span><div><b>${T("packT")}</b><small>${T("packD")}</small></div><button class="bigbtn" data-act="packbuy">${IC("moneda")} ${D.packPrice||300}</button></div><div class="offer"><span class="pk-ic big dtb"></span><div><b>${T("dtPackT")}</b><small>${T("onlyDt")}</small></div><button class="bigbtn" data-act="packbuy" data-v="dt">${IC("moneda")} ${D.packPrice||300}</button></div>
  <button class="offer" data-act="${(save.packs||0)>0?"pack":"album"}">${IC("estrella")}<div><b>${T("albumT")}</b><small>${T("packs",{n:save.packs||0})}</small></div></button></div>${cosSection("grass","shopGrass")}${cosSection("kit","shopKits")}${cosSection("board","shopBoards")}<p class="note">${T("fakeBuy")}</p>`}

/* ===== perfil: logros, idioma, país y accesibilidad ===== */
function profile(){const c=cname(save.country||"AR");
  return `${topbar()}${trophyRoom()}<button class="offer albumb" data-act="mine">${IC("trofeo")}<div><b>${T("mineT")}</b><small>${T("mineD")}</small></div></button><button class="offer albumb" data-act="album">${IC("estrella")}<div><b>${T("albumT")}</b><small>${T("albumD",{n:Object.keys(save.dex||{}).filter(k=>PL[cpar(k)[0]]).length,t:PL.length*3})}</small></div></button><div class="sect">${T("medals")} · ${Object.keys(save.ach).length}/${ACH.length}</div><div class="medals">${ACH.map(id=>{const[n,d]=L.achList[id];return `<div class="medal ${save.ach[id]?"on":""}"><img src="img/icons/${ACH_ICON[id]}.webp" alt=""><b>${esc(n)}</b><small>${esc(d)}</small></div>`}).join("")}</div>
  ${framePick()}<div class="sect">${T("profile")}</div><label class="lbin">${T("name")}</label><input class="inp" id="nm" maxlength="14" value="${esc(save.name)}" aria-label="${T("name")}"><label class="lbin">${T("teamName")}</label><input class="inp" id="tm" maxlength="20" value="${esc(save.team||"")}" placeholder="${T("teamPh")}" aria-label="${T("teamName")}" autocomplete="off">
  <div class="list"><button class="opt" data-act="pickcountry"><span class="fl">${c[2]}</span><div>${T("country")}<small>${c[1]}</small></div></button>
  <button class="opt" data-act="picklang"><span class="fl">${(LANGS.find(x=>x[0]===save.lang)||LANGS[0])[2]}</span><div>${T("language")}<small>${(LANGS.find(x=>x[0]===save.lang)||LANGS[0])[1]}</small></div></button>
  ${googleRow()}</div>
  <div class="sect">${T("chatT")}</div><div class="opts">${[["free","chatFree"],["phrases","chatPhr"],["off","chatOff"]].map(([k,l])=>`<button class="opt" data-act="chatset" data-v="${k}" aria-pressed="${chatMode()===k}" ${k==="free"&&isMinor()?"disabled":""}><div>${T(l)}<small>${T(l+"D")}</small></div></button>`).join("")}</div>${isMinor()?`<p class="note">${T("chatMinor")}</p>`:""}
  <div class="sect">${T("a11y")}</div>${a11yOpts()}${D.testTools?`<button class="bigbtn ghost" data-act="reset" style="margin-top:18px">${T("resetB")}</button>`:""}<p class="note">${T("version")} ${esc(String(D.version||""))}</p>`}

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
  const zi=zOf(lv),z=ZS[zi];
  G={mode:"level",lv,zi,z,fin:isFin(lv),rival:teamName(lv+1,zi),us:0,them:0,min:0,sec:2,phase:"act",errors:0,longGoals:0,behind:false,half:false,extra:false};
  loader(()=>{if(!save.tut)return tutorial(0);kickoff()})}
function loader(then){const f=FACTS[Math.floor(Math.random()*FACTS.length)],el=document.createElement("div");el.className="loader";
  el.innerHTML=`<img class="spin" src="img/icons/pelota.webp" alt=""><h3>${T("fact")}</h3><p>${esc(f)}</p><small>${T("tapToPlay")}</small>`;document.body.appendChild(el);
  let gone=false;const go=()=>{if(gone)return;gone=true;el.remove();then()};el.addEventListener("click",go);setTimeout(go,3800)}
function tutorial(i){const s=[["⏱","tutT1","tutP1"],["⚽","tutT2","tutP2"],["🛡","tutT3","tutP3"]][i];
  modal(`<div class="coach">${s[0]}</div><h2>${T(s[1])}</h2><p>${T(s[2])}</p><button class="bigbtn" data-act="tut" data-v="${i+1}">${i<2?T("next"):T("gotIt")}</button>`)}
function kickoff(){handPick(()=>{sfx("whistle");renderMatch()})}
function matchHead(){const g=G,mode=g.mode==="level"||g.mode==="h2h";
  return `<div class="mbg" style="background-image:url(${mode?g.z.background:ZS[0].background})"></div>
  <div class="qtop"><button class="back" data-act="quit" aria-label="${T("quit")}">‹</button><div class="score"><span>${shirt(eqItem("kit"),20)}<br><em class="tmn ${(save.team||"").length>12?"long":""}">${esc(save.team?save.team.toUpperCase():T("us"))}</em></span><b>${g.us} – ${g.them}</b><span>${esc(g.rival.toUpperCase())}</span></div><span class="clock">${Math.min(90,g.min)}'</span></div>
  ${mode?`<div class="strip img" style="background-image:url(${stripImg(g.z)})"><span class="gl"></span><span class="gr"></span>${[0,1,2,3,4].map(i=>`<i class="${i===g.sec?"on":""}"></i>`).join("")}<span class="ball" style="left:${10+g.sec*20}%"><img src="img/icons/pelota.webp" alt=""></span></div>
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
function qCard(){const g=G,q=g.q,order=shuffle([0,1,2,3]);g.order=order;rqAdd(q);
  const lbl=g.mode==="level"?(g.phase==="def"?T("defendT"):T({short:"aShort",long:"aLong",shot:"aShot"}[g.action])):T("question",{i:g.i+1,n:g.qs.length});
  return `<div class="qcard slidein"><div class="qcat"><span>${esc(lbl)}</span><span>${esc(q.t)}</span></div><div class="qq">${esc(q.q)}</div><div class="tbar"><i id="tb"></i></div></div>
  <div class="answers">${order.map((k,i)=>`<button class="ans slidein" data-act="ans" data-v="${k}"><span class="lt">${"ABCD"[i]}</span><span class="tx">${esc(q.o[k])}</span><span class="mk"></span></button>`).join("")}</div>${handBar()}`}
function startTimer(){const per=(G&&G.per)||D.perQ||15;let t=per;G.tl=0;G.t0q=performance.now();const tb=$("#tb");tick=setInterval(()=>{if(G&&G.paused)return;if(G&&G.tl){t+=G.tl;G.tl=0}t-=.1;if(tb)tb.style.width=Math.max(0,Math.min(1,t/per)*100)+"%";if(t<=0){clearInterval(tick);answer(-1)}},100)}
function choose(a){const g=G,s=g.sec;g.action=a;const base=a==="short"?1:a==="long"?2:(s===4?2:3);g.q=pickQ(effD(base,g.zi));g.phase="q";sfx("kick");renderMatch()}
function answer(k){if(busy||!G)return;const g=G,q=g.q||g.qs[g.i],right=k===q.c;
  if(!right&&k>=0&&g.second){g.second=false;const e=document.querySelector(`.ans[data-v="${k}"]`);if(e){e.disabled=true;e.classList.add("bad","gone");e.querySelector(".mk").textContent="✗"}sfx("bad");haptic("bad");banner(T("tryAgain"),"small");return}
  busy=true;clearInterval(tick);g.second=false;
  save.st.answered++;if(right){save.st.correct++;evAdd("ok")}if(k>=-1&&g.t0q)smpAdd(q.d||1,right,performance.now()-g.t0q);persist();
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
    if(g.shield){g.shield=false;banner(T("shieldSave"),"small good");sfx("kick");g.sec=1;g.phase="act";return after(1300)}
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
  const coins=Math.max(0,stars*20+g.us*10+(g.fin&&win?200:0)-(g.paid||0));g.paid=(g.paid||0)+coins;const coins0=save.coins;save.coins+=coins;
  const zoneChest=win&&g.fin&&g.mode==="level"&&!prev&&!g.chest;if(zoneChest)g.chest=true;
  if(d<0&&!g.lifeTaken){save.lives=Math.max(0,save.lives-1);g.lifeTaken=true}else if(d>=0&&g.lifeTaken){addLives(1);g.lifeTaken=false}
  if(save.lives<5&&!save.lifeT)save.lifeT=Date.now();
  if(!g.counted){save.played++;g.counted=true;if(win&&g.mode==="level")evAdd("lv")}persist();checkGlobalAch();
  const last=g.lv===NLV-1,title=win?(g.fin?(last?T("champion"):T("wonFinal")):T("won")):d===0?T("drew"):T("lostM");
  const share=`Tactix11 ⚽ ${T("levelT",{n:g.lv+1})}: ${g.us}-${g.them} ${"⭐".repeat(stars)}`;G.share=share;
  const show=()=>{modal(`<h2>${title}</h2><div class="fscore">${g.us} – ${g.them}</div><div class="stars">${[0,1,2].map(k=>`<img class="${k<stars?"on":""}" src="img/icons/estrella.webp" alt="">`).join("")}</div>
  ${x2Box(coins)}${d<0?`<p>${T("lifeLost")}</p>`:""}${win&&g.fin?`<p><b>${esc(g.z.prize)}</b></p>`:""}
  ${newAch.length?`<div class="achrow">${IC("trofeo")}${newAch.map(a=>esc(L.achList[a][0])).join(" · ")}</div>`:""}
  ${win&&!last?`<button class="bigbtn" data-act="nextlv">${T("nextLevel")}</button>`:""}
  ${!win&&!g.extra?`<button class="bigbtn gold" data-act="extra"><span>${T("extraTime")}</span></button><p style="margin-top:4px;font-size:13px">${T("extraTimeD")}</p>`:""}
  ${!win?`<button class="bigbtn blue" data-act="retry">${T("retry")}</button>`:""}
  <div class="brow"><button class="bigbtn ghost sm" data-act="share">${T("share")}</button><button class="bigbtn ghost sm" data-act="tomap">${T("toMap")}</button></div>${repBtn()}<p class="note" id="cp"></p>`);prizeFly(coins0,zoneChest?(last?"campeon":"zona"):null)};
  if(win){sfx("crowd",2);haptic("goal")}
  if(win&&g.fin&&!g.pano){g.pano=true;return panorama(g.z,g.zi,last,show)}show()}

/* panorámica de la cancha conquistada al ganar la final de cada zona */
function panorama(z,zi,last,then,prize){closeModal();const el=document.createElement("div");el.className="pano";
  el.innerHTML=`<div class="pimg" style="background-image:url(${z.background})"></div><div class="pshade"></div><div class="ptxt"><div class="tag">${T("zone")} ${zi+1}</div><h1>${esc(zShort(z))}</h1><b>${last?T("champion"):T("wonFinal")}</b><p>${esc(prize??z.prize??"")}</p></div><small class="ptap">${T("tapGo")}</small>`;
  document.body.appendChild(el);if(!save.a11y.calm)setTimeout(()=>sparkle(el.querySelector("h1"),30),900);
  let done=false;const go=()=>{if(done)return;done=true;el.classList.add("out");setTimeout(()=>{el.remove();then()},400)};
  setTimeout(()=>el.addEventListener("click",go),1200);setTimeout(go,7000)}
/* tiempo de descuento: una jugada más en ataque, después de mirar un video */
function extraTime(){const g=G;closeModal();g.extra=true;g.sec=3;g.phase="act";sfx("whistle");renderMatch()}

/* ===== desafío diario y duelos: preguntas en fila ===== */
function startDaily(){if(save.lastDaily===today)return;const seed=[...today].reduce((a,c)=>(a*31+c.charCodeAt(0))%233280,7),r=rng(seed);
  const qs=shuffle(GENERAL,r).slice(0,5);G={mode:"daily",qs,i:0,ok:0,res:[],us:0,them:0,min:0,rival:T("daily"),phase:"q"};loader(()=>{G.q=G.qs[0];renderMatch()})}
function nextQuiz(){const g=G;if(!g)return;if(g.mode==="cup"){const r=cupAfterQ(g,g.res[g.res.length-1]);if(r===undefined)return}g.i++;g.us=g.ok;
  if(g.mode==="cup"&&g.i>=g.qs.length&&!g.pen){if(g.us!==g.them)return cupEnd(g.us>g.them);g.pen=true;banner(T("cupPenT"));g.qs.push(pickQ(CUPS[CUP.i].d[3],"cup"))}if(g.mode==="evq"&&g.rule==="sd"&&g.res.length&&!g.res[g.res.length-1])g.i=g.qs.length;if(g.i<g.qs.length){g.q=g.qs[g.i];return renderMatch()}
  if(g.mode==="ft")return tDone(g,false);
  if(g.mode==="evq"){G=null;clearInterval(tick);return evQEnd(g)}
  if(g.mode==="duel"){const id=g.duel,ok=g.ok,n=g.qs.length,res=g.res;G=null;evAdd("duel");persist();Duel.submit(id,res).then(r=>modal(`<h2>${r.done?T("duelOver"):T("duelTurnDone")}</h2><p>${ok} / ${n}</p><button class="bigbtn" data-act="closerender">${T("back")}</button>${repBtn()}`)).catch(e=>modal(`<p>${esc(e.message)}</p><button class="bigbtn" data-act="closerender">${T("back")}</button>`));return}
  save.streak=(save.lastDaily?save.streak:0)+1;save.lastDaily=today;save.coins+=50;evAdd("daily");persist();newAch=[];checkGlobalAch();scheduleStreak();
  modal(`<h2>${T("dailyT")}</h2><div class="fscore">${g.ok}/${g.qs.length}</div><div class="coins">${IC("moneda")}+50</div><p>${T("dailyStreak",{n:save.streak,d:T(save.streak===1?"day":"days")})} ${IC("llama")}</p><button class="bigbtn" data-act="closerender">${T("continue")}</button>${repBtn()}`)}
function duelQids(){return shuffle(GENERAL.filter(q=>q.d>=2)).slice(0,9).map(q=>q.id)}
function startDuel(d){const t=Duel.myTurn(d);if(!t)return;const o=d.players.find(u=>u!==Duel.me);G={mode:"duel",duel:d.id,qs:t.qids.map(id=>QBYID[id]).filter(Boolean),i:0,ok:0,res:[],us:0,them:0,min:0,rival:o?d.names[o]:"Rival",phase:"q"};G.q=G.qs[0];renderMatch()}

/* ===== partido 1 contra 1: online, amigos, copas y torneos =====
   Misma cancha de 5 tramos que los niveles, vista desde vos (0 tu área … 4 área rival).
   En cada jugada los dos eligen pase corto, pase largo o remate y responden su pregunta (más difícil cuanto más lejos).
   Si acierta uno solo, gana la jugada y avanza lo que eligió (el remate acertado es gol).
   Si aciertan o fallan los dos, la pelota sale dividida: una pregunta más para los dos. Si vuelven a empatar, la gana el que ataca
   (el que tiene la pelota: el último que ganó una jugada; después de un gol, saca el que lo recibió).
   9 jugadas de 10 minutos. El rival es una persona en vivo, la grabación de una persona (por turnos) o un bot.
   Rival (opp): {name, play(key,mine,d,act) → Promise<{a,ok,ms}>, rec?, end?}. Las claves de cada jugada ("j3", "j3d1", "p2")
   son las mismas para los dos, así cada uno calcula el mismo resultado. */
const H_PLAYS=9,H_DV=1,H_ADV={short:1,long:2};
const hLegal=(p,a)=>a==="short"?p<4:a==="long"?p<3:p>=2;
const hDiff=(p,a,boost=0)=>Math.min(3,(a==="short"?1:a==="long"?2:p===4?2:3)+boost);
const hFix=(p,a)=>hLegal(p,a)?a:p>=2?"shot":p<3?"long":"short";
const hHash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
/* pregunta según semilla y clave: los dos jugadores ven la misma (si tienen el mismo idioma) */
function hQ(seed,key,d){const pool=GENERAL.filter(q=>q.d===d),r=rng(hHash(seed+":"+key)%233280);return pool[Math.floor(r()*pool.length)]||GENERAL[0]}
/* registros de respuestas reales (acierto y tiempo por dificultad) para que los bots respondan como personas */
const SMP_DEF={1:.74,2:.58,3:.44};
function smpAdd(d,ok,ms){if(!(ms>0))return;save.smp=(save.smp||[]).concat([[d,ok?1:0,Math.round(ms)]]).slice(-200);
  const pool=save.smpPool=save.smpPool||[];pool.push([d,ok?1:0,Math.round(ms)]);if(pool.length>800)pool.splice(0,pool.length-800);
  if(online&&window.Duel&&Duel.samples&&save.smp.length>=20){const s=save.smp;save.smp=[];Duel.samples(s).catch(()=>{save.smp=s.concat(save.smp||[]).slice(-200)})}}
function smpLoad(){if(!window.Duel||!Duel.loadSamples||smpLoad.done)return;smpLoad.done=true;
  Duel.loadSamples().then(l=>{if(l&&l.length){save.smpPool=l.concat(save.smpPool||[]).slice(-800);persist()}}).catch(()=>{})}
/* respuesta de bot: acierto con la tasa real de esa dificultad (o la del torneo) y un tiempo real de ese tipo de respuesta */
function botAns(d,acc,r=Math.random){const pool=(save.smpPool||[]).filter(s=>s[0]===d),per=(D.perQ||15)*1000;
  const rate=acc!=null?acc:pool.length>=15?pool.reduce((a,s)=>a+s[1],0)/pool.length:SMP_DEF[d]||.55,ok=r()<rate;
  const same=pool.filter(s=>s[1]===(ok?1:0));let ms;
  if(same.length>=8)ms=same[Math.floor(r()*same.length)][2]*(.85+r()*.3);
  else{let u=0,v=0;while(!u)u=r();v=r();const z=Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);ms=Math.exp(Math.log(ok?4200+d*700:6500)+.42*z)}
  return {ok,ms:Math.round(Math.max(1200,Math.min(per-200,ms)))}}
function botPick(p,r=Math.random){const x=r();if(p>=3)return x<.75?"shot":hLegal(p,"short")?"short":"shot";if(p===2)return x<.25?"shot":x<.65?"long":"short";return x<.45?"long":"short"}
/* bot: si se pasa una semilla, responde siempre igual (torneo de amigos: todos juegan contra el mismo rival) */
function botOpp(name,acc,seed){return {name,bot:true,play(key,mine,d,act){const r=seed!=null?rng(hHash(seed+"/"+key)%233280):Math.random;
  const p=act==null?2:act,a=key[0]==="j"&&!key.includes("d")?botPick(p,r):mine.a,dd=key.includes("d")||key[0]==="p"?d:hDiff(p,a,(G&&G.boost)||0),x=botAns(dd,acc,r);return Promise.resolve({a,ok:x.ok,ms:x.ms})}}}
/* grabación de una persona (duelo por turnos); si falta una jugada, responde como bot */
function ghostOpp(name,rec,acc){const b=botOpp(name,acc);return {name,play(key,mine,d,act){const e=rec&&rec[key];if(!e)return b.play(key,mine,d,act);return Promise.resolve({a:hFix(act,e.a),ok:!!e.ok,ms:e.ms})}}}
function h2hStart(o){clearInterval(tick);G={mode:"h2h",h2h:true,opp:o.opp,rival:o.opp.name,seed:o.seed||String(Math.random()).slice(2),zi:o.zi||0,z:ZS[o.zi||0],boost:o.boost||0,
  us:0,them:0,min:0,sec:2,k:0,dv:0,phase:"act",pos:o.kick||"me",rec:{},log:[],ko:!!o.ko,onEnd:o.onEnd,tag:o.tag||""};
  loader(()=>{if(!save.h2hTut)return h2hTut(0);sfx("whistle");h2hRender()})}
/* explicación antes del primer partido 1 contra 1 (también desde "¿Cómo se juega?") */
function h2hTut(i,again){const s=[["⚔","hTutT1","hTutP1"],["⚡","hTutT2","hTutP2"],["⚽","hTutT3","hTutP3"]][i];
  modal(`<div class="coach">${s[0]}</div><h2>${T(s[1])}</h2><p>${T(s[2])}</p><button class="bigbtn" data-act="htut" data-v="${i<2?i+1:again?"x":"go"}">${i<2?T("next"):T("gotIt")}</button>`)}
const hKey=g=>g.pen?"p"+g.pen:g.dv?`j${g.k}d${g.dv}`:"j"+g.k;
function h2hRender(){const g=G;if(!g||g.mode!=="h2h")return;busy=false;clearInterval(tick);let body="";
  const tag=g.tag?`<div class="htag">${esc(g.tag)}</div>`:"";
  if(g.phase==="act"){const s=g.sec,shotL=s===4?"aShotNear":s===3?"aShotFar":s===2?"aShotMid":"aShotNo";
    const lvl=d=>`<span class="lvl l${d}">${T(["","easy","medium","hard"][d])}</span>`;
    const act=(k,desc,why)=>{const off=!hLegal(s,k);return `<button class="act slidein" data-act="hact" data-v="${k}" ${off?"disabled":""}><span class="ai">${sv(k,30)}</span><div><b>${T({short:"aShort",long:"aLong",shot:"aShot"}[k])}</b><small>${T(off?why:desc)}</small></div>${off?`<span class="lock">🔒 ${T("notNow")}</span>`:lvl(hDiff(s,k,g.boost))}</button>`};
    body=`${tag}<div class="phase">${T("hChoose")}</div><p class="hsub">${g.pos==="me"?"⚽ "+T("hPosMe"):"🛡 "+T("hPosThem",{n:esc(g.rival)})}</p><div class="acts">${act("short","aShortD","noShort")}${act("long","aLongD","noLong")}${act("shot",shotL,"aShotNo")}</div>`}
  else{const q=g.q,order=shuffle([0,1,2,3]);g.order=order;rqAdd(q);
    const lbl=g.pen?T("hPen",{n:g.pen}):g.dv?T("hLoose"):T({short:"aShort",long:"aLong",shot:"aShot"}[g.action]);
    body=`${tag}<div class="qcard slidein ${g.dv||g.pen?"hdv":""}"><div class="qcat"><span>${esc(lbl)}</span><span>${esc(q.t)}</span></div>${g.dv||g.pen?`<p class="hsub">${T("hLooseP")}</p>`:""}<div class="qq">${esc(q.q)}</div><div class="tbar"><i id="tb"></i></div></div>
    <div class="answers">${order.map((k,i)=>`<button class="ans slidein" data-act="hans" data-v="${k}"><span class="lt">${"ABCD"[i]}</span><span class="tx">${esc(q.o[k])}</span><span class="mk"></span></button>`).join("")}</div><div id="hwait"></div>`}
  $("#app").innerHTML=`<main class="scr match">${matchHead()}${body}</main>`;
  if(g.phase==="q"){const per=D.perQ||15;let t=per;g.t0=performance.now();const tb=$("#tb");tick=setInterval(()=>{t-=.1;if(tb)tb.style.width=Math.max(0,t/per*100)+"%";if(t<=0){clearInterval(tick);h2hAnswer(-1)}},100)}
  else{let t=12;tick=setInterval(()=>{t-=1;if(t<=0){clearInterval(tick);h2hAct(hLegal(g.sec,"long")?"long":hLegal(g.sec,"short")?"short":"shot")}},1000)}}
function h2hAct(a){const g=G;if(!g||g.phase!=="act"||!hLegal(g.sec,a))return;clearInterval(tick);g.action=a;g.d=hDiff(g.sec,a,g.boost);g.q=pickQ(g.d,"h2h");g.phase="q";sfx("kick");h2hRender()}
function h2hAnswer(k){const g=G;if(busy||!g||g.mode!=="h2h"||g.phase!=="q")return;busy=true;clearInterval(tick);
  const q=g.q,ok=k===q.c,ms=k<0?(D.perQ||15)*1000:Math.round(performance.now()-g.t0),key=hKey(g),dv=!!(g.dv||g.pen);
  document.querySelectorAll(".ans").forEach(b=>{b.disabled=true;const bk=+b.dataset.v,mk=b.querySelector(".mk");if(bk===q.c){b.classList.add("ok");mk.textContent="✓"}else if(bk===k){b.classList.add("bad");mk.textContent="✗"}else b.classList.add("dim")});
  if(ok){sfx("ok");haptic("ok")}else{sfx("bad");haptic("bad");if(k<0)banner(T("timeUp"),"small bad")}
  save.st.answered++;if(ok)save.st.correct++;smpAdd(dv?2:g.d,ok,ms);persist();
  const mine={a:g.action||"short",ok,ms};g.rec[key]=mine;
  const w=$("#hwait");if(w)w.innerHTML=`<p class="hwait">⏳ ${T("hWait",{n:esc(g.rival)})}</p>`;
  const t0=performance.now();
  g.opp.play(key,mine,dv?2:g.d,dv?null:4-g.sec).then(th=>{if(G!==g)return;
    /* el bot no responde antes de su tiempo: si vos fuiste más rápido, espera lo que le falta */
    const wait=g.opp.bot?Math.max(0,Math.min(4000,th.ms-ms-(performance.now()-t0))):0;setTimeout(()=>{if(G===g)h2hResolve(mine,th)},wait+600)})
  .catch(()=>{if(G===g)h2hResolve(mine,{a:"short",ok:false,ms:99999})})}
function h2hResolve(me,th){const g=G;
  let win=null;
  if(me.ok!==th.ok)win=me.ok?"me":"them";
  if(!win&&g.dv&&!g.pen)win=g.pos;/* empatan otra vez en la dividida: gana el que ataca */
  const times=`${T("hYou")} ${me.ok?"✓":"✗"} · ${esc(g.rival)} ${th.ok?"✓":"✗"}`;
  const w=$("#hwait");if(w)w.innerHTML=`<p class="hwait">${times}</p>`;
  if(g.pen){/* penales: dividida a muerte súbita */
    if(win){g.log.push([g.pen,"p",win]);return setTimeout(()=>h2hEnd(win==="me"),1400)}
    g.pen++;if(g.pen>6)return setTimeout(()=>h2hEnd(Math.random()<.5),1400);return setTimeout(()=>h2hLoose(),1400)}
  if(!win){/* aciertan o fallan los dos: pelota dividida */
    g.dv++;g.pend=g.pend||{me:g.action,them:th.a};banner(T("hLoose")+" ⚡","small");sfx("kick");return setTimeout(()=>h2hLoose(),1500)}
  const a=win==="me"?(g.pend?g.pend.me:me.a):(g.pend?g.pend.them:th.a),tie=!!g.dv&&me.ok===th.ok;g.dv=0;g.pend=null;g.log.push([g.k,a,win]);
  g.pos=a==="shot"?(win==="me"?"them":"me"):win;
  if(win==="me"){if(a==="shot"){g.us++;save.st.goals++;banner(T("goalUs"));sfx("net");haptic("goal");sparkle($(".score b"),30);g.sec=2}
    else{g.sec=Math.min(4,g.sec+H_ADV[a]);banner(T(tie?"hTieMe":"hWon"),"small good")}}
  else{if(a==="shot"){g.them++;banner(T("goalThem"),"bad");sfx("crowd",1);haptic("bad");g.sec=2}
    else{g.sec=Math.max(0,g.sec-H_ADV[a]);banner(T(tie?"hTieThem":"hLost",{n:g.rival}),"small bad")}}
  persist();h2hNext(a==="shot"?1900:1500)}
function h2hLoose(){const g=G;if(!g)return;g.phase="q";g.q=hQ(g.seed,hKey(g),2);h2hRender()}
function h2hNext(ms){const g=G;setTimeout(()=>{if(G!==g)return;g.k++;g.min=g.k*10;g.phase="act";
  if(g.k===5&&!g.half){g.half=true;sfx("whistle",2);return modal(`<h2>${T("halfT")}</h2><div class="fscore">${g.us} – ${g.them}</div><button class="bigbtn" data-act="hhalf">${T("secondHalf")}</button>`)}
  if(g.k>=H_PLAYS){sfx("whistle",3);if(g.ko&&g.us===g.them){g.pen=1;banner(T("cupPenT"));return setTimeout(()=>h2hLoose(),1500)}return h2hEnd(g.us>g.them)}
  h2hRender()},ms)}
function h2hEnd(win){const g=G;clearInterval(tick);G=null;evAdd("duel");persist();if(g.opp.end)g.opp.end(g);g.onEnd&&g.onEnd({win,us:g.us,them:g.them,rec:g.rec,pen:!!g.pen,g})}
function h2hQuit(){const g=G;if(!g)return;clearInterval(tick);G=null;if(g.opp.quit)g.opp.quit();g.onEnd&&g.onEnd({win:false,us:g.us,them:Math.max(g.them,g.us+3),rec:g.rec,quit:true,g})}
/* pantalla final común */
function h2hResult(r,extra=""){const t=r.quit?T("hQuitT"):r.us>r.them||r.win?T("won"):r.us===r.them&&!r.lose?T("drew"):T("lostM");if(r.win)sfx("crowd",2);
  modal(`<h2>${t}</h2><div class="fscore">${r.us} – ${r.them}${r.pen?` <small>(${T("hPens")})</small>`:""}</div>${extra}<button class="bigbtn" data-act="closerender">${T("continue")}</button>${repBtn()}`)}

/* online global: en vivo. Busca rival unos segundos; si no aparece nadie, juega contra un bot */
let HSEARCH=null;
function onlineGo(){if(!online||!window.Duel||!Duel.liveFind)return banner(T("hOffline"),"small bad");
  const my=HSEARCH={t0:Date.now()};
  modal(`<div class="hsearch"><img class="spin" src="img/icons/pelota.webp" alt=""></div><h2>${T("hSearch")}</h2><p class="mut">${T("hSearchP")}</p><button class="bigbtn ghost" data-act="hcancel">${T("cancel")}</button>`);
  Duel.liveFind(save.name,12000).then(m=>{if(HSEARCH!==my)return m&&m.cancel&&m.cancel();HSEARCH=null;closeModal();
    if(m&&m.id)return liveStart(m);
    const base=Math.floor(Math.random()*1e6);h2hStart({opp:botOpp(botName(base),null),onEnd:r=>h2hResult(r)})}).catch(()=>{if(HSEARCH!==my)return;HSEARCH=null;closeModal();h2hStart({opp:botOpp(botName(Math.floor(Math.random()*1e6)),null),onEnd:r=>h2hResult(r)})})}
/* rival en vivo: cada uno escribe su respuesta de la jugada y espera la del otro. Si se desconecta, sigue un bot */
function liveOpp(m){let miss=0,bot=null;const per=(D.perQ||15)*1000;
  return {name:m.name,live:true,play(key,mine,d,act){if(bot)return bot.play(key,mine,d,act);
    return Duel.livePut(m.id,key,mine).then(()=>Duel.liveWait(m.id,key,per+15000)).then(th=>{if(th){miss=0;return {...th,a:th.a?hFix(act==null?2:act,th.a):mine.a}}
      miss++;if(miss>=2){bot=botOpp(m.name,null);banner(T("hGone",{n:m.name}),"small bad")}return {a:"short",ok:false,ms:99999}})},
    end(g){Duel.liveEnd(m.id,g.us,g.them).catch(()=>{})},quit(){Duel.liveEnd(m.id,-1,-1).catch(()=>{})}}}
function liveStart(m){if(m.md==="dt")return dtLiveStart(m);h2hStart({opp:liveOpp(m),seed:m.seed,kick:m.host?"me":"them",onEnd:r=>h2hResult(r)})}

/* amigos: en vivo (invitación que hay que aceptar ahora) o por turnos (juega cuando quiere, contra tu grabación) */
/* modo del desafío entre amigos: trivia (partido 1 contra 1) o Modo DT (las mismas jugadas del DT para los dos, en vivo o por turnos) */
let chalMd="q";
const mdPick=act=>`<div class="sub">${T("chalMdT")}</div><div class="row2 mdpick"><button class="opt" data-act="${act}" data-v="q" aria-pressed="${chalMd==="q"}"><span class="fl">⚽</span><div>${T("chalMdQ")}</div></button><button class="opt" data-act="${act}" data-v="dt" aria-pressed="${chalMd==="dt"}"><span class="fl">📋</span><div>${T("navDT")}</div></button></div>`;
function frChallenge(uid){const f=friends.find(x=>x.uid===uid);if(!f)return;const dt=chalMd==="dt";
  modal(`<h2>${T("hChal",{n:esc(f.name)})}</h2>${mdPick("chalmd:"+uid)}<button class="opt hopt" data-act="hlive" data-v="${uid}"><span class="fl">⚡</span><div>${T("hLiveB")}<small>${dt?T("chalDtLiveD"):T("hLiveD")}</small></div></button><button class="opt hopt" data-act="hturn" data-v="${uid}"><span class="fl">🕐</span><div>${T("hTurnB")}<small>${dt?T("chalDtTurnD"):T("hTurnD")}</small></div></button><button class="bigbtn ghost" data-act="close">${T("cancel")}</button>`)}
/* invitar por enlace: primero se elige a qué se juega */
function inviteModal(){modal(`<h2>${T("duelInvite")}</h2>${mdPick("invmd")}<p class="mut">${chalMd==="dt"?T("chalDtTurnD"):T("hTurnD")}</p><button class="bigbtn gold" data-act="duelinvitego">${T("chalSend")}</button><button class="bigbtn ghost" data-act="close">${T("cancel")}</button>`)}
function frLive(uid){const f=friends.find(x=>x.uid===uid);if(!f)return;const my=HSEARCH={t0:Date.now()},dt=chalMd==="dt";
  modal(`<div class="hsearch"><img class="spin" src="img/icons/pelota.webp" alt=""></div><h2>${T("hInvWait",{n:esc(f.name)})}</h2><p class="mut">${T("hInvWaitP")}</p><button class="bigbtn ghost" data-act="hcancel">${T("cancel")}</button>`);
  Duel.liveInvite(save.name,uid,f.name,60000,dt?"dt":null,dt?dtDuelSet():null).then(m=>{if(HSEARCH!==my)return m&&m.cancel&&m.cancel();HSEARCH=null;closeModal();if(m&&m.id)return liveStart(m);
    modal(`<h2>${T("hNoAns",{n:esc(f.name)})}</h2><p>${T("hNoAnsP")}</p><button class="bigbtn" data-act="hturn" data-v="${uid}">${T("hTurnB")}</button><button class="bigbtn ghost" data-act="close">${T("close")}</button>`)}).catch(e=>{HSEARCH=null;banner(e.message,"small bad")})}
/* invitaciones en vivo que me llegan mientras tengo la app abierta */
function liveInvited(list){const inv=list.find(m=>Date.now()-m.at<60000);if(!inv||G||document.querySelector(".veil"))return;
  const dt=inv.md==="dt";modal(`<h2>${T(dt?"hInvDtT":"hInvT",{n:esc(inv.from)})}</h2><p>${T(dt?"hInvDtP":"hInvP")}</p><button class="bigbtn gold" data-act="hacc" data-v="${inv.id}">${T("hAccept")}</button><button class="bigbtn ghost" data-act="hdecl" data-v="${inv.id}">${T("hDecline")}</button>`)}
/* por turnos: el que invita juega primero (contra un rival simulado) y queda grabado; el amigo juega después contra esa grabación.
   El resultado que vale es el del partido del amigo, y lo ven los dos. */
function turnCreate(uid,name){closeModal();const dt=chalMd==="dt",dq=dt?dtDuelSet():null;Duel.turnCreate(save.name,uid||null,name||null,dt?"dt":null,dq).then(id=>{const d={id,seed:id,md:dt?"dt":null,dq,oname:name||null};turnPlay(d,true)}).catch(e=>banner(e.message,"small bad"))}
function turnPlay(d,first){if(d.md==="dt")return dtDuelStart(d,first);const o=d.players&&d.players.find(u=>u!==Duel.me),name=first?(d.oname||T("hGhost")):(d.names||{})[o]||"Rival";
  const opp=first?botOpp(T("hGhostOf",{n:name}),null):ghostOpp(name,(d.rec||{})[o],null);
  h2hStart({opp,seed:d.seed||d.id,kick:first?"me":"them",tag:first?T("hFirstTag"):T("hVsRec",{n:name}),onEnd:r=>{
    Duel.turnSubmit(d.id,r.rec,first?null:{us:r.us,them:r.them}).then(x=>{if(first)return modal(`<h2>${T("duelTurnDone")}</h2><p>${T("hFirstDone")}</p><button class="bigbtn" data-act="closerender">${T("back")}</button>${repBtn()}`);h2hResult(r)})
    .catch(e=>modal(`<p>${esc(e.message)}</p><button class="bigbtn" data-act="closerender">${T("back")}</button>`))}})}

/* ===== anuncios ===== */
function fakeAd(label,then,fail){closeModal();if(window.NativeAds&&NativeAds.ready){const inter=label==="inter";NativeAds.show(inter?"interstitial":"rewarded").then(ok=>{if(ok||inter)then();else if(fail)fail()}).catch(()=>{if(fail)fail()});return}
  modal(`<div class="ad">${T("adTest")}<br><span id="adc">3</span></div>`);let c=3;const iv=setInterval(()=>{c--;const e=$("#adc");if(e)e.textContent=c;if(c<=0){clearInterval(iv);closeModal();then()}},1000)}
function maybeInter(then){const g=G;if(!save.noAds&&g&&g.mode==="level"&&g.lv>=D.interstitial.fromLevel-1&&!g.fin&&save.played%D.interstitial.every===0)fakeAd("inter",then);else then()}

/* ===== cosméticos de la tienda: césped, camiseta y pizarra de preguntas ===== */
const GEM={start:60,item:40,pass:60,evLast:5,buy:50,grass:35,board:25,frame:30,packs:{c1:10,c2:40,prem:30},...(D.gems||{})};
const COS={
 grass:[["g0",0,"#1f6b37","#124526","rayas"],["e1",-1,"#c9a24a","#8a6a22","anchas"],["e4",-1,"#2f5a44","#1c3a2b","cuadros"],["e5",-1,"#1b3a6a","#0a1a3a","noche"],["e8",-1,"#7fb7b0","#3d6f6a","diag"],["e11",-1,"#2f9a4a","#16602a","cuadros"],["g1",150,"#2b8040","#165a2a","anchas"],["g2",200,"#25773d","#145027","cuadros"],["g3",250,"#1b5a3a","#0a2a22","noche"],["g4",300,"#3a8f30","#21611b","diag"],["g5",500,"#6f8f22","#3d5a10","oro"],["g6",350,"#8a7a2a","#4f4a18","rayas"],["g7",400,"#1b2a5a","#0a1030","noche"],["g8",-2,"#5b4bb0","#2e2570","rayas"],["g9",-2,"#a8403f","#6a2324","rayas"],["g10",-2,"#3a2f7a","#141040","noche"],["g11",-2,"#1f8a86","#0f4f4d","cuadros"]],
 kit:[["k0",0,"#f4f7ff","#1b2a4a"],["k1",100,"#e53935","#ffffff"],["k2",100,"#1e5bd6","#ffffff"],["k3",100,"#1fa34a","#ffffff"],["k4",120,"#ffd600","#14213d"],["k5",120,"#151515","#ffd600"],["k6",150,"#7b1e3a","#ffffff"],["k7",150,"#ff7a1a","#14213d"],["k8",200,"#7fd3ff","#ffffff",1],["k9",200,"#e53935","#151515",1],["k10",250,"#1fa34a","#ffffff"],["k11",250,"#1b2a4a","#ffffff"],["k12",250,"#e53935","#ffffff"],["k13",200,"#7fd3ff","#ffffff"],["k14",200,"#7b3fc4","#d4a800"],["k15",250,"#f4f7ff","#151515"],["k16",250,"#e53935","#ffffff"],["k17",250,"#ffd600","#1fa34a"],["k18",300,"#1b2a4a","#e53935"],["k19",300,"#f4f7ff","#e53935"],["k20",200,"#138f7f","#151515"],["k21",300,"#1b6b37","#ffd600"],["k22",300,"#ff7a1a","#ffffff"],["k23",300,"#7b1e3a","#7fd3ff"],["k24",350,"#151515","#39e83a"],["k25",250,"#f4f7ff","#1e5bd6"],["k26",600,"#d4a800","#fff3b0"],["k27",600,"#c9ced6","#ffffff"],["k28",500,"#14213d","#ffffff"],["k29",500,"#e53935","#ffd600"],["k30",500,"#9fdcf5","#ffffff"],["k31",450,"#2a2a2a","#ff7a1a"],["k32",450,"#ff8a1a","#5a2a7a"],["e2",-1,"#c62828","#1e5bd6",1],["e3",-1,"#c6ff00","#151515"],["e6",-1,"#ff7a1a","#151515",1],["e7",-1,"#ffd600","#151515",1],["e9",-1,"#efe3c8","#7b1e3a"],["e10",-1,"#5a6170","#d9dde6"],["e12",-1,"#ffffff","#d4a800",1]],
 board:[["b0",0],["b1",150],["b2",200],["b3",250],["b4",300],["b5",-2],["b6",-2],["b7",-2],["b8",-2]]};
/* precio en gemas: -1 = exclusivo de evento, -2 = edición especial solo con gemas */
const gemPrice=it=>it[1]===-1?GEM.item:it[0][0]==="b"?GEM.board:GEM.grass;
/* céspedes en 3D: cada césped tiene su imagen (img/cespedes/<id>.webp). La franja del partido usa la cancha de la zona
   (tierra, pasto ralo, pasto gastado) mientras el césped sea el clásico; si equipás otro, se ve ese césped. */
const grassImg=id=>`img/cespedes/${id}.webp`,FRANJA={potrero:"potrero",barrio:"barrio",ascenso:"ascenso"};
const stripImg=z=>save.eq.grass==="g0"&&FRANJA[z.look]?`img/franjas/${FRANJA[z.look]}.webp`:grassImg(save.eq.grass);
const cosItem=(kind,id)=>COS[kind].find(x=>x[0]===id)||COS[kind][0];
const eqItem=kind=>cosItem(kind,save.eq[kind]);
/* camisetas: arte low poly (img/camisetas/<id>.webp); los colores de COS.kit siguen usándose para las fichas del partido */
const shirt=(it,w=22)=>`<img class="shirt" src="img/camisetas/${it[0]}.webp" width="${w}" height="${w}" alt="" loading="lazy">`;
/* dibuja el pasto: devuelve <defs> y la capa de dibujo para un rectángulo */
function grassLayer(it,x,y,w,h,uid){const[id,,c1,c2,pat]=it;let defs=`<linearGradient id="gg${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`,over="";
  if(pat==="rayas"||pat==="noche"||pat==="oro")over=[...Array(9)].map((_,i)=>`<rect x="${x}" y="${y+i*h/9}" width="${w}" height="${h/18}" fill="#fff" opacity="${pat==="oro"?.07:.04}"/>`).join("");
  if(pat==="anchas")over=[...Array(5)].map((_,i)=>`<rect x="${x}" y="${y+i*h/5}" width="${w}" height="${h/10}" fill="#fff" opacity=".06"/>`).join("");
  if(pat==="cuadros"){defs+=`<pattern id="gp${uid}" width="${w/6}" height="${w/6}" patternUnits="userSpaceOnUse"><rect width="${w/12}" height="${w/12}" fill="#fff" opacity=".06"/><rect x="${w/12}" y="${w/12}" width="${w/12}" height="${w/12}" fill="#fff" opacity=".06"/></pattern>`;over=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#gp${uid})"/>`}
  if(pat==="diag"){defs+=`<pattern id="gp${uid}" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="20" height="40" fill="#fff" opacity=".06"/></pattern>`;over=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#gp${uid})"/>`}
  if(pat==="noche"){defs+=`<radialGradient id="gl${uid}"><stop offset="0" stop-color="#fff8d0" stop-opacity=".35"/><stop offset="1" stop-color="#fff8d0" stop-opacity="0"/></radialGradient>`;over+=[[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(([a,b])=>`<circle cx="${a}" cy="${b}" r="${w*.45}" fill="url(#gl${uid})"/>`).join("")}
  if(pat==="oro")over+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#FFD600" opacity=".08"/>`;
  return {defs,body:`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(14,w/12)}" fill="url(#gg${uid})"/>${over}`}}
function applyCos(){const k=eqItem("kit");document.documentElement.style.setProperty("--kit1",k[2]);document.documentElement.style.setProperty("--kit2",k[3]);const rv=k[0]==="k1"?["#f4f7ff","#a3202b"]:["#e0313d","#ffffff"];document.documentElement.style.setProperty("--riv1",rv[0]);document.documentElement.style.setProperty("--riv2",rv[1]);
  document.body.dataset.board=save.eq.board}
function cosPreview(kind,it){
  if(kind==="grass")return `<img class="gimg" src="${grassImg(it[0])}" alt="" loading="lazy">`;
  if(kind==="kit")return shirt(it,54);
  return `<div class="qprev" data-board="${it[0]}"><span>?</span></div>`}
function cosSection(kind,title){return `<div class="sect">${T(title)}</div><div class="cosg">${COS[kind].map(it=>{const[id,price]=it,own=save.inv.includes(id),on=save.eq[kind]===id;
  return `<button class="cz ${on?"on":""}" data-act="cos" data-v="${kind}:${id}"><div class="pv">${cosPreview(kind,it)}</div><b>${esc((L.cos||{})[id]||id)}</b><small>${on?"✓ "+T("equipped"):own?T("equip"):price<0?IC("gema")+gemPrice(it):price?IC("moneda")+price:T("free")}</small></button>`}).join("")}</div>`}
function cosTap(kind,id){const it=cosItem(kind,id),price=it[1];if(price<0&&!save.inv.includes(id))return modal(`<div class="tag">${T(price===-1?"evOnly":"gems")}</div><h2>${esc((L.cos||{})[id]||id)}</h2><div class="pvbig">${cosPreview(kind,it)}</div><p>${T(price===-1?"gemItemP":"gemSpecialP")}</p><button class="bigbtn gemb" data-act="cosgem" data-v="${kind}:${id}">${T("buyFor")} ${IC("gema")}${gemPrice(it)}</button><button class="bigbtn ghost" data-act="close">${T("cancel")}</button>`);
  if(save.inv.includes(id)||!price){if(!save.inv.includes(id))save.inv.push(id);save.eq[kind]=id;persist();applyCos();sfx("ok");return render()}
  modal(`<h2>${esc((L.cos||{})[id]||id)}</h2><div class="pvbig">${cosPreview(kind,it)}</div><button class="bigbtn gold" data-act="cosbuy" data-v="${kind}:${id}">${T("buyFor")} ${IC("moneda")}${price}</button><button class="bigbtn ghost" data-act="close">${T("cancel")}</button>`)}
function cosBuy(kind,id){const price=cosItem(kind,id)[1];if(save.coins<price)return needCoins();save.coins-=price;save.inv.push(id);save.eq[kind]=id;persist();applyCos();sfx("coin");closeModal();render();banner(T("boughtOk"),"small good")}
/* ===== gemas: la moneda rara. Se ganan en cofres especiales y eventos, compran exclusivos y el pase del evento (theme.json gems) ===== */
function cosGem(kind,id){const it=cosItem(kind,id),gp=gemPrice(it);if(it[1]>=0||save.inv.includes(id))return;if((save.gems||0)<gp)return needGems();save.gems-=gp;save.inv.push(id);save.eq[kind]=id;persist();applyCos();sfx("coin");closeModal();render();banner(T("boughtOk"),"small good")}
function needGems(){modal(`<img class="gembig" src="img/icons/gema.webp" alt=""><h2>${T("needGems")}</h2><p>${T("gemsHow")}</p><button class="bigbtn ghost" data-act="shopgo">${T("navShop")}</button><button class="bigbtn ghost" data-act="close">${T("close")}</button>`)}
function gemsInfo(){modal(`<img class="gembig" src="img/icons/gema.webp" alt=""><h2>${T("gems")}</h2><div class="gemn">${IC("gema")}<b>${fmtN(save.gems||0)}</b></div><p>${T("gemsWhat",{n:GEM.item,p:GEM.pass})}</p><p class="note">${T("gemsHow")}</p><button class="bigbtn" data-act="close">${T("close")}</button>`)}
/* premio con botón para duplicar; con premium se duplica solo, sin video ni botón */
function x2Box(coins){if(!coins)return "";if(save.noAds){save.coins+=coins;persist();return `<div class="coins">${IC("moneda")}+${coins*2} <small>×2</small></div>`}
  return `<div class="coins">${IC("moneda")}+${coins}</div><button class="bigbtn gold x2b" data-act="x2" data-v="${coins}">▶ ${T("x2coins",{n:coins})}</button>`}
function needCoins(){modal(`<h2>${T("needCoins")}</h2><p>${T("needCoinsP")}</p>${save.noAds?"":`<button class="bigbtn gold" data-act="adcoins">${T("adCoins",{n:D.adCoins||100})}</button>`}<button class="bigbtn ghost" data-act="shopgo">${T("navShop")}</button><button class="bigbtn ghost" data-act="close">${T("close")}</button>`)}

/* ===== torneos: 8 jugadores, cuartos, semis, final y 3.er puesto =====
   La entrada de todos forma el pozo. La organización se queda con el 10 % y el resto se reparte 1.º/2.º/3.º. */
const CUPS=[{fee:100,d:[1,1,1,2],acc:.45},{fee:250,d:[1,2,2,2],acc:.55},{fee:500,d:[2,2,2,3],acc:.62},{fee:1000,d:[2,2,3,3],acc:.68},{fee:2500,d:[2,3,3,3],acc:.75}];
const CUP_N=8,CUP_HOUSE=.10,CUP_SPLIT=[.55,.25,.10];
const cupPrize=(c,p)=>Math.round(CUPS[c].fee*CUP_N*CUP_SPLIT[p]);
const cupName=i=>(L.cups||[])[i]||("Copa "+(i+1));
const cupImg=i=>`img/trofeos/copa${i+1}.webp`;
let CUP=null;
function cupsBox(){return `<div class="list">${CUPS.map((c,i)=>{const t=(save.cups||{})[i]||[0,0,0];
  return `<div class="offer cup"><img class="cupimg" src="${cupImg(i)}" alt=""><div><b>${esc(cupName(i))}</b><small>${T("cupEntry")}: ${IC("moneda")}${c.fee}</small><small>🥇${cupPrize(i,0)} · 🥈${cupPrize(i,1)} · 🥉${cupPrize(i,2)}</small>${t[0]+t[1]+t[2]?`<small class="won">🏆 ${t[0]} · 🥈 ${t[1]} · 🥉 ${t[2]}</small>`:""}</div><button class="bigbtn" data-act="cupinfo" data-v="${i}">${T("play")}</button></div>`}).join("")}</div>`}
function cupInfo(i){const c=CUPS[i];
  modal(`<img class="cupbig" src="${cupImg(i)}" alt=""><h2>${esc(cupName(i))}</h2><p>${T("cupP",{n:CUP_N})}</p>
  <div class="prz"><div><span>🥇</span><b>${IC("moneda")}${cupPrize(i,0)}</b></div><div><span>🥈</span><b>${IC("moneda")}${cupPrize(i,1)}</b></div><div><span>🥉</span><b>${IC("moneda")}${cupPrize(i,2)}</b></div></div>
  <button class="bigbtn gold" data-act="cupgo" data-v="${i}">${T("cupPay")} ${IC("moneda")}${c.fee}</button><button class="bigbtn ghost" data-act="close">${T("cancel")}</button>`)}
/* rivales con nombre de usuario creíble (nombre + número, nombre_apellido...), según idioma y país; el mismo nivel siempre tiene el mismo */
/* rivales de los niveles: nombres de equipo inventados según la zona; en duelos y copas se usan nombres de usuario (botName) */
function teamName(seed,zi){const B=(D.teams||{})[LG]||(D.teams||{}).es;if(!B)return botName(seed);let h=Math.imul(seed+0x9E3779B1,0x85EBCA6B)>>>0;const r=m=>{h=Math.imul(h^h>>>15,0x2C1B3C6D)>>>0;h=(h+0x6D2B79F5)>>>0;return h%m};r(5);
  const fs=B.f[Math.min(zi,B.f.length-1)];return fs[r(fs.length)].replace("{p}",B.p[r(B.p.length)])}
function botName(seed){const B=D.bots||{},k=LG==="es"?((save.country==="ES")?"esES":"es"):LG,[N,A,Wd]=B[k]||B.es||[["Jugador"],["x"],["Crack"]];
  let h=Math.imul(seed+0x632BE5AB,0x85EBCA6B)>>>0;h^=h>>>13;h=Math.imul(h,0xC2B2AE35)>>>0;const r=m=>{h=(h+0x6D2B79F5)>>>0;let t=Math.imul(h^h>>>15,1|h);t^=t+Math.imul(t^t>>>7,61|t);return ((t^t>>>14)>>>0)%m};r(7);r(11);const n=N[r(N.length)],a=A[r(A.length)],plain=n.normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  const yy=String(r(2)?80+r(20):r(13)).padStart(2,"0"),num=[5,7,8,9,10,11,14,17,19,22,23,33,77,99][r(14)],w=Wd[r(Wd.length)],wl=w.toLowerCase();
  return [`${n}${yy}`,`${plain.toLowerCase()}_${a}`,`${n}${a[0].toUpperCase()}`,`${plain.toLowerCase()}.${a}${r(2)?num:""}`,`${plain}${num}`,`${plain.toLowerCase()}${a}${yy}`,w,`${w}${num}`,`${wl}_${yy}`,`${w}${plain}`,`xX${w}Xx`.slice(0,r(4)?0:99)||`${wl}${num}`,`${w}_${a}`][r(12)]}
function cupStart(i){const c=CUPS[i];if(save.coins<c.fee)return needCoins();save.coins-=c.fee;persist();sfx("coin");closeModal();
  const base=Math.floor(Math.random()*1e6),names=[0,1,2,3].map(k=>botName(base+k*7919));
  CUP={i,round:0,opps:names.slice(0,4),done:[]};cupMatch()}
function cupMatch(){const c=CUPS[CUP.i],r=CUP.round,opp=CUP.opps[r];G=null;
  CUP.go=()=>{h2hStart({opp:botOpp(opp,c.acc+(r===2?.05:0)),ko:true,boost:c.d[Math.min(3,r)]>=3?1:0,tag:`${cupName(CUP.i)} · ${T("cupRound")[r]}`,onEnd:x=>cupEnd(x.win)});G.cup=true};
  modal(`<div class="tag">${esc(cupName(CUP.i))}</div><h2>${T("cupRound")[r]}</h2><p>${T("vs")} <b>${esc(opp)}</b></p>${cupBracket()}<button class="bigbtn" data-act="cupplay">${T("play")}</button>`)}
function cupBracket(){const r=CUP.round;return `<div class="brk">${[0,1,2].map(k=>`<i class="${k<r&&r!==3||(r===3&&k<2)?"ok":k===Math.min(r,2)?"cur":""}">${T("cupShort")[k]}</i>`).join("")}</div>`}
/* después de cada pregunta del torneo: el rival también responde */
function cupAfterQ(g,right){const bot=Math.random()<g.acc;
  if(g.pen){g.penN=(g.penN||0)+1;if(right!==bot||g.penN>=5){const win=right!==bot?right:Math.random()<.5;return cupEnd(win)}
    g.qs.push(pickQ(CUPS[CUP.i].d[3],"cup"));return false}
  if(bot)g.them++;return null}
function cupEnd(win){const r=CUP.round;G=null;let place=0,next=null;
  if(r===0){if(win)next=1}else if(r===1){next=win?2:3}else if(r===2)place=win?1:2;else place=win?3:4;
  if(next!==null){CUP.round=next;sfx(win?"crowd":"bad",win?2:0);const t=win?T("cupWinT"):T("cupSemiLoss");
    return modal(`<h2>${t}</h2>${cupBracket()}<button class="bigbtn" data-act="cupnext">${T("cupNext")}</button>`)}
  const i=CUP.i;CUP=null;if(place>=1&&place<=3){const prize=cupPrize(i,place-1);save.coins+=prize;save.cups=save.cups||{};const t=save.cups[i]||[0,0,0];t[place-1]++;save.cups[i]=t;persist();sfx("crowd",2);haptic("goal");
    modal(`<img class="cupbig ${place===1?"":"p"+place}" src="${cupImg(i)}" alt=""><h2>${T("cupPlace")[place]}</h2><p>${esc(cupName(i))}</p><div class="coins">${IC("moneda")}+${prize}</div><p class="note">${T("cupToRoom")}</p><button class="bigbtn" data-act="closerender">${T("continue")}</button><button class="bigbtn ghost" data-act="room">${T("trophyRoom")}</button>${repBtn()}`);
    return prizeFly(save.coins-prize,place===1?"campeon":null)}
  persist();modal(`<h2>${T("cupOut")}</h2><p>${place===4?T("cupFourth"):T("cupOutP")}</p><button class="bigbtn" data-act="closerender">${T("continue")}</button>${repBtn()}`)}

/* ===== sala de trofeos ===== */
/* sala de trofeos: además de las copas, las sedes ganadas y las zonas conquistadas (final de la zona ganada) */
function trophyExtra(){const won=(save.sede&&save.sede.won)||{},ns=SEDES.filter((_,i)=>won[i]>0).length,zs=ZS.map((z,i)=>({z,i,ok:save.stars[ZST[i]+ZLEN[i]-1]>0})),nz=zs.filter(x=>x.ok).length;
  return `<div class="sect">${T("trSedes")} · ${ns}/${SEDES.length}</div><div class="room plq">${SEDES.map((_,i)=>{const n=won[i]||0;return `<div class="tpl ${n?"on":""}"><i style="background-image:url(${sedeImg(i)})"></i><b>${esc(sedeName(i))}</b><small>${n?"🏆 ×"+n:T("trophyNone")}</small></div>`}).join("")}</div>
  <div class="sect">${T("trZonas")} · ${nz}/${ZS.length}</div><div class="room plq">${zs.map(({z,i,ok})=>`<div class="tpl ${ok?"on":""}"><i style="background-image:url(${z.background})"></i><b>${esc(zShort(z))}</b><small>${ok?"★ "+T("zone")+" "+(i+1):T("trophyNone")}</small></div>`).join("")}</div>`}
function trophyRoom(){const cups=save.cups||{};return `<div class="sect">${T("trophyRoom")}</div><div class="room">${CUPS.map((c,i)=>{const t=cups[i]||[0,0,0],any=t[0]+t[1]+t[2];
  return `<div class="tro ${t[0]?"gold":any?"some":""}"><img src="${cupImg(i)}" alt=""><b>${esc(cupName(i))}</b><small>${any?`🏆${t[0]} 🥈${t[1]} 🥉${t[2]}`:T("trophyNone")}</small></div>`}).join("")}</div>${Object.keys(save.evCups||{}).length?`<div class="sect">${T("evCupsT")}</div><div class="room">${Object.entries(save.evCups).map(([id,n])=>{const e=EVL.find(x=>x.id===id);return e?`<div class="tro gold evc"><img src="img/trofeos/${e.cup}.webp" alt=""><b>${esc(evName(e))}</b><small>🏆 ×${n}</small></div>`:""}).join("")}</div>`:""}${trophyExtra()}`}


/* ===== premios diarios (racha de 7 días) y eventos semanales automáticos =====
   Eventos: calendario fijo en theme.json events.list, uno por semana (lunes a domingo), rota solo por fecha.
   Cada evento: acción con puntos x2 (focus), fila gratis y fila del pase con premios elegidos a mano, copa del evento y objeto exclusivo. */
const EVD=D.events||{tiers:[],pts:{},list:[],login:[]},EVL=EVD.list;
const evWeek=()=>{const d=new Date(),m=new Date(2026,0,5);return Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(2026,0,5))/6048e5)};
const EVERY=EVD.every||1,evOn=()=>EVL.length>0&&evWeek()%EVERY===0;
const evAt=w=>EVL[((Math.floor(w/EVERY)%EVL.length)+EVL.length)%EVL.length]||{id:"x",cup:"copa1",free:[],vip:[],rule:["fast"]};
const curEv=()=>evAt(evWeek()),nextEv=()=>evAt(evWeek()+EVERY-(evWeek()%EVERY||EVERY)+(evOn()?0:0));
const evName=e=>((L.events||{})[e.id]||[e.id])[0],evDesc=e=>((L.events||{})[e.id]||["",""])[1];
function evState(){const k=evWeek(),e=curEv();if(!save.ev||save.ev.k!==k)save.ev={k,id:e.id,pts:0,f:[],v:[],pass:false};return save.ev}
function evAdd(act){if(!evOn())return;const s=evState(),e=curEv(),p=(EVD.pts[act]||0)*(e.focus===act?2:1);s.pts+=p}
const evEnds=()=>{const d=new Date(),day=(d.getDay()+6)%7,end=new Date(d.getFullYear(),d.getMonth(),d.getDate()+7-day);return end-d};
function evClaimable(){if(!evOn())return 0;const s=evState(),e=curEv();let n=0;EVD.tiers.forEach((t,i)=>{if(s.pts>=t){if(!s.f.includes(i))n++;if(s.pass&&!s.v.includes(i))n++}});return n}
function przIcon(c){const t=c[0],v=c.slice(1);
  if(c==="cup"){const e=curEv();return [`img/trofeos/${e.cup}.webp`,T("evCupS")]}
  if(c==="box")return ["img/icons/cofre.webp",T("chestS")];
  if(t==="c")return ["img/icons/moneda.webp",v];if(t==="g")return ["img/icons/gema.webp",v];if(t==="l")return ["img/icons/corazon.webp","×"+v];
  if(t==="p")return ["img/cartas/sobre.webp","×"+v];if(t==="d")return ["img/cartas/sobre-dt.webp","×"+v];
  if(t==="k"){const[i,r]=cpar(v);return [`img/cartas/${(PL[i]||PL[0]).img}.webp`,T("rar_"+r)]}
  if(t==="e"||t==="x")return [null,T("evExcl")];return ["img/icons/estrella.webp",c]}
function przGive(c){for(const part of c.split("+")){const t=part[0],v=part.slice(1);
  if(part==="cup"){const e=curEv();save.evCups=save.evCups||{};save.evCups[e.id]=(save.evCups[e.id]||0)+1}
  else if(t==="c")save.coins+=+v;else if(t==="g")save.gems=(save.gems||0)+ +v;else if(t==="l")addLives(+v);else if(t==="p")save.packs=(save.packs||0)+ +v;else if(t==="d")save.dtPacks=(save.dtPacks||0)+ +v;
  else if(t==="k")addCard(v);else if(t==="e"){if(!save.inv.includes(part))save.inv.push(part)}}}
/* ===== premios con animación: monedas que vuelan, pantalla de recompensa y cofre ===== */
const RM=()=>save.a11y.calm||matchMedia("(prefers-reduced-motion: reduce)").matches;
const FXIMG={};const fxImg=src=>FXIMG[src]||(FXIMG[src]=Object.assign(new Image(),{src}));
const fxSprite=stops=>{const k=document.createElement("canvas");k.width=k.height=64;const g=k.getContext("2d"),r=g.createRadialGradient(32,32,0,32,32,32);stops.forEach(([o,c])=>r.addColorStop(o,c));g.fillStyle=r;g.fillRect(0,0,64,64);return k};
let FXS=null;const fxS=()=>FXS||(FXS={ember:fxSprite([[0,"#fff6d0"],[.2,"#ffb040"],[.5,"rgba(255,120,0,.35)"],[1,"rgba(255,120,0,0)"]]),glow:fxSprite([[0,"rgba(255,230,140,.9)"],[.4,"rgba(255,190,60,.35)"],[1,"rgba(255,160,0,0)"]])});
/* un solo lienzo encima de todo, que se apaga cuando no queda nada animándose */
const FX=(()=>{let cv=null,cx=null,P=[],run=false,last=0,dpr=1;
  function size(){dpr=Math.min(2,devicePixelRatio||1);cv.width=innerWidth*dpr;cv.height=innerHeight*dpr}
  function tick(t){const dt=Math.min(.05,(t-last)/1000);last=t;cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,innerWidth,innerHeight);
    for(let i=P.length-1;i>=0;i--)if(P[i].step(dt,cx)===false)P.splice(i,1);
    if(P.length)requestAnimationFrame(tick);else{run=false;cv.remove()}}
  return {add(p){if(!cv){cv=document.createElement("canvas");cv.className="fxc";cx=cv.getContext("2d");addEventListener("resize",()=>cv&&size())}
    if(!cv.isConnected){document.body.appendChild(cv);size()}P.push(p);if(!run){run=true;last=performance.now();requestAnimationFrame(tick)}},clear(){P=[]}}})();
const ctr=el=>{const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}};
/* contadores: el de la barra de arriba si se ve; si no, uno flotante arriba a la derecha */
const HUDK={c:["moneda","gold"],g:["gema","gem"],l:["corazon",""],p:[null,""],s:["estrella",""]};
function hudCounter(k,from){const real=[...document.querySelectorAll(`[data-k="${k}"]`)].find(e=>{const r=e.getBoundingClientRect();return r.width&&r.top>=0&&r.top<innerHeight&&!e.closest(".veil")});
  if(real){const s=real.querySelector("span");if(s)s.textContent=fmtN(from);return {el:real,tmp:false}}
  const hud=document.querySelector(".fxhud")||Object.assign(document.createElement("div"),{className:"fxhud"});if(!hud.isConnected)document.body.appendChild(hud);
  let el=hud.querySelector(`[data-hk="${k}"]`);if(!el){const[ic,cls]=HUDK[k]||HUDK.s;el=document.createElement("span");el.className="chip "+cls;el.dataset.hk=k;
    el.innerHTML=`${ic?IC(ic):`<span class="pk-ic"></span>`}<span>${fmtN(from)}</span>`;hud.appendChild(el)}
  return {el,tmp:true}}
function hudDone(){clearTimeout(hudDone.t);hudDone.t=setTimeout(()=>{const h=document.querySelector(".fxhud");if(h){h.classList.add("out");setTimeout(()=>h.remove(),300)}},900)}
function bump(c,v){const s=c.el.querySelector("span:last-child");if(s)s.textContent=fmtN(v);c.el.classList.remove("hit");void c.el.offsetWidth;c.el.classList.add("hit")}
/* una moneda o premio: salta como fuente y después vuela en curva con estela hasta el contador */
function Flyer(o){const p={x:o.x,y:o.y,vx:o.vx,vy:o.vy,t:-(o.delay||0),ph:0,trail:[],spin:Math.random()*6,sz:o.size||26};
  const burstT=o.burst??.45,flyT=o.fly??.55;let sx,sy,c1x,c1y;
  p.step=(dt,c)=>{p.t+=dt;if(p.t<0)return;
    if(p.ph===0){p.vy+=1500*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(o.floor&&p.y>o.floor){p.y=o.floor;p.vy*=-.45;p.vx*=.7}
      if(p.t>=burstT){p.ph=1;p.t=0;sx=p.x;sy=p.y;const T=o.to();c1x=sx+(T.x-sx)*.15+(Math.random()-.5)*180;c1y=sy+Math.min(-80,(T.y-sy)*.2)-Math.random()*60}}
    else{const T=o.to(),u=Math.min(1,p.t/flyT),e=u*u*(1.6-.6*u),q=1-e;p.x=q*q*sx+2*q*e*c1x+e*e*T.x;p.y=q*q*sy+2*q*e*c1y+e*e*T.y;
      p.trail.push([p.x,p.y]);if(p.trail.length>11)p.trail.shift();if(u>=1){o.arrive&&o.arrive();return false}}
    p.spin+=dt*(p.ph?16:10);
    if(p.trail.length>1){c.save();c.globalCompositeOperation="lighter";c.lineCap="round";
      for(let i=1;i<p.trail.length;i++){const a=i/p.trail.length;c.strokeStyle=`rgba(255,${190+a*50|0},${80+a*80|0},${a*.75})`;c.lineWidth=a*p.sz*.42;c.beginPath();c.moveTo(...p.trail[i-1]);c.lineTo(...p.trail[i]);c.stroke()}c.restore()}
    const s=p.ph?1-.35*Math.min(1,p.t/flyT):Math.min(1,.4+p.t*5),im=o.img,w=p.sz,h=w*(im.naturalHeight/im.naturalWidth||1);
    c.save();c.translate(p.x,p.y);c.scale(s,s);
    if(p.ph){c.globalCompositeOperation="lighter";c.globalAlpha=.55;c.drawImage(fxS().glow,-w,-w,w*2,w*2);c.globalAlpha=1;c.globalCompositeOperation="source-over"}
    if(o.flip!==false)c.scale(Math.max(.25,Math.abs(Math.cos(p.spin))),1);
    if(im.complete&&im.naturalWidth)c.drawImage(im,-w/2,-h/2,w,h);c.restore()};
  return p}
function Ember(x,y){const p={x,y,vx:(Math.random()-.5)*70,vy:-40-Math.random()*90,l:1+Math.random()*1.4,t:0,r:1.5+Math.random()*2.5};
  p.step=(dt,c)=>{p.t+=dt;if(p.t>p.l)return false;p.x+=p.vx*dt+Math.sin(p.t*6+p.r)*.6;p.y+=p.vy*dt;c.globalCompositeOperation="lighter";c.globalAlpha=1-p.t/p.l;const d=p.r*6;c.drawImage(fxS().ember,p.x-d/2,p.y-d/2,d,d);c.globalAlpha=1;c.globalCompositeOperation="source-over"};return p}
function Ring(x,y){const p={t:0};p.step=(dt,c)=>{p.t+=dt;const u=p.t/.35;if(u>1)return false;c.save();c.globalCompositeOperation="lighter";c.strokeStyle=`rgba(255,220,120,${1-u})`;c.lineWidth=3*(1-u)+.5;c.beginPath();c.arc(x,y,6+u*22,0,7);c.stroke();c.restore()};return p}
/* lanza n piezas desde un punto hacia el contador k, que sube de "from" a "to" */
const FLYIMG={c:"img/icons/moneda.webp",g:"img/icons/gema.webp",l:"img/icons/corazon.webp",p:"img/cartas/sobre.webp",d:"img/cartas/sobre-dt.webp",s:"img/icons/estrella.webp"};
function flyTo(k,from,to,pt,opt={}){const cnt=hudCounter(k,from),add=to-from;
  if(RM()||!add){bump(cnt,to);if(cnt.tmp)hudDone();return}
  const m=opt.n||Math.min(10,Math.max(4,Math.round(Math.sqrt(Math.abs(add))))),img=fxImg(FLYIMG[k]||FLYIMG.s);let got=0;
  for(let j=0;j<m;j++){const a=-Math.PI/2+(Math.random()-.5)*(opt.spread||2.2),v=(opt.v||200)+Math.random()*200;
    FX.add(Flyer({img,x:pt.x+(Math.random()-.5)*(opt.jit||0),y:pt.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,burst:(opt.burst||.34)+Math.random()*.12,fly:.48+Math.random()*.15,delay:(opt.delay||0)+j*.035,
      size:k==="c"?26:30,flip:k==="c",floor:opt.floor,to:()=>ctr(cnt.el.querySelector("img,.pk-ic")||cnt.el),
      arrive:()=>{got++;bump(cnt,got===m?to:Math.round(from+add*got/m));const t=ctr(cnt.el.querySelector("img,.pk-ic")||cnt.el);FX.add(Ring(t.x,t.y));if(k==="c"||k==="g")sfx("coin");if(got===m&&cnt.tmp)hudDone()}}))}}
/* monedas que saltan de un elemento (el número del premio, un botón) y vuelan al contador */
function coinFly(el,from,to){if(!el||to===from)return;const pt=ctr(el);flyTo("c",from,to,pt,{v:260,spread:1.9,burst:.45,jit:40,floor:pt.y+30})}
/* valores de cada contador, para saber cuánto sumó un premio */
const cntVals=()=>({c:save.coins,g:save.gems||0,l:save.lives,p:save.packs||0,d:save.dtPacks||0});
/* pantalla de recompensa: destello, emblema, franja de luz y los premios; al tocar vuelan a sus contadores */
/* después de mostrar un resultado: las monedas del premio vuelan al contador y, si corresponde, aparece el cofre */
function prizeFly(from,chest){const go=()=>{const el=document.querySelector(".modal .coins");if(el&&save.coins>from)coinFly(el,from,save.coins);if(chest)setTimeout(()=>chestOpen(chest),RM()?200:1100)};setTimeout(go,RM()?50:450)}
function rewardFx(codes,opt={}){const before=cntVals();codes.forEach(c=>przGive(c));persist();const after=cntVals();
  const items=codes.flatMap(c=>c.split("+")).map(c=>{const[img,lab]=przIcon(c);return {c,img,lab,k:c[0]}});
  const ov=document.createElement("div");ov.className="rwd"+(RM()?" calm":"");
  ov.innerHTML=`<div class="dim"></div><div class="rays"></div><div class="eglow"></div><div class="streak"></div><div class="emb" style="background-image:url(${opt.emblem||"img/trofeos/copa-alas.webp"})"></div>
    <h4>${esc(opt.title||T("rewT"))}</h4>${opt.sub?`<p class="rsub">${esc(opt.sub)}</p>`:""}<div class="items">${items.map((it,i)=>`<div class="slot" style="--i:${i}">${it.img?`<img src="${it.img}" alt="">`:""}<b>${esc(it.k==="c"||it.k==="g"?"+"+fmtN(+it.lab):String(it.lab))}</b></div>`).join("")}</div><div class="star"></div><div class="tap">${T("tapGo")}</div>`;
  document.body.appendChild(ov);sfx("crowd",1.4);haptic("goal");
  if(opt.from){const s=ov.querySelector(".star"),p=ctr(opt.from);s.style.left=p.x+"px";s.style.top=p.y+"px"}else ov.querySelector(".star").classList.add("mid");
  requestAnimationFrame(()=>ov.classList.add("on"));
  let emberT=RM()?0:setInterval(()=>{for(let k=0;k<2;k++)FX.add(Ember(innerWidth*(.15+Math.random()*.7),innerHeight*(.35+Math.random()*.3)))},90);
  let ready=false,done=false;setTimeout(()=>{ready=true;ov.classList.add("ready")},RM()?200:1300+items.length*140);
  const collect=()=>{if(!ready||done)return;done=true;clearInterval(emberT);const its=[...ov.querySelectorAll(".items .slot")],pos=its.map(ctr);ov.classList.add("out");
    const seen={};items.forEach((it,i)=>{const k=it.k==="d"?"d":it.k;if(!(k in before)||seen[k])return;seen[k]=1;flyTo(k,before[k],after[k],pos[i],{delay:i*.12})});
    setTimeout(()=>ov.remove(),320);if(opt.then)setTimeout(opt.then,RM()?320:1500)};
  ov.addEventListener("click",collect);return ov}
/* cofre: aparece, se sacude al tocarlo, se abre con un destello y muestra la pantalla de recompensa */
const CHEST_WHY={racha:"chestRacha",campeon:"chestCamp",zona:"chestZona"};
function chestOpen(why,then,n=1){const codes=((D.chests||{})[why]||["c200","p1"]).map(c=>mulCode(c,n));
  const ov=document.createElement("div");ov.className="chest"+(RM()?" calm":"");
  ov.innerHTML=`<div class="dim"></div><div class="rays"></div><p class="ctag">${esc(T(CHEST_WHY[why]||"chestS"))}</p><h4>${T("chestT")}</h4><button class="cbox" aria-label="${T("chestTap")}"><img src="img/icons/cofre.webp" alt=""></button><div class="tap">${T("chestTap")}</div>`;
  document.body.appendChild(ov);requestAnimationFrame(()=>ov.classList.add("on"));sfx("whistle");
  let opened=false;ov.addEventListener("click",()=>{if(opened)return;opened=true;const b=ov.querySelector(".cbox");b.classList.add("shake");haptic("ok");
    setTimeout(()=>{b.classList.add("pop");sfx("coin");if(!RM())for(let i=0;i<24;i++){const p=ctr(b);FX.add(Ember(p.x+(Math.random()-.5)*120,p.y+(Math.random()-.5)*60))}
      setTimeout(()=>{rewardFx(codes,{title:T("chestT"),emblem:"img/icons/cofre.webp",from:b,then});ov.classList.add("out");setTimeout(()=>ov.remove(),300)},RM()?50:260)},RM()?50:650)})}
function przCell(c,cls,act){const kind=c[0]==="e"?(COS.grass.some(x=>x[0]===c)?"grass":"kit"):null,[img,lab]=przIcon(c);
  const pv=kind?`<div class="evpv">${cosPreview(kind,cosItem(kind,c))}</div>`:`<img src="${img}" alt="">`;
  return `<button class="evr ${cls}" ${act?`data-act="evclaim" data-v="${act}"`:"disabled"}>${pv}<b>${esc(String(lab))}</b>${cls.includes("now")?`<span class="evbtn">${T("evClaim")}</span>`:""}</button>`}
function evOff(){const n=evAt(evWeek()+1),d=new Date(),day=(d.getDay()+6)%7,left=7-day;
  modal(`<div class="evhd"><img src="img/trofeos/${n.cup}.webp" alt=""><div><h2>${T("evNextT")}</h2><span class="evtime">⏱ ${T("evStarts",{d:left})}</span></div></div><p><b>${esc(evName(n))}</b></p><p class="evd">${esc(evDesc(n))}</p><p class="note">${T("evRule_"+n.rule[0],{t:n.rule[1]||""})}</p><button class="bigbtn ghost" data-act="closerender">${T("back")}</button>`)}
function startEvQ(){const s=evState(),e=curEv();if(!evOn()||s.qd===today)return;s.qd=today;persist();const[rule,topic]=e.rule;
  let pool=GENERAL;if(rule==="hard")pool=GENERAL.filter(q=>q.d===3);if(rule==="topic")pool=GENERAL.filter(q=>q.t===topic||(topic==="Mundiales"&&q.t==="Historia"));if(pool.length<12)pool=GENERAL;
  const qs=shuffle(pool).slice(0,rule==="sd"?15:10);G={mode:"evq",rule,qs,i:0,ok:0,res:[],us:0,them:0,min:0,rival:evName(e),phase:"q",per:rule==="fast"?8:0};loader(()=>{G.q=G.qs[0];renderMatch()})}
function evQEnd(g){const pts=g.ok*4+(g.rule==="sd"&&g.ok===g.qs.length?20:0),s=evState();s.pts+=pts;persist();sfx("crowd",1.4);
  modal(`<h2>${T("evQEnd")}</h2><div class="fscore">${g.ok}/${g.rule==="sd"?g.res.length:g.qs.length}</div><div class="evpts">${IC("medalla1")}<b>+${pts}</b></div><button class="bigbtn" data-act="event">${T("evPrizes")}</button><button class="bigbtn ghost" data-act="closerender">${T("back")}</button>${repBtn()}`)}
function evModal(tab){if(!evOn())return evOff();const s=evState(),e=curEv(),ms=evEnds(),dd=Math.floor(ms/864e5),hh=Math.floor(ms/36e5)%24,max=EVD.tiers[EVD.tiers.length-1];
  const hd=`<div class="evhd"><img src="img/trofeos/${e.cup}.webp" alt=""><div><h2>${esc(evName(e))}</h2><span class="evtime">⏱ ${T("evLeft",{d:dd,h:hh})}</span></div></div><p class="evd">${esc(evDesc(e))}</p>
  <div class="evtabs"><button class="chip" data-act="event" data-v="prz" aria-pressed="${tab==="prz"}">${T("evPrizes")}</button><button class="chip" data-act="event" data-v="how" aria-pressed="${tab==="how"}">${T("evHow")}</button></div>
  <div class="evpts">${IC("medalla1")}<b>${T("evPts",{n:s.pts})}</b></div>
  <button class="evq ${s.qd===today?"done":""}" ${s.qd===today?"disabled":`data-act="evq"`}>${IC("silbato")}<div><b>${T("evQT")}</b><small>${s.qd===today?T("evQDone"):T("evRule_"+e.rule[0],{t:e.rule[1]||""})}</small></div></button>`;
  if(tab==="how"){modal(hd+`<div class="evhow">${Object.entries(EVD.pts).map(([k,p])=>`<div class="${e.focus===k?"foc":""}"><span>${T("evAct_"+k)}</span><b>+${p*(e.focus===k?2:1)}</b>${e.focus===k?`<small>${T("evx2")}</small>`:""}</div>`).join("")}</div><button class="bigbtn ghost" data-act="closerender">${T("back")}</button>`);return}
  const col=(row,i)=>{const t=EVD.tiers[i],got=row==="f"?s.f.includes(i):s.v.includes(i),ok=s.pts>=t,lock=row==="v"&&!s.pass,c=(row==="f"?e.free:e.vip)[i];
    const cls=`${row==="v"?"vip":""} ${got?"got":ok&&!lock?"now":""} ${lock?"lk":""}`;return przCell(c,cls,ok&&!got&&!lock?row+i:"")};
  const cols=EVD.tiers.map((t,i)=>`<div class="evc2">${col("f",i)}<div class="evmk ${s.pts>=t?"on":""}">${t}</div>${col("v",i)}</div>`).join("");
  modal(hd+`<div class="evrows"><div class="evlab"><span class="free">${IC("pelota")}${T("evFree")}</span><span class="vip">${IC("estrella")}${T("evPass")}</span></div><div class="evscroll"><div class="evbar"><i style="width:${Math.min(100,s.pts/max*100)}%"></i></div>${cols}</div></div>
  ${s.pass?"":`<div class="evcta">${IC("estrella")}<div><b>${T("evPassT")}</b><p>${T("evPassD")}</p></div></div><button class="bigbtn gold" data-act="evpass">${T("evPassBuy")}</button><button class="bigbtn gemb sm" data-act="evpassg">${T("evPassGems")} ${IC("gema")}${GEM.pass}</button>`}<button class="bigbtn ghost" data-act="closerender">${T("back")}</button>`);
  const sc=document.querySelector(".evscroll"),nx=document.querySelector(".evr.now")||document.querySelectorAll(".evr.got");if(sc){const el=nx&&(nx.length===undefined?nx:nx[nx.length-1]);if(el)sc.scrollLeft=Math.max(0,el.closest(".evc2").offsetLeft-60)}}
function evClaim(v){const s=evState(),e=curEv(),row=v[0],i=+v.slice(1);if(s.pts<EVD.tiers[i])return;
  const from=document.querySelector(`.evr[data-v="${v}"]`);let c;
  if(row==="f"){if(s.f.includes(i))return;s.f.push(i);c=e.free[i]}else{if(!s.pass||s.v.includes(i))return;s.v.push(i);c=e.vip[i]}
  sfx("coin");haptic("ok");rewardFx(row==="f"&&i===EVD.tiers.length-1&&GEM.evLast?[c,"g"+GEM.evLast]:[c],{from});evModal("prz")}
/* premios diarios: 7 días seguidos; si se corta, vuelve al día 1. Premium cobra doble; los demás pueden duplicar con un video */
const yday=()=>{const d=new Date();d.setDate(d.getDate()-1);return dkey(d)};
function loginState(){const l=save.login||(save.login={d:"",n:0});if(l.d!==today&&l.d!==yday())l.n=0;if(l.n>=7&&l.d!==today)l.n=0;return l}
const loginReady=()=>loginState().d!==today;
const mulCode=(c,n)=>n===1?c:c.split("+").map(x=>/^[clpd]\d+$/.test(x)?x[0]+(+x.slice(1)*n):x).join("+");
function loginCode(){const l=save.login;return EVD.login[(l.n-1+7)%7]||"c50"}
function loginGive(n=1,then){const c=loginCode();if(c==="box")return chestOpen("racha",then,n);rewardFx([mulCode(c,n)],{title:T("loginT"),sub:T("loginDay",{n:save.login.n}),then})}
function loginClaim(){const l=loginState();if(l.d===today)return;l.n++;l.d=today;persist();sfx("coin");haptic("goal");closeModal();loginGive(save.noAds?2:1,()=>{loginModal(true)})}
function loginModal(just){const l=loginState(),cur=l.d===today?l.n-1:l.n;
  const cell=(c,i)=>{const parts=c.split("+"),[img,lab]=przIcon(parts[0]),extra=parts[1]?przIcon(parts[1])[1]:"";
    return `<div class="lday ${i<cur||(i===cur&&l.d===today)?"got":i===cur?"now":""} ${i===6?"big":""}"><small>${T("loginDay",{n:i+1})}</small><img src="${img}" alt=""><b>${esc(lab+(extra?" + "+extra:""))}</b></div>`};
  modal(`<h2>${T("loginT")}</h2><p>${T("loginP")}</p><div class="lstr">${IC("llama")}${T("loginStreak",{n:l.d===today||l.d===yday()?l.n:0})}</div><div class="ldays">${EVD.login.map(cell).join("")}</div>
  <div class="lprem">${IC("estrella")}<b>${T("loginPrem")}</b></div>
  ${l.d!==today?`<button class="bigbtn" data-act="loginclaim">${IC("pelota")}${T("loginClaim",{n:l.n+1})}</button>`:just&&!save.noAds?`<button class="bigbtn gold" data-act="loginx2">▶ ${T("loginX2")}</button>`:`<p class="note">${T("loginDone",{n:l.n>=7?1:l.n+1})}</p>`}
  <button class="bigbtn ghost" data-act="closerender">${T("back")}</button>`);if(just){const g=document.querySelector(".lday.got:last-of-type")||document.querySelectorAll(".lday.got")[cur];sparkle(document.querySelectorAll(".lday")[cur],24)}}

/* ===== botón atrás del celular ===== */
let backAt=0;
function onBack(){if(document.querySelector(".vm,.title,.loader"))return;
  if(document.querySelector(".penov")){document.querySelector(".penov").remove();document.body.classList.remove("penon");PEN=null;return render()}
  if(G){const q=document.querySelector(".veil");if(q&&q.querySelector('[data-act="quityes"]'))return closeModal();if(q&&!q.querySelector('[data-act="tut"],[data-act="second"]'))return;return document.querySelector('[data-act="quit"]')?.click()}
  if(document.querySelector(".veil")){if(CUP&&document.querySelector('[data-act="cupplay"],[data-act="cupnext"]'))return modal(`<h2>${T("cupQuitT")}</h2><p>${T("cupQuitP")}</p><button class="bigbtn" data-act="close" onclick="">${T("quitNo")}</button><button class="bigbtn ghost" data-act="cupquit">${T("quitYes")}</button>`);return closeModal()}
  if(document.querySelector(".onb"))return;
  if(tab!=="inicio"){tab="inicio";return render()}
  const now=Date.now();if(now-backAt<2000){if(CAP.App)CAP.App.exitApp();return}backAt=now;banner(T("backExit"),"small")}
if(CAP.App)CAP.App.addListener("backButton",onBack);
document.addEventListener("keydown",e=>{if(e.key==="Escape")onBack()});

/* ===== cartas jugador: salen en sobres; cada jugador tiene un poder y la rareza da los usos =====
   Bronce 1 uso, plata 2, oro 3. Un sobre trae 3 cartas (70 % bronce, 25 % plata, 5 % oro).
   Casillas en el partido: zona 1 una sola, con video. Desde la zona 2, una libre por zona superada y una más con video.
   Premium: arranca con una fija y suma una por zona superada (sin videos). Máximo 4. Lo mismo en el modo DT. */
const CARD_ICON={ff:"½",t10:"⏱",sw:"🔄",sh:"🧤",ht:"💡",x2:"📺"},PL=D.cards||[],RAR=["b","p","o"],RUSE={b:1,p:2,o:3};
/* 6 cartas de poder (theme.json cards): Delantero −2 opciones, Defensa +tiempo (10/15/20 s según rareza), Medio cambia la pregunta,
   Arquero escudo (salva el próximo gol en contra; en el DT no baja la confianza), DT pista (la tribuna sopla: más confiable según rareza), VAR otro intento.
   Las claves del mazo son índice de carta + rareza (ej. "3o"). Las viejas cartas de jugador se pasan a la carta con el mismo poder. */
const TSEC={b:10,p:15,o:20},HTREL={b:.45,p:.6,o:.78};
if((save.cv||1)<2&&save.deck){const OLD=(D.players||[]).map(p=>p.pow),idx=pw=>Math.max(0,PL.findIndex(c=>c.pow===pw));
  const mv=o=>{const n={};for(const[k,v]of Object.entries(o||{})){const m=/^(\d+)([bpo])$/.exec(k);if(!m)continue;const nk=idx(OLD[+m[1]]||"ff")+m[2];n[nk]=(n[nk]||0)+v}return n};
  save.deck=mv(save.deck);save.cardUse=mv(save.cardUse);const dx={};for(const k of Object.keys(mv(save.dex)))dx[k]=1;save.dex=dx;save.hand=[];save.cv=2;persist()}
const PLN=i=>(L.players||[])[i]||"#"+(i+1),POS=p=>(L.pos||["ARQ","DEF","MED","DEL"])[p];
const cpar=k=>[+String(k).slice(0,-1),String(k).slice(-1)];
if(save.deck===undefined){save.deck={};save.packs=(save.packs||0)+1;save.welcome=true}
save.dex=save.dex||{};
const isDtK=k=>!!(PL[cpar(k)[0]]||{}).dt,ctxDt=()=>!!(G&&G.mode==="dt");
if(save.dtPacks===undefined)save.dtPacks=1;
function deckList(f){return Object.entries(save.deck||{}).filter(([k,u])=>u>0&&(f===undefined||isDtK(k)===f)).map(([k])=>k).sort((a,b)=>RAR.indexOf(cpar(b)[1])-RAR.indexOf(cpar(a)[1])||cpar(a)[0]-cpar(b)[0])}
function addCard(k){save.deck[k]=(save.deck[k]||0)+RUSE[cpar(k)[1]];save.dex[k]=1}
function drawCard(dt=false){const x=Math.random(),r=x<.05?"o":x<.30?"p":"b",ids=PL.map((c,i)=>!!c.dt===dt?i:-1).filter(i=>i>=0);return ids[Math.floor(Math.random()*ids.length)]+r}
const cardTxt=(pw,r,dt)=>{const[pn,pd]=(L.cards||{})[pw]||[pw,""];return [T((dt?"cardD_":"cardN_")+pw),String(pn).replace("{s}",TSEC[r]||10),pd]};
function cardHTML(k,cls="",uses){const[i,r]=cpar(k),c=PL[i]||PL[0],pw=c.pow,[nm,pn]=cardTxt(pw,r,c.dt),u=uses??(save.deck||{})[k]??RUSE[r];
  return `<div class="pcard r${r} ${cls}${c.dt?" dtc":""}" data-c="${pw}" style="--a:${c.col[0]};--b:${c.col[1]}"><div class="pc-hd"><b>${esc(nm)}</b><small>${esc(pn)}</small></div><img src="img/cartas/${c.img}.webp" alt="">${u>0?`<div class="pc-use">${u}</div>`:""}</div>`}
/* 3 lugares de cartas debajo de las preguntas.
   Cancha 1: el 1.º se abre con un video (también en medio de una pregunta); el 2.º y el 3.º se ven bloqueados hasta la cancha 2 y 3.
   Desde la cancha 2: el 1.º libre, el 2.º con video; desde la cancha 3 el 3.º también con video.
   Premium: libres según la cancha (1, 2 y 3). Estados: "free", "ad" o el número de cancha que lo desbloquea. */
function handSlots(zi){const ps=evOn()&&save.ev&&save.ev.k===evWeek()&&save.ev.pass,st=save.noAds?[0,1,2].map(k=>zi>=k?"free":k+1):[zi>=1?"free":"ad",zi>=1?"ad":2,zi>=2?"ad":3];if(ps)st[2]="free";return st}
let HAND=null;
const cardUse=k=>(save.cardUse||{})[k]||0;
function deckSorted(f){const by=save.deckSort||"fav",d=deckList(f);
  if(by==="fav")return d.sort((a,b)=>cardUse(b)-cardUse(a)||(save.deck[b]||0)-(save.deck[a]||0));
  if(by==="most")return d.sort((a,b)=>(save.deck[b]||0)-(save.deck[a]||0));
  return d}
const sortBar=()=>`<div class="dsort">${[["fav","sortFav"],["most","sortMost"],["rar","sortRar"]].map(([k,l])=>`<button class="chip" data-act="dsort" data-v="${k}" aria-pressed="${(save.deckSort||"fav")===k}">${T(l)}</button>`).join("")}</div>`;
function slotHTML(st,c,i,act){if(c)return `<button class="slot full" data-act="${act}" data-v="${i}">${cardHTML(c,"mini")}</button>`;
  if(typeof st==="number")return `<button class="slot lock" disabled>🔒<small>${T("slotLock",{n:st})}</small></button>`;
  if(st==="ad")return `<button class="slot ad" data-act="${act==="slotrm"?"slotad":"hslotad"}" data-v="${i}">▶<small>${T("slotAd")}</small></button>`;
  return `<button class="slot" ${act==="slotrm"?"disabled":`data-act="hslot" data-v="${i}"`}><small>${T("slotEmpty")}</small></button>`}
function handPick(then){const zi=G.zi||0,st=handSlots(zi),deck=deckSorted(ctxDt());if(!deck.length)return then(),void 0;
  if(!HAND||HAND.zi!==zi)HAND={zi,open:{},cards:[null,null,null]};
  const can=k=>st[k]==="free"||(st[k]==="ad"&&HAND.open[k]);
  if(!HAND.touched){const pref=(save.hand||[]).filter(k=>deck.includes(k));HAND.cards=[0,1,2].map(k=>can(k)?pref.shift()||null:null)}
  HAND.cards=HAND.cards.map((c,k)=>c&&deck.includes(c)&&can(k)?c:null);
  const full=[0,1,2].every(k=>!can(k)||HAND.cards[k]);
  HAND.then=then;
  modal(`<h2>${T("cardsT")}</h2><p>${T("cardsP")}</p><div class="slots s3">${[0,1,2].map(k=>slotHTML(can(k)?"free":st[k],HAND.cards[k],k,"slotrm")).join("")}</div>${sortBar()}<div class="deck">${deck.map(c=>`<button class="dk" data-act="cardpick" data-v="${c}" ${full||HAND.cards.includes(c)?"disabled":""}>${cardHTML(c,"mini")}</button>`).join("")}</div>
  <button class="bigbtn" data-act="handgo">${IC("pelota")}${T("letsGo")}</button>`)}
function handGo(){const st=handSlots(HAND.zi);save.hand=HAND.cards.filter(Boolean);persist();
  G.hand=[0,1,2].map(k=>HAND.cards[k]?{k:HAND.cards[k],c:PL[cpar(HAND.cards[k])[0]].pow,r:cpar(HAND.cards[k])[1],used:false}:null);
  G.slots=[0,1,2].map(k=>st[k]==="ad"&&HAND.open[k]?"free":st[k]);HAND.touched=false;const t=HAND.then;closeModal();t()}
function handBar(){const g=G;if(!g||(g.mode!=="level"&&g.mode!=="dt"))return "";if(!g.slots)g.slots=handSlots(g.zi||0);if(!g.hand)g.hand=[null,null,null];if(!deckList(ctxDt()).length&&!g.hand.some(Boolean))return "";
  return `<div class="hand">${[0,1,2].map(i=>{const h=g.hand[i];if(h)return `<button class="hc ${h.used?"used":""}" data-act="usecard" data-v="${i}" ${h.used?"disabled":""}>${cardHTML(h.k,"mini",0)}</button>`;return slotHTML(g.slots[i],null,i,"hand")}).join("")}</div>`}
/* en medio de una pregunta: el reloj se frena mientras elegís la carta */
function midPick(i){const g=G;if(!g||busy)return;g.paused=true;const deck=deckSorted(ctxDt()).filter(c=>!g.hand.some(h=>h&&h.k===c));
  if(!deck.length){g.paused=false;return banner(T("noCards"),"small")}
  modal(`<h2>${T("cardsT")}</h2>${sortBar()}<div class="deck">${deck.map(c=>`<button class="dk" data-act="midcard" data-v="${i}:${c}">${cardHTML(c,"mini")}</button>`).join("")}</div><button class="bigbtn ghost" data-act="midclose">${T("back")}</button>`);G.midSlot=i}
function midSet(i,c){const g=G;closeModal();g.paused=false;g.slots[i]="free";g.hand[i]={k:c,c:PL[cpar(c)[0]].pow,r:cpar(c)[1],used:false};const b=document.querySelector(".hand");if(b)b.outerHTML=handBar()}
function useCard(i){const g=G,h=g&&g.hand&&g.hand[i];if(!h||h.used||busy||g.phase==="act")return;if(h.c==="sw"&&g.duel&&g.duel.live)return banner(T("dtLiveNoSw"),"small");h.used=true;sfx("coin");haptic("ok");save.cardUse=save.cardUse||{};save.cardUse[h.k]=(save.cardUse[h.k]||0)+1;
  save.deck[h.k]=Math.max(0,(save.deck[h.k]||0)-1);if(!save.deck[h.k])delete save.deck[h.k];persist();
  const b=document.querySelector(`.hc[data-v="${i}"]`);if(b){b.disabled=true;sparkle(b,16);if(!save.a11y.calm){const f=b.querySelector(".pcard")?.cloneNode(true);if(f){const r0=b.getBoundingClientRect();f.className+=" flyuse";f.style.cssText+=`;position:fixed;left:${r0.left}px;top:${r0.top}px;width:${r0.width}px;z-index:90`;document.body.appendChild(f);setTimeout(()=>f.remove(),900)}}b.classList.add("used")}
  banner(cardTxt(h.c,h.r)[1],"small good");
  if(g.mode==="dt")return dtCard(h.c,h.r);
  if(h.c==="sh")g.shield=true;
  if(h.c==="ht")return poll(g.q.o.map((_,k)=>k===g.q.c?1:0),h.r);
  if(h.c==="ff"){const q=g.q;shuffle([0,1,2,3].filter(k=>k!==q.c)).slice(0,2).forEach(k=>{const e=document.querySelector(`.ans[data-v="${k}"]`);if(e){e.disabled=true;e.classList.add("gone")}})}
  if(h.c==="t10")g.tl=(g.tl||0)+TSEC[h.r||"b"];
  if(h.c==="sw"){g.q=pickQ(g.q.d||2);clearInterval(tick);return renderMatch()}
  if(h.c==="x2")g.second=true}


/* pista del DT: la tribuna vota; la respuesta buena se lleva más votos cuanto mejor la rareza */
function poll(good,r){const n=good.length,rel=HTREL[r||"b"],w=good.map(x=>x?0:Math.random()+.2),sw=w.reduce((a,b)=>a+b,0)||1;
  const pct=good.map((x,k)=>x?rel:(1-rel)*w[k]/sw).map(v=>Math.round(v*100));
  document.querySelectorAll(".ans").forEach(b=>{const k=+b.dataset.v;if(isNaN(k)||k>=n||b.classList.contains("gone"))return;b.querySelector(".pollb")?.remove();b.insertAdjacentHTML("beforeend",`<span class="pollb"><i style="width:${pct[k]}%"></i><em>${pct[k]}%</em></span>`)})}
/* ===== Mis cosas: cartas, sobres, cosméticos y copas; las cartas se pueden vender por monedas ===== */
const SELL={b:10,p:25,o:60};
function mineView(){const deck=deckSorted(),cups=Object.values(save.cups||{}).reduce((a,t)=>a+(t[0]||0)+(t[1]||0)+(t[2]||0),0),cos=(save.inv||[]).length;
  modal(`<h2>${T("mineT")}</h2><div class="mine"><div><b>${(save.packs||0)+(save.dtPacks||0)}</b><small>${T("minePacks")}</small></div><div><b>${deck.reduce((a,k)=>a+(save.deck[k]||0),0)}</b><small>${T("mineUses")}</small></div><div><b>${cos}</b><small>${T("mineCos")}</small></div><div><b>${cups}</b><small>${T("mineCups")}</small></div></div>
  ${(save.packs||0)>0?`<button class="bigbtn gold" data-act="pack">${T("packOpen")}</button>`:""}${(save.dtPacks||0)>0?`<button class="bigbtn gold dtb" data-act="pack" data-v="dt">${T("dtPackT")} (${save.dtPacks})</button>`:""}
  <div class="sub">${T("mineCards")}</div>${deck.length?sortBar()+`<div class="list minel">${deck.map(k=>{const r=cpar(k)[1];return `<div class="offer mrow">${cardHTML(k,"mini")}<div><b>${T("usesN",{n:save.deck[k]})}</b><small>${T("mineUsed",{n:cardUse(k)})}</small></div><button class="bigbtn sm sellb" data-act="sell" data-v="${k}"><small>${T("sell")}</small><span>${IC("moneda")}${SELL[r]}</span></button></div>`}).join("")}</div>`:`<p class="note">${T("noCards")}</p>`}
  <button class="bigbtn ghost" data-act="closerender">${T("back")}</button>`)}
/* ===== sobres ===== */
const PK=dt=>dt?"dtPacks":"packs";
function packModal(dt=false){const n=save[PK(dt)]||0;if(n<=0)return closeModal();const tt=dt?T("dtPackT"):T("packT");
  modal(`<h2>${tt}</h2><p>${T("packTap")}</p><button class="pack art${dt?" dtp":""}" data-act="packopen" data-v="${dt?"dt":""}" aria-label="${T("packOpen")}"><img src="img/cartas/${dt?"sobre-dt":"sobre"}.webp" alt=""><b>${tt}</b><small>3 ×</small></button><p class="note">${T("packs",{n})}</p>`)}
function packOpen(dt=false){const pk=PK(dt);if((save[pk]||0)<=0)return;const p=document.querySelector(".pack");if(p&&!save.a11y.calm){p.classList.add("tear");p.disabled=true}
  const ks=[drawCard(dt),drawCard(dt),drawCard(dt)];save[pk]--;ks.forEach(addCard);persist();sfx("coin");haptic("goal");
  setTimeout(()=>{modal(`<h2>${dt?T("dtPackT"):T("packT")}</h2><div class="reveal">${ks.map((k,i)=>`<div class="flip3 f${cpar(k)[1]}" style="--d:${.25+i*.45}s"><div class="burst"></div><div class="fin"><img class="fback" src="img/cartas/dorso.webp" alt="">${cardHTML(k,"",RUSE[cpar(k)[1]])}</div></div>`).join("")}</div>
  ${save[pk]>0?`<button class="bigbtn gold" data-act="pack" data-v="${dt?"dt":""}">${T("packAgain")} (${save[pk]})</button>`:""}<button class="bigbtn ghost" data-act="closerender">${T("continue")}</button>`);
  ks.forEach((k,i)=>{const r=cpar(k)[1];if(r!=="b")setTimeout(()=>{const e=document.querySelectorAll(".reveal .pcard")[i];if(e){sparkle(e,r==="o"?30:14);sfx(r==="o"?"net":"coin")}},(save.a11y.calm?0:(.25+i*.45+.5)*1000))})},save.a11y.calm?0:650)}
function album(){const sec=dt=>{const all=[];PL.forEach((c,i)=>{if(!!c.dt===dt)for(const r of RAR)all.push(i+r)});return all},A=[...sec(false),...sec(true)],got=A.filter(k=>save.dex[k]).length;
  const grid=all=>`<div class="album">${all.map(k=>save.dex[k]?`<div class="al">${cardHTML(k,"mini")}<small>${(save.deck||{})[k]?T("usesN",{n:save.deck[k]}):"—"}</small></div>`:`<div class="al"><div class="pcard back mini"><img src="img/cartas/dorso.webp" alt=""><span>?</span></div><small>&nbsp;</small></div>`).join("")}</div>`;
  modal(`<h2>${T("albumT")}</h2><p>${T("albumD",{n:got,t:A.length})}</p><div class="sub">${T("albumPl")} · <small>${T("onlyPl")}</small></div>${grid(sec(false))}<div class="sub">${T("albumDt")} · <small>${T("onlyDt")}</small></div>${grid(sec(true))}
  ${(save.packs||0)>0?`<button class="bigbtn gold" data-act="pack">${T("packOpen")} (${save.packs})</button>`:""}${(save.dtPacks||0)>0?`<button class="bigbtn gold dtb" data-act="pack" data-v="dt">${T("dtPackT")} (${save.dtPacks})</button>`:""}<button class="bigbtn ghost" data-act="close">${T("back")}</button>`)}
function buyPack(dt=false){const pr=D.packPrice||300;if(save.coins<pr)return needCoins();save.coins-=pr;save[PK(dt)]=(save[PK(dt)]||0)+1;persist();packModal(dt)}

/* ===== pelotas de la suerte: una vez por día, 9 pelotas, una se elige ===== */
function ballPrizes(){return [...Array(9)].map(()=>{const x=Math.random();return x<.3?["card",drawCard()]:x<.75?["coins",[30,50,80,120][Math.floor(Math.random()*4)]]:["life",Math.random()<.75?1:2]})}
function prizeHTML([t,v],mine){return `<div class="prz ${mine?"przw":""}">${t==="card"?`<span class="pc-mini r${cpar(v)[1]}"><img src="img/cartas/${(PL[cpar(v)[0]]||PL[0]).img}.webp" alt=""></span>`:t==="coins"?IC("moneda")+"<b>"+v+"</b>":IC("corazon")+"<b>+"+v+"</b>"}</div>`}
function dailyBalls(){if(save.ballDay===today)return;BALLS=ballPrizes();
  modal(`<h2>${T("ballsT")}</h2><p>${T("ballsP")}</p><div class="balls">${BALLS.map((_,i)=>`<button class="bl" data-act="ball" data-v="${i}" style="animation-delay:${i*.07}s"><img src="img/icons/pelota-suerte.webp" alt=""></button>`).join("")}</div>`)}
let BALLS=null;
function pickBall(i){if(save.ballDay===today||!BALLS)return;save.ballDay=today;const[t,v]=BALLS[i];let msg="";
  if(t==="card"){addCard(v);msg=T("ballCard")}if(t==="coins"){save.coins+=v;msg=T("ballCoins",{n:v})}if(t==="life"){addLives(v);msg=T("ballLife",{n:v})}
  persist();sfx("coin");haptic("ok");
  document.querySelectorAll(".bl").forEach((b,k)=>{b.disabled=true;b.innerHTML=prizeHTML(BALLS[k],k===i);b.classList.add(k===i?"won":"dim")});document.querySelector(".balls")?.classList.add("done");
  const box=document.querySelector(".balls");if(box)box.insertAdjacentHTML("afterend",`<div class="ballwin">${t==="card"?cardHTML(v,"",RUSE[cpar(v)[1]]):""}<b>${esc(msg)}</b></div><button class="bigbtn" data-act="closerender">${T("continue")}</button>`);
  sparkle(document.querySelector(".bl.won"),18)}

/* ===== penal: arco transparente sobre la app, arquero = dos guantes con ojitos ===== */
function penLeft(){if(save.penDay!==today){save.penDay=today;save.penUsed=0;save.penAd=0}return Math.max(0,(save.noAds?2:1)+save.penAd-save.penUsed)}
const GLOVE=s=>`<g transform="scale(${s},1)"><path d="M-14 18v-22c0-4 2-6 5-6v-6c0-3 5-3 5 0v-3c0-3 5-3 5 0v3c0-3 5-3 5 0v8c2-4 7-3 6 1l-4 12v13z" fill="#00E676" stroke="#063" stroke-width="2.2" stroke-linejoin="round"/><rect x="-15" y="16" width="25" height="8" rx="3" fill="#0B132B" stroke="#063" stroke-width="2"/><path d="M-9 4h12" stroke="#063" stroke-width="2" stroke-linecap="round" opacity=".6"/></g>`;
let PEN=null;
function penalty(){closeModal();document.querySelector(".penov")?.remove();penLeft();PEN={busy:false};
  const el=document.createElement("div");el.className="penov";
  el.innerHTML=`<button class="penx" data-act="penclose" aria-label="${T("back")}">✕</button><div class="penhud"><b>${T("penT")}</b><small id="penl">${T("penLeft",{n:penLeft()})}</small></div>
  <svg class="pengoal" viewBox="0 0 360 260"><g class="net" stroke="#fff" stroke-opacity=".28" stroke-width="1">${[...Array(15)].map((_,i)=>`<line x1="${40+i*20}" y1="60" x2="${40+i*20}" y2="200"/>`).join("")}${[...Array(7)].map((_,i)=>`<line x1="40" y1="${60+i*20}" x2="320" y2="${60+i*20}"/>`).join("")}</g>
  <path d="M40 200V60h280v140" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><line x1="10" y1="203" x2="350" y2="203" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>
  <g id="kp" transform="translate(180 150)"><g class="kidle"><image href="img/icons/guantes.webp" x="-62" y="-58" width="124" height="90"/><g id="pup"></g></g></g></svg>
  <img class="penball" id="pb" src="img/icons/pelota.webp" alt=""><div class="penmsg" id="pm">${T("penHint")}</div><div class="penbtns" id="pbt"></div>`;
  document.body.appendChild(el);document.body.classList.add("penon");penBtns();
  let st=null;el.addEventListener("pointerdown",e=>{if(e.target.closest("button"))return;st=[e.clientX,e.clientY,Date.now()]});
  el.addEventListener("pointerup",e=>{if(!st)return;const dx=e.clientX-st[0],dy=e.clientY-st[1];st=null;if(dy>-30)return;penShoot(dx,-dy)})}
function penBtns(){const b=$("#pbt");if(!b)return;const n=penLeft();$("#penl").textContent=T("penLeft",{n});
  b.innerHTML=n>0?"":(!save.noAds&&save.penAd<2?`<button class="bigbtn gold" data-act="penad">${T("penAd")}</button>`:`<p class="note">${T("penNone")}</p>`)}
function penShoot(dx,len){if(PEN.busy||penLeft()<=0)return;PEN.busy=true;save.penUsed++;persist();sfx("kick");haptic("ok");
  const svg=document.querySelector(".pengoal"),R=svg.getBoundingClientRect(),k=360/R.width;
  const tx=180+dx*k*1.15,ty=Math.max(20,200-(len*k-50)*.75);
  const out=tx<44||tx>316||ty<62;
  const zones=[[95,95],[95,165],[180,110],[180,165],[265,95],[265,165]],z=zones[Math.floor(Math.random()*zones.length)];
  const saved=!out&&Math.hypot(tx-z[0],ty-z[1])<62;
  const kp=$("#kp");kp.style.transition="transform .45s cubic-bezier(.2,.8,.3,1)";kp.setAttribute("transform",`translate(${z[0]} ${z[1]}) rotate(${(z[0]-180)/4})`);
  const pup=$("#pup");pup.setAttribute("transform",`translate(${Math.max(-3,Math.min(3,(tx-180)/40))} ${ty<120?-2:2})`);
  const pb=$("#pb"),B=pb.getBoundingClientRect(),sx=R.left+tx/k-(B.left+B.width/2),sy=R.top+ty/k-(B.top+B.height/2);
  pb.style.transition="transform .5s cubic-bezier(.15,.7,.3,1)";pb.style.transform=`translate(${sx}px,${sy}px) scale(.42) rotate(540deg)`;
  setTimeout(()=>{const m=$("#pm");
    if(saved){m.textContent=T("penSaved");m.className="penmsg bad";sfx("bad");haptic("bad");pb.style.transform+=` translate(${(tx-180)>0?80:-80}px,120px)`}
    else if(out){m.textContent=T("penWide");m.className="penmsg bad";sfx("bad")}
    else{m.textContent=T("penGoal");m.className="penmsg good";evAdd("pen");sfx("net");haptic("goal");document.querySelector(".net")?.classList.add("shake");save.packs=(save.packs||0)+1;persist();sparkle(m,24)}
    setTimeout(()=>{if(!document.querySelector(".penov"))return;
      if(!saved&&!out){document.querySelector(".penov").remove();document.body.classList.remove("penon");PEN=null;render();return packModal()}
      pb.style.transition="none";pb.style.transform="";kp.setAttribute("transform","translate(180 150)");pup.removeAttribute("transform");m.className="penmsg";m.textContent=T("penHint");PEN.busy=false;penBtns()},1500)},520)}

/* ===== MODO DT: sos el técnico =====
   Situaciones de partido y contra-tácticas (data/dt/situaciones.json, r: 2 bien, 1 arriesgado, 0 mal)
   + "encontrá el error" generado: un jugador mal ubicado en la pizarra.
   Confianza de la directiva arranca en 100: bien +5, arriesgado -15, mal -35, error mal tocado -25. En 0, despedido. */
const DTS=(await getJSON("data/dt/situaciones.json").catch(()=>[])).map(x=>{const tr=x[LG]||x.es;return {...x,q:sl(tr.q),o:tr.o.map(sl),x:sl(tr.x)}});
/* tipos nuevos del DT (modelos para revisar): leer la jugada, pelota parada, teoría */
const DTL=x=>{const tr=x[LG]||x.es;return {...x,q:sl(tr.q),o:(tr.o||[]).map(sl),x:sl(tr.x),ro:(tr.ro||[]).map(sl)}},SP=await getJSON("data/dt/pelota-parada.json").catch(()=>({zones:{},list:[]}));
DTS.push(...(await getJSON("data/dt/jugadas.json").catch(()=>[])).map(DTL),...(await getJSON("data/dt/teoria.json").catch(()=>[])).map(DTL),...SP.list.map(DTL),...(await getJSON("data/dt/formaciones.json").catch(()=>[])).map(DTL));
const DTM=new URLSearchParams(location.search).get("dtm"),dtModel=()=>DT_TYPES.includes(DTM)&&DTM!=="err"?dtPick(DTM,3,3):dtMix(2);
save.dt=save.dt||{stars:{}};
const DT_ZL=20,DT_N=ZS.length*DT_ZL,dtZ=lv=>Math.floor(lv/DT_ZL),dtI=lv=>lv%DT_ZL,dtOpen=()=>save.noAds||save.stars[ZLEN[0]-1]>0;
const FMS=["4-4-2","4-3-3","4-2-3-1","3-5-2","5-3-2","4-1-4-1"];
function fmPos(f,top,bot){const ls=f.split("-").map(Number),n=ls.length,out=[{x:100,y:bot,l:-1}];
  ls.forEach((c,li)=>{const y=bot-(bot-top)*(li+1)/n,w=Math.min(156,(c-1)*46);for(let i=0;i<c;i++)out.push({x:c===1?100:100-w/2+w*i/(c-1),y,l:li})});
  const nums=[1],d=out.filter(p=>p.l===0).length,def={3:[6,2,4],4:[3,6,2,4],5:[3,6,2,5,4]}[d]||[2,3,4,6,5].slice(0,d);nums.push(...def);
  const rest=[5,8,7,11,10,9,4,6,2,3].filter(x=>!nums.includes(x));for(let i=nums.length;i<out.length;i++)nums.push(rest.shift()||i+1);
  out.forEach((p,i)=>p.n=nums[i]);return out}
function pitchSVG(inner,bg,vb){return `<svg class="board${bg?" img":""}" viewBox="${vb||"0 0 280 170"}"><defs><clipPath id="bclip"><rect x="2" y="2" width="276" height="166" rx="6"/></clipPath><marker id="ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker><filter id="chalk" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="1" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.4" result="d"/><feComposite in="d" in2="n" operator="arithmetic" k1="0" k2="1" k3="-.35" k4="0"/></filter></defs><rect x="2" y="2" width="276" height="166" rx="6" class="pf"/>${bg?`<image href="${bg}" x="2" y="2" width="276" height="166" preserveAspectRatio="none" clip-path="url(#bclip)"/>`:""}<g class="pl"><rect x="8" y="8" width="264" height="154"/><line x1="140" y1="8" x2="140" y2="162"/><circle cx="140" cy="85" r="20"/><rect x="8" y="45" width="34" height="80"/><rect x="238" y="45" width="34" height="80"/><rect x="8" y="68" width="12" height="34"/><rect x="260" y="68" width="12" height="34"/></g>${inner}</svg>`}
/* las posiciones se calculan en una cancha vertical (200x280) y se dibujan acostadas: tu equipo ataca hacia la derecha */
const chip=(p,cls,extra="")=>{const X=(280-p.y).toFixed(1),Y=(8+p.x*.77).toFixed(1);return `<g class="chip ${cls}" ${extra}><circle cx="${X}" cy="${Y}" r="8.5"/><text x="${X}" y="${(+Y+3.4).toFixed(1)}">${p.n}</text></g>`};
/* la jugada de la situación: se arma con palabras clave del texto (en español) — pelota, flechas, zona marcada, minuto y resultado */
function dtScene(q){const t=((q.es&&q.es.q)||"").toLowerCase(),has=(...w)=>w.some(x=>t.includes(x)),A=[],Z=[];let ball=null;
  const arr=(x1,y1,x2,y2,c="g",curve=0)=>{const mx=(x1+x2)/2,my=(y1+y2)/2-curve;A.push(`<path class="sa ${c}" d="M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}"/>`)};
  const zone=(x,y,w,h,c="g")=>Z.push(`<rect class="sz ${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/>`);
  const against=has("en contra","rival","te ","les ","del otro equipo")&&!has("a favor","tu equipo tiene");
  if(has("córner","corner","tiro de esquina")){if(has("a favor")||!against){ball=[270,12];arr(268,14,246,82,"y",-10);zone(238,45,34,80,"y")}else{ball=[10,12];arr(12,14,30,82,"r",-10);zone(8,45,34,80,"r")}}
  else if(has("tiro libre")){if(has("a favor")){ball=[205,70];arr(207,70,262,82,"y",18)}else{ball=[75,70];arr(73,70,18,82,"r",18)}}
  else if(has("penal")){const ag=has("en contra","te cobran","cobran un penal para el rival");ball=ag?[30,85]:[250,85];arr(ag?40:240,85,ag?14:266,80,ag?"r":"y")}
  else if(has("centro","centros","cabeza","aéreo")){if(has("te tiran","te llenan","centros del rival","rival tira","te cruzan","te llegan","te ganan de arriba")||(against&&!has("rival defiende","defiende muy bien"))){arr(70,18,24,80,"r",14);arr(70,152,24,92,"r",-14);zone(8,45,34,80,"r");ball=[72,18]}else{arr(210,18,254,80,"g",14);arr(210,152,254,92,"g",-14);zone(238,45,34,80,"g");ball=[208,18]}}
  else if(has("contraataque","contragolpe","de contra","contra ")){if(has("rival","te ","sufr","te llegan","te agarran")){arr(190,85,40,80,"r");arr(170,40,60,60,"r");ball=[190,85]}else{arr(80,85,240,85,"g");arr(100,130,220,110,"g");ball=[80,85]}}
  else if(has("presión","presiona","presionar","salida","hombre a hombre en tu salida")){if(has("rival","te presiona","te presionan","presionan")&&!has("presionás","presionar arriba")){zone(8,8,90,154,"r");arr(130,50,60,60,"r");arr(130,120,60,110,"r");ball=[40,85]}else{zone(182,8,90,154,"g");arr(150,50,220,60,"g");arr(150,120,220,110,"g");ball=[230,85]}}
  else if(has("pelotazo","pelota larga","pelotas largas","balón largo","juego largo")){arr(40,85,230,40,"y",30);ball=[40,85]}
  else if(has("banda","bandas","lateral","laterales","extremo","extremos","costado")){zone(60,8,160,28,"g");zone(60,134,160,28,"g");arr(80,20,220,20,"g");arr(80,150,220,150,"g");ball=[80,20]}
  else if(has("medio","mediocampo","mitad")){zone(100,8,80,154,"y");ball=[140,85]}
  if(!ball&&has("patea","remate","de lejos","de afuera","rematar")){arr(175,85,266,82,"y",12);ball=[175,85]}
  if(!ball&&has("offside","adelantado","línea muy adelantada","espalda","línea alta")){Z.push(`<line class="sl" x1="200" y1="10" x2="200" y2="160"/>`);arr(150,70,250,95,"g",-25);ball=[150,70]}
  if(!ball&&has("se encierra","5-4-1","dos líneas","se metió atrás","muy bajo","bloque bajo","se cierra")){zone(195,8,77,154,"r");arr(150,20,240,25,"g",10);arr(150,150,240,145,"g",-10);ball=[150,85]}
  if(!ball&&has("entre líneas","enganche","el 10","de 10","el 5","un 5","volante","volantes","distribuye","gambetea","mejor jugador")){Z.push(`<circle class="sz r ring" cx="${has("el 5","un 5","volante","distribuye")?165:110}" cy="85" r="24"/>`);ball=[has("el 5","un 5","volante","distribuye")?165:110,85]}
  if(!ball&&has("carrileros","tres defensores","tres centrales","3-4-3","3-5-2")){zone(180,8,92,32,"g");zone(180,130,92,32,"g");arr(120,30,240,24,"g");arr(120,140,240,146,"g");ball=[120,30]}
  if(!ball&&has("alto","altos","de arriba","aéreo")){arr(60,85,200,60,"y",45);ball=[60,85]}
  if(!ball&&has("ganando","1-0","defender el resultado","aguantar")&&!has("perdiendo")){zone(8,8,95,154,"b");arr(130,60,80,60,"b");arr(130,110,80,110,"b");ball=[150,85]}
  if(!ball&&has("perdiendo","empatar","dar vuelta","remontar")){arr(110,50,200,50,"g");arr(110,85,220,85,"g");arr(110,120,200,120,"g");ball=[110,85]}
  const icon=has("se quedó con 10","con diez","con 10","expuls","roja")?"🟥":has("amarilla")?"🟨":has("var")?"📺":has("árbitro")?"🧑‍⚖️":has("embarrada","lluvia")?"🌧️":has("viento")?"💨":has("cansad","cansancio")?"🔋":has("nervios","calentando","discute")?"😤":has("cambio")?"🔄":has("hostil","cancha llena","visitante")?"📣":has("banco")?"🪑":"";
  if(icon==="💨")arr(20,40,260,40,"b"),arr(20,130,260,130,"b");
  const m=/minuto (\d+)/.exec(t),sc=/(\d)\s*-\s*(\d)/.exec(t);const badge=m||sc?`<g class="sbadge"><rect x="104" y="5" width="72" height="16" rx="8"/><text x="140" y="16.5">${m?m[1]+"'":""}${m&&sc?" · ":""}${sc?sc[1]+"-"+sc[2]:""}</text></g>`:"";
  return {svg:Z.join("")+A.join("")+(icon?`<text class="sicon" x="262" y="27">${icon}</text>`:""),ball:ball?`<g class="sball"><circle cx="${ball[0]}" cy="${ball[1]}" r="5"/><circle cx="${ball[0]}" cy="${ball[1]}" r="9" class="halo"/></g>`:"",badge,any:!!(Z.length||A.length),hi:!Z.length&&!A.length&&q.type==="counter"}}
/* el DT usa siempre la pizarra verde con líneas de tiza */
const dtBg=()=>"img/canchas/pizarra-dt.webp";
function dtBoard(q){const us=fmPos(q.us,166,268),th=fmPos(q.them,166,268).map(p=>({...p,y:280-p.y,x:200-p.x})),sc=dtScene(q);
  return pitchSVG(sc.svg+`<g class="${sc.any?"fade":sc.hi?"hith":""}">`+th.map(p=>chip(p,"them")).join("")+us.map(p=>chip(p,"us")).join("")+"</g>"+sc.ball+sc.badge,dtBg())+`<div class="fms"><span class="us">${esc(T("dtUs"))} ${esc(q.us)} →</span><span class="them">← ${esc(T("dtThem"))} ${esc(q.them)}</span></div>`}
function dtErrQ(){const f=FMS[Math.floor(Math.random()*FMS.length)],ps=fmPos(f,40,264),v=1+Math.floor(Math.random()*10),p=ps[v],type=Math.random()<.5?"dup":"out";let ok=[v];
  if(type==="dup"){const others=ps.filter((o,i)=>i&&i!==v&&o.l!==p.l),o=others[Math.floor(Math.random()*others.length)];p.x=o.x+7;p.y=o.y-6;ok=[v,ps.indexOf(o)]}
  else{const ys=[...new Set(ps.filter(o=>o.l>=0&&o.l!==p.l).map(o=>o.y))],far=ys.sort((a,b)=>Math.abs(b-p.y)-Math.abs(a-p.y))[0];p.y=Math.abs(far-p.y)>60?far:(p.y>140?p.y-70:p.y+60)}
  return {type:"err",f,ps,ok,v}}
/* niveles del DT: cada nivel es de un solo tipo y van rotando (situación, contra-táctica, encontrá el error).
   La dificultad sube cada 5 niveles. El último nivel es la final: mezcla los tres tipos. */
const DT_TYPES=["sit","counter","read","setp","theory","form"],dtType=lv=>dtI(lv)===DT_ZL-1?"mix":DT_TYPES[dtI(lv)%DT_TYPES.length],dtTier=lv=>Math.min(6,dtZ(lv)+1);
/* DT por canchas: 20 niveles en cada una, del potrero a la final del mundo; la dificultad sube con la cancha */
let dtZone=0;const dtZoneOpen=z=>z===0||(save.dt.stars[z*DT_ZL-1]||0)>0;
function dtPick(type,tier,n){const seen=new Set(save.dtSeen||[]),all=DTS.filter(s=>s.type===type);
  const rank=s=>(seen.has(s.id)?10:0)+Math.abs(s.lic-tier)+(s.lic>tier?.5:0)+Math.random()*.4;
  const out=all.slice().sort((x,y)=>rank(x)-rank(y)).slice(0,n);save.dtSeen=[...seen,...out.map(s=>s.id)];if(save.dtSeen.length>=DTS.length-2)save.dtSeen=[];return out}
function dtPlan(lv){const t=dtType(lv),tier=dtTier(lv);
  if(t==="err")return [dtErrQ(),dtErrQ(),dtErrQ()];
  if(t==="mix")return dtMix(tier);
  return dtPick(t,tier,3)}
/* final de cada cancha (y partido de prueba): una de cada tipo */
function dtMix(tier){return DT_TYPES.map(t=>t==="err"?dtErrQ():dtPick(t,tier,1)[0]).filter(Boolean)}
const mvChip=(x,y,n,cls)=>`<g class="chip ${cls} mv" data-n="${n}" style="transform:translate(${x}px,${y}px)"><circle r="8.5"/><text y="3.4">${n}</text></g>`;
/* acerca la cámara a donde pasa la jugada (misma proporción que la cancha) */
function zoomVB(pts,pad=16){const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);let x0=Math.min(...xs)-pad,x1=Math.max(...xs)+pad,y0=Math.min(...ys)-pad,y1=Math.max(...ys)+pad;
  let w=Math.min(280,Math.max(x1-x0,(y1-y0)*280/170,150)),h=w*170/280,cx=(x0+x1)/2,cy=(y0+y1)/2;const X=Math.max(0,Math.min(280-w,cx-w/2)),Y=Math.max(0,Math.min(170-h,cy-h/2));return `${X.toFixed(1)} ${Y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`}
function readBoard(q){return pitchSVG(q.ps.map(p=>mvChip(p.p[0][0],p.p[0][1],p.n,p.t)).join("")+`<g class="sball mv" data-b="1" style="transform:translate(${q.ball[0][0]}px,${q.ball[0][1]}px)"><circle r="4"/></g>`,dtBg(),zoomVB([...q.ps.flatMap(p=>p.p),...q.ball]))}
function playRead(){const g=G;if(!g)return;const q=g.qs[g.i];clearInterval(g.rt);const els=[...document.querySelectorAll(".board .mv")];
  const put=(f,anim)=>els.forEach((e,i)=>{const p=e.dataset.b?q.ball[f]:q.ps[i].p[f];e.style.transition=anim?"":"none";e.style.transform=`translate(${p[0]}px,${p[1]}px)`});
  put(0,false);els.forEach(e=>e.classList.remove("hi"));void document.body.offsetWidth;let f=0;g.rt=setInterval(()=>{f++;if(f>=q.ball.length)return clearInterval(g.rt);put(f,true)},900)}
const spZ=q=>q.Z||SP.zones;
/* armá la formación: 8 fichas ya puestas, 3 en el banco; se tocan los lugares en la cancha */
function formBoard(q){const Z=q.Z,bench=[[110,184],[140,184],[170,184]];
  return pitchSVG(`<rect class="bench" x="70" y="173" width="140" height="22" rx="11"/>`+q.fixed.map(([n,x,y])=>`<g class="chip us fixd" style="transform:translate(${x}px,${y}px)"><circle r="8.5"/><text y="3.4">${n}</text></g>`).join("")
    +q.zones.map(z=>{const [x,y]=Z[z];return `<g class="spz fz" data-act="spz" data-v="${z}" role="button" tabindex="0"><circle cx="${x}" cy="${y}" r="10"/></g>`}).join("")
    +q.steps.map((st,i)=>mvChip(bench[i][0],bench[i][1],st[0],"us")).join(""),dtBg(),"0 0 280 198")}
function setpBoard(q){const Z=SP.zones,start=[[124,46],[124,68],[124,90]],LP={np:[0,-13.5,"middle"],fp:[-13,2.5,"end"],ps:[4,-13.5,"end"],eb:[-13,2.5,"end"],sh:[-13,2.5,"end"],tk:[-13,2.5,"end"],du:[-13,2.5,"end"],wl:[0,-13.5,"middle"],reb:[-13,2.5,"end"]};
  return pitchSVG(q.zones.map(z=>{const [x,y]=Z[z];return `<g class="spz" data-act="spz" data-v="${z}" role="button" tabindex="0"><circle cx="${x}" cy="${y}" r="11"/><text class="lbl" x="${x+(LP[z]||LP.np)[0]}" y="${y+(LP[z]||LP.np)[1]}" text-anchor="${(LP[z]||LP.np)[2]}">${esc(T("spZ_"+z))}</text></g>`}).join("")
    +q.steps.map((st,i)=>mvChip(start[i][0],start[i][1],st[0],"us")).join("")+`<g class="sball"><circle cx="${q.ball[0]}" cy="${q.ball[1]}" r="4"/></g>`,dtBg(),"82.4 0 197.6 120")}
function spStep(){const g=G,q=g.qs[g.i],k=g.sp.length,el=$("#spgo");document.querySelectorAll(".board .mv").forEach((e,i)=>e.classList.toggle("cur",i===k));if(el&&k<3)el.textContent=q.type==="form"?T("dtFormGo",{n:q.steps[k][0],r:q.ro[k]||""}):T("dtSetpGo",{n:q.steps[k][0]})}
function spTap(z){const g=G;if(busy||!g)return;const q=g.qs[g.i];if((q.type!=="setp"&&q.type!=="form")||g.sp.length>=3)return;const k=g.sp.length,[x,y]=spZ(q)[z],dup=g.sp.filter(v=>v===z).length;g.sp.push(z);sfx("tap");
  const e=document.querySelectorAll(".board .mv")[k];if(e){e.style.transform=`translate(${x+dup*9}px,${y+dup*5}px)`}
  if(g.sp.length<3)return spStep();const sg=$("#spgo");if(sg)sg.textContent="";g.spk=g.sp.filter((v,i)=>v===q.steps[i][1]).length;const r=g.spk===3?2:g.spk===2?1:0;g.second=false;setTimeout(()=>dtAnswer(2-r),500)}
/* armá la formación: si los lugares están bien pero los números cambiados, se aclara dónde iba cada uno */
function formSwap(q,g){if(q.type!=="form"||g.spk===3)return "";const right=q.steps.map(x=>x[1]),mis=q.steps.filter((st,i)=>g.sp[i]!==st[1]&&right.includes(g.sp[i]));
  if(!mis.length)return "";return T(mis.length===q.steps.filter((st,i)=>g.sp[i]!==st[1]).length?"dtFormSwapAll":"dtFormSwap")+" "+q.steps.map((st,i)=>T("dtFormWhere",{n:st[0],r:q.ro[i]||""})).join(", ")+". "}
function spReveal(){const g=G,q=g.qs[g.i],els=document.querySelectorAll(".board .mv");document.querySelectorAll(".spz").forEach(e=>e.classList.add("done"));
  q.steps.forEach((st,i)=>{const e=els[i];if(!e)return;e.classList.remove("cur");const ok=g.sp[i]===st[1];e.classList.add(ok?"ok":"bad");if(!ok){const [x,y]=spZ(q)[st[1]];e.insertAdjacentHTML("afterend",`<g class="chip us ghost" style="transform:translate(${x}px,${y}px)"><circle r="8.5"/><text y="3.4">${st[0]}</text></g>`)}})}
function dtStart(lv,demo){if(demo===true){save.dtDemo=true;persist()}
  G={mode:"dt",lv,demo,qs:demo==="m"?dtModel():demo?dtMix(1):dtPlan(lv),i:0,conf:100,good:0,zi:Math.min(3,zOf(curLevel())),phase:"q",rival:""};
  loader(()=>handPick(()=>{sfx("whistle");dtRender()}))}
function dtRender(){const g=G;if(!g)return;busy=false;clearInterval(tick);clearInterval(g.rt);g.sp=[];const q=g.qs[g.i],n=g.qs.length,lic=dtTier(g.lv)-1;g.second=false;rqAdd(q,1);
  const head=`<div class="qtop"><button class="back" data-act="quit" aria-label="${T("quit")}">‹</button><div class="dthd">${g.duel?`<small>${T("navDT")} · ${esc(g.duel.tag)}</small><b>${esc(save.name||T("sedeYou"))} ${g.good}${g.duel.rec?` – ${dtDuelThem(g,g.i)} ${esc(g.duel.opp)}`:""}</b>${g.duel.live?`<small class="dtlst" id="dtlst"></small>`:""}`:g.sede?`<small>${T("navDT")} · ${esc(sedeTitle(g.sede.i))}${g.i>=g.qs.length-g.sede.extra&&g.sede.extra?" · "+T("cupPenT"):""}</small><b>${esc(save.name||T("sedeYou"))} ${g.good} – ${sedeBot(g,g.i)} ${esc(g.sede.opp)}</b>`:`<small>${T("dtT")} · ${T("zone")} ${dtZ(g.lv)+1}${g.demo?" · "+T("dtDemoTag"):""}</small><b>${esc(zShort(ZS[dtZ(g.lv)]))} · ${T("dtLv",{n:dtI(g.lv)+1})}${dtI(g.lv)===DT_ZL-1?" · "+T("dtFinal"):""}</b>`}</div><span class="clock">${g.i+1}/${n}</span></div>
  <div class="conf"><span>${T("dtConf")}</span><div class="cbar"><i style="width:${g.conf}%" class="${g.conf<35?"lo":g.conf<65?"mid":""}"></i></div><b>${g.conf}%</b></div>`;
  let body;
  if(q.type==="err"){body=`<div class="qcard slidein dtc"><div class="qcat"><span>${T("dtErr")}</span><span>${esc(q.f)}</span></div><div class="qq">${T("dtErrQ",{f:q.f})}</div><div class="tbar"><i id="tb"></i></div></div>
    <div class="bwrap">${pitchSVG(q.ps.map((p,i)=>chip(p,"us tap",`data-act="dtchip" data-v="${i}" role="button" tabindex="0"`)).join(""),dtBg())}</div>`}
  else{const ord=shuffle(q.o.map((_,i)=>i));g.ord=ord;
    const cat=T({counter:"dtCounter",read:"dtRead",theory:"dtTheory",setp:"dtSetp",form:"dtForm"}[q.type]||"dtSit");
    if(q.type==="setp"||q.type==="form")body=`<div class="bwrap">${q.type==="form"?formBoard(q):setpBoard(q)}</div><div class="qcard slidein dtc"><div class="qcat"><span>${cat}</span></div><div class="qq">${esc(q.q)}</div><div class="spgo" id="spgo"></div><div class="tbar"><i id="tb"></i></div></div>`;
    else body=`${q.type==="theory"?`<div class="thico slidein">📖</div>`:`<div class="bwrap">${q.type==="read"?readBoard(q)+`<button class="replay" data-act="dtreplay">${T("dtReplay")}</button>`:dtBoard(q)}</div>`}<div class="qcard slidein dtc"><div class="qcat"><span>${cat}</span></div><div class="qq">${esc(q.q)}</div><div class="tbar"><i id="tb"></i></div></div>
    <div class="answers">${ord.map((k,i)=>`<button class="ans slidein" data-act="dtans" data-v="${k}"><span class="lt">${"ABCD"[i]}</span><span class="tx">${esc(q.o[k])}</span><span class="mk"></span></button>`).join("")}</div>`}
  $("#app").innerHTML=`<main class="scr match dt"><div class="mbg" style="background-image:url(${g.bg||ZS[dtZ(g.lv)].background})"></div>${head}${body}<div id="fb"></div>${handBar()}</main>`;
  if(q.type==="read")playRead();if(q.type==="setp"||q.type==="form")spStep();
  const per=q.type==="err"?Math.max(7,12-dtZ(g.lv)):q.type==="setp"||q.type==="form"?30:q.type==="read"?Math.max(20,26-dtZ(g.lv)):Math.max(14,20-dtZ(g.lv));let t=per;g.tl=0;g.per=per;g.t0=performance.now();if(g.duel&&g.duel.live)dtLiveWatch(g);const tb=$("#tb");tick=setInterval(()=>{if(G&&G.paused&&!(G.duel&&G.duel.live))return;if(G&&G.tl){t+=G.tl;G.tl=0}t-=.1;if(tb)tb.style.width=Math.max(0,Math.min(1,t/per)*100)+"%";if(t<=0){clearInterval(tick);dtAnswer(-1)}},100)}
function dtCard(c,r){const g=G,q=g.qs[g.i];
  if(c==="t10")g.tl=(g.tl||0)+TSEC[r||"b"];
  if(c==="sh")g.shieldQ=g.i;
  /* pelota parada: la pizarra no tiene carteles; la pista muestra 1 (bronce) o 2 (plata y oro) de los lugares que faltan */
  if(c==="ht"&&q.type==="setp"){q.steps.slice(g.sp.length).map(st=>st[1]).filter(z=>!document.querySelector(`.spz[data-v="${z}"].lbon`)).slice(0,r==="b"?1:2).forEach(z=>document.querySelector(`.spz[data-v="${z}"]`)?.classList.add("lbon","hint"));return}
  if(c==="ht"){if(q.type==="setp"||q.type==="form"){const st=q.steps[g.sp.length];if(st)document.querySelector(`.spz[data-v="${st[1]}"]`)?.classList.add("hint");return}if(q.type==="err"){const t=q.ok[0],e=document.querySelector(`.chip[data-v="${t}"]`);if(e)e.classList.add("hint");return}return poll(q.r.map(v=>v===2?1:0),r)}
  if(c==="x2")g.second=true;
  if(c==="sw"){clearInterval(tick);g.qs[g.i]=q.type==="err"?dtErrQ():(dtPick(q.type,dtTier(g.lv),4).find(s=>!g.qs.includes(s))||q);return dtRender()}
  if(c==="ff"){if(q.type==="err"){shuffle(q.ps.map((_,i)=>i).filter(i=>!q.ok.includes(i))).slice(0,6).forEach(i=>document.querySelector(`.chip[data-v="${i}"]`)?.classList.add("gone"))}
    else if(q.type==="setp"||q.type==="form"){const used=q.steps.map(x=>x[1]),z=q.zones.find(z=>!used.includes(z));document.querySelector(`.spz[data-v="${z}"]`)?.classList.add("gone")}
    else{const k=q.r.indexOf(0),e=document.querySelector(`.ans[data-v="${k}"]`);if(e){e.disabled=true;e.classList.add("gone")}}}}
function dtAnswer(k,isChip){if(busy||!G||G.mode!=="dt")return;const g=G,q=g.qs[g.i];
  let r;if(q.type==="err")r=k>=0&&q.ok.includes(k)?2:0;else r=k<0?0:q.r[k];
  if(r<2&&k>=0&&g.second){g.second=false;const e=document.querySelector(isChip?`.chip[data-v="${k}"]`:`.ans[data-v="${k}"]`);if(e){e.classList.add("gone");if(e.disabled!==undefined)e.disabled=true}sfx("bad");haptic("bad");banner(T("tryAgain"),"small");return}
  busy=true;clearInterval(tick);
  if(q.type==="read"){const h=document.querySelector(`.board .mv.us[data-n="${q.hi}"]`)||document.querySelector(`.board .mv[data-n="${q.hi}"]`);if(h)h.classList.add("hi")}
  if(q.type==="setp"||q.type==="form")spReveal();
  let d=q.type==="err"?(r===2?5:-25):[-35,-15,5][r];if(d<0&&g.shieldQ===g.i){d=0;banner(T("shieldDt"),"small good")}g.conf=Math.max(0,Math.min(100,g.conf+d));if(r===2)g.good++;if(g.duel)g.duel.res[g.i]=r===2;
  if(q.type==="err"){document.querySelectorAll(".chip.tap").forEach(c=>{const i=+c.dataset.v;c.classList.remove("tap");if(q.ok.includes(i))c.classList.add("ok");else if(i===k)c.classList.add("bad");else c.classList.add("dim")})}
  else document.querySelectorAll(".ans").forEach(b=>{b.disabled=true;const bk=+b.dataset.v,mk=b.querySelector(".mk"),rr=q.r[bk];if(rr===2){b.classList.add("ok");mk.textContent="✓"}else if(bk===k){b.classList.add(rr===1?"risk":"bad");mk.textContent=rr===1?"⚠":"✗"}else b.classList.add("dim")});
  if(r===2){sfx("ok");haptic("ok")}else{sfx("bad");haptic("bad")}
  const ttl=k<0?T("dtTime"):r===2?T("dtGood"):r===1?T("dtRisk"):T("dtBad"),why=q.type==="err"?T("dtErrX"):q.type==="setp"||q.type==="form"?T("dtSetpX",{k:g.spk||0})+" "+formSwap(q,g)+q.x:q.x;
  const bar=document.querySelector(".cbar i");if(bar){bar.style.width=g.conf+"%";bar.className=g.conf<35?"lo":g.conf<65?"mid":""}const cb=document.querySelector(".conf b");if(cb)cb.textContent=g.conf+"%";
  $("#fb").innerHTML=`<div class="dtfb r${r} slidein"><b>${r===2?"✓":r===1?"⚠":"✗"} ${esc(ttl)} <span>${d>0?"+":""}${d}%</span></b><p>${esc(why)}</p>${d<0&&!g.saved&&!g.duel?`<button class="bigbtn gold" data-act="dtsave" data-v="${-d}">${save.noAds?"":"▶ "}${T("dtSaveConf")}</button>`:""}${g.duel&&g.duel.live?`<div class="dtlv" id="dtlv"></div>`:`<button class="bigbtn" data-act="dtnext">${T("dtNext")}</button>`}</div>`;
  if(g.duel&&g.duel.live)dtLiveAnswered(g,r===2,k<0?g.per*1000:performance.now()-g.t0);
  $("#fb").scrollIntoView({block:"nearest",behavior:save.a11y.calm?"auto":"smooth"})}
function dtNext(){const g=G;if(!g)return;
  if(g.conf<=0&&!g.sede&&!g.duel)return modal(`<h2>${T("dtFiredT")}</h2><p>${T("dtFiredP")}</p>${g.last?"":`<button class="bigbtn gold" data-act="dtlast">${T("dtLast")}</button>`}<button class="bigbtn ghost" data-act="dtfired">${T("dtAccept")}</button>`);
  if(g.duel&&g.duel.live){if(g.duel.next===g.i)return;g.duel.next=g.i;clearInterval(g.duel.adv)}
  g.i++;if(g.i>=g.qs.length)return dtEnd(true);if(g.duel&&g.duel.live)return dtLiveReady(g);dtRender()}
function dtEnd(ok){const g=G;if(g&&g.sede)return sedeDtEnd(g);if(g&&g.duel)return g.duel.live?dtLiveEnd(g):dtDuelEnd(g);clearInterval(tick);const stars=ok?(g.conf>=85?3:g.conf>=55?2:1):0,prev=save.dt.stars[g.lv]||0;let coins=0;
  if(!g.demo&&ok){evAdd("dt");save.dt.stars[g.lv]=Math.max(prev,stars);coins=Math.max(0,stars-prev)*(25+5*dtZ(g.lv))+(dtI(g.lv)===DT_ZL-1&&!prev?300:0);save.coins+=coins;if(!prev&&(dtI(g.lv)%4===3||dtI(g.lv)===DT_ZL-1)){save.dtPacks=(save.dtPacks||0)+1;g.dtPack=1}}
  persist();if(ok){sfx("crowd",2);haptic("goal")}
  const show=()=>{modal(`<h2>${ok?T("dtStay"):T("dtFiredT")}</h2><div class="fscore">${g.conf}%</div><p>${T("dtConf")}</p>${ok?`<div class="stars">${[0,1,2].map(k=>`<img class="${k<stars?"on":""}" src="img/icons/estrella.webp" alt="">`).join("")}</div>`:""}
  ${g.dtPack?`<button class="dtgot" data-act="pack" data-v="dt"><img src="img/cartas/sobre-dt.webp" alt=""><b>${T("dtPackGot")}</b></button>`:""}${x2Box(coins)}
  ${g.demo?`<p>${T("dtDemoEnd")}</p>${save.noAds?"":`<button class="bigbtn gold" data-act="shopgo">${T("shopPremium")}</button>`}`:ok&&g.lv<DT_N-1?`<button class="bigbtn" data-act="dtlv" data-v="${g.lv+1}">${T("nextLevel")}</button>`:""}
  ${!ok&&!g.demo?`<button class="bigbtn" data-act="dtlv" data-v="${g.lv}">${T("retry")}</button>`:""}<button class="bigbtn ghost" data-act="dttab">${T("back")}</button>${repBtn()}`)};
  const fin=ok&&!g.demo&&dtI(g.lv)===DT_ZL-1&&!prev,z=dtZ(g.lv);G=null;if(fin){dtZone=Math.min(ZS.length-1,z+1);return panorama(ZS[z],z,z===ZS.length-1,show,z<ZS.length-1?T("dtZoneNext",{n:z+2}):T("dtChamp"))}show()}
/* ===== Modo DT en los desafíos entre amigos (por turnos) =====
   El que desafía arma las jugadas (una de cada tipo, dificultad media) y las juega; quedan guardadas en el duelo (dq).
   El amigo juega las mismas, viendo en el marcador cuántas acertó el otro hasta esa jugada. Gana el que acierta más; puede haber empate. */
const DT_DUEL_TIER=3;
function dtDuelSet(){return JSON.stringify(dtMix(DT_DUEL_TIER).map(q=>q.type==="err"?{e:q}:{id:q.id}))}
function dtDuelQs(dq){let l=[];try{l=JSON.parse(dq||"[]")}catch(e){}
  return l.map(x=>x.e?JSON.parse(JSON.stringify(x.e)):DTS.find(s=>s.id===x.id)).filter(Boolean)}
const dtDuelThem=(g,n)=>(g.duel.rec||[]).slice(0,n).filter(Boolean).length;
function dtDuelStart(d,first){const o=d.players&&d.players.find(u=>u!==Duel.me),name=first?(d.oname||T("hGhost")):(d.names||{})[o]||"Rival";
  const qs=dtDuelQs(d.dq);if(!qs.length)return banner(T("chalDtErr"),"small bad");
  const rec=first?null:((d.rec||{})[o]||[]);
  G={mode:"dt",lv:(DT_DUEL_TIER-1)*DT_ZL,qs,i:0,conf:100,good:0,zi:Math.min(3,DT_DUEL_TIER-1),phase:"q",rival:name,
    duel:{id:d.id,first,opp:name,rec,res:qs.map(()=>false),tag:first?T("hFirstTag"):T("hVsRec",{n:name})}};
  loader(()=>handPick(()=>{sfx("whistle");dtRender()}))}
function dtDuelEnd(g,quit){if(!g||!g.duel)return;clearInterval(tick);G=null;const D2=g.duel,us=quit?0:g.good,them=dtDuelThem(g,g.qs.length);
  evAdd("duel");persist();
  Duel.turnSubmit(D2.id,D2.res,D2.first?null:{us,them:quit?Math.max(them,1):them}).then(()=>{
    if(D2.first)return modal(`<h2>${T("duelTurnDone")}</h2><div class="fscore">${g.good}/${g.qs.length}</div><p>${T("chalDtFirstDone")}</p><button class="bigbtn" data-act="closerender">${T("back")}</button>${repBtn()}`);
    h2hResult({us,them:quit?Math.max(them,1):them,quit,win:!quit&&us>them})})
  .catch(e=>modal(`<p>${esc(e.message)}</p><button class="bigbtn" data-act="closerender">${T("back")}</button>`))}
/* ===== Modo DT en vivo con un amigo =====
   Los dos juegan a la vez las mismas jugadas (dq, guardadas en matches/{id}). Cada jugada arranca cuando los dos están listos
   (e.r<n>), con el mismo reloj para los dos; cada uno escribe su respuesta (e.a<n>: ok, ms) y ve la del otro antes de seguir.
   Si el rival no responde dos jugadas seguidas o abandona, se sigue solo y sus jugadas cuentan como falladas.
   Gana el que acierta más; si empatan, el que tardó menos en total. */
const DTL_GRACE=22000,DTL_NEXT=10;
function dtLiveStart(m){const qs=dtDuelQs(m.dq);if(!qs.length){if(m.cancel)m.cancel();return banner(T("chalDtErr"),"small bad")}
  const g=G={mode:"dt",lv:(DT_DUEL_TIER-1)*DT_ZL,qs,i:0,conf:100,good:0,zi:Math.min(3,DT_DUEL_TIER-1),phase:"q",rival:m.name,
    duel:{id:m.id,live:true,opp:m.name,rec:[],res:qs.map(()=>false),ms:[],tag:"⚡ "+T("dtLiveTag"),e:{},o:null,gone:false,miss:0,cb:null,next:-1}},D2=g.duel;
  D2.un=Duel.liveSub(m.id,d=>{if(G!==g)return;D2.e=d.e;D2.o=d.o;if(d.quit&&!D2.gone)dtLiveGone(g,true);if(D2.cb)D2.cb()});
  loader(()=>handPick(()=>dtLiveReady(g)))}
const dtlGet=(g,k)=>{const D2=g.duel;return D2.o&&(D2.e[k]||{})[D2.o]||null};
/* espera a que se cumpla cond (con cada cambio del partido) o a que pase ms; si el rival se fue, no espera */
function dtlWait(g,cond,ms,done){const D2=g.duel;let over=false;
  const end=ok=>{if(over)return;over=true;clearTimeout(t);D2.cb=null;if(G===g)done(ok)};
  const t=setTimeout(()=>end(false),ms);D2.cb=()=>{if(D2.gone||cond())end(true)};D2.cb()}
function dtLiveGone(g,quit){const D2=g.duel;if(D2.gone)return;D2.gone=true;banner(T(quit?"dtLiveQuit":"dtLiveGone",{n:D2.opp}),"small bad");if(D2.cb)D2.cb()}
/* listo para la jugada g.i: arranca cuando el rival también lo está */
function dtLiveReady(g){if(G!==g)return;const D2=g.duel,i=g.i,k="r"+i;Duel.livePut(D2.id,k,{t:Date.now()}).catch(()=>{});
  const go=()=>{if(G!==g)return;if(i===0){closeModal();sfx("whistle")}dtRender()};
  if(D2.gone||dtlGet(g,k))return go();
  if(i===0)modal(`<div class="hsearch"><img class="spin" src="img/icons/pelota.webp" alt=""></div><h2>${T("dtLiveWait",{n:esc(D2.opp)})}</h2><p class="mut">${T("dtLiveWaitP")}</p><button class="bigbtn ghost" data-act="quit">${T("quit")}</button>`);
  else{const b=$("#dtlv");if(b)b.innerHTML=`<p class="mut dtlw">${T("dtLiveWaitNext",{n:esc(D2.opp)})}</p>`}
  dtlWait(g,()=>!!dtlGet(g,k),i===0?45000:DTL_NEXT*1000+8000,()=>{if(i>0&&!dtlGet(g,k)&&!D2.gone&&++D2.miss>=2)dtLiveGone(g,false);go()})}
/* durante la jugada: avisa cuando el rival ya respondió (sin decir si acertó) */
function dtLiveWatch(g){const D2=g.duel,k="a"+g.i;D2.cb=()=>{const el=$("#dtlst");if(!el)return;if(D2.gone){el.textContent=T("dtLiveSolo");el.classList.add("bad")}else if(dtlGet(g,k))el.textContent=T("dtLiveDone",{n:D2.opp})};D2.cb()}
function dtLiveAnswered(g,ok,ms){const D2=g.duel,i=g.i,k="a"+i,n=esc(D2.opp);ms=Math.round(ms);D2.ms[i]=ms;Duel.livePut(D2.id,k,{ok,ms}).catch(()=>{});
  const box=$("#dtlv");if(box&&!D2.gone)box.innerHTML=`<p class="mut dtlw">${T("dtLiveWaitAns",{n})}</p>`;
  dtlWait(g,()=>!!dtlGet(g,k),Math.max(3000,g.per*1000-ms)+DTL_GRACE,()=>{
    const th=dtlGet(g,k);if(th)D2.miss=0;else if(!D2.gone&&++D2.miss>=2)dtLiveGone(g,false);
    D2.rec[i]=!!(th&&th.ok);const hb=document.querySelector(".dthd b");if(hb)hb.textContent=`${save.name||T("sedeYou")} ${g.good} – ${dtDuelThem(g,i+1)} ${D2.opp}`;
    const st=$("#dtlst");if(st){st.textContent=D2.gone?T("dtLiveSolo"):"";st.classList.toggle("bad",D2.gone)}
    const b=$("#dtlv");if(!b)return;const msg=th?T(th.ok?"dtLiveOk":"dtLiveBad",{n}):D2.gone?"":T("dtLiveNoAns",{n});
    b.innerHTML=`${msg?`<p class="dtlo ${th&&th.ok?"ok":"bad"}">${msg}</p>`:""}<button class="bigbtn" data-act="dtnext">${T(i<g.qs.length-1?"dtNext":"continue")} <span class="dtlc"></span></button>`;
    let s=DTL_NEXT;const sp=b.querySelector(".dtlc");sp.textContent=`(${s})`;clearInterval(D2.adv);
    D2.adv=setInterval(()=>{if(G!==g||D2.next===i)return clearInterval(D2.adv);s--;sp.textContent=`(${s})`;if(s<=0){clearInterval(D2.adv);dtNext()}},1000)})}
function dtLiveEnd(g,quit){if(!g||!g.duel)return;const D2=g.duel;clearInterval(tick);clearInterval(D2.adv);if(D2.un)D2.un();D2.cb=null;G=null;evAdd("duel");persist();
  const n=g.qs.length,them=g.qs.filter((_,i)=>{const x=(D2.e["a"+i]||{})[D2.o];return x&&x.ok}).length;
  if(quit){Duel.liveEnd(D2.id,-1,-1).catch(()=>{});return h2hResult({us:g.good,them:Math.max(them,g.good+1),quit:true})}
  Duel.liveEnd(D2.id,g.good,them).catch(()=>{});
  const sum=f=>g.qs.reduce((a,_,i)=>a+f(i),0),myMs=sum(i=>D2.ms[i]??99999),thMs=sum(i=>{const x=(D2.e["a"+i]||{})[D2.o];return x?x.ms:99999});
  const tie=g.good===them,win=g.good>them||(tie&&myMs<thMs),lose=tie&&myMs>thMs;
  h2hResult({us:g.good,them,win,lose},tie&&(win||lose)?`<p class="mut">${T(win?"dtLiveTieW":"dtLiveTieL",{n:esc(D2.opp)})} <small>(${(myMs/1000).toFixed(1)}s – ${(thMs/1000).toFixed(1)}s)</small></p>`:"")}
function dtView(){const open=dtOpen(),st=save.dt.stars;
  let top=`<div class="card dtintro"><div class="ct">${sv("clip",20)}${T("dtT")}</div><p class="mut">${T("dtP")}</p>`;
  if(!open&&!save.dtDemo)top+=`<button class="bigbtn gold" data-act="dtdemo">${T("dtDemoB")}</button><p class="note">${T("dtDemoP")}</p>`;
  else if(!open)top+=`<div class="dtlock">🔒 <div><b>${T("dtLockT")}</b><small>${T("dtLockP")}</small></div></div><div class="row2"><button class="bigbtn" data-act="playnext">${T("dtGoPotrero")}</button>${save.noAds?"":`<button class="bigbtn gold" data-act="shopgo">${T("shopPremium")}</button>`}</div>`;
  if(D.testTools)top+=`<button class="bigbtn ghost" data-act="dtmodel">🧪 ♟ ⇄ ▶ ⚑ 📖 🧩</button>`;
  top+=`</div>`;
  const TI={sit:"♟",counter:"⇄",err:"🔍",read:"▶",setp:"⚑",theory:"📖",form:"🧩",mix:"🏆"},TN={sit:"dtSit",counter:"dtCounter",err:"dtErr",read:"dtRead",setp:"dtSetp",theory:"dtTheory",form:"dtForm"};
  const zi=dtZone,base=zi*DT_ZL;
  const lic=`<div class="sect">${T("dtCareer")}</div><div class="zones">${ZS.map((q,k)=>`<button data-act="dtzone" data-v="${k}" aria-pressed="${k===zi}" ${dtZoneOpen(k)?"":"disabled"}>${dtZoneOpen(k)?k+1:"🔒"}</button>`).join("")}</div>
  <div class="dtzt"><b>${esc(zShort(ZS[zi]))}</b><span>${IC("estrella")}${[...Array(DT_ZL)].reduce((a,_,i)=>a+(st[base+i]||0),0)}/${DT_ZL*3}</span></div>
  <div class="dtleg">${DT_TYPES.map(k=>`<span>${TI[k]} ${T(TN[k])}</span>`).join("")}</div><div class="dtrow">${[...Array(DT_ZL)].map((_,i)=>{const lv=base+i,s=st[lv]||0,av=open&&(lv===0||st[lv-1]>0),t=dtType(lv);
    return `<button class="dtn ${s?"done":av?"cur":""} ${t==="mix"?"fin":""}" ${av?`data-act="dtlv" data-v="${lv}"`:"disabled"} aria-label="${T("dtLv",{n:i+1})}"><i>${TI[t]}</i><b>${av||s?i+1:"🔒"}</b><span>${"★".repeat(s)}${"☆".repeat(s?3-s:0)}</span></button>`}).join("")}</div>`;
  return `${topbar()}${top}${lic}`}

/* ===== clics ===== */
/* transición entre pestañas: a = compuertas diagonales, b = escáner neón, c = persianas */
const TRFX=(()=>{const q=new URLSearchParams(location.search).get("tr");return q!==null?q:(D.tabFx||"")})();let trBusy=false;
function tabFx(go){const v=TRFX;if(!v||v==="0"||save.a11y.calm||trBusy||matchMedia("(prefers-reduced-motion: reduce)").matches)return go();
  trBusy=true;const o=document.createElement("div");o.className="tfx tfx-"+v;o.setAttribute("aria-hidden","true");
  o.innerHTML=v==="c"?Array.from({length:6},(_,i)=>`<i style="--i:${i}"></i>`).join(""):`<i class="p1"></i><i class="p2"></i><b class="seam"></b>${v==="a"?`<img class="tfx-logo" src="img/icons/pelota.webp" alt="">`:""}`;
  document.body.appendChild(o);sfx("whoosh");const close={a:520,b:460,c:560}[v]||520,hold=v==="a"?260:120;
  setTimeout(()=>{go();o.classList.add("open");setTimeout(()=>{o.remove();trBusy=false},720)},close+hold)}
/* sin menú contextual ni arrastre de imágenes (salvo en los campos de texto) */
const isField=el=>el&&el.closest&&el.closest("input,textarea,[contenteditable]");
document.addEventListener("contextmenu",e=>{if(!isField(e.target))e.preventDefault()});
document.addEventListener("dragstart",e=>{if(!isField(e.target))e.preventDefault()});
document.addEventListener("selectstart",e=>{if(!isField(e.target))e.preventDefault()});
document.addEventListener("click",e=>{const t=e.target.closest("[data-tab],[data-act],[data-lv]");if(!t||t.disabled)return;ac();
  if(t.dataset.tab){tab=t.dataset.tab;if(tab==="dt"){let z=0;while(z<ZS.length-1&&dtZoneOpen(z+1))z++;dtZone=z}if(tab==="cancha")mapZone=zOf(curLevel());return tabFx(render)}
  if(t.dataset.lv!==undefined){const lv=+t.dataset.lv,z=ZS[zOf(lv)];return modal(`<div class="tag">${T("zone")} ${zOf(lv)+1}${isFin(lv)?" · "+T("final"):""}</div><h2>${T("levelT",{n:lv+1})}</h2><p>${T("vs")} <b>${esc(teamName(lv+1,zOf(lv)))}</b></p><p>${T("levelP")}</p><button class="bigbtn" data-act="startlv" data-v="${lv}">${IC("pelota")}${T("play")}</button><button class="bigbtn ghost" data-act="close">${T("back")}</button>`)}
  const a=t.dataset.act,v=t.dataset.v;
  if(a==="lang"){if(save.lang===v)return;save.lang=v;save.onbStep=0;persist();return relaunch()}
  if(a==="setlang"){if(save.lang===v)return closeModal();save.lang=v;persist();return relaunch()}
  if(a==="country"){onbCountry=v;if(document.querySelector(".onb"))return onboarding(1);const ch=save.country!==v;save.country=v;persist();closeModal();return ch&&(save.lang==="es"||save.lang==="ar")?relaunch():render()}
  if(a==="a11y"){save.a11y[v]=!save.a11y[v];persist();applyA11y();t.setAttribute("aria-pressed",save.a11y[v]);if(v==="sound"&&save.a11y.sound)sfx("ok");if(v==="vib")haptic("ok");return}
  if(a==="onb"){if(+v===2){const ch=save.country!==onbCountry;save.country=onbCountry;save.onbStep=2;persist();if(ch&&(save.lang==="es"||save.lang==="ar"))return relaunch()}return onboarding(+v)}
  if(a==="onbage"){if(!readYear())return;save.onbStep=4;persist();return onboarding(4)}
  if(a==="ageset"){if(!readYear())return;closeModal();return render()}
  if(a==="chatset"){if(v==="free"&&isMinor())return;save.chat=v;persist();if(online&&window.Duel)Duel.saveProfile({cm:chatMode()}).catch(()=>{});return render()}
  if(a==="onbend"){const n=($("#nm").value||"").trim().slice(0,14);save.name=n||"Crack";save.country=save.country||onbCountry;save.onb=true;persist();tab="inicio";scheduleStreak();return render()}
  if(a==="playnext")return startLevel(curLevel());
  if(a==="startlv"){closeModal();return startLevel(+v)}
  if(a==="zone"){mapZone=+v;return render()}
  if(a==="tut"){if(+v<3)return tutorial(+v);save.tut=true;persist();closeModal();return kickoff()}
  if(a==="play")return choose(v);
  if(a==="ans")return answer(+v);
  if(a==="second"){closeModal();sfx("whistle");return renderMatch()}
  if(a==="quit"){if(G&&G.sede)return modal(`<h2>${T("hQuitT")}</h2><p>${T("sedeQuitP")}</p><button class="bigbtn" data-act="close">${T("quitNo")}</button><button class="bigbtn ghost" data-act="${G.mode==="h2h"?"hquit":"sedequit"}">${T("quitYes")}</button>`);if(G&&G.mode==="h2h"&&G.cup)return modal(`<h2>${T("cupQuitT")}</h2><p>${T("cupQuitP")}</p><button class="bigbtn" data-act="close">${T("quitNo")}</button><button class="bigbtn ghost" data-act="cupquit">${T("quitYes")}</button>`);if(G&&G.mode==="h2h"&&G.ft)return modal(`<h2>${T("cupQuitT")}</h2><p>${T("tQuitP")}</p><button class="bigbtn" data-act="close">${T("quitNo")}</button><button class="bigbtn ghost" data-act="tquit">${T("quitYes")}</button>`);if(G&&G.mode==="h2h")return modal(`<h2>${T("hQuitT")}</h2><p>${T("hQuitP")}</p><button class="bigbtn" data-act="close">${T("quitNo")}</button><button class="bigbtn ghost" data-act="hquit">${T("quitYes")}</button>`);if(G&&G.mode==="cup")return modal(`<h2>${T("cupQuitT")}</h2><p>${T("cupQuitP")}</p><button class="bigbtn" data-act="close">${T("quitNo")}</button><button class="bigbtn ghost" data-act="cupquit">${T("quitYes")}</button>`);if(G&&G.mode==="dt"&&G.duel)return modal(`<h2>${T("hQuitT")}</h2><p>${T("hQuitP")}</p><button class="bigbtn" data-act="close">${T("quitNo")}</button><button class="bigbtn ghost" data-act="dtdquit">${T("quitYes")}</button>`);if(G&&G.mode==="dt"){clearInterval(tick);G=null;tab="dt";return render()}if(G&&G.mode==="ft")return modal(`<h2>${T("cupQuitT")}</h2><p>${T("tQuitP")}</p><button class="bigbtn" data-act="close">${T("quitNo")}</button><button class="bigbtn ghost" data-act="tquit">${T("quitYes")}</button>`);if(!G||G.mode!=="level"){G=null;return render()}return modal(`<h2>${T("quitT")}</h2><p>${T("quitP")}</p><button class="bigbtn" data-act="close">${T("quitNo")}</button><button class="bigbtn ghost" data-act="quityes">${T("quitYes")}</button>`)}
  if(a==="quityes"){clearInterval(tick);save.lives=Math.max(0,save.lives-1);if(!save.lifeT)save.lifeT=Date.now();save.played++;persist();closeModal();G=null;tab="cancha";return render()}
  if(a==="nextlv"){const lv=G.lv+1;closeModal();return maybeInter(()=>startLevel(lv))}
  if(a==="retry"){const lv=G.lv;closeModal();return startLevel(lv)}
  if(a==="extra")return fakeAd("rewarded",extraTime);
  if(a==="tomap"){closeModal();tab="cancha";mapZone=zOf(curLevel());return maybeInter(render)}
  if(a==="share"){const s=G&&G.share||"";try{if(navigator.share)navigator.share({text:s}).catch(()=>{});else navigator.clipboard.writeText(s).then(()=>{$("#cp").textContent=T("copied")})}catch(err){$("#cp").textContent=s}return}
  if(a==="daily")return startDaily();
  if(a==="cardpick"){HAND.touched=true;const st=handSlots(HAND.zi),k=[0,1,2].find(k=>!HAND.cards[k]&&(st[k]==="free"||(st[k]==="ad"&&HAND.open[k])));if(k!==undefined&&!HAND.cards.includes(v))HAND.cards[k]=v;return handPick(HAND.then)}
  if(a==="slotrm"){HAND.touched=true;HAND.cards[+v]=null;return handPick(HAND.then)}
  if(a==="slotad"){const t=HAND.then;HAND.touched=true;return fakeAd("rewarded",()=>{HAND.open[+v]=true;handPick(t)})}
  if(a==="dsort"){save.deckSort=v;persist();if($(".modal .minel"))return mineView();if($(".modal .dk[data-act=midcard]"))return midPick(G.midSlot);if(HAND&&HAND.then&&$(".modal .slots"))return handPick(HAND.then);return render()}
  if(a==="hslotad"){if(!G||busy)return;G.paused=true;const i=+v;return fakeAd("rewarded",()=>midPick(i),()=>{if(G)G.paused=false})}
  if(a==="hslot")return midPick(+v);
  if(a==="mine")return mineView();
  if(a==="sell"){const r=cpar(v)[1];if(!(save.deck[v]>0))return;save.deck[v]--;if(!save.deck[v])delete save.deck[v];save.coins+=SELL[r];persist();sfx("coin");banner(`+${SELL[r]}`,"small");return mineView()}
  if(a==="midcard"){const[i,c]=v.split(":");return midSet(+i,c)}
  if(a==="midclose"){closeModal();if(G)G.paused=false;return}
  if(a==="handgo")return handGo();
  if(a==="usecard")return useCard(+v);
  if(a==="pack")return packModal(v==="dt");
  if(a==="login")return loginModal();
  if(a==="loginclaim")return loginClaim();
  if(a==="framegem"){if(!FRAMES.includes(v)||frOwn(v))return;if((save.gems||0)<GEM.frame)return needGems();save.gems-=GEM.frame;save.inv.push("fr:"+v);closeModal();banner(T("boughtOk"),"small good")}
  if((a==="frameset"||a==="framegem")&&FRAMES.includes(v)&&!frOwn(v))return modal(`<h2>${T("frame_"+v)}</h2><div class="frg one"><span class="frp" data-fr="${v}"><i class="ph" style="background-image:url(img/zonas/primera.webp)"></i>${frm()}</span></div><p>${T("gemSpecialP")}</p><button class="bigbtn gemb" data-act="framegem" data-v="${v}">${T("buyFor")} ${IC("gema")}${GEM.frame}</button><button class="bigbtn ghost" data-act="close">${T("cancel")}</button>`);
  if(a==="frameset"||a==="framegem"){if(!FRAMES.includes(v))return;save.frame=v;persist();applyFrame();sfx("coin");haptic("ok");if(a==="framegem")return render();document.querySelectorAll(".frb").forEach(b=>b.setAttribute("aria-pressed",b.dataset.v===v));return}
  if(a==="loginx2")return fakeAd("rewarded",()=>{loginGive(1,()=>{render()})});
  if(a==="event")return evModal(v||"prz");
  if(a==="evclaim")return evClaim(v);
  if(a==="evq"){closeModal();return startEvQ()}
  if(a==="evpassg"){const e=evState();if(e.pass)return;if((save.gems||0)<GEM.pass)return needGems();save.gems-=GEM.pass;e.pass=true;persist();sfx("coin");return evModal("prz")}
  if(a==="gems")return gemsInfo();
  if(a==="evpass"){const e=evState();e.pass=true;persist();sfx("coin");return evModal("prz")}
  if(a==="packopen")return packOpen(v==="dt");
  if(a==="packbuy")return buyPack(v==="dt");
  if(a==="album")return album();
  if(a==="ball")return pickBall(+v);
  if(a==="pen")return penalty();
  if(a==="penclose"){document.querySelector(".penov")?.remove();document.body.classList.remove("penon");PEN=null;return render()}
  if(a==="penad")return fakeAd("rewarded",()=>{save.penAd++;persist();penalty()});
  if(a==="dtzone"){dtZone=+v;return render()}
  if(a==="dtdemo")return dtStart(0,true);
  if(a==="dtlv"){closeModal();if(!dtOpen())return render();return dtStart(+v,false)}
  if(a==="dtans")return dtAnswer(+v);
  if(a==="spz")return spTap(v);
  if(a==="dtreplay")return playRead();
  if(a==="dtmodel")return dtStart(0,"m");
  if(a==="dtchip")return dtAnswer(+v,true);
  if(a==="dtnext")return dtNext();
  if(a==="dtsave"){const go=()=>{const g=G;if(!g||g.saved)return;g.saved=true;g.conf=Math.min(100,g.conf+(+v));const bar=document.querySelector(".cbar i");if(bar){bar.style.width=g.conf+"%";bar.className=g.conf<35?"lo":g.conf<65?"mid":""}const cb=document.querySelector(".conf b");if(cb)cb.textContent=g.conf+"%";document.querySelector('[data-act="dtsave"]')?.remove();banner(T("dtSaved"),"small good");sfx("coin")};return save.noAds?go():fakeAd("rewarded",go)}
  if(a==="x2"){const m=document.querySelector(".veil .modal"),html=m?m.innerHTML:"",n=+v;const go=()=>{const c0=save.coins;save.coins+=n;persist();sfx("coin");haptic("ok");modal(html.replace(/<div class="coins">(?:(?!<\/div>)[^])*<\/div><button class="bigbtn gold x2b"[^]*?<\/button>/,`<div class="coins">${IC("moneda")}+${n*2} <small>×2</small></div>`));prizeFly(c0)};return save.noAds?go():fakeAd("rewarded",go)}
  if(a==="dtlast"){const go=()=>{if(!G)return;G.last=true;G.conf=40;closeModal();G.i++;if(G.i>=G.qs.length)return dtEnd(true);dtRender()};return save.noAds?go():fakeAd("rewarded",go)}
  if(a==="dtfired"){closeModal();return dtEnd(false)}
  if(a==="dttab"){closeModal();G=null;tab="dt";return render()}
  if(a==="cos"){const[k,id]=v.split(":");return cosTap(k,id)}
  if(a==="cosgem"){const[k,id]=v.split(":");return cosGem(k,id)}
  if(a==="cosbuy"){const[k,id]=v.split(":");return cosBuy(k,id)}
  if(a==="adcoins")return fakeAd("rewarded",()=>{render();rewardFx(["c"+(D.adCoins||100)])});
  if(a==="shopgo"){closeModal();tab="tienda";return render()}
  if(a==="cupinfo")return cupInfo(+v);
  if(a==="cupgo")return cupStart(+v);
  if(a==="sedego")return sedeGo(sedeCur(),+v);
  if(a==="sedecancel")return sedeCancel();
  if(a==="sedeplay"){closeModal();return SEDE&&SEDE.go&&SEDE.go()}
  if(a==="sedenext"){closeModal();return sedeMatch()}
  if(a==="sedeagain"){closeModal();const[i,n]=v.split(":").map(Number);return sedeGo(i,n)}
  if(a==="sedequit"){closeModal();clearInterval(tick);G=null;return sedeEnd(false,{quit:true})}
  if(a==="cupplay"||a==="cupnext"){closeModal();if(a==="cupnext")return cupMatch();return CUP&&CUP.go&&CUP.go()}
  if(a==="cupquit"){clearInterval(tick);G=null;CUP=null;closeModal();return render()}
  if(a==="room"){closeModal();tab="perfil";return render()}
  if(a==="closerender"){closeModal();return render()}
  if(a==="close")return closeModal();
  if(a==="google"){t.disabled=true;banner(T("gWait"));return googleGo().finally(()=>{t.disabled=false})}
  if(a==="gcloud"){closeModal();return useCloud(gPend)}
  if(a==="glocal"){closeModal();return gKeep()}
  if(a==="adlife")return fakeAd("rewarded",()=>{addLives(1);persist();render()});
  if(a==="buy"){if(v==="prem"){if(save.noAds)return;save.noAds=true;save.coins+=3000;save.gems=(save.gems||0)+GEM.packs.prem;save.packs=(save.packs||0)+1;save.dtPacks=(save.dtPacks||0)+1}if(GEM.packs[v]&&v!=="prem")save.gems=(save.gems||0)+GEM.packs[v];if(v==="c1")save.coins+=1000;if(v==="g1")save.gems=(save.gems||0)+GEM.buy;if(v==="c2"){save.coins+=5000;addLives(3)}
    if(v==="refill"){if(save.lives>=LMAX)return modal(`<h2>${T("livesFullT")}</h2><p>${T("livesFullP",{n:LMAX})}</p><button class="bigbtn" data-act="close">${T("close")}</button>`);if(save.coins<300)return needCoins();save.coins-=300;addLives(5)}
    persist();sfx("coin");return render()}
  if(a==="reset")return modal(`<h2>${T("resetT")}</h2><p>${T("resetP")}</p><button class="bigbtn ghost" data-act="close">${T("cancel")}</button><button class="bigbtn" style="background:var(--bad);box-shadow:0 5px 0 #8a1d26" data-act="resetyes">${T("resetYes")}</button>`);
  if(a==="resetyes"){try{localStorage.removeItem(KEY);localStorage.removeItem(OLDKEY)}catch(e){}location.reload();return}
  if(a==="pickcountry")return modal(`<h2>${T("country")}</h2><div class="opts" style="text-align:start">${COUNTRIES.map(([k,n,f])=>`<button class="opt" data-act="country" data-v="${k}" aria-pressed="${save.country===k}"><span class="fl">${f}</span>${n}</button>`).join("")}</div>`);
  if(a==="picklang")return modal(`<h2>${T("language")}</h2><div class="opts" style="text-align:start">${LANGS.map(([k,n,f])=>`<button class="opt" data-act="setlang" data-v="${k}" aria-pressed="${save.lang===k}"><span class="fl">${f}</span>${n}</button>`).join("")}</div>`);
  if(a==="tquit"){closeModal();if(G&&G.mode==="ft")tDone(G,true);if(G&&G.mode==="h2h")h2hQuit();return}
  if(a==="frcopy"){const c=Duel.code||save.fcode;if(c){try{navigator.clipboard.writeText(c)}catch(e){}banner(T("frCopied",{c}),"small")}return}
  if(a==="frsearch"){const q=($("#frq")||{}).value||"";if(q.trim().length<2)return banner(T("frShort"),"small");t.disabled=true;Duel.search(q).then(r=>{frRes=r;socialRefresh()}).catch(()=>{frRes=[];socialRefresh()});return}
  if(a==="fradd"){const r=(frRes||[]).find(x=>x.uid===v);if(!r)return;t.disabled=true;Duel.befriend(v,save.name,r.nick).then(x=>banner(T(x==="ok"?"frNowFriends":"frSent",{n:r.nick}),"small")).catch(()=>{t.disabled=false});return}
  if(a==="fracc"){t.disabled=true;Duel.accept(v).catch(()=>{});return}
  if(a==="frwa"){frWa();return}
  if(a==="frsugadd"){const r=frSug().find(x=>x.uid===v);if(!r)return;t.disabled=true;Duel.befriend(v,save.name,r.name).then(x=>banner(T(x==="ok"?"frNowFriends":"frSent",{n:r.name}),"small")).catch(()=>{t.disabled=false});return}
  if(a==="frsughide"){save.frHide=(save.frHide||[]).concat(v).slice(-60);persist();socialRefresh();return}
  if(a==="fraddm"){const r=(frRes||[]).find(x=>x.uid===v);closeModal();if(r)Duel.befriend(v,save.name,r.nick).then(x=>banner(T(x==="ok"?"frNowFriends":"frSent",{n:r.nick}),"small")).catch(()=>{});return}
  if(a==="frno"){Duel.unfriend(v).catch(()=>{});return}
  if(a==="frdel"){const f=friends.find(x=>x.id===v);return modal(`<h2>${T("frRemoveT",{n:esc(f?f.name:"")})}</h2><button class="bigbtn ghost" data-act="frdelyes" data-v="${v}">${T("frRemove")}</button><button class="bigbtn" data-act="close">${T("cancel")}</button>`)}
  if(a==="frdelyes"){closeModal();Duel.unfriend(v).catch(()=>{});return}
  if(a==="tnew"){TN=null;return tNew()}
  if(a==="tncup"){TN.cup=+v;return tNew()}
  if(a==="tnf"){if(TN.sel.has(v))TN.sel.delete(v);else if(TN.sel.size<7)TN.sel.add(v);else banner(T("tMax"),"small");return tNew()}
  if(a==="tncreate")return tCreate(t);
  if(a==="tview")return tView(v);
  if(a==="tviewc"){render();return tView(v)}
  if(a==="tplay"){const tt=tourneys.find(x=>x.id===v);if(!tt)return;closeModal();return modal(`<img class="cupbig" src="${cupImg(tt.cup)}" alt=""><h2>${esc(T("tOf",{n:(tt.names||{})[tt.host]||"…"}))}</h2><p>${T("tRules",{n:tt.qids.length})}</p><button class="bigbtn gold" data-act="tgo" data-v="${v}">${T("cupPay")} ${IC("moneda")}${tt.fee}</button><button class="bigbtn ghost" data-act="close">${T("cancel")}</button>`)}
  if(a==="tgo")return tPlay(v);
  if(a==="tclaim"){const tt=tourneys.find(x=>x.id===v);if(!tt)return;const s=tState(tt);if(!s.done||!s.prize||s.claimed)return;save.tcl=save.tcl||{};save.tcl[v]=1;save.coins+=s.prize;persist();sfx("coin");closeModal();banner(`+${s.prize}`);return render()}
  if(a==="chat")return chatOpen(v);
  if(a==="chatx"){const c=CHAT;chatClose();closeModal();socialRefresh();if(c&&c.col==="groups")grView(c.id);else if(c&&c.col==="teams")tmView();return}
  if(a==="grnew"){GN=null;return grNew()}
  if(a==="grpf"){GN.sel.has(v)?GN.sel.delete(v):GN.sel.size<19&&GN.sel.add(v);const sc=(document.querySelector(".modal")||{}).scrollTop;if($("#grname"))grNew();else grAddOpen(GN.gid);const m=document.querySelector(".modal");if(m)m.scrollTop=sc;return}
  if(a==="grcreate")return grCreate(t);
  if(a==="grview"){if(e.target.closest("[data-act=grchat]"))return;return grView(v)}
  if(a==="grchat")return grChat(v);
  if(a==="grtour")return grTour(v);
  if(a==="gradd"){GN={sel:new Set(),gid:v};return grAddOpen(v)}
  if(a==="graddok"){const fr=friends.filter(f=>f.ok&&GN.sel.has(f.uid)).map(f=>({uid:f.uid,name:f.name}));t.disabled=true;Duel.groupAdd(GN.gid,fr).then(()=>{const id=GN.gid;GN=null;grView(id)}).catch(()=>{t.disabled=false;banner(T("chatErr"),"small bad")});return}
  if(a==="grkick"){const g=groups.find(x=>x.id===GT.id),n=g&&(g.names||{})[v]||"…";return modal(`<h2>${T("tmKickT",{n:esc(n)})}</h2><button class="bigbtn" data-act="grkickok" data-v="${v}">${T("tmKick")}</button><button class="bigbtn ghost" data-act="grback">${T("cancel")}</button>`)}
  if(a==="grkickok"){const id=GT.id;Duel.groupKick(id,v).then(()=>grView(id)).catch(()=>banner(T("chatErr"),"small bad"));return}
  if(a==="grback")return grView(GT.id);
  if(a==="grren"){const g=groups.find(x=>x.id===v);if(!g)return;modal(`<h2>${T("grRename")}</h2><input class="inp" id="grname2" maxlength="24" autocomplete="off"><button class="bigbtn gold" data-act="grrenok" data-v="${v}">${T("grSave")}</button><button class="bigbtn ghost" data-act="grback">${T("cancel")}</button>`);$("#grname2").value=g.name;return}
  if(a==="grrenok"){const n=(($("#grname2")||{}).value||"").trim();if(!n)return;Duel.groupRename(v,n).then(()=>grView(v)).catch(e=>banner(T(e.message==="name"?"grBadName":"chatErr"),"small bad"));return}
  if(a==="grleave"){const g=groups.find(x=>x.id===v);return modal(`<h2>${T("grLeaveT",{n:esc(g?g.name:"")})}</h2><button class="bigbtn" data-act="grleaveok" data-v="${v}">${T("grLeave")}</button><button class="bigbtn ghost" data-act="grback">${T("cancel")}</button>`)}
  if(a==="grleaveok"){closeModal();GT=null;Duel.groupKick(v,Duel.me).catch(()=>banner(T("chatErr"),"small bad"));return}
  if(a==="tmview"){if(e.target.closest("[data-act=tmchat]"))return;return tmView()}
  if(a==="tmchat"){if(team)chatRoom("teams",team.id,team.name,team.names);return}
  if(a==="tmnew"){if(team)return banner(T("tmAlready"),"small");return crEdit(true)}
  if(a==="tmedit")return crEdit(false);
  if(a==="crtab"){TE.tab=v;return crDraw()}
  if(a==="crset"){const [k,i]=v.split(":");TE.crest[k]=+i;return crDraw()}
  if(a==="crop"){TE.open=v==="1";return crDraw()}
  if(a==="crsave")return crSave(t);
  if(a==="tmopen"){Duel.teamEdit(team.id,{open:!team.open}).catch(()=>banner(T("chatErr"),"small bad"));return}
  if(a==="tmacc"||a==="tmdec"){t.disabled=true;Duel.teamAccept(team.id,v,a==="tmacc").then(ok=>{if(a==="tmacc"&&!ok)banner(T("tmFull"),"small bad")}).catch(()=>banner(T("chatErr"),"small bad"));return}
  if(a==="tmkickq")return tmConfirm(T("tmKickT",{n:esc((team.names||{})[v]||"…")}),"tmkick",v,T("tmKick"));
  if(a==="tmkick"){Duel.teamLeave(team.id,v).then(()=>tmView()).catch(()=>banner(T("chatErr"),"small bad"));return}
  if(a==="tmcapq")return tmConfirm(T("tmMakeCapT",{n:esc((team.names||{})[v]||"…")}),"tmcap",v,T("tmMakeCap"));
  if(a==="tmcap"){Duel.teamCaptain(team.id,v).then(()=>tmView()).catch(()=>banner(T("chatErr"),"small bad"));return}
  if(a==="tmleaveq"){const nx=team.cap===Duel.me&&team.members.find(u=>u!==Duel.me);return tmConfirm(T("tmLeaveT",{n:esc(team.name)})+(nx?`<p class="mut">${T("tmLeaveCap",{n:esc((team.names||{})[nx]||"…")})}</p>`:""),"tmleave","",T("tmLeave"))}
  if(a==="tmleave"){const id=team.id;closeModal();Duel.teamLeave(id).then(()=>teamWatch(null)).catch(()=>banner(T("chatErr"),"small bad"));return}
  if(a==="tmrank")return tmRank();
  if(a==="tmsearch"){const q=(($("#tmq")||{}).value||"").trim();if(q.length<2)return banner(T("frShort"),"small");t.disabled=true;Duel.teamSearch(q).then(r=>{if(TR){TR.res=r;tmRankDraw()}}).catch(()=>{t.disabled=false});return}
  if(a==="tmpeek")return tmPeek(v);
  if(a==="tmjoin")return tmJoin(v,t);
  if(a==="chatph")return chatSend({k:+v});
  if(a==="chatsend")return chatSend({x:($("#chatx")||{}).value||""});
  if(a==="chatrep")return chatRep(v);
  if(a==="chatrepok")return chatRepOk(v);
  if(a==="sheetx")return sheetX();
  if(a==="qrep")return qRep();
  if(a==="qrepq")return qRepQ(v);
  if(a==="qrepw"){if(!RQSEL)return;RQSEL.why=+v;document.querySelectorAll('[data-act="qrepw"]').forEach(b=>b.setAttribute("aria-pressed",b===t));const ok=$("#repok");if(ok)ok.disabled=false;return}
  if(a==="qrepok")return qRepOk();
  if(a==="adm")return admTap();
  if(a==="admcopy"){try{navigator.clipboard.writeText(Duel.me)}catch(e){}return banner("ID copiado","small")}
  if(a==="admtab"){ADM.tab=v;return admDraw()}
  if(a==="admall"){ADM.all=!ADM.all;return admDraw()}
  if(a==="admset")return admSet(v);
  if(a==="hact")return h2hAct(v);
  if(a==="hans")return h2hAnswer(+v);
  if(a==="hhalf"){closeModal();return h2hRender()}
  if(a==="htut"){if(v==="go"){save.h2hTut=1;persist();closeModal();sfx("whistle");return h2hRender()}if(v==="x")return closeModal();return h2hTut(+v,!G)}
  if(a==="hhow")return h2hTut(0,true);
  if(a==="hquit"){closeModal();return h2hQuit()}
  if(a==="honline")return onlineGo();
  if(a==="hcancel"){HSEARCH=null;if(window.Duel&&Duel.liveAbort)Duel.liveAbort();return closeModal()}
  if(a==="hchal")return frChallenge(v);
  if(a==="hlive")return frLive(v);
  if(a==="hturn"){const f=friends.find(x=>x.uid===v);return turnCreate(v,f&&f.name)}
  if(a.startsWith("chalmd:")){chalMd=v;return frChallenge(a.slice(7))}
  if(a==="invmd"){chalMd=v;return inviteModal()}
  if(a==="dtdquit"){closeModal();return G&&G.duel&&G.duel.live?dtLiveEnd(G,true):dtDuelEnd(G,true)}
  if(a==="hacc"){closeModal();Duel.liveAccept(v,save.name).then(m=>{if(m)liveStart(m);else banner(T("hLate"),"small bad")}).catch(()=>banner(T("hLate"),"small bad"));return}
  if(a==="hdecl"){closeModal();Duel.liveDecline(v).catch(()=>{});return}
  if(a==="duelplay"){const d=duels.find(x=>x.id===v);if(d){if(d.fm==="m")turnPlay(d,d.t===0&&d.players[0]===Duel.me);else startDuel(d)}return}
  if(a==="duelrandom"){t.disabled=true;Duel.random(save.name,duelQids()).then(id=>Duel.get(id)).then(d=>{if(d&&Duel.myTurn(d))startDuel(d);else render()});return}
  if(a==="duelinvite")return inviteModal();
  if(a==="duelinvitego"){t.disabled=true;closeModal();const dt=chalMd==="dt";Duel.turnCreate(save.name,null,null,dt?"dt":null,dt?dtDuelSet():null).then(async id=>{const url=(ONLINE.shareUrl||`https://${ONLINE.firebase.projectId}.web.app/`)+"?duelo="+id,txt=T("duelShare",{url});
    try{if(navigator.share)await navigator.share({text:txt});else location.href="https://wa.me/?text="+encodeURIComponent(txt)}catch(e){}const d=await Duel.get(id);if(d)turnPlay(d,true)});return}
});
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.id==="frq"){const b=document.querySelector('[data-act="frsearch"]');if(b)b.click()}if(e.key==="Enter"&&e.target.id==="chatx"){e.preventDefault();chatSend({x:e.target.value})}});
let nickT=null;document.addEventListener("input",e=>{if(e.target.id==="tm"){save.team=e.target.value.replace(/\s+/g," ").trimStart().slice(0,20);persist();return}if(e.target.id==="nm"&&save.onb){save.name=e.target.value.trim().slice(0,14)||save.name;persist();clearTimeout(nickT);nickT=setTimeout(()=>{if(online&&window.Duel)Duel.profile(save.name,save.fcode).catch(()=>{})},1500)}});
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches&&e.target.matches(".nd[data-lv]")){e.preventDefault();e.target.dispatchEvent(new MouseEvent("click",{bubbles:true}))}});
setInterval(()=>{if(!G&&save.lives<5){const b=save.lives;regen();if(save.lives!==b&&document.querySelector(".top"))render()}},60e3);
if(D.testTools)window.__t={panorama:(i,l)=>panorama(ZS[i],i,l,()=>{}),g:()=>G,reward:(c,o)=>rewardFx(c,o),chest:w=>chestOpen(w),coins:(el,n)=>{const c=save.coins;save.coins+=n;persist();coinFly(el,c,save.coins)},login:()=>loginModal()};
applyCos();applyFrame();
// con Google: Firebase se carga al rato de abrir para traer o subir el progreso
if(save.gAcc&&ONLINE.enabled)setTimeout(()=>loadDuel().catch(()=>{}),2500);
if(sessionStorage.getItem("gSynced")){sessionStorage.removeItem("gSynced");setTimeout(()=>banner(T("gSynced")),1500)}
document.addEventListener("visibilitychange",()=>{if(document.hidden&&cloudTm)cloudPush()});
const skipIntro=new URLSearchParams(location.search).has("rapido");
if(skipIntro){if(!save.onb)onboarding(save.onbStep||0);else{render();if(DTM)dtStart(0,"m")}}else intro();
if(save.onb)scheduleStreak();
if(save.onb&&!save.byear)setTimeout(()=>{if(!document.querySelector(".veil"))modal(`<h2>${T("onbAgeT")}</h2><p>${T("onbAgeP")}</p>${yearSel()}<button class="bigbtn" data-act="ageset">${T("continue")}</button>`)},skipIntro?600:6500);
})().catch(e=>{document.getElementById('app').textContent='No se pudo cargar el juego: '+e.message});
