/* ---------------- CONFIG ---------------- */
const qs = new URLSearchParams(location.search);
const shopKey = qs.get('shop') || 'creperie_toulouse';
const PATHS = {
  bg: `public/commerce/${shopKey}/bg.jpg`,
  shopBot: `public/commerce/${shopKey}/commerce_bot.png`,
  userBot: `public/users/user_bot.png`,
  shopData: `public/commerce/${shopKey}/data.json`,
  userSettings: `public/users/settings.json`,
};

const DEFAULT_MISSIONS = [
  {id:'photo_terrasse', kind:'photo',    label:'📷 Prendre une photo de la terrasse', pts:10},
  {id:'check_horaires', kind:'question', label:'🕐 Vérifier les horaires du dimanche', pts:5,  needIntent:'hours'},
  {id:'add_plat',       kind:'input',    label:'🍽️ Proposer un plat signature manquant', pts:8, placeholder:'Nom du plat'}
];

/* ---------------- STATE ---------------- */
const S = {
  shop:{name:'Commerce', description:'', faq:{}},
  user:{name:'Utilisateur'},
  askedIntents:new Set(),
  points:0, xp:0
};

/* --- Anti-doublons --- */
let lastBot = '';
let lastUserMessage = ''; // anti-spam côté user

/* ---------------- DOM ---------------- */
const bg = document.getElementById('bg');
const chat = document.getElementById('chat');
const ctas = document.getElementById('ctas');
const input = document.getElementById('input');
const send = document.getElementById('send');
const panel = document.getElementById('panel');
const btnQuetes = document.getElementById('btnQuetes');
const btnClosePanel = document.getElementById('btnClosePanel');
const missionsWrap = document.getElementById('missions');
const shopTitle = document.getElementById('shopTitle');
const xp = document.getElementById('xp');
const ptsTop = document.getElementById('ptsTop');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modalTitle');
const modalFields = document.getElementById('modalFields');
const modalOk = document.getElementById('modalOk');
const modalCancel = document.getElementById('modalCancel');

/* ---------------- HELPERS UI ---------------- */
function setAssets(){
  bg.style.backgroundImage = `url("${PATHS.bg}")`;
}
function el(tag, cls='', html=''){ const e=document.createElement(tag); if(cls) e.className=cls; if(html) e.innerHTML=html; return e; }

/* Liens cliquables */
function linkify(s){
  return s.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
}

function addBubble(from, text){
  if(from === 'shop'){
    if(text === lastBot) return; // anti doublons bot
    lastBot = text;
  }

  const row = el('div','row '+(from==='user'?'user':'shop'));
  const av = el('div','avatar'); av.innerHTML=`<img src="${from==='user'?PATHS.userBot:PATHS.shopBot}" alt="">`;
  const b = el('div','bubble '+(from==='user'?'user':'shop'), `<div class="speaker">${from==='user'?'Bot Utilisateur':'Bot Commerce'}</div><div class="txt"></div>`);
  row.append(av,b); chat.appendChild(row);
  chat.scrollTop = chat.scrollHeight;
  typeWriter(text, b.querySelector('.txt'));
}

/* Animation texte */
function typeWriter(text, node, i=0){
  if(i === 0){
    node.__typingJob = { done:false };
    node.onclick = ()=>{ if(node.__typingJob){ node.__typingJob.done = true; node.innerHTML = linkify(text); } };
    node.textContent = '';
  }
  if(node.__typingJob && node.__typingJob.done){
    node.innerHTML = linkify(text);
    return;
  }
  if(i < text.length){
    node.textContent += text.charAt(i);
    setTimeout(()=>typeWriter(text,node,i+1), 9);
  } else {
    node.innerHTML = linkify(node.textContent);
  }
}

function showTyping(){ 
  const t = el('div','typing','Le bot du commerce écrit…'); 
  chat.appendChild(t); 
  chat.scrollTop = chat.scrollHeight; 
  return ()=>t.remove(); 
}

function addPoints(p){ 
  S.points+=p; 
  ptsTop.textContent=`${S.points} pts`; 
  S.xp=Math.min(100, S.xp + Math.max(2,p*3)); 
  xp.style.width = S.xp + '%'; 
}

