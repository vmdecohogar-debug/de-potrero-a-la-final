/* De potrero a la final: motor del juego.
   El contenido (zonas, rutas de pases, rivales, preguntas) se carga desde /data.
   Para cambiar la temática se editan los JSON, no este archivo. */
(async()=>{
const getJSON=p=>fetch(p).then(r=>{if(!r.ok)throw new Error(p);return r.json()});
const D=await getJSON("data/theme.json");
const toArr=list=>list.map(x=>[x.q,x.o,x.c,x.t,x.id,x.d||1]);
const GENERAL=toArr(await getJSON(`data/questions/general.${D.lang}.json`));
const LOCAL_AR=toArr(await getJSON(`data/questions/local.AR.${D.lang}.json`));
const Z=D.zones[0],LC=D.local.AR;
const THEME={zone:{name:Z.name,sub:Z.sub,levels:Z.levels},local:{name:LC.name,sub:LC.sub,levels:LC.levels},rival:D.rival,perQ:D.perQ,pause:D.pause};
const KITS=D.kits;
let off=0;const ROUTE={historia:Z.halves.map(h=>{const r={name:h.name,seq:h.seq,off,shot:h.shot};off+=h.seq.length-1+(h.shot?1:0);return r}),local:[{name:"",seq:LC.seq,off:0,shot:true}]};
if(window.NativeAds)NativeAds.init();
/* ===== estado guardado en el celular, sin registro ===== */
const KEY="potrero-proto-v1";
let save={lives:5,stars:{},local:{},played:0,streak:0,lastDaily:"",style:"shonen",chibi:false,noAds:false,seen:{}};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s)save={...save,...s}}catch(e){}
if(!save.seen)save.seen={};
if(save.style==="cel"||(save.style==="chibi"&&!save.chibi))save.style="shonen";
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
const SPR=D.art.sprites;
function FIG(o){
  if((o.st||save.style)!=="shonen")return P(o);
  const [src,ar]=o.kick?SPR.kick:SPR[o.kit],h=96*o.s,w=h*ar;
  return `<g transform="translate(${o.x} ${o.y})"><ellipse cy="1" rx="${w*.32}" ry="${h*.035+1}" fill="#0004"/><image href="${src}" x="${-w/2}" y="${-h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMax meet"/></g>`;
}
/* ===== cancha en perspectiva ===== */
const proj=(u,v)=>{const z=1+v*1.6,s=1/z,sF=1/2.6;return{x:200+(u-.5)*370*s,y:100+455*((s-sF)/(1-sF)),s}};
const US=[[.5,.03],[.85,.19],[.62,.15],[.38,.15],[.15,.19],[.5,.31],[.72,.45],[.28,.45],[.86,.66],[.5,.73],[.14,.66]];
const THEM=[[.5,.98],[.2,.85],[.4,.88],[.6,.88],[.8,.85],[.25,.62],[.5,.57],[.75,.62],[.3,.29],[.64,.27],[.93,.48]];
const NUM=[1,4,2,6,3,5,8,10,7,9,11];
let half=null;
function pitchMap(mode,store){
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
    marks+=`<g class="node ${open(i)?"":"locked"} ${i===cur?"cur":""}" data-lv="${i+off}" tabindex="${open(i)?0:-1}" role="button" aria-label="Nivel ${i+off+1}" transform="translate(${m.x.toFixed(1)} ${m.y.toFixed(1)})">
      <circle r="${rr+9}" fill="transparent"/><circle class="ring" r="${rr}" fill="${fin?"var(--gold)":done(i)?"#fff":open(i)?"var(--shirt)":"#5c3a1d"}" stroke="#1a1020" stroke-width="2.5"/>
      <text y="5" text-anchor="middle" font-size="${fin?11:13}" fill="${fin?"#3a2200":done(i)?"#1a1020":"#fff"}">${fin?"FINAL":i+off+1}</text>
      ${s?`<g transform="translate(-13 ${rr-2})">${[0,1,2].map(k=>`<use href="#star" x="${k*9}" width="9" height="9" fill="${k<s?"#ffc83a":"#fff8"}" stroke="#1a1020" stroke-width=".6"/>`).join("")}</g>`:""}</g>`}
  const players=[...US.map((p,i)=>({p,kit:i?"us":"usgk",n:i,num:NUM[i]})),...THEM.map((p,i)=>({p,kit:i?"them":"themgk",n:i+5,num:NUM[i]}))].sort((a,b)=>b.p[1]-a.p[1]);
  let near="",far="";
  for(const o of players){const q=proj(...o.p);const sv=FIG({x:q.x,y:q.y,s:q.s*.62,kit:o.kit,n:o.n,num:o.num});if(o.p[1]>.5)far+=sv;else near+=sv}
  const holder=cur<n?proj(...US[seq[cur]]):last?proj(...US[seq[seq.length-1]]):proj(.5,1);
  const ball=`<g transform="translate(${holder.x+9*holder.s} ${holder.y-2})"><ellipse cy="3" rx="${6*holder.s}" ry="${2*holder.s}" fill="#0004"/><circle r="${5*holder.s+1.5}" fill="#fff" stroke="#1a1020" stroke-width="1.5"/><circle r="${2*holder.s}" fill="#1a1020"/></g>`;
  const back=`<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--sky1)"/><stop offset="1" stop-color="var(--sky2)"/></linearGradient></defs>
   <rect width="400" height="110" fill="url(#sk)"/><rect y="100" width="400" height="490" fill="var(--dirt2)"/><circle cx="320" cy="60" r="22" fill="#fff2c4" opacity=".85"/>
   ${[[0,40,70],[60,30,55],[110,46,80],[190,36,60],[250,50,75],[330,34,70]].map(([x,h,w])=>`<rect x="${x}" y="${100-h}" width="${w}" height="${h}" fill="light-dark(#8a4f3a,#2a1a30)"/><rect x="${x+10}" y="${108-h}" width="8" height="8" fill="light-dark(#ffd77a,#ffcf6a)" opacity=".8"/>`).join("")}
   <path d="M0 30 Q120 58 230 34 T400 38" stroke="#1a1020" stroke-width="1.5" fill="none"/>
   <g transform="translate(118 50)"><line y1="-5" y2="5" stroke="#1a1020"/><path d="M-8 5h11l4 4h-15z" fill="#fff"/><path d="M-8 9h15v2h-15z" fill="var(--red)"/></g>
   <g transform="translate(136 51)"><line y1="-5" y2="5" stroke="#1a1020"/><path d="M-7 5h11l4 4h-15z" fill="#fff"/><path d="M-7 9h15v2h-15z" fill="var(--shirt)"/></g>
   <path d="M0 98 H400" stroke="#6b5a4a" stroke-width="2"/>${[...Array(21)].map((_,i)=>`<path d="M${i*20} 86 L${i*20+20} 98 M${i*20+20} 86 L${i*20} 98" stroke="#6b5a4a" stroke-width=".8" opacity=".7"/>`).join("")}`;
  const halves=mode==="local"?"":`<div class="halves">${R0.map((h,k)=>`<button data-half="${k}" aria-pressed="${k===hi}">${h.name} · ${h.off+1} a ${h.off+h.seq.length-1+(h.shot?1:0)}</button>`).join("")}</div>`;
  return halves+`<svg viewBox="0 0 400 590" role="img" aria-label="Cancha con el camino de pases">${back}${g}${far}${paths}${near}${ball}${marks}</svg>`;
}

