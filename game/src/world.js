// The Vale itself: biomes, landmarks, roads, villages, people and pickups.
// One seeded layout, so the minimap, the full map and the ground always agree.
import { WORLD, mulberry32, dist } from './config.js';

export const LANDMARKS = [
  { id: 'port',    name: 'Port Lumen',        icon: '⚓', x: 760,  y: 2820, kind: 'village' },
  { id: 'windmill',name: 'Old Windmill',      icon: '✦',  x: 1450, y: 2380, kind: 'tower' },
  { id: 'forest',  name: 'Emberwood',         icon: '♣',  x: 1750, y: 1500, kind: 'forest' },
  { id: 'lake',    name: 'Glasslake',         icon: '≈',  x: 2650, y: 2050, kind: 'lake' },
  { id: 'shrine',  name: 'Shrine of Tides',   icon: '◆',  x: 2750, y: 1180, kind: 'shrine' },
  { id: 'lighthouse', name: 'Sunspire Light', icon: '☀',  x: 4550, y: 2920, kind: 'lighthouse' },
  { id: 'bazaar',  name: 'Dune Bazaar',       icon: '☾',  x: 4200, y: 1750, kind: 'village' },
  { id: 'caves',   name: 'Crystal Caves',     icon: '◇',  x: 3650, y: 820,  kind: 'cave' },
  { id: 'frost',   name: 'Frostpeak',         icon: '▲',  x: 1750, y: 520,  kind: 'peak' },
  { id: 'skybridge', name: 'Skybridge',       icon: '⌒',  x: 3300, y: 1420, kind: 'bridge' },
  { id: 'harbor2', name: 'Gull Harbor',       icon: '⚓',  x: 3900, y: 2980, kind: 'village' },
  { id: 'falls',   name: 'Mist Falls',        icon: '≋',  x: 1050, y: 900,  kind: 'falls' },
];
export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

// Roads join the landmarks; the quest route follows these same polylines.
export const ROADS = [
  [[760,2820],[1150,2620],[1450,2380],[1700,1980],[1750,1500],[2050,1320],[2750,1180],[3300,1420],[4200,1750]],
  [[1450,2380],[2000,2320],[2650,2050],[3300,2250],[3900,2980],[4550,2920]],
  [[2750,1180],[3100,950],[3650,820],[4200,1200],[4200,1750]],
  [[1750,1500],[1650,1000],[1750,520]],
  [[760,2820],[1500,3050],[2600,3120],[3900,2980]],
  [[4200,1750],[4450,2350],[4550,2920]],
  [[1050,900],[1450,1200],[1750,1500]],
];

export const HOUSES = [];
function village(cx, cy, n, seed, palette) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd() * 0.5;
    const r = 90 + rnd() * 210;
    HOUSES.push({
      x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.72,
      w: 74 + rnd() * 46, h: 58 + rnd() * 34,
      roof: palette[i % palette.length], wall: ['#fff1d6', '#ffe3c2', '#f7e8ff', '#dff3e4'][i % 4],
      seed: rnd() * 10,
    });
  }
}
village(760, 2820, 11, 11, ['#d95f4b', '#3d7ea6', '#e9a13b']);
village(4200, 1750, 10, 22, ['#c96f2e', '#a34d68', '#e9a13b']);
village(3900, 2980, 8, 33, ['#3d7ea6', '#d95f4b', '#2e8f86']);
HOUSES.push({ x: 1450, y: 2380, w: 92, h: 92, roof: '#b5542f', wall: '#fff1d6', seed: 3, windmill: true });
HOUSES.push({ x: 2750, y: 1180, w: 120, h: 84, roof: '#1fa8a0', wall: '#eafffb', seed: 5, shrine: true });

