const express = require("express");
const path = require("path");
const fs = require("fs");
const multer = require("multer");

const app = express();
const PORT = 3000;

const express = require("express");
const { optimizeMessage } = require("./middleware/optimizeMessage");

const app = express();
app.use(express.json());

// Exemple route messages
app.post("/api/messages", (req, res) => {
  const { text, user } = req.body;

  const check = optimizeMessage(text);

  if (!check.valid) {
    return res.status(400).json({ error: "Message invalide", reason: check.reason });
  }

  console.log(`[User] ${check.optimized}`);

  // Ici → envoi à GPT avec check.optimized
  // const gptResponse = await callGPT(check.optimized);

  res.json({ ok: true, cleaned: check.optimized /*, bot: gptResponse */ });
});


const express = require("express");
const Commerce = require("./models/Commerce");

const app = express();
app.use(express.json());

app.post("/api/commerce", (req, res) => {
  const { key, name, description, faq } = req.body;

  const commerce = new Commerce(key, name, description, faq, []);
  commerce.init(); // crée les fichiers/répertoires
  console.log(`✅ Nouveau commerce créé : ${key}`);

  res.json({ status: "ok", data: commerce.load() });
});

const express = require("express");
const Commerce = require("./models/Commerce");
const User = require("./models/User");

const app = express();
app.use(express.json());

// --- créer un commerce
app.post("/api/commerce", (req, res) => {
  const { key, name, description, faq } = req.body;
  const commerce = new Commerce(key, name, description, faq, []);
  commerce.init();
  res.json({ status: "ok", data: commerce.load() });
});

// --- créer un user
app.post("/api/user", (req, res) => {
  const { key, name, preferences, premium } = req.body;
  const user = new User(key, name, { preferences, premium });
  user.init();
  res.json({ status: "ok", data: user.load() });
});


// --- [NOUVEAU] utils “modération + normalisation” côté serveur ---
const BAD_WORDS = ["con", "merde", "fdp", "pute", "batard"]; // échantillon – tu complèteras

function normalizeText(raw) {
  if (!raw || typeof raw !== "string") return "";
  // 1) trim + collapse espaces
  let s = raw.trim().replace(/\s+/g, " ");
  // 2) supprimer emojis (rapide) + caractères de contrôle
  s = s.replace(/[\p{Extended_Pictographic}\u0000-\u001F]/gu, "");
  // 3) guillemets droits, tirets normalisés
  s = s.replace(/[“”«»]/g, '"').replace(/[–—]/g, "-");
  // 4) hard cap ~ 200 chars (économie token)
  if (s.length > 200) s = s.slice(0, 200) + "...";
  return s;
}
function isToxic(s) {
  const txt = (s || "").toLowerCase();
  return BAD_WORDS.some(w => txt.includes(w));
}

// --- [NOUVEAU] stub réponse “bot commerçant” (à remplacer par OpenAI plus tard) ---
function generateReply({ role, message, shopProfile }) {
  // role: 'a' ou 'b'
  // shopProfile: { name, style, specials, hours, ... } (tu brancheras tes data.json)
  const base = [
    "On peut faire mieux que ça.",
    "Intéressant. Je peux préciser.",
    "Je propose une alternative.",
    "Voilà ce qui nous distingue.",
  ];
  // mini “personnalité”
  const flair = shopProfile?.style === "fun"
    ? ["😉", "👌", "✨"]
    : shopProfile?.style === "pro"
    ? [".", " — garanti", ""]
    : ["."];
  const pick = base[Math.floor(Math.random()*base.length)];
  const end  = flair[Math.floor(Math.random()*flair.length)];
  return normalizeText(`${pick} ${end}`);
}

