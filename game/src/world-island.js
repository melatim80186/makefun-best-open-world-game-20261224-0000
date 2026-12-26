// TIDEPOST world: one dense island, six named districts, landmarks on the horizon.
// The map the player reads is drawn from these same coordinates, so map and world agree.
import * as THREE from 'three';

export const DISTRICTS = [
  { id: 'harbor',  name: 'Harbor Steps',  x: -70,  z: 248, color: '#ffb35c', palette: [0xf6c177, 0xebbcba, 0xf2e3c6, 0xe08e6d, 0x9ccfd8], blurb: 'Post office · cranes · fuel' },
  { id: 'market',  name: 'Lantern Market', x: 248, z: 88,  color: '#ff5d8f', palette: [0x5b2a6e, 0x7a2d5e, 0x2d4a7a, 0x8f3a4a, 0x3a6e6a], blurb: 'Neon stalls · night parcels' },
  { id: 'oldtown', name: 'Old Town',       x: 30,  z: -238, color: '#e8d8a8', palette: [0xe8d8a8, 0xd9b380, 0xc98f5f, 0xf0e6cc, 0xb87a52], blurb: 'Hill lanes · clock tower' },
  { id: 'fisher',  name: "Fisher's Row",   x: 212, z: 196, color: '#5fd0c5', palette: [0x7fc8bc, 0xe8f0e0, 0x5fa8a0, 0xf2c894, 0x88b8d8], blurb: 'Boats · nets · dawn catch' },
  { id: 'terraces',name: 'Terrace Farms',  x: -212, z: 30, color: '#8fd45f', palette: [0xf0e0b8, 0xd8c890, 0xb8d888, 0xe8d0a0, 0xc8b078], blurb: 'Rice steps · windmill' },
  { id: 'signal',  name: 'Signal Hill',    x: 196, z: -188, color: '#9be7ff', palette: [0xc8d8e8, 0xa8c0d8, 0xe0e8f0, 0x90a8c0, 0xd8e0d0], blurb: 'Radio mast · weather post' },
];
export const LANDMARKS = {
  lighthouse: { name: 'Gullrock Light', x: -318, z: -62 },
  ferris:     { name: 'Harbor Wheel',   x: -248, z: 128 },
  radio:      { name: 'Signal Mast',    x: 232,  z: -232 },
  clock:      { name: 'Old Town Clock', x: 30,   z: -252 },
  windmill:   { name: 'Terrace Mill',   x: -252, z: -34 },
  volcano:    { name: 'Mount Sable',    x: 1020, z: -940 },
  ternCay:    { name: 'Tern Cay',       x: 392,  z: 352 },
};
export const RING_RADIUS = 235;
export const CAUSEWAY = { from: { x: -252, z: 6 }, to: { x: -302, z: -50 } };

export function seededRandom(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const HILLS = [
  { x: 30, z: -250, r: 130, h: 17 }, { x: 215, z: -215, r: 120, h: 24 },
  { x: -225, z: 10, r: 120, h: 13 }, { x: -40, z: -60, r: 170, h: 7 },
];
// The coast is not a dartboard circle: coves bite in, headlands push out, and
// terrain, minimap, full map and foam all read this one shoreline function.
export function coastRadiusAt(angle) {
  return 340 + 24 * Math.sin(angle * 3 + 1.2) + 15 * Math.sin(angle * 5 - 0.6)
    + 9 * Math.sin(angle * 9 + 2.0);
}
export function groundHeight(x, z) {
  const d = Math.hypot(x, z);
  const coast = coastRadiusAt(Math.atan2(z, x));
  let h = 2.2 * Math.max(0, 1 - d / 345);
  for (const hill of HILLS) {
    const t = Math.max(0, 1 - Math.hypot(x - hill.x, z - hill.z) / hill.r);
    h += hill.h * t * t * (3 - 2 * t);
  }
  const ringDist = Math.abs(d - RING_RADIUS);
  if (ringDist < 26) h *= 0.12 + 0.88 * (ringDist / 26);      // coast road stays flat
  if (d > coast - 28) h *= Math.max(0, (coast + 6 - d) / 34);  // beach falls to the sea
  const cay = Math.hypot(x - LANDMARKS.ternCay.x, z - LANDMARKS.ternCay.z);
  if (cay < 78) h = Math.max(h, 4.5 * Math.max(0, 1 - cay / 78));
  const rock = Math.hypot(x - LANDMARKS.lighthouse.x, z - LANDMARKS.lighthouse.z);
  if (rock < 52) h = Math.max(h, 7 * Math.max(0, 1 - rock / 52));
  return h;
}
export function isOnLand(x, z) {
  return Math.hypot(x, z) < coastRadiusAt(Math.atan2(z, x)) - 4
    || Math.hypot(x - LANDMARKS.ternCay.x, z - LANDMARKS.ternCay.z) < 66
    || Math.hypot(x - LANDMARKS.lighthouse.x, z - LANDMARKS.lighthouse.z) < 44;
}
export function districtAt(x, z) {
  let best = DISTRICTS[0], bestD = 1e9;
  for (const d of DISTRICTS) { const dd = Math.hypot(x - d.x, z - d.z); if (dd < bestD) { bestD = dd; best = d; } }
  return best;
}

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
export function windowTexture(rng, litRatio) {
  return canvasTexture(128, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    for (let y = 10; y < h - 14; y += 21) for (let x = 9; x < w - 13; x += 20) {
      const lit = rng() < litRatio;
      g.fillStyle = lit ? '#ffe9b0' : '#2c4a66';
      g.fillRect(x, y, 12, 14);
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x, y, 12, 3);
    }
  });
}
export function signTexture(text, bg, fg) {
  return canvasTexture(512, 128, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = fg; g.font = '900 54px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  });
}
function box(w, h, d, color, x, y, z, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
    new THREE.MeshLambertMaterial({ color }));
  m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true;
  return m;
}
function cyl(rt, rb, h, color, x, y, z, seg = 10) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg),
    new THREE.MeshLambertMaterial({ color }));
  m.position.set(x, y, z); m.castShadow = true;
  return m;
}

