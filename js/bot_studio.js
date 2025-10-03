/* Mini helper UI – garde les mêmes IDs et événements
   + Tabs, + Import JSON, + compteur tokens, + DS vibe intacte.
*/
const $ = (q)=>document.querySelector(q);

/* ----- Tabs (droite) ----- */
document.querySelectorAll('.tab').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    document.querySelectorAll('.tab').forEach(b=>b.classList.remove('active'));
    document.querySelectorAll('.tabpane').forEach(p=>p.classList.remove('show'));
    btn.classList.add('active');
    const pane = document.getElementById('pane-'+btn.dataset.tab);
    pane && pane.classList.add('show');
  });
});

/* ----- Emoji grid ----- */
const EMOJIS = ["🍕","🍝","🍔","🥗","🧇","🥞","🍣","🍜","🍪","🧋","☕","🍷","🍺","🎯","🏆","🧭","💡","📚","🎵","🔥","🌿","🚀"];
const grid = $("#emojiGrid");
if (grid){
  EMOJIS.forEach(e=>{
    const b=document.createElement("button");
    b.type="button"; b.textContent=e;
    b.onclick=()=>{
      grid.querySelectorAll("button").forEach(x=>x.classList.remove("active"));
      b.classList.add("active");
      $("#emojiCustom").value=e; syncPreview();
    };
    grid.appendChild(b);
  });
}

/* ----- State / Preview ----- */
function readState(){
  return {
    name: $("#nameInput")?.value?.trim() || "Mon Bot",
    tone: $("#toneSelect")?.value || "pro",
    lang: $("#langSelect")?.value || "fr",
    emoji: $("#emojiCustom")?.value?.trim() || "🤖",
    user: $("#userPrompt")?.value || "",
    sys:  $("#sysPrompt")?.value || ""
  };
}

function buildPrompt(s){
  const head = [
    "# Profil",
    `nom: ${s.name}`,
    `emoji: ${s.emoji}`,
    `style: ${s.tone}`,
    `langue: ${s.lang}`,
    "",
    "# Règles système (extract)",
    "- Respecte le ton défini (style) et la langue.",
    "- Réponses courtes, utiles, sans blabla.",
    "- Si info manquante: propose de la demander clairement.",
    "- Jamais d'infos inventées; préfère « je ne sais pas » + alternative.",
    "- Ne répète pas la question.",
    "",
    "# Instructions",
    s.user || "(à compléter)",
    "",
    "# Mini-prompt système",
    s.sys || "(vide)"
  ].join("\n");

  return head;
}

// estimation simple FR (chars/4)
function estimateTokens(str){ return Math.max(1, Math.round(str.length/4)); }

function syncPreview(){
  const s = readState();
  const out = buildPrompt(s);
  $("#previewOut").textContent = out;
  $("#charsCount").textContent  = `${out.length} chars`;
  $("#tokenCount").textContent  = `~${estimateTokens(out)} tokens`;
}

/* ----- Wiring ----- */
["#nameInput","#toneSelect","#langSelect","#emojiCustom","#userPrompt","#sysPrompt"]
  .forEach(sel=>$(sel)?.addEventListener("input", syncPreview));

$("#copyFinal")?.addEventListener("click", ()=>{
  navigator.clipboard.writeText($("#previewOut").textContent||"");
});

$("#exportJson")?.addEventListener("click", ()=>{
  const s = readState();
  const blob = new Blob([JSON.stringify(s,null,2)],{type:"application/json"});
  const a = Object.assign(document.createElement("a"),{
    href: URL.createObjectURL(blob),
    download: `${s.name.replace(/\s+/g,'_')}.bot.json`
  });
  document.body.appendChild(a); a.click(); a.remove();
});

$("#importJson")?.addEventListener("click", ()=>{
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'application/json';
  inp.onchange = async ()=> {
    const file = inp.files?.[0]; if(!file) return;
    const data = JSON.parse(await file.text());
    if(data.name) $("#nameInput").value = data.name;
    if(data.tone) $("#toneSelect").value = data.tone;
    if(data.lang) $("#langSelect").value = data.lang;
    if(data.emoji){ $("#emojiCustom").value = data.emoji; }
    if(data.user!==undefined) $("#userPrompt").value = data.user;
    if(data.sys!==undefined)  $("#sysPrompt").value  = data.sys;
    syncPreview();
  };
  inp.click();
});

$("#resetConfig")?.addEventListener("click", ()=>{
  ["#nameInput","#emojiCustom","#userPrompt","#sysPrompt"].forEach(sel=>$(sel).value="");
  $("#toneSelect").value="pro"; $("#langSelect").value="fr";
  grid?.querySelectorAll("button").forEach(b=>b.classList.remove("active"));
  syncPreview();
});

$("#saveConfig")?.addEventListener("click", ()=>{
  const s = readState();
  localStorage.setItem("bot_studio_v2", JSON.stringify(s));
  // petit feedback DS
  $("#saveConfig").textContent = "Enregistré ✓";
  setTimeout(()=>$("#saveConfig").textContent="Enregistrer", 1000);
});

/* ----- Modes (visuel seulement pour l’instant) ----- */
$("#modeSimple")?.addEventListener("click", ()=>{
  $("#modeSimple").classList.remove("dim");
  $("#modeAdvanced").classList.add("dim");
  // (tu brancheras ton mode Simple plus tard)
});
$("#modeAdvanced")?.addEventListener("click", ()=>{
  $("#modeAdvanced").classList.remove("dim");
  $("#modeSimple").classList.add("dim");
});

/* ----- Boot ----- */
(function boot(){
  // restore
  try{
    const s = JSON.parse(localStorage.getItem("bot_studio_v2")||"null");
    if(s){
      $("#nameInput").value = s.name||"";
      $("#toneSelect").value = s.tone||"pro";
      $("#langSelect").value = s.lang||"fr";
      $("#emojiCustom").value = s.emoji||"";
      $("#userPrompt").value = s.user||"";
      $("#sysPrompt").value  = s.sys||"";
    }
  }catch{}
  syncPreview();
})();