// --- [NOUVEAU] POST /api/bot-talk : un tour A puis B, renvoie 1-2 lignes normalisées ---
app.post("/api/bot-talk", async (req, res) => {
  try {
    const { aKey, bKey, lastLineFrom, lastText } = req.body || {};
    const msg = normalizeText(lastText || "");

    // modération simple
    if (isToxic(msg)) {
      return res.status(400).json({ error: "Message refusé (modération)" });
    }

    // TODO: charger de vraies fiches commerce si tu veux
    const profileA = { name: aKey || "A", style: "pro" };
    const profileB = { name: bKey || "B", style: "fun" };

    // qui parle ?
    const next = lastLineFrom === "a" ? "b" : "a";
    const speakerProfile = next === "a" ? profileA : profileB;

    // 1 ligne du prochain orateur
    const line = generateReply({ role: next, message: msg, shopProfile: speakerProfile });

    // LOG serveur
    console.log(`[BOT ${next.toUpperCase()}] ${line}`);

    // on peut renvoyer une seconde ligne “réponse rapide” pour dynamiser
    let line2 = null;
    if (Math.random() < 0.35) {
      const other = next === "a" ? "b" : "a";
      const otherProfile = other === "a" ? profileA : profileB;
      line2 = generateReply({ role: other, message: line, shopProfile: otherProfile });
      console.log(`[BOT ${other.toUpperCase()}] ${line2}`);
    }

    // facultatif : persister
    messages.push({ bot: true, aKey, bKey, next, text: line, ts: Date.now() });
    if (line2) messages.push({ bot: true, aKey, bKey, next: next === "a" ? "b" : "a", text: line2, ts: Date.now() });

    res.json({
      ok: true,
      lines: [
        { who: next, text: line },
        ...(line2 ? [{ who: next === "a" ? "b" : "a", text: line2 }] : [])
      ]
    });
  } catch (e) {
    console.error("bot-talk error:", e);
    res.status(500).json({ error: "server_error" });
  }
});


// --- Fichiers de stockage ---
const dataDir = path.join(__dirname, "data");
const msgFile = path.join(dataDir, "messages.json");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

// Charger l'historique au démarrage
let messages = [];
if (fs.existsSync(msgFile)) {
  try {
    messages = JSON.parse(fs.readFileSync(msgFile, "utf8"));
    console.log(`📂 Historique chargé (${messages.length} messages).`);
  } catch (err) {
    console.error("⚠️ Erreur lecture messages.json :", err);
  }
}

// --- Sauvegarde persistante ---
function saveMessages() {
  fs.writeFileSync(msgFile, JSON.stringify(messages, null, 2));
}

// --- config upload images (multer) ---
const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname)
});
const upload = multer({ storage });

// --- middlewares ---
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// --- logger global ---
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// --- API messages ---
app.get("/api/messages", (req, res) => {
  res.json(messages);
});

// Anti-spam serveur (même texte consécutif bloqué)
let lastMsg = "";
app.post("/api/messages", (req, res) => {
  const msg = req.body;
  if (!msg || !msg.text) return res.status(400).json({ error: "message vide" });

  if (msg.text === lastMsg) {
    console.log("⛔ Anti-spam: message répété ignoré.");
    return res.json({ status: "ignored" });
  }
  lastMsg = msg.text;

  messages.push(msg);
  saveMessages();

  if (msg.user) console.log(`[User] ${msg.text}`);
  else if (msg.bot) console.log(`[Bot] ${msg.text}`);
  else console.log(`[System] ${msg.text}`);

  res.json({ status: "ok" });
});

// --- upload image (missions) ---
app.post("/upload", upload.single("photo"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Pas de fichier reçu" });

  console.log(`📸 Image reçue : ${req.file.filename}`);

  // On peut stocker l'upload comme message système
  const msg = { system: true, text: `[Upload] ${req.file.filename}`, date: new Date().toISOString() };
  messages.push(msg);
  saveMessages();

  res.json({ status: "ok", filename: req.file.filename });
});

// --- start server ---
app.listen(PORT, () => {
  console.log(`✅ Serveur Node.js lancé sur http://localhost:${PORT}`);
});