function buildTerrainAndSea(scene, rng) {
  // Segmented plane (a circle fan has no interior vertices to shape hills with);
  // corners sink under the sea so the island keeps its round coast.
  const geo = new THREE.PlaneGeometry(760, 760, 118, 118);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, colors = [];
  const sand = new THREE.Color(0xf2dc9f), grass = new THREE.Color(0x69b85c),
    deep = new THREE.Color(0x3f8f4f), rock = new THREE.Color(0x9a8a76), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const d = Math.hypot(x, z);
    const coast = coastRadiusAt(Math.atan2(z, x));
    const cay = Math.hypot(x - LANDMARKS.ternCay.x, z - LANDMARKS.ternCay.z);
    const rockD = Math.hypot(x - LANDMARKS.lighthouse.x, z - LANDMARKS.lighthouse.z);
    let h = groundHeight(x, z);
    if (d > coast + 16 && cay > 80 && rockD > 58) h = -4;
    pos.setY(i, h);
    if (h < 1.15 || d > coast - 36) tmp.copy(sand);
    else if (h > 15) tmp.copy(rock).lerp(grass, 0.35);
    else tmp.copy(grass).lerp(deep, Math.min(1, h / 14));
    const jitter = 0.94 + rng() * 0.12;
    colors.push(tmp.r * jitter, tmp.g * jitter, tmp.b * jitter);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const land = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  land.receiveShadow = true; scene.add(land);

  for (const spot of [LANDMARKS.ternCay, LANDMARKS.lighthouse]) {
    const isle = new THREE.Mesh(new THREE.CircleGeometry(spot === LANDMARKS.ternCay ? 76 : 54, 40),
      new THREE.MeshLambertMaterial({ color: 0xe8d69a }));
    isle.rotation.x = -Math.PI / 2; isle.position.set(spot.x, 0.4, spot.z);
    isle.receiveShadow = true; scene.add(isle);
    const green = new THREE.Mesh(new THREE.CircleGeometry(spot === LANDMARKS.ternCay ? 56 : 38, 32),
      new THREE.MeshLambertMaterial({ color: 0x5da856 }));
    green.rotation.x = -Math.PI / 2; green.position.set(spot.x, 1.6, spot.z); scene.add(green);
  }
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600),
    new THREE.MeshPhongMaterial({ color: 0x0f93b8, shininess: 220, specular: 0xe8fbff, transparent: true, opacity: 0.95 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -0.9; scene.add(sea);
  // Foam ribbon hugging the organic shoreline, plus a fainter outer lace line.
  const foam = new THREE.Group();
  for (const [inner, outer, opacity] of [[1, 9, 0.5], [13, 19, 0.22]]) {
    const steps = 160, verts = [], idx = [];
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2, c = coastRadiusAt(a);
      verts.push(Math.cos(a) * (c + inner), 0, Math.sin(a) * (c + inner),
        Math.cos(a) * (c + outer), 0, Math.sin(a) * (c + outer));
      if (i < steps) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setIndex(idx);
    foam.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity, depthWrite: false })));
  }
  for (const [spot, r] of [[LANDMARKS.ternCay, 74], [LANDMARKS.lighthouse, 52]]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 7, 44),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(spot.x, 0, spot.z); foam.add(ring);
  }
  foam.position.y = -0.35; scene.add(foam);
  return { sea, foam };
}

