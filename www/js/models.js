// Modelos 3D construídos em código: cangaceiros, chefões, bichos, vegetação, armas e itens
'use strict';
const MDL = {};
const _matCache = {};
MDL.mat = function (color, o) {
  o = o || {};
  const k = color + JSON.stringify(o);
  if (_matCache[k]) return _matCache[k];
  let m;
  if (o.std) m = new THREE.MeshStandardMaterial({ color, roughness: o.r != null ? o.r : 0.8, metalness: o.m || 0, flatShading: !!o.flat, emissive: o.em || 0x000000, emissiveIntensity: o.ei || 1 });
  else m = new THREE.MeshLambertMaterial({ color, flatShading: !!o.flat, emissive: o.em || 0x000000, side: o.ds ? THREE.DoubleSide : THREE.FrontSide });
  return (_matCache[k] = m);
};
MDL.vcMat = new THREE.MeshLambertMaterial({ vertexColors: true });
MDL.vcMatFlat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

function mesh(geo, mat, x, y, z, parent) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0);
  m.castShadow = true; if (parent) parent.add(m); return m;
}
MDL.mesh = mesh;

// Junta várias geometrias coloridas em uma só (para instanciar)
MDL.merge = function (parts) {
  const pos = [], nor = [], col = [];
  const c = new THREE.Color(), v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const [g0, mtx, color, jitter] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal;
    nm.getNormalMatrix(mtx);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(mtx); pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
      c.set(color);
      if (jitter) { const j = 1 + (Math.random() - 0.5) * jitter; c.r *= j; c.g *= j; c.b *= j; }
      col.push(c.r, c.g, c.b);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.computeBoundingSphere();
  return out;
};
const M4 = () => new THREE.Matrix4();
function tr(x, y, z, rx, ry, rz, sx, sy, sz) {
  const m = new THREE.Matrix4();
  m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(sx || 1, sy || sx || 1, sz || sx || 1));
  return m;
}
// Cilindro entre dois pontos
function limb(a, b, r0, r1, seg) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg || 6);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  m.compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
  return [g, m];
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Junta as peças fixas de cada articulação em uma malha só (menos chamadas de desenho no celular)
MDL.vcStd = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.08 });
MDL.bake = function (root) {
  const nodes = []; root.traverse(n => { if (!n.isMesh) nodes.push(n); });
  for (const n of nodes) {
    const ms = n.children.filter(c => c.isMesh && !c.material.transparent && !c.material.isMeshBasicMaterial);
    if (ms.length < 2) continue;
    const parts = ms.map(m => { m.updateMatrix(); return [m.geometry, m.matrix, m.material.color.getHex()]; });
    const nm = new THREE.Mesh(MDL.merge(parts), MDL.vcStd); nm.castShadow = true;
    ms.forEach(m => { n.remove(m); m.geometry.dispose(); }); n.add(nm);
  }
  return root;
};

