// Fases e geração do mundo da Caatinga
'use strict';
const PHASES = [
  {
    nome: 'Lajedo do Sol', sub: 'Fase 1 · Manhã no sertão', seed: 11,
    sky: [0x5f9fd8, 0xf2dcae], fog: 0xe8d3a8, fogNear: 30, fogFar: 150, sun: 0xfff1d0, sunI: 2.6, sunPos: [40, 60, 20], hemi: [0xcfe4ff, 0x8a6a40, 1.0],
    ground: [0xb08a5c, 0x9a7650, 0xc7a676], veg: { mandacaru: 6, xique: 7, catingueira: 9, juazeiro: 1.2, arbusto: 10, macambira: 6, jurema: 0.6, capim: 30 }, rocks: 9, lajedos: 3,
    bois: 8, cabras: 4, aves: 1, casas: 0, fogueiras: 0, riacho: false,
    inimigos: ['fuzil', 'fuzil', 'fuzil', 'punhal'], hp: 3,
    eventos: [{ t: 95, tipo: 'boiada' }, { t: 160, tipo: 'emboscada' }],
    chefe: { id: 'moi', nome: 'Mói de Chifre', hp: 30, escala: 1.25, opts: { chapeu: 'chifres', arma: 'bacamarte', roupa: 0x5e4630, lenco: 0x8a1a12 }, voz: [0.7, 0.95] },
    briefing: [
      ['Sargento Firmino', 'Soldado Severino, o bando de Lampião passou por aqui ontem de noite. Quem comanda essa tropa é o tal de Mói de Chifre.'],
      ['Sargento Firmino', 'Siga o rastro pelo lajedo e, quando o fogo pegar, se agache atrás das pedras. Boa sorte, soldado!']
    ],
    falaChefe: 'Ôxe! Um macaco da volante sozinho no meu lajedo? Vou te furar nesses chifre, cabra frouxo!',
    morteChefe: 'Vôte... me pegou... o capitão vai vingar...'
  },
  {
    nome: 'Beira do Riacho', sub: 'Fase 2 · Sol a pino', seed: 22,
    sky: [0x4f95d8, 0xf6ead0], fog: 0xeee0c0, fogNear: 35, fogFar: 160, sun: 0xffffff, sunI: 2.9, sunPos: [10, 80, 10], hemi: [0xd6ecff, 0x7a6a48, 1.1],
    ground: [0xa88a62, 0x8f7a58, 0xbfa880], veg: { mandacaru: 4, xique: 5, catingueira: 7, juazeiro: 3.5, arbusto: 8, macambira: 7, jurema: 1, capim: 34 }, rocks: 11, lajedos: 1,
    bois: 3, cabras: 14, aves: 1.5, casas: 0, fogueiras: 0, riacho: true,
    inimigos: ['fuzil', 'fuzil', 'punhal', 'fuzil', 'dinamite'], hp: 3,
    eventos: [{ t: 80, tipo: 'emboscada' }, { t: 170, tipo: 'emboscada' }],
    chefe: { id: 'urea', nome: 'Urêa Seca', hp: 40, escala: 1.1, opts: { orelhas: true, magro: true, arma: 'fuzil', roupa: 0x8f8058, lenco: 0x2d4f9a }, voz: [1.3, 1.05] },
    briefing: [
      ['Sargento Firmino', 'O rastro desce pro riacho. Água é vida no sertão, e os cangaceiros sabem disso.'],
      ['Sargento Firmino', 'Cuidado: o tal de Urêa Seca escuta um cabrito pisando a uma légua de distância. E ele gosta de dinamite.']
    ],
    falaChefe: 'Escutei teus passo desde a outra margem, macaco! Essas urêa aqui num perde um barulho!',
    morteChefe: 'Num... escutei... essa...'
  },
  {
    nome: 'Fazenda Abandonada', sub: 'Fase 3 · Fim de tarde', seed: 33,
    sky: [0x6a7ab8, 0xf2a860], fog: 0xd99c68, fogNear: 25, fogFar: 135, sun: 0xffb070, sunI: 2.4, sunPos: [-60, 22, -30], hemi: [0xffd0a0, 0x6a4a30, 0.9],
    ground: [0xa87a50, 0x8a6040, 0xc09060], veg: { mandacaru: 5, xique: 6, catingueira: 8, juazeiro: 1.5, arbusto: 9, macambira: 4, jurema: 1.2, capim: 26 }, rocks: 7, lajedos: 1,
    bois: 2, cabras: 6, aves: 1, casas: 14, fogueiras: 0, riacho: false,
    inimigos: ['fuzil', 'fuzil', 'punhal', 'dinamite', 'fuzil'], hp: 4,
    eventos: [{ t: 70, tipo: 'emboscada' }, { t: 150, tipo: 'emboscada' }],
    chefe: { id: 'tripa', nome: 'Tripa Pôdi', hp: 50, escala: 1.2, opts: { barriga: true, pele: 0x8a8a52, arma: 'fuzil', roupa: 0x6a5a3a, lenco: 0x6a7a2a }, voz: [0.8, 0.85] },
    briefing: [
      ['Sargento Firmino', 'Fazenda Boa Esperança. O povo fugiu quando o bando chegou, e agora eles tão entocados nas casas de taipa.'],
      ['Sargento Firmino', 'Tripa Pôdi joga cabaça podre que solta uma fumaça verde. Não fique parado dentro dela!']
    ],
    falaChefe: 'Hehehe... tá sentindo esse fedô, macaco? É o cheiro da tua cova!',
    morteChefe: 'Ai, minha barriga... tô é lascado...'
  },
  {
    nome: 'Caatinga Fechada', sub: 'Fase 4 · Neblina da madrugada', seed: 44,
    sky: [0x8a98a8, 0xd8d0c0], fog: 0xc8c2b4, fogNear: 12, fogFar: 85, sun: 0xffe2c0, sunI: 1.7, sunPos: [50, 25, -40], hemi: [0xdde4ee, 0x5a5a40, 1.1],
    ground: [0x8a7a58, 0x6f6648, 0x9d8c68], veg: { mandacaru: 4, xique: 5, catingueira: 14, juazeiro: 2, arbusto: 16, macambira: 8, jurema: 9, capim: 22 }, rocks: 6, lajedos: 0,
    bois: 1, cabras: 3, aves: 0.6, casas: 0, fogueiras: 0, riacho: false, juremaBands: true,
    inimigos: ['fuzil', 'punhal', 'punhal', 'fuzil', 'dinamite'], hp: 4,
    eventos: [{ t: 75, tipo: 'emboscada' }, { t: 160, tipo: 'emboscada' }],
    chefe: { id: 'risca', nome: 'Risca Faca', hp: 55, escala: 1.05, opts: { arma: 'facas', cicatriz: true, roupa: 0x4a4434, lenco: 0xb01010 }, voz: [1.1, 1.25] },
    briefing: [
      ['Sargento Firmino', 'Daqui pra frente a caatinga fecha. Pegue o facão e abra caminho na jurema.'],
      ['Sargento Firmino', 'Risca Faca anda nessa mata feito sombra, e as facas dele voam. Fique sempre se mexendo!']
    ],
    falaChefe: 'Minha faca é ligeira que nem corisco. Num vai dar tempo nem de rezar, macaco!',
    morteChefe: 'Ligeiro... tu é mais ligeiro...'
  },
  {
    nome: 'Grota da Serra Vermelha', sub: 'Fase 5 · Pôr do sol', seed: 55,
    sky: [0x3a3a78, 0xf08050], fog: 0xb87a68, fogNear: 25, fogFar: 125, sun: 0xffa070, sunI: 2.4, sunPos: [-30, 18, -80], hemi: [0xe0c0e8, 0x7a4a30, 1.35],
    ground: [0xb87450, 0x9a5c3c, 0xc88a5c], veg: { mandacaru: 7, xique: 8, catingueira: 7, juazeiro: 1, arbusto: 8, macambira: 5, jurema: 1.5, capim: 18 }, rocks: 12, lajedos: 2,
    bois: 0, cabras: 2, aves: 0.8, casas: 2, fogueiras: 14, riacho: false, canyon: true,
    inimigos: ['fuzil', 'punhal', 'dinamite', 'fuzil', 'punhal', 'fuzil'], hp: 5,
    eventos: [{ t: 60, tipo: 'emboscada' }, { t: 120, tipo: 'emboscada' }, { t: 180, tipo: 'emboscada' }],
    chefe: { id: 'jega', nome: 'Jega Prenha', hp: 90, escala: 1.35, opts: { cabecaGrande: true, oculos: true, cigarro: true, semBarba: true, arma: 'punhal', punhalGrande: true, roupa: 0x6a5434, lenco: 0x5a1040 }, voz: [0.6, 0.9] },
    briefing: [
      ['Sargento Firmino', 'É aqui o coito do bando. No fim dessa grota tá o mais perverso de todos: Jega Prenha.'],
      ['Sargento Firmino', 'Cabeça grande, óculo de grau, cigarro na boca e um punhal do tamanho de um braço. Quando ele bater no chão, pule!'],
    ],
    falaChefe: 'Arreda, macaco! Esse óculo é pra mirar melhor... e esse punhal é pra acabar a conversa!',
    morteChefe: 'Inda vão cantar... meu nome... no sertão...'
  }
];
const BARKS = ['Pega o macaco!', 'Ali, atrás da pedra!', 'Vixe Maria!', 'Cerca ele!', 'Arreda, macaco!', 'Tá fugindo, é?', 'Num deixa ele escapar!', 'Óia ele ali!', 'Bala nele, cabra!'];

