// Núcleo: renderizador, efeitos, jogador e armas
'use strict';
const V3 = THREE.Vector3;
const $ = id => document.getElementById(id);
const IS_TOUCH = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;

const S = Object.assign({ sens: 1, mus: 0.55, sfx: 1, voz: 1, gfx: IS_TOUCH ? 'medio' : 'alto' }, U.store.get('opts', {}));

const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: !IS_TOUCH, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.autoClear = false;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, 1, 0.08, 420); camera.rotation.order = 'YXZ';
const vmScene = new THREE.Scene();
const vmCam = new THREE.PerspectiveCamera(58, 1, 0.01, 10);
const hemi = new THREE.HemisphereLight(0xffffff, 0x886644, 1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2.5); sun.castShadow = true; scene.add(sun); scene.add(sun.target);
sun.shadow.camera.left = -40; sun.shadow.camera.right = 40; sun.shadow.camera.top = 40; sun.shadow.camera.bottom = -40; sun.shadow.camera.far = 200; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04;
const vmAmb = new THREE.HemisphereLight(0xffffff, 0x664422, 1.2); vmScene.add(vmAmb);
const vmSun = new THREE.DirectionalLight(0xffffff, 2); vmSun.position.set(1, 2, 1); vmScene.add(vmSun);
const flashLight = new THREE.PointLight(0xffb050, 0, 18, 1.5); scene.add(flashLight);

function applyQuality() {
  const dpr = window.devicePixelRatio || 1;
  const pr = S.gfx === 'alto' ? Math.min(dpr, 1.75) : S.gfx === 'medio' ? Math.min(dpr, 1.15) : Math.min(dpr, 0.8);
  renderer.setPixelRatio(pr);
  renderer.shadowMap.enabled = S.gfx !== 'baixo';
  const ms = S.gfx === 'alto' ? 2048 : 1024;
  if (sun.shadow.mapSize.x !== ms) { sun.shadow.mapSize.set(ms, ms); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
  resize();
}
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = vmCam.aspect = w / h; camera.updateProjectionMatrix(); vmCam.updateProjectionMatrix();
}
addEventListener('resize', resize);

