// Interface, diálogos, controles, fluxo das fases e laço principal
'use strict';
const G = { state: 'loading', idx: 0, t: 0, score: 0, kills: 0, combo: 0, comboT: 0, shake: 0, slow: 0, ev: 0, spawnCd: 5, flockCd: 8, bossOn: false, stats: {}, phaseScore: 0, unlocked: U.store.get('unlocked', 1) };

// ---------------- HUD ----------------
const HUD = {
  cache: {},
  set(id, v, prop) { if (this.cache[id] === v) return; this.cache[id] = v; $(id)[prop || 'textContent'] = v; },
  hatSvg: '<svg viewBox="0 0 26 18"><path d="M3 13c0-6 4-10 10-10s10 4 10 10z" fill="#6f6a45" stroke="#2a2010"/><rect x="1" y="12" width="24" height="3" rx="1" fill="#3a3220"/><circle cx="13" cy="8" r="2" fill="#f0c24a"/></svg>',
  update() {
    let lv = ''; for (let i = 0; i < PL.lives; i++) lv += this.hatSvg;
    this.set('lives', lv, 'innerHTML');
    let en = ''; for (let i = 0; i < 5; i++) en += i < PL.energy ? '<i></i>' : '<i class="off"></i>';
    this.set('energy', en, 'innerHTML');
    $('energy').classList.toggle('low', PL.energy <= 1);
    const rem = 300 - G.t;
    this.set('timer', rem >= 0 ? U.fmtTime(rem) : '+' + U.fmtTime(-rem));
    $('timer').classList.toggle('boss', G.bossOn);
    this.set('score', String(G.score));
    this.set('kills', G.kills + (G.kills === 1 ? ' cangaceiro' : ' cangaceiros'));
    const w = PL.weapon;
    if (w === 'facao') this.set('ammo', '<small>Facão</small>🗡', 'innerHTML');
    else { const a = PL.ammo[w]; this.set('ammo', `<small>${WPN[w].nome}${PL.reload > 0 ? ' · recarregando' : ''}</small>${a.mag} / ${a.res}`, 'innerHTML'); }
    const hs = Math.hypot(PL.vel.x, PL.vel.z);
    const gap = 6 + (PL.weapon === 'facao' ? 0 : (WPN[PL.weapon].hip * 300) * (1 - PL.ads)) + hs * 2 + (PL.onGround ? 0 : 10);
    const ci = $('cross').children;
    ci[0].style.top = (-gap - 9) + 'px'; ci[1].style.top = gap + 'px'; ci[2].style.left = (-gap - 9) + 'px'; ci[3].style.left = gap + 'px';
    $('cross').style.opacity = PL.ads > 0.6 && PL.weapon === 'fuzil' ? 0 : (PL.ads > 0.6 ? 0.5 : 1);
    $('vig').style.opacity = PL.energy <= 1 ? 0.55 + Math.sin(performance.now() / 200) * 0.15 : this.vig || 0;
    this.vig = Math.max(0, (this.vig || 0) - 0.03);
  },
  hurt(from) {
    this.vig = 0.85;
    if (!from) return;
    const ang = Math.atan2(from.x - PL.pos.x, from.z - PL.pos.z);
    const rel = ang - Math.atan2(-Math.sin(PL.yaw), -Math.cos(PL.yaw));
    const i = document.createElement('i'); i.style.transform = `rotate(${-rel}rad)`; i.style.opacity = 1; i.style.transition = 'opacity 1.2s';
    $('dmgdir').appendChild(i); requestAnimationFrame(() => requestAnimationFrame(() => i.style.opacity = 0)); setTimeout(() => i.remove(), 1300);
  },
  hit(head) {
    const h = $('hitm'); h.className = head ? 'head' : ''; h.style.transition = 'none'; h.style.opacity = 1;
    requestAnimationFrame(() => { h.style.transition = 'opacity .35s'; h.style.opacity = 0; });
    SFX.hitmark(head);
  },
  banner(t, sub, dur) {
    const b = $('banner'); b.innerHTML = ''; b.append(t); if (sub) { const s = document.createElement('small'); s.textContent = sub; b.append(s); }
    b.style.opacity = 1; clearTimeout(this.bt); this.bt = setTimeout(() => b.style.opacity = 0, (dur || 2) * 1000);
  },
  feed(t, bad) {
    const d = document.createElement('div'); d.textContent = t; if (bad) d.className = 'bad';
    $('feed').appendChild(d); setTimeout(() => d.remove(), 1500);
    while ($('feed').children.length > 3) $('feed').firstChild.remove();
  },
  say(name, text) { this.feed(name + ': “' + text + '”', true); },
  boss(f) { $('bossfill').style.width = Math.max(0, f * 100) + '%'; }
};