function buildRoads(scene, rng) {
  const asphalt = new THREE.MeshLambertMaterial({ color: 0x3c4654 });
  const walkMat = new THREE.MeshLambertMaterial({ color: 0xd8cdb4 });
  const walk = new THREE.Mesh(new THREE.RingGeometry(RING_RADIUS - 21, RING_RADIUS + 21, 128), walkMat);
  walk.rotation.x = -Math.PI / 2; walk.position.y = 0.32; walk.receiveShadow = true; scene.add(walk);
  const ring = new THREE.Mesh(new THREE.RingGeometry(RING_RADIUS - 13, RING_RADIUS + 13, 128), asphalt);
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.45; ring.receiveShadow = true; scene.add(ring);

  // Painted edge lines so the asphalt reads as a road, not a navy void.
  for (const edgeR of [RING_RADIUS - 11.4, RING_RADIUS + 11.4]) {
    const edge = new THREE.Mesh(new THREE.RingGeometry(edgeR - 0.55, edgeR + 0.55, 128),
      new THREE.MeshBasicMaterial({ color: 0xf4ecd8 }));
    edge.rotation.x = -Math.PI / 2; edge.position.y = 0.52; scene.add(edge);
  }
  const dashGeo = new THREE.BoxGeometry(1.5, 0.12, 6.4);
  const dashes = new THREE.InstancedMesh(dashGeo, new THREE.MeshBasicMaterial({ color: 0xffe9a8 }), 110);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < 110; i++) {
    const a = (i / 110) * Math.PI * 2;
    e.set(0, -a, 0); q.setFromEuler(e);
    m4.compose(new THREE.Vector3(Math.cos(a) * RING_RADIUS, 0.55, Math.sin(a) * RING_RADIUS), q, s);
    dashes.setMatrixAt(i, m4);
  }
  scene.add(dashes);
  // Zebra crossings where the harbor fork and market lane meet the coast road.
  for (const crossAngle of [1.97, 0.62, 3.6]) {
    for (let i = -2; i <= 2; i++) {
      const a = crossAngle + i * 0.016;
      const stripe = box(2.2, 0.14, 21, 0xf4ecd8,
        Math.cos(a) * RING_RADIUS, 0.56, Math.sin(a) * RING_RADIUS, -a + Math.PI / 2);
      stripe.castShadow = false; scene.add(stripe);
    }
  }

  // Spoke roads from the central plaza to every district, plus the plaza itself.
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(38, 40), walkMat);
  plaza.rotation.x = -Math.PI / 2; plaza.position.y = groundHeight(0, 0) + 0.3; scene.add(plaza);
  scene.add(cyl(3, 4.5, 9, 0xe8d8a8, 0, groundHeight(0, 0) + 4.5, 0, 8)); // plaza post pillar
  for (const d of DISTRICTS) {
    const len = Math.hypot(d.x, d.z), ang = Math.atan2(d.z, d.x);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(len, 17), asphalt);
    road.rotation.x = -Math.PI / 2; road.rotation.z = -ang;
    road.position.set(d.x / 2, 0.5 + groundHeight(d.x / 2, d.z / 2) * 0.55, d.z / 2);
    road.receiveShadow = true; scene.add(road);
  }
  // The tidal causeway: a stone spine the sea swallows twice a day.
  const a = CAUSEWAY.from, b = CAUSEWAY.to;
  const len = Math.hypot(b.x - a.x, b.z - a.z), ang = Math.atan2(b.z - a.z, b.x - a.x);
  const causeway = new THREE.Group();
  const deck = box(len, 1.6, 15, 0x8a7a62, 0, 0, 0); causeway.add(deck);
  const stripe = box(len, 0.25, 1.4, 0xffd166, 0, 0.9, 0); causeway.add(stripe);
  for (let i = 0; i <= 8; i++) {
    const t = i / 8 - 0.5;
    causeway.add(cyl(0.5, 0.5, 6, 0x6e5a44, t * len, 2.6, 7.2, 6));
    causeway.add(cyl(0.5, 0.5, 6, 0x6e5a44, t * len, 2.6, -7.2, 6));
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.85, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd98a }));
    lamp.position.set(t * len, 5.8, 7.2); causeway.add(lamp);
  }
  causeway.position.set((a.x + b.x) / 2, 0.4, (a.z + b.z) / 2);
  causeway.rotation.y = -ang;
  scene.add(causeway);
  // Bridge to Fisher's Row over the south inlet.
  const bridge = box(90, 2, 16, 0xb08968, 168, 3.2, 238, 0.6); scene.add(bridge);
  for (let i = -3; i <= 3; i++) scene.add(cyl(1.2, 1.6, 7, 0x8a6a4e, 168 + i * 13, 0, 238 - i * 8, 7));
  return { causeway };
}

function buildBuildings(scene, rng) {
  const litTex = windowTexture(rng, 0.66);
  const bodyGeo = new THREE.BoxGeometry(1, 1, 1); bodyGeo.translate(0, 0.5, 0);
  const spots = [];
  for (const d of DISTRICTS) {
    const count = d.id === 'market' ? 46 : 58;
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2, r = 14 + Math.pow(rng(), 0.7) * 74;
      const x = d.x + Math.cos(a) * r, z = d.z + Math.sin(a) * r;
      if (!isOnLand(x, z)) continue;
      if (Math.hypot(x - LANDMARKS.ferris.x, z - LANDMARKS.ferris.z) < 54) continue;  // wheel plaza
      if (Math.abs(Math.hypot(x, z) - RING_RADIUS) < 24) continue;   // keep the coast road clear
      if (DISTRICTS.some((o) => Math.hypot(x - o.x, z - o.z) < (o.id === 'market' ? 62 : 36))) continue;
      if (Math.hypot(x, z) > 262 && x < 60) continue;                // west/south shore stays beach
      let bh = 7 + rng() * (d.id === 'harbor' || d.id === 'market' ? 21 : 13);
      if (z > 135 && x < 70) bh = Math.min(bh, 8 + rng() * 6);       // low-rise harbor shorefront
      if (Math.hypot(x - 248, z - 88) < 125) bh = Math.min(bh, 9 + rng() * 7);  // market stays stall-scale
      spots.push({ x, z, d, w: 9 + rng() * 12, h: bh, dep: 9 + rng() * 11, ry: Math.round(rng() * 3) * Math.PI / 2 + (rng() - 0.5) * 0.24 });
    }
  }
  // Infill streets between districts so the island never reads empty.
  for (let i = 0; i < 130; i++) {
    const a = rng() * Math.PI * 2, r = 55 + rng() * 165;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(r - RING_RADIUS) < 26 || !isOnLand(x, z)) continue;
    if (Math.hypot(x - LANDMARKS.ferris.x, z - LANDMARKS.ferris.z) < 54) continue;
    if (r > 262 && x < 60) continue;
    if (DISTRICTS.some((d) => Math.hypot(x - d.x, z - d.z) < (d.id === 'market' ? 60 : 34))) continue;
    let ih = 7 + rng() * 16;
    if (z > 135 && x < 70) ih = Math.min(ih, 8 + rng() * 6);
    if (Math.hypot(x - 248, z - 88) < 125) ih = Math.min(ih, 9 + rng() * 7);
    spots.push({ x, z, d: districtAt(x, z), w: 8 + rng() * 11, h: ih, dep: 8 + rng() * 11, ry: rng() * Math.PI });
  }
  const bodies = new THREE.InstancedMesh(bodyGeo,
    new THREE.MeshLambertMaterial({ map: litTex }), spots.length);
  const roofs = new THREE.InstancedMesh(bodyGeo,
    new THREE.MeshLambertMaterial({ color: 0xffffff }), spots.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
  const roofColors = [0xc4553b, 0x8f4a3a, 0x3a6e7a, 0xd88a4a, 0x6e4a8f, 0x4a7a5c];
  spots.forEach((s, i) => {
    const y = groundHeight(s.x, s.z) - 0.4;
    e.set(0, s.ry, 0); q.setFromEuler(e);
    m4.compose(new THREE.Vector3(s.x, y, s.z), q, new THREE.Vector3(s.w, s.h, s.dep));
    bodies.setMatrixAt(i, m4);
    bodies.setColorAt(i, col.setHex(s.d.palette[Math.floor(rng() * s.d.palette.length)]));
    m4.compose(new THREE.Vector3(s.x, y + s.h, s.z), q, new THREE.Vector3(s.w * 1.08, 1.6, s.dep * 1.08));
    roofs.setMatrixAt(i, m4);
    roofs.setColorAt(i, col.setHex(roofColors[Math.floor(rng() * roofColors.length)]));
  });
  bodies.castShadow = true; bodies.receiveShadow = true;
  scene.add(bodies, roofs);
  return spots.length;
}

