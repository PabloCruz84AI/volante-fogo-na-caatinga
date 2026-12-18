// Sons sintetizados (Web Audio): tiros, passos, bichos, ambiente e trilha de baião
'use strict';
const SFX = {
  ctx: null, master: null, sfx: null, mus: null, amb: null, rev: null, noise: null,
  vol: { sfx: 1, mus: 0.55 },
  init() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = 0.9;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp); comp.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.connect(this.master);
    this.mus = c.createGain(); this.mus.gain.value = this.vol.mus * 0.32; this.mus.connect(this.master);
    this.amb = c.createGain(); this.amb.gain.value = 0.5; this.amb.connect(this.master);
    // Reverberação de campo aberto (eco nas serras)
    this.rev = c.createConvolver();
    const len = c.sampleRate * 2.2, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / c.sampleRate;
        const echo = (Math.abs(t - 0.32) < 0.03 ? 0.5 : 0) + (Math.abs(t - 0.71) < 0.04 ? 0.28 : 0);
        d[i] = (Math.random() * 2 - 1) * (Math.pow(1 - i / len, 3.2) * 0.35 + echo * (1 - i / len));
      }
    }
    this.rev.buffer = ir;
    this.revGain = c.createGain(); this.revGain.gain.value = 0.35;
    this.rev.connect(this.revGain); this.revGain.connect(this.master);
    const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.noise = nb;
  },
  get t() { return this.ctx.currentTime; },
  ok() { return this.ctx && this.ctx.state === 'running'; },
  env(g, t, a, peak, d, end) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(end || 0.0001, t + a + d);
  },
  nz(t, dur, filterType, f0, f1, q, peak, a, out, rev) {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noise;
    s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = c.createBiquadFilter(); f.type = filterType; f.Q.value = q || 0.7;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = c.createGain(); this.env(g, t, a || 0.002, peak, dur);
    s.connect(f); f.connect(g); g.connect(out || this.sfx);
    if (rev) { const r = c.createGain(); r.gain.value = rev; g.connect(r); r.connect(this.rev); }
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
    return g;
  },
  osc(t, type, f0, f1, dur, peak, a, out, rev) {
    const c = this.ctx, o = c.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain(); this.env(g, t, a || 0.003, peak, dur);
    o.connect(g); g.connect(out || this.sfx);
    if (rev) { const r = c.createGain(); r.gain.value = rev; g.connect(r); r.connect(this.rev); }
    o.start(t); o.stop(t + dur + 0.05);
    return o;
  },
  // dist em metros: 0 = arma do jogador
  shot(kind, dist) {
    if (!this.ok()) return;
    const t = this.t, far = Math.min(1, (dist || 0) / 70);
    const v = (1 - far * 0.75) * this.vol.sfx;
    if (kind === 'fuzil') {
      this.nz(t, 0.35, 'lowpass', 9000 - far * 6000, 500, 0.8, 0.9 * v, 0.001, null, 0.9);
      this.osc(t, 'sine', 140, 38, 0.35, 0.9 * v);
      this.nz(t + 0.02, 0.9, 'lowpass', 1800 - far * 900, 200, 0.5, 0.18 * v, 0.02, null, 0.6);
    } else if (kind === 'revolver') {
      this.nz(t, 0.22, 'highpass', 2600, 700, 0.6, 0.75 * v, 0.001, null, 0.7);
      this.osc(t, 'triangle', 200, 60, 0.2, 0.6 * v);
    } else if (kind === 'bacamarte') {
      this.nz(t, 0.6, 'lowpass', 5000, 300, 0.6, 1.0 * v, 0.002, null, 1);
      this.osc(t, 'sine', 100, 30, 0.6, 1 * v);
    }
  },
  click(t, f, p) { this.nz(t, 0.04, 'bandpass', f, f * 0.8, 6, p || 0.5, 0.001); this.osc(t, 'square', f / 2, f / 3, 0.03, (p || .5) * 0.15); },
  bolt() { if (!this.ok()) return; const t = this.t; this.click(t + 0.12, 2400, .5); this.click(t + 0.28, 1700, .55); this.click(t + 0.42, 2100, .5); this.click(t + 0.55, 2900, .45); },
  reload(kind) {
    if (!this.ok()) return; const t = this.t;
    if (kind === 'fuzil') { this.click(t + 0.1, 2200); this.click(t + 0.3, 1600); for (let i = 0; i < 5; i++) this.click(t + 0.7 + i * 0.16, 3200 + i * 100, .35); this.click(t + 1.7, 2000); this.click(t + 1.95, 2800); }
    else { this.click(t + 0.1, 2600); for (let i = 0; i < 6; i++) this.click(t + 0.5 + i * 0.22, 3800, .3); this.click(t + 2.2, 2300, .6); }
  },
  dry() { if (this.ok()) this.click(this.t, 3000, .4); },
  swing() { if (this.ok()) this.nz(this.t, 0.25, 'bandpass', 600, 2400, 2, 0.5, 0.05); },
  cut() {
    if (!this.ok()) return; const t = this.t;
    this.nz(t, 0.3, 'bandpass', 1800, 900, 1.5, 0.6, 0.005);
    for (let i = 0; i < 4; i++) this.click(t + 0.03 + i * 0.05 + Math.random() * 0.03, 1200 + Math.random() * 1500, .4);
  },
  thud() { if (this.ok()) { this.osc(this.t, 'sine', 160, 60, 0.15, 0.5); this.nz(this.t, 0.08, 'lowpass', 1500, 400, 1, .4); } },
  ricochet() { if (this.ok()) { const t = this.t; this.osc(t, 'sine', 3800 + Math.random() * 1500, 1400, 0.35, 0.12); this.nz(t, 0.1, 'highpass', 3000, 2000, 1, .2); } },
  whiz() { if (this.ok()) this.nz(this.t, 0.18, 'bandpass', 5000, 1200, 4, 0.35, 0.02); },
  step(surface) {
    if (!this.ok()) return; const t = this.t;
    if (surface === 'water') { this.nz(t, 0.25, 'lowpass', 1400, 300, 1, 0.35, 0.01); this.nz(t + .05, 0.15, 'bandpass', 3000, 1500, 2, 0.1, 0.01); }
    else { this.nz(t, 0.09, 'bandpass', 900 + Math.random() * 600, 400, 1.2, 0.22, 0.004); this.nz(t + 0.02, 0.05, 'highpass', 4000, 3000, 1, 0.05, 0.002); }
  },
  voice(t, f0, f1, dur, formant, peak, rev) {
    const c = this.ctx, o = c.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = 7; vg.gain.value = f0 * 0.03; vib.connect(vg); vg.connect(o.frequency);
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = formant; f.Q.value = 3;
    const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = formant * 1.9; f2.Q.value = 4;
    const g = c.createGain(); this.env(g, t, 0.03, peak, dur);
    o.connect(f); o.connect(f2); f.connect(g); f2.connect(g); g.connect(this.sfx);
    if (rev) { const r = c.createGain(); r.gain.value = rev; g.connect(r); r.connect(this.rev); }
    o.start(t); vib.start(t); o.stop(t + dur + .05); vib.stop(t + dur + .05);
  },
  hurt() { if (this.ok()) { this.voice(this.t, 170, 110, 0.3, 650, 0.7); this.osc(this.t, 'sine', 90, 40, 0.2, 0.6); } },
  enemyHurt(dist) { if (this.ok()) this.voice(this.t, 210, 150, 0.25, 800, 0.5 * (1 - Math.min(.8, dist / 60)), .3); },
  enemyDie(dist, big) { if (this.ok()) this.voice(this.t, big ? 150 : 230, big ? 60 : 90, big ? 1.2 : 0.7, big ? 500 : 750, 0.6 * (1 - Math.min(.8, dist / 60)), .5); },
  hitmark(head) {
    if (!this.ok()) return; const t = this.t;
    this.osc(t, 'square', head ? 1800 : 1200, head ? 1700 : 1100, 0.06, 0.12);
    if (head) this.osc(t + 0.05, 'sine', 2600, 2500, 0.15, 0.15);
  },
  pickup(kind) {
    if (!this.ok()) return; const t = this.t;
    const notes = kind === 'vida' ? [0, 4, 7, 12, 16] : kind === 'saude' ? [0, 4, 7, 12] : [0, 7, 12];
    notes.forEach((n, i) => this.osc(t + i * 0.07, 'triangle', 523 * Math.pow(2, n / 12), 523 * Math.pow(2, n / 12), 0.18, 0.3));
  },
  explosion(dist) {
    if (!this.ok()) return; const t = this.t, v = 1 - Math.min(.85, (dist || 0) / 80);
    this.nz(t, 1.6, 'lowpass', 3500, 80, 0.5, 1 * v, 0.003, null, 1);
    this.osc(t, 'sine', 70, 25, 1.2, 1 * v);
    for (let i = 0; i < 8; i++) this.nz(t + 0.2 + Math.random() * 1, 0.1, 'bandpass', 2000 + Math.random() * 2000, 800, 2, 0.15 * v, .005);
  },
  fuse() { if (this.ok()) this.nz(this.t, 0.6, 'highpass', 5000, 7000, 1, 0.08, 0.05); },
  moo(dist) {
    if (!this.ok() || dist > 60) return; const t = this.t, v = 0.55 * (1 - dist / 60);
    const c = this.ctx, o = c.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(95, t); o.frequency.linearRampToValueAtTime(118, t + 0.4); o.frequency.linearRampToValueAtTime(88, t + 1.6);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(900, t + .5); f.frequency.linearRampToValueAtTime(350, t + 1.6);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.3); g.gain.linearRampToValueAtTime(v * .8, t + 1.2); g.gain.linearRampToValueAtTime(0.0001, t + 1.7);
    o.connect(f); f.connect(g); g.connect(this.amb); const r = c.createGain(); r.gain.value = .4; g.connect(r); r.connect(this.rev);
    o.start(t); o.stop(t + 1.8);
  },
  bleat(dist) {
    if (!this.ok() || dist > 50) return; const t = this.t, v = 0.4 * (1 - dist / 50);
    const c = this.ctx, o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(380 + Math.random() * 120, t); o.frequency.linearRampToValueAtTime(330, t + .7);
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 2;
    const g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 17; lg.gain.value = v * .5; lfo.connect(lg); lg.connect(g.gain);
    g.gain.setValueAtTime(v * .5, t); g.gain.linearRampToValueAtTime(0.0001, t + .75);
    o.connect(f); f.connect(g); g.connect(this.amb);
    o.start(t); lfo.start(t); o.stop(t + .8); lfo.stop(t + .8);
  },
  chirp(kind) {
    if (!this.ok()) return; const t = this.t;
    if (kind === 'carcara') { for (let i = 0; i < 4; i++) { this.osc(t + i * 0.13, 'square', 1500, 1100, 0.09, 0.03, 0.005, this.amb); this.nz(t + i * .13, .08, 'bandpass', 2200, 1800, 3, .05, .005, this.amb); } }
    else { const n = 2 + Math.random() * 3 | 0; for (let i = 0; i < n; i++) this.osc(t + i * 0.11, 'sine', 2600 + Math.random() * 900, 3800, 0.07, 0.05, 0.005, this.amb); }
  },
  // Ambiente contínuo: vento, cigarras e água
  startAmbience(opts) {
    if (!this.ctx) return; this.stopAmbience();
    const c = this.ctx, nodes = this.ambNodes = [];
    const wind = c.createBufferSource(); wind.buffer = this.noise; wind.loop = true;
    const wf = c.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 380;
    const wg = c.createGain(); wg.gain.value = 0.12;
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.08; lg.gain.value = 0.08; lfo.connect(lg); lg.connect(wg.gain);
    wind.connect(wf); wf.connect(wg); wg.connect(this.amb); wind.start(); lfo.start(); nodes.push(wind, lfo);
    if (opts.cigarras) {
      const o = c.createOscillator(); o.type = 'square'; o.frequency.value = 4600;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 5200; bp.Q.value = 6;
      const g = c.createGain(); g.gain.value = 0;
      const am = c.createOscillator(), ag = c.createGain(); am.frequency.value = 42; ag.gain.value = 0.012; am.connect(ag); ag.connect(g.gain);
      const slow = c.createOscillator(), sg = c.createGain(); slow.frequency.value = 0.05; sg.gain.value = 0.012; slow.connect(sg); sg.connect(g.gain);
      o.connect(bp); bp.connect(g); g.connect(this.amb); o.start(); am.start(); slow.start(); nodes.push(o, am, slow);
    }
    if (opts.agua) {
      const w = c.createBufferSource(); w.buffer = this.noise; w.loop = true; w.playbackRate.value = 0.7;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.8;
      const g = this.waterGain = c.createGain(); g.gain.value = 0;
      w.connect(f); f.connect(g); g.connect(this.amb); w.start(); nodes.push(w);
    } else this.waterGain = null;
    if (opts.fogo) {
      const w = c.createBufferSource(); w.buffer = this.noise; w.loop = true;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
      const g = this.fireGain = c.createGain(); g.gain.value = 0;
      w.connect(f); f.connect(g); g.connect(this.amb); w.start(); nodes.push(w);
    } else this.fireGain = null;
  },
  stopAmbience() { (this.ambNodes || []).forEach(n => { try { n.stop(); } catch (e) { } }); this.ambNodes = []; },
  crackle() { if (this.ok()) this.click(this.t, 1500 + Math.random() * 2500, 0.08 + Math.random() * .1); }
};