// ---------------- DIÁLOGOS ----------------
const PORTRAITS = {};
function drawPortrait(kind) {
  const c = $('portrait'), g = c.getContext('2d');
  g.clearRect(0, 0, 64, 64);
  const bg = g.createLinearGradient(0, 0, 0, 64); bg.addColorStop(0, kind === 'sargento' ? '#6a7a8a' : '#c88a4a'); bg.addColorStop(1, '#3a2010'); g.fillStyle = bg; g.fillRect(0, 0, 64, 64);
  const big = kind === 'jega', skin = kind === 'tripa' ? '#8a8a52' : '#a06a45';
  const hr = big ? 20 : 13, hy = big ? 40 : 38;
  g.fillStyle = kind === 'sargento' ? '#6f6a45' : '#7a6a47'; g.fillRect(14, 52, 36, 12);
  if (kind === 'urea') { g.fillStyle = '#b88a5a'; g.beginPath(); g.ellipse(14, hy, 7, 13, -.3, 0, 7); g.ellipse(50, hy, 7, 13, .3, 0, 7); g.fill(); }
  g.fillStyle = skin; g.beginPath(); g.ellipse(32, hy, hr * (kind === 'tripa' ? 1.2 : 1), hr * 1.1, 0, 0, 7); g.fill();
  g.fillStyle = '#1a1410'; g.fillRect(32 - hr * .45, hy - 3, 3, 3); g.fillRect(32 + hr * .45 - 3, hy - 3, 3, 3);
  if (kind !== 'jega' && kind !== 'sargento') { g.fillStyle = '#1d1510'; g.beginPath(); g.ellipse(32, hy + 8, hr * .8, 6, 0, 0, Math.PI); g.fill(); }
  if (kind === 'sargento') { g.fillStyle = '#3a2a1a'; g.fillRect(26, hy + 4, 12, 3); g.fillStyle = '#5d5838'; g.beginPath(); g.ellipse(32, hy - 10, 16, 8, 0, Math.PI, 0); g.fill(); g.fillStyle = '#2a2a20'; g.fillRect(16, hy - 11, 32, 4); g.fillStyle = '#f0c24a'; g.beginPath(); g.arc(32, hy - 14, 2.5, 0, 7); g.fill(); return; }
  if (kind === 'risca') { g.strokeStyle = '#7a1a14'; g.lineWidth = 2; g.beginPath(); g.moveTo(36, hy - 8); g.lineTo(42, hy + 4); g.stroke(); }
  if (big) { g.strokeStyle = '#111'; g.lineWidth = 2.5; g.beginPath(); g.arc(25, hy - 2, 6, 0, 7); g.moveTo(45, hy - 2); g.arc(39, hy - 2, 6, 0, 7); g.moveTo(31, hy - 2); g.lineTo(33, hy - 2); g.stroke(); g.fillStyle = '#eee'; g.save(); g.translate(40, hy + 10); g.rotate(.3); g.fillRect(0, 0, 12, 3); g.fillStyle = '#f50'; g.fillRect(11, 0, 3, 3); g.restore(); }
  // chapéu de couro meia-lua com estrela
  const hy2 = hy - hr - (big ? 2 : 0), R = big ? 26 : 20;
  g.fillStyle = '#6b4426'; g.beginPath(); g.arc(32, hy2 + 4, R, Math.PI, 0); g.fill();
  g.fillStyle = '#4a2e18'; g.fillRect(32 - R, hy2 + 2, R * 2, 4);
  g.fillStyle = '#f0c24a'; g.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 - Math.PI / 2, r = i % 2 ? 3 : 6; g.lineTo(32 + Math.cos(a) * r, hy2 - 6 + Math.sin(a) * r); } g.fill();
  if (kind === 'moi') { g.strokeStyle = '#e8dcc0'; g.lineWidth = 4; g.beginPath(); g.moveTo(14, hy2); g.quadraticCurveTo(2, hy2 - 6, 6, hy2 - 18); g.moveTo(50, hy2); g.quadraticCurveTo(62, hy2 - 6, 58, hy2 - 18); g.stroke(); }
}
const DLG = {
  queue: [], cur: null, t: 0, done: null,
  show(lines, done) { this.queue = lines.slice(); this.done = done; this.next(); },
  next() {
    const l = this.queue.shift();
    if (!l) { this.cur = null; $('dialog').classList.add('hide'); VOZ.stop(); const d = this.done; this.done = null; if (d) d(); return; }
    this.cur = l; this.t = Math.max(3.2, l.text.length * 0.068);
    drawPortrait(l.who); $('dname').textContent = l.name; $('dtext').textContent = l.text;
    $('dialog').classList.remove('hide');
    VOZ.say(l.text, l.pitch || 1, l.rate || 1.05);
  },
  update(dt) { if (this.cur) { this.t -= dt; if (this.t <= 0) this.next(); } },
  skip() { if (this.cur) this.next(); },
  clear() { this.queue = []; this.cur = null; this.done = null; $('dialog').classList.add('hide'); VOZ.stop(); }
};
$('dialog').addEventListener('click', e => { e.stopPropagation(); DLG.skip(); });
$('dialog').addEventListener('touchstart', e => { e.stopPropagation(); DLG.skip(); }, { passive: true });

