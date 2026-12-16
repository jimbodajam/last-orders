// The crawl: a plain, JSON-safe object carried Pub -> Walk -> Pub and saved to localStorage after
// every pub (CONTINUE on the title screen). Nothing here knows about particular mates: each mate's
// carry-over is whatever its getCarry() returned, handed back to applyCarry() in the next pub.
//
// {
//   v, resultId,
//   pubIndex,          // next pub to play (0-based into CONFIG.pubs)
//   kitty, mood,       // null before pub 1 (GameState uses its defaults)
//   stats,             // GameState.stats summed over the crawl so far
//   carry: { <mateId>: <getCarry() object> },
//   tally,             // last pub's summary for the walk screen (see PubScene.makeTally)
// }
import { CONFIG } from './config.js';

const VERSION = 1;
const KEY = () => CONFIG.crawl.storageKey;

export function newCrawl(resultId = CONFIG.results.default) {
  return { v: VERSION, resultId, pubIndex: 0, kitty: null, mood: null, stats: null, carry: {}, tally: null };
}

export function saveCrawl(crawl) {
  try { localStorage.setItem(KEY(), JSON.stringify(crawl)); } catch { /* private mode: no resume */ }
}

/** The saved crawl, or null if there's none (or it's from an older version / out of range). */
export function loadCrawl() {
  try {
    const c = JSON.parse(localStorage.getItem(KEY()) || 'null');
    if (!c || c.v !== VERSION || !(c.pubIndex > 0 && c.pubIndex < CONFIG.pubs.length)) return null;
    return c;
  } catch {
    return null;
  }
}

export function clearCrawl() {
  try { localStorage.removeItem(KEY()); } catch { /* ignore */ }
}
