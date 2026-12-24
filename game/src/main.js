// Tidebound Vale — game state, input, movement on foot / horse / boat,
// quest progression, landmark discovery and deterministic screenshot staging.
import { WORLD, VIEW, PLAYER, clamp, dist } from './config.js';
import { LANDMARKS, NPCS, SHARDS, COINS, isWater, biomeAt } from './world.js';
import { QUESTS, questTarget } from './quests.js';
import { drawGame } from './render.js';
import { ensureAudio, updateMusic, toggleMute, sfxPickup, sfxCoin, sfxQuest, sfxBell, sfxSplash, sfxNeigh } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
function fitCanvas() {
  const scale = Math.min(innerWidth / VIEW.w, innerHeight / VIEW.h);
  canvas.width = VIEW.w; canvas.height = VIEW.h;
  canvas.style.width = `${VIEW.w * scale}px`;
  canvas.style.height = `${VIEW.h * scale}px`;
  canvas.style.left = `${(innerWidth - VIEW.w * scale) / 2}px`;
  canvas.style.top = `${(innerHeight - VIEW.h * scale) / 2}px`;
}
addEventListener('resize', fitCanvas); fitCanvas();

function freshState() {
  return {
    mode: 'title',
    player: { x: 900, y: 2720, angle: -0.6, phase: 0, moving: false },
    horse: { x: 1580, y: 2340, angle: 0.4 },
    boat: { x: 2320, y: 2180, angle: 0 },
    mount: null, // null | 'horse' | 'boat'
    camera: { x: 1050, y: 2620, zoom: 0.82 },
    quest: 0, shardCount: 0, coinsCollected: 0, hearts: 5, stamina: 1, level: 1,
    shards: SHARDS.map((s) => ({ ...s })), coins: COINS.map((c) => ({ ...c })),
    discovered: new Set(['port']), particles: [], dialogue: null, prompt: '',
    toast: '', toastUntil: 0, lantern: false, lighthouseLit: false,
    festival: false, dusk: 0.12, waypoint: null, talkedTo: new Set(),
    sailed: false, rode: false, time: 0,
  };
}
let state = freshState();
const keys = new Set();
let shotMode = null;

