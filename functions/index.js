/* Avisa por notificación cuando a alguien le toca jugar un duelo, y cuando termina. */
const { onDocumentUpdated } = require("firebase-functions/v2/firestore");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { getMessaging } = require("firebase-admin/messaging");
initializeApp();

async function push(uid, title, body, duelId) {
  if (!uid) return;
  const p = await getFirestore().doc(`players/${uid}`).get();
  const token = p.exists && p.data().token;
  if (!token) return;
  try {
    await getMessaging().send({ token, notification: { title, body }, data: { duelo: duelId }, android: { priority: "high" } });
  } catch (e) {
    // token vencido: se borra para no reintentar
    if (String(e.code).includes("registration-token-not-registered")) await p.ref.update({ token: null });
  }
}
const score = (d, uid) => d.fm === "m" ? (d.res?.[uid] ?? 0) : (d.answers?.[uid] || []).filter(Boolean).length;

// mismas frases que www/data/theme.json "chat"
const CHAT = ["👋 ¡Hola!", "🔥 ¡Vamos!", "😎 Te voy a ganar", "😅 ¡Qué difícil!", "👏 ¡Buena!", "⚽ ¡Golazo!", "🤝 Buen partido", "🔁 ¿Revancha?", "⏰ ¡Dale, te toca!", "😂 Jajaja", "😱 ¡No puede ser!", "🏆 ¡Campeón!"];

exports.avisarTurno = onDocumentUpdated({ document: "duels/{id}", region: "southamerica-east1" }, async ev => {
  const a = ev.data.before.data(), b = ev.data.after.data(), id = ev.params.id;
  if (b.status === "done" && a.status !== "done") {
    const [x, y] = b.players, sx = score(b, x), sy = score(b, y);
    const msg = (me, other) => { const m = score(b, me), o = score(b, other); return m > o ? `¡Ganaste ${m} a ${o} contra ${b.names[other]}!` : m < o ? `Perdiste ${m} a ${o} contra ${b.names[other]}. ¿Revancha?` : `Empataste ${m} a ${o} con ${b.names[other]}.` };
    await Promise.all([push(x, "Terminó el duelo", msg(x, y), id), push(y, "Terminó el duelo", msg(y, x), id)]);
    return;
  }
  const ca = (a.chat || []).length, cb = b.chat || [];
  if (cb.length && (cb.length !== ca || cb[cb.length - 1].t !== ((a.chat || [])[ca - 1] || {}).t)) {
    const last = cb[cb.length - 1], to = b.players.find(u => u !== last.u);
    if (to && CHAT[last.k]) await push(to, b.names[last.u] || "Tu rival", CHAT[last.k], id);
  }
  if (b.turn && b.turn !== a.turn) {
    const other = b.players.find(u => u !== b.turn);
    await push(b.turn, "¡Te toca!", b.fm === "m" ? `${b.names[other] || "Tu rival"} te desafió a un partido. Jugá contra su grabación.` : `${b.names[other] || "Tu rival"} ya jugó. Es tu turno en el duelo.`, id);
  }
});