/* ---------------- INTENTS / ANSWERS ---------------- */
function routeIntent(s){
  const t=s.toLowerCase();
  if(t.includes('prise')||t.includes('wifi')||t.includes('wi-fi')||t.includes('charger')) return 'wifi_seats';
  if(t.includes('horaire')||t.includes('ouvert')||t.includes('dimanche')) return 'hours';
  if(t.includes('menu')||t.includes('plat')||t.includes('spécialit')) return 'menu';
  return 'general';
}
function answer(intent){
  const f=S.shop.faq||{};
  if(intent==='wifi_seats') return f.charger || pickRandom([
    "Oui, prises et Wi-Fi sont disponibles.",
    "Bien sûr, on a du Wi-Fi et des prises pour charger.",
    "Wi-Fi gratuit + prises électriques pour tous nos clients."
  ]);
  if(intent==='hours') return f.horaires || pickRandom([
    "Nos horaires sont affichés en vitrine.",
    "Aujourd’hui nous sommes ouverts de 11h à 23h.",
    "Dimanche inclus, horaires habituels : 11h–23h."
  ]);
  if(intent==='menu') return f.plats || pickRandom([
    "Notre spécialité : la crêpe au caramel beurre salé.",
    "Essayez notre galette complète, un grand classique.",
    "Nous proposons aussi des crêpes sucrées variées."
  ]);
  return S.shop.description || "Je n’ai pas cette information pour le moment.";
}

/* réponse variable */
function pickRandom(arr){ return arr[Math.floor(Math.random()*arr.length)]; }

/* ---------------- MISSIONS ---------------- */
function renderMissions(list=DEFAULT_MISSIONS){
  missionsWrap.innerHTML='';
  list.forEach(m=>{
    const card = el('div','mission');
    card.dataset.id = m.id;
    card.innerHTML = `
      <header><span class="pts">${m.pts} pts</span><strong>${m.label}</strong></header>
      ${m.kind==='question' ? `<div class="hint">Pose la question correspondante dans le tchat.</div>` : ''}
      <div class="actions"></div>
    `;
    const actions = card.querySelector('.actions');

    if(m.kind==='photo'){
      const btn = el('button','btn','Téléverser une photo');
      btn.onclick = ()=> openModal({
        title: m.label,
        fields: [{type:'file', id:'photo', accept:'image/*', label:'Joindre une photo'}],
        onOk: async (data)=>{
          if(!data.photo){ return; }
          // --- envoi au serveur Node.js
          const fd = new FormData();
          fd.append("photo", data.photo);
          try {
            const res = await fetch("/upload", { method:"POST", body:fd });
            const out = await res.json();
            if(out.status==="ok"){
              markDone(card); addPoints(m.pts);
              addBubble('shop',"📸 Merci pour la photo, elle a bien été reçue !");
              saveMessage({ user:true, text:"[Photo envoyée: "+out.filename+"]" });
            }
          } catch(err){
            console.error("Erreur upload:", err);
            addBubble('shop',"⚠️ Erreur lors de l’envoi de la photo.");
          }
        }
      });
      actions.append(btn);
    } else if(m.kind==='question'){
      const btn = el('button','btn','Valider');
      btn.onclick = ()=>{
        if(!S.askedIntents.has(m.needIntent)){ 
          btn.textContent='Question manquante'; 
          btn.disabled=true; 
          setTimeout(()=>{btn.textContent='Valider'; btn.disabled=false;},900); 
          return; 
        }
        markDone(card); addPoints(m.pts); addBubble('shop',"Merci ! L’info horaires est confirmée.");
      };
      actions.append(btn);
    } else if(m.kind==='input'){
      const btn = el('button','btn','Saisir');
      btn.onclick = ()=> openModal({
        title: m.label,
        fields: [{type:'text', id:'value', placeholder: m.placeholder || 'Texte'}],
        onOk: (data)=>{ 
          if(!data.value || data.value.trim().length<2) return; 
          markDone(card); addPoints(m.pts); 
          addBubble('shop',`Noté : “${data.value.trim()}”.`); 
        }
      });
      actions.append(btn);
    }

    missionsWrap.appendChild(card);
  });
}
function markDone(card){ card.classList.add('done'); Array.from(card.querySelectorAll('button')).forEach(b=>b.disabled=true); }

