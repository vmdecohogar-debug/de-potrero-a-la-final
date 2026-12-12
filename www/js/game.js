/* De potrero a la final: motor del juego.
   El contenido (zonas, rutas de pases, rivales, preguntas) se carga desde /data.
   Para cambiar la temática se editan los JSON, no este archivo. */
(async()=>{
const getJSON=p=>fetch(p).then(r=>{if(!r.ok)throw new Error(p);return r.json()});
const D=await getJSON("data/theme.json");
const toArr=list=>list.map(x=>[x.q,x.o,x.c,x.t,x.id,x.d||1]);
const GENERAL=toArr(await getJSON(`data/questions/general.${D.lang}.json`));
const LOCAL_AR=toArr(await getJSON(`data/questions/local.AR.${D.lang}.json`));
const ZS=D.zones,LC=D.local.AR,ZL=20;let Z=ZS[0];
const THEME={local:{name:LC.name,sub:LC.sub,levels:LC.levels},perQ:D.perQ,pause:D.pause};
const KITS=D.kits;
let off=0;const ROUTE={historia:Z.halves.map(h=>{const r={name:h.name,seq:h.seq,off,shot:h.shot};off+=h.seq.length-1+(h.shot?1:0);return r}),local:[{name:"",seq:LC.seq,off:0,shot:true}]};
if(window.NativeAds)NativeAds.init();
/* ===== duelos online (opcional: solo si data/online.json está activado) ===== */
const ONLINE=await getJSON("data/online.json").catch(()=>({enabled:false}));
const QBYID=Object.fromEntries(GENERAL.map(q=>[q[4],q]));
let duels=[],online=false;
function loadDuel(){if(!ONLINE.enabled)return;const sc=document.createElement("script");sc.src="js/duel.js";
  sc.onload=()=>{Duel.init(ONLINE.firebase).then(()=>{online=true;if(save.me.set)Duel.saveProfile({nick:save.me.name,base:save.me.base,color:save.me.color,num:save.me.num});
    Duel.watchMine(list=>{duels=list;if(tab==="diario"&&!G)renderHome();const o=document.querySelector(".chatlog");if(o&&chatOpen){const d=duels.find(x=>x.id===chatOpen);if(d){closeModal();openChat(d)}}});registerPush();openInvite()})};
  document.head.appendChild(sc)}
/* notificaciones "te toca" en Android */
function registerPush(){const PN=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.PushNotifications;if(!PN)return;
  PN.addListener("registration",t=>Duel.saveToken(t.value,"android"));
  PN.addListener("pushNotificationActionPerformed",a=>{const id=a.notification&&a.notification.data&&a.notification.data.duelo;if(id){tab="diario";splashed=true;renderHome()}});
  PN.requestPermissions().then(r=>{if(r.receive==="granted")PN.register()})}
const inviteId=new URLSearchParams(location.search).get("duelo");
function openInvite(){if(!inviteId||!online)return;Duel.join(inviteId,save.me.name).then(()=>{tab="diario";if(splashed)renderHome()}).catch(e=>modal(`<h2>Duelo</h2><p>${esc(e.message)}</p><button class="btn alt" data-act="close">Cerrar</button>`))}
loadDuel();
/* ===== estado guardado en el celular, sin registro ===== */
const KEY="potrero-proto-v1";
let save={lives:5,stars:{},local:{},played:0,streak:0,lastDaily:"",style:"shonen",chibi:false,noAds:false,seen:{},coins:500,bonusDay:"",videoDay:"",videos:0,week:"",weekStars:0,onb:false,chatSeen:{}};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s)save={...save,...s}}catch(e){}
if(!save.seen)save.seen={};
save.style="shonen";
if(!save.me)save.me={...D.art.me};
/* zonas: cada una son 20 niveles; se abre al ganar la final de la anterior */
const zoneOpen=z=>z===0||save.stars[z*ZL-1]>0;
let zi=0;while(zi<ZS.length-1&&zoneOpen(zi+1))zi++;Z=ZS[zi];
const zoneOfLv=lv=>ZS[Math.min(ZS.length-1,Math.floor(lv/ZL))];
const lookVars=z=>{if(!z||z.look==="potrero")return"";const L=D.looks[z.look];return Object.entries(L).filter(([k])=>k!=="back").map(([k,v])=>`--${k}:${v}`).join(";")};
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}};
const today=(()=>{const d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()})();
const $=s=>document.querySelector(s);
const esc=t=>String(t).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const rng=seed=>()=>{seed=(seed*9301+49297)%233280;return seed/233280};
const shuffle=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ===== personajes: 3 estilos ===== */
const STY={
  chibi:{name:"Anime chibi",h:15,b:20,l:15,w:22,ol:2.2,eye:1.25,spike:.7,
    txt:"Cabezas grandes y ojos enormes. Simpático y muy expresivo; funciona con todas las edades y es el más liviano de producir."},
  shonen:{name:"Anime shonen",h:8.5,b:33,l:38,w:24,ol:1.6,eye:.8,spike:1.35,
    txt:"Proporciones de animé de fútbol japonés: piernas largas, pelo en punta y poses dramáticas. Atrae a adolescentes y fans del animé."},
  cel:{name:"Cel shading",h:11,b:28,l:30,w:27,ol:2.8,eye:1,spike:1,
    txt:"Look de videojuego de consola: contorno grueso, sombras duras y brillo de borde. En la app real serían modelos 3D con sombreado toon."}
};
const SKIN=["#f3cfa8","#d39a68","#9a6440","#ebb98d","#6e4528"],HAIR=["#1a1020","#5a3014","#e8c25a","#2b1a40","#a23a1e"];
function P(o){
  const S=STY[o.st||save.style],L=S.l,B=S.b,R=S.h,w=S.w,k=KITS[o.kit],kick=o.kick||0,dive=o.dive||0;
  const ol=`stroke="#1a1020" stroke-width="${S.ol}" stroke-linejoin="round"`;
  const top=-L-B,hy=top-R+1,skin=SKIN[o.n%SKIN.length],hair=HAIR[(o.n*3+1)%HAIR.length];
  const cel=(o.st||save.style)!=="chibi";
  const sp=S.spike,hairP=`M${-R*1.05} ${hy+R*.1} L${-R*1.25} ${hy-R*.45*sp} L${-R*.62} ${hy-R*.62} L${-R*.75} ${hy-R*1.2*sp} L${-R*.1} ${hy-R*.92} L${R*.2} ${hy-R*1.45*sp} L${R*.5} ${hy-R*.88} L${R*1.15} ${hy-R*1.1*sp} L${R*.95} ${hy-R*.38} L${R*1.12} ${hy+R*.15} L${R*.62} ${hy-R*.3} L0 ${hy-R*.42} L${-R*.65} ${hy-R*.22} Z`;
  const leg=(x,rot)=>`<g transform="rotate(${rot} ${x+3} ${-L})"><rect x="${x}" y="${-L}" width="6" height="${L}" rx="2" fill="${skin}" ${ol}/><rect x="${x}" y="${-L*.5}" width="6" height="${L*.5}" fill="${k[0]}" ${ol}/><ellipse cx="${x+3+(rot<0?2:0)}" cy="0" rx="5.5" ry="3" fill="#1a1020"/></g>`;
  const eyes=[-1,1].map(d=>`<ellipse cx="${d*R*.38}" cy="${hy+R*.12}" rx="${R*.15*S.eye}" ry="${R*.25*S.eye}" fill="#1a1020"/><circle cx="${d*R*.38+R*.05}" cy="${hy}" r="${R*.08*S.eye}" fill="#fff"/>`).join("");
  return `<g transform="translate(${o.x} ${o.y}) scale(${o.s})"><g transform="rotate(${dive})">
  <ellipse cy="1" rx="${w*.7}" ry="4" fill="#0004"/>
  ${leg(-7,kick*-8)}${leg(1,kick*-55)}
  <rect x="${-w/2+2}" y="${-L-8}" width="${w-4}" height="11" rx="2" fill="${k[1]}" ${ol}/>
  <rect x="${-w/2-5}" y="${top+2}" width="6" height="${B*.75}" rx="3" fill="${k[0]}" ${ol} transform="rotate(${12+dive*.6} ${-w/2-2} ${top+2})"/>
  <rect x="${w/2-1}" y="${top+2}" width="6" height="${B*.75}" rx="3" fill="${k[0]}" ${ol} transform="rotate(${-12-kick*30-dive*.6} ${w/2+2} ${top+2})"/>
  <path d="M${-w/2} ${top} L${w/2} ${top} L${w/2-3} ${-L-6} L${-w/2+3} ${-L-6} Z" fill="${k[0]}" ${ol}/>
  ${cel?`<path d="M3 ${top+1.5} L${w/2-1.5} ${top+1.5} L${w/2-4} ${-L-7} L3 ${-L-7} Z" fill="${k[2]}" opacity=".85"/><path d="M${-w/2+2.5} ${top+3} L${-w/2+4.5} ${-L-8}" stroke="#fff" stroke-width="1.6" opacity=".7"/>`:`<path d="M${w/2-7} ${top+1.5} L${w/2-1.5} ${top+1.5} L${w/2-4} ${-L-7} L${w/2-9} ${-L-7} Z" fill="${k[2]}" opacity=".6"/>`}
  <text x="-1" y="${top+B*.62}" text-anchor="middle" font-size="${B*.38}" font-family="Lilita One" fill="#fff" stroke="#1a1020" stroke-width=".8" paint-order="stroke">${o.num||""}</text>
  <circle cy="${hy}" r="${R}" fill="${skin}" ${ol}/>
  ${cel?`<path d="M${R*.15} ${hy-R*.98} A${R} ${R} 0 0 1 ${R*.15} ${hy+R*.98} A${R*.8} ${R} 0 0 0 ${R*.15} ${hy-R*.98}" fill="#0002"/>`:`<ellipse cx="${-R*.55}" cy="${hy+R*.45}" rx="${R*.2}" ry="${R*.1}" fill="#ff7a7a88"/><ellipse cx="${R*.55}" cy="${hy+R*.45}" rx="${R*.2}" ry="${R*.1}" fill="#ff7a7a88"/>`}
  ${eyes}
  <path d="${hairP}" fill="${hair}" ${ol}/>
  ${cel?`<path d="M${-R*.55} ${hy-R*.6} L${-R*.1} ${hy-R*.75}" stroke="#fff" stroke-width="1.4" opacity=".55" stroke-linecap="round"/>`:""}
  </g></g>`;
}

