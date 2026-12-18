// Cangaceiros, chefões e projéteis
'use strict';
const AI = {
  list: [], proj: [], clouds: [], rings: [], boss: null, barkCd: 0,
  clear() {
    for (const e of this.list) scene.remove(e.c.root);
    for (const p of this.proj) scene.remove(p.m);
    for (const c of this.clouds) { } for (const r of this.rings) scene.remove(r.m);
    this.list = []; this.proj = []; this.clouds = []; this.rings = []; this.boss = null;
  },
  alive() { return this.list.filter(e => e.alive && !e.boss).length; },
  spheres(e) {
    const P = e.c.P, s = e.c.scale, out = e._sph || (e._sph = [{ part: 'head', c: new V3() }, { part: 'body', c: new V3() }, { part: 'legs', c: new V3() }]);
    P.head.localToWorld(out[0].c.set(0, P.headY, 0)); out[0].r = P.headR * s * 1.25;
    P.torso.localToWorld(out[1].c.set(0, 0.28, e.c.P.torso.children.length && e.opts.barriga ? 0.08 : 0)); out[1].r = (e.opts.barriga ? 0.45 : 0.33) * s;
    P.hips.localToWorld(out[2].c.set(0, -0.45, 0)); out[2].r = 0.3 * s;
    return out;
  },
  spawn(type, x, z, bossDef) {
    const ph = World.ph;
    const opts = bossDef ? Object.assign({}, bossDef.opts, { escala: bossDef.escala }) : { arma: type === 'punhal' ? 'punhal' : 'fuzil' };
    if (!bossDef && type === 'dinamite') opts.lenco = 0xc87a1a;
    const c = MDL.cangaceiro(opts);
    const y = World.groundY(x, z);
    const e = {
      c, type, opts, pos: new V3(x, y, z), yaw: Math.atan2(PL.pos.x - x, PL.pos.z - z), alive: true,
      hp: bossDef ? bossDef.hp : ph.hp + (type === 'punhal' ? -1 : 0), maxHp: bossDef ? bossDef.hp : ph.hp,
      state: 'move', t: U.rr(0.5, 1.5), goal: null, aim: 0, crouch: 0, walk: 0, wph: Math.random() * 6, recoil: 0, slash: 0, throwL: 0,
      flinch: 0, shootCd: U.rr(1, 2.5), special: U.rr(5, 8), cycles: 0, dieT: 0, alerted: false, zig: Math.random() * 6, lean: 0,
      boss: bossDef ? bossDef.id : null, stage: 1
    };
    scene.add(c.root); c.root.position.copy(e.pos);
    this.list.push(e);
    if (bossDef) this.boss = e;
    return e;
  },
  spawnAhead(type) {
    let x, z;
    if (Math.random() < 0.25) { x = (Math.random() < .5 ? -1 : 1) * U.rr(20, 26); z = PL.pos.z - U.rr(4, 22); }
    else { x = U.rr(-22, 22); z = PL.pos.z - U.rr(34, 58); }
    z = Math.max(z, -World.L + 20);
    // não nascer dentro de pedra
    for (let k = 0; k < 6; k++) { if (!World.near(z, 2).some(c => c.solid && World.inside(c, x, World.h(x, z) + 0.5, z, 0.5))) break; x += U.rr(-3, 3); z -= 2; }
    return this.spawn(type, x, z);
  },
  bark(e) {
    if (this.barkCd > 0 || DLG.cur) return;
    this.barkCd = U.rr(7, 13);
    const t = U.pick(BARKS);
    HUD.say('Cangaceiro', t);
    VOZ.say(t, U.rr(0.75, 1.15), 1.15);
  },
  alert(pos, r) { for (const e of this.list) if (e.alive && e.pos.distanceTo(pos) < r) { if (!e.alerted && Math.random() < 0.3) this.bark(e); e.alerted = true; if (e.boss === 'urea') e.t = Math.min(e.t, 0.2); } },
  findCover(e) {
    const best = [];
    const cand = World.near(PL.pos.z - 18, 26);
    for (const c of cand) {
      if (!c.rock || c.dead) continue;
      const gy = World.h(c.x, c.z), hgt = c.top - gy;
      if (hgt < 0.9 || hgt > 3 || c.r > 3.2) continue;
      const dx = c.x - PL.pos.x, dz = c.z - PL.pos.z, d = Math.hypot(dx, dz);
      if (d < 10 || d > 38 || dz > 4) continue;
      best.push({ c, d: d + Math.random() * 10 + c.x * 0 });
    }
    if (best.length) {
      best.sort((a, b) => a.d - b.d);
      const pick = best[Math.floor(Math.random() * Math.min(4, best.length))].c;
      const dx = pick.x - PL.pos.x, dz = pick.z - PL.pos.z, d = Math.hypot(dx, dz);
      return { x: pick.x + dx / d * (pick.r + 0.7), z: pick.z + dz / d * (pick.r + 0.7), cover: true };
    }
    const a = Math.random() * Math.PI - Math.PI, d = U.rr(14, 28);
    return { x: U.clamp(PL.pos.x + Math.sin(a) * d * 0.7, -24, 24), z: PL.pos.z - Math.abs(Math.cos(a)) * d - 6, cover: false };
  },
  muzzle(e) { const v = new V3(); if (e.c.P.muzzle) e.c.P.muzzle.getWorldPosition(v); else e.c.P.head.localToWorld(v.set(0, e.c.P.headY, 0.2)); return v; },
  // Tiro do cangaceiro contra o jogador
  shoot(e, kind) {
    const m = this.muzzle(e), eye = PL.eyePos(), chest = PL.pos.clone(); chest.y += PL.eye * 0.7;
    const dist = m.distanceTo(eye);
    const blkEye = World.blocked(m, eye, false), blkChest = World.blocked(m, chest, false);
    SFX.shot(kind || 'fuzil', dist);
    FX.flash(m, kind === 'bacamarte' ? 1.6 : 0.9);
    e.recoil = 1;
    if (blkEye && blkChest) { // a pedra segurou o tiro
      const p = blkEye; FX.burst('dust', p, 5, { size: 0.4, spread: 2, up: 2 }); FX.burst('spark', p, 2, { size: .12, spread: 4 });
      FX.tracer(m, p); if (p.distanceTo(eye) < 6) SFX.ricochet();
      return;
    }
    const hs = Math.hypot(PL.vel.x, PL.vel.z);
    let p = 0.62 - dist * 0.0095 + World.idx * 0.035;
    if (hs > 3) p *= 0.6; else if (hs > 1) p *= 0.8;
    if (!PL.onGround) p *= 0.6;
    if (PL.crouch > 0.5) p *= 0.75;
    if (e.boss) p += 0.12;
    if (kind === 'bacamarte') p = dist < 10 ? 0.85 : dist < 20 ? 0.45 : 0.12;
    p = U.clamp(p, 0.06, 0.9);
    const target = (blkEye ? chest : eye).clone();
    if (Math.random() < p) {
      FX.tracer(m, target.clone().add(new V3(0, -0.3, 0)));
      hurtPlayer(kind === 'bacamarte' && dist < 7 ? 2 : 1, e.pos);
    } else {
      const miss = target.clone().add(new V3(U.rr(-1.5, 1.5), U.rr(-1, 1.2), U.rr(-1.5, 1.5)));
      const end = m.clone().add(miss.sub(m).multiplyScalar(1.6));
      FX.tracer(m, end);
      if (dist < 45) SFX.whiz();
      const gp = new V3(PL.pos.x + U.rr(-2.5, 2.5), 0, PL.pos.z + U.rr(-2.5, 2.5)); gp.y = World.h(gp.x, gp.z);
      FX.burst('dust', gp, 4, { size: 0.35, up: 2 });
    }
  },
  throwProj(e, kind, target, T) {
    const start = e.c.P.head.localToWorld(new V3(0.2, e.c.P.headY + 0.2, 0));
    T = T || 1.1;
    const g = kind === 'faca' ? 2 : 14;
    const vel = new V3((target.x - start.x) / T, (target.y - start.y) / T + 0.5 * g * T, (target.z - start.z) / T);
    const m = kind === 'dinamite' ? MDL.dinamite() : kind === 'cabaca' ? MDL.cabaca() : MDL.punhal(0.28);
    m.position.copy(start); scene.add(m);
    this.proj.push({ kind, m, pos: start, vel, g, t: 0, fuse: kind === 'dinamite' ? 2.3 : 99, landed: false, owner: e });
    e.throwL = 1;
    if (kind === 'dinamite') SFX.fuse(); else SFX.swing();
  },
  explode(p) {
    if (p.dead) return; p.dead = true; scene.remove(p.m);
    FX.explosion(p.pos);
    const dist = p.pos.distanceTo(PL.pos);
    SFX.explosion(dist);
    G.shake = Math.max(G.shake, U.clamp(1.5 - dist / 20, 0, 1.5));
    if (dist < 4.8 && !World.blocked(p.pos.clone().add(new V3(0, 0.6, 0)), PL.eyePos())) hurtPlayer(dist < 2.6 ? 2 : 1, p.pos);
    for (const e of this.list) if (e.alive && e.pos.distanceTo(p.pos) < 4.5) this.damage(e, e.boss ? 4 : 8, false, e.pos.clone().sub(p.pos).normalize(), e.pos.clone().add(new V3(0, 1, 0)), false, true);
    for (const a of World.animals) if (a.m.position.distanceTo(p.pos) < 10) a.flee = 6;
  },
  damage(e, dmg, head, dir, at, melee, blast) {
    if (!e.alive) return;
    e.hp -= dmg; e.flinch = 0.25; e.alerted = true;
    FX.burst('blood', at, head ? 7 : 4, { size: 0.22, spread: 2, up: 1.5, grav: 6, life: 0.6 });
    HUD.hit(head);
    const d = e.pos.distanceTo(PL.pos);
    if (e.boss) HUD.boss(e.hp / e.maxHp);
    if (e.hp <= 0) {
      e.alive = false; e.dieT = 0; e.fall = dir.clone(); e.fall.y = 0; e.fall.normalize();
      SFX.enemyDie(d, !!e.boss);
      if (head || blast) { // chapéu voa
        const hat = e.c.P.hat; scene.attach(hat);
        FX.debris.push({ o: hat, vel: new V3(dir.x * 4, 4 + Math.random() * 2, dir.z * 4), spin: new V3(U.rr(-8, 8), 0, U.rr(-8, 8)), t: 8 });
      }
      if (e.boss) { bossDefeated(e); return; }
      G.kills++; G.combo = G.comboT > 0 ? G.combo + 1 : 1; G.comboT = 4;
      let pts = 100 + (head ? 50 : 0) + (melee ? 75 : 0);
      pts *= Math.min(4, G.combo);
      G.score += pts; if (head) G.stats.heads++; if (melee) G.stats.melee++;
      HUD.feed((head ? 'TIRO NA CABEÇA! ' : melee ? 'NO FACÃO! ' : '') + '+' + pts + (G.combo > 1 ? `  (x${Math.min(4, G.combo)})` : ''));
      const r = Math.random();
      if (r < 0.32) World.spawnItem('municao', e.pos.x, e.pos.z);
      else if (r < 0.42) World.spawnItem('saude', e.pos.x, e.pos.z);
    } else {
      SFX.enemyHurt(d);
      if (!e.boss && e.state === 'cover') { e.state = 'aim'; e.t = 0.6; }
    }
  },
  // ---------- atualização ----------
  update(dt) {
    this.barkCd -= dt;
    const pp = PL.pos;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i];
      if (!e.alive) {
        e.dieT += dt;
        const k = Math.min(1, e.dieT * 2.2);
        e.c.body.rotation.x = -k * k * Math.PI / 2 * 0.95;
        e.c.root.rotation.y = Math.atan2(-e.fall.x, -e.fall.z) + Math.PI;
        if (e.dieT > 6) e.c.root.position.y -= dt * 0.4;
        if (e.dieT > 9) { scene.remove(e.c.root); this.list.splice(i, 1); }
        continue;
      }
      const dx = pp.x - e.pos.x, dz = pp.z - e.pos.z, dist = Math.hypot(dx, dz);
      const toYaw = Math.atan2(dx, dz);
      let move = null, speed = 0, faceP = true;
      e.t -= dt; e.shootCd -= dt; e.special -= dt; e.flinch = Math.max(0, e.flinch - dt);
      e.recoil = U.damp(e.recoil, 0, 8, dt); e.throwL = U.damp(e.throwL, 0, 5, dt);
      if (dist > 90 && !e.boss) { e.pos.z = pp.z - 50; e.pos.x = U.rr(-20, 20); }
      const type = e.boss === 'risca' ? 'risca' : e.boss === 'jega' ? 'jega' : e.boss === 'moi' ? 'moi' : e.type;
      if (type === 'fuzil' || type === 'dinamite' || type === 'moi') {
        if (type === 'moi') { const h = this.bossCharge(e, dt, dist, dx, dz); if (h === 'move') { this.finishMove(e, dt, e.chargeDir, e.chargeSpeed, false); continue; } if (h === 'done') continue; }
        if (e.state === 'move') {
          if (!e.goal) e.goal = this.findCover(e);
          const gx = e.goal.x - e.pos.x, gz = e.goal.z - e.pos.z, gd = Math.hypot(gx, gz);
          e.crouch = U.damp(e.crouch, 0, 8, dt); e.aim = U.damp(e.aim, 0, 6, dt);
          if (gd < 0.8 || e.t < -8) { e.state = e.goal.cover ? 'cover' : 'aim'; e.t = e.goal.cover ? U.rr(0.6, 1.6) : 0.9; }
          else { move = new V3(gx / gd, 0, gz / gd); speed = type === 'moi' ? 3.2 : 3.4; faceP = dist < 20; }
        } else if (e.state === 'cover') {
          e.crouch = U.damp(e.crouch, 1, 8, dt); e.aim = U.damp(e.aim, 0.3, 6, dt);
          if (e.t <= 0) { e.state = 'aim'; e.t = U.rr(0.65, 1.0) - World.idx * 0.06; }
        } else if (e.state === 'aim') {
          e.crouch = U.damp(e.crouch, 0, 9, dt); e.aim = U.damp(e.aim, 1, 9, dt);
          if (e.t <= 0) {
            if (type === 'dinamite' && dist < 32 && dist > 6) {
              const lead = pp.clone().addScaledVector(PL.vel, 0.6); lead.y = World.h(lead.x, lead.z) + 0.2;
              this.throwProj(e, 'dinamite', lead, 1.15);
            } else this.shoot(e, type === 'moi' ? 'bacamarte' : 'fuzil');
            e.cycles++;
            if (e.goal && e.goal.cover) { e.state = 'cover'; e.t = U.rr(1.4, 3.2) - World.idx * 0.15; }
            else { e.state = 'aim'; e.t = U.rr(1.2, 2.2); }
            const flanked = e.goal && e.goal.cover && Math.hypot(e.goal.x - pp.x, e.goal.z - pp.z) < 6;
            if (e.cycles > U.rr(2, 4) || dist > 42 || flanked || (dist < 6 && type !== 'moi')) { e.state = 'move'; e.goal = null; e.cycles = 0; e.t = 0; }
          }
        }
        if (e.boss === 'urea' && e.special <= 0 && dist < 34) { e.special = U.rr(5, 7); const lead = pp.clone().addScaledVector(PL.vel, 0.6); lead.y = World.h(lead.x, lead.z) + 0.2; this.throwProj(e, 'dinamite', lead, 1.15); }
        if (e.boss === 'tripa' && e.special <= 0 && dist < 30) { e.special = U.rr(4.5, 6.5); const lead = pp.clone().addScaledVector(PL.vel, 0.5); lead.y = World.h(lead.x, lead.z) + 0.2; this.throwProj(e, 'cabaca', lead, 1.1); }
        if (e.boss && Math.random() < dt * 0.15 && this.alive() < (World.idx >= 2 ? 2 : 1)) this.spawnAhead(U.pick(World.ph.inimigos));
      } else if (type === 'punhal') {
        e.crouch = 0; e.aim = 0;
        if (e.state === 'slash') {
          e.slash = Math.min(1, e.slash + dt / 0.35); speed = 0;
          if (e.t <= 0) { if (dist < 2.4) hurtPlayer(1, e.pos); SFX.swing(); e.state = 'rush'; e.t = 0.9; e.slash = 0; }
        } else {
          e.slash = U.damp(e.slash, 0, 6, dt);
          if (dist < 1.9 && e.t <= 0) { e.state = 'slash'; e.t = 0.35; }
          else {
            e.zig += dt * 2.5;
            const side = dist > 6 ? Math.sin(e.zig) * 0.6 : 0;
            move = new V3(dx / dist + side * dz / dist, 0, dz / dist - side * dx / dist).normalize(); speed = 5 + World.idx * 0.3;
            if (dist < 1.4) speed = 0;
          }
        }
      } else if (type === 'risca') this.bossRisca(e, dt, dist, dx, dz, (m, s) => { move = m; speed = s; });
      else if (type === 'jega') this.bossJega(e, dt, dist, dx, dz, (m, s) => { move = m; speed = s; });
      if (e.flinch > 0) speed *= 0.3;
      this.finishMove(e, dt, move, speed, faceP, toYaw);
    }
    this.updateProj(dt);
  },
  finishMove(e, dt, move, speed, faceP, toYaw) {
    if (move && speed > 0) {
      e.pos.x += move.x * speed * dt; e.pos.z += move.z * speed * dt;
      for (const o of this.list) { if (o === e || !o.alive) continue; const ox = e.pos.x - o.pos.x, oz = e.pos.z - o.pos.z, d = Math.hypot(ox, oz); if (d < 1.1 && d > 0.01) { e.pos.x += ox / d * (1.1 - d) * 0.5; e.pos.z += oz / d * (1.1 - d) * 0.5; } }
      World.collide(e.pos, 0.4 * e.c.scale, e.pos.y);
      e.walk = U.damp(e.walk, Math.min(1, speed / 3.5), 8, dt); e.wph += dt * speed * 2.6;
    } else e.walk = U.damp(e.walk, 0, 8, dt);
    e.pos.y = World.groundY(e.pos.x, e.pos.z);
    const ty = (faceP || !move) ? (toYaw != null ? toYaw : Math.atan2(PL.pos.x - e.pos.x, PL.pos.z - e.pos.z)) : Math.atan2(move.x, move.z);
    let dy = ty - e.yaw; while (dy > Math.PI) dy -= 6.283; while (dy < -Math.PI) dy += 6.283;
    e.yaw += dy * Math.min(1, dt * 8);
    e.c.root.position.copy(e.pos); e.c.root.rotation.y = e.yaw;
    MDL.pose(e.c, { walk: e.walk, phase: e.wph, aim: e.aim, crouch: e.crouch, recoil: e.recoil, slash: e.slash, throwL: e.throwL, lean: e.flinch * -1.2 + (e.lean || 0) });
    if (e.c.P.ember) { e.c.P.ember.scale.setScalar(0.8 + Math.random() * 0.5); if (Math.random() < dt * 4) FX.spawn('smoke', e.c.P.ember.getWorldPosition(new V3()), { size: 0.25, up: 1.2, spread: .3, life: 1.6, grow: 3, color: 0xdddddd }); }
  },
  // Mói de Chifre: carga de boi brabo
  bossCharge(e, dt, dist, dx, dz) {
    if (e.state === 'charge-tell') {
      e.aim = 0; e.crouch = 0.3; e.lean = 0.5;
      if (Math.random() < dt * 20) FX.spawn('dust', e.pos.clone().add(new V3(U.rr(-.5, .5), 0.1, U.rr(-.5, .5))), { size: 0.6 });
      if (e.t <= 0) { e.state = 'charge'; e.t = 2.2; e.chargeDir = new V3(dx / dist, 0, dz / dist); e.chargeSpeed = 10; SFX.moo(4); }
      this.finishMove(e, dt, null, 0, true);
      return 'done';
    }
    if (e.state === 'charge') {
      e.lean = 0.45; e.aim = 0; e.crouch = 0;
      if (Math.random() < dt * 25) FX.spawn('dust', e.pos.clone().add(new V3(0, 0.2, 0)), { size: 0.9, life: 1 });
      if (dist < 1.8 * e.c.scale) { hurtPlayer(2, e.pos); PL.vel.addScaledVector(e.chargeDir, 9); PL.vel.y = 4; PL.onGround = false; e.state = 'move'; e.goal = null; e.lean = 0; e.special = U.rr(8, 11); return false; }
      if (e.t <= 0) { e.state = 'move'; e.goal = null; e.lean = 0; e.special = U.rr(8, 11); return false; }
      const moved = e.pos.clone(); moved.addScaledVector(e.chargeDir, e.chargeSpeed * dt);
      const tmp = moved.clone(); World.collide(tmp, 0.5, tmp.y);
      if (tmp.distanceTo(moved) > 0.05) { // bateu na pedra: fica tonto
        e.state = 'stun'; e.t = 1.8; G.shake = Math.max(G.shake, 0.4); SFX.thud(); HUD.feed('Ele bateu na pedra! Agora!'); e.lean = 0; return false;
      }
      return 'move';
    }
    if (e.state === 'stun') {
      e.aim = 0; e.crouch = 0; e.lean = Math.sin(e.t * 10) * 0.2;
      if (e.t <= 0) { e.state = 'move'; e.goal = null; e.special = U.rr(8, 11); e.lean = 0; }
      this.finishMove(e, dt, null, 0, false); return 'done';
    }
    if (e.special <= 0 && dist < 30 && dist > 5) { e.state = 'charge-tell'; e.t = 0.9; SFX.voice(SFX.t, 120, 70, 0.6, 450, 0.6); HUD.feed('Ele vai partir pra cima!', true); return 'done'; }
    return false;
  },
  // Risca Faca: rodeia e arremessa facas
  bossRisca(e, dt, dist, dx, dz, out) {
    e.aim = 0; e.crouch = 0;
    if (!e.dir) e.dir = 1;
    if (e.state === 'slash') { e.slash = Math.min(1, e.slash + dt / 0.3); if (e.t <= 0) { if (dist < 2.6) hurtPlayer(1, e.pos); e.state = 'circle'; e.slash = 0; } out(null, 0); return; }
    e.slash = U.damp(e.slash, 0, 6, dt);
    if (dist < 2.2) { e.state = 'slash'; e.t = 0.3; out(null, 0); return; }
    if (e.dash > 0) { e.dash -= dt; out(new V3(-dz / dist * e.dir, 0, dx / dist * e.dir), 13); if (Math.random() < dt * 30) FX.spawn('dust', e.pos.clone().add(new V3(0, .3, 0)), { size: .7 }); return; }
    if (e.special <= 0) { e.special = U.rr(4, 6); e.dash = 0.45; e.dir *= -1; return; }
    const want = e.hp / e.maxHp < 0.4 ? 8 : 11;
    const radial = (dist - want) * 0.5;
    const m = new V3(dx / dist * radial - dz / dist * e.dir, 0, dz / dist * radial + dx / dist * e.dir).normalize();
    if (Math.random() < dt * 0.3) e.dir *= -1;
    if (e.shootCd <= 0) {
      e.shootCd = e.hp / e.maxHp < 0.4 ? 1.2 : 1.8;
      const tt = dist / 22, lead = PL.eyePos().addScaledVector(PL.vel, tt); lead.y -= 0.35;
      this.throwProj(e, 'faca', lead, Math.max(0.2, tt));
      if (e.hp / e.maxHp < 0.4) setTimeout(() => { if (e.alive) { const l2 = PL.eyePos(); l2.y -= .35; this.throwProj(e, 'faca', l2, Math.max(0.2, dist / 22)); } }, 250);
    }
    if (Math.random() < dt * 0.12 && this.alive() < 2) this.spawnAhead('punhal');
    out(m, 5.5);
  },
  // Jega Prenha: três estágios
  bossJega(e, dt, dist, dx, dz, out) {
    const f = e.hp / e.maxHp;
    if (f < 0.6 && e.stage === 1) { e.stage = 2; HUD.banner('JEGA PRENHA ENFURECEU!', 'Quando ele bater o punhal no chão, PULE!', 2.5); VOZ.say('Agora tu me deixou zangado, macaco!', 0.6, 0.95); e.special = 1.5; }
    if (f < 0.25 && e.stage === 2) { e.stage = 3; HUD.banner('ÚLTIMO FÔLEGO!', 'Chuva de dinamite!', 2); VOZ.say('Bando! Acaba com esse macaco!', 0.6, 1); for (let i = 0; i < 2; i++) this.spawnAhead('fuzil'); }
    e.aim = 0; e.crouch = 0;
    if (e.state === 'tell') { e.slash = Math.min(1, e.slash + dt * 2); out(null, 0); if (e.t <= 0) { e.state = 'run'; e.t = 2.2; e.runDir = new V3(dx / dist, 0, dz / dist); } return; }
    if (e.state === 'run') {
      if (Math.random() < dt * 25) FX.spawn('dust', e.pos.clone().add(new V3(0, .2, 0)), { size: 1 });
      if (dist < 2.6 || e.t <= 0) { e.state = 'slam'; e.t = 0.45; if (dist < 2.8) hurtPlayer(1, e.pos); }
      out(e.runDir, e.stage === 3 ? 11 : 9.5); return;
    }
    if (e.state === 'slam') {
      e.slash = U.damp(e.slash, 0, 10, dt); out(null, 0);
      if (e.t <= 0) { this.slam(e); e.state = 'walk'; e.special = e.stage === 3 ? U.rr(4, 6) : U.rr(6, 8); }
      return;
    }
    e.slash = U.damp(e.slash, 0, 6, dt);
    if (e.stage >= 2 && e.special <= 0 && dist < 32) { e.state = 'tell'; e.t = 0.8; e.slash = 0; SFX.voice(SFX.t, 110, 60, 0.8, 420, 0.7); return out(null, 0); }
    if (e.shootCd <= 0 && dist < 34) {
      e.shootCd = e.stage === 3 ? 2.2 : e.stage === 2 ? 4.5 : 3.2;
      const n = e.stage === 3 ? 3 : 1;
      for (let i = 0; i < n; i++) { const l = PL.pos.clone().addScaledVector(PL.vel, 0.6).add(new V3(i ? U.rr(-4, 4) : 0, 0, i ? U.rr(-4, 4) : 0)); l.y = World.h(l.x, l.z) + 0.2; this.throwProj(e, 'dinamite', l, 1.2 + i * 0.15); }
    }
    if (e.stage === 1 && e.special <= 0) { e.special = 18; if (this.alive() < 3) { HUD.say('Jega Prenha', 'Bando! Pega ele!'); VOZ.say('Bando! Pega ele!', 0.6, 1); this.spawnAhead('fuzil'); this.spawnAhead('punhal'); } }
    const want = 16, radial = (dist - want) * 0.4;
    out(new V3(dx / dist * radial + (-dz / dist) * 0.4, 0, dz / dist * radial + (dx / dist) * 0.4).normalize(), 2.4);
  },
  slam(e) {
    SFX.explosion(e.pos.distanceTo(PL.pos) * 0.6); G.shake = 1.2;
    FX.burst('dust', e.pos.clone().add(new V3(0, .3, 0)), 20, { size: 1.5, spread: 10, up: 1.5, life: 1.2 });
    const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.copy(e.pos).y += 0.25; scene.add(m);
    this.rings.push({ m, r: 1, c: e.pos.clone(), hit: false });
  },
  updateProj(dt) {
    for (let i = this.proj.length - 1; i >= 0; i--) {
      const p = this.proj[i];
      if (p.dead) { this.proj.splice(i, 1); continue; }
      p.t += dt; p.fuse -= dt;
      if (!p.landed) {
        p.vel.y -= p.g * dt; p.pos.addScaledVector(p.vel, dt);
        if (p.kind === 'faca') { p.m.rotation.set(-Math.PI / 2, Math.atan2(p.vel.x, p.vel.z), 0); p.m.rotateX(p.t * -25); }
        else { p.m.rotation.x += dt * 8; p.m.rotation.z += dt * 5; }
        const gy = World.h(p.pos.x, p.pos.z);
        const inRock = World.near(p.pos.z, 2).some(c => c.solid && c.los && World.inside(c, p.pos.x, p.pos.y, p.pos.z));
        if (p.kind === 'faca') {
          const ce = PL.pos.clone(); ce.y = U.clamp(p.pos.y, PL.pos.y + 0.3, PL.pos.y + PL.eye);
          if (p.pos.distanceTo(ce) < 0.55) { hurtPlayer(1, p.owner.pos); p.dead = true; scene.remove(p.m); continue; }
          if (inRock || p.pos.y < gy || p.t > 3) { p.landed = true; p.t = 0; SFX.click(SFX.t, 3500, .3); }
        } else if (p.pos.y < gy + 0.12 || inRock) {
          p.landed = true; p.pos.y = Math.max(gy + 0.12, p.pos.y);
          if (p.kind === 'cabaca') { p.dead = true; scene.remove(p.m); this.clouds.push({ pos: p.pos.clone(), r: 3.6, t: 7 }); SFX.nz(SFX.t, 0.4, 'lowpass', 900, 200, 1, .6, .005); continue; }
          SFX.thud();
        }
      } else if (p.kind === 'faca' && p.t > 4) { p.dead = true; scene.remove(p.m); continue; }
      p.m.position.copy(p.pos);
      if (p.kind === 'dinamite') {
        const sp = p.m.userData.spark; sp.scale.setScalar(0.25 + Math.random() * 0.25);
        if (Math.random() < dt * 15) FX.spawn('spark', p.pos.clone().add(new V3(0, 0.2, 0)), { size: 0.08, up: 2, spread: 1.5, life: 0.3 });
        if (p.fuse <= 0) { this.explode(p); }
      }
    }
    // fumaça venenosa
    for (let i = this.clouds.length - 1; i >= 0; i--) {
      const c = this.clouds[i]; c.t -= dt;
      if (Math.random() < dt * 14) FX.spawn('poison', c.pos.clone().add(new V3(U.rr(-c.r, c.r) * .7, U.rr(0.2, 1.4), U.rr(-c.r, c.r) * .7)), { size: 1.6, up: 0.4, spread: 0.6, life: 1.8, grow: 1.2 });
      if (Math.hypot(PL.pos.x - c.pos.x, PL.pos.z - c.pos.z) < c.r) PL.poison = 1;
      if (c.t <= 0) this.clouds.splice(i, 1);
    }
    // onda de choque do Jega
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]; r.r += dt * 13; r.m.scale.setScalar(r.r); r.m.material.opacity = Math.max(0, 0.85 * (1 - r.r / 18));
      const d = Math.hypot(PL.pos.x - r.c.x, PL.pos.z - r.c.z);
      if (!r.hit && Math.abs(d - r.r) < 0.9) { r.hit = true; if (PL.onGround && PL.pos.y - World.h(PL.pos.x, PL.pos.z) < 0.3) { hurtPlayer(1, r.c); PL.vel.y = 3; PL.onGround = false; } else HUD.feed('Pulou na hora!'); }
      if (r.r > 18) { scene.remove(r.m); this.rings.splice(i, 1); }
    }
  }
};