function buildPalmsLampsAndClutter(scene, rng) {
  const trunkGeo = new THREE.CylinderGeometry(0.3, 0.52, 10.5, 6); trunkGeo.translate(0, 5.25, 0);
  const frondGeo = new THREE.ConeGeometry(4.1, 1.7, 8); frondGeo.translate(0, 10.9, 0);
  const frondTopGeo = new THREE.ConeGeometry(2.5, 1.5, 7); frondTopGeo.translate(0, 11.9, 0);
  const palmSpots = [];
  for (let i = 0; i < 150; i++) {
    const a = rng() * Math.PI * 2;
    const r = rng() < 0.62 ? RING_RADIUS + (rng() < 0.5 ? -19 : 19) + (rng() - 0.5) * 6 : 290 + rng() * 38;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (a > 2.02 && a < 2.42 && r < 272) continue;      // lighthouse sightline from the harbor bend
    if (Math.hypot(x - 248, z - 88) < 72) continue;     // market arch stays readable
    if (isOnLand(x, z)) palmSpots.push({ x, z, lean: (rng() - 0.5) * 0.22, s: 0.8 + rng() * 0.55 });
  }
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: 0x8a6a4e }), palmSpots.length);
  const fronds = new THREE.InstancedMesh(frondGeo, new THREE.MeshLambertMaterial({ color: 0x2f9e5f }), palmSpots.length);
  const frondTops = new THREE.InstancedMesh(frondTopGeo, new THREE.MeshLambertMaterial({ color: 0x3cb56b }), palmSpots.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  palmSpots.forEach((p, i) => {
    e.set(p.lean, rng() * 6.28, p.lean); q.setFromEuler(e);
    m4.compose(new THREE.Vector3(p.x, groundHeight(p.x, p.z), p.z), q, new THREE.Vector3(p.s, p.s, p.s));
    trunks.setMatrixAt(i, m4); fronds.setMatrixAt(i, m4); frondTops.setMatrixAt(i, m4);
  });
  trunks.castShadow = true; fronds.castShadow = true;
  scene.add(trunks, fronds, frondTops);

  // Street lamps ringing the coast road, glowing at dusk.
  const lampPole = new THREE.CylinderGeometry(0.16, 0.16, 7, 5); lampPole.translate(0, 3.5, 0);
  const lampBall = new THREE.SphereGeometry(0.62, 8, 8); lampBall.translate(0, 7.1, 0);
  const lampCount = 56;
  const poles = new THREE.InstancedMesh(lampPole, new THREE.MeshLambertMaterial({ color: 0x2c3e50 }), lampCount);
  const balls = new THREE.InstancedMesh(lampBall, new THREE.MeshBasicMaterial({ color: 0xffd98a }), lampCount);
  for (let i = 0; i < lampCount; i++) {
    const a = (i / lampCount) * Math.PI * 2, r = RING_RADIUS + (i % 2 ? 16.5 : -16.5);
    m4.compose(new THREE.Vector3(Math.cos(a) * r, 0.4, Math.sin(a) * r),
      new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
    poles.setMatrixAt(i, m4); balls.setMatrixAt(i, m4);
  }
  scene.add(poles, balls);

  // Beach umbrellas, harbor crates, market stalls: the clutter that sells density.
  const umbGeo = new THREE.ConeGeometry(3.4, 1.7, 8); umbGeo.translate(0, 3.4, 0);
  const umbs = new THREE.InstancedMesh(umbGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), 44);
  const umbColors = [0xff5d5d, 0xffd166, 0x37b6e0, 0xff8fab, 0x7be0a3];
  const col = new THREE.Color();
  for (let i = 0; i < 44; i++) {
    const a = 0.5 + rng() * 2.4, r = 292 + rng() * 30;
    const ux = Math.cos(a) * r, uz = Math.sin(a) * r;
    const onSand = isOnLand(ux, uz) ? 1 : 0.001;   // coves bite: no umbrellas at sea
    m4.compose(new THREE.Vector3(ux, 0.6, uz),
      new THREE.Quaternion(), new THREE.Vector3(onSand, onSand, onSand));
    umbs.setMatrixAt(i, m4);
    umbs.setColorAt(i, col.setHex(umbColors[i % umbColors.length]));
  }
  scene.add(umbs);
  for (let i = 0; i < 46; i++) {
    const d = DISTRICTS[i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : 3];
    const x = d.x + (rng() - 0.5) * 110, z = d.z + (rng() - 0.5) * 110;
    if (Math.abs(Math.hypot(x, z) - RING_RADIUS) < 20 || !isOnLand(x, z)) continue;
    scene.add(box(2.4, 2.4, 2.4, [0xb08968, 0x8a6a4e, 0xc49a6c][i % 3], x, groundHeight(x, z) + 1.2, z, rng() * 3));
  }
  // The coast-road fork signpost: Gullrock one way, harbor the other, crates waiting.
  const fork = new THREE.Group();
  fork.add(cyl(0.32, 0.4, 11, 0x6e4a3a, 0, 5.5, 0, 7));
  const boardA = new THREE.Mesh(new THREE.BoxGeometry(13, 2.6, 0.5),
    new THREE.MeshBasicMaterial({ map: signTexture('GULLROCK →', '#0d3a4a', '#ffd166') }));
  boardA.position.set(-3.4, 9.6, 0); boardA.rotation.y = 0.5; fork.add(boardA);
  const boardB = new THREE.Mesh(new THREE.BoxGeometry(13, 2.6, 0.5),
    new THREE.MeshBasicMaterial({ map: signTexture('← HARBOR', '#3a2a0d', '#ffe9b0') }));
  boardB.position.set(3.2, 6.9, 0); boardB.rotation.y = 0.5; fork.add(boardB);
  fork.add(box(3, 3, 3, 0xb08968, 4.6, 1.5, 2.4, 0.4));
  fork.add(box(2.4, 2.4, 2.4, 0xffd166, 4.4, 4.2, 2.4, 0.9));
  fork.add(cyl(1.1, 1.1, 3, 0x37b6e0, -4.8, 1.5, 2.8, 10));
  fork.position.set(-132, groundHeight(-132, 186), 186);
  scene.add(fork);
}

