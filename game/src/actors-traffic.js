// TIDEPOST actors: the courier, her scooter and boat, and a living island around her —
// pedestrians on the sidewalks, traffic on the coast road, boats, gulls and clouds.
import * as THREE from 'three';
import { RING_RADIUS, groundHeight, seededRandom } from './world-island.js';

function part(geo, color, x, y, z) {
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color }));
  m.position.set(x, y, z); m.castShadow = true;
  return m;
}
const boxGeo = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const sphGeo = (r) => new THREE.SphereGeometry(r, 12, 10);
const cylGeo = (rt, rb, h, s = 10) => new THREE.CylinderGeometry(rt, rb, h, s);

// A readable little person: head, cap, torso, swinging arms and legs.
export function buildPerson(shirt, pants, skin, capColor) {
  const g = new THREE.Group();
  const torso = part(boxGeo(0.95, 1.25, 0.55), shirt, 0, 1.55, 0); g.add(torso);
  const head = part(sphGeo(0.42), skin, 0, 2.55, 0); g.add(head);
  const cap = part(cylGeo(0.46, 0.48, 0.3, 12), capColor, 0, 2.86, 0); g.add(cap);
  const brim = part(boxGeo(0.7, 0.09, 0.55), capColor, 0, 2.76, 0.52); g.add(brim);
  const limbs = {};
  for (const side of [-1, 1]) {
    const armPivot = new THREE.Group(); armPivot.position.set(side * 0.62, 2.05, 0);
    armPivot.add(part(boxGeo(0.34, 1.15, 0.34), shirt, 0, -0.5, 0));
    armPivot.add(part(sphGeo(0.2), skin, 0, -1.12, 0));
    g.add(armPivot); limbs[side < 0 ? 'armL' : 'armR'] = armPivot;
    const legPivot = new THREE.Group(); legPivot.position.set(side * 0.27, 0.95, 0);
    legPivot.add(part(boxGeo(0.4, 0.95, 0.4), pants, 0, -0.48, 0));
    legPivot.add(part(boxGeo(0.42, 0.22, 0.72), 0x2c2c34, 0, -0.92, 0.12));
    g.add(legPivot); limbs[side < 0 ? 'legL' : 'legR'] = legPivot;
  }
  g.userData.limbs = limbs;
  return g;
}
export function swingLimbs(person, phase, amount) {
  const L = person.userData.limbs; if (!L) return;
  const s = Math.sin(phase) * amount;
  L.armL.rotation.x = s; L.armR.rotation.x = -s;
  L.legL.rotation.x = -s; L.legR.rotation.x = s;
}

