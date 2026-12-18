/* Duelos por turnos (Firebase). Se compila a www/js/duel.js con: npm run build:duel
   Flujo de un duelo (como los juegos de preguntas por turnos):
   3 rondas de 3 preguntas, las mismas para los dos jugadores.
   Turnos: A juega ronda 1 -> B juega rondas 1 y 2 -> A juega rondas 2 y 3 -> B juega ronda 3 -> fin.
   Cada cambio de turno dispara una notificación "Te toca" (functions/index.js). */
import { initializeApp } from "firebase/app";
import {
  getAuth, signInAnonymously, onAuthStateChanged, GoogleAuthProvider,
  linkWithCredential, linkWithPopup, signInWithCredential, signInWithPopup
} from "firebase/auth";
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, addDoc, collection, query, where, orderBy, limit,
  getDocs, onSnapshot, runTransaction, serverTimestamp, deleteDoc, limitToLast
} from "firebase/firestore";

const PLAN = [ // [quién juega (0=A,1=B), desde, hasta) sobre las 9 preguntas
  [0, 0, 3], [1, 0, 6], [0, 3, 9], [1, 6, 9]
];
let app, auth, db, me = null, ready;

function init(cfg) {
  app = initializeApp(cfg);
  auth = getAuth(app);
  db = getFirestore(app);
  ready = new Promise(res => {
    onAuthStateChanged(auth, u => { if (u) { me = u.uid; res(me) } });
    signInAnonymously(auth).catch(e => console.warn("duelos: sin conexión", e));
  });
  return ready;
}

async function saveProfile(p) {
  await ready;
  const d = { updated: serverTimestamp() };
  for (const k of ["nick", "base", "color", "num", "cm"]) if (p[k] !== undefined) d[k] = p[k];
  await setDoc(doc(db, "players", me), d, { merge: true });
}
async function saveToken(token, platform) {
  await ready;
  await setDoc(doc(db, "players", me), { token, platform, updated: serverTimestamp() }, { merge: true });
}

/* crea un duelo: open=true lo deja para "rival al azar"; con invitación se comparte el id */
async function create(nick, qids, open) {
  await ready;
  const ref = await addDoc(collection(db, "duels"), {
    players: [me], names: { [me]: nick }, qids, answers: { [me]: [] },
    t: 0, turn: me, open, status: "playing", created: serverTimestamp(), updated: serverTimestamp()
  });
  return ref.id;
}
/* busca un duelo abierto de otra persona; si no hay, crea uno */
async function random(nick, qids) {
  await ready;
  const snap = await getDocs(query(collection(db, "duels"), where("open", "==", true), orderBy("updated", "asc"), limit(10)));
  for (const d of snap.docs) {
    if (d.data().players[0] === me) continue;
    try { await join(d.id, nick); return d.id } catch (e) { /* lo tomó otro */ }
  }
  return create(nick, qids, true);
}
async function join(id, nick) {
  await ready;
  return runTransaction(db, async tx => {
    const ref = doc(db, "duels", id), s = await tx.get(ref);
    if (!s.exists()) throw new Error("No existe ese duelo");
    const d = s.data();
    if (d.players.includes(me)) return id;
    if (d.players.length > 1) throw new Error("Ese duelo ya tiene rival");
    const turn = d.t >= 1 ? me : d.turn; // si A ya jugó su ronda (o su partido), le toca a B
    tx.update(ref, { players: [d.players[0], me], [`names.${me}`]: nick, [`answers.${me}`]: [], open: false, turn, updated: serverTimestamp() });
    return id;
  });
}
/* qué preguntas tiene que jugar el usuario en este momento */
function myTurn(d) {
  if (d.status !== "playing" || d.turn !== me) return null;
  if (d.fm === "m") return { fm: 1 };
  const [who, a, b] = PLAN[d.t];
  if (d.players[who] !== me && !(who === 1 && d.players.length === 1)) return null;
  return { from: a, to: b, qids: d.qids.slice(a, b) };
}
/* guarda las respuestas del turno y pasa el turno */
async function submit(id, results) {
  await ready;
  return runTransaction(db, async tx => {
    const ref = doc(db, "duels", id), s = await tx.get(ref), d = s.data();
    const turn = myTurn(d); if (!turn) throw new Error("No es tu turno");
    const ans = (d.answers[me] || []).slice();
    results.forEach((ok, k) => { ans[turn.from + k] = !!ok });
    const t = d.t + 1, done = t >= PLAN.length;
    let next = null;
    if (!done) { const who = PLAN[t][0]; next = d.players[who] || null }
    // si todavía no hay rival, el turno queda "esperando rival"
    tx.update(ref, { [`answers.${me}`]: ans, t, turn: next, status: done ? "done" : "playing", updated: serverTimestamp() });
    return { t, done };
  });
}
function score(d, uid) { if (d.fm === "m") return (d.res || {})[uid] ?? 0; return (d.answers[uid] || []).filter(Boolean).length }
function watchMine(cb) {
  return ready.then(() => onSnapshot(
    query(collection(db, "duels"), where("players", "array-contains", me), orderBy("updated", "desc"), limit(20)),
    snap => cb(snap.docs.map(x => ({ id: x.id, ...x.data() })))
  ));
}
async function get(id) { await ready; const s = await getDoc(doc(db, "duels", id)); return s.exists() ? { id, ...s.data() } : null }