function buildMarketStalls(scene, rng) {
  const d = DISTRICTS[1];
  const awningColors = [0xff5d8f, 0xffd166, 0x37e0a0, 0x4ac8e0, 0xff8a4a, 0xb88aff];
  const bulbGeo = new THREE.SphereGeometry(0.55, 6, 6);
  const bulbs = new THREE.InstancedMesh(bulbGeo, new THREE.MeshBasicMaterial({ color: 0xffe2a8 }), 260);
  const m4 = new THREE.Matrix4(); let bi = 0;
  for (let row = 0; row < 4; row++) for (let i = 0; i < 7; i++) {
    const x = d.x - 42 + i * 14 + (row % 2) * 5, z = d.z - 30 + row * 19;
    const y = groundHeight(x, z);
    scene.add(box(9, 3.4, 6, 0x8a5a44, x, y + 1.7, z, 0.12 * ((i % 3) - 1)));
    // Pitched twin-slab roof with a ridge beam: stalls read as little houses,
    // not flat coloured tables, from the chase camera.
    const roofTint = awningColors[(row * 7 + i) % awningColors.length];
    for (const slopeSide of [-1, 1]) {
      const slab = box(10.8, 0.32, 4.6, roofTint, x, y + 6.1, z + slopeSide * 1.85, 0.12 * ((i % 3) - 1));
      slab.rotation.x = slopeSide * 0.52; scene.add(slab);
    }
    scene.add(box(11, 0.5, 0.7, 0xfff2d8, x, y + 7.25, z, 0.12 * ((i % 3) - 1)));
    for (const postSide of [-4.4, 4.4]) {
      scene.add(cyl(0.22, 0.22, 5.6, 0x5a4632, x + postSide, y + 2.8, z + 3.1, 6));
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(1.25, 10, 8),
        new THREE.MeshBasicMaterial({ color: awningColors[(i + row + (postSide > 0 ? 3 : 0)) % 6] }));
      lantern.position.set(x + postSide, y + 5.1, z + 3.4); scene.add(lantern);
    }
    for (let k = 0; k < 5; k++) scene.add(box(1.3, 1.3, 1.3, awningColors[(i + k) % 6], x - 3 + k * 1.6, y + 4.1, z + (rng() - 0.5) * 3, rng()));
    for (let k = 0; k < 9 && bi < 260; k++) {
      const t = k / 8;
      m4.makeTranslation(x - 6 + t * 12, y + 7.6 - Math.sin(t * Math.PI) * 1.1, z + 5.5);
      bulbs.setMatrixAt(bi++, m4);
    }
  }
  bulbs.count = bi; scene.add(bulbs);
  const arch = new THREE.Mesh(new THREE.BoxGeometry(52, 10, 1.2),
    new THREE.MeshBasicMaterial({ map: signTexture('LANTERN MARKET', '#2a1040', '#ff8fab') }));
  arch.position.set(d.x - 4, groundHeight(d.x, d.z) + 15, d.z - 48); arch.rotation.y = 0.12;
  scene.add(arch);
  for (const sx of [-24, 16]) scene.add(cyl(0.7, 0.9, 21, 0x5b2a6e, d.x + sx, groundHeight(d.x, d.z) + 10, d.z - 48, 7));
  const neonBoards = [['NOODLES', '#3a0d2e', '#ffd166', -34, -6], ['LANTERNS', '#0d2e3a', '#7be0ff', 30, 12],
    ['POST · 24H', '#2e1a0d', '#ffb35c', -40, 2], ['TEA HOUSE', '#123a24', '#9dffc8', 34, -24]];
  for (const [text, bg, fg, ox, oz] of neonBoards) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(23, 5.8, 0.8),
      new THREE.MeshBasicMaterial({ map: signTexture(text, bg, fg) }));
    board.position.set(d.x + ox, groundHeight(d.x + ox, d.z + oz) + 9.5, d.z + oz);
    board.rotation.y = ox < 0 ? 0.5 : -0.5;
    scene.add(board);
  }
  for (const [ox, oz, color] of [[-20, 0, 0xff8fab], [18, 16, 0xffd166], [0, -30, 0x7be0ff]]) {
    const glow = new THREE.PointLight(color, 1600, 120, 1.8);
    glow.position.set(d.x + ox, groundHeight(d.x, d.z) + 13, d.z + oz);
    scene.add(glow);
  }
  const post = new THREE.Mesh(new THREE.BoxGeometry(34, 7, 1.2),
    new THREE.MeshBasicMaterial({ map: signTexture('TIDEPOST OFFICE', '#0d3a4a', '#ffd166') }));
  const hd = DISTRICTS[0];
  post.position.set(hd.x + 42, groundHeight(hd.x, hd.z) + 13, hd.z - 72); post.rotation.y = -0.2;
  scene.add(post);
}

