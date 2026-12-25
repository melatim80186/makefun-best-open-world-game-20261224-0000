// TIDEPOST — the tide closes the road twice a day: price every delivery in
// minutes, fuel, or a wet shortcut. Open-world courier game on the Kestrel Isles.
// Boot, sky, chase camera, three ways to travel (foot, scooter, work-boat),
// delivery loop, and deterministic scene presets for screenshots.
import * as THREE from 'three';
import { buildIsland, groundHeight, isOnLand, districtAt, LANDMARKS, CAUSEWAY } from './world-island.js';
import { buildPerson, buildScooter, buildBoat, buildCrowdAndTraffic, updateCrowdAndTraffic, swingLimbs } from './actors-traffic.js';
import { freshState, buildDeliveryBook, STORY_TASKS, tideState, priceRoutes } from './tasks-routes-tide.js';
import { renderHud, renderRoutePanel, drawMinimap, drawFullMap, setMapOpen, showToast, setDialog } from './hud-minimap-map.js';
import { sounds, loadSaves, writeSave, applySave } from './audio-save.js';

const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.28;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xf2b183, 430, 1950);
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.5, 3200);

const hemi = new THREE.HemisphereLight(0xbfe3ff, 0x8a6a4e, 0.95); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffd9a0, 2.4);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -135; sun.shadow.camera.right = 135;
sun.shadow.camera.top = 135; sun.shadow.camera.bottom = -135;
sun.shadow.camera.near = 150; sun.shadow.camera.far = 1700;
sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.6;
scene.add(sun, sun.target);
const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(72, 32),
  new THREE.MeshBasicMaterial({ color: 0xffe6b0, fog: false }));
scene.add(sunDisc);
// Gradient sky dome: horizon glow under a deeper zenith, retinted by the clock.
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(2400, 24, 14),
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x7ec8f2) }, bottom: { value: new THREE.Color(0xf6c99b) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP;' +
      'void main(){ float t = clamp(normalize(vP).y * 1.6 + 0.18, 0.0, 1.0);' +
      ' gl_FragColor = vec4(mix(bottom, top, pow(t, 0.75)), 1.0); }',
  }));
scene.add(skyDome);
const stars = (() => {
  const n = 700, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28, e = Math.random() * 1.2 + 0.12, r = 1900;
    pos.set([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 3.2, fog: false, transparent: true, opacity: 0 }));
  scene.add(pts); return pts;
})();

const world = buildIsland(scene);
const crowd = buildCrowdAndTraffic(scene);
const state = freshState();
const book = buildDeliveryBook();
let saves = loadSaves();

const courier = buildPerson(0x0d7a8c, 0x2c3e50, 0xc98a5f, 0xffd166);
courier.scale.setScalar(1.8); scene.add(courier);
const scooter = buildScooter(); scooter.scale.setScalar(2.06); scene.add(scooter);
const boat = buildBoat(0x2a7a9e); boat.scale.setScalar(1.6); scene.add(boat);
const player = { x: 60, z: 228, heading: -Math.PI / 2, speedKmh: 0, mode: 'scooter', walkPhase: 0, lean: 0 };
const parkedScooter = { x: 52, z: 224, heading: -Math.PI / 2 };
const mooredBoat = { x: -40, z: 358, heading: 0.4 };
// Chase-camera framing: a slight three-quarter offset so the courier, wheels
// and handlebar read in profile while landmarks stay ahead. Scenes retune it.
const cam = { dist: 24, height: 10.5, side: 5, yaw: -0.16, lookAhead: 30, lookY: 7.5, lookSide: 2 };

// Delivery beacon: a light pillar and ring you can steer by from anywhere.
const beacon = new THREE.Group();
const pillar = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.4, 90, 14, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }));
pillar.position.y = 45; beacon.add(pillar);
const beaconRing = new THREE.Mesh(new THREE.TorusGeometry(9, 0.7, 8, 36),
  new THREE.MeshBasicMaterial({ color: 0xffd166 }));
beaconRing.rotation.x = Math.PI / 2; beaconRing.position.y = 1.2; beacon.add(beaconRing);
const parcelIcon = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.4, 4.4),
  new THREE.MeshLambertMaterial({ color: 0xffd166 }));