/* Ilustraciones (estilo shonen). El chibi usa los dibujos vectoriales de P(). */
const SPR=D.art.sprites,PL=D.art.players,COLS=D.art.colors,RV0=D.kits.them[0];
const hexN=(h,i)=>parseInt(h.substr(i,2),16);
const shade=(h,f)=>"#"+[1,3,5].map(i=>Math.min(255,Math.round(hexN(h,i)*f)).toString(16).padStart(2,"0")).join("");
const cdist=(a,b)=>[1,3,5].reduce((s,i)=>s+Math.abs(hexN(a,i)-hexN(b,i)),0);
/* el color elegido viste a tu equipo; si choca con el del rival, el rival cambia de camiseta */
function applyKit(){const c=save.me.color,rv=cdist(c,RV0)<170?D.art.rivalAlt:RV0;
  KITS.us=[c,KITS.us[1],shade(c,.7)];KITS.them=[rv,KITS.them[1],shade(rv,.7)];
  document.documentElement.style.setProperty("--shirt",c)}
applyKit();
const tint=(id,c)=>`<filter id="${id}" color-interpolation-filters="sRGB"><feFlood flood-color="${c}"/><feBlend in2="SourceGraphic" mode="multiply"/><feComposite in2="SourceGraphic" operator="in"/></filter>`;
const DEFS=()=>`<defs>${tint("tus",KITS.us[0])}${tint("tthem",KITS.them[0])}</defs>`;
/* quién es quién: tu jugador es el 10; el resto del equipo usa las otras caras; los rivales, otro orden */
const mateB=k=>{const o=[...PL.keys()].filter(b=>b!==save.me.base);return o[k%o.length]};
const ME=(extra)=>({kit:"us",b:save.me.base,num:save.me.num,tag:save.me.name,...extra});
/* Respiración real: el torso sube y se ensancha apenas; las piernas quedan quietas. Dos copias del dibujo con máscaras que se funden a la altura de la cadera. */
/* Muñeco recortado: cada parte del dibujo rota en su articulación (animación SMIL, coordenadas del dibujo). */
const RIGS=(D.art&&D.art.rigs)||{};
function RIG(base,src,w,h,kit){const R=RIGS[base],P=R.parts,dir=src.replace(/[^/]+$/,"rig/")+src.split("/").pop().replace(".webp",""),sc=h/R.size[1];
  const A=(id,vals,dur,extra="")=>{const [px,py]=P[id].pivot;return `<animateTransform attributeName="transform" type="rotate" values="${vals.map(v=>`${v} ${px} ${py}`).join(";")}" dur="${dur}s" repeatCount="indefinite" ${extra}/>`};
  const C=(id,vals)=>{const [px,py]=P[id].pivot;return `<animateTransform class="celeb" attributeName="transform" type="rotate" additive="sum" begin="indefinite" fill="remove" values="${vals.map(v=>`${v} ${px} ${py}`).join(";")}" keyTimes="0;.25;.75;1" dur="1.1s" calcMode="spline" keySplines=".3 0 .2 1;0 0 1 1;.5 0 .7 1"/>`};
  const img=id=>{const [x,y,ww,hh]=P[id].box;return `<image href="${dir}-${id}.webp" x="${x}" y="${y}" width="${ww}" height="${hh}"/><image href="${dir}-${id}-k.webp" x="${x}" y="${y}" width="${ww}" height="${hh}" filter="url(#t${kit})"/>`};
  const part=(id,anim,kids="",celeb="")=>`<g>${anim}${celeb}${img(id)}${kids}</g>`;
  const sm=`calcMode="spline" keyTimes="0;.5;1" keySplines=".45 0 .55 1;.45 0 .55 1"`;
  const legL=part("thL","",part("shL","")),legR=part("thR","",part("shR",A("shR",[0,0,-16,0,0],2.4,`keyTimes="0;.55;.63;.75;1"`)));
  const armL=part("uaL",A("uaL",[0,3,0],3.2,sm),part("faL",A("faL",[0,4,0],3.2,sm),"",C("faL",[0,40,40,0])),C("uaL",[0,150,150,0]));
  const armR=part("uaR",A("uaR",[0,-3,0],3.2,sm),part("faR",A("faR",[0,-4,0],3.2,sm),"",C("faR",[0,-40,-40,0])),C("uaR",[0,-150,-150,0]));
  const head=part("head",A("head",[-2,2.5,-2],5.5,sm));
  const torso=`<g><animateTransform attributeName="transform" type="translate" values="0 0;0 -5;0 0" dur="3.2s" repeatCount="indefinite" ${sm}/>${img("torso")}${head}${armL}${armR}</g>`;
  const [bx,by]=P.shR.pivot;
  const ball=`<g><animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -70;0 0" keyTimes="0;.62;.8;1" dur="2.4s" repeatCount="indefinite" calcMode="spline" keySplines="0 0 1 1;.2 .6 .4 1;.6 0 .8 .4"/><circle cx="${R.size[0]-6}" cy="${R.size[1]-14}" r="14" fill="#fff" stroke="#1a1020" stroke-width="3"/><circle cx="${R.size[0]-6}" cy="${R.size[1]-14}" r="4.5" fill="#1a1020"/></g>`;
  return `<g class="rig" transform="translate(${-w/2} ${-h}) scale(${sc})">${legL}${legR}${torso}${ball}</g>`}
function BREATH(src,k,w,h,kit){const im=`<image href="${src}" x="${-w/2}" y="${-h}" width="${w}" height="${h}"/><image href="${k}" x="${-w/2}" y="${-h}" width="${w}" height="${h}" filter="url(#t${kit})"/>`,y1=-h*.56,y2=-h*.42;
  return `<defs><linearGradient id="bgU" gradientUnits="userSpaceOnUse" x1="0" y1="${y1}" x2="0" y2="${y2}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><linearGradient id="bgL" gradientUnits="userSpaceOnUse" x1="0" y1="${y1}" x2="0" y2="${y2}"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>
  <mask id="bmU" maskUnits="userSpaceOnUse" x="${-w}" y="${-h-20}" width="${2*w}" height="${h+20}"><rect x="${-w}" y="${-h-20}" width="${2*w}" height="${h+20}" fill="url(#bgU)"/></mask><mask id="bmL" maskUnits="userSpaceOnUse" x="${-w}" y="${-h-20}" width="${2*w}" height="${h+20}"><rect x="${-w}" y="${-h-20}" width="${2*w}" height="${h+20}" fill="url(#bgL)"/></mask></defs>
  <g mask="url(#bmL)">${im}</g><g mask="url(#bmU)"><g class="chest">${im}</g></g>`}