function toast(msg, secs = 3.2) {
  state.toast = msg; state.toastUntil = state.time + secs;
  statusEl.textContent = msg;
}
function burst(x, y, color, n = 22, speed = 190) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.35 + Math.random() * 0.85);
    state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70, r: 3 + Math.random() * 5, life: 1, color });
  }
}
function advanceQuest() {
  sfxQuest();
  burst(state.player.x, state.player.y - 50, '#ffc857', 36, 260);
  state.level = Math.min(9, state.level + 1);
  state.quest++;
  if (state.quest >= QUESTS.length) {
    state.festival = true; state.mode = 'won';
    for (let i = 0; i < 5; i++) burst(500 + i * 150, 2600, ['#ffc857', '#ff7a59', '#7ed37e', '#6ec6ff', '#ff8fab'][i], 40, 320);
    toast('🏮 The Lantern Festival glows again!', 6);
  } else {
    toast(`✓ Task complete — next: ${QUESTS[state.quest].title}`, 4.2);
  }
}
function checkQuest() {
  const q = QUESTS[state.quest];
  if (!q) return;
  const p = state.player;
  if (q.kind === 'shards' && state.shardCount >= q.need) advanceQuest();
  else if (q.kind === 'ride' && state.rode) advanceQuest();
  else if (q.kind === 'sail' && state.sailed && p.x > 3180) advanceQuest();
  else if (q.kind === 'reach' && dist(p.x, p.y, q.target.x, q.target.y) < q.r) {
    if (q.target.x === 1750 && q.target.y === 520) { sfxBell(); toast('🔔 The Frostpeak bell rings over the Vale!', 4); }
    if (q.target.x === 4550) { state.lighthouseLit = true; toast('☀ Sunspire Light blazes across the sea!', 4); }
    advanceQuest();
  }
}
function nearestNpc() {
  return NPCS.find((n) => dist(state.player.x, state.player.y, n.x, n.y) < 120) || null;
}
function interact() {
  ensureAudio();
  if (state.dialogue) { state.dialogue = null; return; }
  const p = state.player;
  if (state.mount) {
    const kind = state.mount;
    state.mount = null;
    if (kind === 'horse') { state.horse = { x: p.x + 70, y: p.y + 30, angle: p.angle }; toast('You hop off Biscuit 🐴'); }
    else { state.boat = { x: p.x, y: p.y, angle: p.angle }; toast('You step ashore ⛵'); }
    return;
  }
  const npc = nearestNpc();
  if (npc) {
    state.dialogue = npc; state.talkedTo.add(npc.id);
    const q = QUESTS[state.quest];
    if (q && q.kind === 'npc' && q.npc === npc.id) setTimeout(() => { if (state.quest < QUESTS.length) advanceQuest(); }, 60);
    return;
  }
  if (dist(p.x, p.y, state.horse.x, state.horse.y) < 130) {
    state.mount = 'horse'; state.rode = true; sfxNeigh();
    toast('🐴 Riding Biscuit — gallop with SHIFT!');
    checkQuest(); return;
  }
  if (dist(p.x, p.y, state.boat.x, state.boat.y) < 150) {
    state.mount = 'boat'; state.sailed = true; sfxSplash();
    p.x = state.boat.x; p.y = state.boat.y;
    toast('⛵ Sailing Glasslake — steer with WASD');
    return;
  }
}
function updatePrompt() {
  const p = state.player;
  if (state.mode !== 'play' || state.dialogue) { state.prompt = ''; return; }
  if (state.mount === 'horse') state.prompt = 'E — hop off Biscuit';
  else if (state.mount === 'boat') state.prompt = 'E — step ashore';
  else if (nearestNpc()) state.prompt = `E — talk to ${nearestNpc().name}`;
  else if (dist(p.x, p.y, state.horse.x, state.horse.y) < 130) state.prompt = 'E — ride Biscuit the horse 🐴';
  else if (dist(p.x, p.y, state.boat.x, state.boat.y) < 150) state.prompt = 'E — sail the boat ⛵';
  else state.prompt = '';
}