const World = {
  L: 1400, colliders: [], grid: new Map(), cell: 8,
  build(scene, idx, quality) {
    const ph = PHASES[idx]; this.ph = ph; this.idx = idx;
    U.seed = ph.seed * 7919;
    this.root = new THREE.Group(); scene.add(this.root);
    this.colliders = []; this.grid = new Map(); this.cuttables = []; this.animals = []; this.birds = []; this.fires = []; this.calangos = []; this.items = [];
    this.noiseOff = ph.seed * 13.7;
    this.buildSky(ph);
    this.buildTerrain(ph);
    if (ph.riacho) this.buildWater();
    this.scatter(ph, quality);
    this.buildAnimals(ph);
    return this.root;
  },
  dispose(scene) {
    if (!this.root) return;
    scene.remove(this.root);
    this.root.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); });
    this.root = null;
  },
  riverX(z) { return 9 * Math.sin(z / 45) + 4 * Math.sin(z / 17 + 1); },
  baseH(x, z) {
    const o = this.noiseOff, ax = Math.abs(x);
    let h = U.fbm(x * 0.025 + o, z * 0.025, 4) * 2.6 + U.fbm(x * 0.12, z * 0.12 + o, 2) * 0.35;
    const wall = this.ph.canyon ? 22 : 9;
    const t = U.clamp((ax - 24) / 18, 0, 1);
    h += t * t * (wall + U.fbm(x * 0.05, z * 0.05 + o * 2, 3) * wall * 0.6);
    if (z > 18) h += (z - 18) * 0.6;
    return h;
  },
  h(x, z) {
    let h = this.baseH(x, z);
    if (this.ph.riacho) { const d = Math.abs(x - this.riverX(z)); if (d < 5) h -= Math.pow(1 - d / 5, 1.6) * 1.9; }
    return h;
  },
  waterY(z) { return this.baseH(this.riverX(z), z) - 1.2; },
  inWater(x, z) { return this.ph.riacho && Math.abs(x - this.riverX(z)) < 3.2 && this.h(x, z) < this.waterY(z) + 0.05; },
  buildSky(ph) {
    const geo = new THREE.SphereGeometry(400, 24, 12);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(ph.sky[0]) }, hor: { value: new THREE.Color(ph.sky[1]) }, sunDir: { value: new THREE.Vector3(...ph.sunPos).normalize() }, sunC: { value: new THREE.Color(ph.sun) } },
      vertexShader: 'varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} ',
      fragmentShader: 'uniform vec3 top,hor,sunDir,sunC; varying vec3 vP; void main(){ float h=clamp(vP.y,0.0,1.0); vec3 c=mix(hor,top,pow(h,0.55)); float s=max(dot(vP,sunDir),0.0); c+=sunC*(pow(s,600.0)*2.0+pow(s,12.0)*0.25); if(vP.y<0.0) c=hor*0.9; gl_FragColor=vec4(c,1.0);} '
    });
    this.sky = new THREE.Mesh(geo, mat); this.sky.renderOrder = -1; this.root.add(this.sky);
    // nuvens
    const ct = U.tex(U.canvas(128, 64, (g) => { for (let i = 0; i < 14; i++) { const r = g.createRadialGradient(20 + Math.random() * 88, 32 + (Math.random() - .5) * 16, 0, 64, 32, 0); } for (let i = 0; i < 12; i++) { const x = 18 + Math.random() * 92, y = 26 + Math.random() * 14, rr = 10 + Math.random() * 14; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 64); } }));
    this.clouds = [];
    for (let i = 0; i < 9; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, fog: false, depthWrite: false, transparent: true, opacity: ph.canyon ? 0.5 : 0.8, color: ph.canyon ? 0xffa080 : 0xffffff }));
      s.scale.set(80 + Math.random() * 60, 30 + Math.random() * 15, 1);
      s.userData.off = new THREE.Vector3((Math.random() - .5) * 500, 90 + Math.random() * 50, -100 - Math.random() * 250);
      this.clouds.push(s); this.root.add(s);
    }
  },
  buildTerrain(ph) {
    const W = 130, Lz = this.L + 120, sx = 65, sz = Math.round(Lz / 2.5);
    const geo = new THREE.PlaneGeometry(W, Lz, sx, sz); geo.rotateX(-Math.PI / 2);
    const zc = -this.L / 2 + 40; geo.translate(0, 0, zc);
    const p = geo.attributes.position, col = [], c = new THREE.Color(), c1 = new THREE.Color(ph.ground[0]), c2 = new THREE.Color(ph.ground[1]), c3 = new THREE.Color(ph.ground[2]);
    const rockC = new THREE.Color(ph.canyon ? 0x8a3e28 : 0x8a8276), wet = new THREE.Color(0x5a4a34), grassC = new THREE.Color(0x8a8a4a);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = this.h(x, z); p.setY(i, y);
      const n = U.fbm(x * 0.08 + 3, z * 0.08, 3), n2 = U.fbm(x * 0.3, z * 0.3 + 9, 2);
      c.copy(c1).lerp(c2, U.clamp(n + 0.5, 0, 1)).lerp(c3, U.clamp(n2, 0, 1) * 0.6);
      if (n2 < -0.25) c.lerp(grassC, 0.35);
      const ax = Math.abs(x); if (ax > 26) c.lerp(rockC, U.clamp((ax - 26) / 14, 0, 0.85));
      if (ph.riacho) { const d = Math.abs(x - this.riverX(z)); if (d < 5.5) c.lerp(wet, U.clamp(1 - d / 5.5, 0, 0.8)); }
      col.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const dt = U.tex(U.groundDetail()); dt.wrapS = dt.wrapT = THREE.RepeatWrapping; dt.repeat.set(W / 3, Lz / 3);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: dt });
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; this.root.add(m); this.ground = m;
  },
  buildWater() {
    const pos = [], idx = [], uv = [];
    let i = 0;
    for (let z = 30; z > -this.L - 40; z -= 2) {
      const rx = this.riverX(z), y = this.waterY(z);
      pos.push(rx - 3.6, y, z, rx + 3.6, y, z); uv.push(0, z / 6, 1, z / 6);
      if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      i++;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const t = U.tex(U.canvas(64, 128, (c, w, h) => { c.fillStyle = '#3f6f72'; c.fillRect(0, 0, w, h); for (let k = 0; k < 120; k++) { c.fillStyle = `rgba(220,240,240,${Math.random() * .35})`; c.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 10, 1); } }));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    this.waterTex = t;
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, transparent: true, opacity: 0.82, roughness: 0.15, metalness: 0.2, side: THREE.DoubleSide }));
    m.receiveShadow = true; this.root.add(m);
    // pedras de travessia
  },
  addCollider(c) {
    this.colliders.push(c);
    const r = c.r || Math.max(c.hw, c.hd) * 1.42;
    const z0 = Math.floor((c.z - r) / this.cell), z1 = Math.floor((c.z + r) / this.cell);
    for (let k = z0; k <= z1; k++) { if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(c); }
  },
  near(z, rad) {
    const out = [], z0 = Math.floor((z - rad) / this.cell), z1 = Math.floor((z + rad) / this.cell);
    for (let k = z0; k <= z1; k++) { const a = this.grid.get(k); if (a) for (const c of a) if (!c.dead && out.indexOf(c) < 0) out.push(c); }
    return out;
  },
  inside(c, x, y, z, pad) {
    if (c.dead || y > c.top || y < c.bot) return false;
    if (c.r) { const dx = x - c.x, dz = z - c.z; return dx * dx + dz * dz < (c.r + (pad || 0)) ** 2; }
    return Math.abs(x - c.x) < c.hw + (pad || 0) && Math.abs(z - c.z) < c.hd + (pad || 0);
  },
  // Retorna o ponto onde o segmento a->b é bloqueado (pedra, casa, moita), ou null
  blocked(a, b, skipCuttable) {
    const d = b.clone().sub(a), len = d.length(); if (len < 0.01) return null;
    d.divideScalar(len);
    const cand = this.near((a.z + b.z) / 2, len / 2 + 4).filter(c => c.los && !(skipCuttable && c.cut));
    if (!cand.length) { // ainda testa o terreno
    }
    const p = new THREE.Vector3();
    for (let s = 0.5; s < len - 0.4; s += 0.45) {
      p.copy(a).addScaledVector(d, s);
      if (p.y < this.h(p.x, p.z) - 0.05) return p.clone();
      for (const c of cand) if (this.inside(c, p.x, p.y, p.z)) return p.clone();
    }
    return null;
  },
  // Empurra um círculo (x,z,r) para fora dos obstáculos; retorna altura de apoio (topo de pedra) se estiver em cima
  collide(pos, r, feetY) {
    let support = -Infinity;
    const cand = this.near(pos.z, r + 3);
    for (const c of cand) {
      if (!c.solid) continue;
      if (feetY > c.top - 0.35) { // por cima: pode ficar em pé na pedra
        if (c.walk && this.inside(c, pos.x, c.top - 0.1, pos.z, -r * 0.2)) support = Math.max(support, c.top);
        continue;
      }
      if (c.r) {
        const dx = pos.x - c.x, dz = pos.z - c.z, d = Math.hypot(dx, dz), m = c.r + r;
        if (d < m && d > 0.0001) { pos.x = c.x + dx / d * m; pos.z = c.z + dz / d * m; }
      } else {
        const dx = pos.x - c.x, dz = pos.z - c.z, ox = c.hw + r - Math.abs(dx), oz = c.hd + r - Math.abs(dz);
        if (ox > 0 && oz > 0) { if (ox < oz) pos.x += Math.sign(dx) * ox; else pos.z += Math.sign(dz) * oz; }
      }
    }
    pos.x = U.clamp(pos.x, -27, 27); pos.z = U.clamp(pos.z, -this.L + 10, 16);
    return support;
  },
  scatter(ph, quality) {
    const CH = 100, nCh = Math.ceil((this.L + 60) / CH), dens = quality === 'baixo' ? 0.6 : 1;
    const area = 90 * CH / 1000; // milhares de m² por pedaço
    const types = Object.keys(ph.veg);
    const mats = { flat: MDL.vcMatFlat, smooth: MDL.vcMat };
    const tmp = new THREE.Object3D();
    const free = (x, z) => !(z > -10 && Math.abs(x) < 5);
    for (let ch = 0; ch < nCh; ch++) {
      const z0 = 20 - ch * CH;
      // vegetação
      for (const t of types) {
        let n = Math.round(ph.veg[t] * area * dens * (t === 'capim' ? 0.5 : 1));
        const list = [];
        for (let i = 0; i < n; i++) {
          const x = U.rr(-46, 46), z = z0 - U.rand() * CH;
          if (!free(x, z)) continue;
          if (ph.riacho && Math.abs(x - this.riverX(z)) < (t === 'juazeiro' ? 4.5 : 3.8)) continue;
          list.push([x, z]);
        }
        if (t === 'jurema' && ph.juremaBands) { // faixas de mata fechada atravessando o caminho
          for (let b = 0; b < 2; b++) {
            const bz = z0 - 25 - b * 45 - U.rand() * 15;
            if (bz > -20) continue;
            for (let x = -26; x <= 26; x += 2.1) list.push([x + U.rr(-.4, .4), bz + U.rr(-1.5, 1.5)]);
          }
        }
        if (!list.length) continue;
        const geo = MDL.veg[t]; geo.userData.shared = true;
        const im = new THREE.InstancedMesh(geo, t === 'juazeiro' || t === 'jurema' || t === 'mandacaru' ? mats.flat : mats.smooth, list.length);
        im.castShadow = t !== 'capim'; im.receiveShadow = false;
        list.forEach(([x, z], i) => {
          const s = t === 'capim' ? U.rr(.7, 1.3) : U.rr(0.75, 1.3), y = this.h(x, z);
          tmp.position.set(x, y - 0.05, z); tmp.rotation.set(0, U.rand() * 6.28, 0); tmp.scale.set(s, s * U.rr(.85, 1.15), s); tmp.updateMatrix();
          im.setMatrixAt(i, tmp.matrix);
          if (Math.abs(x) < 30) {
            if (t === 'mandacaru') this.addCollider({ x, z, r: 0.3 * s, bot: y - 1, top: y + 3.3 * s, solid: true, los: false, cut: false });
            if (t === 'juazeiro') this.addCollider({ x, z, r: 0.35 * s, bot: y - 1, top: y + 2 * s, solid: true, los: false });
            if (t === 'jurema') { const c = { x, z, r: 1.0 * s, bot: y - 1, top: y + 1.7 * s, solid: true, los: true, cut: true, im, i, s, y }; this.addCollider(c); this.cuttables.push(c); }
            if (t === 'catingueira') this.addCollider({ x, z, r: 0.18 * s, bot: y - 1, top: y + 1.4, solid: true, los: false });
          }
        });
        im.computeBoundingSphere(); this.root.add(im);
      }
      // pedras e lajedos
      const rockList = [];
      const nR = Math.round(ph.rocks * area);
      for (let i = 0; i < nR; i++) {
        const x = U.rr(-40, 40), z = z0 - U.rand() * CH; if (!free(x, z)) continue;
        const s = U.rand() < 0.35 ? U.rr(1.1, 2.2) : U.rr(0.45, 1.2);
        rockList.push([x, z, s, s * U.rr(0.7, 1.1), s * U.rr(0.8, 1.3)]);
        if (U.rand() < 0.3) for (let k = 0; k < 3; k++) { const a = U.rand() * 6.28, d = s + U.rr(.3, 1.2), s2 = s * U.rr(.3, .6); rockList.push([x + Math.cos(a) * d, z + Math.sin(a) * d, s2, s2 * .8, s2]); }
      }
      for (let i = 0; i < ph.lajedos * area * 0.4; i++) { // lajedos: grandes lajes planas
        const x = U.rr(-24, 24), z = z0 - U.rand() * CH; if (!free(x, z)) continue;
        const s = U.rr(3, 6); rockList.push([x, z, s, s * U.rr(0.12, 0.22), s * U.rr(.8, 1.4), true]);
      }
      if (ph.canyon) for (let i = 0; i < 10; i++) { const side = U.rand() < .5 ? -1 : 1; const s = U.rr(3, 7); rockList.push([side * U.rr(26, 34), z0 - U.rand() * CH, s, s * U.rr(1, 2), s]); }
      for (let k = 0; k < 4; k++) {
        const sub = rockList.filter((r, i) => i % 4 === k); if (!sub.length) continue;
        const im = new THREE.InstancedMesh(MDL.veg.rocks[k], MDL.vcMatFlat, sub.length); im.castShadow = true; im.receiveShadow = true;
        sub.forEach(([x, z, sx, sy, sz, laj], i) => {
          if (ph.riacho && !laj && Math.abs(x - this.riverX(z)) < 3) { /* pedra dentro do riacho: travessia */ }
          const y = this.h(x, z);
          tmp.position.set(x, y - sy * 0.25, z); tmp.rotation.set(0, U.rand() * 6.28, 0); tmp.scale.set(sx, sy, sz); tmp.updateMatrix(); im.setMatrixAt(i, tmp.matrix);
          if (Math.abs(x) < 30) this.addCollider({ x, z, r: Math.min(sx, sz) * 0.82, bot: y - 2, top: y - sy * 0.25 + sy * 0.92, solid: true, los: true, walk: true, rock: true });
        });
        im.computeBoundingSphere(); this.root.add(im);
      }
    }
    // casas de taipa e cercas (fazenda)
    if (ph.casas) {
      const casaG = MDL.casa(), cercaG = MDL.cerca(), mat = MDL.vcMatFlat;
      const placed = [];
      for (let i = 0; i < ph.casas; i++) {
        const z = -60 - i * (this.L - 150) / ph.casas - U.rand() * 30, side = U.rand() < .5 ? -1 : 1, x = side * U.rr(8, 20);
        placed.push([x, z, side]);
      }
      const im = new THREE.InstancedMesh(casaG, mat, placed.length); im.castShadow = im.receiveShadow = true;
      placed.forEach(([x, z, side], i) => {
        const y = this.h(x, z); tmp.position.set(x, y - 0.2, z); tmp.rotation.set(0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); im.setMatrixAt(i, tmp.matrix);
        this.addCollider({ x, z, hw: 2.3, hd: 3.1, bot: y - 2, top: y + 3.2, solid: true, los: true });
      });
      im.computeBoundingSphere(); this.root.add(im);
      const fences = [];
      for (let i = 0; i < ph.casas * 3; i++) { const x = U.rr(-24, 24), z = -40 - U.rand() * (this.L - 80); fences.push([x, z, U.rand() < .5 ? 0 : Math.PI / 2]); }
      const fm = new THREE.InstancedMesh(cercaG, mat, fences.length); fm.castShadow = true;
      fences.forEach(([x, z, r], i) => { tmp.position.set(x, this.h(x, z), z); tmp.rotation.set(0, r, 0); tmp.updateMatrix(); fm.setMatrixAt(i, tmp.matrix); });
      fm.computeBoundingSphere(); this.root.add(fm);
    }
    // cruzes de beira de estrada
    { const cg = MDL.cruz(), n = 5, im = new THREE.InstancedMesh(cg, MDL.vcMatFlat, n); im.castShadow = true;
      for (let i = 0; i < n; i++) { const x = U.rr(-20, 20), z = -100 - U.rand() * (this.L - 200); tmp.position.set(x, this.h(x, z), z); tmp.rotation.set(0, U.rand() * 3, U.rr(-.08, .08)); tmp.updateMatrix(); im.setMatrixAt(i, tmp.matrix); }
      im.computeBoundingSphere(); this.root.add(im); }
    // fogueiras do acampamento
    for (let i = 0; i < ph.fogueiras; i++) {
      const f = MDL.fogueira(), x = U.rr(-18, 18), z = -50 - i * (this.L - 120) / ph.fogueiras;
      f.position.set(x, this.h(x, z), z); this.root.add(f); this.fires.push(f);
      if (i % 3) f.userData.light.visible = false;
    }
    // patuá (vida extra) escondido em cima de um lajedo ou perto de juazeiro
    { const z = -this.L * U.rr(0.35, 0.6), x = U.rr(-18, 18); this.spawnItem('vida', x, z); }
    for (let z = -40; z > -this.L + 40; z -= U.rr(45, 75)) {
      const x = U.rr(-16, 16); this.spawnItem(U.rand() < 0.3 ? 'saude' : 'municao', x, z);
    }
  },
  spawnItem(kind, x, z) {
    const m = MDL.item(kind); const y = this.groundY(x, z);
    m.position.set(x, y, z); this.root.add(m);
    const it = { kind, m, x, z, y, t: Math.random() * 6 };
    this.items.push(it); return it;
  },
  groundY(x, z) {
    let y = this.h(x, z);
    for (const c of this.near(z, 3)) if (c.walk && this.inside(c, x, c.top - 0.1, z, -0.2)) y = Math.max(y, c.top);
    return y;
  },
  buildAnimals(ph) {
    const area = 90 * this.L / 1000;
    const herd = (n, make, kind) => {
      let cx = 0, cz = 0;
      for (let i = 0; i < n; i++) {
        if (i % 3 === 0) { cx = U.rr(-22, 22); cz = -30 - U.rand() * (this.L - 60); }
        const m = make(); const x = cx + U.rr(-5, 5), z = cz + U.rr(-5, 5);
        m.position.set(x, this.h(x, z), z); m.rotation.y = U.rand() * 6.28; this.root.add(m);
        this.animals.push({ kind, m, vx: 0, vz: 0, t: U.rand() * 5, walk: 0, ph: 0, alive: true, flee: 0, sound: U.rr(4, 20) });
      }
    };
    herd(Math.round(ph.bois * area / 12), MDL.boi, 'boi');
    herd(Math.round(ph.cabras * area / 12), MDL.cabra, 'cabra');
    for (let i = 0; i < 6; i++) { const c = MDL.calango(); c.visible = false; this.root.add(c); this.calangos.push({ m: c, t: 0, active: false }); }
  },
  // Revoada de aves passando
  spawnFlock(center, carcara) {
    const n = carcara ? 1 : 4 + (Math.random() * 6 | 0);
    const dir = new THREE.Vector3(Math.random() - .5, 0, Math.random() - .5).normalize();
    const start = center.clone().addScaledVector(dir, -80); start.y = center.y + (carcara ? 30 : 12 + Math.random() * 10);
    for (let i = 0; i < n; i++) {
      const b = MDL.ave(carcara); this.root.add(b);
      const off = new THREE.Vector3((Math.random() - .5) * 6, (Math.random() - .5) * 3, (Math.random() - .5) * 6);
      this.birds.push({ m: b, pos: start.clone().add(off), dir: dir.clone(), speed: carcara ? 6 : 11 + Math.random() * 2, t: Math.random() * 6, life: 18, carcara, center: center.clone() });
    }
    SFX.chirp(carcara ? 'carcara' : 'ave');
  },
  update(dt, ppos, time) {
    if (this.sky) this.sky.position.copy(ppos);
    for (const c of this.clouds) { c.position.set(ppos.x + c.userData.off.x, c.userData.off.y, ppos.z + c.userData.off.z); c.userData.off.x += dt * 1.2; if (c.userData.off.x > 260) c.userData.off.x = -260; }
    if (this.waterTex) { this.waterTex.offset.y -= dt * 0.25; if (SFX.waterGain) { const d = Math.abs(ppos.x - this.riverX(ppos.z)); SFX.waterGain.gain.value = U.clamp(1 - d / 18, 0, 1) * 0.25; } }
    // fogueiras
    let fireNear = 0;
    for (const f of this.fires) {
      const u = f.userData, k = 0.85 + Math.sin(time * 17 + f.position.x) * 0.08 + Math.random() * 0.1;
      u.fire.scale.set(1.3 * k, 1.8 * k, 1); u.light.intensity = 6 * k;
      const d = f.position.distanceTo(ppos); if (d < 15) fireNear = Math.max(fireNear, 1 - d / 15);
    }
    if (SFX.fireGain) { SFX.fireGain.gain.value = fireNear * 0.3; if (fireNear > 0.2 && Math.random() < dt * 8 * fireNear) SFX.crackle(); }
    // bichos
    for (const a of this.animals) {
      if (!a.alive) continue;
      const m = a.m, dx = m.position.x - ppos.x, dz = m.position.z - ppos.z, dist = Math.hypot(dx, dz);
      if (dist > 120) continue;
      a.t -= dt;
      if (a.flee > 0) { a.flee -= dt; const sp = a.kind === 'boi' ? 5 : 6; a.vx = dx / dist * sp; a.vz = dz / dist * sp; }
      else if (a.t < 0) {
        a.t = U.rr(3, 9);
        if (Math.random() < 0.5) { a.vx = 0; a.vz = 0; } else { const ang = Math.random() * 6.28, sp = a.kind === 'boi' ? 0.7 : 1.1; a.vx = Math.cos(ang) * sp; a.vz = Math.sin(ang) * sp; }
      }
      if (a.stampede) { a.vx = a.stampede; a.vz = 0; }
      const sp = Math.hypot(a.vx, a.vz);
      if (sp > 0.05) {
        m.position.x += a.vx * dt; m.position.z += a.vz * dt;
        if (!a.stampede) m.position.x = U.clamp(m.position.x, -36, 36);
        m.rotation.y = U.damp(m.rotation.y, Math.atan2(a.vx, a.vz), 5, dt);
        a.ph += dt * sp * (a.kind === 'boi' ? 3.2 : 6);
      }
      m.position.y = this.h(m.position.x, m.position.z);
      const legs = m.userData.legs, sw = Math.sin(a.ph) * Math.min(1, sp) * 0.5;
      legs[0].rotation.x = sw; legs[3].rotation.x = sw; legs[1].rotation.x = -sw; legs[2].rotation.x = -sw;
      m.userData.head.rotation.x = sp < 0.05 ? 0.35 + Math.sin(time + m.position.x) * 0.1 : 0;
      a.sound -= dt;
      if (a.sound < 0) { a.sound = U.rr(8, 25); if (a.kind === 'boi') SFX.moo(dist); else SFX.bleat(dist); }
    }
    // aves
    for (let i = this.birds.length - 1; i >= 0; i--) {
      const b = this.birds[i]; b.t += dt; b.life -= dt;
      if (b.carcara) { b.dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.35); }
      b.pos.addScaledVector(b.dir, b.speed * dt);
      b.m.position.copy(b.pos); b.m.rotation.y = Math.atan2(b.dir.x, b.dir.z);
      const f = b.carcara ? Math.sin(b.t * 3) * 0.2 : Math.sin(b.t * 18) * 0.9;
      b.m.userData.wl.rotation.z = f; b.m.userData.wr.rotation.z = -f;
      if (b.life < 0) { this.root.remove(b.m); this.birds.splice(i, 1); }
    }
    // calangos correndo pelo chão
    for (const c of this.calangos) {
      if (!c.active) {
        if (Math.random() < dt * 0.08) { c.active = true; c.t = 1.6; const a = Math.random() * 6.28; c.x = ppos.x + Math.cos(a) * 6; c.z = ppos.z - 4 - Math.random() * 6; c.d = Math.random() * 6.28; c.m.visible = true; }
        continue;
      }
      c.t -= dt; c.x += Math.sin(c.d) * 5 * dt; c.z += Math.cos(c.d) * 5 * dt;
      c.m.position.set(c.x, this.h(c.x, c.z), c.z); c.m.rotation.y = c.d + Math.sin(c.t * 30) * 0.2;
      if (c.t < 0) { c.active = false; c.m.visible = false; }
    }
    // itens girando
    for (const it of this.items) { if (it.taken) continue; it.t += dt; it.m.rotation.y = it.t; it.m.position.y = it.y + 0.15 + Math.sin(it.t * 2) * 0.08; }
  }
};
