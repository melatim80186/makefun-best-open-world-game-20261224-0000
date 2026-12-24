// TIDEPOST rules: the tide closes the causeway twice a day, so every delivery is
// priced three ways — minutes, fuel, or a wet shortcut. Choosing is the game.
import { DISTRICTS, LANDMARKS } from './world-island.js';

// World clock: one game day is twelve real minutes. Tide follows the clock,
// flooding the causeway around 07:30 and 19:30, baring it at 01:30 and 13:30.
export function tideLevelAt(hour) {
  // High water 09:30 and 21:30; the causeway drowns about 19:25 and bares 23:40.
  return 0.5 + 0.5 * Math.sin(((hour - 18.5) / 12) * Math.PI * 2);
}
export function tideState(hour) {
  const level = tideLevelAt(hour);
  const rising = tideLevelAt(hour + 0.25) > level;
  const flooded = level > 0.72;
  const nextFlood = hour < 7.4 ? '07:25' : hour < 19.4 ? '19:25' : '07:25';
  const nextBare = hour < 11.7 ? '11:40' : hour < 23.7 ? '23:40' : '11:40';
  return { level, rising, flooded, nextFlood, nextBare,
    label: flooded ? `CAUSEWAY UNDER WATER · BARE AT ${nextBare}`
      : rising ? `TIDE RISING · CAUSEWAY FLOODS ${nextFlood}`
      : `TIDE FALLING · CAUSEWAY DRY TILL ${nextFlood}` };
}
export function windAt(day, hour) {
  const dirs = ['NE', 'E', 'SE', 'S', 'SW', 'W', 'NW', 'N'];
  const idx = Math.floor(day * 3 + hour / 3) % 8;
  return { dir: dirs[idx], knots: 6 + ((day * 7 + Math.floor(hour)) % 13),
    boatFactor: [0.82, 0.95, 1.08, 1.18, 1.1, 0.98, 0.88, 0.8][idx] };
}

const SENDERS = ['Maud Ellery', 'Old Fen', 'Sister Alba', 'Captain Rook', 'Pell the Baker',
  'Nia of the Nets', 'Mayor Sable', 'Tomas Rye', 'Widow Hart', 'Brother Coil',
  'Ana Marisol', 'Dr. Fenwick', 'Juno Park', 'Hessa Lind', 'Marco Venn'];
const GOODS = ['cold-box of serum', 'wedding cake', 'brass telescope', 'live orchids',
  'radio valves', 'sourdough starter', 'chart corrections', 'goat cheese wheel',
  'firework shells', 'wedding rings', 'storm lanterns', 'seed potatoes',
  'violin strings', 'tide tables', 'baby kestrels', 'copper kettle'];
const KINDS = ['parcel', 'passenger', 'photo', 'repair'];

// 48 named deliveries across six districts: the count on the map is real content.
export function buildDeliveryBook() {
  const book = [];
  for (let i = 0; i < 48; i++) {
    const from = DISTRICTS[i % 6], to = DISTRICTS[(i * 5 + 2) % 6 === i % 6 ? (i + 3) % 6 : (i * 5 + 2) % 6];
    const kind = KINDS[i % 4];
    book.push({
      n: i + 1, kind, from: from.id, to: to.id,
      sender: SENDERS[i % SENDERS.length], goods: GOODS[(i * 7) % GOODS.length],
      title: kind === 'photo' ? `Photograph ${to.name} at dusk`
        : kind === 'repair' ? `Relight the ${to.name} beacon`
        : kind === 'passenger' ? `Carry ${SENDERS[i % SENDERS.length]} to ${to.name}`
        : `${GOODS[(i * 7) % GOODS.length][0].toUpperCase()}${GOODS[(i * 7) % GOODS.length].slice(1)} for ${to.name}`,
      pay: 24 + ((i * 37) % 90), done: i < 13,
    });
  }
  // The next three rows are the story deliveries the player is riding right now.
  Object.assign(book[13], { title: 'Serum for the Lighthouse', kind: 'parcel', sender: 'Maud Ellery', pay: 86 });
  Object.assign(book[14], { title: 'Lanterns for the Night Market', kind: 'parcel', sender: 'Nia of the Nets', pay: 54 });
  Object.assign(book[15], { title: 'Mail sack home before dark', kind: 'passenger', sender: 'Captain Rook', pay: 72 });
  return book;
}