parcelIcon.position.y = 15; beacon.add(parcelIcon);
scene.add(beacon);

const keys = {};
let mapOpen = false, lookYaw = 0, lookPitch = 0, dragging = false;
addEventListener('keydown', (ev) => {
  keys[ev.code] = true; sounds.unlock();
  if (ev.code === 'KeyM') toggleMap();
  if (ev.code === 'KeyE') toggleVehicle();
  if (ev.code === 'KeyF') refuel();
  if (ev.code === 'KeyN') showToast(sounds.toggleMute() ? 'Sound off' : 'Sound on');
  if (['Digit1', 'Digit2', 'Digit3'].includes(ev.code)) chooseRoute(Number(ev.code.slice(-1)));
  if (['Digit7', 'Digit8', 'Digit9'].includes(ev.code)) {
    const slot = Number(ev.code.slice(-1)) - 7;
    if (ev.shiftKey) { saves = writeSave(slot, state, player); showToast(`Saved to slot ${slot + 1}`); sounds.bell(); }
    else if (applySave(saves[slot], state, player)) { state.task = STORY_TASKS[state.taskIndex % STORY_TASKS.length]; showToast(`Loaded slot ${slot + 1}`); refreshPanels(); }
    else showToast(`Slot ${slot + 1} is empty — Shift+${slot + 7} saves here`);
  }
});
addEventListener('keyup', (ev) => { keys[ev.code] = false; });
canvas.addEventListener('pointerdown', () => { dragging = true; sounds.unlock(); });
addEventListener('pointerup', () => { dragging = false; });
addEventListener('pointermove', (ev) => {
  if (!dragging) return;
  lookYaw -= ev.movementX * 0.004;
  lookPitch = THREE.MathUtils.clamp(lookPitch + ev.movementY * 0.003, -0.12, 0.55);
});
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
});
renderer.setSize(innerWidth, innerHeight);

function toggleMap() {
  mapOpen = !mapOpen; setMapOpen(mapOpen);
  if (mapOpen) drawFullMap(state, player, book, saves);
}
function chooseRoute(n) {
  const routes = priceRoutes(state, state.task.targetName);
  const picked = routes[n - 1];
  if (n === 2 && tideState(state.hour).flooded) {
    sounds.denied();
    showToast('Causeway is under water — boat, coast road, or wait for the ebb');
    return;
  }
  state.routeChoice = n;
  sounds.pickup();
  showToast(`${picked.name}: ${picked.mins} min · fuel ${picked.fuel}% · pays $${picked.pay}`);
  refreshPanels();
}
function refuel() {
  const d = districtAt(player.x, player.z);
  if (d.id !== 'harbor' && d.id !== 'fisher') { showToast('Fuel pumps: Harbor Steps and Fisher\'s Row'); return; }
  const cost = Math.round((100 - state.fuel) * 0.35);
  if (state.money < cost) { showToast('Not enough money for a full tank'); sounds.denied(); return; }
  state.money -= cost; state.fuel = 100; sounds.bell();
  showToast(`Tank full for $${cost}. The pump keeper waves you off.`);
}
function toggleVehicle() {
  if (player.mode === 'scooter') {
    parkedScooter.x = player.x; parkedScooter.z = player.z; parkedScooter.heading = player.heading;
    player.mode = 'foot'; player.speedKmh = 0;
    showToast('On foot. E rides again when you are beside the scooter.');
  } else if (player.mode === 'boat') {
    mooredBoat.x = player.x; mooredBoat.z = player.z; mooredBoat.heading = player.heading;
    const a = Math.atan2(player.z, player.x);
    player.x = Math.cos(a) * 318; player.z = Math.sin(a) * 318;
    player.mode = 'foot'; player.speedKmh = 0; sounds.splash();
    showToast('Ashore. The Mailwind bobs at her mooring.');
  } else if (Math.hypot(player.x - mooredBoat.x, player.z - mooredBoat.z) < 26) {
    player.x = mooredBoat.x; player.z = mooredBoat.z; player.heading = mooredBoat.heading;
    player.mode = 'boat'; sounds.splash();
    showToast('Aboard the Mailwind. Wind and tide price this road too.');
  } else if (Math.hypot(player.x - parkedScooter.x, player.z - parkedScooter.z) < 14) {
    player.x = parkedScooter.x; player.z = parkedScooter.z; player.heading = parkedScooter.heading;
    player.mode = 'scooter'; sounds.pickup();
    showToast('Back on the Kestrel. Mind the market carts.');
  } else showToast('Walk to your scooter or the jetty boat, then press E.');
  refreshPanels();
}
function completeDelivery() {
  const route = priceRoutes(state, state.task.targetName)[state.routeChoice - 1];
  const pay = route && route.mins ? route.pay : state.task.pay;
  state.money += pay; state.delivered += 1;
  state.completePct = Math.min(100, state.completePct + 2);
  const d = districtAt(state.task.target.x, state.task.target.z);
  state.rep[d.id] = Math.min(99, state.rep[d.id] + 3);
  state.log.unshift({ what: `${state.task.title}`, pay, when: `${String(Math.floor(state.hour)).padStart(2, '0')}:${String(Math.floor((state.hour % 1) * 60)).padStart(2, '0')}` });
  const bookRow = book.find((b) => !b.done); if (bookRow) bookRow.done = true;
  sounds.delivered(); sounds.bell();
  showToast(`Delivered! +$${pay} · ${d.name} standing ${state.rep[d.id]}%`);
  setDialog('Maud Ellery', 'Lighthouse keeper · radio',
    'Serum\'s cold and the lamp\'s lit. You ride like the tide owes you money, love.');
  state.taskIndex = (state.taskIndex + 1) % STORY_TASKS.length;
  state.task = STORY_TASKS[state.taskIndex];
  refreshPanels();
}
function refreshPanels() { renderRoutePanel(state); }