function FIG(o){
  if((o.st||save.style)!=="shonen")return P(o);
  if(o.kit==="us"||o.kit==="them"){
    const b=PL[(o.b??o.n)%PL.length],h=96*o.s,w=h*b[1],f=o.kit==="them"?-1:1,k=b[0].replace(".webp","-k.webp");
    const pose=o.kick?` rotate(${-16}) skewX(-10)`:"";
    const tag=o.tag?`<text y="${-h-4}" text-anchor="middle" font-family="Lilita One" font-size="${Math.max(10,15*o.s)}" fill="#fff" stroke="#1a1020" stroke-width="3" paint-order="stroke">${esc(o.tag)} ${o.num}</text>`:"";
    return `<g transform="translate(${o.x} ${o.y})"><ellipse cy="1" rx="${w*.34}" ry="${h*.035+1}" fill="#0004"/><g class="idle${o.pop?" pop":""}" style="animation-delay:${-((o.x*37+o.y*11)%2600)}ms${o.pop?",0ms":""}"><g transform="scale(${f} 1)${pose}">${o.breath&&RIGS[o.b??o.n]?RIG(o.b??o.n,b[0],w,h,o.kit):o.breath?BREATH(b[0],k,w,h,o.kit):`<image href="${b[0]}" x="${-w/2}" y="${-h}" width="${w}" height="${h}"/><image href="${k}" x="${-w/2}" y="${-h}" width="${w}" height="${h}" filter="url(#t${o.kit})"/>`}</g></g>${tag}${o.ball&&!(o.breath&&RIGS[o.b??o.n])?`<g class="juggle"><circle cx="${w*.36}" cy="-${8*o.s}" r="${8*o.s}" fill="#fff" stroke="#1a1020" stroke-width="1.8"/><circle cx="${w*.36}" cy="-${8*o.s}" r="${2.6*o.s}" fill="#1a1020"/><path d="M${w*.36} -${8*o.s}m-${8*o.s} 0h${16*o.s}M${w*.36} -${16*o.s}v${16*o.s}" stroke="#1a1020" stroke-width="1" opacity=".5"/></g>`:""}</g>`;
  }
  const [src,ar]=SPR[o.kit],h=96*o.s,w=h*ar;
  return `<g transform="translate(${o.x} ${o.y})"><ellipse cy="1" rx="${w*.32}" ry="${h*.035+1}" fill="#0004"/><image href="${src}" x="${-w/2}" y="${-h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMax meet"/></g>`;
}
/* ===== cancha en perspectiva ===== */
const proj=(u,v)=>{const z=1+v*1.6,s=1/z,sF=1/2.6;return{x:200+(u-.5)*370*s,y:100+455*((s-sF)/(1-sF)),s}};
const US=[[.5,.03],[.85,.19],[.62,.15],[.38,.15],[.15,.19],[.5,.31],[.72,.45],[.28,.45],[.86,.66],[.5,.73],[.14,.66]];
const THEM=[[.5,.98],[.2,.85],[.4,.88],[.6,.88],[.8,.85],[.25,.62],[.5,.57],[.75,.62],[.3,.29],[.64,.27],[.93,.48]];
const NUM=[1,4,2,6,3,5,8,10,7,9,11];
let half=null,ZB=0;
function STANDS(){const r=rng(9);let g=`<polygon points="0,104 400,104 400,30 0,30" fill="#3a3550"/><polygon points="0,104 400,104 400,62 0,62" fill="#4a4566"/>`;
  for(let k=0;k<260;k++){const x=r()*400,y=34+r()*66;g+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.4+r()*1.4).toFixed(1)}" fill="${["#e2453c","#f4f4f4","var(--shirt)","#ffc83a","#1a1020"][k%5]}" opacity=".85"/>`}
  [[40,8],[360,8]].forEach(([x,y])=>{g+=`<rect x="${x-2}" y="${y}" width="4" height="26" fill="#2a2638"/><rect x="${x-12}" y="${y-6}" width="24" height="8" rx="2" fill="#fff6c8"/>`});
  return g+`<rect y="98" width="400" height="6" fill="#2a2638"/>`}
function pitchMap(mode,store){
  ZB=mode==="historia"?zi*ZL:0;
  const R0=ROUTE[mode];let gcur=0;while(store[gcur]>0)gcur++;
  const hi=mode==="local"?0:half??(gcur>=10?1:0),H=R0[hi],seq=H.seq,off=H.off,n=seq.length-1+(H.shot?1:0),last=!H.shot;
  store=Object.fromEntries(Object.entries(store).map(([k,v])=>[k-off,v]));
  const poly=pts=>pts.map(p=>{const q=proj(...p);return q.x.toFixed(1)+","+q.y.toFixed(1)}).join(" ");
  const done=i=>store[i]>0,open=i=>i===0?(off===0||done(-1)):done(i-1);
  let cur=0;while(cur<n&&done(cur))cur++;
  let g="";
  for(let k=0;k<12;k++){const a=-.04+k*(1.08/12),b=a+1.08/12;g+=`<polygon points="${poly([[-.06,a],[1.06,a],[1.06,b],[-.06,b]])}" fill="${k%2?"var(--dirt)":"var(--dirt3)"}"/>`}
  const r=rng(3);for(let k=0;k<26;k++){const q=proj(r()*1.1-.05,r());g+=`<ellipse cx="${q.x}" cy="${q.y}" rx="${(10+r()*16)*q.s}" ry="${(4+r()*5)*q.s}" fill="var(--grass)" opacity=".75"/>`}
  const L=(pts)=>`<polyline points="${poly(pts)}" fill="none" stroke="#f6e7cc" stroke-width="2.2" opacity=".8"/>`;
  g+=L([[0,0],[1,0],[1,1],[0,1],[0,0]])+L([[0,.5],[1,.5]])+L([...Array(41)].map((_,i)=>[.5+.14*Math.cos(i/40*6.283),.5+.1*Math.sin(i/40*6.283)]))
   +L([[.2,0],[.2,.15],[.8,.15],[.8,0]])+L([[.2,1],[.2,.85],[.8,.85],[.8,1]]);
  const goal=(v)=>{const a=proj(.42,v),b=proj(.58,v),h=34*a.s;return `<g stroke="#6b4320" stroke-width="${5*a.s+1}" stroke-linecap="round" fill="none"><path d="M${a.x} ${a.y}V${a.y-h}H${b.x}V${b.y}"/></g>`};
  g+=goal(1);
  /* pases */
  const pos=i=>i<seq.length-1?proj(...US[seq[i+1]]):proj(.5,1);
  const from=i=>proj(...US[seq[i]]);
  let paths="",marks="";
  for(let i=0;i<n;i++){const a=from(i),b=pos(i),st=done(i)?"solid":open(i)?"next":"lock";
    paths+=`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${st==="lock"?"#fff6":st==="next"?"#fff":"var(--gold)"}" stroke-width="${st==="solid"?4:2.5}" ${st==="solid"?"":`stroke-dasharray="6 6" class="${st==="next"?"march":""}"`} stroke-linecap="round"/>`;
    const m={x:a.x+(b.x-a.x)*.6,y:a.y+(b.y-a.y)*.6},fin=H.shot&&i===n-1,rr=fin?17:12.5,s=store[i]||0;
    marks+=`<g class="node ${open(i)?"":"locked"} ${i===cur?"cur":""}" data-lv="${i+off}" tabindex="${open(i)?0:-1}" role="button" aria-label="Nivel ${i+off+1+ZB}" transform="translate(${m.x.toFixed(1)} ${m.y.toFixed(1)})">
      <circle r="${rr+9}" fill="transparent"/><circle class="ring" r="${rr}" fill="${fin?"var(--gold)":done(i)?"#fff":open(i)?"var(--shirt)":"#5c3a1d"}" stroke="#1a1020" stroke-width="2.5"/>
      <text y="5" text-anchor="middle" font-size="${fin?11:13}" fill="${fin?"#3a2200":done(i)?"#1a1020":"#fff"}">${fin?"FINAL":i+off+1+ZB}</text>
      ${s?`<g transform="translate(-13 ${rr-2})">${[0,1,2].map(k=>`<use href="#star" x="${k*9}" width="9" height="9" fill="${k<s?"#ffc83a":"#fff8"}" stroke="#1a1020" stroke-width=".6"/>`).join("")}</g>`:""}</g>`}
  const players=[...US.map((p,i)=>i===7?{p,...ME()}:{p,kit:i?"us":"usgk",n:i,b:mateB(i),num:NUM[i]}),...THEM.map((p,i)=>({p,kit:i?"them":"themgk",n:i+5,b:(i*3+2)%PL.length,num:NUM[i]}))].sort((a,b)=>b.p[1]-a.p[1]);
  let near="",far="";
  for(const o of players){const q=proj(...o.p);const sv=FIG({...o,x:q.x,y:q.y,s:q.s*.62});if(o.p[1]>.5)far+=sv;else near+=sv}
  const holder=cur<n?proj(...US[seq[cur]]):last?proj(...US[seq[seq.length-1]]):proj(.5,1);
  const ball=`<g transform="translate(${holder.x+9*holder.s} ${holder.y-2})"><ellipse cy="3" rx="${6*holder.s}" ry="${2*holder.s}" fill="#0004"/><circle r="${5*holder.s+1.5}" fill="#fff" stroke="#1a1020" stroke-width="1.5"/><circle r="${2*holder.s}" fill="#1a1020"/></g>`;
  const back=`<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--sky1)"/><stop offset="1" stop-color="var(--sky2)"/></linearGradient></defs>
   <rect width="400" height="110" fill="url(#sk)"/><rect y="100" width="400" height="490" fill="var(--dirt2)"/><circle cx="320" cy="60" r="22" fill="#fff2c4" opacity=".85"/>
   ${mode==="historia"&&D.looks[Z.look].back==="tribuna"?STANDS():""}${mode==="historia"&&D.looks[Z.look].back==="tribuna"?"":[[0,40,70],[60,30,55],[110,46,80],[190,36,60],[250,50,75],[330,34,70]].map(([x,h,w])=>`<rect x="${x}" y="${100-h}" width="${w}" height="${h}" fill="light-dark(#8a4f3a,#2a1a30)"/><rect x="${x+10}" y="${108-h}" width="8" height="8" fill="light-dark(#ffd77a,#ffcf6a)" opacity=".8"/>`).join("")}
   ${mode==="historia"&&D.looks[Z.look].back==="tribuna"?"":`<path d="M0 30 Q120 58 230 34 T400 38" stroke="#1a1020" stroke-width="1.5" fill="none"/>
   <g transform="translate(118 50)"><line y1="-5" y2="5" stroke="#1a1020"/><path d="M-8 5h11l4 4h-15z" fill="#fff"/><path d="M-8 9h15v2h-15z" fill="var(--red)"/></g>
   <g transform="translate(136 51)"><line y1="-5" y2="5" stroke="#1a1020"/><path d="M-7 5h11l4 4h-15z" fill="#fff"/><path d="M-7 9h15v2h-15z" fill="var(--shirt)"/></g>
   <path d="M0 98 H400" stroke="#6b5a4a" stroke-width="2"/>${[...Array(21)].map((_,i)=>`<path d="M${i*20} 86 L${i*20+20} 98 M${i*20+20} 86 L${i*20} 98" stroke="#6b5a4a" stroke-width=".8" opacity=".7"/>`).join("")}`}`;
  const halves=mode==="local"?"":`<div class="halves">${R0.map((h,k)=>`<button data-half="${k}" aria-pressed="${k===hi}">${h.name} · ${h.off+1+ZB} a ${h.off+h.seq.length-1+(h.shot?1:0)+ZB}</button>`).join("")}</div>`;
  return halves+`<svg viewBox="0 0 400 590" role="img" aria-label="Cancha con el camino de pases">${DEFS()}${back}${g}${far}${paths}${near}${ball}${marks}</svg>`;
}