// The post scooter: coral body, slim cold-box with a white cross, headlamp,
// wide bars with mirrors, whitewall wheels and a lit taillight — a silhouette
// that still reads as a scooter from a rear three-quarter chase camera.
export function buildScooter() {
  const g = new THREE.Group();
  const body = part(boxGeo(0.82, 0.72, 2.7), 0xff6b4a, 0, 0.8, -0.1); g.add(body);
  const floor = part(boxGeo(0.95, 0.16, 1.1), 0x2c3e50, 0, 0.52, 0.55); g.add(floor);
  const shield = part(boxGeo(0.92, 1.3, 0.28), 0xff8a5c, 0, 1.28, 1.08); shield.rotation.x = -0.22; g.add(shield);
  const seat = part(boxGeo(0.78, 0.3, 1.45), 0x2c3e50, 0, 1.3, -0.5); g.add(seat);
  const postBox = part(boxGeo(1.08, 0.98, 1.08), 0xffd166, 0, 1.92, -1.62); g.add(postBox);
  const stripe = part(boxGeo(1.13, 0.24, 1.13), 0x0d5c6e, 0, 1.92, -1.62); g.add(stripe);
  const crossV = part(boxGeo(0.3, 0.72, 0.06), 0xffffff, 0, 1.92, -2.18); g.add(crossV);
  const crossH = part(boxGeo(0.72, 0.3, 0.06), 0xffffff, 0, 1.92, -2.18); g.add(crossH);
  const lamp = new THREE.Mesh(sphGeo(0.3), new THREE.MeshBasicMaterial({ color: 0xfff2b0 }));
  lamp.position.set(0, 1.66, 1.3); g.add(lamp);
  const taillight = new THREE.Mesh(boxGeo(0.42, 0.22, 0.1),
    new THREE.MeshBasicMaterial({ color: 0xff2e2e }));
  taillight.position.set(0, 1.12, -1.52); g.add(taillight);
  const bars = part(cylGeo(0.07, 0.07, 1.6, 6), 0x333a44, 0, 2.0, 0.9);
  bars.rotation.z = Math.PI / 2; g.add(bars);
  for (const side of [-1, 1]) {
    const grip = part(cylGeo(0.11, 0.11, 0.34, 7), 0x1d2129, side * 0.82, 2.0, 0.9);
    grip.rotation.z = Math.PI / 2; g.add(grip);
    const stalk = part(cylGeo(0.045, 0.045, 0.55, 5), 0x333a44, side * 0.72, 2.3, 0.9);
    stalk.rotation.z = side * -0.35; g.add(stalk);
    const mirror = part(cylGeo(0.21, 0.21, 0.07, 12), 0xbfe3ff, side * 0.84, 2.56, 0.9);
    mirror.rotation.x = Math.PI / 2; g.add(mirror);
    const fork = part(cylGeo(0.08, 0.08, 1.5, 6), 0x8a97a8, side * 0.24, 1.05, 1.22);
    fork.rotation.x = 0.28; g.add(fork);
  }
  const wheels = [];
  for (const z of [1.28, -1.28]) {
    const wheel = new THREE.Group();
    const tyre = part(cylGeo(0.56, 0.56, 0.34, 18), 0x22262e, 0, 0, 0);
    tyre.rotation.z = Math.PI / 2; wheel.add(tyre);
    const wall = part(cylGeo(0.4, 0.4, 0.37, 18), 0xf4f0e6, 0, 0, 0);
    wall.rotation.z = Math.PI / 2; wheel.add(wall);
    const hub = part(cylGeo(0.22, 0.22, 0.42, 10), 0xd84a3a, 0, 0, 0);
    hub.rotation.z = Math.PI / 2; wheel.add(hub);
    wheel.position.set(0, 0.56, z); g.add(wheel); wheels.push(wheel);
  }
  g.userData.wheels = wheels;
  return g;
}

// A small island car with cabin, wheels and headlights.
export function buildCar(color) {
  const g = new THREE.Group();
  g.add(part(boxGeo(2.1, 0.85, 4.6), color, 0, 0.85, 0));
  g.add(part(boxGeo(1.9, 0.8, 2.3), 0x22384c, 0, 1.62, -0.25));
  g.add(part(boxGeo(2.14, 0.3, 0.5), 0xf4f0e6, 0, 0.62, 2.25));
  for (const [x, z] of [[-0.95, 1.55], [0.95, 1.55], [-0.95, -1.55], [0.95, -1.55]]) {
    const w = part(cylGeo(0.46, 0.46, 0.36, 14), 0x1d2129, x, 0.46, z);
    w.rotation.z = Math.PI / 2; g.add(w);
  }
  for (const x of [-0.7, 0.7]) {
    const hl = new THREE.Mesh(sphGeo(0.2), new THREE.MeshBasicMaterial({ color: 0xfff2b0 }));
    hl.position.set(x, 0.95, 2.32); g.add(hl);
  }
  return g;
}

// The harbor work-boat: hull, cabin, mast, crates — wind pushes it, tide floats it.
export function buildBoat(hullColor = 0x2a7a9e) {
  const g = new THREE.Group();
  const hull = part(boxGeo(3.4, 1.7, 9.5), hullColor, 0, 0.9, 0); g.add(hull);
  const bow = part(cylGeo(0.1, 1.7, 4.4, 4), hullColor, 0, 0.9, 6.4);
  bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(1, 1, 0.42); g.add(bow);
  g.add(part(boxGeo(3.7, 0.35, 9.9), 0xf2e3c6, 0, 1.85, 0));
  g.add(part(boxGeo(2.5, 1.9, 2.9), 0xf6f0e0, 0, 2.9, -1.4));
  g.add(part(boxGeo(2.7, 0.3, 3.2), 0xc4553b, 0, 4.0, -1.4));
  g.add(part(boxGeo(2.2, 0.9, 0.15), 0x22384c, 0, 3.25, 0.08));
  const mast = part(cylGeo(0.12, 0.18, 8.5, 7), 0x8a6a4e, 0, 6, 2.6); g.add(mast);
  const sail = part(boxGeo(0.12, 5.6, 3.6), 0xfff6e0, 0.1, 6.4, 0.9); sail.rotation.x = 0.1; g.add(sail);
  g.add(part(boxGeo(1.5, 1.5, 1.5), 0xffd166, -0.8, 2.7, -4));
  g.add(part(boxGeo(1.3, 1.3, 1.3), 0xff6b4a, 0.9, 2.6, -4.1));
  const lamp = new THREE.Mesh(sphGeo(0.3), new THREE.MeshBasicMaterial({ color: 0xffd98a }));
  lamp.position.set(0, 10.4, 2.6); g.add(lamp);
  return g;
}

