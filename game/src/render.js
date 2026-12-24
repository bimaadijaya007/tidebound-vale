// All drawing: terrain, roads, villages, landmarks, characters, vehicles,
// weather, HUD, minimap and the full Vale map. Pure canvas, no image files.
import { WORLD, VIEW, PALETTE as P, clamp, roundRectPath, dist } from './config.js';
import { LANDMARKS, ROADS, HOUSES, NPCS, TREES, ROCKS, FLOWERS, CRYSTALS, biomeAt, groundColor } from './world.js';
import { QUESTS, questTarget, questProgressText } from './quests.js';

const TAU = Math.PI * 2;
function panel(ctx, x, y, w, h, fill = 'rgba(18,42,64,.82)') {
  roundRectPath(ctx, x, y, w, h, 14); ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = 'rgba(255,243,214,.55)'; ctx.lineWidth = 2; ctx.stroke();
}
function text(ctx, s, x, y, size, color = P.paper, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(10,30,48,.65)'; ctx.fillText(s, x + 2, y + 2);
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(20,50,40,.28)';
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill();
}

function drawTerrain(ctx, cam, t) {
  const tile = 130;
  const x0 = Math.floor((cam.x - VIEW.w / cam.zoom / 2) / tile) * tile;
  const y0 = Math.floor((cam.y - VIEW.h / cam.zoom / 2) / tile) * tile;
  const x1 = cam.x + VIEW.w / cam.zoom / 2 + tile, y1 = cam.y + VIEW.h / cam.zoom / 2 + tile;
  for (let y = y0; y < y1; y += tile) for (let x = x0; x < x1; x += tile) {
    ctx.fillStyle = groundColor(x + tile / 2, y + tile / 2);
    ctx.fillRect(x, y, tile + 1, tile + 1);
    const b = biomeAt(x + tile / 2, y + tile / 2);
    const hsh = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    const r = hsh - Math.floor(hsh);
    if (b === 'grass' || b === 'forest') {
      ctx.fillStyle = r > 0.5 ? 'rgba(255,255,255,.10)' : 'rgba(30,90,40,.12)';
      ctx.beginPath(); ctx.ellipse(x + r * tile, y + (1 - r) * tile, 34, 16, r * 3, 0, TAU); ctx.fill();
    } else if (b === 'desert') {
      ctx.strokeStyle = 'rgba(180,120,50,.35)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x + tile / 2, y + tile, 52, Math.PI, TAU); ctx.stroke();
    } else if (b === 'lake' || b === 'sea') {
      ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 3;
      const wob = Math.sin(t * 1.6 + x / 90 + y / 70) * 8;
      ctx.beginPath(); ctx.moveTo(x + 18 + wob, y + tile / 2);
      ctx.quadraticCurveTo(x + tile / 2, y + tile / 2 - 12, x + tile - 18 + wob, y + tile / 2); ctx.stroke();
    } else if (b === 'snow') {
      ctx.fillStyle = 'rgba(160,200,230,.25)';
      ctx.beginPath(); ctx.ellipse(x + r * tile, y + r * tile, 40, 15, 0, 0, TAU); ctx.fill();
    }
  }
  // River from Mist Falls to Glasslake, and the falls themselves.
  ctx.strokeStyle = '#4db8d8'; ctx.lineWidth = 54; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(1050, 920);
  ctx.bezierCurveTo(1500, 1250, 1900, 1650, 2300, 1950); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(1050, 920);
  ctx.bezierCurveTo(1500, 1250, 1900, 1650, 2300, 1950); ctx.stroke();
}