// ---------------- EFEITOS ----------------
const FX = {
  pool: [], live: [], tracers: [], debris: [],
  tex: {},
  init() {
    this.tex.dust = U.tex(U.radial('rgba(200,170,120,0.9)', 'rgba(200,170,120,0)'));
    this.tex.smoke = U.tex(U.radial('rgba(150,145,140,0.8)', 'rgba(150,145,140,0)'));
    this.tex.blood = U.tex(U.radial('rgba(140,10,10,1)', 'rgba(120,0,0,0)'));
    this.tex.spark = U.tex(U.radial('rgba(255,240,180,1)', 'rgba(255,140,20,0)'));
    this.tex.fire = U.tex(U.radial('rgba(255,210,120,1)', 'rgba(255,60,0,0)'));
    this.tex.leaf = U.tex(U.canvas(16, 16, g => { g.fillStyle = '#6a7a3a'; g.beginPath(); g.ellipse(8, 8, 7, 3, 0.5, 0, 7); g.fill(); }));
    this.tex.poison = U.tex(U.radial('rgba(120,170,40,0.7)', 'rgba(90,140,20,0)'));
    this.tex.flash = U.tex(U.flashTex());
    for (let i = 0; i < 160; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
      s.visible = false; scene.add(s); this.pool.push(s);
    }
    for (let i = 0; i < 14; i++) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 1], 3));
      const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffe0a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      l.visible = false; l.frustumCulled = false; scene.add(l); this.tracers.push({ l, t: 0 });
    }
    this.vmFlash = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.flash, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
    this.vmFlash.visible = false; vmScene.add(this.vmFlash);
    this.flashes = [];
    for (let i = 0; i < 6; i++) { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.flash, blending: THREE.AdditiveBlending, depthWrite: false })); f.visible = false; scene.add(f); this.flashes.push({ s: f, t: 0 }); }
  },
  spawn(kind, pos, o) {
    o = o || {};
    const s = this.pool.find(p => !p.visible); if (!s) return;
    const m = s.material; m.map = this.tex[kind]; m.blending = (kind === 'spark' || kind === 'fire') ? THREE.AdditiveBlending : THREE.NormalBlending; m.opacity = 1; m.rotation = Math.random() * 6.28; m.needsUpdate = true;
    m.color.set(o.color || 0xffffff);
    s.visible = true; s.position.copy(pos);
    const sz = o.size || 0.5; s.scale.set(sz, sz, 1);
    this.live.push({ s, vel: o.vel ? o.vel.clone() : new V3((Math.random() - .5) * (o.spread || 1), Math.random() * (o.up || 1), (Math.random() - .5) * (o.spread || 1)), life: o.life || 0.8, max: o.life || 0.8, grow: o.grow || 1.5, size: sz, grav: o.grav || 0, drag: o.drag || 1.5 });
  },
  burst(kind, pos, n, o) { for (let i = 0; i < n; i++) this.spawn(kind, pos, o); },
  tracer(a, b) {
    const t = this.tracers.find(x => !x.l.visible); if (!t) return;
    const p = t.l.geometry.attributes.position; p.setXYZ(0, a.x, a.y, a.z); p.setXYZ(1, b.x, b.y, b.z); p.needsUpdate = true; t.l.geometry.computeBoundingSphere();
    t.l.visible = true; t.t = 0.07; t.l.material.opacity = 0.9;
  },
  flash(pos, size) {
    const f = this.flashes.find(x => !x.s.visible) || this.flashes[0];
    f.s.visible = true; f.s.position.copy(pos); f.s.scale.setScalar(size || 0.9); f.s.material.rotation = Math.random() * 6; f.t = 0.06;
  },
  explosion(pos) {
    this.burst('fire', pos.clone().add(new V3(0, 0.6, 0)), 14, { size: 1.6, spread: 7, up: 6, life: 0.5, grow: 3 });
    this.burst('smoke', pos.clone().add(new V3(0, 0.8, 0)), 16, { size: 2, spread: 4, up: 3, life: 2.2, grow: 3, color: 0x6a6058 });
    this.burst('dust', pos, 14, { size: 1.4, spread: 9, up: 2, life: 1.4, grow: 2.5 });
    flashLight.position.copy(pos).y += 2; flashLight.intensity = 140; flashLight.distance = 30;
  },
  update(dt) {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const p = this.live[i]; p.life -= dt;
      if (p.life <= 0) { p.s.visible = false; this.live.splice(i, 1); continue; }
      p.vel.y -= p.grav * dt; p.vel.multiplyScalar(Math.exp(-p.drag * dt));
      p.s.position.addScaledVector(p.vel, dt);
      const k = 1 - p.life / p.max, sz = p.size * (1 + k * p.grow);
      p.s.scale.set(sz, sz, 1); p.s.material.opacity = Math.min(1, (1 - k) * 1.4);
    }
    for (const t of this.tracers) if (t.l.visible) { t.t -= dt; t.l.material.opacity = Math.max(0, t.t / 0.07); if (t.t <= 0) t.l.visible = false; }
    for (const f of this.flashes) if (f.s.visible) { f.t -= dt; if (f.t <= 0) f.s.visible = false; }
    if (this.vmFlash.visible) { this.vmFlashT -= dt; if (this.vmFlashT <= 0) this.vmFlash.visible = false; }
    flashLight.intensity = Math.max(0, flashLight.intensity - dt * 900);
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i]; d.t -= dt;
      d.vel.y -= 9.8 * dt; d.o.position.addScaledVector(d.vel, dt); d.o.rotation.x += d.spin.x * dt; d.o.rotation.z += d.spin.z * dt;
      const gy = World.h(d.o.position.x, d.o.position.z) + 0.05;
      if (d.o.position.y < gy) { d.o.position.y = gy; d.vel.multiplyScalar(0.3); d.vel.y = Math.abs(d.vel.y) * 0.3; d.spin.multiplyScalar(0.4); }
      if (d.t < 0) { scene.remove(d.o); this.debris.splice(i, 1); }
    }
  },
  clear() { this.live.forEach(p => p.s.visible = false); this.live = []; this.debris.forEach(d => scene.remove(d.o)); this.debris = []; }
};