/* ===== chat de duelos con amigos =====
   duels/{id}/chat/{msg}: u (quién), t (hora del servidor) y k (frase predeterminada) o x (texto libre, ya filtrado).
   Solo lo leen los dos jugadores y solo escriben si son amigos (firestore.rules). En el duelo queda lc = {u, t}
   del último mensaje, para marcar los no leídos sin escuchar cada chat. */
async function sendChat(id, m, col = "duels") {
  await ready;
  const d = { u: me, t: serverTimestamp() };
  if (m.k != null) d.k = m.k; else d.x = cleanText(m.x).slice(0, 120);
  if (d.x != null && !d.x.trim()) return;
  await addDoc(collection(db, col, id, "chat"), d);
  updateDoc(doc(db, col, id), { lc: { u: me, t: Date.now() } }).catch(() => {});
}
function watchChat(id, cb, col = "duels") {
  return ready.then(() => onSnapshot(query(collection(db, col, id, "chat"), orderBy("t", "asc"), limitToLast(60)),
    snap => cb(snap.docs.map(x => { const d = x.data({ serverTimestamps: "estimate" }); return { id: x.id, ...d, t: d.t && d.t.toMillis ? d.t.toMillis() : Date.now() } })),
    () => cb(null)));
}

/* ===== denuncias =====
   reports/{uid_ref}: una por persona y por cosa denunciada (pregunta o mensaje), así no se repiten.
   ty "q": pregunta con respuesta dudosa (ref = id de la pregunta). ty "chat": mensaje del chat (ref = id del mensaje).
   Solo los administradores (colección admins, se agregan a mano en la consola de Firebase) las leen y las marcan. */
async function report(r) {
  await ready;
  const ref = String(r.ref).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40);
  await setDoc(doc(db, "reports", me + "_" + ref), { ...r, ref, by: me, st: "new", t: serverTimestamp() });
}
async function isAdmin() { await ready; try { return (await getDoc(doc(db, "admins", me))).exists() } catch (e) { return false } }
async function reports() {
  await ready;
  const snap = await getDocs(query(collection(db, "reports"), orderBy("t", "desc"), limit(300)));
  return snap.docs.map(x => { const d = x.data(); return { id: x.id, ...d, t: d.t && d.t.toMillis ? d.t.toMillis() : 0 } });
}
async function reportSet(ids, st) { await ready; await Promise.all(ids.map(id => updateDoc(doc(db, "reports", id), { st }))) }

/* ===== amigos =====
   profiles/{uid}: perfil público (apodo, apodo en minúsculas para buscar, ID corto).
   codes/{ID}: reserva del ID corto (6 letras/números), para buscar por ID.
   friendships/{uidA_uidB}: solicitud (ok=false) o amistad (ok=true); uids ordenados. */
const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/* ===== filtro de malas palabras (es, en, de, fr, it, pt) =====
   Se compara cada palabra sin tildes, en minúsculas, sin letras repetidas y con los números que imitan letras
   (p0rr0, put4). PRE: palabras que empiezan así. ANY: raíces que no aparecen dentro de palabras comunes. */
const PRE = ["puta","puto","putit","putaz","pute","mierd","pijud","verga","vergud","concha","conchud","culiad","culia","culear","forro","pelotud","boludo","boluda","idiot","imbecil","estupid","tarad","mogolic","subnormal","retrasad","maric","trolo","cabron","joder","jodete","gilipo","pendej","chinga","mamon","mamaguev","huevon","weon","ojete","pajer","sorete","malparid","hijuep","hdp","ctm","ptm","nazi","hitler","fuck","fuk","fck","shit","bitch","btch","cunt","nigg","faggot","whore","slut","porn","pussy","bastard","asshole","wank","twat","motherf","scheis","hure","fotze","wichser","arschloch","arsch","fick","schwuchtel","missgeburt","spast","merde","putain","salop","connard","connass","encul","batard","cazz","stronz","puttan","vaffanc","coglion","minchia","froc","caralh","buceta","viado","arrombad","cuzao"];
const ANY = ["hijodeput","hijaputa","hijueput","conchatum","conchesumad","mierda","pelotud","motherfuck","fuck","bitch","cunt","nigg","whore","asshole","scheiss","arschloch","wichser","fotze","connard","encule","salope","putain","vaffancul","stronzo","puttana","caralho","filhodaput","gilipoll","malparid"];
const EXACT = ["culo","culos","pija","pijas","orto","ass","sex","sexo","cul","conne","pene","teta","tetas","tits","boob","boobs","dick","dicks","dickhead","cock","cocks","fag","fags","retard","retarded","nique","pede","troia","porra","fdp","mrd","nsfw"];
const LEET = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b", "@": "a", "$": "s", "!": "i", "€": "e" };
const norm = w => w.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss")
  .replace(/[0134578@$!€]/g, c => LEET[c]).replace(/[^a-z]/g, "").replace(/(.)\1+/g, "$1");