function nearCauseway(x, z) {
  const a = CAUSEWAY.from, b = CAUSEWAY.to;
  const vx = b.x - a.x, vz = b.z - a.z;
  const t = THREE.MathUtils.clamp(((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz), 0, 1);
  return Math.hypot(x - (a.x + vx * t), z - (a.z + vz * t)) < 13;
}
let wetWarned = 0;
function stepPlayer(dt) {
  const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  const turn = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
  const hurry = keys.ShiftLeft || keys.ShiftRight;
  const specs = { foot: { max: hurry ? 15 : 8.5, accel: 26, turnRate: 2.6 },
    scooter: { max: hurry ? 74 : 56, accel: 30, turnRate: 1.55 },
    boat: { max: 34, accel: 11, turnRate: 0.85 } }[player.mode];
  if (fwd !== 0 && state.fuel <= 0 && player.mode !== 'foot') {
    showToast('Tank dry! Walk to Harbor Steps or Fisher\'s Row and press F.');
    player.speedKmh *= Math.max(0, 1 - dt * 1.4);
  } else {
    player.speedKmh += fwd * specs.accel * dt * (fwd < 0 ? 0.55 : 1);
    player.speedKmh -= player.speedKmh * (fwd === 0 ? 0.85 : 0.16) * dt;
    player.speedKmh = THREE.MathUtils.clamp(player.speedKmh, -specs.max * 0.32, specs.max);
  }
  const steerAuthority = player.mode === 'foot' ? 1 : Math.min(1, Math.abs(player.speedKmh) / 16 + 0.12);
  player.heading += turn * specs.turnRate * steerAuthority * dt * (player.speedKmh < 0 ? -1 : 1);
  const leanTarget = player.mode === 'scooter'
    ? turn * Math.min(0.3, Math.abs(player.speedKmh) * 0.005) : 0;
  player.lean += (leanTarget - player.lean) * Math.min(1, dt * 5);
  let speed = player.speedKmh / 3.6;
  const onCauseway = nearCauseway(player.x, player.z);
  if (onCauseway && tideState(state.hour).flooded && player.mode !== 'boat') {
    speed *= 0.32;
    if (performance.now() - wetWarned > 6000) {
      wetWarned = performance.now(); sounds.splash();
      showToast('Wet shortcut! Spray over the stones — slow, but you are crossing.');
    }
  }
  const nx = player.x + Math.sin(player.heading) * speed * dt;
  const nz = player.z + Math.cos(player.heading) * speed * dt;
  if (player.mode === 'boat') {
    if (!isOnLand(nx, nz) || nearCauseway(nx, nz)) { player.x = nx; player.z = nz; }
    else player.speedKmh *= 0.4;
  } else if (isOnLand(nx, nz) || nearCauseway(nx, nz)) { player.x = nx; player.z = nz; }
  else player.speedKmh *= 0.35;
  if (player.mode !== 'foot' && Math.abs(player.speedKmh) > 2)
    state.fuel = Math.max(0, state.fuel - dt * (player.mode === 'boat' ? 0.11 : 0.16) * Math.abs(player.speedKmh) / 40);
  player.walkPhase += dt * Math.abs(player.speedKmh) * 0.55;
  const target = state.task.target;
  if (Math.hypot(player.x - target.x, player.z - target.z) < 17 && Math.abs(player.speedKmh) < 26)
    completeDelivery();
}

const SKY_KEYS = [
  { h: 0, sky: 0x0a1830, fog: 0x12263e, sun: 0x8fb4e0, sunI: 0.25, hemiI: 0.42, stars: 1 },
  { h: 5, sky: 0x1a2c4e, fog: 0x2a3c5c, sun: 0xaac4e8, sunI: 0.4, hemiI: 0.5, stars: 0.8 },
  { h: 7, sky: 0xffc98f, fog: 0xf6c99b, sun: 0xffc27a, sunI: 2.1, hemiI: 0.9, stars: 0 },
  { h: 12, sky: 0x7ec8f2, fog: 0xbfe3f2, sun: 0xfff2d8, sunI: 2.7, hemiI: 1.05, stars: 0 },
  { h: 17.5, sky: 0x7ec0e8, fog: 0xd8e4d8, sun: 0xffe2ae, sunI: 2.4, hemiI: 0.98, stars: 0 },
  { h: 18.8, sky: 0x4fb2e8, fog: 0xf8cf9a, sun: 0xffc27a, sunI: 3.3, hemiI: 0.78, stars: 0 },
  { h: 20, sky: 0x3f7fc4, fog: 0xf0b183, sun: 0xffab5e, sunI: 2.2, hemiI: 0.7, stars: 0.12 },
  { h: 21.5, sky: 0x1a2447, fog: 0x24365c, sun: 0x8fb4e0, sunI: 0.5, hemiI: 0.66, stars: 1 },
  { h: 24, sky: 0x0a1830, fog: 0x12263e, sun: 0x8fb4e0, sunI: 0.25, hemiI: 0.42, stars: 1 },
];
function applySky(hour) {
  let a = SKY_KEYS[0], b = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i++)
    if (hour >= SKY_KEYS[i].h && hour <= SKY_KEYS[i + 1].h) { a = SKY_KEYS[i]; b = SKY_KEYS[i + 1]; break; }
  const t = (hour - a.h) / Math.max(0.001, b.h - a.h);
  const mix = (ca, cb) => new THREE.Color(ca).lerp(new THREE.Color(cb), t);
  scene.background = mix(a.sky, b.sky);
  skyDome.material.uniforms.top.value.copy(mix(a.sky, b.sky));
  skyDome.material.uniforms.bottom.value.copy(mix(a.fog, b.fog));
  skyDome.position.set(player.x, 0, player.z);
  scene.fog.color.copy(mix(a.fog, b.fog));
  sun.color.copy(mix(a.sun, b.sun));
  sun.intensity = THREE.MathUtils.lerp(a.sunI, b.sunI, t);
  hemi.intensity = THREE.MathUtils.lerp(a.hemiI, b.hemiI, t);
  stars.material.opacity = THREE.MathUtils.lerp(a.stars, b.stars, t);
  const sunAngle = ((hour - 6) / 12) * Math.PI;
  const sx = Math.cos(sunAngle) * 900;
  const sy = Math.max(170, Math.sin(sunAngle) * 760);   // low sun, readable shadows
  sun.position.set(player.x + sx, sy, player.z + 300);
  sun.target.position.set(player.x, 0, player.z);
  sunDisc.position.set(player.x + sx * 1.9, Math.max(70, Math.sin(sunAngle) * 900), player.z - 260);
  sunDisc.lookAt(camera.position);
  sunDisc.material.color.copy(sun.color);
  sunDisc.visible = hour > 5.6 && hour < 20.4;
}