// ---------------- TELAS ----------------
const SCREENS = ['sMenu', 'sPhases', 'sHelp', 'sOpts', 'sPause', 'sEnd'];
let screenStack = [];
function showScreen(id, push) {
  SCREENS.forEach(s => $(s).classList.toggle('hide', s !== id));
  if (push) screenStack.push(id); else screenStack = id ? [id] : [];
}
function back() {
  screenStack.pop();
  const prev = screenStack[screenStack.length - 1];
  SCREENS.forEach(s => $(s).classList.toggle('hide', s !== prev));
  if (!prev && G.state === 'pause') resume();
}
document.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', back));
function renderPhases() {
  $('phases').innerHTML = PHASES.map((p, i) => `<div class="ph ${i < G.unlocked ? '' : 'lock'}" data-i="${i}"><b>${i + 1}. ${p.nome}</b><span>${p.sub.split('· ')[1]}</span><i>Chefão: ${i < G.unlocked ? p.chefe.nome : '???'}</i></div>`).join('');
  $('phases').querySelectorAll('.ph').forEach(el => el.addEventListener('click', () => { const i = +el.dataset.i; if (i < G.unlocked) { G.score = 0; startPhase(i, true); } }));
}
$('btnPlay').onclick = () => { G.score = 0; startPhase(Math.min(G.unlocked - 1, U.store.get('last', 0)), true); };
$('btnPhases').onclick = () => { renderPhases(); showScreen('sPhases', true); };
$('btnHelp').onclick = () => showScreen('sHelp', true);
$('btnOpts').onclick = $('btnPOpts').onclick = () => showScreen('sOpts', true);
$('btnResume').onclick = () => resume();
$('btnRestart').onclick = () => { G.score = G.phaseScore; startPhase(G.idx, false, true); };
$('btnQuit').onclick = () => toMenu();
// opções
const optIds = { oSens: 'sens', oMus: 'mus', oSfx: 'sfx', oVoz: 'voz', oGfx: 'gfx' };
for (const id in optIds) {
  const el = $(id), k = optIds[id]; el.value = S[k];
  el.addEventListener('input', () => {
    S[k] = el.tagName === 'SELECT' && k !== 'gfx' ? +el.value : el.type === 'range' ? +el.value : el.value;
    U.store.set('opts', S); applyOpts(k === 'gfx');
  });
}
function applyOpts(q) {
  SFX.vol.sfx = S.sfx; SFX.vol.mus = S.mus;
  if (SFX.sfx) SFX.sfx.gain.value = S.sfx; if (SFX.mus) SFX.mus.gain.value = S.mus * 0.32; if (SFX.amb) SFX.amb.gain.value = 0.5 * S.sfx;
  VOZ.enabled = !!+S.voz;
  if (q) applyQuality();
}