function buildLandmarks(scene, rng) {
  const refs = {};
  // Gullrock lighthouse: red-white bands, rotating beam.
  const lh = new THREE.Group(), lp = LANDMARKS.lighthouse;
  for (let i = 0; i < 6; i++)
    lh.add(cyl(5.4 - i * 0.45, 5.9 - i * 0.45, 13, i % 2 ? 0xf4f0e6 : 0xd84a3a, 0, 6.5 + i * 13, 0, 14));
  lh.add(cyl(4.6, 4.6, 3.8, 0x2c3e50, 0, 80, 0, 12));
  const lampRoom = new THREE.Mesh(new THREE.SphereGeometry(3.7, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xfff2b0 }));
  lampRoom.position.y = 80; lh.add(lampRoom);
  lh.add(cyl(0.4, 5.2, 6, 0x2c3e50, 0, 85, 0, 12));
  const beam = new THREE.Mesh(new THREE.ConeGeometry(11, 150, 14, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide }));
  beam.rotation.z = Math.PI / 2 - 0.08; beam.position.set(72, 79, 0);
  const beamPivot = new THREE.Group(); beamPivot.add(beam); beamPivot.position.y = 0; lh.add(beamPivot);
  lh.add(box(13, 7, 10, 0xf2e3c6, 11, 3.5, 5, 0.4));
  lh.position.set(lp.x, 3.4, lp.z); scene.add(lh);
  refs.beamPivot = beamPivot;

  // Harbor ferris wheel with lit cabins.
  const fw = new THREE.Group(), fp = LANDMARKS.ferris;
  const wheel = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(37, 1.05, 8, 48),
    new THREE.MeshLambertMaterial({ color: 0xf4f0e6 }));
  wheel.add(rim);
  const rim2 = rim.clone(); rim2.position.z = 4.2; wheel.add(rim2);
  const cabinColors = [0xff5d5d, 0xffd166, 0x37b6e0, 0x7be0a3, 0xff8fab, 0xb88aff];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const spoke = cyl(0.34, 0.34, 37, 0xd8d2c2, Math.cos(a) * 18.5, Math.sin(a) * 18.5, 2.1, 5);
    spoke.rotation.z = a - Math.PI / 2; wheel.add(spoke);
    const cabin = box(5.4, 4.9, 4.9, cabinColors[i % 6], Math.cos(a) * 37, Math.sin(a) * 37 - 3, 2.1);
    wheel.add(cabin);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(1.35, 7, 7),
      new THREE.MeshBasicMaterial({ color: 0xffe9b0 }));
    bulb.position.set(Math.cos(a) * 37, Math.sin(a) * 37, -0.7); wheel.add(bulb);
  }
  wheel.position.y = 42; fw.add(wheel);
  const pierDeck = new THREE.Mesh(new THREE.CircleGeometry(47, 36),
    new THREE.MeshLambertMaterial({ color: 0xd8cdb4 }));
  pierDeck.rotation.x = -Math.PI / 2; pierDeck.position.y = 0.32;
  pierDeck.receiveShadow = true; fw.add(pierDeck);
  for (const sx of [-1, 1]) {
    const leg = cyl(1.1, 1.6, 46, 0xe8e2d2, sx * 12, 20, 2.1, 7);
    leg.rotation.z = sx * 0.3; fw.add(leg);
  }
  fw.position.set(fp.x, 1, fp.z); fw.rotation.y = 0.65; scene.add(fw);
  refs.ferrisWheel = wheel;

  // Signal mast with blinking beacon.
  const rp = LANDMARKS.radio, mast = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const w = 9 - i * 1.25;
    mast.add(box(w, 1, w, 0x5a6a7a, 0, i * 11, 0, i * 0.2));
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
      mast.add(cyl(0.32, 0.32, 11.5, 0x74879c, sx * w / 2, i * 11 + 5.5, sz * w / 2, 5));
  }
  mast.add(cyl(0.25, 0.5, 20, 0x9ab4cc, 0, 74, 0, 6));
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xff4a4a }));
  beacon.position.y = 84; mast.add(beacon);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(6, 14, 8, 0, Math.PI * 2, 0, 0.9),
    new THREE.MeshLambertMaterial({ color: 0xe8f0f4, side: THREE.DoubleSide }));
  dish.position.set(9, 8, 4); dish.rotation.x = 2.2; mast.add(dish);
  mast.position.set(rp.x, groundHeight(rp.x, rp.z), rp.z); scene.add(mast);
  refs.radioBeacon = beacon;

  // Old Town clock tower + Terrace windmill + volcano backdrop.
  const cp = LANDMARKS.clock, clockBase = groundHeight(cp.x, cp.z);
  scene.add(box(11, 42, 11, 0xe8d8a8, cp.x, clockBase + 21, cp.z));
  scene.add(cyl(0.5, 8.6, 13, 0x3a6e7a, cp.x, clockBase + 48, cp.z, 4));
  const face = new THREE.Mesh(new THREE.CircleGeometry(4.4, 24),
    new THREE.MeshBasicMaterial({ map: canvasTexture(128, 128, (g) => {
      g.fillStyle = '#fff8e2'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill();
      g.strokeStyle = '#2c3e50'; g.lineWidth = 7; g.stroke();
      g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 26); g.moveTo(64, 64); g.lineTo(94, 76); g.stroke();
    }) }));
  face.position.set(cp.x, clockBase + 36, cp.z + 5.7); scene.add(face);

  const wp = LANDMARKS.windmill, millBase = groundHeight(wp.x, wp.z);
  scene.add(cyl(4.4, 6.4, 24, 0xf2e8d0, wp.x, millBase + 12, wp.z, 10));
  const blades = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const blade = box(2.4, 17, 0.4, 0xffffff, 0, 8.5, 0);
    const holder = new THREE.Group(); holder.rotation.z = (i / 4) * Math.PI * 2; holder.add(blade);
    blades.add(holder);
  }
  blades.position.set(wp.x, millBase + 23, wp.z + 5.4); scene.add(blades);
  refs.windmillBlades = blades;

  // Terraced rice steps west, harbor cranes south.
  for (let i = 0; i < 7; i++) {
    const step = new THREE.Mesh(new THREE.CylinderGeometry(58 - i * 7, 62 - i * 7, 2.6, 26, 1, false, 0, Math.PI * 1.15),
      new THREE.MeshLambertMaterial({ color: i % 2 ? 0x7ec850 : 0x9ede6a }));
    step.position.set(-238, 2 + i * 2.6, 26); step.rotation.y = 2.4; step.receiveShadow = true; scene.add(step);
  }
  for (const cx of [-118, -34]) {
    const crane = new THREE.Group();
    crane.add(box(3, 34, 3, 0xe07840, 0, 17, 0));
    const arm = box(38, 2.4, 2.4, 0xe07840, 13, 33, 0); crane.add(arm);
    crane.add(cyl(0.14, 0.14, 17, 0x333333, 28, 24, 0, 4));
    crane.add(box(6, 4, 5, 0x37b6e0, 28, 14, 0));
    crane.position.set(cx, 0.6, 292); crane.rotation.y = -0.5; scene.add(crane);
  }
  const volcano = new THREE.Mesh(new THREE.ConeGeometry(300, 330, 26),
    new THREE.MeshLambertMaterial({ color: 0x6a7a8c }));
  volcano.position.set(LANDMARKS.volcano.x, 120, LANDMARKS.volcano.z); scene.add(volcano);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(105, 120, 26),
    new THREE.MeshLambertMaterial({ color: 0xf4f8fa }));
  cap.position.set(LANDMARKS.volcano.x, 225, LANDMARKS.volcano.z); scene.add(cap);
  const smoke = new THREE.Mesh(new THREE.SphereGeometry(46, 12, 10),
    new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }));
  smoke.position.set(LANDMARKS.volcano.x + 30, 320, LANDMARKS.volcano.z); smoke.scale.y = 0.55; scene.add(smoke);
  refs.volcanoSmoke = smoke;
  return refs;
}