// ---------------- VEGETAÇÃO DA CAATINGA ----------------
MDL.veg = {};
MDL.buildVegetation = function () {
  const V3 = MDL.veg;
  // Mandacaru: cacto colunar com braços
  {
    const p = [], green = 0x56763f, g2 = 0x6a8a4c;
    p.push([new THREE.CylinderGeometry(0.17, 0.22, 3.4, 8), tr(0, 1.7, 0), green, .1]);
    p.push([new THREE.SphereGeometry(0.17, 8, 4, 0, 6.3, 0, 1.6), tr(0, 3.4, 0), g2]);
    const arms = [[0.55, 1.4, 0, 1.6], [-0.5, 1.8, 0.1, 1.2], [0.1, 2.1, -0.5, 1.0]];
    for (const [x, y, z, h] of arms) {
      const [g, m] = limb(V(0, y, 0), V(x, y + 0.15, z), 0.12, 0.12, 7); p.push([g, m, green, .1]);
      p.push([new THREE.CylinderGeometry(0.12, 0.13, h, 7), tr(x, y + 0.1 + h / 2, z), green, .1]);
      p.push([new THREE.SphereGeometry(0.12, 7, 3, 0, 6.3, 0, 1.6), tr(x, y + 0.1 + h, z), g2]);
    }
    p.push([new THREE.CylinderGeometry(0.24, 0.3, 0.5, 8), tr(0, 0.25, 0), 0x6f6248]);
    V3.mandacaru = MDL.merge(p);
  }
  // Xique-xique: cacto baixo e espalhado
  {
    const p = [];
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * 6.28 + Math.random(), l = 0.6 + Math.random() * 0.7, tilt = 0.6 + Math.random() * 0.6;
      const end = V(Math.cos(a) * Math.sin(tilt) * l, Math.cos(tilt) * l + 0.1, Math.sin(a) * Math.sin(tilt) * l);
      const [g, m] = limb(V(0, 0.05, 0), end, 0.08, 0.07, 6); p.push([g, m, 0x7c9a6a, .15]);
    }
    V3.xique = MDL.merge(p);
  }
  // Catingueira seca: galhos cinzentos sem folhas
  {
    const p = [], bark = 0xb4ab9c;
    const branch = (a, dir, len, r, depth) => {
      const b = a.clone().add(dir.clone().multiplyScalar(len));
      const [g, m] = limb(a, b, r, r * 0.65, 5); p.push([g, m, bark, .12]);
      if (depth <= 0) { if (Math.random() < .5) p.push([new THREE.IcosahedronGeometry(0.25, 0), tr(b.x, b.y, b.z, 0, 0, 0, 1, .6, 1), 0x7a7a45, .2]); return; }
      for (let i = 0; i < 2 + (Math.random() < .4); i++) {
        const nd = dir.clone().add(V((Math.random() - .5) * 1.3, 0.25 + Math.random() * .3, (Math.random() - .5) * 1.3)).normalize();
        branch(b, nd, len * 0.68, r * 0.65, depth - 1);
      }
    };
    branch(V(0, 0, 0), V(0.05, 1, 0), 1.4, 0.12, 3);
    V3.catingueira = MDL.merge(p);
  }
  // Juazeiro: árvore sempre verde de copa densa
  {
    const p = [];
    const [g, m] = limb(V(0, 0, 0), V(0.2, 1.8, 0), 0.22, 0.16, 7); p.push([g, m, 0x5b4a38, .1]);
    const [g2, m2] = limb(V(0.2, 1.6, 0), V(-0.6, 2.4, 0.3), 0.12, 0.08, 6); p.push([g2, m2, 0x5b4a38]);
    const blobs = [[0, 2.8, 0, 1.6], [1, 2.5, 0.4, 1.1], [-0.9, 2.6, -0.3, 1.2], [0.2, 3.4, -0.5, 1.0], [-0.3, 2.4, 0.9, 1.0]];
    for (const [x, y, z, s] of blobs) p.push([new THREE.IcosahedronGeometry(s, 1), tr(x, y, z, Math.random(), Math.random(), 0, 1, 0.7, 1), 0x46703a, .25]);
    V3.juazeiro = MDL.merge(p);
  }
  // Arbusto seco
  {
    const p = [];
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * 6.28, l = 0.7 + Math.random() * 0.8;
      const [g, m] = limb(V(0, 0, 0), V(Math.cos(a) * l * .6, l, Math.sin(a) * l * .6), 0.035, 0.015, 4);
      p.push([g, m, 0x8e7d64, .2]);
    }
    for (let i = 0; i < 4; i++) p.push([new THREE.IcosahedronGeometry(0.28, 0), tr((Math.random() - .5) * .8, .5 + Math.random() * .5, (Math.random() - .5) * .8), 0x8b8a4a, .25]);
    V3.arbusto = MDL.merge(p);
  }
  // Macambira: bromélia espinhenta
  {
    const p = [];
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * 6.28, t = 0.5 + (i % 3) * 0.25;
      p.push([new THREE.ConeGeometry(0.06, 0.9, 3), tr(Math.cos(a) * .25, 0.35, Math.sin(a) * .25, Math.sin(a) * t, 0, -Math.cos(a) * t), i % 4 ? 0x7f8f3e : 0xa0562e, .15]);
    }
    V3.macambira = MDL.merge(p);
  }
  // Jurema: moita densa que precisa de facão
  {
    const p = [];
    for (let i = 0; i < 7; i++) p.push([new THREE.IcosahedronGeometry(0.55 + Math.random() * .25, 1), tr((Math.random() - .5) * 1.1, 0.6 + Math.random() * .6, (Math.random() - .5) * 1.1, Math.random(), Math.random(), 0, 1, .8, 1), 0x5f6236, .3]);
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * 6.28;
      const [g, m] = limb(V(0, 0, 0), V(Math.cos(a) * 1.1, 1.3 + Math.random() * .6, Math.sin(a) * 1.1), 0.04, 0.015, 4);
      p.push([g, m, 0x4a3e30]);
    }
    V3.jurema = MDL.merge(p);
  }
  // Capim seco
  {
    const p = [];
    for (let i = 0; i < 9; i++) {
      const a = Math.random() * 6.28;
      p.push([new THREE.ConeGeometry(0.03, 0.55 + Math.random() * .3, 3), tr(Math.cos(a) * .12, 0.3, Math.sin(a) * .12, Math.sin(a) * .4, 0, -Math.cos(a) * .4), 0xc8b071, .25]);
    }
    V3.capim = MDL.merge(p);
  }
  // Pedras: 4 variações deformadas com cor de granito
  V3.rocks = [];
  for (let k = 0; k < 4; k++) {
    const g = new THREE.IcosahedronGeometry(1, 1).toNonIndexed();
    const p = g.attributes.position, seen = {};
    const off = Math.random() * 100;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), key = x.toFixed(3) + y.toFixed(3) + z.toFixed(3);
      let s = seen[key];
      if (s == null) s = seen[key] = 0.75 + U.fbm(x * 1.5 + off, z * 1.5 + y * 1.2, 3) * 0.45;
      p.setXYZ(i, x * s, Math.max(-0.3, y) * s, z * s);
    }
    const base = [0x7a7268, 0x86705e, 0x6e6862, 0x8c7a66][k];
    V3.rocks.push(MDL.merge([[g, M4(), base, .18]]));
  }
};