// ---------------- JOGADOR ----------------
const WPN = {
  fuzil: { nome: 'Fuzil Mauser', dmg: 3, mag: 5, rate: 0.85, reload: 2.3, hip: 0.035, ads: 0.0025, fov: 36, kick: 0.055, snd: 'fuzil' },
  revolver: { nome: 'Revólver 38', dmg: 1.7, mag: 6, rate: 0.3, reload: 2.6, hip: 0.03, ads: 0.01, fov: 54, kick: 0.035, snd: 'revolver' },
  facao: { nome: 'Facão', dmg: 3.5, rate: 0.55, range: 2.5 }
};
const PL = {
  pos: new V3(), vel: new V3(), yaw: 0, pitch: 0, crouch: 0, crouchOn: false, onGround: true,
  energy: 5, lives: 5, inv: 0, weapon: 'fuzil', last: 'fuzil',
  ammo: { fuzil: { mag: 5, res: 30 }, revolver: { mag: 6, res: 36 } },
  reload: 0, cd: 0, ads: 0, adsOn: false, bob: 0, step: 0, swing: 0, swingHit: false, recoil: 0, bolt: 0, switchT: 0, land: 0,
  poison: 0, poisonTick: 0, lookDX: 0, lookDY: 0, recoilPitch: 0,
  reset(full) {
    if (full) { this.lives = 5; this.ammo.fuzil = { mag: 5, res: 30 }; this.ammo.revolver = { mag: 6, res: 36 }; }
    this.energy = 5; this.inv = 0; this.vel.set(0, 0, 0); this.yaw = 0; this.pitch = 0; this.crouch = 0; this.crouchOn = false; this.reload = 0; this.cd = 0; this.ads = 0; this.adsOn = false; this.poison = 0;
    this.ammo.fuzil.res = Math.max(this.ammo.fuzil.res, 20); this.ammo.revolver.res = Math.max(this.ammo.revolver.res, 24);
    this.ammo.fuzil.mag = 5; this.ammo.revolver.mag = 6;
    this.weapon = 'fuzil'; this.switchT = 0;
  },
  get eye() { return U.lerp(1.62, 1.0, this.crouch); },
  eyePos(v) { return (v || new V3()).set(this.pos.x, this.pos.y + this.eye, this.pos.z); }
};
const VM = {};
const IN = { mx: 0, mz: 0, sprint: false, fire: false, jump: false, keys: {} };

function forwardVec() { return new V3(-Math.sin(PL.yaw) * Math.cos(PL.pitch), Math.sin(PL.pitch), -Math.cos(PL.yaw) * Math.cos(PL.pitch)); }