// Street-edge dressing along the coast ring: crates, barrels, beach
// umbrellas, bollards and striped awnings so the road reads lived-in
// from the chase camera instead of empty asphalt between buildings.
function buildStreetProps(scene, rng) {
  const propTints = [0xff6b4a, 0x37b6e0, 0xffd166, 0x37e0a0, 0xff8fab, 0xf2f0e6];
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2 + rng() * 0.04;
    const side = i % 2 === 0 ? 1 : -1;
    const r = RING_RADIUS + side * (15 + rng() * 7);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!isOnLand(x, z)) continue;
    const y = groundHeight(x, z), tint = propTints[i % propTints.length];
    const kind = i % 5;
    if (kind === 0) {
      scene.add(box(2.6, 2.6, 2.6, 0xb08968, x, y + 1.3, z, rng() * 3));
      scene.add(box(1.9, 1.9, 1.9, tint, x + 0.4, y + 3.5, z - 0.3, rng() * 3));
    } else if (kind === 1) {
      scene.add(cyl(1.05, 1.05, 2.7, tint, x, y + 1.35, z, 10));
      scene.add(cyl(1.1, 1.1, 0.35, 0xfff2d8, x, y + 2.8, z, 10));
    } else if (kind === 2) {
      scene.add(cyl(0.16, 0.16, 6.4, 0x8a6a4e, x, y + 3.2, z, 6));
      const canopy = cyl(0.3, 4.6, 1.7, tint, x, y + 6.9, z, 9);
      scene.add(canopy);
    } else if (kind === 3) {
      for (let b = 0; b < 3; b++) {
        const ba = a + b * 0.022;
        scene.add(cyl(0.42, 0.42, 1.7, 0x2c3e50,
          Math.cos(ba) * (RING_RADIUS + side * 12.5), y + 0.85,
          Math.sin(ba) * (RING_RADIUS + side * 12.5), 8));
      }
    } else {
      scene.add(box(5.6, 2.9, 3.4, 0x8a5a44, x, y + 1.45, z, -a));
      const awning = box(6.4, 0.3, 4.4, tint, x, y + 3.6, z, -a);
      awning.rotation.x = 0.24; scene.add(awning);
    }
  }
}

