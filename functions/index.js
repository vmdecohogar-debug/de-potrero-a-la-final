/* Avisa por notificación cuando a alguien le toca jugar un duelo, cuando termina y cuando le escriben en el chat. */
const { onDocumentUpdated, onDocumentCreated } = require("firebase-functions/v2/firestore");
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

// mismas frases que www/data/theme.json "chat" (las del chat se guardan por número)
const CHAT = ["👋 ¡Hola!", "🔥 ¡Vamos!", "😎 Te voy a ganar", "😅 ¡Qué difícil!", "👏 ¡Buena!", "⚽ ¡Golazo!", "🤝 Buen partido", "🔁 ¿Revancha?", "⏰ ¡Dale, te toca!", "😂 Jajaja", "😱 ¡No puede ser!", "🏆 ¡Campeón!"];

exports.avisarTurno = onDocumentUpdated({ document: "duels/{id}", region: "southamerica-east1" }, async ev => {
  const a = ev.data.before.data(), b = ev.data.after.data(), id = ev.params.id;
  if (b.status === "done" && a.status !== "done") {
    const [x, y] = b.players, sx = score(b, x), sy = score(b, y);
    const msg = (me, other) => { const m = score(b, me), o = score(b, other); return m > o ? `¡Ganaste ${m} a ${o} contra ${b.names[other]}!` : m < o ? `Perdiste ${m} a ${o} contra ${b.names[other]}. ¿Revancha?` : `Empataste ${m} a ${o} con ${b.names[other]}.` };
    await Promise.all([push(x, "Terminó el duelo", msg(x, y), id), push(y, "Terminó el duelo", msg(y, x), id)]);
    return;
  }
  if (b.turn && b.turn !== a.turn) {
    const other = b.players.find(u => u !== b.turn);
    await push(b.turn, "¡Te toca!", b.fm === "m" ? (b.md === "dt" ? `${b.names[other] || "Tu rival"} te desafió en Modo DT. Jugá las mismas jugadas.` : `${b.names[other] || "Tu rival"} te desafió a un partido. Jugá contra su grabación.`) : `${b.names[other] || "Tu rival"} ya jugó. Es tu turno en el duelo.`, id);
  }
});

// chat de duelos con amigos (duels/{id}/chat/{m}). Respeta el ajuste de chat de quien recibe (players.cm):
// "off" no avisa, "phrases" solo avisa las frases. El texto libre no va en la notificación.
exports.avisarChat = onDocumentCreated({ document: "duels/{id}/chat/{m}", region: "southamerica-east1" }, async ev => {
  const m = ev.data && ev.data.data(), id = ev.params.id;
  if (!m) return;
  const d = (await getFirestore().doc(`duels/${id}`).get()).data();
  const to = d && (d.players || []).find(u => u !== m.u);
  if (!to) return;
  const p = await getFirestore().doc(`players/${to}`).get(), cm = (p.exists && p.data().cm) || "free";
  if (cm === "off" || (cm === "phrases" && m.k == null)) return;
  await push(to, (d.names || {})[m.u] || "Tu rival", m.k != null ? (CHAT[m.k] || "💬") : "💬 Te mandó un mensaje", id);
});