function updatePlayer(dt) {
  // entradas de teclado
  const K = IN.keys;
  let mx = IN.mx, mz = IN.mz;
  if (K.KeyW || K.ArrowUp) mz -= 1; if (K.KeyS || K.ArrowDown) mz += 1; if (K.KeyA || K.ArrowLeft) mx -= 1; if (K.KeyD || K.ArrowRight) mx += 1;
  const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
  const sprint = (IN.sprint || K.ShiftLeft || IN.stickSprint) && mz < -0.3 && !PL.adsOn && PL.crouch < 0.5 && PL.reload <= 0;
  const water = World.inWater(PL.pos.x, PL.pos.z);
  let sp = sprint ? 6.8 : 4.3; sp *= U.lerp(1, 0.45, PL.crouch); sp *= U.lerp(1, 0.6, PL.ads); if (water) sp *= 0.55;
  const sy = Math.sin(PL.yaw), cy = Math.cos(PL.yaw);
  const tx = (mx * cy + mz * sy) * sp, tz = (-mx * sy + mz * cy) * sp;
  const k = PL.onGround ? 12 : 2.5;
  PL.vel.x = U.damp(PL.vel.x, tx, k, dt); PL.vel.z = U.damp(PL.vel.z, tz, k, dt);
  // pulo
  if (IN.jump && PL.onGround) {
    if (PL.crouchOn) { PL.crouchOn = false; } else { PL.vel.y = 5.6; PL.onGround = false; SFX.step(); }
  }
  IN.jump = false;
  PL.vel.y -= 16 * dt;
  PL.pos.x += PL.vel.x * dt; PL.pos.z += PL.vel.z * dt; PL.pos.y += PL.vel.y * dt;
  const support = World.collide(PL.pos, 0.35, PL.pos.y);
  const gy = Math.max(World.h(PL.pos.x, PL.pos.z), support);
  if (PL.pos.y <= gy) {
    if (!PL.onGround && PL.vel.y < -6) { PL.land = Math.min(1, -PL.vel.y / 12); SFX.step(water ? 'water' : ''); SFX.thud(); }
    PL.pos.y = gy; PL.vel.y = 0; PL.onGround = true;
  } else if (PL.pos.y - gy > 0.25) PL.onGround = false;
  else if (PL.vel.y <= 0) { PL.pos.y = gy; PL.onGround = true; PL.vel.y = 0; }
  // agachar
  PL.crouch = U.damp(PL.crouch, (PL.crouchOn || K.KeyC || K.ControlLeft) ? 1 : 0, 10, dt);
  // mira
  const adsWant = (PL.adsOn || IN.rmb) && PL.weapon !== 'facao' && PL.reload <= 0 && !sprint && PL.switchT <= 0;
  PL.ads = U.damp(PL.ads, adsWant ? 1 : 0, 14, dt);
  // passos e balanço
  const hs = Math.hypot(PL.vel.x, PL.vel.z);
  if (PL.onGround && hs > 0.5) {
    PL.bob += dt * hs * 1.9; PL.step += hs * dt;
    if (PL.step > (sprint ? 2.1 : 1.7)) { PL.step = 0; SFX.step(water ? 'water' : ''); if (water) FX.spawn('dust', PL.pos.clone().add(new V3(0, 0.1, 0)), { color: 0xaaddee, size: 0.6, up: 2 }); }
  }
  PL.land = U.damp(PL.land, 0, 6, dt);
  PL.inv = Math.max(0, PL.inv - dt);
  PL.cd = Math.max(0, PL.cd - dt);
  PL.recoil = U.damp(PL.recoil, 0, 10, dt);
  PL.recoilPitch = U.damp(PL.recoilPitch, 0, 7, dt);
  if (PL.bolt > 0) PL.bolt = Math.max(0, PL.bolt - dt);
  if (PL.switchT > 0) PL.switchT = Math.max(0, PL.switchT - dt);
  if (PL.reload > 0) {
    PL.reload -= dt;
    if (PL.reload <= 0) { const a = PL.ammo[PL.weapon], n = Math.min(WPN[PL.weapon].mag - a.mag, a.res); a.mag += n; a.res -= n; }
  }
  if (PL.swing > 0) {
    PL.swing = Math.max(0, PL.swing - dt / WPN.facao.rate);
    if (!PL.swingHit && PL.swing < 0.7) { PL.swingHit = true; meleeHit(); }
  }
  if (IN.fire || IN.lmb) tryFire();
  // veneno
  if (PL.poison > 0) { PL.poisonTick += dt; if (PL.poisonTick > 1.2) { PL.poisonTick = 0; hurtPlayer(1, null); } }
  else PL.poisonTick = 0.6;
  $('poison').style.opacity = PL.poison > 0 ? 0.9 : 0;
  PL.poison = 0;
  // câmera
  const shake = G.shake; G.shake = U.damp(G.shake, 0, 6, dt);
  PL.eyePos(camera.position);
  camera.position.y += Math.abs(Math.cos(PL.bob)) * 0.05 * Math.min(1, hs / 4) * (1 - PL.ads * 0.7) - PL.land * 0.15;
  camera.position.x += Math.cos(PL.yaw) * Math.sin(PL.bob) * 0.03 * Math.min(1, hs / 4);
  camera.rotation.set(PL.pitch + PL.recoilPitch + (Math.random() - .5) * shake * 0.04, PL.yaw + (Math.random() - .5) * shake * 0.04, (Math.random() - .5) * shake * 0.02 - IN.mx * 0.015);
  const fov = U.lerp(sprint ? 78 : 72, PL.weapon === 'facao' ? 72 : WPN[PL.weapon].fov, PL.ads);
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = U.damp(camera.fov, fov, 14, dt); camera.updateProjectionMatrix(); }
  // sol e sombra seguem o jogador
  const ph = World.ph;
  sun.position.set(PL.pos.x + ph.sunPos[0], PL.pos.y + ph.sunPos[1], PL.pos.z + ph.sunPos[2]);
  sun.target.position.set(PL.pos.x, PL.pos.y, PL.pos.z - 12);
  // itens
  for (const it of World.items) {
    if (it.taken) continue;
    const dx = it.x - PL.pos.x, dz = it.z - PL.pos.z;
    if (dx * dx + dz * dz < 2.2 && Math.abs(it.y - PL.pos.y) < 2.2) pickItem(it);
  }
  G.sprinting = sprint;
}

