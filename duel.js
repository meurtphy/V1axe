/* ---------------- CONFIG ---------------- */
const qs = new URLSearchParams(location.search);
const A = (qs.get("a") || "luigi").trim();
const B = (qs.get("b") || "mama").trim();
const TITLE = `Duel entre ${A} vs ${B}`;

/* ---------------- STATE ---------------- */
const S = {
  points: 0, xp: 0,
  lp: { left: 2550, right: 2550 },
  streak: { left: 0, right: 0 },   // victoires consécutives
  hintSeen: false
};

/* ---------------- DOM ---------------- */
const bg         = document.getElementById("bg");
const duelLog    = document.getElementById("duelLog");
const duelTitle  = document.getElementById("duelTitle");
const arenaHead  = document.getElementById("arenaHead");
const xpBar      = document.getElementById("xp");
const ptsTop     = document.getElementById("ptsTop");
const btnBack    = document.getElementById("btnBack");
const resultToast= document.getElementById("resultToast");
const winnerTxt  = document.getElementById("winnerTxt");
const roundToast = document.getElementById("roundToast");
const roundTxt   = document.getElementById("roundTxt");
const hintKeys   = document.getElementById("hintKeys");

/* HUD refs */
const hud        = document.getElementById("hud");
const L = {
  left    :document.getElementById("hudLeft"),
  right   :document.getElementById("hudRight"),
  leftLP  :document.getElementById("hudLeftLP"),
  rightLP :document.getElementById("hudRightLP"),
  leftAv  :document.getElementById("hudLeftAvatar"),
  rightAv :document.getElementById("hudRightAvatar"),
  leftEn  :document.getElementById("hudLeftEnergy"),
  rightEn :document.getElementById("hudRightEnergy"),
  leftPips:document.getElementById("hudLeftPips"),
  rightPips:document.getElementById("hudRightPips"),
  clickLeftAvatar:document.getElementById("clickLeftAvatar"),
  clickLeftCard  :document.getElementById("clickLeftCard"),
  clickRightAvatar:document.getElementById("clickRightAvatar"),
  clickRightCard  :document.getElementById("clickRightCard"),
};

/* ---------------- HELPERS ---------------- */
function el(tag, cls="", html=""){
  const e=document.createElement(tag);
  if(cls) e.className=cls;
  if(html) e.innerHTML=html;
  return e;
}
function addXP(a=3){ S.xp=Math.max(0,Math.min(100,S.xp+a)); xpBar.style.width=S.xp+"%"; }
function addPoints(p=1){ S.points+=p; ptsTop.textContent=`${S.points} pts`; }

/* Tween simple */
function tween({from,to,dur=400,onUpdate,onDone}){
  const t0=performance.now();
  function step(t){
    const k=Math.min(1,(t-t0)/dur);
    const e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2; // easeInOutQuad
    const v=from+(to-from)*e;
    onUpdate && onUpdate(v,k);
    if(k<1) requestAnimationFrame(step); else onDone && onDone();
  }
  requestAnimationFrame(step);
}

/* ---------- Résolution fichiers ---------- */
async function probe(url){ try{ const r=await fetch(url,{method:"HEAD"}); return r.ok?url:null; }catch{ return null; } }
async function resolveFirst(urls){ for(const u of urls){ const ok=await probe(u); if(ok) return ok; } return null; }
function candidatesBgFor(key){ return [`/public/commerce/${key}/bg.jpg`,`/public/commerce/${key}/bg.jpeg`,`/public/commerce/${key}/bg.png`]; }
function candidatesBotFor(key){ return [`/public/commerce/${key}/commerce_bot.png`,`/public/commerce/${key}/commerce_bot.jpg`,`/public/commerce/${key}/commerce_bot.jpeg`]; }

/* ---------------- Background ---------------- */
async function setBackground(){
  const urls=[...candidatesBgFor(A),...candidatesBgFor(B),...candidatesBgFor("_default"),...candidatesBgFor("creperie_toulouse")];
  const found=await resolveFirst(urls);
  if(found) bg.style.backgroundImage=`url("${found}")`;
  else console.warn("[duel] aucun bg trouvé.");
}