/* ---------------- MODAL ---------------- */
function openModal({title, fields=[], onOk}){
  modalTitle.textContent = title;
  modalFields.innerHTML = '';
  const values = {};
  fields.forEach(f=>{
    const wrap = el('div','field');
    if(f.type==='file'){
      wrap.innerHTML = `<label style="font-size:11px;margin-bottom:6px;display:block">${f.label||'Fichier'}</label>`;
      const inp = el('input'); inp.type='file'; if(f.accept) inp.accept=f.accept;
      inp.onchange = ()=>{ values[f.id]= inp.files && inp.files[0]; };
      wrap.appendChild(inp); modalFields.appendChild(wrap);
    } else if(f.type==='text'){
      const inp = el('input'); inp.type='text'; inp.placeholder=f.placeholder||''; inp.oninput=()=>{ values[f.id]=inp.value; };
      wrap.appendChild(inp); modalFields.appendChild(wrap);
    }
  });
  modal.classList.add('open');
  modalOk.onclick = ()=>{ modal.classList.remove('open'); onOk && onOk(values); };
  modalCancel.onclick = ()=>{ modal.classList.remove('open'); };
}

/* ---------------- CTA ---------------- */
function renderCTAs(){
  ctas.innerHTML='';
  [
    {label:'Menu du jour', text:"Que proposez-vous aujourd’hui ?"},
    {label:'Prises & Wi-Fi', text:"Avez-vous des prises et du Wi-Fi ?"},
    {label:'Horaires', text:"Quels sont vos horaires aujourd’hui ?"}
  ].forEach(c=>{
    const b = el('button','chip',c.label);
    b.onclick = ()=>{ input.value=c.text; send.click(); };
    ctas.appendChild(b);
  });
}

/* ---------------- HISTORIQUE ---------------- */
function saveMessage(msg) {
  const hist = JSON.parse(localStorage.getItem("chatHistory") || "[]");
  hist.push(msg);
  localStorage.setItem("chatHistory", JSON.stringify(hist));

  fetch("/api/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(msg)
  }).catch(err => console.error("Erreur envoi serveur:", err));
}

function loadHistory() {
  const hist = JSON.parse(localStorage.getItem("chatHistory") || "[]");
  hist.forEach(msg => addBubble(msg.user ? "user" : "shop", msg.text));
}

/* ---------------- BOOT ---------------- */
async function boot(){
  setAssets(); renderCTAs(); renderMissions();
  try{
    const [shop,user] = await Promise.all([
      fetch(PATHS.shopData).then(r=>r.json()).catch(()=>S.shop),
      fetch(PATHS.userSettings).then(r=>r.json()).catch(()=>S.user),
    ]);
    Object.assign(S.shop, shop); Object.assign(S.user, user);
  }catch(e){}
  document.title = S.shop.name + ' — Conversation';
  shopTitle.textContent = S.shop.name + (S.shop.description? ' — '+S.shop.description : '');
  addBubble('shop', `Bienvenue à ${S.shop.name} ! Posez votre question.`);
}

/* ---------------- EVENTS ---------------- */
send.onclick = async ()=>{
  const text = input.value.trim();
  if(!text) return;

  // 🚫 Anti-spam user
  if(text === lastUserMessage){
    addBubble("shop","⚠️ Tu as déjà dit ça !");
    return;
  }
  lastUserMessage = text;

  addBubble('user', text);
  saveMessage({ user: true, text });
  input.value='';

  const intent = routeIntent(text);
  S.askedIntents.add(intent);

  const stopTyping = showTyping();
  await new Promise(r=>setTimeout(r, 250+Math.random()*250));
  stopTyping();

  const reply = answer(intent);
  addBubble('shop', reply);
  saveMessage({ bot: true, text: reply });
};
input.addEventListener('keydown', e=>{ if(e.key==='Enter') send.click(); });

btnQuetes.onclick = ()=>{ panel.classList.add('open'); panel.setAttribute('aria-hidden','false'); };
btnClosePanel.onclick = ()=>{ panel.classList.remove('open'); panel.setAttribute('aria-hidden','true'); };

/* ---------------- START ---------------- */
boot();
loadHistory();
