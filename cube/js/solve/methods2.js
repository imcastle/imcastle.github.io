// 2×2 解法：層先、Ortega、CLL、最少步
import { applyMoves, isCorner, solved, PERM, ROTATIONS } from '../core/cube.js';
import { mk, parseAlg } from '../core/alg.js';
import { ids, id } from './ids.js';
import { descend, iddfs, distance } from './search.js';
import { cube, lookup, repeat, oriented, llSolved } from './stages.js';
import { firstCorners, SUNE, JB } from './methods3.js';
import { CLL, ORTEGA_OLL, PBL } from '../data/two.js';
import { cwCycle } from './bld.js';
import { Run, base2x2 } from './run.js';

const CLLM = cube(CLL);
const OLLM = cube(ORTEGA_OLL);
const PBLM = cube(PBL);
const REST = ids('DFR DFL DBR');
const cOri = (s) => oriented(s, isCorner);
const cSolved = (s) => llSolved(s, isCorner);
const auf = [0, 1, 3, 2];

// 把整顆轉到「某個白角在左後下、白色朝下」，挑讓 score 最小的那一種
function whiteDown(state, score) {
  let best = null;
  for (const r of ROTATIONS) {
    const s = applyMoves(state, parseAlg(r));
    if (((s[id('DBL')] / 9) | 0) !== 0) continue; // 白色 = 0
    const run = new Run(state, base2x2(state));
    run.stage('握法', '讓白色當底。2×2 沒有中心塊，選一個已經放好的白角當基準。', { focus: 'first' });
    if (r) run.do(r);
    run.base = base2x2(run.s);
    run.sync();
    const v = score(run.r) + (r ? 0.1 * r.split(' ').length : 0);
    if (!best || v < best.v) best = { v, run };
  }
  return best.run;
}
const layerCost = (r) => distance(r, REST, 'U R F');

function finishAuf(run) {
  const u = auf.find((k) => cSolved(k ? applyMoves(run.r, [mk('U', k)]) : run.r));
  if (u) run.stage('最後對齊', '轉一下 U 就完成。').u(u);
}

export function lbl2(state) {
  const run = whiteDown(state, (r) => -ids('DFR DFL DBR').filter((c) => r[c] === c).length);
  firstCorners(run, true);
  if (!cOri(run.r)) { run.stage('頂面翻黃', '重複小魚公式，直到頂面全黃。', { focus: 'oll' }); repeat(run, [{ alg: SUNE }], cOri, 4); }
  const placed = (s) => auf.some((u) => cSolved(u ? applyMoves(s, [mk('U', u)]) : s));
  if (!placed(run.r)) { run.stage('頂層歸位', '車頭燈（同色兩角）放左邊做 J perm；沒有車頭燈就先做一次。', { focus: 'pll' }); repeat(run, [{ alg: JB }], placed, 2); }
  finishAuf(run);
  return run.drop();
}

export function cll(state) {
  const run = whiteDown(state, layerCost);
  run.stage('完成第一層', '白色一整層，側面也要對。', { focus: 'first' }).do(descend(run.r, REST, 'U R F'));
  if (!cOri(run.r)) {
    const f = lookup(run.r, CLLM, cSolved, true);
    run.stage(`CLL：${f.a.id}`, '一條公式同時翻面和歸位。', { focus: 'oll', ref: f.a.id }).u(f.u).do(f.a.moves).u(f.v);
  } else {
    const f = lookup(run.r, PBLM.filter((p) => p.bottom === 'solved'), cSolved, true);
    if (f && ![0, 1, 2, 3].some((u) => cSolved(u ? applyMoves(run.r, [mk('U', u)]) : run.r))) {
      run.stage(`頂層歸位：${f.a.id}`, '頂面剛好全黃，只剩交換位置。', { focus: 'pll' }).u(f.u).do(f.a.moves).u(f.v);
    } else finishAuf(run);
  }
  return run.drop();
}