/* ===== escena animada del recuadro superior ===== */
function scene(type){
  const ground=save.style==="shonen"?`<image href="${(G&&G.mode==="historia"?zoneOfLv(G.lv):ZS[0]).background}" x="0" y="-10" width="380" height="200" preserveAspectRatio="xMidYMid slice"/>`:`<defs><linearGradient id="ss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--sky1)"/><stop offset="1" stop-color="var(--sky2)"/></linearGradient></defs>
  <rect width="380" height="60" fill="url(#ss)"/>${[[0,26,60],[50,18,50],[95,30,70],[175,22,55],[240,32,70],[320,20,60]].map(([x,h,w])=>`<rect x="${x}" y="${56-h}" width="${w}" height="${h}" fill="light-dark(#8a4f3a,#2a1a30)"/>`).join("")}
  <polygon points="0,56 380,56 380,180 0,180" fill="var(--dirt)"/><polygon points="0,90 380,90 380,120 0,120" fill="var(--dirt3)" opacity=".6"/>
  <ellipse cx="60" cy="80" rx="40" ry="6" fill="var(--grass)" opacity=".7"/><ellipse cx="250" cy="165" rx="50" ry="7" fill="var(--grass)" opacity=".7"/>`;
  const ballG=`<ellipse id="bs" rx="7" ry="2.5" fill="#0005"/><g id="bl"><circle r="7" fill="#fff" stroke="#1a1020" stroke-width="2"/><path d="M-3 -2 l3 -2 3 2 -1 3 h-4z" fill="#1a1020"/></g>`;
  let cast="";
  if(type==="passA")cast=FIG({x:300,y:118,s:.78,kit:"us",b:mateB(1),num:9})+FIG({x:200,y:100,s:.62,kit:"them",b:5,num:5})+`<g id="pa">${FIG(PASSER.passA())}</g>`;
  if(type==="passB")cast=FIG({x:195,y:112,s:.7,kit:"them",b:8,num:6})+FIG({x:300,y:150,s:.92,kit:"us",b:mateB(4),num:7})+`<g id="pa">${FIG(PASSER.passB())}</g>`;
  if(type==="goal")cast=`<g id="net"><path d="M285 72 L370 64 L370 140 L285 146 Z" fill="#fff2" stroke="#fff" stroke-width="1"/>${[...Array(9)].map((_,i)=>`<path d="M${285+i*10} ${72-i} V${146-i*.7}" stroke="#fff" stroke-width=".6" opacity=".7"/>`).join("")}${[...Array(7)].map((_,i)=>`<path d="M285 ${80+i*10} L370 ${72+i*10}" stroke="#fff" stroke-width=".6" opacity=".7"/>`).join("")}</g>
    <path d="M285 146 V72 L370 64 V140" stroke="#6b4320" stroke-width="6" fill="none" stroke-linecap="round"/>
    <g id="kp" transform="translate(330 142)">${FIG({x:0,y:0,s:.8,kit:"themgk",n:5,num:1})}</g>
    <g id="pa">${FIG(PASSER.goal())}</g>`;
  return `<svg viewBox="0 0 380 180" id="sc">${DEFS()}<g id="cam">${ground}${cast}${ballG}</g><rect id="fl" width="380" height="180" fill="#fff" opacity="0"/><rect id="lbT" width="380" height="0" fill="#000"/><rect id="lbB" y="180" width="380" height="0" fill="#000"/><text id="tx" x="190" y="48" text-anchor="middle" font-family="Lilita One" font-size="40" fill="#fff" stroke="#1a1020" stroke-width="5" paint-order="stroke" opacity="0"></text></svg>`;
}
const PASSER={passA:()=>ME({x:80,y:155,s:.95}),passB:()=>ME({x:85,y:150,s:.92}),goal:()=>ME({x:95,y:158,s:.98})};
const START={passA:[100,156],passB:[106,152],goal:[118,160]};
function placeBall(x,y,gy,rot){const b=$("#bl"),s=$("#bs");if(!b)return;b.setAttribute("transform",`translate(${x} ${y}) rotate(${rot||0})`);s.setAttribute("cx",x);s.setAttribute("cy",gy??y+6)}
function run(dur,fn,done){if(RM)dur=60;const t0=performance.now();const f=now=>{const t=Math.min(1,(now-t0)/dur);fn(t);t<1?requestAnimationFrame(f):done&&done()};requestAnimationFrame(f)}
const ease=t=>t<.5?2*t*t:1-(-2*t+2)**2/2;
function kick(type,on){const pa=$("#pa");if(pa)pa.innerHTML=FIG({...PASSER[type](),kick:on?1:0})}
function shout(t){const tx=$("#tx");if(!tx)return;tx.textContent=t;tx.setAttribute("opacity",1);tx.style.transformOrigin="190px 40px";tx.animate&&!RM&&tx.animate([{transform:"scale(.2)"},{transform:"scale(1.15)"},{transform:"scale(1)"}],{duration:450})}
/* ===== cinemática: cámara que sigue la pelota, franjas de cine, cámara lenta y flash ===== */
let CAM={x:190,y:90,z:1};
function cam(x,y,z){const c=$("#cam");if(!c)return;const hw=190/z,hh=90/z;x=Math.min(380-hw,Math.max(hw,x));y=Math.min(180-hh,Math.max(hh,y));
  CAM={x,y,z};c.setAttribute("transform",`translate(190 90) scale(${z}) translate(${-x} ${-y})`)}
function camTo(x,y,z,dur,cb){const a={...CAM};run(dur,t=>{const e=ease(t);cam(a.x+(x-a.x)*e,a.y+(y-a.y)*e,a.z+(z-a.z)*e)},cb)}
function bars(on){const T=$("#lbT"),B=$("#lbB");if(!T)return;const h0=+T.getAttribute("height"),h1=on?18:0;
  run(400,t=>{const h=h0+(h1-h0)*ease(t);T.setAttribute("height",h);B.setAttribute("height",h);B.setAttribute("y",180-h)})}
function flash(){const f=$("#fl");if(f)run(450,t=>f.setAttribute("opacity",(1-t)*.85))}
function shake(){const s=$("#sc");if(s&&s.animate&&!RM)s.animate([{transform:"translate(0,0)"},{transform:"translate(-6px,3px)"},{transform:"translate(5px,-4px)"},{transform:"translate(-3px,2px)"},{transform:"none"}],{duration:380})}
/* cámara lenta: rápido al salir, muy lento cerca del arquero, rápido al final */
const slow=t=>t<.3?t/.3*.5:t<.8?.5+(t-.3)/.5*.35:.85+(t-.8)/.2*.15;
function animate(type,saveIt,done){
  CAM={x:190,y:90,z:1};
  const [sx,sy]=START[type];
  if(type!=="goal"){
    const long=type==="passB",tx=288,ty=long?150:120;
    camTo(sx+30,sy-40,1.45,450,()=>{
      kick(type,1);setTimeout(()=>kick(type,0),300);
      run(long?1400:1150,t=>{const e=ease(t),gx=sx+(tx-sx)*e,gy=sy+(ty-sy)*e,lift=long?Math.sin(Math.PI*e)*85:0;
        placeBall(gx,gy-lift,gy+6,e*620);cam(gx,gy-lift*.6-30,1.45-.25*e)},
      ()=>{camTo(190,90,1,450);shout(long?"¡PASE LARGO!":"¡PASE!");done()})});
    return;
  }
  bars(1);
  camTo(sx+25,sy-58,1.7,650,()=>{
    kick(type,1);setTimeout(()=>kick(type,0),320);
    const tx=saveIt?318:350,ty=saveIt?112:96;
    run(1900,t=>{const e=slow(t),gx=sx+(tx-sx)*e,gy=sy+(130-sy)*e,by=sy+(ty-sy)*e-Math.sin(Math.PI*e)*30;
      placeBall(gx,by,gy+8,e*900);cam(gx-20+40*e,by-25+15*e,1.7-.4*e);
      const d=Math.min(1,Math.max(0,(e-.35)/.5)),kp=$("#kp");
      if(kp)kp.setAttribute("transform",saveIt?`translate(${330-d*14} ${142-d*16}) rotate(${-d*55})`:`translate(${330-d*30} ${142-d*10}) rotate(${-d*70})`);
      if(!saveIt&&e>.9){const n=$("#net");if(n)n.setAttribute("transform",`translate(${(e-.9)*40} 0)`)}},
    ()=>{if(saveIt){run(500,t=>placeBall(318-t*20,112+t*38,158,0),()=>{camTo(190,90,1,400);bars(0);shout("¡ATAJÓ!");done()})}
      else{flash();shake();camTo(300,100,1.25,350);shout("¡GOOOL!");if(navigator.vibrate)try{navigator.vibrate(80)}catch(e){};setTimeout(()=>bars(0),900);done()}});
  });
}

