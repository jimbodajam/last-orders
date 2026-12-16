// Seat layout computed from the number of mates (4–7, works for any n >= 1).
// Mates sit behind front-on tables in rows: rows = min(maxRows, ceil(n / maxPerRow)), balanced
// (4 -> 2+2, 5 -> 3+2, 6 -> 3+3, 7 -> 4+3). Bodies shrink (seat.scale) when a row gets crowded.
import { CONFIG } from './config.js';

/**
 * @returns {{ seats: Array<{index,row,col,x,y,spacing,scale}>, tables: Array<{row,y,x0,x1}> }}
 * seat.x/y = centre of the mate's spot on the table line (pint sits here, body above).
 * seat.spacing = horizontal room per seat (bubbles wrap to fit it).
 * seat.scale = body size factor (1 = full CONFIG.layout.mate box).
 * seat.mirror = true when opts.mirror (the "wrong hand" rule): x flipped left to right, so each
 *   row runs right to left (col still counts from the first seat, so neighbours() is unchanged).
 */
export function computeSeats(n, { mirror = false } = {}) {
  const { width } = CONFIG.display;
  const { rowY, maxPerRow, maxRows, edgePad, h: tableH, inset } = CONFIG.layout.tables;
  const M = CONFIG.layout.mate;
  const rows = Math.max(1, Math.min(maxRows ?? Infinity, Math.ceil(n / maxPerRow)));
  const base = Math.floor(n / rows);
  const extra = n % rows; // first `extra` rows get one more seat
  const first = rowY[0];
  const last = rowY[rowY.length - 1];
  const rowGap = rows > 1 ? (last - first) / (rows - 1) : Infinity;
  const seats = [];
  const tables = [];
  let index = 0;
  for (let r = 0; r < rows; r++) {
    const k = base + (r < extra ? 1 : 0);
    const y = Math.round(rows > 1 ? first + rowGap * r : last);
    const spacing = (width - edgePad * 2) / Math.max(k, 1);
    // Fit the body in its slot: across (spacing) and down (room between table lines).
    const scale = Math.min(1, (spacing - M.gap) / M.w, (rowGap - tableH + 6) / M.h);
    const xs = [];
    for (let c = 0; c < k; c++) {
      const x0 = Math.round(edgePad + spacing * (c + 0.5));
      const x = mirror ? width - x0 : x0;
      xs.push(x);
      seats.push({ index: index++, row: r, col: c, x, y, spacing, scale, mirror });
    }
    const half = spacing / 2 - inset;
    tables.push({ row: r, y, x0: Math.min(...xs) - half, x1: Math.max(...xs) + half });
  }
  return { seats, tables };
}
