// middleware/optimizeMessage.js

// Liste simple d'insultes à filtrer (peut être enrichie)
const bannedWords = ["con", "idiot", "fdp", "merde", "fuck", "shit"];

function containsInsults(msg) {
  const lower = msg.toLowerCase();
  return bannedWords.some(w => lower.includes(w));
}

// Supprimer les emojis et caractères spéciaux inutiles
function stripEmojis(msg) {
  return msg.replace(
    /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{26FF}]/gu,
    ""
  );
}

// Supprimer les répétitions abusives (ex: "heyyyyyy")
function normalizeRepetitions(msg) {
  return msg.replace(/(.)\1{2,}/g, "$1$1");
}

// Taille max pour éviter explosion de tokens
function limitLength(msg, maxChars = 200) {
  return msg.length > maxChars ? msg.slice(0, maxChars) + "..." : msg;
}

// Fonction principale d'optimisation
function optimizeMessage(raw) {
  if (!raw || typeof raw !== "string") return { valid: false, reason: "empty" };

  // Étape 1: insulte ?
  if (containsInsults(raw)) {
    return { valid: false, reason: "insults" };
  }

  // Étape 2: normalisation
  let msg = raw.trim().toLowerCase();
  msg = stripEmojis(msg);
  msg = normalizeRepetitions(msg);
  msg = limitLength(msg);

  // Étape 3: traduction optionnelle (placeholder)
  // -> Ici tu peux brancher DeepL ou Google API si besoin
  // Pour l'instant on suppose que c'est déjà en anglais ou FR
  const translated = msg;

  return { valid: true, optimized: translated };
}

module.exports = { optimizeMessage };
