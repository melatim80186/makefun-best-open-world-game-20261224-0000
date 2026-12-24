// TIDEPOST sound and saves: tiny synthesized harbor sounds (no audio files),
// three save slots in local storage, engine hum that follows your speed.
let ctx = null, engineOsc = null, engineGain = null, muted = false;

function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 55;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
  engineGain = ctx.createGain(); engineGain.gain.value = 0;
  engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
  engineOsc.start();
  return ctx;
}
function tone(freq, at, dur, type = 'sine', vol = 0.16) {
  if (!ensureAudio() || muted) return;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type; osc.frequency.value = freq;
  gain.gain.setValueAtTime(vol, ctx.currentTime + at);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(ctx.currentTime + at); osc.stop(ctx.currentTime + at + dur + 0.05);
}
export const sounds = {
  unlock() { ensureAudio(); },
  toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = 0; return muted; },
  pickup() { tone(660, 0, 0.14, 'triangle'); tone(990, 0.1, 0.2, 'triangle'); },
  delivered() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.32, 'triangle', 0.18)); },
  bell() { tone(1175, 0, 0.9, 'sine', 0.2); tone(1760, 0, 0.6, 'sine', 0.08); },
  splash() { tone(180, 0, 0.3, 'sine', 0.12); tone(120, 0.08, 0.4, 'sine', 0.1); },
  denied() { tone(220, 0, 0.18, 'square', 0.07); tone(185, 0.14, 0.24, 'square', 0.07); },
  shutter() { tone(1900, 0, 0.05, 'square', 0.1); tone(900, 0.06, 0.08, 'square', 0.08); },
  gull() { tone(1350, 0, 0.16, 'sine', 0.05); tone(1150, 0.18, 0.2, 'sine', 0.04); },
  engine(speedKmh, mode) {
    if (!ctx || muted) return;
    const target = mode === 'foot' ? 0 : Math.min(0.045, 0.01 + Math.abs(speedKmh) * 0.0005);
    engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
    engineOsc.frequency.setTargetAtTime(
      (mode === 'boat' ? 42 : 58) + Math.abs(speedKmh) * 1.15, ctx.currentTime, 0.12);
  },
};

const SAVE_KEY = 'tidepost-saves-v1';
export function loadSaves() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || '[]');
    return [raw[0] || null, raw[1] || null, raw[2] || null];
  } catch { return [null, null, null]; }
}
export function writeSave(slot, state, player) {
  const saves = loadSaves();
  saves[slot] = { day: state.day, hour: state.hour, money: state.money, fuel: state.fuel,
    delivered: state.delivered, completePct: state.completePct, taskIndex: state.taskIndex,
    rep: state.rep, x: player.x, z: player.z, heading: player.heading, mode: player.mode };
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(saves)); } catch { /* private mode */ }
  return saves;
}
export function applySave(save, state, player) {
  if (!save) return false;
  Object.assign(state, { day: save.day, hour: save.hour, money: save.money, fuel: save.fuel,
    delivered: save.delivered, completePct: save.completePct, taskIndex: save.taskIndex, rep: save.rep });
  player.x = save.x; player.z = save.z; player.heading = save.heading; player.mode = save.mode;
  return true;
}