let RES=[],tab="inicio",G=null,tick=null,busy=false;
const OL='stroke="#1a1020" stroke-width="2" stroke-linejoin="round"';
const ICON={
 historia:`<path d="M4 27 C10 22 8 16 14 14 S22 10 27 5" fill="none" stroke="#a86a35" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 5"/><circle cx="7" cy="25" r="4" fill="#fff" ${OL}/><path d="M24 3v12" ${OL}/><path d="M24 3h6l-2 3 2 3h-6z" fill="#e2453c" ${OL}/>`,
 local:`<rect x="3" y="6" width="26" height="20" rx="3" fill="#fff" ${OL}/><rect x="4" y="7" width="24" height="6" fill="#74acdf"/><rect x="4" y="19" width="24" height="6" fill="#74acdf"/><circle cx="16" cy="16" r="2.6" fill="#f6b40e" stroke="#c9921a" stroke-width="1"/><rect x="3" y="6" width="26" height="20" rx="3" fill="none" ${OL}/>`,
 diario:`<rect x="4" y="7" width="24" height="21" rx="4" fill="#fff" ${OL}/><path d="M4 13h24" ${OL}/><rect x="4" y="7" width="24" height="6" rx="3" fill="#3aa0e6" ${OL}/><path d="M10 4v6M22 4v6" ${OL} stroke-linecap="round"/><path d="M16 15c3 3 4 5 4 7a4 4 0 0 1-8 0c0-2 1-3 2-4 0 1 1 2 2 2 0-2-1-3 0-5z" fill="#ff8a2a" ${OL}/>`,
 jugador:`<circle cx="16" cy="10" r="6" fill="#f3cfa8" ${OL}/><path d="M10 7c1-4 11-5 12 0l-2-1-2 2-2-2-2 2-2-2z" fill="#1a1020"/><path d="M5 29c0-8 5-11 11-11s11 3 11 11z" fill="var(--shirt)" ${OL}/><text x="16" y="27" text-anchor="middle" font-size="8" font-family="Lilita One" fill="#fff">10</text>`,
 estilos:`<path d="M10 4l-7 5 3 6 3-2v15h14V13l3 2 3-6-7-5c-1 3-3 4-6 4s-5-1-6-4z" fill="#3aa0e6" ${OL}/><path d="M13 4v24M19 4v24" stroke="#fff" stroke-width="2.4"/><path d="M10 4l-7 5 3 6 3-2v15h14V13l3 2 3-6-7-5c-1 3-3 4-6 4s-5-1-6-4z" fill="none" ${OL}/>`};
function duelBox(){
  if(!ONLINE.enabled)return `<div class="q duels"><small>Duelos por turnos</small>Muy pronto: desafiá a tus amigos y jugá cuando te toque.</div>`;
  if(!online)return `<div class="q duels"><small>Duelos por turnos</small>Conectando…</div>`;
  const row=d=>{const other=d.players.find(u=>u!==Duel.me),on=other?d.names[other]:"Esperando rival",m=Duel.score(d,Duel.me),o=other?Duel.score(d,other):0,mine=Duel.myTurn(d);
    const st=d.status==="done"?(m>o?`Ganaste ${m} a ${o}`:m<o?`Perdiste ${m} a ${o}`:`Empate ${m} a ${o}`):mine?"¡Te toca!":`Esperando a ${esc(on)}`;
    const nc=(d.chat||[]).filter(c=>c.u!==Duel.me&&c.t>(save.chatSeen[d.id]||0)).length;
    return `<div class="duel ${mine?"go":""}"><div><b>${esc(on)}</b><br><small>${st} · ronda ${Math.min(3,1+Math.floor((d.t+1)/2))} de 3</small></div>${other?`<button class="chatb" data-act="duelchat" data-id="${d.id}" aria-label="Chat">💬${nc?`<b class="badge">${nc}</b>`:""}</button>`:""}${mine?`<button class="btn gold" data-duel="${d.id}">Jugar</button>`:d.status==="done"&&other?`<button class="btn alt" data-act="rematch" data-other="${esc(on)}">Revancha</button>`:""}</div>`};
  return `<div class="q duels"><small>Duelos por turnos</small>3 rondas de 3 preguntas. Jugás tu turno y te avisamos cuando le toca al otro.</div>
  <div class="duelbtns"><button class="btn" data-act="duelrandom">Rival al azar</button><button class="btn" data-act="duelinvite">Invitar a un amigo</button></div>
  ${duels.length?duels.map(row).join(""):`<p class="note">Todavía no tenés duelos.</p>`}`}
const NAVI={
 tienda:`<path d="M4 12h24v15H4z" fill="#ffd6f0" ${OL}/><path d="M3 12l3-7h20l3 7z" fill="#ff5fa8" ${OL}/><path d="M9 5l-1 7M16 5v7M23 5l1 7" stroke="#fff" stroke-width="2"/><rect x="12" y="17" width="8" height="10" fill="#7ad0ff" ${OL}/>`,
 ranking:`<path d="M9 4h14v7a7 7 0 0 1-14 0z" fill="#ffc83a" ${OL}/><path d="M9 7H4c0 5 3 7 6 7M23 7h5c0 5-3 7-6 7" fill="none" ${OL}/><path d="M14 17h4v5h-4z" fill="#e8a520" ${OL}/><rect x="9" y="22" width="14" height="5" rx="1.5" fill="#a86a35" ${OL}/><path d="M16 6l1.2 2.6 2.8.3-2 1.9.5 2.8-2.5-1.4-2.5 1.4.5-2.8-2-1.9 2.8-.3z" fill="#fff"/>`,
 inicio:`<path d="M3 26V14c4-4 22-4 26 0v12z" fill="#7ad0ff" ${OL}/><path d="M3 14c4 3 22 3 26 0" fill="none" ${OL}/><path d="M7 26v-6h18v6" fill="#3fae5a" ${OL}/><path d="M16 4v6M16 4h6l-2 2 2 2h-6" fill="#ff5f5f" ${OL}/><circle cx="16" cy="23" r="2" fill="#fff" stroke="#1a1020"/>`,
 equipos:`<path d="M16 3l11 4v8c0 7-5 11-11 14C10 26 5 22 5 15V7z" fill="#74acdf" ${OL}/><path d="M16 3v26" stroke="#fff" stroke-width="3" opacity=".6"/><circle cx="12" cy="13" r="3" fill="#ffd9b0" ${OL}/><circle cx="20" cy="13" r="3" fill="#ffd9b0" ${OL}/><path d="M7 22c1-4 9-4 9 0M16 22c1-4 9-4 9 0" fill="#ffc83a" ${OL}/>`,
 vestuario:ICON.estilos};
function topbar(back){
  const m=save.me,b=PL[m.base];
  return `<header class="top">${back?`<button class="back" data-tab="inicio" aria-label="Volver al inicio">‹</button>`:`<button class="avatar" data-tab="vestuario" aria-label="Mi jugador"><img src="${b[0]}" alt=""></button>`}
  <span class="chip coin" title="Monedas"><i>●</i>${save.coins}</span>
  <span class="chip life" title="Vidas"><svg><use href="#heart"/></svg>${save.lives}<small>${save.lives>=5?"Completo":"+"}</small></span>
  ${back?`<h1>${back}</h1>`:`<button class="gear" data-act="settings" aria-label="Ajustes">⚙</button>`}</header>`;
}
function bottomnav(){
  return `<nav class="bnav">${[["tienda","Tienda"],["ranking","Ranking"],["inicio","Inicio"],["equipos","Equipos"],["vestuario","Vestuario"]].map(([k,l])=>`<button data-tab="${k}" aria-pressed="${tab===k}" class="${k==="inicio"?"mid":""}"><svg class="ic" viewBox="0 0 32 32">${NAVI[k]}</svg><span>${l}</span></button>`).join("")}</nav>`;
}
const untilMidnight=()=>{const n=new Date(),m=new Date(n);m.setHours(24,0,0,0);const d=m-n;return `${Math.floor(d/36e5)}h ${Math.floor(d%36e5/6e4)}m`};
const weekKey=()=>{const d=new Date();const j=new Date(d.getFullYear(),0,1);return d.getFullYear()+"-"+Math.ceil(((d-j)/864e5+j.getDay()+1)/7)};
function header(){return ""}
let splashed=false,lastTab="",popMe=false,celebNext=false;
const ONB=[
 ["⚽","Cada partido es una jugada","Respondé 5 preguntas. Cada acierto es un pase hacia el arco rival, y la última es el gol."],
 ["🧤","Si errás, ataja el arquero","Perdés la pelota, pero podés jugar un córner con una vida o mirando un video."],
 ["🏆","Del potrero a la final del mundo","Ganá estrellas, abrí 6 zonas y juntá monedas con el bono y el desafío diario."],
 ["👕","Armá tu jugador","Elegí cara, color de camiseta, nombre y número. ¡Te esperamos en la cancha!"]];
let chatOpen=null;
function openChat(d){chatOpen=d.id;const CH=D.chat||[],c=d.chat||[],other=d.players.find(u=>u!==Duel.me);
  save.chatSeen[d.id]=Date.now();persist();
  modal(`<h2>${esc(d.names[other]||"Rival")}</h2><div class="chatlog">${c.length?c.map(m=>`<p class="${m.u===Duel.me?"me":""}">${esc(CH[m.k]||"")}</p>`).join(""):`<p class="note">Mandale un mensaje.</p>`}</div>
  <div class="phrases">${CH.map((p,k)=>`<button data-act="say" data-id="${d.id}" data-k2="${k}">${esc(p)}</button>`).join("")}</div><button class="btn alt" data-act="closehome">Cerrar</button>`);
  const l=document.querySelector(".chatlog");if(l)l.scrollTop=l.scrollHeight}