const NPRE = PRE.map(norm), NANY = ANY.map(norm), NEX = new Set(EXACT.map(norm));
const bad = w => { const n = norm(w); return !!n && (NEX.has(n) || NPRE.some(p => n.startsWith(p)) || NANY.some(p => n.includes(p))) };
/* tapa las palabras feas, los enlaces, los correos, los @usuarios y los números largos (teléfonos) */
function cleanText(t) {
  t = String(t || "").replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
  t = t.replace(/(https?:\/\/|www\.)\S+|\S+\.(com|net|org|ar|es|io|me|ly|gg|app|link|xyz)(\/\S*)?|\S+@\S+|@\w{2,}|(\+?\d[\d\s.-]{6,}\d)/gi, m => "*".repeat(Math.min(8, m.length)));
  // letras separadas ("p u t a", "p.u.t.a") se miran juntas
  t = t.replace(/\b(\S[\s._-]){2,}\S\b/g, m => bad(m.replace(/[\s._-]/g, "")) ? "*".repeat(m.length) : m);
  return t.replace(/[\p{L}\p{N}@$!€]+/gu, w => bad(w) ? w[0] + "*".repeat(Math.max(2, w.length - 1)) : w);
}
/* en los apodos se busca además cualquier raíz escondida dentro del nombre */
const BAD = ["puta","puto","mierda","pija","verga","concha","culo","forro","pelotud","boludo","idiota","imbecil","nazi","hitler","fuck","shit","bitch","dick","cunt","nigg","fag","whore","slut","porn","sex","scheiss","hure","fotze","wichser","merde","pute","salope","connard","encul","cazzo","stronz","puttana","vaffan","troia","coño","gilipoll","cabron","maric","joder","pendej","chinga"];
function cleanNick(n) {
  n = String(n || "").trim().slice(0, 14) || "Jugador";
  const flat = n.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/g, "").replace(/0/g, "o");
  return BAD.some(w => flat.includes(w.normalize("NFD").replace(/[\u0300-\u036f]/g, ""))) || n.split(/[\s._-]+/).some(bad) ? "Jugador" : n;
}
const low = n => n.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
let myCode = null;
/* crea o actualiza el perfil público; devuelve el ID corto */
async function profile(nick, code) {
  await ready;
  nick = cleanNick(nick);
  const ref = doc(db, "profiles", me), cur = await getDoc(ref);
  myCode = (cur.exists() && cur.data().code) || null;
  if (!myCode && code) { // ID guardado en el teléfono (por si se reinstaló la base)
    const c = await getDoc(doc(db, "codes", code)); if (c.exists() && c.data().uid === me) myCode = code;
  }
  for (let k = 0; !myCode && k < 8; k++) {
    let c = ""; for (let i = 0; i < 6; i++) c += ABC[Math.floor(Math.random() * ABC.length)];
    try { await setDoc(doc(db, "codes", c), { uid: me }); myCode = c } catch (e) { /* ocupado */ }
  }
  await setDoc(ref, { nick, nl: low(nick), code: myCode, updated: serverTimestamp() }, { merge: true });
  return { code: myCode, nick };
}
async function search(term) {
  await ready;
  term = String(term || "").trim().replace(/^#/, "");
  if (!term) return [];
  const out = new Map();
  if (/^[A-Za-z0-9]{6}$/.test(term)) {
    const c = await getDoc(doc(db, "codes", term.toUpperCase()));
    if (c.exists()) { const p = await getDoc(doc(db, "profiles", c.data().uid)); if (p.exists()) out.set(p.id, { uid: p.id, ...p.data() }) }
  }
  const t = low(term);
  if (t.length >= 2) {
    const snap = await getDocs(query(collection(db, "profiles"), where("nl", ">=", t), where("nl", "<=", t + ""), limit(15)));
    snap.docs.forEach(d => out.set(d.id, { uid: d.id, ...d.data() }));
  }
  out.delete(me);
  return [...out.values()];
}
const fid = (a, b) => [a, b].sort().join("_");
async function befriend(uid, myNick, theirNick) {
  await ready;
  const id = fid(me, uid), ref = doc(db, "friendships", id);
  return runTransaction(db, async tx => {
    let s = null; try { s = await tx.get(ref) } catch (e) { s = null }
    if (s && s.exists()) {
      const d = s.data();
      if (!d.ok && d.by !== me) { tx.update(ref, { ok: true }); return "ok" }
      return d.ok ? "ok" : "sent";
    }
    tx.set(ref, { users: [me, uid].sort(), names: { [me]: cleanNick(myNick), [uid]: theirNick }, by: me, ok: false, created: serverTimestamp() });
    return "sent";
  });
}
async function accept(id) { await ready; await updateDoc(doc(db, "friendships", id), { ok: true }) }
async function unfriend(id) { await ready; await deleteDoc(doc(db, "friendships", id)) }
function watchFriends(cb) {
  return ready.then(() => onSnapshot(query(collection(db, "friendships"), where("users", "array-contains", me)),
    snap => cb(snap.docs.map(x => { const d = x.data(), o = d.users.find(u => u !== me); return { id: x.id, uid: o, name: (d.names || {})[o] || "…", ok: d.ok, mine: d.by === me } })),
    () => cb([])));
}

/* ===== torneos entre amigos =====
   tourneys/{id}: el creador elige la copa (entrada) e invita hasta 7 amigos. Todos juegan
   las mismas preguntas una sola vez; gana quien acierta más (desempata el tiempo).
   Termina cuando jugaron todos o a las 48 h. Las monedas se cobran y pagan en cada teléfono. */
async function createTourney(t) {
  await ready;
  const inv = [me, ...t.friends.map(f => f.uid)].slice(0, 8), names = { [me]: cleanNick(t.nick) };
  t.friends.forEach(f => { names[f.uid] = f.name });
  const ref = await addDoc(collection(db, "tourneys"), {
    host: me, cup: t.cup, fee: t.fee, qids: t.qids, inv, names, res: {},
    ends: Date.now() + 48 * 3600 * 1000, created: serverTimestamp()
  });
  return ref.id;
}
function watchTourneys(cb) {
  return ready.then(() => onSnapshot(query(collection(db, "tourneys"), where("inv", "array-contains", me), limit(30)),
    snap => cb(snap.docs.map(x => ({ id: x.id, ...x.data() })).sort((a, b) => b.ends - a.ends)), () => cb([])));
}
async function tourneyResult(id, r) {
  await ready;
  const ref = doc(db, "tourneys", id);
  return runTransaction(db, async tx => {
    const s = await tx.get(ref), d = s.data();
    if (d.res && d.res[me]) return false;
    tx.update(ref, { [`res.${me}`]: { us: r.us, them: r.them, ok: r.us - r.them, ms: r.ms } });
    return true;
  });
}

/* ===== partido 1 contra 1 por turnos (duels con fm:"m") =====
   El que crea juega primero y su partido queda grabado (rec); el rival juega después contra esa grabación.
   El resultado (res) es el del segundo partido. */
/* md: "dt" = desafío en Modo DT; dq = las jugadas (JSON) que juegan los dos, iguales para ambos */
async function turnCreate(nick, uid, oname, md, dq) {
  await ready;
  const players = uid ? [me, uid] : [me], names = { [me]: cleanNick(nick) };
  if (uid) names[uid] = oname || "…";
  const ref = await addDoc(collection(db, "duels"), {
    fm: "m", ...(md === "dt" ? { md: "dt", dq: String(dq || "") } : {}), players, names, oname: oname || null, seed: Math.random().toString(36).slice(2), rec: {}, answers: {},
    t: 0, turn: me, open: false, status: "playing", created: serverTimestamp(), updated: serverTimestamp()
  });
  return ref.id;
}
async function turnSubmit(id, rec, res) {
  await ready;
  return runTransaction(db, async tx => {
    const ref = doc(db, "duels", id), s = await tx.get(ref), d = s.data();
    if (d.status !== "playing" || d.turn !== me) throw new Error("No es tu turno");
    if (d.t === 0) {
      tx.update(ref, { [`rec.${me}`]: rec, t: 1, turn: d.players[1] || null, updated: serverTimestamp() });
      return { done: false };
    }
    const o = d.players.find(u => u !== me);
    tx.update(ref, { [`rec.${me}`]: rec, t: 2, turn: null, status: "done", res: { [me]: res.us, [o]: res.them }, updated: serverTimestamp() });
    return { done: true };
  });
}

/* ===== partido 1 contra 1 en vivo (matches) =====
   matches/{id}: host, players, names, seed, status (waiting → playing → done / cancel / declined),
   st: "open" (online global) o "inv" (invitación a un amigo, inv = uid), at: hora de creación,
   e: { clave de jugada: { uid: {a, ok, ms} } } con la respuesta de cada uno.
   md: "dt" = Modo DT en vivo; dq = las jugadas (JSON), iguales para los dos. En DT las claves de e son r<n> (listo para la jugada n)
   y a<n> (respuesta: ok, ms). */
let abortLive = null;
const rid = () => Math.random().toString(36).slice(2);
function waitJoin(ref, ms) {
  return new Promise(res => {
    let done = false, un = null;
    const finish = async () => {
      if (done) return; done = true; if (un) un(); clearTimeout(tm); abortLive = null;
      // nadie se sumó: se cancela, salvo que justo se haya sumado alguien
      try {
        const m = await runTransaction(db, async tx => {
          const s = await tx.get(ref), d = s.data();
          if (d.status === "waiting") { tx.update(ref, { status: "cancel" }); return null }
          return d.status === "playing" ? d : null;
        });
        res(m ? found(ref.id, m) : null);
      } catch (e) { res(null) }
    };
    const tm = setTimeout(finish, ms);
    abortLive = finish;
    un = onSnapshot(ref, s => {
      const d = s.data();
      if (!done && d && d.status === "playing") { done = true; un(); clearTimeout(tm); abortLive = null; res(found(ref.id, d)) }
      if (!done && d && d.status === "declined") finish();
    }, () => {});
  });
}
function found(id, d) {
  const o = d.players.find(u => u !== me);
  return { id, seed: d.seed, host: d.host === me, name: (d.names || {})[o] || "Rival", md: d.md || null, dq: d.dq || null, cancel: () => liveEnd(id, -1, -1).catch(() => {}) };
}
async function joinLive(id, nick) {
  const ref = doc(db, "matches", id);
  return runTransaction(db, async tx => {
    const s = await tx.get(ref), d = s.data();
    if (!d || d.status !== "waiting" || d.host === me) return null;
    tx.update(ref, { players: [d.host, me], [`names.${me}`]: cleanNick(nick), status: "playing", upd: serverTimestamp() });
    return { ...d, players: [d.host, me] };
  });
}
/* online global: se suma a una búsqueda reciente de otra persona; si no hay, crea una y espera */
async function liveFind(nick, ms) {
  await ready;
  const snap = await getDocs(query(collection(db, "matches"), where("st", "==", "open"), orderBy("at", "desc"), limit(8)));
  for (const x of snap.docs) {
    const d = x.data();
    if (d.status !== "waiting" || d.host === me || Date.now() - d.at > 20000) continue;
    try { const m = await joinLive(x.id, nick); if (m) return found(x.id, m) } catch (e) { /* lo tomó otro */ }
  }
  const ref = await addDoc(collection(db, "matches"), {
    host: me, players: [me], names: { [me]: cleanNick(nick) }, seed: rid(), st: "open", inv: null,
    status: "waiting", at: Date.now(), e: {}, created: serverTimestamp()
  });
  return waitJoin(ref, ms);
}
async function liveInvite(nick, uid, name, ms, md, dq) {
  await ready;
  const ref = await addDoc(collection(db, "matches"), {
    ...(md === "dt" ? { md: "dt", dq: String(dq || "") } : {}), host: me, players: [me], names: { [me]: cleanNick(nick) }, seed: rid(), st: "inv", inv: uid,
    status: "waiting", at: Date.now(), e: {}, created: serverTimestamp()
  });
  return waitJoin(ref, ms);
}
function liveAbort() { if (abortLive) abortLive() }
function watchInvites(cb) {
  return ready.then(() => onSnapshot(query(collection(db, "matches"), where("inv", "==", me), where("status", "==", "waiting")),
    snap => cb(snap.docs.map(x => { const d = x.data(); return { id: x.id, from: (d.names || {})[d.host] || "…", at: d.at, md: d.md || null } })), () => cb([])));
}
/* rivales de los últimos partidos en vivo, para sugerir a quién agregar como amigo */
async function recentRivals() {
  await ready;
  const snap = await getDocs(query(collection(db, "matches"), where("players", "array-contains", me), orderBy("at", "desc"), limit(25)));
  return snap.docs.map(x => { const d = x.data(), o = d.players.find(u => u !== me); return o ? { uid: o, name: (d.names || {})[o] || "", at: d.at || 0 } : null }).filter(Boolean);
}
/* busca un perfil por su ID corto (link de invitación ?amigo=ID) */
async function byCode(code) {
  await ready;
  code = String(code || "").trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) return null;
  const c = await getDoc(doc(db, "codes", code)); if (!c.exists() || c.data().uid === me) return null;
  const p = await getDoc(doc(db, "profiles", c.data().uid));
  return p.exists() ? { uid: p.id, ...p.data() } : null;
}
async function liveAccept(id, nick) { await ready; const m = await joinLive(id, nick); return m ? found(id, m) : null }
async function liveDecline(id) { await ready; await updateDoc(doc(db, "matches", id), { status: "declined" }) }
async function livePut(id, key, entry) { await updateDoc(doc(db, "matches", id), { [`e.${key}.${me}`]: entry, upd: serverTimestamp() }) }
/* espera la respuesta del rival en esa jugada; null si no llega a tiempo o abandonó */
function liveWait(id, key, ms) {
  return new Promise(res => {
    let un = null;
    const end = v => { clearTimeout(tm); if (un) un(); res(v) };
    const tm = setTimeout(() => end(null), ms);
    un = onSnapshot(doc(db, "matches", id), s => {
      const d = s.data(); if (!d) return end(null);
      const o = d.players.find(u => u !== me), th = ((d.e || {})[key] || {})[o];
      if (th) return end(th);
      if (d.status === "done" && (d.fin || {})[o]) end(null);
    }, () => end(null));
  });
}
/* sigue el partido en vivo: cb({e, o: uid del rival, quit: si abandonó}). Devuelve cómo dejar de seguirlo */
function liveSub(id, cb) {
  let un = null, off = false;
  ready.then(() => {
    if (off) return;
    un = onSnapshot(doc(db, "matches", id), s => {
      const d = s.data(); if (!d) return;
      const o = d.players.find(u => u !== me), f = (d.fin || {})[o];
      cb({ e: d.e || {}, o, quit: !!(f && f[0] < 0) });
    }, () => {});
  });
  return () => { off = true; if (un) un() };
}
async function liveEnd(id, us, them) { await ready; await updateDoc(doc(db, "matches", id), { status: "done", [`fin.${me}`]: [us, them], upd: serverTimestamp() }) }