function placeActors(t) {
  const groundY = groundHeight(player.x, player.z);
  if (player.mode === 'scooter') {
    scooter.position.set(player.x, Math.max(0.45, groundY) + 0.05, player.z);
    scooter.rotation.set(0, player.heading,
      player.lean + Math.sin(t * 22) * Math.min(0.02, Math.abs(player.speedKmh) * 0.0004));
    courier.position.set(player.x - Math.sin(player.heading) * 0.4, scooter.position.y + 1.62, player.z - Math.cos(player.heading) * 0.4);
    courier.rotation.set(0.16, player.heading, player.lean * 0.85);
    swingLimbs(courier, 0, 0);
    const L = courier.userData.limbs;
    L.armL.rotation.x = L.armR.rotation.x = -0.95;
    L.legL.rotation.x = L.legR.rotation.x = -1.15;
    for (const w of scooter.userData.wheels) w.rotation.x += player.speedKmh * 0.012;
    boat.position.set(mooredBoat.x, -0.4 + Math.sin(t * 1.3) * 0.3, mooredBoat.z);
    boat.rotation.set(0, mooredBoat.heading, Math.sin(t * 1.1) * 0.04);
  } else if (player.mode === 'boat') {
    boat.position.set(player.x, -0.35 + Math.sin(t * 1.5) * 0.32, player.z);
    boat.rotation.set(Math.sin(t * 1.2) * 0.03, player.heading, Math.sin(t * 1.05) * 0.05);
    courier.position.set(player.x + Math.sin(player.heading) * 3.6, 3.1, player.z + Math.cos(player.heading) * 3.6);
    courier.rotation.set(0, player.heading, 0);
    swingLimbs(courier, player.walkPhase, 0.08);
    scooter.position.set(parkedScooter.x, Math.max(0.45, groundHeight(parkedScooter.x, parkedScooter.z)), parkedScooter.z);
    scooter.rotation.set(0, parkedScooter.heading, 0.06);
  } else {
    courier.position.set(player.x, groundY + Math.abs(Math.sin(player.walkPhase)) * 0.16, player.z);
    courier.rotation.set(0, player.heading, 0);
    swingLimbs(courier, player.walkPhase, Math.min(0.85, Math.abs(player.speedKmh) * 0.09));
    scooter.position.set(parkedScooter.x, Math.max(0.45, groundHeight(parkedScooter.x, parkedScooter.z)), parkedScooter.z);
    scooter.rotation.set(0, parkedScooter.heading, 0.06);
    boat.position.set(mooredBoat.x, -0.4 + Math.sin(t * 1.3) * 0.3, mooredBoat.z);
    boat.rotation.set(0, mooredBoat.heading, Math.sin(t * 1.1) * 0.04);
  }
  const target = state.task.target;
  beacon.position.set(target.x, Math.max(0.5, groundHeight(target.x, target.z)), target.z);
  parcelIcon.rotation.y = t * 1.6;
  parcelIcon.position.y = 15 + Math.sin(t * 2.2) * 1.6;
  beaconRing.scale.setScalar(1 + Math.sin(t * 3) * 0.09);
}