function pickItem(it) {
  if (it.kind === 'saude') { if (PL.energy >= 5) return; PL.energy = 5; HUD.feed('+ ENERGIA CHEIA'); }
  else if (it.kind === 'municao') { PL.ammo.fuzil.res += 10; PL.ammo.revolver.res += 12; HUD.feed('+ MUNIÇÃO'); }
  else if (it.kind === 'vida') { PL.lives = Math.min(9, PL.lives + 1); HUD.feed('+1 VIDA · PATUÁ ABENÇOADO'); HUD.banner('PATUÁ!', 'Uma vida a mais', 1.8); }
  it.taken = true; World.root.remove(it.m); SFX.pickup(it.kind); G.score += 25;
}

function startReload() {
  const w = PL.weapon; if (w === 'facao') return;
  const a = PL.ammo[w];
  if (PL.reload > 0 || a.mag >= WPN[w].mag || a.res <= 0) return;
  PL.reload = WPN[w].reload; SFX.reload(w); PL.adsOn = false;
}
function switchWeapon(w) {
  if (w === PL.weapon || PL.switchT > 0) return;
  if (w !== 'facao') PL.last = w;
  PL.weapon = w; PL.reload = 0; PL.switchT = 0.35; PL.cd = 0.35; PL.adsOn = false;
  SFX.click(SFX.t || 0, 1800, .3);
}

function tryFire() {
  if (G.state !== 'play' || PL.cd > 0 || PL.switchT > 0) return;
  if (PL.weapon === 'facao') { PL.swing = 1; PL.swingHit = false; PL.cd = WPN.facao.rate; SFX.swing(); return; }
  if (PL.reload > 0) return;
  const w = WPN[PL.weapon], a = PL.ammo[PL.weapon];
  if (a.mag <= 0) { SFX.dry(); PL.cd = 0.35; IN.fire = false; IN.lmb = false; startReload(); return; }
  a.mag--; PL.cd = w.rate;
  G.stats.shots++;
  const hs = Math.hypot(PL.vel.x, PL.vel.z);
  const spread = U.lerp(w.hip, w.ads, PL.ads) + hs * 0.006 * (1 - PL.ads * 0.7) + (PL.onGround ? 0 : 0.05);
  const dir = forwardVec(); dir.x += (Math.random() - .5) * spread * 2; dir.y += (Math.random() - .5) * spread * 2; dir.z += (Math.random() - .5) * spread * 2; dir.normalize();
  const o = camera.position.clone();
  shootRay(o, dir, w.dmg);
  SFX.shot(w.snd, 0);
  PL.recoil = 1; PL.recoilPitch += w.kick * (1 - PL.ads * 0.4); G.shake = Math.max(G.shake, PL.weapon === 'fuzil' ? 0.5 : 0.3);
  FX.vmFlash.visible = true; FX.vmFlashT = 0.05; FX.vmFlash.material.rotation = Math.random() * 6;
  flashLight.position.copy(o).addScaledVector(dir, 1.2); flashLight.intensity = 40; flashLight.distance = 16;
  if (PL.weapon === 'fuzil') { PL.bolt = 0.6; SFX.bolt(); IN.fire = IN.fire && !IN_TAP_ONLY; }
  if (PL.weapon === 'fuzil' && PL.ads > 0.5) PL.cd = w.rate + 0.1;
  if (a.mag === 0 && a.res > 0) setTimeout(() => { if (PL.ammo[PL.weapon] === a && a.mag === 0) startReload(); }, PL.weapon === 'fuzil' ? 650 : 250);
  AI.alert(PL.pos, 60);
}
const IN_TAP_ONLY = false;

function raySphere(o, d, c, r) {
  const ox = o.x - c.x, oy = o.y - c.y, oz = o.z - c.z;
  const b = ox * d.x + oy * d.y + oz * d.z, cc = ox * ox + oy * oy + oz * oz - r * r, h = b * b - cc;
  if (h < 0) return -1; const t = -b - Math.sqrt(h); return t > 0 ? t : -1;
}