function update(dt) {
  state.time += dt;
  updateMusic(dt);
  state.particles = state.particles.filter((pt) => {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 260 * dt; pt.life -= dt * 0.9;
    return pt.life > 0;
  });
  if (state.mode === 'title') {
    // Slow scenic pan over Port Lumen behind the title.
    state.camera.x = 1050 + Math.sin(state.time * 0.08) * 260;
    state.camera.y = 2580 + Math.cos(state.time * 0.06) * 140;
    state.camera.zoom = 0.72;
    return;
  }
  if (state.mode !== 'play') return;
  const p = state.player;
  let dx = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
  let dy = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
  if (!dx && !dy && state.waypoint) {
    const d = dist(p.x, p.y, state.waypoint.x, state.waypoint.y);
    if (d < 36) state.waypoint = null;
    else { dx = (state.waypoint.x - p.x) / d; dy = (state.waypoint.y - p.y) / d; }
  }
  const len = Math.hypot(dx, dy);
  p.moving = len > 0.01 && !state.dialogue;
  const sprinting = (keys.has('shift')) && state.stamina > 0.02;
  if (p.moving) {
    dx /= len; dy /= len;
    p.angle = Math.atan2(dy, dx);
    let speed = state.mount === 'horse' ? PLAYER.horse : state.mount === 'boat' ? PLAYER.boat
      : sprinting ? PLAYER.sprint : PLAYER.walk;
    if (sprinting && !state.mount) state.stamina = clamp(state.stamina - dt * 0.32, 0, 1);
    const nx = clamp(p.x + dx * speed * dt, 70, WORLD.w - 70);
    const ny = clamp(p.y + dy * speed * dt, 90, WORLD.h - 60);
    // Water needs the boat; land needs feet or hooves.
    if (state.mount === 'boat') {
      if (isWater(nx, ny) || biomeAt(nx, ny) === 'beach') { p.x = nx; p.y = ny; }
      else if (isWater(nx, p.y)) p.x = nx;
      else if (isWater(p.x, ny)) p.y = ny;
    } else if (!isWater(nx, ny)) { p.x = nx; p.y = ny; }
    else if (!isWater(nx, p.y)) p.x = nx;
    else if (!isWater(p.x, ny)) p.y = ny;
    p.phase += dt * (state.mount === 'horse' ? 13 : sprinting ? 13 : 10);
    if (state.mount === 'horse' && Math.random() < dt * 9)
      state.particles.push({ x: p.x - dx * 50, y: p.y + 26, vx: -dx * 60, vy: -30, r: 6, life: 0.7, color: 'rgba(230,205,160,.8)' });
    if (state.mount === 'boat' && Math.random() < dt * 12)
      state.particles.push({ x: p.x - dx * 56, y: p.y - dy * 30 + 14, vx: -dx * 70, vy: 16, r: 5, life: 0.8, color: 'rgba(255,255,255,.9)' });
  } else {
    state.stamina = clamp(state.stamina + dt * 0.24, 0, 1);
  }
  // Pickups.
  for (const s of state.shards) if (!s.taken && dist(p.x, p.y, s.x, s.y) < 64) {
    s.taken = true; state.shardCount++; sfxPickup();
    burst(s.x, s.y - 30, '#ffe66d', 30, 240);
    toast(`✦ Sun-shard gathered (${state.shardCount}/5 for the festival)`);
    checkQuest();
  }
  for (const c of state.coins) if (!c.taken && dist(p.x, p.y, c.x, c.y) < 52) {
    c.taken = true; state.coinsCollected++; sfxCoin();
    burst(c.x, c.y, '#ffc857', 10, 130);
  }
  // Landmark discovery.
  for (const l of LANDMARKS) if (!state.discovered.has(l.id) && dist(p.x, p.y, l.x, l.y) < 340) {
    state.discovered.add(l.id);
    toast(`${l.icon} Discovered ${l.name}! (${state.discovered.size}/${LANDMARKS.length})`, 3.6);
    burst(p.x, p.y - 70, '#7ed37e', 24, 200);
  }
  checkQuest();
  updatePrompt();
  // Camera glides after the traveller, looking a little ahead.
  const lookX = p.x + Math.cos(p.angle) * (state.mount ? 130 : 60);
  const lookY = p.y + Math.sin(p.angle) * (state.mount ? 90 : 40);
  state.camera.x += (clamp(lookX, 620, WORLD.w - 620) - state.camera.x) * Math.min(1, dt * 4.2);
  state.camera.y += (clamp(lookY, 380, WORLD.h - 380) - state.camera.y) * Math.min(1, dt * 4.2);
  state.dusk = 0.12 + 0.1 * Math.sin(state.time / 55);
}

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  ensureAudio();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  keys.add(k);
  if (state.mode === 'title' && (k === 'enter' || k === ' ')) { state.mode = 'play'; toast('◆ Follow the gold route to Mira'); return; }
  if (state.mode === 'won' && k === 'enter') { state.mode = 'play'; return; }
  if (k === 'm' || k === 'tab') { e.preventDefault(); state.mode = state.mode === 'map' ? 'play' : 'map'; }
  else if (k === 'p' || k === 'escape') {
    if (state.mode === 'map') state.mode = 'play';
    else state.mode = state.mode === 'pause' ? 'play' : 'pause';
  }
  else if (k === 'e' && state.mode === 'play') interact();
  else if (k === 'f') { state.lantern = !state.lantern; toast(state.lantern ? '🏮 Lantern lit' : 'Lantern dimmed'); }
  else if (k === 'h') toast('WASD move · SHIFT sprint · E interact · M map · F lantern · wheel zoom', 5);
  else if (k === 'n') toast(toggleMute() ? '🔇 Sound off' : '🔊 Sound on');
  else if (k === 'r') { const keepMode = 'play'; state = freshState(); state.mode = keepMode; toast('A new festival dawns — follow the gold route'); }
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  if (state.mode === 'title') { state.mode = 'play'; toast('◆ Follow the gold route to Mira'); return; }
  if (state.mode !== 'play') return;
  const rect = canvas.getBoundingClientRect();
  const sx = (e.clientX - rect.left) / rect.width * VIEW.w;
  const sy = (e.clientY - rect.top) / rect.height * VIEW.h;
  state.waypoint = {
    x: state.camera.x + (sx - VIEW.w / 2) / state.camera.zoom,
    y: state.camera.y + (sy - VIEW.h / 2) / state.camera.zoom,
  };
  burst(state.waypoint.x, state.waypoint.y, '#ffc857', 12, 120);
});
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  state.camera.zoom = clamp(state.camera.zoom * (e.deltaY < 0 ? 1.1 : 0.9), 0.48, 1.25);
}, { passive: false });