export const NPCS = [
  { id: 'mira', name: 'Mira the Keeper', x: 850, y: 2730, color: '#ff7a59', hat: '#ffc857',
    line: 'The festival lanterns went dark, Wren. Gather 5 sun-shards and relight the Vale!' },
  { id: 'tomas', name: 'Tomas the Ferryman', x: 2380, y: 2260, color: '#3d7ea6', hat: '#fff3d6',
    line: 'Glasslake is calm today. Take my boat — sail east, mind the mist.' },
  { id: 'saffi', name: 'Saffi of the Dunes', x: 4140, y: 1660, color: '#a34d68', hat: '#ffc857',
    line: 'A star-map for a traveller? Cross the dunes and the bazaar provides.' },
  { id: 'orin', name: 'Orin the Cartographer', x: 2820, y: 1100, color: '#2e8f86', hat: '#17324a',
    line: 'Every landmark you discover is inked on your map. Press M and see.' },
  { id: 'pip', name: 'Pip & Biscuit', x: 1520, y: 2300, color: '#e9a13b', hat: '#d95f4b',
    line: 'Biscuit is the fastest horse in the Vale. E to ride, E to hop off!' },
  { id: 'yuki', name: 'Yuki of Frostpeak', x: 1820, y: 640, color: '#7fb3d5', hat: '#f7fbff',
    line: 'You climbed all this way? Then the summit bell is yours to ring.' },
];

export const SHARDS = [
  { x: 1250, y: 2580 }, { x: 1750, y: 1650 }, { x: 2650, y: 1900 },
  { x: 3350, y: 1500 }, { x: 4200, y: 1900 }, { x: 4550, y: 2780 },
  { x: 1750, y: 700 }, { x: 3650, y: 950 },
].map((s, i) => ({ ...s, id: i, taken: false }));

export const COINS = [];
export const TREES = [];
export const ROCKS = [];
export const FLOWERS = [];
export const CRYSTALS = [];
{
  const rnd = mulberry32(20261224);
  for (let i = 0; i < 900; i++) {
    const x = 120 + rnd() * (WORLD.w - 240), y = 120 + rnd() * (WORLD.h - 240);
    const b = biomeAt(x, y);
    if (b === 'forest' || (b === 'grass' && rnd() < 0.35)) TREES.push({ x, y, s: 0.8 + rnd() * 0.9, pine: y < 1250 || rnd() < 0.4, hue: rnd() });
    else if (b === 'desert' && rnd() < 0.5) ROCKS.push({ x, y, s: 0.6 + rnd(), cactus: rnd() < 0.45 });
    else if (b === 'snow' && rnd() < 0.6) TREES.push({ x, y, s: 0.7 + rnd() * 0.7, pine: true, snow: true, hue: rnd() });
    else if (b === 'grass' && rnd() < 0.6) FLOWERS.push({ x, y, c: ['#ff8fab', '#ffc857', '#c39bd3', '#ffffff'][i % 4] });
  }
  for (let i = 0; i < 46; i++) CRYSTALS.push({ x: 3400 + rnd() * 520, y: 620 + rnd() * 420, s: 0.6 + rnd() * 1.2, hue: rnd() });
  for (const road of ROADS) for (let i = 0; i < road.length - 1; i++) {
    const [ax, ay] = road[i], [bx, by] = road[i + 1];
    const n = Math.floor(dist(ax, ay, bx, by) / 260);
    for (let j = 1; j < n; j++) if (rnd() < 0.55)
      COINS.push({ x: ax + (bx - ax) * (j / n) + (rnd() - 0.5) * 90, y: ay + (by - ay) * (j / n) + (rnd() - 0.5) * 90, taken: false });
  }
}

// Terrain is a pure function of position: coast south, snow north,
// desert east, forest west-centre, Glasslake and a river through the middle.
export function biomeAt(x, y) {
  const lake = ((x - 2650) / 620) ** 2 + ((y - 2050) / 400) ** 2;
  if (lake < 1) return 'lake';
  if (y > 3220 - Math.sin(x / 700) * 90) return 'sea';
  if (y > 3060 - Math.sin(x / 700) * 90) return 'beach';
  if (y < 780 - Math.sin(x / 500) * 70 && x < 3000) return 'snow';
  if (x > 3750 && y > 1050 && y < 2650) return 'desert';
  if (dist(x, y, 1750, 1500) < 720 || dist(x, y, 1050, 900) < 480) return 'forest';
  return 'grass';
}
export const isWater = (x, y) => { const b = biomeAt(x, y); return b === 'lake' || b === 'sea'; };
export function groundColor(x, y) {
  switch (biomeAt(x, y)) {
    case 'sea': return '#1b7f9e'; case 'lake': return '#35a7c9';
    case 'beach': return '#f2d492'; case 'snow': return '#eef6fb';
    case 'desert': return '#edc47c'; case 'forest': return '#6db56a';
    default: return '#8fce74';
  }
}