function shootRay(o, d, dmg) {
  let best = 260, hit = null;
  const tmp = new V3();
  for (const e of AI.list) {
    if (!e.alive) continue;
    const ep = e.pos; if (ep.distanceToSquared(o) > 260 * 260) continue;
    for (const s of AI.spheres(e)) {
      const t = raySphere(o, d, s.c, s.r);
      if (t > 0 && t < best) { best = t; hit = { e, part: s.part, t }; }
    }
  }
  for (const a of World.animals) {
    if (!a.alive) continue;
    tmp.copy(a.m.position); tmp.y += a.m.userData.h * 0.62;
    const t = raySphere(o, d, tmp, a.m.userData.r);
    if (t > 0 && t < best) { best = t; hit = { animal: a, t }; }
  }
  for (const p of AI.proj) {
    if (p.kind !== 'dinamite') continue;
    const t = raySphere(o, d, p.pos, 0.55);
    if (t > 0 && t < best) { best = t; hit = { proj: p, t }; }
  }
  const end = o.clone().addScaledVector(d, hit ? best : 120);
  const blk = World.blocked(o, end);
  if (blk) {
    FX.burst('dust', blk, 5, { size: 0.35, spread: 2, up: 2, life: 0.7 });
    FX.burst('spark', blk, 3, { size: 0.12, spread: 5, up: 3, life: 0.2 });
    if (blk.distanceTo(o) < 40) SFX.ricochet();
    return;
  }
  if (!hit) { FX.burst('dust', end, 3, { size: 0.3, life: 0.5 }); return; }
  const hp = o.clone().addScaledVector(d, hit.t);
  if (hit.e) {
    G.stats.hits++;
    AI.damage(hit.e, dmg * (hit.part === 'head' ? 2.2 : hit.part === 'legs' ? 0.75 : 1), hit.part === 'head', d, hp, false);
  } else if (hit.animal) {
    const a = hit.animal; a.flee = 5;
    FX.burst('dust', hp, 4, { size: 0.3 });
    if (a.kind === 'boi') SFX.moo(5); else SFX.bleat(5);
    G.score = Math.max(0, G.score - 50); HUD.feed('Ô rapaz! Não atire na criação! −50', true);
  } else if (hit.proj) { AI.explode(hit.proj); }
}

function meleeHit() {
  const f = forwardVec(); f.y = 0; f.normalize();
  const eye = PL.eyePos();
  let did = false;
  for (const e of AI.list) {
    if (!e.alive) continue;
    const d = new V3(e.pos.x - PL.pos.x, 0, e.pos.z - PL.pos.z), dist = d.length();
    if (dist < WPN.facao.range + 0.4 * e.c.scale && d.normalize().dot(f) > 0.5) {
      AI.damage(e, WPN.facao.dmg * (e.boss ? 1.4 : 1), false, f, eye.clone().addScaledVector(f, dist), true); did = true;
    }
  }
  for (const c of World.cuttables) {
    if (c.dead) continue;
    const d = new V3(c.x - PL.pos.x, 0, c.z - PL.pos.z), dist = d.length();
    if (dist < 2.2 + c.r && d.normalize().dot(f) > 0.35) {
      c.dead = true; did = true;
      const m = new THREE.Matrix4(); c.im.getMatrixAt(c.i, m);
      const p = new V3(), q = new THREE.Quaternion(), s = new V3(); m.decompose(p, q, s); s.multiplyScalar(0.001); m.compose(p, q, s); c.im.setMatrixAt(c.i, m); c.im.instanceMatrix.needsUpdate = true;
      FX.burst('leaf', new V3(c.x, c.y + 1, c.z), 16, { size: 0.25, spread: 4, up: 3, grav: 4, life: 1.4, grow: 0 });
      FX.burst('dust', new V3(c.x, c.y + 0.5, c.z), 5, { size: 0.8, life: 1 });
      SFX.cut(); G.score += 10; G.stats.cuts++;
    }
  }
  for (const a of World.animals) {
    if (!a.alive) continue;
    if (a.m.position.distanceTo(PL.pos) < 2.4) { a.flee = 5; G.score = Math.max(0, G.score - 50); HUD.feed('Ô rapaz! Deixe a criação em paz! −50', true); did = true; }
  }
  if (did) G.shake = Math.max(G.shake, 0.3);
}

