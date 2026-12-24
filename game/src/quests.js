// The Lantern Festival quest chain: eight tasks that tour the whole Vale,
// on foot, on horseback and by boat. Each step names its route target.
import { landmarkById } from './world.js';

export const QUESTS = [
  { title: 'Talk to Mira in Port Lumen', hint: 'Follow the gold route south-west', target: { x: 850, y: 2730 }, kind: 'npc', npc: 'mira' },
  { title: 'Gather 5 sun-shards', hint: 'Shards glow along roads & landmarks', target: null, kind: 'shards', need: 5 },
  { title: 'Ride Biscuit the horse', hint: 'Find Pip by the Old Windmill, press E', target: { x: 1520, y: 2300 }, kind: 'ride' },
  { title: 'Sail across Glasslake', hint: 'Take Tomas’ boat, cross to the east shore', target: { x: 3250, y: 2050 }, kind: 'sail' },
  { title: 'Reach the Dune Bazaar', hint: 'Cross the desert road to Saffi', target: { x: 4140, y: 1660 }, kind: 'npc', npc: 'saffi' },
  { title: 'Ring the Frostpeak bell', hint: 'Climb north through Emberwood snow', target: { x: 1750, y: 520 }, kind: 'reach', r: 150 },
  { title: 'Light Sunspire Lighthouse', hint: 'Ride the coast road to the great light', target: { x: 4550, y: 2920 }, kind: 'reach', r: 170 },
  { title: 'Return for the Lantern Festival', hint: 'Bring the light home to Port Lumen', target: { x: 760, y: 2820 }, kind: 'reach', r: 220 },
];

export function questTarget(state) {
  const q = QUESTS[state.quest];
  if (!q) return null;
  if (q.kind === 'shards') {
    const left = state.shards.filter((s) => !s.taken);
    if (!left.length) return null;
    return left.sort((a, b) =>
      Math.hypot(a.x - state.player.x, a.y - state.player.y) -
      Math.hypot(b.x - state.player.x, b.y - state.player.y))[0];
  }
  return q.target;
}
export function questProgressText(state) {
  const q = QUESTS[state.quest];
  if (!q) return 'Festival complete — free roam!';
  if (q.kind === 'shards') return `${q.title}  (${state.shardCount}/${q.need})`;
  return q.title;
}
export { landmarkById };