// Golden-hour harbor life that stays at the frame edges: white sails on the
// west water, a lighthouse glow you can steer by, thin high cloud streaks,
// and low pier lamps. Nothing here crosses the middle of the chase view —
// the wheel, the road and the courier keep the centre to themselves.
function buildGoldenHourHarborLife(scene, rng) {
  const sailboats = [];
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0); sailShape.lineTo(0, 17); sailShape.lineTo(8.5, 1.2); sailShape.closePath();
  const sailGeo = new THREE.ShapeGeometry(sailShape);
  const hullTints = [0xd84a3a, 0x2a7a9e, 0xe08e3a, 0x3a9e7a, 0xf2f0e6, 0x7a4a9e];
  const anchorages = [[-362, 84, 0.7], [-414, 152, 1.1], [-392, 228, 0.4], [-486, 196, 0.9],
    [-356, -168, 1.4], [-452, -96, 0.8], [428, 262, 2.2], [486, 118, 1.8], [-318, 392, 0.2]];
  anchorages.forEach(([x, z, heading], i) => {
    const boat = new THREE.Group();
    const hull = box(13, 2.6, 4.4, hullTints[i % hullTints.length], 0, 0.6, 0);
    boat.add(hull);
    boat.add(cyl(0.22, 0.3, 18, 0x6e4a32, -1, 9.4, 0, 6));
    const mainsail = new THREE.Mesh(sailGeo, new THREE.MeshBasicMaterial({
      color: i % 3 === 0 ? 0xfff6de : 0xffffff, side: THREE.DoubleSide }));
    mainsail.position.set(-0.8, 2.2, 0); boat.add(mainsail);
    const jib = new THREE.Mesh(sailGeo, new THREE.MeshBasicMaterial({
      color: hullTints[(i + 2) % hullTints.length], side: THREE.DoubleSide }));
    jib.scale.set(-0.62, 0.72, 1); jib.position.set(-1.2, 2.2, 0); boat.add(jib);
    boat.position.set(x, -0.5, z); boat.rotation.y = heading;
    boat.scale.setScalar(1.3 + (i % 3) * 0.22);
    boat.userData.phase = rng() * 6.28;
    scene.add(boat); sailboats.push(boat);
  });
  // A warm halo on the lighthouse lamp so the destination reads at distance.
  const halo = new THREE.Mesh(new THREE.SphereGeometry(9.5, 14, 10),
    new THREE.MeshBasicMaterial({ color: 0xffedb5, transparent: true, opacity: 0.32, depthWrite: false }));
  halo.position.set(LANDMARKS.lighthouse.x, 83.4, LANDMARKS.lighthouse.z);
  scene.add(halo);
  // Thin cloud streaks high over the west water: sky texture, not cartoon blobs.
  const clouds = [];
  for (let i = 0; i < 9; i++) {
    const streak = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8),
      new THREE.MeshBasicMaterial({ color: 0xeaf4ff, transparent: true, opacity: 0.13, depthWrite: false }));
    const cx = -760 + rng() * 1150, cz = -620 + rng() * 760;
    streak.position.set(cx, 390 + rng() * 150, cz);
    streak.scale.set(170 + rng() * 200, 8 + rng() * 7, 36 + rng() * 34);
    streak.userData.drift = 1.6 + rng() * 2.4;
    scene.add(streak); clouds.push(streak);
  }
  // Low pier lamps marching out beside the wheel plaza, plus flower planters
  // on the harbor sidewalk: foreground colour that never rises into the view.
  for (let i = 0; i < 7; i++) {
    const px = -238 - i * 15, pz = 178 + i * 7;
    scene.add(cyl(0.2, 0.26, 6.2, 0x2c3e50, px, 3.1, pz, 6));
    const lampBall = new THREE.Mesh(new THREE.SphereGeometry(0.95, 9, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe2a8 }));
    lampBall.position.set(px, 6.6, pz); scene.add(lampBall);
  }
  const planterTints = [0xff5d8f, 0xffd166, 0xff6b4a, 0xb88aff, 0x37e0a0];
  for (let i = 0; i < 26; i++) {
    const a = 1.72 + i * 0.052, r = RING_RADIUS + 17.5;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!isOnLand(x, z)) continue;
    scene.add(box(3.4, 1.5, 1.8, 0x9a5a44, x, groundHeight(x, z) + 0.75, z, -a));
    for (let f = 0; f < 4; f++) {
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.62, 7, 6),
        new THREE.MeshLambertMaterial({ color: planterTints[(i + f) % planterTints.length] }));
      bloom.position.set(x + (f - 1.5) * 0.85, groundHeight(x, z) + 1.95, z + ((f % 2) - 0.5) * 0.7);
      scene.add(bloom);
    }
  }
  // Channel buoys with lamps marking the boat road past the causeway, so
  // the open water in the tide view reads as a priced route, not a void.
  for (let i = 0; i < 8; i++) {
    const bx = -286 - i * 26, bz = 44 - i * 17;
    scene.add(cyl(1.7, 2.3, 3.2, i % 2 ? 0xd84a3a : 0xf2f0e6, bx, 0.4, bz, 9));
    scene.add(cyl(0.18, 0.18, 4.6, 0x2c3e50, bx, 3.6, bz, 6));
    const buoyLamp = new THREE.Mesh(new THREE.SphereGeometry(0.85, 8, 8),
      new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff8a6a : 0x9dffc8 }));
    buoyLamp.position.set(bx, 6.2, bz); scene.add(buoyLamp);
  }
  return { sailboats, clouds };
}

export function buildIsland(scene) {
  const rng = seededRandom(20261224);
  const seaRefs = buildTerrainAndSea(scene, rng);
  const roadRefs = buildRoads(scene, rng);
  const buildingCount = buildBuildings(scene, rng);
  buildPalmsLampsAndClutter(scene, rng);
  buildStreetProps(scene, rng);
  buildMarketStalls(scene, rng);
  const landmarkRefs = buildLandmarks(scene, rng);
  const harborRefs = buildGoldenHourHarborLife(scene, rng);
  return { ...seaRefs, ...roadRefs, ...landmarkRefs, ...harborRefs, buildingCount };
}