// ---------------- FLUXO DO JOGO ----------------
function setupScene(idx) {
  AI.clear(); FX.clear(); DLG.clear();
  World.dispose(scene);
  World.build(scene, idx, S.gfx);
  const ph = PHASES[idx];
  scene.fog = new THREE.Fog(ph.fog, ph.fogNear, ph.fogFar);
  scene.background = new THREE.Color(ph.fog);
  hemi.color.set(ph.hemi[0]); hemi.groundColor.set(ph.hemi[1]); hemi.intensity = ph.hemi[2];
  sun.color.set(ph.sun); sun.intensity = ph.sunI;
  vmSun.color.set(ph.sun); vmAmb.color.set(ph.hemi[0]); vmAmb.groundColor.set(ph.hemi[1]);
  camera.far = ph.fogFar + 300; camera.updateProjectionMatrix();
}
function startPhase(idx, fresh, retry) {
  SFX.init(); applyOpts();
  G.idx = idx; U.store.set('last', idx);
  setupScene(idx);
  PL.reset(fresh || retry);
  PL.pos.set(0, World.h(0, 8), 8);
  G.t = 0; G.kills = 0; G.ev = 0; G.spawnCd = 10; G.bossOn = false; G.bossT = 0; G.ending = 0; G.slow = 0; G.combo = 0; G.comboT = 0; G.flockCd = 6;
  G.stats = { shots: 0, hits: 0, heads: 0, melee: 0, cuts: 0 };
  G.phaseScore = G.score;
  $('bossbar').classList.add('hide');
  const ph = PHASES[idx];
  $('phname').textContent = `${idx + 1} · ${ph.nome}`;
  SFX.startAmbience({ cigarras: idx !== 3 && idx !== 4, agua: !!ph.riacho, fogo: idx === 4 });
  MUSIC.start('calmo');
  showScreen(null); $('hud').classList.remove('hide'); $('touch').classList.toggle('hide', !IS_TOUCH);
  G.state = 'play';
  HUD.banner(ph.nome.toUpperCase(), ph.sub, 3);
  setTimeout(() => { if (G.state === 'play' && G.idx === idx) DLG.show(ph.briefing.map(([n, t]) => ({ name: n, text: t, who: 'sargento', pitch: 0.85, rate: 1.05 }))); }, 1800);
  lockPointer();
}
function spawnBoss() {
  const ph = World.ph, d = ph.chefe;
  G.bossOn = true;
  const z = Math.max(PL.pos.z - 32, -World.L + 30), x = U.clamp(PL.pos.x + U.rr(-6, 6), -15, 15);
  const e = AI.spawn('boss', x, z, d);
  e.special = 6;
  $('bossname').textContent = d.nome; HUD.boss(1); $('bossbar').classList.remove('hide');
  HUD.banner('CHEFÃO: ' + d.nome.toUpperCase(), '', 3);
  MUSIC.start('chefe');
  DLG.show([{ name: d.nome, text: ph.falaChefe, who: d.id, pitch: d.voz[0], rate: d.voz[1] }]);
  SFX.explosion(60);
}
function bossDefeated(e) {
  const ph = World.ph, d = ph.chefe;
  G.kills++; G.score += 2000; G.stats.heads += 0;
  G.slow = 2.5; G.state = 'ending'; G.ending = 4.5;
  HUD.banner(d.nome.toUpperCase() + ' CAIU!', '+2000', 3);
  $('bossbar').classList.add('hide');
  DLG.show([{ name: d.nome, text: ph.morteChefe, who: d.id, pitch: d.voz[0], rate: 0.85 }]);
  for (const o of AI.list) if (o.alive && o !== e) { o.hp = 0; o.alive = false; o.dieT = 0; o.fall = new V3(0, 0, 1); }
  MUSIC.start('menu');
}
function phaseComplete() {
  const idx = G.idx, ph = PHASES[idx];
  const bonus = Math.max(0, Math.round((300 - G.t) * 10)) + PL.lives * 100;
  G.score += bonus;
  G.unlocked = Math.max(G.unlocked, Math.min(5, idx + 2)); U.store.set('unlocked', G.unlocked);
  const best = U.store.get('best', 0); if (G.score > best) U.store.set('best', G.score);
  G.state = 'end'; unlockPointer();
  $('hud').classList.add('hide'); $('touch').classList.add('hide');
  const acc = G.stats.shots ? Math.round(G.stats.hits / G.stats.shots * 100) : 0;
  const last = idx === PHASES.length - 1;
  $('endTitle').textContent = last ? 'O sertão está em paz!' : 'Fase concluída!';
  $('endText').textContent = last ? 'Jega Prenha caiu e o bando se espalhou pela caatinga. O nome do soldado Severino vai correr o sertão nas cantorias de viola.' : `${ph.chefe.nome} foi derrotado. O rastro do bando segue adiante…`;
  const rows = [['Tempo', U.fmtTime(G.t)], ['Cangaceiros', G.kills], ['Tiros na cabeça', G.stats.heads], ['No facão', G.stats.melee], ['Pontaria', acc + '%'], ['Bônus de tempo e vidas', '+' + bonus], ['Pontuação', G.score], ['Recorde', Math.max(best, G.score)]];
  $('endStats').innerHTML = rows.map(r => `<span>${r[0]}</span><span>${r[1]}</span>`).join('');
  const btns = $('endBtns'); btns.innerHTML = '';
  const mk = (t, f, sec) => { const b = document.createElement('button'); b.className = 'm' + (sec ? ' sec' : ''); b.textContent = t; b.onclick = f; btns.appendChild(b); };
  if (!last) mk('PRÓXIMA FASE', () => startPhase(idx + 1, false));
  else { mk('JOGAR DE NOVO', () => { G.score = 0; startPhase(0, true); }); VOZ.say('Severino, tu é um cabra macho! O sertão inteiro vai saber dessa história.', 0.85, 1); }
  mk('MENU', toMenu, true);
  showScreen('sEnd');
  MUSIC.start('menu');
}
function gameOver() {
  G.state = 'end'; unlockPointer(); DLG.clear();
  $('hud').classList.add('hide'); $('touch').classList.add('hide');
  $('endTitle').textContent = 'Fim de jogo';
  $('endText').textContent = 'O soldado Severino caiu na caatinga. Mas a volante não desiste: tente de novo esta fase com 5 vidas.';
  $('endStats').innerHTML = `<span>Fase</span><span>${G.idx + 1} · ${PHASES[G.idx].nome}</span><span>Cangaceiros</span><span>${G.kills}</span><span>Pontuação</span><span>${G.score}</span>`;
  const btns = $('endBtns'); btns.innerHTML = '';
  const b1 = document.createElement('button'); b1.className = 'm'; b1.textContent = 'TENTAR DE NOVO'; b1.onclick = () => { G.score = G.phaseScore; startPhase(G.idx, false, true); }; btns.appendChild(b1);
  const b2 = document.createElement('button'); b2.className = 'm sec'; b2.textContent = 'MENU'; b2.onclick = toMenu; btns.appendChild(b2);
  showScreen('sEnd');
  SFX.enemyDie(0, true);
}
function pause() {
  if (G.state !== 'play') return;
  G.state = 'pause'; IN.fire = IN.lmb = false; IN.mx = IN.mz = 0; showScreen('sPause'); VOZ.stop();
  if (SFX.ctx) SFX.ctx.suspend();
}
function resume() {
  if (G.state !== 'pause') return;
  showScreen(null); G.state = 'play'; if (SFX.ctx) SFX.ctx.resume(); lockPointer();
}
function toMenu() {
  if (SFX.ctx && SFX.ctx.state !== 'running') SFX.ctx.resume();
  G.state = 'menu'; unlockPointer(); DLG.clear();
  $('hud').classList.add('hide'); $('touch').classList.add('hide');
  setupScene(Math.max(0, G.unlocked - 1) % 5);
  G.menuT = 0;
  showScreen('sMenu');
  SFX.startAmbience({ cigarras: true }); MUSIC.start('menu');
}