// ---------------- CANGACEIRO ----------------
function halfMoon(r, depth) {
  const s = new THREE.Shape();
  s.moveTo(-r, 0); s.absarc(0, 0, r, Math.PI, 0, true); s.lineTo(r * 0.55, 0); s.absarc(0, 0, r * 0.55, 0, Math.PI, false); s.lineTo(-r, 0);
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
}
function star6(r) {
  const s = new THREE.Shape();
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + Math.PI / 2, rr = i % 2 ? r * 0.5 : r; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  return new THREE.ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: false });
}
MDL.hat = function (scale, extra) {
  const g = new THREE.Group(), leather = MDL.mat(0x6b4426, { std: 1, r: .7 }), gold = MDL.mat(0xd9b24a, { std: 1, m: .8, r: .3 });
  mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.13, 10), leather, 0, 0.06, 0, g);
  const front = mesh(halfMoon(0.3, 0.018), MDL.mat(0x7a4e2b, { std: 1, r: .7 }), 0, 0.02, 0.09, g);
  const back = mesh(halfMoon(0.27, 0.018), leather, 0, 0.02, -0.11, g);
  front.rotation.x = -0.12; back.rotation.x = 0.12;
  const st = mesh(star6(0.075), gold, 0, 0.17, 0.112, g); st.rotation.x = -0.12;
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.12 + i * 0.127);
    const c = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.008, 8), gold, Math.cos(a) * 0.24, 0.02 + Math.sin(a) * 0.24, 0.115, g); c.rotation.x = Math.PI / 2;
  }
  if (extra === 'chifres') {
    for (const sx of [-1, 1]) {
      const h = new THREE.Group(); h.position.set(sx * 0.14, 0.1, 0); g.add(h);
      let prev = V(0, 0, 0);
      for (let i = 1; i <= 4; i++) {
        const p = V(sx * (i * 0.09), Math.sin(i * 0.55) * 0.16, -i * 0.01);
        const [geo, m] = limb(prev, p, 0.055 - i * 0.012 + 0.012, 0.055 - i * 0.012, 6);
        const ms = new THREE.Mesh(geo, MDL.mat(0xe8dcc0, { std: 1, r: .5 })); ms.applyMatrix4(m); ms.castShadow = true; h.add(ms); prev = p;
      }
    }
  }
  g.scale.setScalar(scale || 1);
  return g;
};

MDL.rifle = function (kind) {
  const g = new THREE.Group(), wood = MDL.mat(0x6e4325, { std: 1, r: .6 }), metal = MDL.mat(0x2b2b2e, { std: 1, m: .7, r: .4 });
  mesh(new THREE.BoxGeometry(0.06, 0.09, 0.75), wood, 0, 0, 0.05, g);
  mesh(new THREE.BoxGeometry(0.05, 0.12, 0.22), wood, 0, -0.03, -0.38, g);
  const b = mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.62, 6), metal, 0, 0.03, 0.62, g); b.rotation.x = Math.PI / 2;
  if (kind === 'bacamarte') { const m = mesh(new THREE.CylinderGeometry(0.06, 0.025, 0.14, 8), metal, 0, 0.03, 0.95, g); m.rotation.x = Math.PI / 2; }
  g.userData.muzzle = new THREE.Object3D(); g.userData.muzzle.position.set(0, 0.03, kind === 'bacamarte' ? 1.03 : 0.94); g.add(g.userData.muzzle);
  return g;
};
MDL.punhal = function (len) {
  const g = new THREE.Group();
  mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.13, 6), MDL.mat(0x3b2a1a), 0, 0, 0, g);
  mesh(new THREE.BoxGeometry(0.09, 0.015, 0.025), MDL.mat(0xd9b24a, { std: 1, m: .8, r: .3 }), 0, 0.07, 0, g);
  const s = new THREE.Shape(); s.moveTo(-0.022, 0); s.lineTo(0.022, 0); s.lineTo(0.008, len * 0.85); s.lineTo(0, len); s.lineTo(-0.008, len * 0.85); s.lineTo(-0.022, 0);
  const bl = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false }), MDL.mat(0xd8dde2, { std: 1, m: .9, r: .25 }), 0, 0.075, -0.003, g);
  return g;
};

