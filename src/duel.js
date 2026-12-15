/* Duelos por turnos (Firebase). Se compila a www/js/duel.js con: npm run build:duel
   Flujo de un duelo (como los juegos de preguntas por turnos):
   3 rondas de 3 preguntas, las mismas para los dos jugadores.
   Turnos: A juega ronda 1 -> B juega rondas 1 y 2 -> A juega rondas 2 y 3 -> B juega ronda 3 -> fin.
   Cada cambio de turno dispara una notificación "Te toca" (functions/index.js). */
import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously, onAuthStateChanged } from "firebase/auth";
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, addDoc, collection, query, where, orderBy, limit,
  getDocs, onSnapshot, runTransaction, serverTimestamp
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
window.Duel = { say, init, saveProfile, saveToken, create, random, join, submit, myTurn, score, watchMine, get, get me() { return me } };