function updateGame(dt) {
  G.t += dt; G.comboT -= dt;
  const ph = World.ph;
  // eventos da fase
  const ev = ph.eventos[G.ev];
  if (ev && G.t >= ev.t && !G.bossOn) {
    G.ev++;
    if (ev.tipo === 'emboscada') {
      HUD.banner('EMBOSCADA!', 'Procure uma pedra!', 2);
      const n = 3 + Math.min(2, G.idx);
      for (let i = 0; i < n; i++) {
        const side = i % 2 ? 1 : -1, x = i < 2 ? side * U.rr(18, 25) : U.rr(-15, 15), z = i < 2 ? PL.pos.z - U.rr(6, 16) : PL.pos.z - U.rr(28, 40);
        const e = AI.spawn(U.pick(ph.inimigos), x, z); e.alerted = true;
      }
      AI.barkCd = 0; AI.bark(null);
    } else if (ev.tipo === 'boiada') {
      HUD.banner('ESTOURO DA BOIADA!', 'Saia do caminho!', 2.2);
      const z0 = PL.pos.z - 16, dir = Math.random() < 0.5 ? 1 : -1;
      for (let i = 0; i < 7; i++) {
        const m = MDL.boi(); const x = -dir * (45 + i * 3.5), z = z0 + U.rr(-7, 7);
        m.position.set(x, World.h(x, z), z); World.root.add(m);
        World.animals.push({ kind: 'boi', m, vx: 0, vz: 0, t: 99, walk: 0, ph: 0, alive: true, flee: 0, sound: U.rr(0.2, 3), stampede: dir * U.rr(8, 10), temp: true });
      }
      G.shake = 0.6;
    }
  }
  // boiada atropela
  for (const a of World.animals) {
    if (!a.stampede) continue;
    const d = Math.hypot(a.m.position.x - PL.pos.x, a.m.position.z - PL.pos.z);
    if (d < 1.4 && PL.pos.y - World.h(PL.pos.x, PL.pos.z) < 0.8 && !a.hitP) { a.hitP = true; hurtPlayer(1, a.m.position); PL.vel.x += Math.sign(a.stampede) * 8; PL.vel.y = 4; PL.onGround = false; }
    if (Math.random() < 0.05) FX.spawn('dust', a.m.position.clone().add(new V3(0, 0.3, 0)), { size: 1.5, life: 1.4 });
    if (Math.abs(a.m.position.x) > 55) { a.alive = false; World.root.remove(a.m); a.stampede = 0; }
    if (Math.random() < 0.01) G.shake = Math.max(G.shake, 0.25 * (1 - Math.min(1, d / 30)));
  }
  // chefão
  if (!G.bossOn && G.t >= 225) spawnBoss();
  // inimigos comuns
  G.spawnCd -= dt;
  if (!G.bossOn && G.spawnCd <= 0 && G.t > 12) {
    const max = Math.min(7, 2 + Math.floor(G.t / 45) + Math.floor(G.idx / 2));
    if (AI.alive() < max) AI.spawnAhead(U.pick(ph.inimigos));
    G.spawnCd = U.rr(2.5, 5) - G.idx * 0.25;
  }
  // aves
  G.flockCd -= dt;
  if (G.flockCd <= 0 && ph.aves) { G.flockCd = U.rr(14, 28) / ph.aves; World.spawnFlock(PL.pos.clone().add(new V3(0, 0, -25)), Math.random() < 0.25); }
}