const SHIRTS = [0xff6b4a, 0x37b6e0, 0xffd166, 0x7be0a3, 0xff8fab, 0xb88aff, 0xf2f0e6, 0x4ac8a0];
const SKINS = [0x8a5a3b, 0xc98a5f, 0xe8b88a, 0x6e452a, 0xf0c8a0];

export function buildCrowdAndTraffic(scene) {
  const rng = seededRandom(777001);
  const walkers = [];
  for (let i = 0; i < 78; i++) {
    const p = buildPerson(SHIRTS[i % 8], [0x2c3e50, 0x5a4632, 0x37505e, 0x6e3a4a][i % 4],
      SKINS[i % 5], SHIRTS[(i + 3) % 8]);
    const onRing = i < 56;
    let a = rng() * Math.PI * 2;
    if (onRing && a > 1.5 && a < 1.98) a += 0.55;   // keep the harbor-bend foreground clear
    const spot = onRing
      ? { x: Math.cos(a) * (RING_RADIUS + (i % 2 ? 18 : -18)), z: Math.sin(a) * (RING_RADIUS + (i % 2 ? 18 : -18)), angle: a, ring: true, dir: i % 2 ? 1 : -1, speed: 0.014 + rng() * 0.012 }
      : { x: 248 + (rng() - 0.5) * 120, z: 88 + (rng() - 0.5) * 100, angle: rng() * 6.28, ring: false, dir: 1, speed: 2.2 + rng() * 1.6 };
    p.position.set(spot.x, groundHeight(spot.x, spot.z), spot.z);
    p.scale.setScalar(1.72);
    scene.add(p);
    walkers.push({ mesh: p, ...spot, phase: rng() * 9 });
  }
  const cars = [];
  const carColors = [0xd84a3a, 0x37b6e0, 0xffd166, 0xf2f0e6, 0x5fd0a5, 0xff8a4a, 0x8a6ae0, 0x3a5a8c];
  for (let i = 0; i < 36; i++) {
    const car = buildCar(carColors[i % 8]);
    car.scale.setScalar(1.3);
    scene.add(car);
    let carAngle = (i / 36) * Math.PI * 2 + rng() * 0.08;
    if (carAngle > 1.55 && carAngle < 1.95) carAngle += 0.6;
    cars.push({ mesh: car, angle: carAngle, lane: i % 2 ? 6.5 : -6.5,
      speed: (i % 2 ? 1 : -1) * (0.028 + rng() * 0.02) });
  }
  const boats = [];
  for (let i = 0; i < 9; i++) {
    const boat = buildBoat([0x2a7a9e, 0xc4553b, 0x2a9e6e, 0xe0a03a][i % 4]);
    scene.add(boat);
    boats.push({ mesh: boat, angle: rng() * 6.28, radius: 385 + rng() * 130,
      speed: (i % 2 ? 1 : -1) * (0.008 + rng() * 0.008), phase: rng() * 9 });
  }
  // Parked scooters and cars near the harbor and market for street life.
  for (let i = 0; i < 12; i++) {
    let a = rng() * 6.28;
    if (a > 1.45 && a < 2.05) a += 0.75;
    const r = RING_RADIUS + 17.5;
    const parked = i % 3 === 0 ? buildCar(carColors[(i + 2) % 8]) : buildScooter();
    parked.position.set(Math.cos(a) * r, 0.45, Math.sin(a) * r);
    parked.rotation.y = -a + (rng() - 0.5) * 0.4;
    scene.add(parked);
  }
  const birds = [];
  for (let i = 0; i < 22; i++) {
    const bird = new THREE.Group();
    for (const side of [-1, 1]) {
      const wing = part(boxGeo(1.9, 0.09, 0.55), 0xffffff, side * 0.95, 0, 0);
      wing.rotation.z = side * 0.35; bird.add(wing);
    }
    scene.add(bird);
    birds.push({ mesh: bird, angle: rng() * 6.28, radius: 180 + rng() * 260,
      height: 55 + rng() * 45, speed: 0.02 + rng() * 0.025, phase: rng() * 9 });
  }
  const clouds = [];
  const cloudMat = new THREE.MeshLambertMaterial({
    color: 0xfff1e0, emissive: 0x664433, transparent: true, opacity: 0.92 });
  for (let i = 0; i < 22; i++) {
    const cloud = new THREE.Group();
    for (let k = 0; k < 6; k++) {
      const puff = new THREE.Mesh(sphGeo(8 + rng() * 11), cloudMat);
      puff.position.set(k * 10 - 25 + rng() * 6, rng() * 4, rng() * 9 - 4.5);
      puff.scale.y = 0.42; cloud.add(puff);
    }
    cloud.position.set((rng() - 0.5) * 1500, 118 + rng() * 85, (rng() - 0.5) * 1500);
    scene.add(cloud);
    clouds.push({ mesh: cloud, drift: 1.6 + rng() * 2.2 });
  }
  return { walkers, cars, boats, birds, clouds };
}