export function ortega(state) {
  const D = ids('DFR DFL DBL DBR');
  const white = (s) => D.every((p) => s[p] >= 27 && s[p] < 36);
  const run = whiteDown(state, (r) => (iddfs(r, 'U R F', white, 6) || { length: 9 }).length);
  run.stage('做出白色面', '只要底面全白，側面不用管。', { focus: 'face' }).do(iddfs(run.r, 'U R F', white, 8));
  if (!cOri(run.r)) {
    const f = lookup(run.r, OLLM, (s) => cOri(s) && white(s));
    run.stage(`OLL：${f.a.id}`, '把頂面翻成全黃，底面保持全白。', { focus: 'oll' }).u(f.u).do(f.a.moves);
  }
  const done = (s) => [0, 1, 2, 3, 4, 5].every((f) => [0, 2, 6, 8].every((k) => ((s[f * 9 + k] / 9) | 0) === ((s[f * 9] / 9) | 0)));
  // PBL：允許整顆轉向、上下對調，再接一次最後的 U
  let best = null;
  for (const r of ['', 'y', "y'", 'y2', 'z2', 'z2 y', "z2 y'", 'z2 y2']) {
    const s0 = applyMoves(run.r, parseAlg(r));
    for (const u of auf) {
      const s1 = u ? applyMoves(s0, [mk('U', u)]) : s0;
      for (const a of [{ id: '', moves: [], alg: '' }, ...PBLM]) {
        const s2 = applyMoves(s1, a.moves);
        for (const v of auf) {
          if (!done(v ? applyMoves(s2, [mk('U', v)]) : s2)) continue;
          const cost = a.moves.length + (u ? 1 : 0) + (v ? 1 : 0) + r.length * 0.2;
          if (!best || cost < best.cost) best = { r, u, a, v, cost };
        }
      }
    }
  }
  if (best.cost) {
    run.stage(best.a.id ? `PBL：${best.a.id}` : '最後對齊', best.a.note || '轉一下 U 就完成。', { focus: 'pll', ref: best.a.id });
    if (best.r) run.do(best.r);
    run.u(best.u).do(best.a.moves).u(best.v);
  }
  return run.drop();
}

// ---- 最少步：對 3,674,160 種狀態做一次完整 BFS ----
const CN = ['ULB', 'UBR', 'UFR', 'UFL', 'DFR', 'DFL', 'DBR'].map((n) => cwCycle(id(n)));
const toC = (s) => {
  const cp = []; const co = [];
  CN.forEach((c, i) => { const k = c.findIndex((p) => CN.some((h) => h[0] === s[p])); co[i] = k; cp[i] = CN.findIndex((h) => h[0] === s[c[k]]); });
  return { cp, co };
};
const encP = (p) => { let r = 0; for (let i = 0; i < 7; i++) { let n = 0; for (let j = i + 1; j < 7; j++) if (p[j] < p[i]) n++; r = r * (7 - i) + n; } return r; };
const decP = (x) => { const d = []; for (let i = 6; i >= 0; i--) { d[i] = x % (7 - i); x = (x / (7 - i)) | 0; } const a = [0, 1, 2, 3, 4, 5, 6]; return d.map((k) => a.splice(k, 1)[0]); };
const encO = (o) => { let e = 0; for (let i = 0; i < 6; i++) e = e * 3 + o[i]; return e; };
const decO = (x) => { const o = []; let s = 0; for (let i = 5; i >= 0; i--) { o[i] = x % 3; s += o[i]; x = (x / 3) | 0; } o[6] = (3 - (s % 3)) % 3; return o; };
let G = null;
function god() {
  if (G) return G;
  const mv = ['U', 'R', 'F'].flatMap((b) => [1, 2, 3].map((t) => {
    const c = toC(PERM[b][t]);
    const pt = new Uint16Array(5040); const ot = new Uint16Array(729);
    for (let i = 0; i < 5040; i++) { const p = decP(i); pt[i] = encP(c.cp.map((k) => p[k])); }
    for (let i = 0; i < 729; i++) { const o = decO(i); ot[i] = encO(c.cp.map((k, j) => (o[k] + c.co[j]) % 3)); }
    return { b, t, pt, ot };
  }));
  const dist = new Uint8Array(5040 * 729).fill(255);
  dist[0] = 0;
  let fr = [0];
  for (let d = 1; fr.length; d++) {
    const nx = [];
    for (const s of fr) for (const m of mv) { const t = m.pt[(s / 729) | 0] * 729 + m.ot[s % 729]; if (dist[t] === 255) { dist[t] = d; nx.push(t); } }
    fr = nx;
  }
  G = { mv, dist };
  return G;
}

export function optimal2Moves(r) {
  const { mv, dist } = god();
  const c = toC(r);
  let s = encP(c.cp) * 729 + encO(c.co);
  const out = [];
  while (dist[s]) {
    for (const m of mv) { const t = m.pt[(s / 729) | 0] * 729 + m.ot[s % 729]; if (dist[t] === dist[s] - 1) { out.push(mk(m.b, m.t)); s = t; break; } }
  }
  return out;
}

export function optimal2(state) {
  const run = new Run(state, base2x2(state));
  run.stage('最少步解', '從全部 3,674,160 種狀態算出的最短路徑，任何 2×2 都在 11 步以內。').do(optimal2Moves(run.r));
  return run.drop();
}

export function random2(rnd = Math.random) {
  const p = Math.floor(rnd() * 5040); const o = Math.floor(rnd() * 729);
  const cp = decP(p); const co = decO(o);
  const s = solved();
  CN.forEach((c, i) => { for (let k = 0; k < 3; k++) s[c[(co[i] + k) % 3]] = CN[cp[i]][k]; });
  return s;
}