export const STORY_TASKS = [
  { title: 'Serum for the Lighthouse', kicker: 'DELIVERY 14/48 · HARBOR POST', stage: 2, stages: 4,
    task: 'Carry the cold-box to Keeper Maud at Gullrock Light before the tide turns',
    next: 'Ring the harbor bell, then take the night parcel to Lantern Market',
    target: LANDMARKS.lighthouse, targetName: 'GULLROCK LIGHT', pay: 86 },
  { title: 'Lanterns for the Night Market', kicker: 'DELIVERY 15/48 · LANTERN MARKET', stage: 1, stages: 3,
    task: 'Deliver 40 paper lanterns to stall 9 before the festival drums',
    next: 'Photograph the market arch from the east steps',
    target: { x: DISTRICTS[1].x, z: DISTRICTS[1].z }, targetName: 'LANTERN MARKET', pay: 54 },
  { title: 'The Causeway Decision', kicker: 'DELIVERY 16/48 · GULLROCK RUN', stage: 3, stages: 4,
    task: 'Serum is safe. Now get yourself and the mail sack back before dark',
    next: 'Sleep at the post office, or ride the last boat to Fisher\'s Row',
    target: { x: DISTRICTS[0].x, z: DISTRICTS[0].z }, targetName: 'HARBOR STEPS', pay: 72 },
];

// Three priced ways to everywhere — a real triangle, no route wins every number:
// the coast road is safe and cheap but slow, the causeway is fastest with a rush
// bonus but the flood can take it, the work-boat is steady yet thirsty and the
// harbor fee comes out of your pay. Numbers move with tide, wind and traffic.
export function priceRoutes(state, targetName) {
  const tide = tideState(state.hour);
  const wind = windAt(state.day, state.hour);
  const marketBusy = state.hour > 17 && state.hour < 23;
  const causewayMins = tide.flooded ? 0 : Math.round(8 + tide.level * 6);
  return [
    { key: 1, name: 'Coast road', via: 'via Ferris pier · shore lane',
      mins: marketBusy ? 24 : 19, fuel: 6, pay: state.task.pay,
      note: marketBusy ? 'dry + lit · market carts slow you' : 'dry, lit, predictable',
      risk: 'safe but slow', color: '#37e0a0' },
    { key: 2, name: 'Tidal causeway', via: 'stone spine straight to Gullrock',
      mins: tide.flooded ? 0 : causewayMins, fuel: 4, pay: state.task.pay + 18,
      note: tide.flooded ? `under water · bare at ${tide.nextBare}` : `floods ${tide.nextFlood} · spray on stones`,
      risk: tide.flooded ? 'closed' : tide.level > 0.6 ? 'flood risk' : 'fastest',
      color: tide.flooded ? '#ff8a7a' : '#ffd166' },
    { key: 3, name: 'Work-boat', via: `harbor jetty · wind ${wind.dir} ${wind.knots} kn`,
      mins: Math.round(21 * wind.boatFactor), fuel: 14, pay: Math.max(10, state.task.pay - 8),
      note: wind.boatFactor < 1 ? 'harbor fee −$8 · tailwind' : 'harbor fee −$8 · headwind chop',
      risk: 'steady', color: '#9be7ff' },
  ];
}

export function freshState() {
  return {
    day: 6, hour: 18.7, money: 1284, fuel: 68, mode: 'scooter',
    taskIndex: 0, task: STORY_TASKS[0], routeChoice: 2,
    rep: { harbor: 72, market: 58, oldtown: 44, fisher: 63, terraces: 39, signal: 51 },
    log: [
      { what: 'Orchids → Old Town', pay: 42, when: '16:05' },
      { what: 'Radio valves → Signal Hill', pay: 67, when: '14:40' },
      { what: 'Photo: Harbor Wheel', pay: 30, when: '12:15' },
      { what: 'Cheese wheel → Fisher\'s Row', pay: 38, when: '09:52' },
    ],
    delivered: 13, photos: 5, beaconsLit: 3, discovered: 11,
    completePct: 34,
  };
}
export function formatClock(hour) {
  const h = Math.floor(hour) % 24, m = Math.floor((hour % 1) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
export function daypartName(hour) {
  if (hour < 5) return 'DEEP NIGHT'; if (hour < 7.5) return 'FIRST LIGHT';
  if (hour < 11) return 'MORNING'; if (hour < 15) return 'MIDDAY';
  if (hour < 17.5) return 'AFTERNOON'; if (hour < 19.6) return 'GOLDEN HOUR';
  if (hour < 21.5) return 'DUSK'; return 'NIGHT MARKET';
}