/* ===== escena animada del recuadro superior ===== */
function scene(type){
  const ground=save.style==="shonen"?`<image href="${D.art.background}" x="0" y="-10" width="380" height="200" preserveAspectRatio="xMidYMid slice"/>`:`<defs><linearGradient id="ss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--sky1)"/><stop offset="1" stop-color="var(--sky2)"/></linearGradient></defs>
  <rect width="380" height="60" fill="url(#ss)"/>${[[0,26,60],[50,18,50],[95,30,70],[175,22,55],[240,32,70],[320,20,60]].map(([x,h,w])=>`<rect x="${x}" y="${56-h}" width="${w}" height="${h}" fill="light-dark(#8a4f3a,#2a1a30)"/>`).join("")}
  <polygon points="0,56 380,56 380,180 0,180" fill="var(--dirt)"/><polygon points="0,90 380,90 380,120 0,120" fill="var(--dirt3)" opacity=".6"/>
  <ellipse cx="60" cy="80" rx="40" ry="6" fill="var(--grass)" opacity=".7"/><ellipse cx="250" cy="165" rx="50" ry="7" fill="var(--grass)" opacity=".7"/>`;
  const ballG=`<ellipse id="bs" rx="7" ry="2.5" fill="#0005"/><g id="bl"><circle r="7" fill="#fff" stroke="#1a1020" stroke-width="2"/><path d="M-3 -2 l3 -2 3 2 -1 3 h-4z" fill="#1a1020"/></g>`;
  let cast="";
  if(type==="passA")cast=FIG({x:300,y:118,s:.78,kit:"us",n:3,num:10})+FIG({x:200,y:100,s:.62,kit:"them",n:6,num:5})+`<g id="pa">${FIG({x:80,y:155,s:.95,kit:"us",n:1,num:4})}</g>`;
  if(type==="passB")cast=FIG({x:195,y:112,s:.7,kit:"them",n:7,num:6})+FIG({x:300,y:150,s:.92,kit:"us",n:4,num:7})+`<g id="pa">${FIG({x:85,y:150,s:.92,kit:"us",n:2,num:8})}</g>`;
  if(type==="goal")cast=`<g id="net"><path d="M285 72 L370 64 L370 140 L285 146 Z" fill="#fff2" stroke="#fff" stroke-width="1"/>${[...Array(9)].map((_,i)=>`<path d="M${285+i*10} ${72-i} V${146-i*.7}" stroke="#fff" stroke-width=".6" opacity=".7"/>`).join("")}${[...Array(7)].map((_,i)=>`<path d="M285 ${80+i*10} L370 ${72+i*10}" stroke="#fff" stroke-width=".6" opacity=".7"/>`).join("")}</g>
    <path d="M285 146 V72 L370 64 V140" stroke="#6b4320" stroke-width="6" fill="none" stroke-linecap="round"/>
    <g id="kp" transform="translate(330 142)">${FIG({x:0,y:0,s:.8,kit:"themgk",n:5,num:1})}</g>
    <g id="pa">${FIG({x:95,y:158,s:.98,kit:"us",n:0,num:9})}</g>`;
  return `<svg viewBox="0 0 380 180" id="sc">${ground}${cast}${ballG}<text id="tx" x="190" y="48" text-anchor="middle" font-family="Lilita One" font-size="40" fill="#fff" stroke="#1a1020" stroke-width="5" paint-order="stroke" opacity="0"></text></svg>`;
}
const START={passA:[100,156],passB:[106,152],goal:[118,160]};
function placeBall(x,y,gy,rot){const b=$("#bl"),s=$("#bs");if(!b)return;b.setAttribute("transform",`translate(${x} ${y}) rotate(${rot||0})`);s.setAttribute("cx",x);s.setAttribute("cy",gy??y+6)}
function run(dur,fn,done){if(RM)dur=60;const t0=performance.now();const f=now=>{const t=Math.min(1,(now-t0)/dur);fn(t);t<1?requestAnimationFrame(f):done&&done()};requestAnimationFrame(f)}
const ease=t=>t<.5?2*t*t:1-(-2*t+2)**2/2;
function kick(type,on){const pa=$("#pa");if(!pa)return;const m={passA:[80,155,.95,1,4],passB:[85,150,.92,2,8],goal:[95,158,.98,0,9]}[type];pa.innerHTML=FIG({x:m[0],y:m[1],s:m[2],kit:"us",n:m[3],num:m[4],kick:on?1:0})}
function shout(t){const tx=$("#tx");if(!tx)return;tx.textContent=t;tx.setAttribute("opacity",1);tx.style.transformOrigin="190px 40px";tx.animate&&!RM&&tx.animate([{transform:"scale(.2)"},{transform:"scale(1.15)"},{transform:"scale(1)"}],{duration:450})}
function animate(type,saveIt,done){
  kick(type,1);setTimeout(()=>kick(type,0),280);
  const [sx,sy]=START[type];
  if(type==="passA")run(1100,t=>{const e=ease(t);placeBall(sx+(288-sx)*e,sy+(120-sy)*e,null,e*720)},()=>{shout("¡PASE!");done()});
  if(type==="passB")run(1300,t=>{const e=ease(t),gx=sx+(288-sx)*e,gy=sy+(150-sy)*e;placeBall(gx,gy-Math.sin(Math.PI*e)*85,gy+6,e*540)},()=>{shout("¡PASE LARGO!");done()});
  if(type==="goal"){
    const tx=saveIt?318:350,ty=saveIt?112:96;
    run(1000,t=>{const e=t,gx=sx+(tx-sx)*e,gy=sy+(130-sy)*e;placeBall(gx,sy+(ty-sy)*e-Math.sin(Math.PI*e)*30,gy+8,e*900);
      const d=Math.min(1,Math.max(0,(t-.35)/.5)),kp=$("#kp");
      if(kp)kp.setAttribute("transform",saveIt?`translate(${330-d*14} ${142-d*16}) rotate(${-d*55})`:`translate(${330-d*30} ${142-d*10}) rotate(${-d*70})`);
      if(!saveIt&&t>.9){const n=$("#net");if(n)n.setAttribute("transform",`translate(${(t-.9)*40} 0)`)}},
      ()=>{if(saveIt){run(500,t=>placeBall(318-t*20,112+t*38,158,0),()=>{shout("¡ATAJÓ!");done()})}else{shout("¡GOOOL!");if(navigator.vibrate)try{navigator.vibrate(60)}catch(e){};done()}});
  }
}