// opts: {tipo, escala, roupa, pele, chapeu, barriga, orelhas, cabecaGrande, oculos, cigarro, arma}
MDL.cangaceiro = function (o) {
  o = o || {};
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const cloth = MDL.mat(o.roupa || U.pick([0x8a7550, 0x7d6a47, 0x947d55, 0x6f6a4a]), { std: 1, r: .9 });
  const skin = MDL.mat(o.pele || U.pick([0x8d5a3b, 0xa06a45, 0x7a4b30, 0xb07a52]), { std: 1, r: .7 });
  const leather = MDL.mat(0x5a3820, { std: 1, r: .7 }), dark = MDL.mat(0x2a2018, { std: 1 });
  const lenco = MDL.mat(o.lenco || U.pick([0xa3241c, 0x2d4f9a, 0xb8862b, 0x7a1d4a]), { std: 1, r: .8 });
  const gold = MDL.mat(0xd9b24a, { std: 1, m: .8, r: .35 });
  const P = {};
  const hips = P.hips = new THREE.Group(); hips.position.y = 0.95; body.add(hips);
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(sx * 0.11, 0, 0); hips.add(leg);
    mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.48, 7), cloth, 0, -0.24, 0, leg);
    const shin = new THREE.Group(); shin.position.y = -0.48; leg.add(shin);
    mesh(new THREE.CylinderGeometry(0.072, 0.06, 0.42, 7), cloth, 0, -0.21, 0, shin);
    mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.12, 7), leather, 0, -0.36, 0, shin); // perneira
    mesh(new THREE.BoxGeometry(0.1, 0.05, 0.24), leather, 0, -0.45, 0.05, shin); // alpercata
    P[sx < 0 ? 'legL' : 'legR'] = leg; P[sx < 0 ? 'shinL' : 'shinR'] = shin;
  }
  const torso = P.torso = new THREE.Group(); hips.add(torso);
  const belly = o.barriga ? 1.5 : 1;
  mesh(new THREE.BoxGeometry(0.42 * (o.magro ? .85 : 1), 0.56, 0.24), cloth, 0, 0.3, 0, torso);
  if (o.barriga) { const b = mesh(new THREE.SphereGeometry(0.3, 12, 10), cloth, 0, 0.2, 0.12, torso); b.scale.set(1.1, 1, 1); }
  mesh(new THREE.BoxGeometry(0.45 * belly, 0.08, 0.27 * belly), leather, 0, 0.04, o.barriga ? 0.06 : 0, torso); // cinturão
  for (let i = -2; i <= 2; i++) mesh(new THREE.BoxGeometry(0.02, 0.05, 0.02), gold, i * 0.07, 0.04, 0.14 * belly + (o.barriga ? .06 : 0), torso);
  for (const sx of [-1, 1]) { // cartucheiras cruzadas
    const c = mesh(new THREE.BoxGeometry(0.07, 0.72, 0.05), leather, 0, 0.3, 0.13 + (o.barriga ? .08 : 0), torso); c.rotation.z = sx * 0.62;
    for (let k = -3; k <= 3; k++) { const b = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 5), gold, Math.sin(sx * 0.62) * -k * 0.09, 0.3 + Math.cos(0.62) * k * 0.09, 0.16 + (o.barriga ? .08 : 0), torso); b.rotation.z = sx * 0.62; }
  }
  const bag = mesh(new THREE.BoxGeometry(0.08, 0.2, 0.22), MDL.mat(0x9b7b4a, { std: 1 }), -0.26, 0.1, 0, torso); // bornal
  const scarf = mesh(new THREE.TorusGeometry(0.1, 0.04, 6, 10), lenco, 0, 0.58, 0, torso); scarf.rotation.x = Math.PI / 2;
  mesh(new THREE.ConeGeometry(0.07, 0.16, 4), lenco, 0, 0.5, 0.11, torso).rotation.x = Math.PI;
  const head = P.head = new THREE.Group(); head.position.y = 0.66; torso.add(head);
  const hs = o.cabecaGrande ? 2.1 : 1;
  mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 6), skin, 0, 0.02, 0, head);
  const skull = mesh(new THREE.SphereGeometry(0.125, 12, 10), skin, 0, 0.14 * (hs > 1 ? 1.6 : 1), 0, head); skull.scale.set(hs, hs * 1.08, hs);
  const hy = 0.14 * (hs > 1 ? 1.6 : 1);
  P.headY = hy; P.headR = 0.13 * hs;
  for (const sx of [-1, 1]) mesh(new THREE.SphereGeometry(0.016 * Math.sqrt(hs), 6, 4), dark, sx * 0.045 * hs, hy + 0.02 * hs, 0.112 * hs, head);
  if (!o.semBarba) { const bd = mesh(new THREE.SphereGeometry(0.1 * hs, 10, 6, 0, 6.3, 1.6, 1.2), MDL.mat(0x1d1510), 0, hy + 0.0, 0.03 * hs, head); bd.scale.set(1.05, 1.1, 1.1); }
  mesh(new THREE.ConeGeometry(0.02 * hs, 0.05 * hs, 4), skin, 0, hy - 0.005 * hs, 0.13 * hs, head).rotation.x = Math.PI / 2; // nariz
  if (o.orelhas) for (const sx of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.16, 10, 8), MDL.mat(0xb88a5a, { std: 1, flat: true }), sx * 0.2, hy + 0.03, -0.01, head); e.scale.set(0.18, 1, 0.75); e.rotation.z = sx * -0.35; }
  if (o.oculos) {
    const blk = MDL.mat(0x111111, { std: 1, m: .5, r: .3 }), lens = new THREE.MeshStandardMaterial({ color: 0xbfe0ff, transparent: true, opacity: .35, roughness: .05, metalness: .2 });
    for (const sx of [-1, 1]) {
      const f = mesh(new THREE.TorusGeometry(0.075, 0.01, 6, 16), blk, sx * 0.095, hy + 0.04 * hs, 0.255, head);
      mesh(new THREE.CircleGeometry(0.075, 16), lens, sx * 0.095, hy + 0.04 * hs, 0.255, head);
      const arm = mesh(new THREE.BoxGeometry(0.008, 0.008, 0.2), blk, sx * 0.17, hy + 0.04 * hs, 0.16, head);
    }
    mesh(new THREE.BoxGeometry(0.05, 0.01, 0.01), blk, 0, hy + 0.05 * hs, 0.255, head);
  }
  if (o.cigarro) {
    const cg = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.11, 5), MDL.mat(0xf1ece0), 0.06, hy - 0.09, 0.27, head); cg.rotation.set(Math.PI / 2 - 0.25, 0, 0.3);
    const ember = mesh(new THREE.SphereGeometry(0.013, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff5a1a }), 0.075, hy - 0.075, 0.325, head);
    P.ember = ember;
  }
  if (o.cicatriz) mesh(new THREE.BoxGeometry(0.012, 0.11, 0.01), MDL.mat(0x6a1a14), 0.05, hy + 0.03, 0.123, head).rotation.z = 0.5;
  const hat = P.hat = MDL.hat(hs > 1 ? 1.9 : 1, o.chapeu);
  hat.position.y = hy + (hs > 1 ? 0.3 : 0.1); head.add(hat);
  // braços
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(sx * (o.barriga ? 0.3 : 0.25), 0.52, 0); torso.add(arm);
    mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.3, 6), cloth, 0, -0.15, 0, arm);
    const fore = new THREE.Group(); fore.position.y = -0.3; arm.add(fore);
    mesh(new THREE.CylinderGeometry(0.052, 0.045, 0.27, 6), cloth, 0, -0.135, 0, fore);
    mesh(new THREE.SphereGeometry(0.05, 6, 5), skin, 0, -0.29, 0, fore);
    P[sx < 0 ? 'armL' : 'armR'] = arm; P[sx < 0 ? 'foreL' : 'foreR'] = fore;
  }
  if (o.arma === 'punhal' || o.arma === 'facas') {
    const k = MDL.punhal(o.punhalGrande ? 0.65 : 0.28); k.position.y = -0.3; k.rotation.x = Math.PI / 2; P.foreR.add(k); P.weapon = k;
    if (o.arma === 'facas') { const k2 = MDL.punhal(0.28); k2.position.y = -0.3; k2.rotation.x = Math.PI / 2; P.foreL.add(k2); }
  } else {
    const gun = MDL.rifle(o.arma); gun.position.set(0.04, 0.38, 0.22); torso.add(gun); P.gun = gun; P.muzzle = gun.userData.muzzle;
  }
  const s = o.escala || 1; root.scale.setScalar(s);
  MDL.bake(root);
  root.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return { root, body, P, scale: s, hs };
};

