/* Duelos por turnos (Firebase). Se compila a www/js/duel.js con: npm run build:duel
   Flujo de un duelo (como los juegos de preguntas por turnos):
   3 rondas de 3 preguntas, las mismas para los dos jugadores.
   Turnos: A juega ronda 1 -> B juega rondas 1 y 2 -> A juega rondas 2 y 3 -> B juega ronda 3 -> fin.
   Cada cambio de turno dispara una notificación "Te toca" (functions/index.js). */
import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously, onAuthStateChanged } from "firebase/auth";
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, addDoc, collection, query, where, orderBy, limit,
  getDocs, onSnapshot, runTransaction, serverTimestamp, deleteDoc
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
  for (const k of ["nick", "base", "color", "num"]) if (p[k] !== undefined) d[k] = p[k];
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
    const turn = d.t >= 1 ? me : d.turn; // si A ya jugó su ronda, le toca a B
    tx.update(ref, { players: [d.players[0], me], [`names.${me}`]: nick, [`answers.${me}`]: [], open: false, turn, updated: serverTimestamp() });
    return id;
  });
}
/* qué preguntas tiene que jugar el usuario en este momento */
function myTurn(d) {
  if (d.status !== "playing" || d.turn !== me) return null;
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
function score(d, uid) { return (d.answers[uid] || []).filter(Boolean).length }
function watchMine(cb) {
  return ready.then(() => onSnapshot(
    query(collection(db, "duels"), where("players", "array-contains", me), orderBy("updated", "desc"), limit(20)),
    snap => cb(snap.docs.map(x => ({ id: x.id, ...x.data() })))
  ));
}
async function get(id) { await ready; const s = await getDoc(doc(db, "duels", id)); return s.exists() ? { id, ...s.data() } : null }

async function say(id, k) {
  const ref = doc(db, "duels", id);
  await runTransaction(db, async tx => {
    const s = await tx.get(ref); const c = (s.data().chat || []).concat([{ u: me, k, t: Date.now() }]).slice(-30);
    tx.update(ref, { chat: c, updated: serverTimestamp() });
  });
}

/* ===== amigos =====
   profiles/{uid}: perfil público (apodo, apodo en minúsculas para buscar, ID corto).
   codes/{ID}: reserva del ID corto (6 letras/números), para buscar por ID.
   friendships/{uidA_uidB}: solicitud (ok=false) o amistad (ok=true); uids ordenados. */
const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const BAD = ["puta","puto","mierda","pija","verga","concha","culo","forro","pelotud","boludo","idiota","imbecil","nazi","hitler","fuck","shit","bitch","dick","cunt","nigg","fag","whore","slut","porn","sex","scheiss","hure","fotze","wichser","merde","pute","salope","connard","encul","cazzo","stronz","puttana","vaffan","troia","coño","gilipoll","cabron","maric","joder","pendej","chinga"];
function cleanNick(n) {
  n = String(n || "").trim().slice(0, 14) || "Jugador";
  const flat = n.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]/g, "").replace(/0/g, "o");
  return BAD.some(w => flat.includes(w.normalize("NFD").replace(/[̀-ͯ]/g, ""))) ? "Jugador" : n;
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
async function tourneyResult(id, ok, ms) {
  await ready;
  const ref = doc(db, "tourneys", id);
  return runTransaction(db, async tx => {
    const s = await tx.get(ref), d = s.data();
    if (d.res && d.res[me]) return false;
    tx.update(ref, { [`res.${me}`]: { ok, ms } });
    return true;
  });
}

window.Duel = { cleanNick, profile, search, befriend, accept, unfriend, watchFriends, createTourney, watchTourneys, tourneyResult, get code() { return myCode }, say, init, saveProfile, saveToken, create, random, join, submit, myTurn, score, watchMine, get, get me() { return me } };