let tab="historia",G=null,tick=null,busy=false;
const OL='stroke="#1a1020" stroke-width="2" stroke-linejoin="round"';
const ICON={
 historia:`<path d="M4 27 C10 22 8 16 14 14 S22 10 27 5" fill="none" stroke="#a86a35" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 5"/><circle cx="7" cy="25" r="4" fill="#fff" ${OL}/><path d="M24 3v12" ${OL}/><path d="M24 3h6l-2 3 2 3h-6z" fill="#e2453c" ${OL}/>`,
 local:`<rect x="3" y="6" width="26" height="20" rx="3" fill="#fff" ${OL}/><rect x="4" y="7" width="24" height="6" fill="#74acdf"/><rect x="4" y="19" width="24" height="6" fill="#74acdf"/><circle cx="16" cy="16" r="2.6" fill="#f6b40e" stroke="#c9921a" stroke-width="1"/><rect x="3" y="6" width="26" height="20" rx="3" fill="none" ${OL}/>`,
 diario:`<rect x="4" y="7" width="24" height="21" rx="4" fill="#fff" ${OL}/><path d="M4 13h24" ${OL}/><rect x="4" y="7" width="24" height="6" rx="3" fill="#3aa0e6" ${OL}/><path d="M10 4v6M22 4v6" ${OL} stroke-linecap="round"/><path d="M16 15c3 3 4 5 4 7a4 4 0 0 1-8 0c0-2 1-3 2-4 0 1 1 2 2 2 0-2-1-3 0-5z" fill="#ff8a2a" ${OL}/>`,
 estilos:`<path d="M10 4l-7 5 3 6 3-2v15h14V13l3 2 3-6-7-5c-1 3-3 4-6 4s-5-1-6-4z" fill="#3aa0e6" ${OL}/><path d="M13 4v24M19 4v24" stroke="#fff" stroke-width="2.4"/><path d="M10 4l-7 5 3 6 3-2v15h14V13l3 2 3-6-7-5c-1 3-3 4-6 4s-5-1-6-4z" fill="none" ${OL}/>`};
