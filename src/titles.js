// Collects end-screen banter titles: every mate's getTitles() plus the general ones in CONFIG.titles.
import { CONFIG } from './config.js';

/** @returns {{title, line, priority}[]} sorted, best first */
export function collectTitles(mates, state, extra = {}) {
  const G = CONFIG.titles;
  const out = [];
  const allStats = [];
  for (const m of mates) {
    const stats = m.getStats();
    allStats.push(...stats);
    out.push(...m.getTitles(stats, state));
  }
  const closing = state.outcome === 'closing';
  const bad = allStats.filter((s) => G.babysitter.badKeys.includes(s.key))
    .reduce((t, s) => t + (Number(s.value) || 0), 0);
  if (closing && bad === 0 && mates.every((m) => m.present)) out.push(G.babysitter);
  if (state.stats.lastRound) out.push(G.lastOrdersHero);
  if (!closing && state.clockMin < G.earlyDoors.beforeClockMin) out.push(G.earlyDoors);
  if (!out.length) out.push(closing ? G.survivor : G.homeTime);
  return out
    .map(({ title, line, priority }) => ({ title, line, priority: priority ?? 0 }))
    .sort((a, b) => b.priority - a.priority);
}
