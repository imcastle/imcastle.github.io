// 驗證：node cube/tests/verify.mjs [每種解法的打亂次數]
// 1. 每一條公式都真的能解決它宣稱的狀況，且各狀況互不重複
// 2. 每一種解題器都能把隨機打亂完全復原
import { solved, applyMoves, isSolved, isCorner, pieceOf } from '../js/core/cube.js';
import { parseAlg, invertMoves, netRotation, countSTM, mk } from '../js/core/alg.js';
import { OLL } from '../js/data/oll.js';
import { PLL } from '../js/data/pll.js';
import { F2L } from '../js/data/f2l.js';
import { CLL, ORTEGA_OLL, PBL } from '../js/data/two.js';
import { ids, id } from '../js/solve/ids.js';
import { METHODS, solve, scramble } from '../js/solve/index.js';

let fails = 0;
const check = (ok, msg) => { if (!ok) { fails++; console.error('✗', msg); } };
const inv = (a) => applyMoves(solved(), invertMoves(parseAlg(a)));
const U = (s, k) => (k ? applyMoves(s, [mk('U', k)]) : s);
const auf = [0, 1, 2, 3];
const all = Array.from({ length: 54 }, (_, i) => i);
const top = (i) => pieceOf[i].some((j) => j < 9);
const fixed = (s, list) => list.every((i) => s[i] === i);
const relabU = [0, 1, 2, 3].map((k) => { const m = new Uint8Array(54); U(solved(), k).forEach((v, p) => { m[v] = p; }); return m; });

const rest = all.filter((i) => !top(i));
const seen = {};
const uniq = (kind, name, key) => {
  seen[kind] ??= new Map();
  check(!seen[kind].has(key), `${kind} ${name} 與 ${seen[kind].get(key)} 重複`);
  seen[kind].set(key, name);
};
const min = (l) => l.sort()[0];

for (const c of OLL) {
  const s = inv(c.alg);
  check(fixed(s, rest), `${c.id} 破壞前兩層`);
  check(netRotation(parseAlg(c.alg)) === '', `${c.id} 結束時方塊被轉向`);
  uniq('OLL', c.id, min(auf.map((k) => all.map((i) => (U(s, k)[i] < 9 ? 1 : 0)).join(''))));
}
for (const c of PLL) {
  for (const a of [c.alg, c.alt].filter(Boolean)) {
    const s = inv(a);
    check(fixed(s, rest) && all.slice(0, 9).every((i) => s[i] < 9), `PLL ${c.id} 不是純 PLL`);
    check(netRotation(parseAlg(a)) === '', `PLL ${c.id} 結束時方塊被轉向`);
    const key = min(auf.flatMap((k) => auf.map((j) => U(s, k).map((v) => relabU[j][v]).join())));
    if (a === c.alg) uniq('PLL', c.id, key); else check(seen.PLL.get(key) === c.id, `PLL ${c.id} 的替代公式不同狀況`);
  }
}
const pair = [...pieceOf[id('DFR')], ...pieceOf[id('FR')]];
for (const c of F2L) {
  for (const a of [c.alg, c.alt].filter(Boolean)) {
    const s = inv(a);
    check(fixed(s, rest.filter((i) => !pair.includes(i))), `${c.id} 破壞其他槽或十字`);
    const key = min(auf.map((k) => [id('DFR'), id('FR')].map((p) => U(s, k).indexOf(p)).join()));
    if (a === c.alg) uniq('F2L', c.id, key); else check(seen.F2L.get(key) === c.id, `${c.id} 的替代公式不同狀況`);
  }
}
const low = ids('DFR DFL DBL DBR').flatMap((i) => pieceOf[i]);
for (const c of CLL) {
  const s = inv(c.alg);
  check(fixed(s, low), `${c.id} 破壞底層`);
  uniq('CLL', c.id, min(auf.flatMap((k) => auf.map((j) => all.filter(isCorner).map((i) => relabU[j][U(s, k)[i]]).join()))));
}
for (const c of ORTEGA_OLL) {
  const s = inv(c.alg);
  check([27, 29, 33, 35].every((i) => s[i] >= 27 && s[i] < 36), `Ortega ${c.id} 破壞底面`);
}
check(seen.OLL.size === 57, 'OLL 數量'); check(seen.PLL.size === 21, 'PLL 數量');
check(seen.F2L.size === 41, 'F2L 數量'); check(seen.CLL.size === 40, 'CLL 數量');
check(PBL.length === 5, 'PBL 數量');
console.log(`公式：OLL ${seen.OLL.size}、PLL ${seen.PLL.size}、F2L ${seen.F2L.size}、CLL ${seen.CLL.size}`);

const N = +process.argv[2] || 20;
for (const size of [3, 2]) {
  const list = Array.from({ length: N }, () => scramble({ size }));
  for (const [key, [name]] of Object.entries(METHODS[size])) {
    let sum = 0;
    for (const scr of list) {
      try {
        const state = applyMoves(solved(), parseAlg(scr));
        const r = solve({ size, state, method: key });
        const moves = r.stages.flatMap((x) => x.moves);
        check(isSolved(applyMoves(state, moves), size), `${name} 沒有解開：${scr}`);
        sum += countSTM(moves);
      } catch (e) { check(false, `${name} 出錯：${scr}（${e.message}）`); }
    }
    console.log(`${size}×${size} ${name}：${N} 次平均 ${(sum / N).toFixed(1)} 步`);
  }
}
console.log(fails ? `失敗 ${fails} 項` : '全部通過');
process.exit(fails ? 1 : 0);