export function updateCrowdAndTraffic(world, dt, t) {
  for (const w of world.walkers) {
    w.phase += dt * 7;
    if (w.ring) {
      w.angle += w.dir * w.speed * dt;
      const r = RING_RADIUS + (w.dir > 0 ? 18 : -18);
      w.x = Math.cos(w.angle) * r; w.z = Math.sin(w.angle) * r;
      w.mesh.rotation.y = -w.angle + (w.dir > 0 ? 0 : Math.PI);
    } else {
      w.x += Math.cos(w.angle) * w.speed * dt;
      w.z += Math.sin(w.angle) * w.speed * dt;
      if (Math.hypot(w.x - 248, w.z - 88) > 78) w.angle += Math.PI + (Math.sin(t + w.phase) * 0.4);
      w.mesh.rotation.y = Math.atan2(Math.cos(w.angle), Math.sin(w.angle));
    }
    w.mesh.position.set(w.x, groundHeight(w.x, w.z) + Math.abs(Math.sin(w.phase)) * 0.14, w.z);
    swingLimbs(w.mesh, w.phase, 0.62);
  }
  for (const c of world.cars) {
    c.angle += c.speed * dt;
    const r = RING_RADIUS + c.lane;
    c.mesh.position.set(Math.cos(c.angle) * r, 0.5, Math.sin(c.angle) * r);
    c.mesh.rotation.y = -c.angle + (c.speed > 0 ? 0 : Math.PI);
  }
  for (const b of world.boats) {
    b.angle += b.speed * dt;
    b.mesh.position.set(Math.cos(b.angle) * b.radius,
      -0.5 + Math.sin(t * 1.3 + b.phase) * 0.35, Math.sin(b.angle) * b.radius);
    b.mesh.rotation.y = -b.angle + (b.speed > 0 ? 0 : Math.PI);
    b.mesh.rotation.z = Math.sin(t * 1.1 + b.phase) * 0.045;
  }
  for (const b of world.birds) {
    b.angle += b.speed * dt;
    b.mesh.position.set(Math.cos(b.angle) * b.radius,
      b.height + Math.sin(t * 2 + b.phase) * 2.4, Math.sin(b.angle) * b.radius);
    b.mesh.rotation.y = -b.angle;
    const flap = Math.sin(t * 9 + b.phase) * 0.5;
    b.mesh.children[0].rotation.z = -0.35 - flap;
    b.mesh.children[1].rotation.z = 0.35 + flap;
  }
  for (const c of world.clouds) {
    c.mesh.position.x += c.drift * dt;
    if (c.mesh.position.x > 800) c.mesh.position.x = -800;
  }
}