function drawRoads(ctx) {
  for (const road of ROADS) {
    for (const [w, c] of [[34, 'rgba(160,120,70,.55)'], [26, P.path]]) {
      ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath(); road.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(150,105,55,.5)'; ctx.lineWidth = 3; ctx.setLineDash([16, 22]);
    ctx.beginPath(); road.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    ctx.setLineDash([]);
  }
  // Skybridge over the gorge east of the shrine.
  ctx.fillStyle = '#7a4a2b'; ctx.fillRect(3120, 1392, 360, 56);
  ctx.fillStyle = '#a06a3c';
  for (let x = 3132; x < 3470; x += 34) ctx.fillRect(x, 1396, 24, 48);
  ctx.strokeStyle = '#5d3a20'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(3120, 1392); ctx.lineTo(3480, 1392);
  ctx.moveTo(3120, 1448); ctx.lineTo(3480, 1448); ctx.stroke();
}

function drawTree(ctx, tr, t) {
  shadow(ctx, tr.x + 8, tr.y + 10, 30 * tr.s, 12 * tr.s);
  ctx.fillStyle = '#6e4525'; ctx.fillRect(tr.x - 5 * tr.s, tr.y - 16 * tr.s, 10 * tr.s, 22 * tr.s);
  const sway = Math.sin(t * 1.3 + tr.x / 60) * 3;
  if (tr.pine) {
    const cols = tr.snow ? ['#2e7d6b', '#3b9683', '#eaf6ff'] : ['#1f6b4a', '#2e8f5f', '#43b06f'];
    cols.forEach((c, i) => {
      ctx.fillStyle = c; ctx.beginPath();
      const w = (44 - i * 11) * tr.s, top = tr.y - (78 - i * 22) * tr.s;
      ctx.moveTo(tr.x + sway * i, top); ctx.lineTo(tr.x - w / 2, tr.y - 8 * tr.s - i * 18 * tr.s);
      ctx.lineTo(tr.x + w / 2, tr.y - 8 * tr.s - i * 18 * tr.s); ctx.closePath(); ctx.fill();
    });
  } else {
    const cols = tr.hue > 0.75 ? ['#e98a4b', '#f2a65a', '#ffc857'] : ['#2e8f5f', '#43b06f', '#7ed37e'];
    cols.forEach((c, i) => {
      ctx.fillStyle = c; ctx.beginPath();
      ctx.arc(tr.x + sway + (i - 1) * 17 * tr.s, tr.y - (42 + (i === 1 ? 14 : 0)) * tr.s, (27 - i * 3) * tr.s, 0, TAU); ctx.fill();
    });
    ctx.fillStyle = '#ff8fab';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(tr.x + Math.sin(i * 7 + tr.x) * 26 * tr.s, tr.y - 46 * tr.s + Math.cos(i * 5) * 16 * tr.s, 4, 0, TAU); ctx.fill(); }
  }
}
function drawRock(ctx, r) {
  shadow(ctx, r.x + 6, r.y + 8, 26 * r.s, 10 * r.s);
  if (r.cactus) {
    ctx.fillStyle = '#2e8f6e'; roundRectPath(ctx, r.x - 9 * r.s, r.y - 62 * r.s, 18 * r.s, 66 * r.s, 9 * r.s); ctx.fill();
    roundRectPath(ctx, r.x - 30 * r.s, r.y - 44 * r.s, 12 * r.s, 30 * r.s, 6); ctx.fill();
    roundRectPath(ctx, r.x + 18 * r.s, r.y - 52 * r.s, 12 * r.s, 34 * r.s, 6); ctx.fill();
    ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.arc(r.x, r.y - 66 * r.s, 6 * r.s, 0, TAU); ctx.fill();
  } else {
    ctx.fillStyle = '#9aa7b8'; ctx.beginPath();
    ctx.moveTo(r.x - 30 * r.s, r.y + 8); ctx.lineTo(r.x - 12 * r.s, r.y - 30 * r.s);
    ctx.lineTo(r.x + 16 * r.s, r.y - 38 * r.s); ctx.lineTo(r.x + 32 * r.s, r.y + 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c3cedd'; ctx.beginPath();
    ctx.moveTo(r.x - 12 * r.s, r.y - 30 * r.s); ctx.lineTo(r.x + 16 * r.s, r.y - 38 * r.s);
    ctx.lineTo(r.x + 8 * r.s, r.y - 6 * r.s); ctx.closePath(); ctx.fill();
  }
}
function drawHouse(ctx, h, t) {
  shadow(ctx, h.x + 10, h.y + h.h / 2, h.w * 0.62, 16);
  ctx.fillStyle = h.wall; ctx.fillRect(h.x - h.w / 2, h.y - h.h / 2, h.w, h.h);
  ctx.strokeStyle = 'rgba(90,60,30,.35)'; ctx.lineWidth = 3;
  ctx.strokeRect(h.x - h.w / 2, h.y - h.h / 2, h.w, h.h);
  ctx.fillStyle = h.roof; ctx.beginPath();
  ctx.moveTo(h.x - h.w / 2 - 12, h.y - h.h / 2 + 8);
  ctx.lineTo(h.x, h.y - h.h / 2 - 42); ctx.lineTo(h.x + h.w / 2 + 12, h.y - h.h / 2 + 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath();
  ctx.moveTo(h.x, h.y - h.h / 2 - 42); ctx.lineTo(h.x + h.w / 2 + 12, h.y - h.h / 2 + 8);
  ctx.lineTo(h.x, h.y - h.h / 2 + 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6e4525'; roundRectPath(ctx, h.x - 11, h.y + h.h / 2 - 36, 22, 36, 9); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(h.x - h.w / 2 + 12, h.y - 8, 16, 16); ctx.fillRect(h.x + h.w / 2 - 28, h.y - 8, 16, 16);
  if (h.windmill) {
    ctx.save(); ctx.translate(h.x, h.y - h.h / 2 - 30); ctx.rotate(t * 0.7);
    ctx.fillStyle = '#fff3d6';
    for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.fillRect(-7, -92, 14, 92); }
    ctx.restore();
    ctx.fillStyle = '#17324a'; ctx.beginPath(); ctx.arc(h.x, h.y - h.h / 2 - 30, 10, 0, TAU); ctx.fill();
  }
  if (h.shrine) {
    ctx.strokeStyle = P.gold; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(h.x, h.y - h.h / 2 - 52, 26, 0, TAU); ctx.stroke();
    ctx.fillStyle = P.gold; ctx.beginPath(); ctx.arc(h.x, h.y - h.h / 2 - 52, 9, 0, TAU); ctx.fill();
  }
}
function drawLandmarkStructures(ctx, t, state) {
  // Frostpeak + northern range.
  for (const [x, y, s] of [[1750, 470, 1.5], [1250, 560, 1.0], [2250, 540, 1.1], [700, 620, 0.85], [2750, 600, 0.8]]) {
    ctx.fillStyle = '#8d99ae'; ctx.beginPath();
    ctx.moveTo(x - 190 * s, y + 130 * s); ctx.lineTo(x, y - 190 * s); ctx.lineTo(x + 190 * s, y + 130 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b8c6da'; ctx.beginPath();
    ctx.moveTo(x, y - 190 * s); ctx.lineTo(x + 190 * s, y + 130 * s); ctx.lineTo(x + 30 * s, y + 130 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = P.snow; ctx.beginPath();
    ctx.moveTo(x - 62 * s, y - 92 * s); ctx.lineTo(x, y - 190 * s); ctx.lineTo(x + 62 * s, y - 92 * s);
    ctx.lineTo(x + 26 * s, y - 116 * s); ctx.lineTo(x, y - 88 * s); ctx.lineTo(x - 30 * s, y - 118 * s); ctx.closePath(); ctx.fill();
  }
  // Summit bell.
  ctx.strokeStyle = '#6e4525'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(1700, 560); ctx.lineTo(1700, 470); ctx.lineTo(1800, 470); ctx.lineTo(1800, 560); ctx.stroke();
  ctx.fillStyle = P.gold; ctx.beginPath(); ctx.arc(1750, 505, 24, Math.PI, 0); ctx.fill();
  ctx.fillRect(1722, 505, 56, 12);
  // Mist Falls.
  const grad = ctx.createLinearGradient(0, 760, 0, 1010);
  grad.addColorStop(0, 'rgba(255,255,255,.95)'); grad.addColorStop(1, 'rgba(120,210,240,.75)');
  ctx.fillStyle = grad; roundRectPath(ctx, 1006, 752, 88, 250, 30); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.ellipse(1010 + i * 14, 1006 + Math.sin(t * 3 + i) * 7, 30, 13, 0, 0, TAU); ctx.fill(); }
  // Crystal Caves mouth + crystals.
  ctx.fillStyle = '#5b6b82'; ctx.beginPath();
  ctx.moveTo(3480, 950); ctx.lineTo(3650, 700); ctx.lineTo(3840, 950); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#16283e'; ctx.beginPath(); ctx.ellipse(3650, 905, 74, 96, 0, Math.PI, 0); ctx.fill();
  for (const c of CRYSTALS) {
    ctx.fillStyle = c.hue > 0.5 ? 'rgba(120,230,255,.9)' : 'rgba(220,160,255,.9)';
    ctx.beginPath(); ctx.moveTo(c.x - 11 * c.s, c.y); ctx.lineTo(c.x, c.y - 52 * c.s); ctx.lineTo(c.x + 11 * c.s, c.y); ctx.closePath(); ctx.fill();
  }
  // Bazaar tents + bunting.
  for (let i = 0; i < 7; i++) {
    const x = 3980 + (i % 4) * 150, y = 1900 + Math.floor(i / 4) * 150;
    ctx.fillStyle = ['#ff7a59', '#ffc857', '#1fa8a0', '#a34d68'][i % 4];
    ctx.beginPath(); ctx.moveTo(x - 58, y + 34); ctx.lineTo(x, y - 62); ctx.lineTo(x + 58, y + 34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,243,214,.9)'; ctx.beginPath();
    ctx.moveTo(x - 20, y + 34); ctx.lineTo(x, y - 62); ctx.lineTo(x + 20, y + 34); ctx.closePath(); ctx.fill();
  }
  // Sunspire Lighthouse with a rotating beam once lit.
  const lx = 4550, ly = 2920;
  shadow(ctx, lx + 14, ly + 96, 70, 18);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#f7fbff' : '#e05252';
    const w = 74 - i * 7;
    ctx.fillRect(lx - w / 2, ly + 80 - i * 52, w, 52);
  }
  ctx.fillStyle = '#17324a'; ctx.fillRect(lx - 34, ly - 218, 68, 42);
  ctx.fillStyle = state.lighthouseLit ? '#ffe66d' : '#bfe9ff';
  ctx.beginPath(); ctx.arc(lx, ly - 197, 19, 0, TAU); ctx.fill();
  ctx.fillStyle = '#d95f4b'; ctx.beginPath();
  ctx.moveTo(lx - 46, ly - 218); ctx.lineTo(lx, ly - 272); ctx.lineTo(lx + 46, ly - 218); ctx.closePath(); ctx.fill();
  if (state.lighthouseLit) {
    const a = t * 0.55;
    const beam = ctx.createRadialGradient(lx, ly - 197, 10, lx, ly - 197, 620);
    beam.addColorStop(0, 'rgba(255,230,120,.5)'); beam.addColorStop(1, 'rgba(255,230,120,0)');
    ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(lx, ly - 197);
    ctx.arc(lx, ly - 197, 620, a - 0.16, a + 0.16); ctx.closePath(); ctx.fill();
  }
  // Festival lanterns strung over Port Lumen.
  for (let i = 0; i < 16; i++) {
    const x = 480 + i * 42, y = 2620 + Math.sin(i / 15 * Math.PI) * 46;
    ctx.strokeStyle = 'rgba(23,50,74,.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y - 26); ctx.lineTo(x, y); ctx.stroke();
    ctx.fillStyle = state.festival ? ['#ffc857', '#ff7a59', '#7ed37e', '#6ec6ff'][i % 4] : '#d8c9a3';
    ctx.beginPath(); ctx.ellipse(x, y + 13, 12, 15, 0, 0, TAU); ctx.fill();
    if (state.festival) { ctx.fillStyle = 'rgba(255,200,87,.3)'; ctx.beginPath(); ctx.arc(x, y + 13, 30, 0, TAU); ctx.fill(); }
  }
  // Docks + moored boats at both harbours.
  for (const [dx, dy] of [[760, 3180], [3900, 3160]]) {
    ctx.fillStyle = '#8a5a36'; ctx.fillRect(dx - 130, dy, 260, 26);
    for (let i = -2; i <= 2; i++) drawBoatShape(ctx, dx + i * 105, dy + 78, 0.3 * i, ['#d95f4b', '#3d7ea6', '#e9a13b'][Math.abs(i) % 3]);
  }
}
function drawBoatShape(ctx, x, y, angle, color = '#d95f4b') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  shadow(ctx, 4, 12, 58, 16);
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(-58, 0); ctx.quadraticCurveTo(-30, 30, 34, 26); ctx.lineTo(66, 0);
  ctx.quadraticCurveTo(30, -24, -40, -20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3d6'; ctx.beginPath();
  ctx.moveTo(2, -4); ctx.lineTo(2, -72); ctx.lineTo(44, -4); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6e4525'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(2, 4); ctx.lineTo(2, -74); ctx.stroke();
  ctx.fillStyle = P.coral; ctx.beginPath();
  ctx.moveTo(2, -74); ctx.lineTo(30, -64); ctx.lineTo(2, -54); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawPerson(ctx, x, y, color, hat, angle, walkPhase, scale = 1, name = '') {
  shadow(ctx, x + 4, y + 26 * scale, 24 * scale, 9 * scale);
  const bob = Math.abs(Math.sin(walkPhase)) * 4 * scale;
  const legSwing = Math.sin(walkPhase) * 11 * scale;
  ctx.strokeStyle = '#33475e'; ctx.lineWidth = 9 * scale; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y + 8 * scale); ctx.lineTo(x + legSwing, y + 28 * scale);
  ctx.moveTo(x, y + 8 * scale); ctx.lineTo(x - legSwing, y + 28 * scale); ctx.stroke();
  // Cloak / tunic.
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(x - 17 * scale, y + 16 * scale - bob);
  ctx.quadraticCurveTo(x - 20 * scale, y - 22 * scale - bob, x, y - 26 * scale - bob);
  ctx.quadraticCurveTo(x + 20 * scale, y - 22 * scale - bob, x + 17 * scale, y + 16 * scale - bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = P.gold; ctx.fillRect(x - 16 * scale, y + 2 * scale - bob, 32 * scale, 6 * scale);
  // Arms swing opposite the legs.
  ctx.strokeStyle = color; ctx.lineWidth = 8 * scale;
  ctx.beginPath();
  ctx.moveTo(x - 14 * scale, y - 14 * scale - bob); ctx.lineTo(x - 22 * scale - legSwing * 0.6, y + 8 * scale - bob);
  ctx.moveTo(x + 14 * scale, y - 14 * scale - bob); ctx.lineTo(x + 22 * scale + legSwing * 0.6, y + 8 * scale - bob);
  ctx.stroke();
  // Head, hair, hat with a feather.
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(x, y - 38 * scale - bob, 15 * scale, 0, TAU); ctx.fill();
  ctx.fillStyle = '#4a2f22'; ctx.beginPath(); ctx.arc(x, y - 43 * scale - bob, 15 * scale, Math.PI, TAU); ctx.fill();
  ctx.fillStyle = hat; ctx.beginPath(); ctx.ellipse(x, y - 50 * scale - bob, 24 * scale, 7 * scale, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y - 50 * scale - bob, 14 * scale, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = '#ff7a59'; ctx.lineWidth = 4 * scale;
  ctx.beginPath(); ctx.moveTo(x + 12 * scale, y - 58 * scale - bob);
  ctx.quadraticCurveTo(x + 26 * scale, y - 74 * scale - bob, x + 20 * scale, y - 84 * scale - bob); ctx.stroke();
  // Eyes look toward travel.
  ctx.fillStyle = '#17324a';
  const ex = Math.cos(angle) * 4, ey = Math.sin(angle) * 2;
  ctx.beginPath(); ctx.arc(x - 5 * scale + ex, y - 37 * scale - bob + ey, 2.2 * scale, 0, TAU);
  ctx.arc(x + 5 * scale + ex, y - 37 * scale - bob + ey, 2.2 * scale, 0, TAU); ctx.fill();
  if (name) text(ctx, name, x, y - 96 * scale, 19, '#ffffff', 'center');
}
function drawHorse(ctx, x, y, angle, phase, rider) {
  ctx.save(); ctx.translate(x, y);
  const flip = Math.cos(angle) < 0 ? -1 : 1;
  ctx.scale(flip, 1);
  shadow(ctx, 6, 34, 62, 14);
  const gallop = Math.sin(phase) * 14;
  ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-34, 12); ctx.lineTo(-44 - gallop, 44);
  ctx.moveTo(-20, 14); ctx.lineTo(-12 + gallop, 44);
  ctx.moveTo(30, 12); ctx.lineTo(44 + gallop, 44);
  ctx.moveTo(42, 10); ctx.lineTo(34 - gallop, 44); ctx.stroke();
  // Tail + body + neck + head.
  ctx.strokeStyle = '#4a2f22'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(-52, -12); ctx.quadraticCurveTo(-78, 8 + gallop * 0.4, -66, 36); ctx.stroke();
  ctx.fillStyle = '#a06a3c'; ctx.beginPath(); ctx.ellipse(0, 0, 58, 27, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#b57e4a'; ctx.beginPath(); ctx.ellipse(4, -7, 48, 19, 0, 0, TAU); ctx.fill();
  ctx.save(); ctx.translate(48, -18); ctx.rotate(-0.55);
  ctx.fillStyle = '#a06a3c'; roundRectPath(ctx, -12, -38, 26, 52, 12); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#a06a3c'; ctx.beginPath(); ctx.ellipse(82, -42, 27, 14, 0.5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#4a2f22';
  ctx.beginPath(); ctx.moveTo(58, -58); ctx.lineTo(66, -80); ctx.lineTo(76, -58); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(38, -34, 12, 30, 0.6, 0, TAU); ctx.fill();
  ctx.fillStyle = '#17324a'; ctx.beginPath(); ctx.arc(76, -48, 3.4, 0, TAU); ctx.fill();
  ctx.fillStyle = '#5d3a20'; ctx.beginPath(); ctx.arc(100, -32, 3, 0, TAU); ctx.fill();
  // Saddle + festival blanket.
  ctx.fillStyle = '#d95f4b'; roundRectPath(ctx, -26, -24, 52, 30, 8); ctx.fill();
  ctx.fillStyle = P.gold; ctx.fillRect(-26, 0, 52, 6);
  ctx.fillStyle = '#6e4525'; roundRectPath(ctx, -18, -34, 36, 16, 7); ctx.fill();
  ctx.restore();
  if (rider) drawPerson(ctx, x, y - 52, '#1fa8a0', '#ffc857', angle, 0, 0.92);
}

function drawRoute(ctx, state, t) {
  const target = questTarget(state);
  if (!target) return;
  const p = state.player;
  // Dotted gold route from the traveller to the task, with a pulsing beacon.
  ctx.strokeStyle = 'rgba(255,200,87,.95)'; ctx.lineWidth = 7;
  ctx.setLineDash([4, 26]); ctx.lineCap = 'round'; ctx.lineDashOffset = -t * 60;
  ctx.beginPath(); ctx.moveTo(p.x, p.y - 20);
  const mx = (p.x + target.x) / 2, my = (p.y + target.y) / 2 - 120;
  ctx.quadraticCurveTo(mx, my, target.x, target.y - 30); ctx.stroke();
  ctx.setLineDash([]);
  const pulse = 34 + Math.sin(t * 4) * 9;
  ctx.strokeStyle = P.gold; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(target.x, target.y + 8, pulse, pulse * 0.42, 0, 0, TAU); ctx.stroke();
  ctx.fillStyle = 'rgba(255,200,87,.28)';
  ctx.beginPath(); ctx.moveTo(target.x - 26, target.y);
  ctx.lineTo(target.x, target.y - 230); ctx.lineTo(target.x + 26, target.y); ctx.closePath(); ctx.fill();
  text(ctx, '◆ TASK', target.x, target.y - 248, 26, P.gold, 'center');
}
function drawPickups(ctx, state, t) {
  for (const c of state.coins) {
    if (c.taken) continue;
    const bob = Math.sin(t * 3 + c.x / 40) * 4;
    ctx.fillStyle = P.gold; ctx.beginPath(); ctx.arc(c.x, c.y + bob, 11, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#c98a1b'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, '¢', c.x, c.y + bob, 15, '#8a5a00', 'center');
  }
  for (const s of state.shards) {
    if (s.taken) continue;
    const bob = Math.sin(t * 2.4 + s.id * 2) * 8;
    ctx.fillStyle = 'rgba(255,200,87,.35)'; ctx.beginPath(); ctx.arc(s.x, s.y - 24 + bob, 44, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(s.x, s.y - 24 + bob); ctx.rotate(Math.sin(t * 2 + s.id) * 0.25);
    ctx.fillStyle = '#ffe66d'; ctx.beginPath();
    ctx.moveTo(0, -34); ctx.lineTo(17, 0); ctx.lineTo(0, 34); ctx.lineTo(-17, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff7cc'; ctx.beginPath();
    ctx.moveTo(0, -34); ctx.lineTo(17, 0); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
    ctx.restore();
    text(ctx, '✦ sun-shard', s.x, s.y + 34, 18, '#ffe66d', 'center');
  }
}
function drawWorld(ctx, state, t) {
  const cam = state.camera;
  ctx.save();
  ctx.translate(VIEW.w / 2, VIEW.h / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  drawTerrain(ctx, cam, t);
  drawRoads(ctx);
  for (const f of FLOWERS) {
    if (Math.abs(f.x - cam.x) > 900 || Math.abs(f.y - cam.y) > 620) continue;
    ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, 5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(f.x, f.y, 2, 0, TAU); ctx.fill();
  }
  drawLandmarkStructures(ctx, t, state);
  // Y-sorted scenery + actors so the traveller walks behind roofs and trees.
  const items = [];
  for (const h of HOUSES) items.push({ y: h.y + h.h / 2, draw: () => drawHouse(ctx, h, t) });
  for (const tr of TREES) if (Math.abs(tr.x - cam.x) < 950 && Math.abs(tr.y - cam.y) < 650)
    items.push({ y: tr.y, draw: () => drawTree(ctx, tr, t) });
  for (const r of ROCKS) if (Math.abs(r.x - cam.x) < 950 && Math.abs(r.y - cam.y) < 650)
    items.push({ y: r.y, draw: () => drawRock(ctx, r) });
  for (const n of NPCS) items.push({
    y: n.y,
    draw: () => {
      drawPerson(ctx, n.x, n.y, n.color, n.hat, Math.PI / 2, t * 2 + n.x, 0.95, n.name);
      text(ctx, '!', n.x, n.y - 128, 30, P.gold, 'center');
    },
  });
  const p = state.player;
  if (state.mount !== 'horse')
    items.push({ y: state.horse.y, draw: () => drawHorse(ctx, state.horse.x, state.horse.y, state.horse.angle, t * 3, false) });
  if (state.mount !== 'boat')
    items.push({ y: state.boat.y, draw: () => drawBoatShape(ctx, state.boat.x, state.boat.y, state.boat.angle) });
  items.push({
    y: p.y,
    draw: () => {
      if (state.mount === 'horse') drawHorse(ctx, p.x, p.y, p.angle, p.phase, true);
      else if (state.mount === 'boat') { ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1.45, 1.45); ctx.translate(-p.x, -p.y); drawBoatShape(ctx, p.x, p.y, p.angle); ctx.restore(); drawPerson(ctx, p.x - 26, p.y - 34, '#1fa8a0', '#ffc857', p.angle, 0, 0.9); }
      else drawPerson(ctx, p.x, p.y, '#1fa8a0', '#ffc857', p.angle, p.moving ? p.phase : 0, 1.05, 'Wren');
      if (state.lantern) {
        const g = ctx.createRadialGradient(p.x, p.y - 30, 8, p.x, p.y - 30, 230);
        g.addColorStop(0, 'rgba(255,220,130,.5)'); g.addColorStop(1, 'rgba(255,220,130,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y - 30, 230, 0, TAU); ctx.fill();
      }
    },
  });
  items.sort((a, b) => a.y - b.y).forEach((i) => i.draw());
  drawPickups(ctx, state, t);
  drawRoute(ctx, state, t);
  // Landmark nameplates for discovered places near the camera.
  for (const l of LANDMARKS) {
    if (dist(l.x, l.y, cam.x, cam.y) > 1050) continue;
    const discovered = state.discovered.has(l.id);
    ctx.font = '800 25px system-ui, sans-serif';
    const label = `${l.icon} ${l.name}`;
    const w = ctx.measureText(label).width + 34;
    panel(ctx, l.x - w / 2, l.y - 190, w, 42, discovered ? 'rgba(18,42,64,.78)' : 'rgba(90,90,90,.7)');
    text(ctx, label, l.x, l.y - 168, 25, discovered ? '#ffffff' : '#dddddd', 'center', 800);
  }
  // Particles: petals, sparks, splashes, festival confetti.
  for (const pt of state.particles) {
    ctx.globalAlpha = clamp(pt.life, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  // Day tint + vignette.
  const dusk = state.dusk;
  if (dusk > 0.02) { ctx.fillStyle = `rgba(38,32,86,${dusk * 0.32})`; ctx.fillRect(0, 0, VIEW.w, VIEW.h); }
  const vg = ctx.createRadialGradient(640, 360, 420, 640, 360, 860);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(8,24,40,.34)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

function drawMinimap(ctx, state, t) {
  const x = VIEW.w - 292, y = 18, w = 274, h = 188;
  panel(ctx, x - 8, y - 8, w + 16, h + 16);
  ctx.save(); roundRectPath(ctx, x, y, w, h, 10); ctx.clip();
  const sx = w / WORLD.w, sy = h / WORLD.h;
  for (let gy = 0; gy < 18; gy++) for (let gx = 0; gx < 26; gx++) {
    ctx.fillStyle = groundColor((gx + 0.5) / 26 * WORLD.w, (gy + 0.5) / 18 * WORLD.h);
    ctx.fillRect(x + gx * w / 26, y + gy * h / 18, w / 26 + 1, h / 18 + 1);
  }
  ctx.strokeStyle = 'rgba(255,243,214,.9)'; ctx.lineWidth = 2.4;
  for (const road of ROADS) {
    ctx.beginPath(); road.forEach(([rx, ry], i) => i ? ctx.lineTo(x + rx * sx, y + ry * sy) : ctx.moveTo(x + rx * sx, y + ry * sy)); ctx.stroke();
  }
  for (const l of LANDMARKS) {
    ctx.fillStyle = state.discovered.has(l.id) ? '#ffffff' : 'rgba(255,255,255,.45)';
    ctx.beginPath(); ctx.arc(x + l.x * sx, y + l.y * sy, 3.6, 0, TAU); ctx.fill();
  }
  const target = questTarget(state);
  if (target) {
    ctx.strokeStyle = P.gold; ctx.lineWidth = 3; ctx.setLineDash([5, 6]);
    ctx.beginPath(); ctx.moveTo(x + state.player.x * sx, y + state.player.y * sy);
    ctx.lineTo(x + target.x * sx, y + target.y * sy); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = P.gold; ctx.beginPath();
    ctx.arc(x + target.x * sx, y + target.y * sy, 6 + Math.sin(t * 5) * 2, 0, TAU); ctx.fill();
    text(ctx, '◆', x + target.x * sx, y + target.y * sy, 13, '#17324a', 'center', 900);
  }
  const px = x + state.player.x * sx, py = y + state.player.y * sy;
  ctx.fillStyle = '#ff4757'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(px, py, 7, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#ff4757'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(px, py);
  ctx.lineTo(px + Math.cos(state.player.angle) * 16, py + Math.sin(state.player.angle) * 16); ctx.stroke();
  ctx.restore();
  text(ctx, 'VALE MAP · M', x + w / 2, y + h + 2, 15, P.paper, 'center', 800);
}

function drawHud(ctx, state, t) {
  // Quest tracker.
  panel(ctx, 18, 18, 430, 118);
  text(ctx, '✦ THE LANTERN FESTIVAL', 38, 44, 19, P.gold, 'left', 900);
  text(ctx, questProgressText(state), 38, 76, 25, '#ffffff', 'left', 800);
  const q = QUESTS[state.quest];
  text(ctx, q ? q.hint : 'Every landmark is yours to revisit', 38, 108, 18, '#cfe8ff');
  const target = questTarget(state);
  if (target) {
    const d = Math.round(dist(state.player.x, state.player.y, target.x, target.y) / 10);
    text(ctx, `${d} m ◆`, 428, 44, 19, P.gold, 'right', 900);
  }
  // Compass strip.
  panel(ctx, 478, 18, 324, 44);
  const dirs = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  const idx = ((Math.round(state.player.angle / (Math.PI / 4)) % 8) + 8) % 8;
  dirs.forEach((d, i) => {
    const off = ((i - idx + 12) % 8) - 4;
    if (Math.abs(off) <= 2) text(ctx, d, 640 + off * 62, 41, i === idx ? 24 : 17, i === idx ? P.gold : '#cfe8ff', 'center', 900);
  });
  text(ctx, '▼', 640, 66, 14, P.gold, 'center');
  drawMinimap(ctx, state, t);
  // Vitals + inventory.
  panel(ctx, 18, VIEW.h - 104, 356, 86);
  text(ctx, '♥'.repeat(state.hearts) + '♡'.repeat(5 - state.hearts), 38, VIEW.h - 84, 24, '#ff8fab');
  ctx.fillStyle = 'rgba(255,255,255,.25)'; roundRectPath(ctx, 38, VIEW.h - 66, 200, 13, 7); ctx.fill();
  ctx.fillStyle = '#7ed37e'; roundRectPath(ctx, 38, VIEW.h - 66, 200 * clamp(state.stamina, 0, 1), 13, 7); ctx.fill();
  text(ctx, 'STAMINA', 248, VIEW.h - 59, 14, '#cfe8ff');
  text(ctx, `✦ ${state.shardCount} shards   ¢ ${state.coinsCollected}   Lv ${state.level}`, 38, VIEW.h - 34, 19, '#ffffff', 'left', 800);
  // Controls + mount status.
  panel(ctx, VIEW.w - 438, VIEW.h - 104, 420, 86);
  const mount = state.mount === 'horse' ? '🐴 Riding Biscuit — E dismount'
    : state.mount === 'boat' ? '⛵ Sailing — E step ashore' : '🚶 On foot — E ride / sail';
  text(ctx, mount, VIEW.w - 418, VIEW.h - 76, 21, '#ffffff', 'left', 800);
  text(ctx, 'WASD move · SHIFT sprint · M map · F lantern', VIEW.w - 418, VIEW.h - 46, 17, '#cfe8ff');
  // Toast + interaction prompt + dialogue.
  if (state.toast && t < state.toastUntil) {
    ctx.font = '800 27px system-ui, sans-serif';
    const w = ctx.measureText(state.toast).width + 56;
    panel(ctx, 640 - w / 2, 150, w, 56, 'rgba(122,74,20,.92)');
    text(ctx, state.toast, 640, 179, 27, '#fff7cc', 'center', 800);
  }
  if (state.prompt) {
    ctx.font = '800 24px system-ui, sans-serif';
    const w = ctx.measureText(state.prompt).width + 52;
    panel(ctx, 640 - w / 2, VIEW.h - 176, w, 52);
    text(ctx, state.prompt, 640, VIEW.h - 149, 24, '#ffffff', 'center', 800);
  }
  if (state.dialogue) {
    panel(ctx, 240, VIEW.h - 252, 800, 118, 'rgba(255,243,214,.96)');
    text(ctx, state.dialogue.name, 272, VIEW.h - 222, 23, '#a34d2e', 'left', 900);
    wrapText(ctx, state.dialogue.line, 272, VIEW.h - 186, 740, 24, '#17324a');
    text(ctx, 'E ▸', 1000, VIEW.h - 152, 20, '#a34d2e', 'right', 900);
  }
}
function wrapText(ctx, s, x, y, maxW, size, color) {
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  const words = s.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW) {
      text(ctx, line.trim(), x, yy, size, color, 'left', 600); line = ''; yy += size + 8;
    }
    line += word + ' ';
  }
  text(ctx, line.trim(), x, yy, size, color, 'left', 600);
}

function drawFullMap(ctx, state, t) {
  ctx.fillStyle = 'rgba(10,28,46,.72)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 90, 46, 1100, 628, 'rgba(255,243,214,.97)');
  text(ctx, '🗺  MAP OF TIDEBOUND VALE', 640, 92, 38, '#17324a', 'center', 900);
  const x = 140, y = 126, w = 1000, h = 470, sx = w / WORLD.w, sy = h / WORLD.h;
  ctx.save(); roundRectPath(ctx, x, y, w, h, 16); ctx.clip();
  for (let gy = 0; gy < 30; gy++) for (let gx = 0; gx < 44; gx++) {
    ctx.fillStyle = groundColor((gx + 0.5) / 44 * WORLD.w, (gy + 0.5) / 30 * WORLD.h);
    ctx.fillRect(x + gx * w / 44, y + gy * h / 30, w / 44 + 1, h / 30 + 1);
  }
  ctx.strokeStyle = '#e8cf9f'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
  for (const road of ROADS) {
    ctx.beginPath(); road.forEach(([rx, ry], i) => i ? ctx.lineTo(x + rx * sx, y + ry * sy) : ctx.moveTo(x + rx * sx, y + ry * sy)); ctx.stroke();
  }
  const target = questTarget(state);
  if (target) {
    ctx.strokeStyle = '#e9a13b'; ctx.lineWidth = 5; ctx.setLineDash([3, 14]); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + state.player.x * sx, y + state.player.y * sy);
    ctx.lineTo(x + target.x * sx, y + target.y * sy); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.restore();
  for (const l of LANDMARKS) {
    const lx = x + l.x * sx, ly = y + l.y * sy;
    const found = state.discovered.has(l.id);
    ctx.fillStyle = found ? '#17324a' : 'rgba(90,90,90,.75)';
    ctx.beginPath(); ctx.arc(lx, ly, 15, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, l.icon, lx, ly + 1, 17, '#ffffff', 'center', 900);
    text(ctx, found ? l.name : '? ? ?', lx, ly + 30, 17, '#17324a', 'center', 800);
  }
  const px = x + state.player.x * sx, py = y + state.player.y * sy;
  ctx.fillStyle = '#ff4757'; ctx.beginPath(); ctx.arc(px, py, 11, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'YOU', px, py - 24, 16, '#c0392b', 'center', 900);
  if (target) text(ctx, '◆ TASK', x + target.x * sx, y + target.y * sy - 26, 19, '#b87700', 'center', 900);
  text(ctx, `Discovered ${state.discovered.size}/${LANDMARKS.length} landmarks · ${questProgressText(state)} · M / Esc close`,
    640, 640, 22, '#17324a', 'center', 800);
}

function drawTitle(ctx, state, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, 'rgba(11,34,51,.18)'); g.addColorStop(1, 'rgba(11,34,51,.62)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  text(ctx, '🏮 TIDEBOUND VALE 🏮', 640, 150, 76, '#ffffff', 'center', 900);
  text(ctx, 'An open world of harbours, forests, dunes and snow', 640, 208, 27, '#ffe9a8', 'center', 700);
  panel(ctx, 340, 252, 600, 252);
  const lines = [
    '🚶  Walk, 🐴 ride Biscuit, ⛵ sail Glasslake',
    '◆  Follow the gold route through 8 festival tasks',
    '🗺  Discover 12 landmarks — press M for the map',
    '✦  Gather sun-shards, coins and stories',
    '',
    'WASD / arrows move · mouse click sets a course',
    'SHIFT sprint · E interact · F lantern · P pause',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 292 + i * 31, 22, i === 5 || i === 6 ? '#cfe8ff' : '#ffffff', 'center', 700));
  const pulse = 1 + Math.sin(t * 4) * 0.03;
  ctx.save(); ctx.translate(640, 574); ctx.scale(pulse, pulse);
  panel(ctx, -210, -34, 420, 68, 'rgba(217,95,75,.95)');
  text(ctx, '▶  PRESS ENTER / CLICK TO EXPLORE', 0, 1, 25, '#ffffff', 'center', 900);
  ctx.restore();
}
function drawOverlay(ctx, title, lines) {
  ctx.fillStyle = 'rgba(10,28,46,.62)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 290, 170, 700, 360);
  text(ctx, title, 640, 238, 48, '#ffffff', 'center', 900);
  lines.forEach((l, i) => text(ctx, l, 640, 308 + i * 38, 24, '#ffe9a8', 'center', 700));
}

export function drawGame(ctx, state, t) {
  ctx.fillStyle = '#1b7f9e'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  drawWorld(ctx, state, t);
  if (state.mode === 'title') { drawTitle(ctx, state, t); return; }
  drawHud(ctx, state, t);
  if (state.mode === 'map') drawFullMap(ctx, state, t);
  if (state.mode === 'pause') drawOverlay(ctx, '⏸ PAUSED', ['WASD move · SHIFT sprint · E interact', 'M map · F lantern · wheel zoom', 'P / Esc resume · R restart the festival']);
  if (state.mode === 'won') drawOverlay(ctx, '🏮 LANTERN FESTIVAL! 🏮', [
    `The Vale glows again, Wren — ${state.shardCount} shards, ${state.coinsCollected} coins`,
    `${state.discovered.size}/${LANDMARKS.length} landmarks discovered · Level ${state.level}`,
    'Press ENTER to keep free-roaming the open world',
  ]);
}