/* ===== registros de respuestas reales para los bots =====
   samples/{id}: u (quién), s: [d, ok, ms, d, ok, ms, …] (Firestore no guarda listas dentro de listas), t. */
async function samples(list) {
  await ready;
  await addDoc(collection(db, "samples"), { u: me, s: list.slice(0, 200).flat(), t: serverTimestamp() });
}
/* ===== estrellas de la semana en el perfil público (tabla de grupos y puntos del equipo) ===== */
async function pubWeek(wk, ws) {
  await ready;
  await setDoc(doc(db, "profiles", me), { wk: String(wk), ws: Math.max(0, Math.min(5000, ws | 0)) }, { merge: true });
}
async function profiles(uids) {
  await ready;
  const l = await Promise.all(uids.slice(0, 25).map(u => getDoc(doc(db, "profiles", u)).catch(() => null)));
  return l.filter(x => x && x.exists()).map(x => ({ uid: x.id, ...x.data() }));
}

/* ===== grupos de amigos =====
   groups/{id}: name, owner, members (hasta 20), names {uid: apodo}, lc (último mensaje del chat).
   Cualquiera del grupo suma amigos o se va; el creador además saca gente, cambia el nombre o lo borra.
   El chat vive en groups/{id}/chat, igual que el de los duelos. */