function header(){
  const total=Object.values(save.stars).reduce((a,b)=>a+b,0)+Object.values(save.local).reduce((a,b)=>a+b,0);
  return `<header><h1>De potrero a la final</h1>
  <span class="pill" title="Vidas"><svg><use href="#heart"/></svg>${save.lives}</span>
  <span class="pill" title="Estrellas"><svg viewBox="0 0 24 24"><use href="#star" fill="#ffc83a"/></svg>${total}</span></header>
  <nav>${[["historia","Historia"],["local","Local"],["diario","Diario"],["estilos","Estilos"]].map(([k,l])=>`<button data-tab="${k}" aria-pressed="${tab===k}"><svg class="ic" viewBox="0 0 32 32">${ICON[k]}</svg>${l}</button>`).join("")}</nav>`;
}
let splashed=false;
function renderSplash(){
  $("#app").innerHTML=`<div class="splash"><img src="${D.art.cover}" alt="El pibe pateando en el potrero al atardecer"><div class="splash-ui"><h1>De potrero<br>a la final</h1><button class="btn gold" id="play">Jugar</button></div></div>`;
}
function renderHome(){
  if(!splashed)return renderSplash();
  clearInterval(tick);G=null;busy=false;let body="";
  if(tab==="diario"){const done=save.lastDaily===today;
    body=`<div class="match"><div class="pitch">${scene("goal")}</div><div class="q"><small>Desafío diario</small>5 preguntas iguales para todos los jugadores del mundo, todos los días.</div>
    <div class="score"><span>Racha</span><span class="big">${save.streak} ${save.streak===1?"día":"días"}</span></div>
    <button class="btn gold" id="daily" ${done?"disabled":""}>${done?"Ya jugaste hoy, volvé mañana":"Jugar el desafío de hoy"}</button></div>`}
  else if(tab==="estilos"){
    const card=(k,extra)=>`<div class="sty ${save.style===k?"on":""}">
      <svg viewBox="0 0 220 130">${[[60,"us",1,10],[115,"usgk",0,1],[170,"them",6,5]].map(([x,kit,n,num])=>P({x,y:118,s:1.05,kit,n,num,st:k})).join("")}</svg>
      <div><h2>${STY[k].name}</h2><p>${STY[k].txt}</p>${extra}</div></div>`;
    const pick=k=>`<button class="btn ${save.style===k?"alt":""}" data-style="${k}">${save.style===k?"Elegido":"Usar este"}</button>`;
    body=`<div class="match"><p class="note" style="text-align:left;opacity:.9">El estilo del juego es animé shonen. El chibi es un aspecto especial para desbloquear.</p>
    ${card("shonen",pick("shonen"))}
    ${card("chibi",save.chibi?pick("chibi"):`<button class="btn gold" data-act="unlockad">Desbloquear con un video</button><button class="btn alt" data-act="buynoads" style="margin-top:8px">Incluido en Sin anuncios · 2,99 USD</button>`)}
    ${save.noAds?`<p class="note">Sin anuncios activo (compra simulada).</p>`:""}</div>`}
  else{const loc=tab==="local",z=loc?THEME.local:THEME.zone;
    body=`<div class="zone"><div><b>${z.name}</b><br><small>${z.sub} · cada nivel es un pase hacia el arco rival</small></div>${loc?`<span class="pill">AR</span>`:""}</div>
    <div class="mapwrap">${pitchMap(loc?"local":"historia",loc?save.local:save.stars)}</div>`}
  $("#app").innerHTML=header()+body+`<p class="note">Versión de prueba: anuncios simulados.</p>`;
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
function startMatch(mode,lv){
  if(save.lives<=0&&mode!=="diario")return modal(`<h2>Sin vidas</h2><p>Esperá a que se recarguen o mirá un video para sumar una.</p><button class="btn gold" data-act="adlife">Ver video: +1 vida</button><button class="btn alt" data-act="close">Volver</button>`);
  const pool=mode==="local"?LOCAL_AR:GENERAL,fin=mode==="historia"&&lv===THEME.zone.levels-1;
  const seed=mode==="diario"?[...today].reduce((a,c)=>(a*31+c.charCodeAt(0))%233280,7):(lv+1)*977+(mode==="local"?5:0);
  const n=fin?10:5;let qs;
  if(mode==="diario"){qs=shuffle(pool,rng(seed)).slice(0,n+1)}
  else qs=pickFresh(mode,pool,n+1,mode==="historia"?(lv<7?1:lv<14?2:3):(lv<3?2:3));
  G={mode,lv,fin,qs:qs.slice(0,n),spare:qs[n],i:0,ok:0,corner:false,rival:THEME.rival[lv%THEME.rival.length]};
  renderMatch();
}
const nextType=()=>G.ok>=G.qs.length-1?"goal":G.ok%2?"passB":"passA";
function renderMatch(){
  busy=false;const q=G.cur||G.qs[G.i],total=G.qs.length,order=shuffle([0,1,2,3],rng(G.i*13+G.lv+7));
  const title=G.mode==="diario"?"Desafío diario":G.mode==="local"?`Local · Nivel ${G.lv+1}`:G.fin?"FINAL del potrero":`Nivel ${G.lv+1}`;
  G.type=nextType();
  $("#app").innerHTML=`<header><button class="btn alt" id="back" style="min-height:44px;padding:0 14px">Salir</button><h1 style="text-align:center">${title}</h1><span class="pill"><svg><use href="#heart"/></svg>${save.lives}</span></header>
  <div class="match"><div class="score"><span>Tu equipo</span><span class="big">${G.ok} / ${total}</span><span>${esc(G.rival)}</span></div>
  <div class="pitch">${scene(G.type)}</div>
  <div class="timer"><i id="tb"></i></div>
  <div class="q"><small>${G.cur?"Córner: pregunta extra":`Pregunta ${G.i+1} de ${total}`} · ${esc(q[3])}</small>${esc(q[0])}</div>
  <div class="opts">${order.map(k=>`<button data-k="${k}">${esc(q[1][k])}</button>`).join("")}</div></div>`;
  placeBall(...START[G.type]);
  let t=THEME.perQ;const tb=$("#tb");clearInterval(tick);
  tick=setInterval(()=>{t-=.1;tb.style.width=Math.max(0,t/THEME.perQ*100)+"%";if(t<=0){clearInterval(tick);answer(-1)}},100);
}
function answer(k){
  if(busy)return;busy=true;clearInterval(tick);
  const q=G.cur||G.qs[G.i],right=k===q[2];
  document.querySelectorAll(".opts button").forEach(b=>{b.disabled=true;const bk=+b.dataset.k;if(bk===q[2])b.classList.add("ok");else if(bk===k)b.classList.add("bad")});
  if(right){G.ok++;animate(G.type,false,()=>setTimeout(next,THEME.pause))}
  else{
    const sc=$(".pitch");sc.innerHTML=scene("goal");placeBall(...START.goal);
    animate("goal",true,()=>{
      if(G.cur||G.corner)return setTimeout(next,THEME.pause);
      setTimeout(()=>modal(`<h2>¡Atajada!</h2><p>${k<0?"Se terminó el tiempo y el":"El"} arquero la tiró al córner. Tenés una chance más con otra pregunta.</p>
      <button class="btn gold" data-act="cornerad">Ver video y patear el córner</button>
      <button class="btn" data-act="cornerlife" ${save.lives>0?"":"disabled"}>Usar 1 vida (te quedan ${save.lives})</button>
      <button class="btn alt" data-act="skip">Seguir sin córner</button>`),700)});
  }
}
function next(){if(!G)return;if(G.cur)G.cur=null;G.i++;if(G.i>=G.qs.length)return finish();renderMatch()}
function finish(){
  const total=G.qs.length,ratio=G.ok/total,stars=ratio>=1?3:ratio>=.8?2:ratio>=.6?1:0;
  if(G.mode==="historia")save.stars[G.lv]=Math.max(save.stars[G.lv]||0,stars);
  if(G.mode==="local")save.local[G.lv]=Math.max(save.local[G.lv]||0,stars);
  if(G.mode==="diario"){save.streak=(save.lastDaily?save.streak:0)+1;save.lastDaily=today}
  if(!stars&&G.mode!=="diario")save.lives=Math.max(0,save.lives-1);
  save.played++;persist();
  const grid=G.qs.map((_,i)=>i<G.ok?"⚽":"⬜").join("");
  const share=`De potrero a la final · ${G.mode==="diario"?"Desafío diario":"Nivel "+(G.lv+1)} ${G.ok}/${total}\n${grid}`;
  const canNext=stars&&G.mode!=="diario"&&G.lv<(G.mode==="local"?THEME.local.levels:THEME.zone.levels)-1,won=G.fin&&stars;
  modal(`<h2>${won?"¡Campeón del potrero!":stars?"¡Ganaste!":"Perdiste el partido"}</h2>
  <div class="stars">${[0,1,2].map(k=>`<svg class="${k<stars?"on":""}" viewBox="0 0 24 24"><use href="#star" fill="${k<stars?"#ffc83a":"#d8c6ad"}"/></svg>`).join("")}</div>
  <p>${G.ok} de ${total} respuestas correctas${stars?"":" · perdiste 1 vida"}</p>
  ${won?`<p><b>Se desbloqueó la Zona 2: la canchita de barrio.</b></p>`:""}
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
  const t=e.target.closest("#play,[data-half],[data-tab],[data-lv],[data-k],[data-act],[data-style],#back,#daily");if(!t)return;
  if(t.dataset.tab){tab=t.dataset.tab;half=null;return renderHome()}
  if(t.dataset.half){half=+t.dataset.half;return renderHome()}
  if(t.dataset.style){save.style=t.dataset.style;persist();return renderHome()}
  if(t.id==="back")return renderHome();
  if(t.id==="play"){splashed=true;return renderHome()}
  if(t.id==="daily")return startMatch("diario",0);
  if(t.dataset.lv!==undefined){if(!t.classList.contains("locked"))startMatch(tab,+t.dataset.lv);return}
  if(t.dataset.k!==undefined&&!t.disabled)return answer(+t.dataset.k);
  const a=t.dataset.act;if(!a)return;
  const corner=()=>{G.corner=true;G.cur=G.spare;renderMatch()};
  if(a==="cornerad")fakeAd("Video con recompensa: córner",corner);
  if(a==="cornerlife"){save.lives--;persist();closeModal();corner()}
  if(a==="skip"){closeModal();next()}
  if(a==="adlife")fakeAd("Video con recompensa: +1 vida",()=>{save.lives++;persist();renderHome()});
  if(a==="close")closeModal();
  if(a==="unlockad")fakeAd("Video con recompensa: desbloquear chibi",()=>{save.chibi=true;save.style="chibi";persist();renderHome()});
  if(a==="buynoads"){save.noAds=true;save.chibi=true;persist();renderHome()}
  if(a==="map"){closeModal();maybeInterstitial(renderHome)}
  if(a==="next"){const{mode,lv}=G;closeModal();maybeInterstitial(()=>startMatch(mode,lv+1))}
  if(a==="retry"){const{mode,lv}=G;closeModal();startMatch(mode,lv)}
  if(a==="share"){try{navigator.clipboard.writeText(shareText).then(()=>{$("#cp").textContent="Copiado"},()=>{$("#cp").textContent=shareText})}catch(err){$("#cp").textContent=shareText}}
});
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.classList&&e.target.classList.contains("node")){e.preventDefault();e.target.dispatchEvent(new MouseEvent("click",{bubbles:true}))}});
renderHome();
})().catch(e=>{document.getElementById('app').textContent='No se pudo cargar el juego: '+e.message});
