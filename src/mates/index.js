// Builds mates from the CONFIG.mates registry. Each entry's `module` names a file in this folder
// (src/mates/<module>.js, default export = class extending Mate). Missing module -> plain Mate.
import { CONFIG } from '../config.js';
import Mate from './Mate.js';

const modules = import.meta.glob('./*.js', { eager: true });

export function mateClass(moduleName) {
  return modules[`./${moduleName}.js`]?.default ?? Mate;
}

/**
 * @param {object} [carry]  crawl carry-over { <mateId>: getCarry() object } from the last pub
 * @returns {Mate[]} in registry order, one per seat.
 */
export function createMates(scene, state, seats, carry = null) {
  return CONFIG.mates.map((cfg, i) => {
    const m = new (mateClass(cfg.module))(scene, cfg, seats[i], state);
    if (carry?.[cfg.id]) m.applyCarry(carry[cfg.id]);
    return m;
  });
}
