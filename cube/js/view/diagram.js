// 由狀態自動繪製的 SVG 圖解
import { solved, applyMove, applyMoves, relabel, colorOf, pieceOf, isCorner } from '../core/cube.js';
import { parseAlg, invertMoves, mk } from '../core/alg.js';
import { ids } from '../solve/ids.js';
import { HEX, OFF } from './colors.js';

const Z2 = applyMoves(solved(), parseAlg('z2'));
export const caseState = (alg, base = Z2) => applyMoves(base, invertMoves(parseAlg(alg)));
const INK = '#17131a';
const GREY = '#b9aeb5';

const SIDE = { // 頂層四側貼紙：[貼紙編號, 位置]
  F: [18, 19, 20], R: [9, 10, 11], B: [45, 46, 47], L: [36, 37, 38],
};

// 頂視圖。mode：'oll' 只標黃色、'pll' 標側面顏色與箭頭、'eo' 只看邊、'full' 全色
export function topView(state, mode = 'oll', size = 3) {
  const n = size;
  const c = 90 / n;
  const pick = (i) => (n === 3 ? i : [0, 2, 6, 8][i]);
  const yel = (id) => colorOf(id) === 3;
  let s = '<svg class="dg" viewBox="-14 -14 118 118" aria-hidden="true"><rect x="-1.5" y="-1.5" width="93" height="93" rx="8" fill="' + INK + '"/>';
  for (let i = 0; i < n * n; i++) {
    const p = pick(i);
    const id = state[p];
    let fill = mode === 'pll' || mode === 'full' ? HEX[colorOf(id)] : yel(id) ? HEX[3] : GREY;
    if (mode === 'eo' && isCorner(p)) fill = '#d9d1d6';
    s += `<rect x="${(i % n) * c + 2}" y="${Math.floor(i / n) * c + 2}" width="${c - 4}" height="${c - 4}" rx="4.5" fill="${fill}"/>`;
  }
  const idx = n === 3 ? [0, 1, 2] : [0, 2];
  const slab = (f, k, j) => {
    const id = state[SIDE[f][k]];
    if (mode === 'eo' && k !== 1) return '';
    if ((mode === 'oll' || mode === 'eo') && !yel(id)) return '';
    const a = j * c + 4; const w = c - 8;
    const fill = HEX[colorOf(id)];
    const st = ` fill="${fill}" stroke="${INK}" stroke-width="1.4"`;
    if (f === 'F') return `<rect x="${a}" y="94" width="${w}" height="8" rx="3"${st}/>`;
    if (f === 'B') return `<rect x="${90 - a - w}" y="-12" width="${w}" height="8" rx="3"${st}/>`;
    if (f === 'R') return `<rect x="94" y="${90 - a - w}" width="8" height="${w}" rx="3"${st}/>`;
    return `<rect x="-12" y="${a}" width="8" height="${w}" rx="3"${st}/>`;
  };
  for (const f of 'FRBL') idx.forEach((k, j) => { s += slab(f, k, j); });
  if (mode === 'pll') s += arrows(state);
  return s + '</svg>';
}

// PLL 箭頭：選擇讓最多塊不動的 AUF
function arrows(state) {
  const r = relabel(state, Z2);
  let best = null;
  for (const u of [0, 1, 3, 2]) {
    const t = u ? applyMove(solved(), mk('U', u)) : solved();
    const home = new Uint8Array(54);
    t.forEach((v, p) => { home[v] = p; });
    const list = [];
    for (let p = 0; p < 9; p++) if (p !== 4 && home[r[p]] !== p) list.push([p, home[r[p]]]);
    if (!best || list.length < best.length) best = list;
  }
  const xy = (p) => [(p % 3) * 30 + 15, Math.floor(p / 3) * 30 + 15];
  const has = (a, b) => best.some((e) => e[0] === a && e[1] === b);
  let s = '';
  for (const [a, b] of best) {
    const two = has(b, a);
    if (two && a > b) continue;
    const [x1, y1] = xy(a); const [x2, y2] = xy(b);
    const d = Math.hypot(x2 - x1, y2 - y1); const ux = (x2 - x1) / d; const uy = (y2 - y1) / d;
    const g = 5;
    const X1 = x1 + ux * g; const Y1 = y1 + uy * g; const X2 = x2 - ux * g; const Y2 = y2 - uy * g;
    const tip = (x, y, vx, vy) => `<path d="M${x} ${y}L${x - vx * 7.5 - vy * 4.4} ${y - vy * 7.5 + vx * 4.4}L${x - vx * 7.5 + vy * 4.4} ${y - vy * 7.5 - vx * 4.4}z" fill="${INK}"/>`;
    s += `<path d="M${X1 + (two ? ux * 6 : 0)} ${Y1 + (two ? uy * 6 : 0)}L${X2 - ux * 6} ${Y2 - uy * 6}" stroke="${INK}" stroke-width="3.2"/>${tip(X2, Y2, ux, uy)}${two ? tip(X1, Y1, -ux, -uy) : ''}`;
  }
  return s;
}