const GMAX = 20, TMAX = 20;
const cleanName = (n, max) => { n = cleanText(String(n || "").replace(/\s+/g, " ").trim()).slice(0, max); return /\*\*/.test(n) ? "" : n };
async function groupCreate(name, nick, friends) {
  await ready;
  name = cleanName(name, 24); if (!name) throw new Error("name");
  const members = [me, ...friends.map(f => f.uid).filter(u => u !== me)].slice(0, GMAX), names = { [me]: cleanNick(nick) };
  friends.forEach(f => { if (members.includes(f.uid)) names[f.uid] = f.name });
  const ref = await addDoc(collection(db, "groups"), { name, owner: me, members, names, created: serverTimestamp() });
  return ref.id;
}
function watchGroups(cb) {
  return ready.then(() => onSnapshot(query(collection(db, "groups"), where("members", "array-contains", me)),
    snap => cb(snap.docs.map(x => ({ id: x.id, ...x.data() }))), () => cb([])));
}
async function groupAdd(id, friends) {
  await ready;
  const ref = doc(db, "groups", id);
  return runTransaction(db, async tx => {
    const d = (await tx.get(ref)).data(), members = d.members.slice(), names = { ...d.names };
    friends.forEach(f => { if (!members.includes(f.uid) && members.length < GMAX) { members.push(f.uid); names[f.uid] = f.name } });
    tx.update(ref, { members, names });
  });
}
async function groupKick(id, uid) {
  await ready;
  const ref = doc(db, "groups", id);
  return runTransaction(db, async tx => {
    const d = (await tx.get(ref)).data();
    if (uid === me && d.owner === me) { // el creador se va: pasa el grupo al siguiente, o se borra si queda vacío
      const rest = d.members.filter(u => u !== me);
      if (!rest.length) { tx.delete(ref); return }
      tx.update(ref, { members: rest, owner: rest[0] }); return;
    }
    tx.update(ref, { members: d.members.filter(u => u !== uid) });
  });
}
async function groupRename(id, name) { await ready; name = cleanName(name, 24); if (!name) throw new Error("name"); await updateDoc(doc(db, "groups", id), { name }) }

