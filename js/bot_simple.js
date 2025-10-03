/* Mode Simple – Wizard DS
   - stocke en localStorage (botStudio.config)
   - calcule un prompt final (mini + user)
   - compteur tokens (estimation chars/4)
*/

const S = {
  name: "", emoji: "🤖", tone: "pro", lang: "fr",
  traits: { short:true, nospec:true, ask:true },
  goal: ""
};

const $ = (q)=>document.querySelector(q);
const $$ = (q)=>Array.from(document.querySelectorAll(q));

/* ---------- LocalStorage ---------- */
const KEY = "botStudio.config";
function load(){
  try{
    const raw = localStorage.getItem(KEY);
    if(!raw) return;
    const v = JSON.parse(raw);
    Object.assign(S, v);
  }catch{}
}
function save(){
  localStorage.setItem(KEY, JSON.stringify(S));
}

/* ---------- UI Wiring ---------- */
const tokBar   = $("#tokBar");
const tokText  = $("#tokText");
const views    = [$("#view1"), $("#view2"), $("#view3")];
const steps    = $$(".step");

function setStep(n){
  views.forEach((v,i)=> v.classList.toggle("hidden", i!==n));
  steps.forEach((s,i)=> s.classList.toggle("current", i===n));
}

$$('[data-next]').forEach(b=>b.addEventListener('click', ()=>{
  const i = views.findIndex(v=>!v.classList.contains('hidden'));
  setStep(Math.min(2, i+1));
}));
$$('[data-prev]').forEach(b=>b.addEventListener('click', ()=>{
  const i = views.findIndex(v=>!v.classList.contains('hidden'));
  setStep(Math.max(0, i-1));
}));

/* ---------- Emoji grid ---------- */
const EMOJIS = ["🤖","🍕","🍔","🍣","🍜","☕","🍺","🍷","🍰","🥐","🎵","🎮","🛠️","💡","📦","🏬","🏨","🧼","🧁","🥗"];
const emojiGrid = $("#emojiGrid");
function renderEmojiGrid(){
  emojiGrid.innerHTML = "";
  EMOJIS.forEach(e=>{
    const b = document.createElement("button");
    b.textContent = e;
    b.className = "emojiPick";
    if(e===S.emoji) b.classList.add("sel");
    b.onclick = ()=>{
      S.emoji = e; save(); renderEmojiGrid(); updatePreview();
    };
    emojiGrid.appendChild(b);
  });
}
$("#emojiCustom").addEventListener("input", (e)=>{
  const v = (e.target.value || "").trim();
  if(v) { S.emoji = v[0]; renderEmojiGrid(); updatePreview(); save(); }
});
$("#roll").addEventListener("click", ()=>{
  const r = EMOJIS[Math.floor(Math.random()*EMOJIS.length)];
  S.emoji = r; renderEmojiGrid(); updatePreview(); save();
});

/* ---------- Inputs identités ---------- */
$("#botName").addEventListener("input", e=>{ S.name = e.target.value; save(); updatePreview(); });

$("#toneChips").addEventListener("click", e=>{
  const b = e.target.closest(".chip"); if(!b) return;
  $$("#toneChips .chip").forEach(x=>x.classList.remove("sel"));
  b.classList.add("sel");
  S.tone = b.dataset.val; save(); updatePreview();
});
$("#langChips").addEventListener("click", e=>{
  const b = e.target.closest(".chip"); if(!b) return;
  $$("#langChips .chip").forEach(x=>x.classList.remove("sel"));
  b.classList.add("sel");
  S.lang = b.dataset.val; save(); updatePreview();
});
$$(".trait").forEach(cb=>{
  cb.addEventListener("change", ()=>{
    S.traits[cb.dataset.key] = cb.checked; save(); updatePreview();
  });
});

$("#goal").addEventListener("input", e=>{
  S.goal = e.target.value; save(); updatePreview();
});

/* ---------- Prompt builder ---------- */
function miniSystem(){
  const parts = [];
  parts.push(`# Profil\nnom: ${S.name || "Mon Bot"}\nemoji: ${S.emoji}\nstyle: ${S.tone}\nlangue: ${S.lang}`);
  const rules = [];
  if(S.traits.short) rules.push("- Réponses courtes, utiles.");
  if(S.traits.nospec) rules.push("- Jamais d'infos inventées.");
  if(S.traits.ask) rules.push("- Si info manquante: propose de demander clairement.");
  rules.push("- Ne répète pas la question.");
  parts.push(`\n# Règles système\n${rules.join('\n')}`);
  return parts.join('\n');
}
function userPrompt(){
  // 140–280 chars conseillés, mais libre
  const base = S.goal?.trim() || "Aider l'utilisateur sur son besoin principal.";
  return `# Instructions\n${base}`;
}
function finalPrompt(){
  return `${miniSystem()}\n\n${userPrompt()}`;
}

/* ---------- Tokens (estimation simple) ---------- */
function estTokens(str){
  // approximation stable : 1 token ≈ 4 chars pour FR/EN mélangé
  const chars = (str || "").length;
  return Math.ceil(chars/4);
}

/* ---------- Preview + HUD ---------- */
const previewBox = $("#previewBox");
function updatePreview(){
  const fp = finalPrompt();
  previewBox.textContent = fp;

  const t = estTokens(fp);
  tokText.textContent = t;
  const pct = Math.min(100, Math.round(t/6000*100));
  tokBar.style.width = pct + "%";
  tokBar.style.background = pct>85 ? 'linear-gradient(90deg,#ff7a7a,#ffc46b)' :
                         pct>60 ? 'linear-gradient(90deg,#ffd36b,#7bffb2)' :
                                  'linear-gradient(90deg,#1df5ff,#7bffb2)';
}

/* ---------- Save + redirect ---------- */
$("#saveBtn").addEventListener("click", ()=>{
  // structure commune lisible par le mode avancé
  const payload = {
    name: S.name, emoji: S.emoji, tone: S.tone, lang: S.lang,
    traits: S.traits, userPrompt: userPrompt(), sysPrompt: miniSystem(),
    final: finalPrompt(), updatedAt: Date.now()
  };
  localStorage.setItem(KEY, JSON.stringify(payload));
  // petit feedback
  $("#saveBtn").textContent = "✅ Enregistré !";
  setTimeout(()=> location.href = "bot_studio.html", 480);
});

/* ---------- Boot ---------- */
function boot(){
  load();
  renderEmojiGrid();
  $("#botName").value = S.name || "";
  $("#emojiCustom").value = "";
  // set chips state
  $$("#toneChips .chip").forEach(c=>c.classList.toggle("sel", c.dataset.val===S.tone));
  $$("#langChips .chip").forEach(c=>c.classList.toggle("sel", c.dataset.val===S.lang));
  $$(".trait").forEach(cb=> cb.checked = !!S.traits[cb.dataset.key]);
  $("#goal").value = S.goal || "";
  updatePreview();
  setStep(0);
}
boot();