function onboarding(i){const [ico,t,p]=ONB[i],last=i===ONB.length-1;
  $("#app").innerHTML=`<div class="onb"><button class="skip" data-act="onbskip">Saltar</button><div class="onbico">${ico}</div><h2>${t}</h2><p>${p}</p>
  <div class="dots">${ONB.map((_,k)=>`<i class="${k===i?"on":""}"></i>`).join("")}</div>
  <button class="btn gold" data-act="${last?"onbskip":"onbnext"}" data-k2="${i+1}">${last?"Armar mi jugador":"Siguiente"}</button></div>`}
function renderSplash(){
  $("#app").innerHTML=`<div class="splash"><img src="${D.art.cover}" alt="El pibe pateando en el potrero al atardecer"><div class="splash-ui"><h1>De potrero<br>a la final</h1><button class="btn gold" id="play">Jugar</button></div></div>`;
}
function renderHome(){
  if(!splashed)return renderSplash();
  clearInterval(tick);G=null;busy=false;let body="";
  if(save.week!==weekKey()){save.week=weekKey();save.weekStars=0;persist()}
  let back="";
  if(tab==="inicio"){
    let gcur=0;while(save.stars[gcur]>0&&gcur<ZS.length*ZL-1)gcur++;const zc=zoneOfLv(gcur),bonus=save.bonusDay!==today,vids=save.videoDay===today?save.videos:0;
    const side=(act,ico,label,badge,cls)=>`<button class="sideb ${cls||""}" data-act="${act}"><span class="sico">${ico}</span><span class="slab">${label}</span>${badge?`<b class="badge">${badge}</b>`:""}</button>`;
    body=`<div class="home"><img class="hero" src="${D.art.cover}" alt="">
    <div class="side left">${side("go-historia",`<svg viewBox="0 0 32 32">${ICON.historia}</svg>`,"Cancha")}${side("go-diario",`<svg viewBox="0 0 32 32">${ICON.diario}</svg>`,save.lastDaily===today?"Hecho":untilMidnight(),save.lastDaily===today?"":"1")}${side("go-local",`<svg viewBox="0 0 32 32">${ICON.local}</svg>`,"Local")}</div>
    <div class="side right">${side("bonus",`<span class="emo">🎁</span>`,bonus?"¡Gratis!":untilMidnight(),bonus?"1":"",bonus?"glow":"")}${side("freevid",`<span class="emo">📺</span>`,`${vids}/3`,"",vids>=3?"dim":"")}${side("go-duelos",`<span class="emo">⚔️</span>`,"Duelos")}</div>
    <div class="playwrap"><button class="play" data-act="playnext"><small>${esc(zc.name.split("·")[1]||zc.name)}${gcur%ZL===ZL-1?" · FINAL":""}</small><span>Nivel ${gcur+1}</span></button></div></div>`}
  else if(tab==="tienda"){back="Tienda";
    const off=(t,desc,price,act,cls)=>`<div class="offer ${cls||""}"><div><b>${t}</b><small>${desc}</small></div><button class="btn gold" data-act="${act}">${price}</button></div>`;
    body=`<div class="shop"><h2 class="ribbon">Ofertas</h2>
    ${off("Sin anuncios","Chau intersticiales para siempre + 1000 monedas",save.noAds?"Comprado":"2,99 USD","buynoads","big")}
    ${off("Bolsa de monedas","1000 monedas","0,99 USD","buycoins1")}
    ${off("Cofre de monedas","5000 monedas + 3 vidas","3,99 USD","buycoins2")}
    <h2 class="ribbon">Con monedas</h2>
    ${off("Recargar vidas","Volvés a tener 5 vidas","● 300","refill")}
    <p class="note">Compras simuladas en esta versión de prueba.</p></div>`}
  else if(tab==="ranking"){back="Ranking";
    const total=Object.values(save.stars).reduce((a,b)=>a+b,0);
    body=`<div class="shop"><h2 class="ribbon">Copa semanal</h2>
    <div class="podium">${[["2","—","500"],["1",esc(save.me.name),"1000"],["3","—","250"]].map(([p,n,c])=>`<div class="pod p${p}"><b>${n}</b><small>Premio</small><span>● ${c}</span><i>${p}</i></div>`).join("")}</div>
    <div class="offer"><div><b>${esc(save.me.name)}</b><small>Estrellas esta semana</small></div><span class="big">${save.weekStars}</span></div>
    <div class="offer"><div><b>Total de estrellas</b><small>Desde que empezaste</small></div><span class="big">${total}</span></div>
    <p class="note">El ranking con otros jugadores se activa junto con los duelos online.</p></div>`}
  else if(tab==="equipos"){back="Equipos";
    body=`<div class="shop"><h2 class="ribbon">Mi equipo</h2><div class="offer"><div><b>Armá tu equipo con amigos</b><small>Sumen estrellas juntos, pídanse vidas y chateen. Llega con la versión online.</small></div></div>
    <button class="btn" data-act="go-duelos">Mientras tanto: desafiá a un amigo</button></div>`}
  else if(tab==="diario"){back="Desafíos";const done=save.lastDaily===today;
    body=`<div class="match"><div class="pitch">${scene("goal")}</div><div class="q"><small>Desafío diario</small>5 preguntas iguales para todos los jugadores del mundo, todos los días.</div>
    <div class="score"><span>Racha</span><span class="big">${save.streak} ${save.streak===1?"día":"días"}</span></div>
    <button class="btn gold" id="daily" ${done?"disabled":""}>${done?"Ya jugaste hoy, volvé mañana":"Jugar el desafío de hoy"}</button>${duelBox()}</div>`}
  else if(tab==="vestuario"){const m=save.me;back="Vestuario";
    body=`<div class="match maker"><div class="pitch"><svg viewBox="0 0 380 180">${DEFS()}<image href="${D.art.background}" x="0" y="-10" width="380" height="200" preserveAspectRatio="xMidYMid slice"/>${FIG({...ME({x:190,y:172,s:1.45}),pop:popMe,ball:true,breath:true})}${FIG({x:70,y:150,s:1.05,kit:"us",b:mateB(0),num:4})}${FIG({x:310,y:150,s:1.05,kit:"them",b:5,num:5})}</svg></div>
    <h2>Tu cara</h2><div class="faces">${PL.map((b,k)=>`<button data-base="${k}" aria-pressed="${m.base===k}" aria-label="${esc(b[2])}"><img src="${b[0]}" alt=""></button>`).join("")}</div>
    <h2>Color de la camiseta</h2><div class="swatches">${COLS.map(([n,c])=>`<button data-color="${c}" aria-pressed="${m.color===c}" aria-label="${esc(n)}" title="${esc(n)}" style="background:${c}"></button>`).join("")}</div>
    <div class="fields"><label>Nombre<input id="mname" maxlength="12" value="${esc(m.name)}" autocomplete="off"></label><label>Número<input id="mnum" type="number" min="1" max="99" inputmode="numeric" value="${m.num}"></label></div>
    <button class="btn gold" data-act="meok">${m.set?"Listo":"¡A la cancha!"}</button></div>`;
    popMe=false}
  else{const loc=tab==="local",z=loc?THEME.local:Z;back=loc?"Local":"Historia";
    const zstore=loc?save.local:Object.fromEntries(Object.entries(save.stars).filter(([k])=>Math.floor(k/ZL)===zi).map(([k,v])=>[k-zi*ZL,v]));
    const picker=loc?"":`<div class="zones">${ZS.map((q,k)=>`<button data-zone="${k}" aria-pressed="${k===zi}" ${zoneOpen(k)?"":"disabled"} aria-label="${esc(q.name)}">${zoneOpen(k)?k+1:"🔒"}</button>`).join("")}</div>`;
    body=`<div class="zone"><div><b>${z.name}</b><br><small>${z.sub} · cada nivel es un pase hacia el arco rival</small></div>${loc?`<span class="pill">AR</span>`:""}</div>
    ${picker}<div class="mapwrap" style="${loc?"":lookVars(Z)}">${pitchMap(loc?"local":"historia",zstore)}</div>`}
  $("#app").innerHTML=topbar(back)+`<main class="scr">${body}</main>`+bottomnav();
  if(lastTab!==tab){scrollTo(0,0);lastTab=tab}
  if(celebNext){celebNext=false;setTimeout(()=>document.querySelectorAll(".rig .celeb").forEach(a=>{try{a.beginElement()}catch(e){}}),50)}
}
/* Preguntas sin repetir: primero las no vistas, de la dificultad del nivel o menor.
   Cuando se ven todas las del grupo, se vuelve a empezar. */
function pickFresh(key,pool,k,maxD){
  const seen=new Set(save.seen[key]||[]);
  let fresh=pool.filter(q=>!seen.has(q[4]));
  if(fresh.length<k){save.seen[key]=[];fresh=pool.slice()}
  const r=Math.random;
  const easy=shuffle(fresh.filter(q=>q[5]<=maxD),r),rest=shuffle(fresh.filter(q=>q[5]>maxD),r);
  const out=easy.concat(rest).slice(0,k);
  save.seen[key]=(save.seen[key]||[]).concat(out.map(q=>q[4]));persist();
  return out;
}
function duelQids(){return shuffle(GENERAL.filter(q=>q[5]>=2),Math.random).slice(0,9).map(q=>q[4])}
function startDuel(d){const t=Duel.myTurn(d);if(!t)return;
  G={mode:"duelo",lv:0,fin:false,duel:d.id,qs:t.qids.map(id=>QBYID[id]).filter(Boolean),spare:null,i:0,ok:0,res:[],corner:true,rival:(()=>{const o=d.players.find(u=>u!==Duel.me);return o?d.names[o]:"Rival"})()};
  renderMatch()}