// ---------------- CONTROLES ----------------
let locked = false;
function lockPointer() { if (IS_TOUCH) return; try { const p = $('c').requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (e) { } }
function unlockPointer() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { } }
document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === $('c'); if (was && !locked && G.state === 'play') pause(); });
$('c').addEventListener('click', () => { if (G.state === 'play' && !locked) lockPointer(); });
function look(dx, dy, k) {
  const s = k * S.sens * (1 - PL.ads * 0.5);
  PL.yaw -= dx * s; PL.pitch = U.clamp(PL.pitch - dy * s, -1.45, 1.45);
  PL.lookDX += dx * 0.02; PL.lookDY += dy * 0.02;
}
document.addEventListener('mousemove', e => { if (locked && G.state === 'play') look(e.movementX, e.movementY, 0.0022); });
document.addEventListener('mousedown', e => { if (!locked || G.state !== 'play') return; if (e.button === 0) IN.lmb = true; if (e.button === 2) IN.rmb = true; });
document.addEventListener('mouseup', e => { if (e.button === 0) IN.lmb = false; if (e.button === 2) IN.rmb = false; });
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('keydown', e => {
  IN.keys[e.code] = true;
  if (G.state === 'play') {
    if (e.code === 'Space') { IN.jump = true; e.preventDefault(); }
    if (e.code === 'KeyR') startReload();
    if (e.code === 'Digit1') switchWeapon('fuzil');
    if (e.code === 'Digit2') switchWeapon('revolver');
    if (e.code === 'Digit3' || e.code === 'KeyQ') switchWeapon(PL.weapon === 'facao' ? PL.last : 'facao');
    if (e.code === 'Enter') DLG.skip();
  }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (G.state === 'play') pause(); else if (G.state === 'pause' && screenStack.length <= 1) resume(); }
});
document.addEventListener('keyup', e => { IN.keys[e.code] = false; });
window.onAndroidBack = () => {
  if (G.state === 'play') pause();
  else if (screenStack.length > 1) back();
  else if (G.state === 'pause') resume();
  else if (G.state === 'end') toMenu();
};
// toque
const T = { stick: null, look: null, fire: null, sx: 0, sy: 0, lx: 0, ly: 0 };
const BTN = { bFire: 'fire', bAim: 'aim', bJump: 'jump', bCrouch: 'crouch', bReload: 'reload', bSwap: 'swap', bKnife: 'knife', bPause: 'pause' };
function btnDown(id) {
  const a = BTN[id];
  if (a === 'fire') IN.fire = true;
  if (a === 'aim') PL.adsOn = !PL.adsOn;
  if (a === 'jump') IN.jump = true;
  if (a === 'crouch') PL.crouchOn = !PL.crouchOn;
  if (a === 'reload') startReload();
  if (a === 'swap') switchWeapon(PL.weapon === 'fuzil' ? 'revolver' : 'fuzil');
  if (a === 'knife') { if (PL.weapon !== 'facao') switchWeapon('facao'); else tryFire(); }
  if (a === 'pause') pause();
}
document.addEventListener('touchstart', e => {
  SFX.init();
  if (G.state !== 'play') return;
  for (const t of e.changedTouches) {
    const el = document.elementFromPoint(t.clientX, t.clientY), b = el && el.closest && el.closest('.btn');
    if (b) { btnDown(b.id); if (b.id === 'bFire') { T.fire = t.identifier; T.lx = t.clientX; T.ly = t.clientY; } continue; }
    if (el && el.closest && el.closest('#dialog')) continue;
    if (t.clientX < innerWidth * 0.42 && T.stick == null) {
      T.stick = t.identifier; T.sx = t.clientX; T.sy = t.clientY;
      const s = $('stick'); s.style.display = 'block'; s.style.left = (t.clientX - 60) + 'px'; s.style.top = (t.clientY - 60) + 'px'; s.firstElementChild.style.transform = '';
    } else if (T.look == null) { T.look = t.identifier; T.lx = t.clientX; T.ly = t.clientY; }
  }
  e.preventDefault();
}, { passive: false });
document.addEventListener('touchmove', e => {
  if (G.state !== 'play') return;
  for (const t of e.changedTouches) {
    if (t.identifier === T.stick) {
      let dx = t.clientX - T.sx, dy = t.clientY - T.sy; const d = Math.hypot(dx, dy), m = 55;
      if (d > m) { dx = dx / d * m; dy = dy / d * m; }
      IN.mx = dx / m; IN.mz = dy / m; IN.stickSprint = d > m * 1.25 && dy < -m * 0.6;
      $('stick').firstElementChild.style.transform = `translate(${dx}px,${dy}px)`;
    } else if (t.identifier === T.look || t.identifier === T.fire) {
      look(t.clientX - T.lx, t.clientY - T.ly, 0.0058); T.lx = t.clientX; T.ly = t.clientY;
    }
  }
  e.preventDefault();
}, { passive: false });
function touchEnd(e) {
  for (const t of e.changedTouches) {
    if (t.identifier === T.stick) { T.stick = null; IN.mx = IN.mz = 0; IN.stickSprint = false; $('stick').style.display = 'none'; }
    if (t.identifier === T.look) T.look = null;
    if (t.identifier === T.fire) { T.fire = null; IN.fire = false; }
  }
}
document.addEventListener('touchend', touchEnd); document.addEventListener('touchcancel', touchEnd);
function firstGesture() { SFX.init(); VOZ.init(); applyOpts(); if (G.state === 'menu' && !MUSIC.on) MUSIC.start('menu'); }
['pointerdown', 'keydown', 'touchstart'].forEach(ev => document.addEventListener(ev, firstGesture, { passive: true }));
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); if (SFX.ctx) SFX.ctx.suspend(); } });