/* ===== equipos =====
   teams/{id}: name, nl (para buscar), cap (capitán), members (hasta 20), names, crest (escudo armado por el capitán),
   open (cualquiera entra) o cerrado (piden entrar en req {uid: apodo} y el capitán acepta),
   sc {uid: {w: semana, s: estrellas}} que pone cada integrante, y wk + ws = semana y puntos del equipo para el ranking.
   Un jugador está en un solo equipo (se guarda en profiles.tm). Chat en teams/{id}/chat. */
const okCrest = c => {
  const n = (v, max) => Math.max(0, Math.min(max, v | 0));
  c = c || {}; return { s: n(c.s, 8), b: n(c.b, 3), y: n(c.y, 16), r: n(c.r, 6), p: n(c.p, 6), c1: n(c.c1, 15), c2: n(c.c2, 15), c3: n(c.c3, 15), c4: c.c4 == null ? 12 : n(c.c4, 15) };
};
async function teamCreate(name, nick, crest, open) {
  await ready;
  name = cleanName(name, 20); if (!name) throw new Error("name");
  const ref = await addDoc(collection(db, "teams"), {
    name, nl: low(name), cap: me, members: [me], names: { [me]: cleanNick(nick) }, crest: okCrest(crest), open: !!open,
    req: {}, sc: {}, wk: "", ws: 0, n: 1, created: serverTimestamp()
  });
  await setDoc(doc(db, "profiles", me), { tm: ref.id }, { merge: true });
  return ref.id;
}
function watchTeam(id, cb) {
  return ready.then(() => onSnapshot(doc(db, "teams", id), s => cb(s.exists() ? { id, ...s.data() } : null), () => cb(null)));
}
async function myTeam() {
  await ready;
  const snap = await getDocs(query(collection(db, "teams"), where("members", "array-contains", me), limit(1)));
  return snap.empty ? null : snap.docs[0].id;
}
async function teamGet(id) { await ready; const s = await getDoc(doc(db, "teams", id)); return s.exists() ? { id, ...s.data() } : null }
async function teamEdit(id, ch) {
  await ready;
  const d = {};
  if (ch.crest) d.crest = okCrest(ch.crest);
  if (ch.open != null) d.open = !!ch.open;
  if (ch.name != null) { d.name = cleanName(ch.name, 20); if (!d.name) throw new Error("name"); d.nl = low(d.name) }
  await updateDoc(doc(db, "teams", id), d);
}
async function teamJoin(id, nick) {
  await ready;
  const ref = doc(db, "teams", id);
  const r = await runTransaction(db, async tx => {
    const d = (await tx.get(ref)).data();
    if (!d) throw new Error("gone");
    if (d.members.includes(me)) return "in";
    if (d.members.length >= TMAX) throw new Error("full");
    if (!d.open) { tx.update(ref, { [`req.${me}`]: cleanNick(nick) }); return "req" }
    tx.update(ref, { members: [...d.members, me], [`names.${me}`]: cleanNick(nick), n: d.members.length + 1 });
    return "in";
  });
  if (r === "in") await setDoc(doc(db, "profiles", me), { tm: id }, { merge: true });
  return r;
}
async function teamAccept(id, uid, yes) {
  await ready;
  const ref = doc(db, "teams", id);
  return runTransaction(db, async tx => {
    const d = (await tx.get(ref)).data(), req = { ...(d.req || {}) }, nick = req[uid]; delete req[uid];
    if (!yes || !nick || d.members.includes(uid) || d.members.length >= TMAX) { tx.update(ref, { req }); return false }
    tx.update(ref, { req, members: [...d.members, uid], [`names.${uid}`]: nick, n: d.members.length + 1 });
    return true;
  });
}
/* saca a alguien (capitán) o se va uno mismo; si se va el capitán, la cinta pasa al que sigue; si no queda nadie, se borra */
async function teamLeave(id, uid) {
  await ready;
  uid = uid || me;
  const ref = doc(db, "teams", id);
  await runTransaction(db, async tx => {
    const d = (await tx.get(ref)).data(); if (!d) return;
    const rest = d.members.filter(u => u !== uid), sc = { ...(d.sc || {}) }; delete sc[uid];
    if (!rest.length) { tx.delete(ref); return }
    const ws = Object.entries(sc).filter(([u, v]) => rest.includes(u) && v.w === d.wk).reduce((a, [, v]) => a + (v.s | 0), 0);
    tx.update(ref, { members: rest, n: rest.length, sc, ws, cap: d.cap === uid ? rest[0] : d.cap });
  });
  if (uid === me) await setDoc(doc(db, "profiles", me), { tm: null }, { merge: true });
}
async function teamCaptain(id, uid) { await ready; await updateDoc(doc(db, "teams", id), { cap: uid }) }
/* cada integrante pone sus estrellas de la semana y se recalcula el total del equipo */
async function teamScore(id, wk, s) {
  await ready;
  const ref = doc(db, "teams", id);
  return runTransaction(db, async tx => {
    const d = (await tx.get(ref)).data(); if (!d || !d.members.includes(me)) return;
    s = Math.max(0, Math.min(500, s | 0)); wk = String(wk);
    const cur = (d.sc || {})[me];
    if (cur && cur.w === wk && cur.s === s && d.wk === wk) return;
    const sc = { ...(d.sc || {}), [me]: { w: wk, s } };
    const ws = Object.entries(sc).filter(([u, v]) => d.members.includes(u) && v.w === wk).reduce((a, [, v]) => a + (v.s | 0), 0);
    tx.update(ref, { [`sc.${me}`]: { w: wk, s }, wk, ws });
  });
}
async function teamRank(wk) {
  await ready;
  const snap = await getDocs(query(collection(db, "teams"), where("wk", "==", String(wk)), orderBy("ws", "desc"), limit(30)));
  return snap.docs.map(x => ({ id: x.id, ...x.data() }));
}
async function teamSearch(term) {
  await ready;
  const t = low(String(term || "").trim()); if (t.length < 2) return [];
  const snap = await getDocs(query(collection(db, "teams"), where("nl", ">=", t), where("nl", "<=", t + "\uf8ff"), limit(15)));
  return snap.docs.map(x => ({ id: x.id, ...x.data() }));
}