function startMatch(mode,lv){
  if(save.lives<=0&&mode!=="diario")return modal(`<h2>Sin vidas</h2><p>Esperá a que se recarguen o mirá un video para sumar una.</p><button class="btn gold" data-act="adlife">Ver video: +1 vida</button><button class="btn alt" data-act="close">Volver</button>`);
  const ZN=zoneOfLv(lv),pool=mode==="local"?LOCAL_AR:GENERAL,fin=mode==="historia"&&lv%ZL===ZL-1;
  const seed=mode==="diario"?[...today].reduce((a,c)=>(a*31+c.charCodeAt(0))%233280,7):(lv+1)*977+(mode==="local"?5:0);
  const n=fin?10:5;let qs;
  if(mode==="diario"){qs=shuffle(pool,rng(seed)).slice(0,n+1)}
  else qs=pickFresh(mode,pool,n+1,mode==="historia"?ZN.difficulty[lv%ZL<7?0:lv%ZL<14?1:2]:(lv<3?2:3));
  G={mode,lv,fin,qs:qs.slice(0,n),spare:qs[n],i:0,ok:0,corner:false,rival:(mode==="historia"?ZN:ZS[0]).rivals[lv%5]};
  renderMatch();
}
const nextType=()=>G.ok>=G.qs.length-1?"goal":G.ok%2?"passB":"passA";
function renderMatch(){
  busy=false;const q=G.cur||G.qs[G.i],total=G.qs.length,order=shuffle([0,1,2,3],rng(G.i*13+G.lv+7));
  const title=G.mode==="duelo"?"Duelo":G.mode==="diario"?"Desafío diario":G.mode==="local"?`Local · Nivel ${G.lv+1}`:G.fin?"FINAL del potrero":`Nivel ${G.lv+1}`;
  G.type=nextType();
  $("#app").innerHTML=`<header><button class="btn alt" id="back" style="min-height:44px;padding:0 14px">Salir</button><h1 style="text-align:center">${title}</h1><span class="pill"><svg><use href="#heart"/></svg>${save.lives}</span></header>
  <div class="match"><div class="score"><span>Tu equipo</span><span class="big">${G.ok} / ${total}</span><span>${esc(G.rival)}</span></div>
  <div class="pitch" style="${G.mode==="historia"?lookVars(zoneOfLv(G.lv)):""}">${stillOrScene()}</div>
  <div class="timer"><i id="tb"></i></div>
  <div class="q"><small>${G.cur?"Córner: pregunta extra":`Pregunta ${G.i+1} de ${total}`} · ${esc(q[3])}</small>${esc(q[0])}</div>
  <div class="opts">${order.map(k=>`<button data-k="${k}">${esc(q[1][k])}</button>`).join("")}</div></div>`;
  if(!$(".pitch .still"))placeBall(...START[G.type]);
  let t=THEME.perQ;const tb=$("#tb");clearInterval(tick);
  tick=setInterval(()=>{t-=.1;tb.style.width=Math.max(0,t/THEME.perQ*100)+"%";if(t<=0){clearInterval(tick);answer(-1)}},100);
}
/* cinemática en video para el gol (estilo shonen). Si no se puede reproducir, usa la animación. */
const VIDS=D.art.videos||{};
const hasVid=k=>VIDS[k]&&save.style==="shonen"&&(!G||G.mode!=="historia"||zoneOfLv(G.lv).videos);
function playVid(kind,done){const GV=VIDS[kind];
  const box=$(".pitch");let fin=false;const end=()=>{if(fin)return;fin=true;done()};
  box.innerHTML=`<video class="cine" src="${GV.src}" poster="${GV.poster}" playsinline preload="auto"></video>`;
  const v=box.querySelector("video");v.onended=end;v.onerror=()=>{box.innerHTML=scene(kind==="save"?"goal":kind);placeBall(...START[kind==="save"?"goal":kind]);animate(kind==="save"?"goal":kind,kind==="save",end)};
  v.play().catch(()=>{v.muted=true;v.play().catch(()=>v.onerror())});
  setTimeout(end,9000);
}
/* durante la pregunta: una imagen de un momento del partido, con un zoom lento */
function stills(){const z=G.mode==="historia"?zoneOfLv(G.lv):ZS[0];return save.style==="shonen"&&z.stills&&z.stills.length?z.stills:null}
function stillOrScene(){const st=stills();if(!st)return scene(G.type);
  G.stillN=((G.stillN??Math.floor(Math.random()*st.length))+1)%st.length;
  const k=G.stillN,dir=["kbA","kbB","kbC"][k%3];
  return `<div class="still"><img class="${dir}" src="${st[k]}" alt="" style="animation-duration:${THEME.perQ}s"></div>`}
