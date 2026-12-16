// Seat layout computed from the number of mates (4–7, works for any n >= 1).
// Mates sit behind front-on tables in one or more rows; rows are balanced (5 -> 3+2, 7 -> 4+3).
import { CONFIG } from './config.js';

/**
 * @returns {{ seats: Array<{index,row,col,x,y}>, tables: Array<{row,y,x0,x1}> }}
 * seat.x/y = centre of the mate's spot on the table line (pint sits here, body above).
 * seat.spacing = horizontal room per seat (bubbles wrap to fit it).
 */
export function computeSeats(n) {
  const { width } = CONFIG.display;
  const { top, bottom, maxPerRow, edgePad } = CONFIG.layout.tables;
  const rows = Math.max(1, Math.ceil(n / maxPerRow));
  const base = Math.floor(n / rows);
  const extra = n % rows; // first `extra` rows get one more seat
  const seats = [];
  const tables = [];
  let index = 0;
  for (let r = 0; r < rows; r++) {
    const k = base + (r < extra ? 1 : 0);
    const y = Math.round(top + ((bottom - top) * (r + 0.5)) / rows);
    const spacing = (width - edgePad * 2) / Math.max(k, 1);
    const xs = [];
    for (let c = 0; c < k; c++) {
      const x = Math.round(edgePad + spacing * (c + 0.5));
      xs.push(x);
      seats.push({ index: index++, row: r, col: c, x, y, spacing });
    }
    const half = Math.min(spacing / 2, 44);
    tables.push({ row: r, y, x0: xs[0] - half, x1: xs[xs.length - 1] + half });
  }
  return { seats, tables };
}
