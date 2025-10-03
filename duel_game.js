/* duel_game.js — mini-jeu DS-style (mise à jour)
   - Boost côté gauche/droit via clic demi-canvas ou A/← • L/→
   - À la collision, la balle la PLUS RAPIDE inflige des dégâts à l'autre :
       * 250 par défaut
       * 500 (CRIT) si l'écart de vitesse est net
   - Appelle window.Duel.damage('a'|'b', amount) directement
*/

(() => {
  const cvs = document.getElementById('arenaGame');
  if (!cvs) return;

  const ctx = cvs.getContext('2d', { alpha: true });
  const DPR = Math.max(1, window.devicePixelRatio || 1);

  // --- Tuning ---
  const R          = 22;
  const BASE_MIN   = 520;
  const BASE_RAND  = 220;
  const BOOST_IMP  = 520;
  const MAX_SPD    = 1800;
  const FRICTION   = 0.9992;
  const HIT_COOLD  = 480;      // ms anti double-hit
  const CRIT_RATIO = 1.15;     // si plus rapide de 15%+
  const CRIT_DELTA = 420;      // ou diff absolue de vitesse > 420
  const DMG_NORMAL = 10;
  const DMG_CRIT   = 50;

  const SHAKE_MAX  = 7;
  const TRAIL_LEN  = 12;
  const RING_TIME  = 420;
  const SPARKS     = 20;
  const BG_ALPHA   = 0.11;

  let W = 640, H = 220, last = performance.now();
  let lastHitAt = 0, shakeT = 0;

  const A = makeBall('#ff6a6a'); // gauche → 'a'
  const B = makeBall('#66a6ff'); // droite → 'b'
  const rings  = [];
  const sparks = [];

  function makeBall(color){ return {x:0,y:0,vx:0,vy:0,col:color,trail:new Array(TRAIL_LEN).fill(null)}; }

  // layout
  function resize() {
    const arena = cvs.closest('.arena')?.getBoundingClientRect();
    const pxW = Math.max(360, Math.floor((arena?.width  || 760) - 44));
    const pxH = Math.max(160, Math.floor((arena?.height || 520) * 0.42));

    W = pxW; H = pxH;
    cvs.width  = Math.floor(pxW * DPR);
    cvs.height = Math.floor(pxH * DPR);
    cvs.style.width  = pxW + 'px';
    cvs.style.height = pxH + 'px';

    Object.assign(cvs.style, {
      position:'absolute', left:'22px', right:'22px', bottom:'14px',
      borderRadius:'12px', pointerEvents:'auto', zIndex: 3
    });
    ctx.setTransform(DPR,0,0,DPR,0,0);
  }

  function reset() {
    A.x = W*0.25; A.y = H*0.5;
    B.x = W*0.75; B.y = H*0.5;

    A.vx = BASE_MIN + Math.random()*BASE_RAND;
    A.vy = (Math.random()*2-1)*140;
    B.vx = - (BASE_MIN + Math.random()*BASE_RAND);
    B.vy = (Math.random()*2-1)*140;

    A.trail.fill(null); B.trail.fill(null);
  }

  // -------- Boost (avec power optionnel) --------
  function boost(side, power = 1) {
    const p   = side==='a' ? A : B;
    const spd = Math.hypot(p.vx,p.vy);
    const impulse = BOOST_IMP * power;

    if (spd < 40) {
      p.vx += (side==='a' ? +impulse : -impulse);
    } else {
      p.vx += (p.vx/spd) * impulse;
      p.vy += (p.vy/spd) * impulse;
    }
    clampSpeed(p, MAX_SPD);

    rings.push({ x:p.x, y:p.y, side, t0:performance.now() });
    shakeT = 140 * Math.min(1, power);
  }

  // -------- Physique --------
  function stepBall(p, dt) {
    p.trail.push({x:p.x,y:p.y}); if(p.trail.length>TRAIL_LEN) p.trail.shift();

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    if (p.x < R)      { p.x = R;      p.vx = -p.vx; }
    if (p.x > W - R)  { p.x = W - R;  p.vx = -p.vx; }
    if (p.y < R)      { p.y = R;      p.vy = -p.vy; }
    if (p.y > H - R)  { p.y = H - R;  p.vy = -p.vy; }

    p.vx *= FRICTION; p.vy *= FRICTION;
  }

  function collide() {
    const dx=B.x-A.x, dy=B.y-A.y, d=Math.hypot(dx,dy), touch=R*2;
    if (d >= touch) return;

    // se rapprochent ?
    const rvx=B.vx-A.vx, rvy=B.vy-A.vy;
    if (rvx*dx + rvy*dy >= 0) return;

    // rebond simple
    const nx=dx/(d||1), ny=dy/(d||1);
    const k=(rvx*nx + rvy*ny);
    A.vx += nx*k; A.vy += ny*k;
    B.vx -= nx*k; B.vy -= ny*k;

    const push=(touch-d)+0.1;
    A.x -= nx*push*0.5; A.y -= ny*push*0.5;
    B.x += nx*push*0.5; B.y += ny*push*0.5;

    spawnSparks((A.x+B.x)/2, (A.y+B.y)/2);
    shakeT = 240;

    // ---- Dégâts à la collision ----
    const now=performance.now(); if(now-lastHitAt < HIT_COOLD) return;
    const sA=Math.hypot(A.vx,A.vy), sB=Math.hypot(B.vx,B.vy);

    // qui est plus rapide ?
    let attacker = null, crit = false;
    if (sA > sB) {
      attacker = 'a';
      crit = (sA > sB*CRIT_RATIO) || ((sA - sB) > CRIT_DELTA);
    } else if (sB > sA) {
      attacker = 'b';
      crit = (sB > sA*CRIT_RATIO) || ((sB - sA) > CRIT_DELTA);
    }

    if (attacker) {
      lastHitAt = now;
      const dmg = crit ? DMG_CRIT : DMG_NORMAL;
      // inflige au défenseur via l’API duel (pas d’award automatique)
      window.Duel?.damage(attacker, dmg);
      // petit bonus d’élan visuel côté attaquant
      boost(attacker, crit ? 1.25 : 1.05);
    }
  }

  // -------- FX helpers --------
  function spawnSparks(x,y){
    for(let i=0;i<SPARKS;i++){
      const a=Math.random()*Math.PI*2, v=260+Math.random()*520;
      sparks.push({x,y, vx:Math.cos(a)*v, vy:Math.sin(a)*v, life:380, col: Math.random()<.5?'#ffd47d':'#fff'});
    }
  }
  function clampSpeed(p,max){ const s=Math.hypot(p.vx,p.vy); if(s>max){ p.vx=p.vx/s*max; p.vy=p.vy/s*max; } }
  function speedColor(p){
    const s=Math.min(1, Math.hypot(p.vx,p.vy)/MAX_SPD);
    const h=210-210*s; // bleu → rouge
    return `hsl(${h|0} 92% ${Math.round(62-18*s)}%)`;
  }

  // -------- Render --------
  function drawBG(){
    ctx.save();
    // scanlines
    ctx.globalAlpha = BG_ALPHA; ctx.fillStyle = '#fff';
    for(let y=8;y<H;y+=8) ctx.fillRect(0,y,W,1);
    // filet
    ctx.globalAlpha = BG_ALPHA + .05;
    for(let y=0;y<H;y+=16) ctx.fillRect(W*0.5-1, y, 2, 8);
    // vignette
    const g = ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.28, W/2,H/2,Math.max(W,H)*0.85);
    g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,0.55)');
    ctx.globalAlpha=1; ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
    // shake
    if (shakeT>0){
      const k=Math.min(1, shakeT/240), amp=SHAKE_MAX*k;
      ctx.translate((Math.random()*2-1)*amp, (Math.random()*2-1)*amp);
      shakeT -= 16;
    }
    ctx.restore();
  }
  function drawTrail(p){
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for(let i=1;i<p.trail.length;i++){
      const a=p.trail[i-1], b=p.trail[i]; if(!a||!b) continue;
      const t=i/p.trail.length;
      ctx.strokeStyle = speedColor(p);
      ctx.globalAlpha = 0.18 * t;
      ctx.lineWidth   = Math.max(1, R*(1-t));
      ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
    }
    ctx.restore();
  }
  function drawBall(p){
    ctx.save();
    ctx.globalAlpha=0.25; ctx.fillStyle=speedColor(p);
    ctx.beginPath(); ctx.arc(p.x,p.y,R+9,0,Math.PI*2); ctx.fill();

    ctx.globalAlpha=1;
    const grad=ctx.createRadialGradient(p.x-R/3,p.y-R/3,2, p.x,p.y,R);
    grad.addColorStop(0,'#fff'); grad.addColorStop(0.12,'#fff');
    grad.addColorStop(0.13,p.col); grad.addColorStop(1,p.col);
    ctx.fillStyle=grad; ctx.beginPath(); ctx.arc(p.x,p.y,R,0,Math.PI*2); ctx.fill();

    ctx.lineWidth=2; ctx.strokeStyle='rgba(255,255,255,.85)'; ctx.stroke();
    ctx.restore();
  }
  function drawRings(t){
    for(let i=rings.length-1;i>=0;i--){
      const r=rings[i], age=t-r.t0; if(age>RING_TIME){ rings.splice(i,1); continue; }
      const k=age/RING_TIME, rad=14+92*k;
      ctx.save();
      ctx.globalAlpha = 0.36*(1-k);
      ctx.lineWidth=4;
      ctx.strokeStyle = r.side==='a' ? '#ffd15e' : '#7dd3ff';
      ctx.beginPath(); ctx.arc(r.x,r.y,rad,0,Math.PI*2); ctx.stroke();
      ctx.restore();
    }
  }
  function drawSparks(dt){
    for(let i=sparks.length-1;i>=0;i--){
      const s=sparks[i];
      s.life -= dt*1000;
      s.x += s.vx*dt; s.y += s.vy*dt;
      s.vx *= 0.985;  s.vy *= 0.985;
      if(s.life<=0){ sparks.splice(i,1); continue; }
      ctx.save();
      ctx.globalAlpha=Math.max(0,s.life/380);
      ctx.fillStyle=s.col;
      ctx.beginPath(); ctx.arc(s.x,s.y,2.6,0,Math.PI*2); ctx.fill();
      ctx.restore();
    }
  }

  // -------- Loop --------
  function loop(t){
    const dt = Math.min(0.02, (t-last)/1000);
    last = t;

    stepBall(A,dt); stepBall(B,dt);
    collide();

    ctx.clearRect(0,0,W,H);
    drawBG();
    drawRings(t);
    drawTrail(A); drawTrail(B);
    drawSparks(dt);
    drawBall(A); drawBall(B);

    requestAnimationFrame(loop);
  }

  // -------- IO --------
  cvs.addEventListener('click', (e)=>{
    const r=cvs.getBoundingClientRect(); const x=e.clientX-r.left;
    if (x<r.width/2) boost('a'); else boost('b');
  });
  document.addEventListener('keydown', (e)=>{
    const k=e.key.toLowerCase();
    if (k==='a' || k==='arrowleft')  boost('a');
    if (k==='l' || k==='arrowright') boost('b');
  });

  // export pour que duel.js puisse booster lors d’un hit/crit bouton
  window.DuelGame = {
    boost: (who /* 'a'|'b' */, power = 1) => boost(who, power)
  };

  // start
  function start(){ resize(); reset(); last=performance.now(); requestAnimationFrame(loop); }
  window.addEventListener('resize', resize);
  start();
})();