// Pose procedural do cangaceiro
MDL.pose = function (c, st) {
  const P = c.P, w = st.walk || 0, ph = st.phase || 0, aim = st.aim || 0, cr = st.crouch || 0;
  const sw = Math.sin(ph) * w;
  P.legL.rotation.x = sw * 0.7 - cr * 1.2; P.legR.rotation.x = -sw * 0.7 - cr * 0.3;
  P.shinL.rotation.x = Math.max(0, -Math.sin(ph + 1) * w) * 0.9 + cr * 1.9; P.shinR.rotation.x = Math.max(0, Math.sin(ph + 1) * w) * 0.9 + cr * 0.9;
  P.hips.position.y = 0.95 - cr * 0.42 + Math.abs(Math.cos(ph)) * w * 0.04;
  P.torso.rotation.x = cr * 0.25 + (st.lean || 0);
  P.torso.rotation.y = st.twist || 0;
  if (P.gun) {
    const a = aim;
    P.armR.rotation.x = U.lerp(sw * 0.5, -1.25, a); P.foreR.rotation.x = U.lerp(-0.3, -0.5, a);
    P.armL.rotation.x = U.lerp(-sw * 0.5 - 0.6, -1.45, a); P.armL.rotation.z = U.lerp(0, -0.45, a); P.foreL.rotation.x = U.lerp(-0.8, -0.1, a);
    P.gun.position.set(U.lerp(0.18, 0.06, a), U.lerp(0.15, 0.45, a), U.lerp(0.12, 0.25, a));
    P.gun.rotation.x = U.lerp(-0.9, 0, a) - (st.recoil || 0) * 0.4; P.gun.rotation.z = U.lerp(0.4, 0, a);
  } else {
    const sl = st.slash || 0;
    P.armR.rotation.x = U.lerp(sw * 0.6 - 0.5, -2.6, sl); P.armR.rotation.z = U.lerp(0, 0.3, sl);
    P.foreR.rotation.x = U.lerp(-0.8, 0.2, sl);
    P.armL.rotation.x = -sw * 0.6 - 0.5 - (st.throwL || 0) * 2; P.foreL.rotation.x = -0.8;
  }
};