async function loadSamples() {
  await ready;
  const snap = await getDocs(query(collection(db, "samples"), orderBy("t", "desc"), limit(25)));
  const out = [];
  snap.docs.forEach(x => { const s = x.data().s || []; for (let i = 0; i + 2 < s.length; i += 3) out.push([s[i], s[i + 1], s[i + 2]]) });
  return out.filter(r => r[0] >= 1 && r[0] <= 3 && r[2] > 300 && r[2] < 60000);
}

/* ===== cuenta de Google y progreso en la nube =====
   La sesión arranca anónima. Con Google se vincula esa misma cuenta (mismo uid: amigos, duelos y
   torneos siguen igual). Si esa cuenta de Google ya estaba usada en otro celular, se entra a ella.
   En Android el plugin nativo (@capacitor-firebase/authentication, skipNativeAuth) solo trae el
   token de Google; la sesión la maneja este SDK web. En el navegador se usa la ventana de Google.
   saves/{uid}: d (el guardado del juego en JSON), t (cuándo se guardó, ms). */
const isGoogle = () => !!(auth && auth.currentUser && auth.currentUser.providerData.some(p => p.providerId === "google.com"));
function account() {
  const u = auth && auth.currentUser;
  if (!isGoogle()) return null;
  const g = u.providerData.find(p => p.providerId === "google.com") || {};
  return { uid: u.uid, email: g.email || u.email || "", name: g.displayName || u.displayName || "" };
}
async function google() {
  await ready;
  if (isGoogle()) return { ...account(), switched: false };
  const FA = window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform() && Capacitor.Plugins.FirebaseAuthentication;
  const before = auth.currentUser.uid;
  let cred = null;
  try {
    if (FA) {
      const r = await FA.signInWithGoogle();
      cred = GoogleAuthProvider.credential(r.credential && r.credential.idToken);
      await linkWithCredential(auth.currentUser, cred);
    } else {
      await linkWithPopup(auth.currentUser, new GoogleAuthProvider());
    }
  } catch (e) {
    // esa cuenta de Google ya tiene su propio progreso (por ejemplo, de otro celular): se entra a ella
    if (e && e.code === "auth/credential-already-in-use") {
      const c = GoogleAuthProvider.credentialFromError(e) || cred;
      if (c) await signInWithCredential(auth, c);
      else await signInWithPopup(auth, new GoogleAuthProvider());
    } else throw e;
  }
  me = auth.currentUser.uid;
  return { ...account(), switched: me !== before };
}
async function cloudLoad() {
  await ready;
  if (!isGoogle()) return null;
  const s = await getDoc(doc(db, "saves", me));
  return s.exists() ? s.data() : null;
}
async function cloudSave(d, t) {
  await ready;
  if (!isGoogle()) return false;
  await setDoc(doc(db, "saves", me), { d, t, updated: serverTimestamp() });
  return true;
}

window.Duel = { account, google, cloudLoad, cloudSave, recentRivals, byCode, turnCreate, turnSubmit, liveFind, liveInvite, liveAbort, watchInvites, liveAccept, liveDecline, livePut, liveWait, liveSub, liveEnd, samples, loadSamples,  cleanNick, profile, search, befriend, accept, unfriend, watchFriends, createTourney, watchTourneys, tourneyResult, get code() { return myCode }, sendChat, watchChat, cleanText, pubWeek, profiles, groupCreate, watchGroups, groupAdd, groupKick, groupRename, teamCreate, watchTeam, myTeam, teamGet, teamEdit, teamJoin, teamAccept, teamLeave, teamCaptain, teamScore, teamRank, teamSearch, report, isAdmin, reports, reportSet, init, saveProfile, saveToken, create, random, join, submit, myTurn, score, watchMine, get, get me() { return me } };
