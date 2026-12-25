// 由 54（或 24）格顏色還原成方塊狀態，並檢查是否合法
import { solved, colorOf } from '../core/cube.js';
import { CORNER_SLOTS, EDGE_SLOTS, parity } from './twophase.js';
import { COLOR_ZH } from './ids.js';

const names = (cs) => cs.map((c) => COLOR_ZH[c]).join('');

export function fromColors(col, size = 3) {
  const per = size === 3 ? 9 : 4;
  const cells = size === 3 ? col : CORNER_SLOTS.flat().map((i) => col[i]);
  for (let c = 0; c < 6; c++) {
    const n = cells.filter((v) => v === c).length;
    if (n !== per) return { error: `${COLOR_ZH[c]}色有 ${n} 格，應該是 ${per} 格。` };
  }
  const state = solved();
  const place = (slots, kind) => {
    const perm = []; const ori = []; const used = new Set();
    for (const slot of slots) {
      const cs = slot.map((p) => col[p]);
      let hit = null;
      slots.forEach((home, h) => {
        const hc = home.map(colorOf);
        for (let k = 0; k < slot.length; k++) if (cs.every((_, j) => cs[(k + j) % slot.length] === hc[j])) hit = { h, k };
      });
      if (!hit) return { error: `找不到「${names(cs)}」這個${kind}，請檢查那一塊的顏色或順序。` };
      if (used.has(hit.h)) return { error: `「${names(cs)}」這個${kind}出現了兩次。` };
      used.add(hit.h);
      slots[hit.h].forEach((id, j) => { state[slot[(hit.k + j) % slot.length]] = id; });
      perm.push(hit.h); ori.push(hit.k);
    }
    return { perm, sum: ori.reduce((a, b) => a + b, 0) };
  };
  const c = place(CORNER_SLOTS, '角塊');
  if (c.error) return c;
  if (c.sum % 3) return { error: '有一個角塊被擰過。先檢查顏色；都沒塗錯的話，把那個角擰正再試。' };
  if (size === 2) return { state };
  const e = place(EDGE_SLOTS, '邊塊');
  if (e.error) return e;
  if (e.sum % 2) return { error: '有一個邊塊裝反了。先檢查顏色；都沒塗錯的話，要拆下來翻面裝回去。' };
  if (parity(c.perm) !== parity(e.perm)) return { error: '有兩塊被對調過，這種狀態轉不回來。先檢查顏色；都沒塗錯的話，方塊曾被拆開裝錯。' };
  return { state };
}