// Trilha sonora: baião com zabumba, triângulo e sanfona
const MUSIC = {
  on: false, step: 0, next: 0, bpm: 112, mode: 'calmo', timer: null,
  phrases: {
    A: [[12, 2], [10, 1], [9, 1], [7, 2], [9, 2], [10, 3], [9, 1], [7, 2], [5, 2], [4, 2], [5, 1], [7, 1], [9, 2], [7, 2], [7, 6], [-1, 2]],
    B: [[2, 2], [4, 1], [5, 1], [7, 2], [10, 2], [9, 2], [7, 1], [5, 1], [4, 2], [2, 2], [0, 1], [2, 1], [4, 2], [5, 1], [4, 1], [2, 2], [0, 6], [-1, 2]],
    C: [[7, 1], [7, 1], [10, 1], [12, 1], [10, 2], [7, 2], [5, 1], [7, 1], [3, 2], [2, 2], [0, 2], [7, 1], [7, 1], [10, 1], [12, 1], [15, 2], [14, 2], [12, 4], [10, 2], [-1, 2]],
    D: [[-1, 4], [7, 2], [12, 2], [10, 4], [9, 2], [7, 2], [5, 3], [4, 1], [2, 2], [4, 2], [7, 8]]
  },
  bass: [0, 0, 5, 7],
  start(mode) {
    if (!SFX.ctx) return;
    this.mode = mode || 'calmo';
    this.bpm = this.mode === 'chefe' ? 136 : this.mode === 'menu' ? 104 : 114;
    this.order = this.mode === 'chefe' ? ['C', 'C', 'A', 'C'] : this.mode === 'menu' ? ['D', 'A', 'B', 'A'] : ['A', 'B', 'A', 'D'];
    this.seq = []; this.order.forEach(k => this.phrases[k].forEach(n => this.seq.push(n)));
    this.noteIdx = 0; this.noteLeft = 0;
    if (!this.on) { this.on = true; this.step = 0; this.next = SFX.t + 0.1; this.timer = setInterval(() => this.tick(), 40); }
  },
  stop() { this.on = false; clearInterval(this.timer); },
  tick() {
    if (!this.on || !SFX.ok()) return;
    const sp = 60 / this.bpm / 4;
    while (this.next < SFX.t + 0.15) { this.play(this.step, this.next, sp); this.next += sp; this.step++; }
  },
  play(step, t, sp) {
    const c = SFX.ctx, out = SFX.mus, s8 = step % 8, bar = Math.floor(step / 8) % 4;
    // zabumba
    if (s8 === 0 || s8 === 3) this.kick(t, s8 === 0 ? 1 : 0.8);
    if (s8 === 4) this.kick(t, 0.35);
    if (s8 === 2 || s8 === 6) SFX.nz(t, 0.05, 'highpass', 2500, 2000, 1, 0.12, 0.001, out);
    // triângulo
    const open = (s8 === 2 || s8 === 6);
    [3520, 5170, 7040].forEach((f, i) => SFX.osc(t, 'sine', f, f, open ? 0.35 : 0.05, (open ? 0.05 : 0.025) / (i + 1), 0.001, out));
    // baixo da sanfona
    if (s8 === 0 || s8 === 4) {
      const r = this.bass[bar] + (s8 === 4 ? 7 : 0);
      this.reed(t, 98 * Math.pow(2, r / 12), sp * 3, 0.1);
    }
    if (s8 === 2 || s8 === 6) {
      const r = this.bass[bar];
      [0, 4, 7].forEach(k => this.reed(t, 196 * Math.pow(2, (r + k + (k === 4 && this.mode === 'chefe' ? -1 : 0)) / 12), sp * 1.5, 0.035));
    }
    // melodia
    if (this.noteLeft <= 0) {
      const n = this.seq[this.noteIdx % this.seq.length]; this.noteIdx++;
      this.noteLeft = n[1];
      if (n[0] >= 0) this.reed(t, 392 * Math.pow(2, n[0] / 12), sp * n[1] * 0.95, 0.07, true);
    }
    this.noteLeft--;
  },
  kick(t, p) { SFX.osc(t, 'sine', 120, 45, 0.28, 0.5 * p, 0.002, SFX.mus); SFX.nz(t, 0.04, 'lowpass', 800, 300, 1, 0.15 * p, 0.001, SFX.mus); },
  reed(t, f, dur, peak, vib) {
    const c = SFX.ctx, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; lp.Q.value = 1.5;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.02); g.gain.setValueAtTime(peak, t + dur * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05);
    lp.connect(g); g.connect(SFX.mus);
    const oscs = [['sawtooth', 0], ['sawtooth', 7], ['square', -5]].map(([ty, det]) => {
      const o = c.createOscillator(); o.type = ty; o.frequency.value = f; o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + dur + 0.1); return o;
    });
    if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.5; lg.gain.value = 6; l.connect(lg); oscs.forEach(o => lg.connect(o.detune)); l.start(t); l.stop(t + dur + .1); }
  }
};

// Vozes dos diálogos: TTS nativo do Android (ponte) ou do navegador
const VOZ = {
  enabled: true, voice: null,
  init() {
    if (window.speechSynthesis && !window.AndroidTTS) {
      const pick = () => { const vs = speechSynthesis.getVoices(); this.voice = vs.find(v => /pt[-_]BR/i.test(v.lang)) || vs.find(v => /^pt/i.test(v.lang)) || null; };
      pick(); speechSynthesis.onvoiceschanged = pick;
    }
  },
  say(text, pitch, rate) {
    if (!this.enabled) return;
    pitch = pitch || 1; rate = rate || 1;
    try {
      if (window.AndroidTTS) { window.AndroidTTS.speak(text, pitch, rate); return; }
      if (!window.speechSynthesis) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = 'pt-BR'; if (this.voice) u.voice = this.voice;
      u.pitch = pitch; u.rate = rate; speechSynthesis.speak(u);
    } catch (e) { }
  },
  stop() { try { if (window.AndroidTTS) window.AndroidTTS.stop(); else if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { } }
};