/* ---------------- Bulle (log) ---------------- */
function addBubble(side, whoLabel, text, avatarUrl){
  const row=el("div","row "+(side==="left"?"left":"right"));
  const av =el("div","avatar"); av.innerHTML=`<img src="${avatarUrl||''}" alt="">`;
  const b  =el("div","bubble",`<span class="speaker">${whoLabel}</span><span class="txt"></span>`);
  row.append(av,b); duelLog.appendChild(row); duelLog.scrollTop=duelLog.scrollHeight;

  const node=b.querySelector(".txt");
  let i=0;(function tick(){ node.textContent+=text.charAt(i++); if(i<text.length) setTimeout(tick,9); })();
}

/* ---------------- HUD ops ---------------- */
const LPmax=3000, floorW=35, ceilW=90;
function widthFor(v){ const pct=Math.max(0,Math.min(1,v/LPmax)); return (floorW+(ceilW-floorW)*pct).toFixed(1)+"%"; }
function setTurn(side){ L.left.classList.toggle("active",side==="left"); L.right.classList.toggle("active",side==="right"); }
function shake(side){ const n=side==="left"?L.left:L.right; n.classList.remove("shake"); void n.offsetWidth; n.classList.add("shake"); }

function setLP(side,value,instant=false){
  value = Math.max(0, Math.min(99999, value|0));
  const lpEl=side==="left"?L.leftLP:L.rightLP;
  const enEl=side==="left"?L.leftEn:L.rightEn;
  const from=+lpEl.textContent||0, to=value;
  if(instant){ lpEl.textContent=to; enEl.style.setProperty("--w",widthFor(to)); }
  else {
    tween({ from, to, dur:500, onUpdate:(v)=>{ const val=Math.round(v); lpEl.textContent=val; enEl.style.setProperty("--w",widthFor(val)); }});
  }
  S.lp[side]=to;
}

/* plaque lisible derrière les chiffres */
function addNumberPlate(side){
  const card = side==="left" ? L.clickLeftCard : L.clickRightCard;
  if(card.querySelector(".lp-plate")) return;
  const plate = el("div","lp-plate","");
  card.appendChild(plate);
}

/* feedback d’impact */
function impact(side,{crit=false}={}){
  const card = side==="left" ? L.clickLeftCard : L.clickRightCard;
  const val  = side==="left" ? L.leftLP : L.rightLP;
  const bar  = side==="left" ? L.leftEn : L.rightEn;

  val.classList.remove("hit","crit"); void val.offsetWidth;
  val.classList.add(crit?"crit":"hit");

  card.classList.remove("flash-red","flash-gold"); void card.offsetWidth;
  card.classList.add(crit?"flash-gold":"flash-red");

  bar.classList.remove("pulse"); void bar.offsetWidth;
  bar.classList.add("pulse");

  if(crit){
    const burst = el("div","burst","");
    card.appendChild(burst);
    setTimeout(()=>burst.remove(), 620);
  }
}

/* pips de série */
function updatePips(side){
  const wrap = side==="left"?L.leftPips:L.rightPips;
  const s = S.streak[side] || 0;
  const dots = wrap.querySelectorAll("span");
  dots.forEach((sp,idx)=> sp.classList.toggle("active", idx < Math.min(2, s)) );
}

/* ---------------- Mécanique de manche ---------------- */
const DMG_NORMAL = 250;
const DMG_CRIT   = 600;

function showRoundToast(txt){
  roundTxt.textContent = txt;
  roundToast.hidden = false;
  setTimeout(()=>{ roundToast.hidden = true; }, 1200);
}

function awardRound(winner){ // "left" ou "right"
  const loser = winner==="left" ? "right" : "left";

  S.streak[winner] = (S.streak[winner]||0) + 1;
  S.streak[loser] = 0;

  const isCrit = (S.streak[winner] >= 3);
  const dmg = isCrit ? DMG_CRIT : DMG_NORMAL;

  setTurn(winner);
  shake(loser);
  setLP(loser, S.lp[loser] - dmg, false);
  impact(loser,{crit:isCrit});
  updatePips("left"); updatePips("right");

  if(isCrit){
    showRoundToast(`${winner === "left" ? A : B} enchaîne ! Coup décisif !`);
    S.streak[winner] = 0; updatePips(winner);
  }else{
    showRoundToast(`${winner === "left" ? A : B} remporte la manche !`);
  }

  addXP(isCrit?6:3); addPoints(isCrit?2:1);

  if(S.lp[loser] <= 0){
    setWinner(winner);
  }
}