// ---------------- BICHOS ----------------
MDL.boi = function () {
  const g = new THREE.Group(), c = U.pick([0xe6e0d4, 0xd8d2c8, 0xbfb6a8, 0x8a6a4a]), m = MDL.mat(c, { std: 1, r: .9 }), dk = MDL.mat(0x2b2420, { std: 1 });
  const body = mesh(new THREE.BoxGeometry(0.7, 0.75, 1.6), m, 0, 1.05, 0, g);
  mesh(new THREE.SphereGeometry(0.25, 8, 6), m, 0, 1.45, 0.45, g).scale.set(1, 1, .9); // cupim
  mesh(new THREE.BoxGeometry(0.2, 0.35, 0.5), m, 0, 0.72, 0.5, g); // barbela
  const head = new THREE.Group(); head.position.set(0, 1.35, 0.85); g.add(head);
  mesh(new THREE.BoxGeometry(0.3, 0.32, 0.5), m, 0, 0, 0.15, head).rotation.x = 0.5;
  mesh(new THREE.BoxGeometry(0.24, 0.18, 0.12), dk, 0, -0.2, 0.36, head);
  for (const sx of [-1, 1]) {
    mesh(new THREE.BoxGeometry(0.22, 0.06, 0.12), m, sx * 0.22, 0.05, 0, head).rotation.z = sx * -0.4;
    mesh(new THREE.ConeGeometry(0.035, 0.18, 5), MDL.mat(0xd8cfb0), sx * 0.12, 0.2, -0.02, head).rotation.z = sx * -0.6;
  }
  const legs = [];
  for (const [x, z] of [[-0.25, 0.6], [0.25, 0.6], [-0.25, -0.6], [0.25, -0.6]]) {
    const l = new THREE.Group(); l.position.set(x, 0.75, z); g.add(l);
    mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.75, 6), m, 0, -0.37, 0, l); mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.08, 6), dk, 0, -0.72, 0, l);
    legs.push(l);
  }
  const tail = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 4), m, 0, 0.95, -0.85, g); tail.rotation.x = 0.2;
  MDL.bake(g); g.userData = { legs, head, tail, h: 1.5, r: 0.9 };
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
};
MDL.cabra = function () {
  const g = new THREE.Group(), cols = [0x6a4a30, 0xe8e2d6, 0x2a2420, 0xa27a4a];
  const m = MDL.mat(U.pick(cols), { std: 1 }), m2 = MDL.mat(U.pick(cols), { std: 1 });
  mesh(new THREE.BoxGeometry(0.35, 0.38, 0.8), m, 0, 0.62, 0, g);
  mesh(new THREE.BoxGeometry(0.36, 0.2, 0.3), m2, 0, 0.72, -0.1, g);
  const head = new THREE.Group(); head.position.set(0, 0.9, 0.42); g.add(head);
  mesh(new THREE.BoxGeometry(0.16, 0.2, 0.32), m, 0, 0, 0.08, head).rotation.x = 0.6;
  mesh(new THREE.ConeGeometry(0.03, 0.15, 4), m2, 0, -0.2, 0.18, head).rotation.x = Math.PI; // barbicha
  for (const sx of [-1, 1]) { const h = mesh(new THREE.ConeGeometry(0.025, 0.22, 4), MDL.mat(0x4a4038), sx * 0.05, 0.16, -0.06, head); h.rotation.x = -0.8; mesh(new THREE.BoxGeometry(0.12, 0.04, 0.06), m2, sx * 0.1, 0.05, -0.02, head); }
  const legs = [];
  for (const [x, z] of [[-0.12, 0.3], [0.12, 0.3], [-0.12, -0.3], [0.12, -0.3]]) {
    const l = new THREE.Group(); l.position.set(x, 0.45, z); g.add(l);
    mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.45, 5), m, 0, -0.22, 0, l); legs.push(l);
  }
  MDL.bake(g); g.userData = { legs, head, h: 0.95, r: 0.45 };
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
};
MDL.ave = function (carcara) {
  const g = new THREE.Group(), s = carcara ? 1.8 : 1;
  const c = carcara ? 0x3a2a20 : U.pick([0xd8d8d0, 0x9a9a98, 0xbfb8a8]);
  const m = new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide });
  mesh(new THREE.ConeGeometry(0.06 * s, 0.32 * s, 5), m, 0, 0, 0, g).rotation.x = Math.PI / 2;
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.08 * s, 0, 0, -0.08 * s, 0.4 * s, 0, -0.05 * s], 3)); wg.computeVertexNormals();
  const wl = new THREE.Mesh(wg, m), wr = new THREE.Mesh(wg, m); wr.scale.x = -1; g.add(wl, wr);
  if (carcara) mesh(new THREE.SphereGeometry(0.06, 6, 4), MDL.mat(0xe8dcc8), 0, 0.03, 0.2, g);
  g.userData = { wl, wr };
  return g;
};
MDL.calango = function () {
  const g = new THREE.Group(), m = MDL.mat(0x7a6a3a, { std: 1 });
  mesh(new THREE.BoxGeometry(0.08, 0.05, 0.3), m, 0, 0.04, 0, g);
  mesh(new THREE.ConeGeometry(0.025, 0.35, 4), m, 0, 0.03, -0.3, g).rotation.x = -Math.PI / 2;
  mesh(new THREE.BoxGeometry(0.06, 0.04, 0.09), MDL.mat(0x8a3a20, { std: 1 }), 0, 0.05, 0.18, g);
  return g;
};

// ---------------- CONSTRUÇÕES ----------------
MDL.casa = function () {
  const p = [], taipa = 0xb98a5c, telha = 0xa8492e;
  p.push([new THREE.BoxGeometry(6, 3, 4.5), tr(0, 1.5, 0), taipa, .08]);
  const roof = new THREE.CylinderGeometry(0.01, 3.4, 1.6, 4, 1); // telhado de duas águas aproximado
  p.push([roof, tr(0, 3.8, 0, 0, Math.PI / 4, 0, 1.25, 1, 0.95), telha, .1]);
  p.push([new THREE.BoxGeometry(1.1, 2, 0.1), tr(0, 1, 2.27), 0x4a3020]);
  p.push([new THREE.BoxGeometry(0.8, 0.8, 0.1), tr(-1.9, 1.8, 2.27), 0x3a2818]);
  p.push([new THREE.BoxGeometry(0.8, 0.8, 0.1), tr(1.9, 1.8, 2.27), 0x3a2818]);
  p.push([new THREE.BoxGeometry(6.1, 0.3, 4.6), tr(0, 0.15, 0), 0x8a6a4a]);
  return MDL.merge(p);
};
MDL.cerca = function () { // 6 m de cerca de varas
  const p = [];
  for (let i = 0; i <= 6; i++) p.push([new THREE.CylinderGeometry(0.05, 0.06, 1.4 + Math.random() * .3, 5), tr(i - 3, 0.7, 0, (Math.random() - .5) * .1, 0, (Math.random() - .5) * .15), 0x7a6a55, .2]);
  for (const y of [0.45, 0.9, 1.25]) p.push([new THREE.CylinderGeometry(0.035, 0.035, 6.2, 5), tr(0, y, 0, 0, 0, Math.PI / 2 + (Math.random() - .5) * .05), 0x8d7c62, .2]);
  return MDL.merge(p);
};
MDL.cruz = function () {
  return MDL.merge([[new THREE.BoxGeometry(0.12, 1.6, 0.1), tr(0, 0.8, 0), 0x6a5038], [new THREE.BoxGeometry(0.8, 0.1, 0.1), tr(0, 1.2, 0), 0x6a5038],
  [new THREE.DodecahedronGeometry(0.5, 0), tr(0, 0.15, 0, 0, 0, 0, 1.3, .4, 1.3), 0x9a948a, .2]]);
};
MDL.fogueira = function () {
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) { const l = mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.9, 5), MDL.mat(0x3a2a1a), 0, 0.15, 0, g); l.rotation.set(1.2, i * 1.05, 0); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; mesh(new THREE.DodecahedronGeometry(0.14, 0), MDL.mat(0x6a6460), Math.cos(a) * .6, 0.06, Math.sin(a) * .6, g); }
  const fire = new THREE.Sprite(new THREE.SpriteMaterial({ map: U.tex(U.radial('rgba(255,230,140,1)', 'rgba(255,80,0,0)')), blending: THREE.AdditiveBlending, depthWrite: false }));
  fire.scale.set(1.3, 1.8, 1); fire.position.y = 0.7; g.add(fire);
  const light = new THREE.PointLight(0xff8a3a, 6, 14, 1.6); light.position.y = 1; g.add(light);
  g.userData = { fire, light };
  return g;
};

