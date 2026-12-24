// Tidebound Vale — world scale, palette and tuning shared by every system.
export const WORLD = { w: 5400, h: 3500 };
export const VIEW = { w: 1280, h: 720 };
export const PLAYER = { walk: 235, sprint: 345, horse: 560, boat: 430, radius: 22 };
export const PALETTE = {
  ink: '#17324a', paper: '#fff3d6', gold: '#ffc857', coral: '#ff7a59',
  teal: '#1fa8a0', sea: '#1b7f9e', deepSea: '#0f5f83', sand: '#f2d492',
  grass: '#79c26a', meadow: '#9bd67c', forest: '#3f8f5a', pine: '#256b4a',
  desert: '#edc47c', rock: '#8d99ae', snow: '#f7fbff', roof: '#d95f4b',
  roofBlue: '#3d7ea6', wood: '#8a5a36', path: '#e8cf9f',
};
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