function setWinner(side){
  winnerTxt.textContent = `Le gagnant est ${side==="left"?A:B} !`;
  resultToast.hidden = false;
  addXP(10); addPoints(10);

  [L.clickLeftAvatar, L.clickLeftCard, L.clickRightAvatar, L.clickRightCard].forEach(n=>{
    n.classList.remove("click-hotzone");
    n.style.pointerEvents="none";
    n.style.cursor="default";
  });

  // figer le mini-jeu si présent
  window.ArenaGame?.stop();
}

/* ---------------- API publique (compat) ---------------- */
window.Duel={
  addLine(who,text){
    const side=(who==="a")?"left":"right";
    const label=(who==="a")?A:B;
    const base=(who==="a")?[...candidatesBotFor(A),...candidatesBotFor("_default"),...candidatesBotFor("creperie_toulouse"),`/public/users/user_bot.png`]
                           :[...candidatesBotFor(B),...candidatesBotFor("_default"),...candidatesBotFor("creperie_toulouse"),`/public/users/user_bot.png`];
    resolveFirst(base).then(u=>addBubble(side,label,text,u||""));
    addXP(2);
  },
  setWinner(who){ setWinner(who==="a"?"left":"right"); },
  clear(){ duelLog.innerHTML=""; resultToast.hidden=true; },
  points(n=1){ addPoints(n); addXP(2); },
  turn(who){ setTurn(who==="a"?"left":"right"); },
  damage(who,amount){
    const side=(who==="a")?"left":"right";
    const other=(side==="left"?"right":"left");
    shake(other);
    setLP(other, S.lp[other]-Math.max(0,amount|0), false);
    impact(other,{crit:false});
  },
  setLP(who,value){ setLP((who==="a")?"left":"right", value|0); },
  award(who){ awardRound(who==="a"?"left":"right"); }
};

/* ---------------- Interactions (clic + clavier) ---------------- */
function wireInteractions(){
  const clickLeft  = ()=> { awardRound("left");  window.ArenaGame?.boost("left");  };
  const clickRight = ()=> { awardRound("right"); window.ArenaGame?.boost("right"); };

  L.clickLeftAvatar .addEventListener("click", clickLeft);
  L.clickLeftCard   .addEventListener("click", clickLeft);
  L.clickRightAvatar.addEventListener("click", clickRight);
  L.clickRightCard  .addEventListener("click", clickRight);

  document.addEventListener("keydown",(e)=>{
    const k=e.key.toLowerCase();
    if(k==="arrowleft" || k==="a"){ awardRound("left");  window.ArenaGame?.boost("left");  if(!S.hintSeen){ hintKeys.style.display="none"; S.hintSeen=true; } }
    if(k==="arrowright"|| k==="l"){ awardRound("right"); window.ArenaGame?.boost("right"); if(!S.hintSeen){ hintKeys.style.display="none"; S.hintSeen=true; } }
  });
}

/* ---------------- BOOT ---------------- */
async function boot(){
  document.title=TITLE; duelTitle.textContent=TITLE; arenaHead.textContent=TITLE;
  await setBackground();

  // avatars + init LP/turn/pips + plaques de lisibilité
  const aAvatar=await resolveFirst([...candidatesBotFor(A),...candidatesBotFor("_default"),...candidatesBotFor("creperie_toulouse"),`/public/users/user_bot.png`]);
  const bAvatar=await resolveFirst([...candidatesBotFor(B),...candidatesBotFor("_default"),...candidatesBotFor("creperie_toulouse"),`/public/users/user_bot.png`]);
  L.leftAv.src  = aAvatar||"";
  L.rightAv.src = bAvatar||"";
  addNumberPlate("left");
  addNumberPlate("right");
  setLP("left", S.lp.left, true);
  setLP("right", S.lp.right, true);
  updatePips("left"); updatePips("right");
  setTurn("left");

  btnBack.onclick=()=> history.length>1?history.back():location.href='index.html';
  wireInteractions();

  // démarrer le mini-jeu si dispo
  window.ArenaGame?.start();

  console.log("Duel prêt. API :\n- Duel.addLine('a'|'b','texte')\n- Duel.award('a'|'b')  // donne la manche\n- Duel.turn('a'|'b')\n- Duel.damage('a'|'b', amount)\n- Duel.setLP('a'|'b', value)\n- Duel.setWinner('a'|'b')\n- Duel.clear()\n- Duel.points(n)");
}
boot();