function cameraPose() {
  const yaw = player.heading + cam.yaw + lookYaw;
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  const rx = -fz, rz = fx;   // screen-right on the ground plane
  const cx = player.x - fx * cam.dist + rx * cam.side;
  const cz = player.z - fz * cam.dist + rz * cam.side;
  const cy = Math.max(groundHeight(cx, cz) + 4.5, cam.height + lookPitch * 22);
  return { pos: new THREE.Vector3(cx, cy, cz),
    look: new THREE.Vector3(player.x + fx * cam.lookAhead + rx * cam.lookSide,
      cam.lookY, player.z + fz * cam.lookAhead + rz * cam.lookSide) };
}
function updateCamera(dt) {
  if (!dragging) { lookYaw *= Math.max(0, 1 - dt * 0.7); lookPitch *= Math.max(0, 1 - dt * 0.7); }
  const pose = cameraPose();
  camera.position.lerp(pose.pos, Math.min(1, dt * 4.2));
  camera.lookAt(pose.look);
}
function snapCamera() {
  const pose = cameraPose();
  camera.position.copy(pose.pos);
  camera.lookAt(pose.look);
}

// Deterministic scene presets: the same island moments the screenshots show,
// reachable in normal play and via ?scene=cover|market|map|tide for captures.
function setScene(name) {
  if (name === 'market') {
    state.hour = 21.4; state.taskIndex = 1; state.task = STORY_TASKS[1]; state.routeChoice = 1;
    player.mode = 'foot'; player.x = 232; player.z = 130; player.heading = 2.9; player.speedKmh = 5;
    player.lean = 0;
    Object.assign(cam, { dist: 17, height: 9, side: -6.5, yaw: -0.15, lookAhead: 25, lookY: 6.5, lookSide: -2 });
    parkedScooter.x = 214; parkedScooter.z = 152; parkedScooter.heading = 2.4;
    setDialog('Nia of the Nets', 'Stall 9 · Lantern Market',
      'Forty lanterns and the drums start in ten minutes. You are a saint with a post bag.');
    document.getElementById('parcelLine').innerHTML = 'Lanterns: <b style="color:#ffd166">40 / 40</b> · drums in 10 min';
  } else if (name === 'tide') {
    state.hour = 19.85; state.taskIndex = 2; state.task = STORY_TASKS[2]; state.routeChoice = 3;
    player.mode = 'boat'; player.x = -452; player.z = 64; player.heading = 2.2; player.speedKmh = 19;
    player.lean = 0;
    Object.assign(cam, { dist: 23, height: 10, side: -9, yaw: -0.12, lookAhead: 30, lookY: 6.5, lookSide: 2 });
    setDialog('Captain Rook', 'Harbor radio · channel 6',
      'Causeway\'s awash, courier. Boat beats the coast road tonight — if you\'ve fuel.');
    document.getElementById('parcelLine').innerHTML = 'Mail sack: <b style="color:#37e0a0">dry</b> · spray rising';
  } else if (name === 'map') {
    state.hour = 19.22; player.mode = 'scooter'; player.x = 60; player.z = 228;
    player.heading = -Math.PI / 2; player.speedKmh = 0; player.lean = 0;
    Object.assign(cam, { dist: 24, height: 10.5, side: 5, yaw: -0.16, lookAhead: 30, lookY: 7.5, lookSide: 2 });
    if (!mapOpen) toggleMap();
  } else { // cover: 19:13 on the coast bend — wheel whole, lighthouse beacon, sea
    state.hour = 19.22; state.taskIndex = 0; state.task = STORY_TASKS[0]; state.routeChoice = 2;
    player.mode = 'scooter'; player.x = -70; player.z = 226; player.heading = -1.95;
    player.speedKmh = 47; player.lean = 0.17;
    Object.assign(cam, { dist: 15.6, height: 8.1, side: -7.2, yaw: -0.13, lookAhead: 26, lookY: 6.9, lookSide: 4.6 });
    // Stage the living street near the camera: dense traffic both ways,
    // walkers ashore, so the cover frame reads as a busy coast road.
    const stagedCars = [[1.9, -6.5, 0.038], [2.02, 6.5, -0.045], [2.13, -6.5, 0.034],
      [2.24, 6.5, -0.04], [2.36, -6.5, 0.037], [2.47, 6.5, -0.043], [2.6, -6.5, 0.033],
      [2.74, 6.5, -0.041], [1.79, 6.5, -0.046], [2.88, -6.5, 0.036]];
    stagedCars.forEach(([angle, lane, speed], i) => {
      Object.assign(crowd.cars[i], { angle, lane, speed });
    });
    const stagedWalkers = [[1.94, 1], [2.04, -1], [2.14, 1], [2.24, 1], [2.34, -1],
      [2.44, 1], [2.54, -1], [2.64, 1], [2.76, 1], [2.86, -1], [1.84, -1], [2.98, 1]];
    stagedWalkers.forEach(([angle, dir], i) => {
      Object.assign(crowd.walkers[i], { angle, dir, ring: true });
    });
    setDialog('Maud Ellery', 'Lighthouse keeper · radio',
      'Causeway goes under at 19:25, love — twelve minutes. Coast\'s safe, boat\'s steady.');
    document.getElementById('parcelLine').innerHTML = 'Cold-box: <b style="color:#37e0a0">4.2°C safe</b> · 38 min left';
  }
  snapCamera();
  refreshPanels();
}
const params = new URLSearchParams(location.search);
setScene(params.get('scene') || 'cover');
renderHud(state, player, districtAt(player.x, player.z));
drawMinimap(state, player);
placeActors(0);
applySky(state.hour);
updateCamera(1);
const freezeClock = params.has('still');
window.__tidepost = { state, player, setScene, chooseRoute, toggleVehicle, toggleMap,
  camera, landmarks: LANDMARKS, cam, snapCamera,
  version: 'TIDEPOST 1.0', districts: 6, deliveries: book.length, buildings: world.buildingCount };