// ---------------- ITENS ----------------
MDL.item = function (kind) {
  const g = new THREE.Group();
  if (kind === 'saude') {
    mesh(new THREE.BoxGeometry(0.5, 0.32, 0.36), MDL.mat(0xf4f4f0, { std: 1, r: .4 }), 0, 0.16, 0, g);
    const red = MDL.mat(0xd01818, { std: 1, em: 0x500000 });
    for (const [x, y, z, w, h, d] of [[0, 0.325, 0, 0.3, 0.01, 0.09], [0, 0.325, 0, 0.09, 0.01, 0.26], [0, 0.16, 0.185, 0.24, 0.07, 0.01], [0, 0.16, 0.185, 0.07, 0.22, 0.01], [0, 0.16, -0.185, 0.24, 0.07, 0.01], [0, 0.16, -0.185, 0.07, 0.22, 0.01]])
      mesh(new THREE.BoxGeometry(w, h, d), red, x, y, z, g);
    mesh(new THREE.BoxGeometry(0.2, 0.04, 0.04), MDL.mat(0x888888, { std: 1, m: .6 }), 0, 0.35, 0, g);
  } else if (kind === 'municao') {
    mesh(new THREE.BoxGeometry(0.5, 0.28, 0.32), MDL.mat(0x6a4a2a, { std: 1 }), 0, 0.14, 0, g);
    for (let i = 0; i < 6; i++) mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 6), MDL.mat(0xd9a84a, { std: 1, m: .8, r: .3 }), -0.15 + i * 0.06, 0.33, 0, g);
  } else if (kind === 'vida') { // patuá
    mesh(new THREE.BoxGeometry(0.22, 0.26, 0.06), MDL.mat(0x6b3a1a, { std: 1 }), 0, 0.4, 0, g);
    mesh(star6(0.09), MDL.mat(0xffd24a, { std: 1, m: .8, r: .3, em: 0x6a4a00 }), 0, 0.42, 0.031, g);
    const cord = mesh(new THREE.TorusGeometry(0.14, 0.008, 4, 16, Math.PI), MDL.mat(0x2a1a10), 0, 0.52, 0, g);
  }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: U.tex(U.radial(kind === 'saude' ? 'rgba(255,90,90,.7)' : kind === 'vida' ? 'rgba(255,220,90,.8)' : 'rgba(255,230,150,.6)', 'rgba(0,0,0,0)')), blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.set(1.4, 1.4, 1); glow.position.y = 0.3; g.add(glow);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
};

MDL.dinamite = function () {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.28, 6), MDL.mat(0xb02018, { std: 1 }), (i - 1) * 0.07, 0, 0, g);
  mesh(new THREE.BoxGeometry(0.24, 0.04, 0.08), MDL.mat(0x3a2a1a), 0, 0, 0, g);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: U.tex(U.radial('rgba(255,255,200,1)', 'rgba(255,120,0,0)')), blending: THREE.AdditiveBlending, depthWrite: false }));
  sp.scale.set(0.35, 0.35, 1); sp.position.y = 0.2; g.add(sp); g.userData.spark = sp;
  return g;
};
MDL.cabaca = function () {
  const g = new THREE.Group(), m = MDL.mat(0x6a7a2a, { std: 1 });
  mesh(new THREE.SphereGeometry(0.16, 8, 6), m, 0, 0, 0, g); mesh(new THREE.SphereGeometry(0.1, 8, 6), m, 0, 0.18, 0, g);
  return g;
};

