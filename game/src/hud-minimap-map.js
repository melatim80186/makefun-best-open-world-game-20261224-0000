// TIDEPOST interface: mission panel, priced routes, round minimap with the dashed
// route, and the full island map — drawn from the world's own coordinates.
import { DISTRICTS, LANDMARKS, RING_RADIUS, CAUSEWAY, coastRadiusAt } from './world-island.js';

// Trace the island's real shoreline (coves and headlands included) on a 2D map.
function traceCoastline(g, px, pz, inset) {
  g.beginPath();
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * Math.PI * 2, r = coastRadiusAt(a) - inset;
    const x = px(Math.cos(a) * r), y = pz(Math.sin(a) * r);
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.closePath();
}
import { tideState, windAt, formatClock, daypartName, priceRoutes } from './tasks-routes-tide.js';

const $ = (id) => document.getElementById(id);
let toastTimer = 0;
export function showToast(text) {
  const el = $('toast'); el.textContent = text; el.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.display = 'none'; }, 3400);
}
export function setDialog(who, role, line) {
  $('dialogWho').innerHTML = `${who} <span>${role}</span>`;
  $('dialogLine').textContent = `“${line}”`;
}

export function renderRoutePanel(state) {
  const routes = priceRoutes(state, state.task.targetName);
  $('routesTitle').textContent = `CHOOSE YOUR ROUTE — ${state.task.targetName}`;
  $('routeList').innerHTML = routes.map((r) => `
    <div class="route ${state.routeChoice === r.key ? 'sel' : ''}">
      <div class="key">${r.key}</div>
      <div><div class="name">${r.name} <span style="color:${r.color};font-size:11px">· ${r.risk.toUpperCase()}</span></div>
      <div class="meta">${r.via}<br>${r.note}</div></div>
      <div class="price">${r.mins ? `${r.mins} min` : '—'}<small>fuel ${r.fuel}%<br>pays $${r.pay}</small></div>
    </div>`).join('');
  return routes;
}

export function renderHud(state, player, district) {
  $('missionKicker').textContent = state.task.kicker;
  $('missionTitle').textContent = state.task.title;
  $('stageLabel').textContent = `STAGE ${state.task.stage}/${state.task.stages}`;
  document.querySelectorAll('#mission .stage i').forEach((bar, i) => {
    bar.className = i < state.task.stage - 1 ? 'on' : i === state.task.stage - 1 ? 'now' : '';
  });
  $('missionTask').textContent = `⚓ ${state.task.task}`;
  $('missionNext').innerHTML = `<b>NEXT</b> ${state.task.next}`;
  $('clock').textContent = formatClock(state.hour);
  $('dayLabel').textContent = `DAY ${state.day} · ${daypartName(state.hour)}`;
  $('money').textContent = `$${state.money.toLocaleString('en-US')}`;
  const tide = tideState(state.hour), wind = windAt(state.day, state.hour);
  const tideChip = $('tideChip');
  tideChip.textContent = tide.label;
  tideChip.className = `chip ${tide.flooded ? 'warn' : tide.rising ? 'warn' : 'good'}`;
  $('windChip').textContent = `WIND ${wind.dir} ${wind.knots} kn`;
  const stars = Math.max(1, Math.round(state.rep[district.id] / 22));
  $('repChip').textContent = `${district.name.split(' ')[0].toUpperCase()} REP ${'★'.repeat(stars)}${'☆'.repeat(5 - stars)}`;
  $('districtName').textContent = district.name;
  $('districtSub').textContent = `${district.blurb} · standing ${state.rep[district.id]}%`;
  $('standingBar').style.width = `${state.rep[district.id]}%`;
  $('speed').textContent = String(Math.round(Math.abs(player.speedKmh)));
  $('vehicleName').textContent = player.mode === 'scooter' ? 'POST SCOOTER · “KESTREL”'
    : player.mode === 'boat' ? 'WORK-BOAT · “MAILWIND”' : 'ON FOOT · POST BAG 6 KG';
  const fuelBars = '▮'.repeat(Math.max(0, Math.round(state.fuel / 20))) + '▯'.repeat(5 - Math.max(0, Math.round(state.fuel / 20)));
  $('fuelLine').textContent = player.mode === 'foot'
    ? `STAMINA ${fuelBars} · SCOOTER 12 M`
    : `FUEL ${fuelBars} ${Math.round(state.fuel)}% · PUMP 0.4 KM`;
  $('logRows').innerHTML = state.log.slice(0, 4).map((row) =>
    `<div><span>${row.when} ${row.what}</span><b>+$${row.pay}</b></div>`).join('');
}