// ---------------- LAÇO PRINCIPAL ----------------
const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  let dt = Math.min(clock.getDelta(), 0.05);
  if (G.slow > 0) { G.slow -= dt; dt *= 0.3; }
  const now = clock.elapsedTime;
  if (G.state === 'play' || G.state === 'ending') {
    updatePlayer(dt);
    if (G.state === 'play') updateGame(dt);
    AI.update(dt);
    DLG.update(dt);
    if (G.state === 'ending') { G.ending -= dt; if (G.ending <= 0) phaseComplete(); }
    HUD.update();
    updateViewModel(dt);
  } else if (G.state === 'menu') {
    G.menuT += dt;
    const z = 6 - G.menuT * 2.2, x = Math.sin(G.menuT * 0.08) * 8;
    PL.pos.set(x, World.h(x, z), z);
    camera.position.set(x, PL.pos.y + 2.4, z);
    camera.rotation.set(-0.05, Math.sin(G.menuT * 0.05) * 0.4, 0);
    const ph = World.ph; sun.position.set(x + ph.sunPos[0], PL.pos.y + ph.sunPos[1], z + ph.sunPos[2]); sun.target.position.set(x, PL.pos.y, z - 12);
    if (G.menuT > 500) G.menuT = 0;
    G.flockCd -= dt; if (G.flockCd <= 0) { G.flockCd = U.rr(8, 16); World.spawnFlock(PL.pos.clone().add(new V3(0, 0, -30)), Math.random() < .3); }
  }
  if (G.state !== 'pause' && G.state !== 'loading' && World.root) { World.update(dt, camera.position, now); FX.update(dt); }
  if (G.state === 'loading') return;
  renderer.clear();
  renderer.render(scene, camera);
  if (G.state === 'play' || G.state === 'ending') { renderer.clearDepth(); renderer.render(vmScene, vmCam); }
}

// ---------------- INÍCIO ----------------
function boot() {
  try {
    MDL.buildVegetation();
    FX.init();
    const vm = MDL.viewArms(); Object.assign(VM, vm);
    for (const k in VM) vmScene.add(VM[k]);
    applyQuality();
    VOZ.init();
    toMenu();
    $('loading').classList.add('hide');
    requestAnimationFrame(frame);
  } catch (err) {
    $('loadtxt').textContent = 'Erro ao carregar: ' + err.message;
    console.error(err);
  }
}
setTimeout(boot, 30);