// ---------------- ARMAS EM PRIMEIRA PESSOA ----------------
MDL.viewArms = function () {
  const farda = MDL.mat(0x6f6a45, { std: 1, r: .9 }), pele = MDL.mat(0xb07850, { std: 1, r: .6 }), punho = MDL.mat(0x5d5838, { std: 1 });
  const wood = MDL.mat(0x7a4a28, { std: 1, r: .5 }), metal = MDL.mat(0x2c2d30, { std: 1, m: .85, r: .35 }), brass = MDL.mat(0xc9a050, { std: 1, m: .8, r: .3 });
  const steel = MDL.mat(0xcfd4d8, { std: 1, m: .9, r: .2 });
  const arm = (parent, side) => { // antebraço + mão
    const a = new THREE.Group(); parent.add(a);
    const s = mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.42, 8), farda, 0, 0, 0.21, a); s.rotation.x = Math.PI / 2;
    const cuff = mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.05, 8), punho, 0, 0, 0.02, a); cuff.rotation.x = Math.PI / 2;
    const h = mesh(new THREE.BoxGeometry(0.08, 0.05, 0.1), pele, 0, 0, -0.03, a);
    for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(0.016, 0.02, 0.06), pele, -0.03 + i * 0.02, 0.02, -0.08, a).rotation.x = 0.8;
    return a;
  };
  // FUZIL (Mauser de ferrolho)
  const fuzil = new THREE.Group();
  mesh(new THREE.BoxGeometry(0.05, 0.07, 0.55), wood, 0, -0.02, -0.12, fuzil);
  mesh(new THREE.BoxGeometry(0.05, 0.11, 0.3), wood, 0, -0.04, 0.27, fuzil).rotation.x = -0.15;
  mesh(new THREE.BoxGeometry(0.045, 0.05, 0.22), metal, 0, 0.03, 0.06, fuzil);
  const barrel = mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.75, 8), metal, 0, 0.025, -0.55, fuzil); barrel.rotation.x = Math.PI / 2;
  mesh(new THREE.BoxGeometry(0.006, 0.025, 0.01), metal, 0, 0.05, -0.9, fuzil); // massa de mira
  mesh(new THREE.BoxGeometry(0.03, 0.015, 0.03), metal, 0, 0.06, 0.02, fuzil); // alça de mira
  const boltG = new THREE.Group(); boltG.position.set(0.03, 0.04, 0.08); fuzil.add(boltG);
  const bh = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 6), metal, 0.04, 0, 0, boltG); bh.rotation.z = Math.PI / 2;
  mesh(new THREE.SphereGeometry(0.016, 8, 6), metal, 0.08, 0, 0, boltG);
  mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.5, 4), MDL.mat(0x3a2a1a), -0.03, -0.05, -0.1, fuzil).rotation.x = Math.PI / 2; // bandoleira
  const fR = arm(fuzil, 1); fR.position.set(0.03, -0.06, 0.2); fR.rotation.set(-0.3, -0.25, 0);
  const fL = arm(fuzil, -1); fL.position.set(-0.04, -0.05, -0.28); fL.rotation.set(-0.15, 0.55, 0.2);
  fuzil.userData = { bolt: boltG, muzzle: new THREE.Object3D(), hip: V(0.21, -0.21, -0.62), ads: V(0, -0.062, -0.5), handR: fR };
  fuzil.userData.muzzle.position.set(0, 0.025, -0.95); fuzil.add(fuzil.userData.muzzle);
  // REVÓLVER
  const rev = new THREE.Group();
  const rb = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 8), metal, 0, 0.03, -0.12, rev); rb.rotation.x = Math.PI / 2;
  const cyl = mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.06, 6), metal, 0, 0.015, 0.0, rev); cyl.rotation.x = Math.PI / 2;
  mesh(new THREE.BoxGeometry(0.03, 0.05, 0.1), metal, 0, 0.025, 0.01, rev);
  mesh(new THREE.BoxGeometry(0.035, 0.11, 0.05), MDL.mat(0x5a3a22, { std: 1, r: .5 }), 0, -0.05, 0.06, rev).rotation.x = -0.35;
  mesh(new THREE.BoxGeometry(0.005, 0.015, 0.008), metal, 0, 0.05, -0.21, rev);
  const rR = arm(rev, 1); rR.position.set(0.0, -0.08, 0.09); rR.rotation.set(-0.35, 0, 0);
  const rL = arm(rev, -1); rL.position.set(-0.03, -0.09, 0.1); rL.rotation.set(-0.3, 0.3, 0.3);
  rev.userData = { cyl, muzzle: new THREE.Object3D(), hip: V(0.17, -0.17, -0.48), ads: V(0, -0.05, -0.42) };
  rev.userData.muzzle.position.set(0, 0.03, -0.23); rev.add(rev.userData.muzzle);
  // FACÃO
  const fac = new THREE.Group();
  mesh(new THREE.BoxGeometry(0.035, 0.035, 0.13), MDL.mat(0x3a2414, { std: 1 }), 0, 0, 0.05, fac);
  mesh(new THREE.BoxGeometry(0.04, 0.045, 0.012), brass, 0, 0, -0.02, fac);
  const bs = new THREE.Shape(); bs.moveTo(0, 0); bs.lineTo(0.045, 0); bs.lineTo(0.055, 0.42); bs.quadraticCurveTo(0.03, 0.52, -0.01, 0.48); bs.lineTo(0, 0);
  const blade = mesh(new THREE.ExtrudeGeometry(bs, { depth: 0.004, bevelEnabled: false }), steel, -0.02, 0, -0.02, fac); blade.rotation.x = -Math.PI / 2; blade.rotation.z = 0; blade.rotation.y = 0;
  blade.rotation.set(-Math.PI / 2, 0, 0); blade.position.set(-0.025, 0.002, -0.02);
  const cR = arm(fac, 1); cR.position.set(0, -0.01, 0.12); cR.rotation.set(-0.2, 0, 0);
  fac.userData = { hip: V(0.24, -0.24, -0.5) };
  for (const w of [fuzil, rev, fac]) w.traverse(o => { if (o.isMesh) { o.castShadow = false; } });
  return { fuzil, revolver: rev, facao: fac };
};