function sceneBack(type){const b=$(".pitch");if(b&&!b.querySelector("#sc")){b.innerHTML=scene(type);placeBall(...START[type])}}
function answer(k){
  if(busy)return;busy=true;clearInterval(tick);
  const q=G.cur||G.qs[G.i],right=k===q[2];if(G.mode==="duelo")RES.push(right);
  document.querySelectorAll(".opts button").forEach(b=>{b.disabled=true;const bk=+b.dataset.k;if(bk===q[2])b.classList.add("ok");else if(bk===k)b.classList.add("bad")});
  if(right){G.ok++;if(hasVid(G.type))return playVid(G.type,()=>setTimeout(next,800));sceneBack(G.type);animate(G.type,false,()=>setTimeout(next,THEME.pause))}
  else{
    const after=()=>{
      if(G.cur||G.corner)return setTimeout(next,THEME.pause);
      setTimeout(()=>modal(`<h2>¡Atajada!</h2><p>${k<0?"Se terminó el tiempo y el":"El"} arquero la tiró al córner. Tenés una chance más con otra pregunta.</p>
      <button class="btn gold" data-act="cornerad">Ver video y patear el córner</button>
      <button class="btn" data-act="cornerlife" ${save.lives>0?"":"disabled"}>Usar 1 vida (te quedan ${save.lives})</button>
      <button class="btn alt" data-act="skip">Seguir sin córner</button>`),700)};
    if(hasVid("save"))playVid("save",after);
    else{const sc=$(".pitch");sc.innerHTML=scene("goal");placeBall(...START.goal);animate("goal",true,after)}
  }
}
function next(){if(!G)return;if(G.cur)G.cur=null;G.i++;if(G.i>=G.qs.length)return finish();renderMatch()}
function finish(){
  if(G.mode==="duelo"){const id=G.duel,ok=G.ok,n=G.qs.length;G=null;
    Duel.submit(id,RES).then(r=>modal(`<h2>${r.done?"¡Terminó el duelo!":"Turno jugado"}</h2><p>${ok} de ${n} correctas.${r.done?"":" Te avisamos cuando te toque de nuevo."}</p><button class="btn alt" data-act="map">Volver</button>`))
      .catch(e=>modal(`<h2>No se pudo guardar</h2><p>${esc(e.message)}</p><button class="btn alt" data-act="map">Volver</button>`));RES=[];return}
  const total=G.qs.length,ratio=G.ok/total,stars=ratio>=1?3:ratio>=.8?2:ratio>=.6?1:0;
  const prev=G.mode==="historia"?(save.stars[G.lv]||0):G.mode==="local"?(save.local[G.lv]||0):0,gain=Math.max(0,stars-prev);
  save.weekStars=(save.weekStars||0)+gain;const coinsWon=stars*20+(G.fin&&stars?200:0)+(G.mode==="diario"?50:0);save.coins+=coinsWon;
  if(G.mode==="historia")save.stars[G.lv]=Math.max(save.stars[G.lv]||0,stars);
  if(G.mode==="local")save.local[G.lv]=Math.max(save.local[G.lv]||0,stars);
  if(G.mode==="diario"){save.streak=(save.lastDaily?save.streak:0)+1;save.lastDaily=today}
  if(!stars&&G.mode!=="diario")save.lives=Math.max(0,save.lives-1);
  save.played++;persist();
  const grid=G.qs.map((_,i)=>i<G.ok?"⚽":"⬜").join("");
  const share=`De potrero a la final · ${G.mode==="diario"?"Desafío diario":"Nivel "+(G.lv+1)} ${G.ok}/${total}\n${grid}`;
  const canNext=stars&&G.mode!=="diario"&&G.lv<(G.mode==="local"?THEME.local.levels:ZS.length*ZL)-1,won=G.fin&&stars,ZN=zoneOfLv(G.lv);
  modal(`<h2>${won?(G.lv===ZS.length*ZL-1?"¡Campeón del mundo!":"¡Ganaste la final!"):stars?"¡Ganaste!":"Perdiste el partido"}</h2>
  <div class="stars">${[0,1,2].map(k=>`<svg class="${k<stars?"on":""}" viewBox="0 0 24 24"><use href="#star" fill="${k<stars?"#ffc83a":"#d8c6ad"}"/></svg>`).join("")}</div>
  <p>${G.ok} de ${total} respuestas correctas${stars?"":" · perdiste 1 vida"}</p>${coinsWon?`<p class="big">● +${coinsWon}</p>`:""}
  ${won?`<p><b>${esc(ZN.prize)}</b></p>`:""}
  ${canNext?`<button class="btn gold" data-act="next">Siguiente pase</button>`:""}
  ${!stars&&G.mode!=="diario"?`<button class="btn gold" data-act="retry">Revancha</button>`:""}
  <button class="btn" data-act="share">Copiar resultado para WhatsApp</button>
  <button class="btn alt" data-act="map">Volver a la cancha</button><p class="note" id="cp"></p>`,share);
}
let shareText="";
function modal(html,s){shareText=s||shareText;const v=document.createElement("div");v.className="veil";v.innerHTML=`<div class="modal" role="dialog">${html}</div>`;document.body.appendChild(v);const b=v.querySelector("button:not(:disabled)");if(b)b.focus()}
function closeModal(){document.querySelectorAll(".veil").forEach(v=>v.remove())}
function fakeAd(label,then){closeModal();if(window.NativeAds&&NativeAds.ready){const inter=label.startsWith("Intersticial");NativeAds.show(inter?"interstitial":"rewarded").then(ok=>{if(ok||inter)then()});return}modal(`<div class="ad">Anuncio de prueba<br><span id="adc">3</span></div><p>${label}</p>`);let c=3;const iv=setInterval(()=>{c--;const e=$("#adc");if(e)e.textContent=c;if(c<=0){clearInterval(iv);closeModal();then()}},1000)}
/* intersticial: cada 3 partidos, nunca en los niveles 1 a 5, nunca tras una final ni en el diario */
function maybeInterstitial(then){if(!save.noAds&&G&&G.mode==="historia"&&G.lv>=D.interstitial.fromLevel-1&&!G.fin&&save.played%D.interstitial.every===0)fakeAd("Intersticial: aparece cada 3 partidos",then);else then()}
document.addEventListener("click",e=>{
  const t=e.target.closest("[data-duel],[data-zone],[data-base],[data-color],#play,[data-half],[data-tab],[data-lv],[data-k],[data-act],[data-style],#back,#daily");if(!t)return;
  if(t.dataset.tab){tab=t.dataset.tab;half=null;return renderHome()}
  if(t.dataset.half){half=+t.dataset.half;return renderHome()}
  if(t.dataset.duel){const d=duels.find(x=>x.id===t.dataset.duel);if(d){RES=[];startDuel(d)}return}
  if(t.dataset.zone){zi=+t.dataset.zone;Z=ZS[zi];half=null;return renderHome()}
  if(t.dataset.style){save.style=t.dataset.style;persist();return renderHome()}
  if(t.id==="back")return renderHome();
  if(t.id==="play"){splashed=true;if(!save.onb&&!save.me.set)return onboarding(0);tab=save.me.set?"inicio":"vestuario";return renderHome()}
  if(t.dataset.base){save.me.base=+t.dataset.base;popMe=true;celebNext=true;persist();return renderHome()}
  if(t.dataset.color){save.me.color=t.dataset.color;popMe=true;celebNext=true;applyKit();persist();return renderHome()}
  if(t.id==="daily")return startMatch("diario",0);
  if(t.dataset.lv!==undefined){if(!t.classList.contains("locked"))startMatch(tab,+t.dataset.lv+(tab==="historia"?zi*ZL:0));return}
  if(t.dataset.k!==undefined&&!t.disabled)return answer(+t.dataset.k);
  const a=t.dataset.act;if(!a)return;
  const corner=()=>{G.corner=true;G.cur=G.spare;renderMatch()};
  if(a==="cornerad")fakeAd("Video con recompensa: córner",corner);
  if(a==="cornerlife"){save.lives--;persist();closeModal();corner()}
  if(a==="skip"){closeModal();next()}
  if(a==="adlife")fakeAd("Video con recompensa: +1 vida",()=>{save.lives++;persist();renderHome()});
  if(a==="close")closeModal();
  if(a==="duelchat"||a==="say"){const id=t.dataset.id,send=a==="say"?Duel.say(id,+t.dataset.k2):Promise.resolve();
    send.catch(()=>{}).then(()=>{const d=duels.find(x=>x.id===id);if(!d)return;closeModal();openChat(d)});return}
  if(a==="onbnext")return onboarding(+t.dataset.k2);
  if(a==="onbskip"){save.onb=true;persist();tab="vestuario";return renderHome()}
  if(a.startsWith("go-")){tab=a==="go-duelos"?"diario":a.slice(3);half=null;return renderHome()}
  if(a==="playnext"){let g=0;while(save.stars[g]>0&&g<ZS.length*ZL-1)g++;zi=Math.floor(g/ZL);Z=ZS[zi];tab="historia";return startMatch("historia",g)}
  if(a==="bonus"){if(save.bonusDay===today)return modal(`<h2>Bono diario</h2><p>Ya lo abriste hoy. Vuelve en ${untilMidnight()}.</p><button class="btn alt" data-act="close">Cerrar</button>`);
    modal(`<h2 class="ribbon">¡Bono diario!</h2><p>Elegí una pelota para tu premio de hoy.</p><div class="balls">${[...Array(9)].map((_,k)=>`<button data-act="pickball" data-k2="${k}" aria-label="Pelota ${k+1}">⚽</button>`).join("")}</div>`)}
  if(a==="pickball"){const prizes=[[100,0],[150,0],[200,0],[300,0],[50,1],[100,1],[500,0],[0,2],[250,0]],pr=prizes[Math.floor(Math.random()*prizes.length)];
    save.coins+=pr[0];save.lives+=pr[1];save.bonusDay=today;persist();closeModal();
    modal(`<h2>¡Premio!</h2><p class="big">${pr[0]?`● ${pr[0]} monedas`:""}${pr[0]&&pr[1]?" + ":""}${pr[1]?`❤ ${pr[1]} vida${pr[1]>1?"s":""}`:""}</p><button class="btn gold" data-act="closehome">Genial</button>`)}
  if(a==="closehome"){chatOpen=null;closeModal();return renderHome()}
  if(a==="freevid"){const v=save.videoDay===today?save.videos:0;if(v>=3)return modal(`<h2>Videos gratis</h2><p>Ya viste los 3 de hoy. Vuelven en ${untilMidnight()}.</p><button class="btn alt" data-act="close">Cerrar</button>`);
    fakeAd("Video con recompensa: 75 monedas",()=>{save.videoDay=today;save.videos=v+1;save.coins+=75;persist();renderHome()})}
  if(a==="refill"){if(save.coins<300)return modal(`<h2>Te faltan monedas</h2><p>Necesitás 300.</p><button class="btn alt" data-act="close">Cerrar</button>`);save.coins-=300;save.lives=Math.max(save.lives,5);persist();renderHome()}
  if(a==="buychibi"){if(save.chibi)return;if(save.coins<1500)return modal(`<h2>Te faltan monedas</h2><p>Necesitás 1500.</p><button class="btn alt" data-act="close">Cerrar</button>`);save.coins-=1500;save.chibi=true;persist();renderHome()}
  if(a==="buycoins1"){save.coins+=1000;persist();renderHome()}
  if(a==="buycoins2"){save.coins+=5000;save.lives+=3;persist();renderHome()}
  if(a==="settings")modal(`<h2>Ajustes</h2><p>Versión de prueba ${esc(String(D.version||1))}.</p><button class="btn" data-act="go-vestuario">Cambiar mi jugador</button><button class="btn alt" data-act="close">Cerrar</button>`);
  if(a==="duelrandom"){t.disabled=true;Duel.random(save.me.name,duelQids()).then(id=>Duel.get(id)).then(d=>{RES=[];if(d&&Duel.myTurn(d))startDuel(d);else renderHome()})}
  if(a==="duelinvite"||a==="rematch"){t.disabled=true;Duel.create(save.me.name,duelQids(),false).then(async id=>{
    const url=(ONLINE.shareUrl||`https://${ONLINE.firebase.projectId}.web.app/`)+"?duelo="+id,txt=`Te desafío a un duelo en De potrero a la final ⚽ ${url}`;
    try{if(navigator.share)await navigator.share({text:txt});else location.href="https://wa.me/?text="+encodeURIComponent(txt)}catch(e){}
    const d=await Duel.get(id);RES=[];if(d)startDuel(d)})}
  if(a==="meok"){save.me.set=true;persist();if(online)Duel.saveProfile({nick:save.me.name,base:save.me.base,color:save.me.color,num:save.me.num});tab="inicio";return renderHome()}
  if(a==="unlockad")fakeAd("Video con recompensa: desbloquear chibi",()=>{save.chibi=true;save.style="chibi";persist();renderHome()});
  if(a==="buynoads"){if(!save.noAds)save.coins+=1000;save.noAds=true;save.chibi=true;persist();renderHome()}
  if(a==="map"){closeModal();maybeInterstitial(renderHome)}
  if(a==="next"){const{mode,lv}=G;closeModal();if(mode==="historia"){zi=Math.floor((lv+1)/ZL);Z=ZS[zi];half=null}maybeInterstitial(()=>startMatch(mode,lv+1))}
  if(a==="retry"){const{mode,lv}=G;closeModal();startMatch(mode,lv)}
  if(a==="share"){try{navigator.clipboard.writeText(shareText).then(()=>{$("#cp").textContent="Copiado"},()=>{$("#cp").textContent=shareText})}catch(err){$("#cp").textContent=shareText}}
});
document.addEventListener("input",e=>{
  if(e.target.id==="mname"){save.me.name=e.target.value.trim().slice(0,12)||"Vos";persist()}
  if(e.target.id==="mnum"){const n=Math.round(+e.target.value);if(n>=1&&n<=99){save.me.num=n;persist()}}
});
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.classList&&e.target.classList.contains("node")){e.preventDefault();e.target.dispatchEvent(new MouseEvent("click",{bubbles:true}))}});
renderHome();
})().catch(e=>{document.getElementById('app').textContent='No se pudo cargar el juego: '+e.message});