// Deterministic screenshot staging: ?shot=cover|map|ride|quest&seed=…
function stageShot(name) {
  shotMode = name;
  state = freshState();
  state.mode = 'play';
  state.discovered = new Set(LANDMARKS.map((l) => l.id));
  state.shardCount = 3; state.coinsCollected = 27; state.level = 4; state.lantern = true;
  state.shards.forEach((s, i) => { s.taken = [1, 2, 6].includes(i); });
  if (name === 'cover') {
    // Port Lumen at golden hour: traveller, horse, village, sea, route, task.
    state.quest = 1;
    state.player = { x: 1120, y: 2520, angle: -0.5, phase: 2.2, moving: true };
    state.horse = { x: 1010, y: 2620, angle: 0.2 };
    state.camera = { x: 1040, y: 2600, zoom: 0.78 };
    state.prompt = 'E — ride Biscuit the horse 🐴';
    toast('✦ Sun-shard gathered (3/5 for the festival)', 99);
  } else if (name === 'map') {
    state.quest = 4;
    state.player = { x: 2650, y: 2050, angle: 0, phase: 0, moving: false };
    state.mount = 'boat'; state.sailed = true;
    state.camera = { x: 2650, y: 2050, zoom: 0.8 };
    state.mode = 'map';
  } else if (name === 'ride') {
    // Galloping the desert road toward the Dune Bazaar.
    state.quest = 4;
    state.player = { x: 3880, y: 2040, angle: -0.55, phase: 3.4, moving: true };
    state.mount = 'horse'; state.rode = true;
    state.camera = { x: 3980, y: 1960, zoom: 0.8 };
    for (let i = 0; i < 26; i++)
      state.particles.push({ x: 3880 - i * 16, y: 2070 + Math.sin(i) * 18, vx: 0, vy: 0, r: 5 + i % 7, life: 0.95, color: 'rgba(240,214,165,.85)' });
    toast('🐴 Riding Biscuit — gallop with SHIFT!', 99);
  } else if (name === 'quest') {
    // Sailing Glasslake toward the Shrine, dialogue with the ferryman's route.
    state.quest = 3;
    state.player = { x: 2580, y: 2020, angle: -0.25, phase: 0, moving: true };
    state.mount = 'boat'; state.sailed = true;
    state.camera = { x: 2620, y: 1960, zoom: 0.8 };
    state.dialogue = { name: 'Tomas the Ferryman', line: 'Glasslake is calm today. Sail east past the Skybridge, then ride the desert road to the Dune Bazaar.' };
    for (let i = 0; i < 22; i++)
      state.particles.push({ x: 2520 - i * 15, y: 2060 + Math.sin(i * 1.7) * 14, vx: 0, vy: 0, r: 4 + i % 6, life: 0.95, color: 'rgba(255,255,255,.9)' });
  }
  state.time = 12;
}
const params = new URLSearchParams(location.search);
if (params.get('shot')) stageShot(params.get('shot'));

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotMode) update(dt);
  else { state.time += dt * 0.25; }
  drawGame(ctx, state, state.time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
export { questTarget };