let last = performance.now(), hudTick = 0, gullTick = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = now / 1000;
  if (!freezeClock && !mapOpen) {
    state.hour += dt / 30;
    if (state.hour >= 24) { state.hour -= 24; state.day += 1; showToast(`Day ${state.day} on the Kestrel Isles`); }
  }
  if (!mapOpen && !freezeClock) stepPlayer(dt);
  updateCrowdAndTraffic(crowd, freezeClock ? 0 : dt, t);
  world.ferrisWheel.rotation.z = t * 0.11;
  world.beamPivot.rotation.y = freezeClock ? -0.7 : t * 0.45;
  world.windmillBlades.rotation.z = t * 0.9;
  world.radioBeacon.material.color.setHex(Math.sin(t * 2.6) > 0.2 ? 0xff4a4a : 0x5c1a1a);
  const tide = tideState(state.hour);
  world.sea.position.y = -1.7 + tide.level * 1.9;
  world.foam.position.y = world.sea.position.y + 0.55 + Math.sin(t * 1.4) * 0.12;
  world.causeway.position.y = 1.15 - tide.level * 1.55;
  world.volcanoSmoke.position.x = LANDMARKS.volcano.x + 30 + Math.sin(t * 0.12) * 16;
  for (const cloud of world.clouds) {
    cloud.position.x += cloud.userData.drift * (freezeClock ? 0 : dt);
    if (cloud.position.x > 1500) cloud.position.x = -1500;
  }
  for (const gull of world.gulls) {
    const u = gull.userData, a = u.phase + (freezeClock ? 0.6 : t * u.speed);
    gull.position.set(u.cx + Math.cos(a) * u.radius,
      u.cy + Math.sin(a * 2.3) * 4, u.cz + Math.sin(a) * u.radius);
    gull.rotation.y = -a;
    const flap = Math.sin((freezeClock ? 1.4 : t * 7) + u.phase * 5) * 0.55;
    u.left.rotation.z = flap; u.right.rotation.z = -flap;
  }
  world.balloon.position.y = 238 + Math.sin(t * 0.22) * 9;
  world.balloon.position.x = -330 + Math.sin(t * 0.05) * 46;
  for (const boat of world.sailboats) {
    boat.position.y = -0.6 + Math.sin(t * 0.9 + boat.userData.phase) * 0.55;
    boat.rotation.z = Math.sin(t * 0.7 + boat.userData.phase) * 0.05;
  }
  placeActors(t);
  applySky(state.hour);
  updateCamera(dt);
  sounds.engine(player.speedKmh, player.mode);
  gullTick += dt;
  if (gullTick > 17) { gullTick = 0; if (state.hour > 6 && state.hour < 19) sounds.gull(); }
  hudTick += dt;
  if (hudTick > 0.12) {
    hudTick = 0;
    renderHud(state, player, districtAt(player.x, player.z));
    drawMinimap(state, player);
    if (mapOpen) drawFullMap(state, player, book, saves);
  }
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