// Round minimap: island shape, ring road, districts, dashed route to the target.
export function drawMinimap(state, player) {
  const c = $('minimap'), g = c.getContext('2d');
  const S = c.width, mid = S / 2, scale = (S / 2 - 6) / 400;
  const px = (x) => mid + x * scale, pz = (z) => mid + z * scale;
  g.clearRect(0, 0, S, S);
  g.fillStyle = '#0d4a66'; g.beginPath(); g.arc(mid, mid, mid - 2, 0, 7); g.fill();
  traceCoastline(g, px, pz, 0); g.fillStyle = '#f2dc9f'; g.fill();
  traceCoastline(g, px, pz, 26); g.fillStyle = '#69b85c'; g.fill();
  g.fillStyle = '#f2dc9f';
  g.beginPath(); g.arc(px(LANDMARKS.ternCay.x), pz(LANDMARKS.ternCay.z), 68 * scale, 0, 7); g.fill();
  g.beginPath(); g.arc(px(LANDMARKS.lighthouse.x), pz(LANDMARKS.lighthouse.z), 48 * scale, 0, 7); g.fill();
  g.fillStyle = '#69b85c';
  g.beginPath(); g.arc(px(LANDMARKS.ternCay.x), pz(LANDMARKS.ternCay.z), 50 * scale, 0, 7); g.fill();
  g.beginPath(); g.arc(px(LANDMARKS.lighthouse.x), pz(LANDMARKS.lighthouse.z), 34 * scale, 0, 7); g.fill();
  for (const d of DISTRICTS) {
    g.fillStyle = d.color; g.globalAlpha = 0.28;
    g.beginPath(); g.arc(px(d.x), pz(d.z), 46 * scale, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  g.strokeStyle = '#3c4654'; g.lineWidth = 5.5;
  g.beginPath(); g.arc(px(0), pz(0), RING_RADIUS * scale, 0, 7); g.stroke();
  g.strokeStyle = 'rgba(60,70,84,.8)'; g.lineWidth = 2.6;
  for (const d of DISTRICTS) { g.beginPath(); g.moveTo(px(0), pz(0)); g.lineTo(px(d.x), pz(d.z)); g.stroke(); }
  g.strokeStyle = tideState(state.hour).flooded ? '#ff8a7a' : '#ffd166';
  g.lineWidth = 3; g.setLineDash([4, 3]);
  g.beginPath(); g.moveTo(px(CAUSEWAY.from.x), pz(CAUSEWAY.from.z)); g.lineTo(px(CAUSEWAY.to.x), pz(CAUSEWAY.to.z)); g.stroke();
  g.setLineDash([]);
  for (const d of DISTRICTS) {
    g.fillStyle = d.color; g.beginPath(); g.arc(px(d.x), pz(d.z), 4.6, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.stroke();
  }
  // Dashed route: player → chosen waypoint → target.
  const t = state.task.target;
  g.strokeStyle = '#ffd166'; g.lineWidth = 4.2; g.setLineDash([7, 4]);
  g.beginPath(); g.moveTo(px(player.x), pz(player.z));
  if (state.routeChoice === 2) g.lineTo(px(CAUSEWAY.from.x), pz(CAUSEWAY.from.z));
  if (state.routeChoice === 3) g.lineTo(px(-40), pz(356));
  g.lineTo(px(t.x), pz(t.z)); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#ff5d5d';
  g.beginPath(); g.arc(px(t.x), pz(t.z), 6, 0, 7); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#fff'; g.font = '900 10px Arial'; g.textAlign = 'center';
  g.fillText('!', px(t.x), pz(t.z) + 3.5);
  // Player arrow.
  g.save(); g.translate(px(player.x), pz(player.z)); g.rotate(-player.heading + Math.PI);
  g.fillStyle = '#ffffff'; g.strokeStyle = '#0d3a4a'; g.lineWidth = 1.6;
  g.beginPath(); g.moveTo(0, -8); g.lineTo(5.5, 6); g.lineTo(0, 3); g.lineTo(-5.5, 6); g.closePath();
  g.fill(); g.stroke(); g.restore();
  g.fillStyle = '#fff'; g.font = '900 11px Arial'; g.fillText('N', mid, 15);
}

// Full island map: same shape as the world, counts, task list, save slots, percent.
export function drawFullMap(state, player, book, saves) {
  const c = $('mapCanvas'), g = c.getContext('2d');
  const W = c.width, H = c.height;
  g.fillStyle = '#0a2e44'; g.fillRect(0, 0, W, H);
  const cx = 402, cy = 404, scale = 0.72;
  const px = (x) => cx + x * scale, pz = (z) => cy + z * scale;
  g.fillStyle = '#0d4a66'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = 'rgba(255,255,255,.14)';
    g.fillRect((i * 173) % W, (i * 97) % H, 26, 2);
  }
  traceCoastline(g, px, pz, 0); g.fillStyle = '#f2dc9f'; g.fill();
  traceCoastline(g, px, pz, 24); g.fillStyle = '#69b85c'; g.fill();
  g.fillStyle = '#4a9e52';
  g.beginPath(); g.ellipse(px(30), pz(-228), 84 * scale, 62 * scale, 0.5, 0, 7); g.fill();
  g.beginPath(); g.ellipse(px(198), pz(-198), 76 * scale, 58 * scale, -0.4, 0, 7); g.fill();
  g.fillStyle = '#8fd45f';
  for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(px(-238), pz(26), (58 - i * 10) * scale, 0, 7); g.strokeStyle = '#5da856'; g.lineWidth = 7; g.stroke(); }
  g.fillStyle = '#f2dc9f';
  g.beginPath(); g.arc(px(LANDMARKS.ternCay.x), pz(LANDMARKS.ternCay.z), 72 * scale, 0, 7); g.fill();
  g.beginPath(); g.arc(px(LANDMARKS.lighthouse.x), pz(LANDMARKS.lighthouse.z), 52 * scale, 0, 7); g.fill();
  g.fillStyle = '#69b85c';
  g.beginPath(); g.arc(px(LANDMARKS.ternCay.x), pz(LANDMARKS.ternCay.z), 54 * scale, 0, 7); g.fill();
  g.beginPath(); g.arc(px(LANDMARKS.lighthouse.x), pz(LANDMARKS.lighthouse.z), 36 * scale, 0, 7); g.fill();
  // District tint washes so the chart reads as six coloured neighbourhoods
  // with landmarks, not one flat green island.
  for (const d of DISTRICTS) {
    g.globalAlpha = 0.34; g.fillStyle = d.color;
    g.beginPath(); g.arc(px(d.x), pz(d.z), 118 * scale, 0, 7); g.fill();
    g.globalAlpha = 1;
  }
  g.strokeStyle = '#3c4654'; g.lineWidth = 13;
  g.beginPath(); g.arc(px(0), pz(0), RING_RADIUS * scale, 0, 7); g.stroke();
  g.lineWidth = 7;
  for (const d of DISTRICTS) { g.beginPath(); g.moveTo(px(0), pz(0)); g.lineTo(px(d.x), pz(d.z)); g.stroke(); }
  g.strokeStyle = tideState(state.hour).flooded ? '#ff8a7a' : '#ffd166';
  g.lineWidth = 5; g.setLineDash([10, 7]);
  g.beginPath(); g.moveTo(px(CAUSEWAY.from.x), pz(CAUSEWAY.from.z)); g.lineTo(px(CAUSEWAY.to.x), pz(CAUSEWAY.to.z)); g.stroke();
  g.setLineDash([]);
  g.fillStyle = '#fff'; g.font = '900 34px Arial'; g.textAlign = 'left';
  g.fillText('KESTREL ISLES — TIDEPOST CHART', 36, 52);
  g.font = '800 19px Arial'; g.fillStyle = '#ffd166';
  g.fillText('48 DELIVERIES · 6 DISTRICTS · 3 VEHICLES · 9 LANDMARKS · 2 TIDES A DAY', 36, 84);
  g.font = '700 15px Arial'; g.fillStyle = '#cfe8ff';
  g.fillText(`Day ${state.day} · ${formatClock(state.hour)} · ${tideState(state.hour).label}`, 36, 110);
  for (const d of DISTRICTS) {
    g.fillStyle = d.color; g.beginPath(); g.arc(px(d.x), pz(d.z), 11, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.stroke();
    g.font = '900 16px Arial'; g.textAlign = 'center';
    const labelW = g.measureText(d.name.toUpperCase()).width + 18;
    g.fillStyle = 'rgba(8,22,36,.88)';
    g.beginPath(); g.roundRect(px(d.x) - labelW / 2, pz(d.z) - 36, labelW, 24, 12); g.fill();
    g.fillStyle = '#ffffff';
    g.fillText(d.name.toUpperCase(), px(d.x), pz(d.z) - 19);
    g.fillStyle = 'rgba(255,255,255,.92)'; g.font = '700 12.5px Arial';
    g.fillText(`rep ${state.rep[d.id]}%`, px(d.x), pz(d.z) + 27);
  }
  const marks = [[LANDMARKS.lighthouse, 'GULLROCK LIGHT', 8, -24], [LANDMARKS.ferris, 'HARBOR WHEEL', 20, 32],
    [LANDMARKS.radio, 'SIGNAL MAST', 44, -16], [LANDMARKS.clock, 'CLOCK TOWER', -80, 20],
    [LANDMARKS.windmill, 'TERRACE MILL', -56, -10], [LANDMARKS.ternCay, 'TERN CAY (BOAT)', 0, -18]];
  g.textAlign = 'center';
  for (const [p, label, ox, oy] of marks) {
    g.fillStyle = '#ff5d5d'; g.beginPath(); g.arc(px(p.x), pz(p.z), 6, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#fff'; g.font = '900 13px Arial';
    g.fillText(label, px(p.x) + ox, pz(p.z) + oy);
  }
  const t = state.task.target;
  g.strokeStyle = '#ffd166'; g.lineWidth = 4; g.setLineDash([9, 7]);
  g.beginPath(); g.moveTo(px(player.x), pz(player.z));
  if (state.routeChoice === 2) g.lineTo(px(CAUSEWAY.from.x), pz(CAUSEWAY.from.z));
  if (state.routeChoice === 3) g.lineTo(px(-40), pz(356));
  g.lineTo(px(t.x), pz(t.z)); g.stroke();
  g.setLineDash([]);
  g.save(); g.translate(px(player.x), pz(player.z)); g.rotate(-player.heading + Math.PI);
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -13); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9);
  g.closePath(); g.fill(); g.restore();
  g.fillStyle = '#fff'; g.font = '900 15px Arial'; g.fillText('YOU', px(player.x), pz(player.z) + 28);

  // Right rail: progress, next deliveries, save slots.
  const rx = 838;
  g.fillStyle = 'rgba(8,22,36,.88)';
  g.beginPath(); g.roundRect(rx - 18, 28, 424, 664, 18); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1.5; g.stroke();
  g.textAlign = 'left'; g.fillStyle = '#ffd166'; g.font = '900 24px Arial';
  g.fillText(`ISLAND ${state.completePct}% COMPLETE`, rx, 72);
  g.fillStyle = '#23435e'; g.beginPath(); g.roundRect(rx, 86, 388, 14, 7); g.fill();
  g.fillStyle = '#37e0a0'; g.beginPath(); g.roundRect(rx, 86, 388 * state.completePct / 100, 14, 7); g.fill();
  g.fillStyle = '#cfe8ff'; g.font = '700 16px Arial';
  g.fillText(`Delivered ${state.delivered}/48 · Photos ${state.photos}/12 · Beacons ${state.beaconsLit}/6`, rx, 128);
  g.fillText(`Places found ${state.discovered}/18 · Money $${state.money.toLocaleString('en-US')} · Fuel ${Math.round(state.fuel)}%`, rx, 152);
  g.fillStyle = '#9be7ff'; g.font = '900 17px Arial';
  g.fillText('NEXT DELIVERIES', rx, 192);
  const upcoming = book.filter((b) => !b.done).slice(0, 6);
  g.font = '700 15.5px Arial';
  upcoming.forEach((b, i) => {
    const y = 220 + i * 34;
    g.fillStyle = i === 0 ? '#ffd166' : '#eaf6ff';
    g.fillText(`${b.n}. ${b.title}`, rx, y);
    g.fillStyle = '#37e0a0'; g.textAlign = 'right';
    g.fillText(`$${b.pay}`, rx + 388, y); g.textAlign = 'left';
    g.fillStyle = 'rgba(207,232,255,.75)'; g.font = '600 13px Arial';
    g.fillText(`${b.kind} · from ${b.from} · ${b.sender}`, rx + 22, y + 16);
    g.font = '700 15.5px Arial';
  });
  g.fillStyle = '#9be7ff'; g.font = '900 17px Arial';
  g.fillText('SAVE SLOTS  (keys 7 · 8 · 9)', rx, 462);
  saves.forEach((s, i) => {
    const y = 486 + i * 52;
    g.fillStyle = 'rgba(255,255,255,.07)';
    g.beginPath(); g.roundRect(rx, y - 24, 388, 42, 10); g.fill();
    g.fillStyle = s ? '#eaf6ff' : 'rgba(207,232,255,.55)';
    g.font = '800 15.5px Arial';
    g.fillText(s ? `SLOT ${i + 1} — Day ${s.day} ${formatClock(s.hour)} · $${s.money} · ${s.delivered}/48 delivered`
      : `SLOT ${i + 1} — empty`, rx + 14, y + 3);
  });
  g.fillStyle = '#ffd166'; g.font = '800 15px Arial';
  g.fillText('M close map · the dashed road floods twice a day', rx, 668);
}
export function setMapOpen(open) {
  $('mapOverlay').style.display = open ? 'block' : 'none';
}