// 三面等角圖。show(原始編號相對復原位置) → true 為全彩
export function isoView(state, show = () => true, size = 3, base = Z2) {
  const r = relabel(state, base);
  const n = size;
  const w = 78 / n; const h = 45 / n; const v = 88 / n;
  const pick = (i) => (n === 3 ? i : [0, 2, 6, 8][i]);
  let s = `<svg class="dg iso" viewBox="-4 -4 164 186" aria-hidden="true">`;
  const quad = (pts, id, rid) => {
    const cx = pts.reduce((a, p) => a + p[0], 0) / 4; const cy = pts.reduce((a, p) => a + p[1], 0) / 4;
    const q = pts.map(([x, y]) => `${(cx + (x - cx) * 0.88).toFixed(1)},${(cy + (y - cy) * 0.88).toFixed(1)}`).join(' ');
    return `<polygon points="${q}" fill="${show(rid) ? HEX[colorOf(id)] : OFF}" stroke="${show(rid) ? HEX[colorOf(id)] : OFF}" stroke-width="2" stroke-linejoin="round"/>`;
  };
  s += `<polygon points="78,0 156,45 156,133 78,178 0,133 0,45" fill="${INK}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`;
  for (let i = 0; i < n * n; i++) {
    const col = i % n; const row = Math.floor(i / n); const p = pick(i);
    const U = (a, b) => [78 + (a - b) * w, (a + b) * h]; // a 往右、b 往前
    s += quad([U(col, row), U(col + 1, row), U(col + 1, row + 1), U(col, row + 1)], state[p], r[p]);
    const F = (a, b) => [a * w, 45 + a * h + b * v];
    s += quad([F(col, row), F(col + 1, row), F(col + 1, row + 1), F(col, row + 1)], state[18 + p], r[18 + p]);
    const R = (a, b) => [78 + a * w, 90 - a * h + b * v];
    s += quad([R(col, row), R(col + 1, row), R(col + 1, row + 1), R(col, row + 1)], state[9 + p], r[9 + p]);
  }
  return s + '</svg>';
}

const pairSet = new Set(ids('DFR FR').flatMap((i) => pieceOf[i]));
const topPiece = (i) => pieceOf[i].some((j) => j < 9);
export const showF2L = (i) => pairSet.has(i) || (!topPiece(i));
export const showLayer = (i) => pieceOf[i].some((j) => j >= 27 && j < 36) || pieceOf[i].length === 1;

// 展開圖；cell(i) 回傳每格的 SVG 屬性與內容
const NET = { U: [3, 0], L: [0, 3], F: [3, 3], R: [6, 3], B: [9, 3], D: [3, 6] };
export function netView(cell, size = 3, names = false) {
  const n = size;
  const u = 30;
  const k = n === 3 ? 1 : 1.5;
  let s = `<svg class="net" viewBox="-2 -2 ${12 * u + 16} ${9 * u + 12}">`;
  'URFDLB'.split('').forEach((f, fi) => {
    const [ox, oy] = NET[f];
    const gx = (ox / 3) * 4; const gy = (oy / 3) * 4;
    s += `<rect x="${ox * u + gx}" y="${oy * u + gy}" width="${3 * u}" height="${3 * u}" rx="7" fill="${INK}"/>`;
    for (let i = 0; i < n * n; i++) {
      const p = fi * 9 + (n === 3 ? i : [0, 2, 6, 8][i]);
      const x = ox * u + gx + (i % n) * u * k + 2; const y = oy * u + gy + Math.floor(i / n) * u * k + 2;
      const w = u * k - 4;
      const c = cell(p);
      s += `<g ${c.attr || ''}><rect x="${x}" y="${y}" width="${w}" height="${w}" rx="4.5" fill="${c.fill}"${c.ring ? ' stroke="#f4b4c5" stroke-width="4"' : ''}/>${c.text ? `<text x="${x + w / 2}" y="${y + w / 2 + 5.2}" text-anchor="middle" font-size="15" font-weight="700" fill="${c.ink || INK}">${c.text}</text>` : ''}</g>`;
    }
    if (names) {
      const cx = ox * u + gx + 1.5 * u; const cy = oy * u + gy + 1.5 * u;
      s += `<g pointer-events="none"><circle cx="${cx}" cy="${cy}" r="10.5" fill="${INK}"/><text x="${cx}" y="${cy + 4.8}" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">${'上右前下左後'[fi]}</text></g>`;
    }
  });
  return s + '</svg>';
}