function hurtPlayer(n, from) {
  if (PL.inv > 0 || G.state !== 'play') return;
  PL.energy -= n;
  SFX.hurt(); G.shake = Math.max(G.shake, 0.8);
  HUD.hurt(from);
  try { if (navigator.vibrate) navigator.vibrate(60); } catch (e) { }
  if (PL.energy <= 0) loseLife();
}
function loseLife() {
  PL.lives--;
  if (PL.lives <= 0) { PL.energy = 0; gameOver(); return; }
  PL.energy = 5; PL.inv = 3; G.slow = 1.2;
  HUD.banner('VOCÊ CAIU!', PL.lives === 1 ? 'Última vida! Cuidado, soldado.' : `Restam ${PL.lives} vidas`, 2.2);
  for (const e of AI.list) if (e.alive && !e.boss) { const d = e.pos.clone().sub(PL.pos); d.y = 0; if (d.length() < 8) e.pos.addScaledVector(d.normalize(), 6); }
}

// Animação da arma em primeira pessoa
function updateViewModel(dt) {
  for (const k in VM) VM[k].visible = (k === PL.weapon);
  const w = VM[PL.weapon], u = w.userData;
  const hs = Math.hypot(PL.vel.x, PL.vel.z), mv = Math.min(1, hs / 4);
  const base = PL.weapon === 'facao' ? u.hip : u.hip.clone().lerp(u.ads, PL.ads);
  const bobA = (1 - PL.ads * 0.85) * mv;
  let x = base.x + Math.sin(PL.bob) * 0.012 * bobA, y = base.y - Math.abs(Math.cos(PL.bob)) * 0.014 * bobA, z = base.z;
  let rx = 0, ry = 0, rz = 0;
  PL.lookDX = U.damp(PL.lookDX, 0, 8, dt); PL.lookDY = U.damp(PL.lookDY, 0, 8, dt);
  x -= U.clamp(PL.lookDX, -1, 1) * 0.02 * (1 - PL.ads * 0.8); y += U.clamp(PL.lookDY, -1, 1) * 0.015 * (1 - PL.ads * 0.8);
  z += PL.recoil * 0.07; rx += PL.recoil * 0.18;
  y -= PL.land * 0.05;
  if (G.sprinting) { x += 0.04; y -= 0.05; ry += 0.6; rx -= 0.15; }
  if (PL.reload > 0 && PL.weapon !== 'facao') { const r = 1 - PL.reload / WPN[PL.weapon].reload, s = Math.sin(Math.PI * r); rz += s * 0.7; rx += s * 0.3; y -= s * 0.1; if (PL.weapon === 'revolver') u.cyl.rotation.y += dt * 8 * s; }
  if (PL.switchT > 0) y -= PL.switchT * 0.6;
  if (PL.crouch > 0.5) rz += 0.05;
  if (PL.weapon === 'fuzil') { // ferrolho
    const b = PL.bolt, bg = u.bolt;
    if (b > 0 && b < 0.5) { const t = 1 - b / 0.5; const up = Math.sin(Math.min(1, t * 2) * Math.PI / 2) * (t < 0.75 ? 1 : (1 - t) * 4); bg.rotation.z = up * 1.2; bg.position.z = 0.08 + Math.sin(t * Math.PI) * 0.08; rz -= Math.sin(t * Math.PI) * 0.12; }
    else { bg.rotation.z = 0; bg.position.z = 0.08; }
  }
  if (PL.weapon === 'facao') {
    const s = PL.swing; // 1 -> 0
    if (s > 0) { const t = 1 - s; const a = t < 0.3 ? t / 0.3 : 1 - (t - 0.3) / 0.7; rx += -0.6 * a + (t > 0.3 ? 1.3 * (1 - a) * 0.6 : 0); rz += U.lerp(0.6, -1.1, Math.min(1, t * 1.6)); ry += U.lerp(-0.4, 0.5, Math.min(1, t * 1.6)); x += U.lerp(0.06, -0.2, Math.min(1, t * 1.6)); y += 0.05 * a; }
    else { rx += 0.15; rz += 0.25; }
  }
  w.position.set(x, y, z); w.rotation.set(rx, ry, rz);
  if (FX.vmFlash.visible && u.muzzle) { u.muzzle.getWorldPosition(FX.vmFlash.position); FX.vmFlash.scale.setScalar(PL.weapon === 'fuzil' ? 0.35 : 0.25); }
}
