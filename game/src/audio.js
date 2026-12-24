// Synthesised WebAudio: a pentatonic vale theme, footsteps, pickups and bells.
// No audio files; everything starts on the first key or click.
let ctx = null, master = null, musicTimer = 0, step = 0;
export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  } catch { ctx = null; }
}
function tone(freq, dur, type = 'sine', vol = 0.16, slide = 0) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur);
}
let muted = false;
export const toggleMute = () => { muted = !muted; return muted; };
export const isMuted = () => muted;
export const sfxPickup = () => { tone(880, 0.14, 'triangle', 0.18); tone(1320, 0.22, 'sine', 0.14); };
export const sfxCoin = () => tone(1560, 0.1, 'square', 0.05);
export const sfxQuest = () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.16), i * 110));
export const sfxBell = () => { tone(392, 1.4, 'sine', 0.22); tone(587, 1.1, 'sine', 0.1); };
export const sfxSplash = () => tone(240, 0.25, 'sine', 0.08, -140);
export const sfxNeigh = () => tone(620, 0.28, 'sawtooth', 0.05, 260);
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659];
const MELODY = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 7, 5, 4, 2, -1];
export function updateMusic(dt) {
  if (!ctx || muted) return;
  musicTimer -= dt;
  if (musicTimer <= 0) {
    musicTimer = 0.42;
    const n = MELODY[step++ % MELODY.length];
    if (n >= 0) tone(SCALE[n], 0.5, 'triangle', 0.055);
    if (step % 8 === 0) tone(131, 1.6, 'sine', 0.06);
  }
}
