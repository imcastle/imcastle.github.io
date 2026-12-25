// 驗證：node cube/tests/verify.mjs [每種解法的打亂次數]
// 1. 每一條公式都真的能解決它宣稱的狀況，且各狀況互不重複
// 2. 每一種解題器都能把隨機打亂完全復原
import { solved, applyMoves, isSolved, isCorner, pieceOf } from '../js/core/cube.js';
import { parseAlg, invertMoves, netRotation, countSTM, mk } from '../js/core/alg.js';
import { OLL } from '../js/data/oll.js';
import { PLL } from '../js/data/pll.js';
import { F2L } from '../js/data/f2l.js';
import { CLL, ORTEGA_OLL, PBL } from '../js/data/two.js';
import { CORNER, LAYER, CROSS, SLOTS, KEYHOLE, SLEDGE, LIGHTS, SOLID, REVERSE, SUNE, WRAP, TWIST, FLIP } from '../js/data/tips.js';
import { cut, inspection, val, avg, best, range, fmt, sheet } from '../js/core/times.js';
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


/* ---- 解法訣竅：文字裡的每個說法 ---- */
const len = (a) => parseAlg(a).length;
const bits = (names) => names.split(' ').flatMap((n) => pieceOf[id(n)]);
const others = (s, list) => all.filter((i) => !list.includes(i)).every((i) => s[i] === i);
const solo = (s, names) => fixed(s, rest.filter((i) => !bits(names).includes(i))); // 前兩層只差這幾塊
const ollKey = (s) => min(auf.map((k) => all.map((i) => (U(s, k)[i] < 9 ? 1 : 0)).join('')));
const isOll = (t) => { const s = inv(t.alg); check(fixed(s, rest) && ollKey(s) === ollKey(inv(OLL[t.oll - 1].alg)), `訣竅「${t.title}」不是 OLL ${t.oll}`); };
for (const t of CORNER) {
  const s = inv(t.alg);
  check(s.indexOf(id('DFR')) === inv(t.was).indexOf(id('DFR')), `${t.title} 起點和重複四步不同`);
  check(fixed(s, all.filter((i) => pieceOf[i].some((j) => j > 26 && j < 36) && !bits('DFR').includes(i))), `${t.title} 破壞第一層`);
  check(t.sub === `${len(t.alg)} 步，原本 ${len(t.was)} 步`, `${t.title} 步數寫錯`);
}
[...LAYER, ...SUNE, ...WRAP].forEach(isOll);
check(new Set([...SUNE, ...WRAP].map((t) => t.oll)).size === 13 && SUNE.length === 6 && WRAP.length === 7, '變形能解的 OLL 種數');
const X = ids('DF DR DB DL');
for (const t of CROSS) {
  const at = X.map((e) => inv(t.alg).indexOf(e));
  const want = t.swap ? X.map((e) => (e === id(t.swap[0]) ? id(t.swap[1]) : e === id(t.swap[1]) ? id(t.swap[0]) : e)) : [id(t.at), ...X.slice(1)];
  check(at.join() === want.join(), `十字「${t.title}」狀況不符`);
  const n = /(\d) 步/.exec(t.sub); check(!n || +n[1] === len(t.alg), `十字「${t.title}」步數寫錯`);
}
for (const t of SLOTS) check(solo(inv(t.alg), t.slot) && !fixed(inv(t.alg), bits(t.slot)), `${t.title} 入槽動到別的槽`);
const where = (s) => auf.map((k) => [id('DFR'), id('FR')].map((p) => U(s, k).indexOf(p)).join());
for (const t of KEYHOLE) {
  const s = inv(t.alg); const f = F2L[t.f2l - 1];
  check(solo(s, `DFR FR ${t.empty}`), `鑰匙孔「${t.title}」動到別的槽`);
  check(where(s).some((x) => where(inv(f.alg)).includes(x)), `鑰匙孔「${t.title}」不是 ${f.id}`);
  check((t.title.startsWith('角') ? s[id('DFR')] === id('DFR') : s[id('FR')] === id('FR')), `鑰匙孔「${t.title}」那一塊不在家`);
  check(t.sub === `${len(t.alg)} 步，一般公式 ${len(f.alg)} 步`, `鑰匙孔「${t.title}」步數寫錯`);
}
for (const [a, n] of [[SLEDGE.alg, 4], [SLEDGE.plain, 2]]) {
  const s = applyMoves(inv(SLEDGE.alg), parseAlg(a));
  check(fixed(s, rest) && [1, 3, 5, 7].filter((i) => s[i] < 9).length === n, `大槌示範「${a}」結果不符`);
}
const FACE3 = [[18, 19, 20], [9, 10, 11], [45, 46, 47], [36, 37, 38]];
const col = (s) => FACE3.map((f) => f.map((i) => Math.floor(s[i] / 9)));
for (const p of PLL) {
  const c = col(inv(p.alg));
  check(LIGHTS[c.filter((f) => f[0] === f[2]).length]?.split(' ').includes(p.id), `${p.id} 車頭燈分類`);
  check(c.some((f) => f[0] === f[1] && f[1] === f[2]) === SOLID.split(' ').includes(p.id), `${p.id} 整條同色`);
  const key = (s) => min(auf.flatMap((k) => auf.map((j) => U(s, k).map((v) => relabU[j][v]).join())));
  const twin = REVERSE.map((x) => x.split(' ')).find((x) => x.includes(p.id))?.find((x) => x !== p.id) || p.id;
  check(seen.PLL.get(key(applyMoves(solved(), parseAlg(p.alg)))) === twin, `${p.id} 倒著做不是 ${twin}`);
}
for (const t of [...TWIST, FLIP]) {
  const s = inv(t.alg);
  check(others(s, bits(t.home)), `盲解「${t.title}」動到別的塊`);
  t.home.split(' ').forEach((n, k) => { const p = s.indexOf(id(n)); check(pieceOf[p].includes(id(n)) && 'URFDLB'[Math.floor(p / 9)] === t.at[k], `盲解「${t.title}」方向寫錯`); });
}
const pbl = Object.fromEntries(PBL.map((p) => [p.id, len(p.alg)]));
check(pbl['兩層都對角'] === 3 && pbl['兩層都相鄰'] === 7 && pbl['頂層相鄰＋底層對角'] === 7 && pbl['頂層相鄰'] === 13 && pbl['頂層對角'] === 17, 'PBL 步數');
const cw = { UFR: '紅綠', UFL: '綠橙', UBL: '橙藍', UBR: '藍紅' }; // 從白色開始順時針
const order = { UFR: 'RF', UFL: 'FL', UBL: 'LB', UBR: 'BR' };
for (const k in cw) check([...order[k]].map((f) => ({ R: '紅', F: '綠', L: '橙', B: '藍' }[f])).join('') === cw[k], `2×2 角塊顏色 ${k}`);

/* ---- 計時：依 WCA 規則 9f、A4d、A7b ---- */
const eq = (a, b, what) => check(JSON.stringify(a) === JSON.stringify(b), `計時 ${what}：得到 ${a}，應為 ${b}`);
const t = (s, p = '', i = '') => ({ ms: s * 1000, p, i });
eq([14999, 15000, 16999, 17000].map(inspection), ['', '+2', '+2', 'dnf'], '觀察判罰');
eq([cut(12349), cut(599999), cut(612999)], [12340, 599990, 612000], '捨去');
eq([fmt(9990), fmt(65430), fmt(612000), fmt(null), fmt(Infinity)], ['9.99', '1:05.43', '10:12', '–', 'DNF'], '顯示');
eq([sheet(t(12.34, '+2')), sheet(t(17.65, '+2', '+2')), sheet(t(12.34)), sheet(t(12.34, '', 'dnf'))], ['12.34 + 2 = 14.34', '17.65 + 4 = 21.65', '', 'DNF（12.34）'], '成績單');
eq(avg([10, 11, 12, 13.01, 20].map((x) => t(x)), 5), 12000, '五次平均四捨五入');
eq([avg([t(10), t(11), t(12), t(13), t(9, 'dnf')], 5), avg([t(10), t(11), t(12), t(13, 'dnf'), t(9, 'dnf')], 5) === Infinity, avg([t(1)], 5)], [12000, true, null], 'DNF');
eq(range([10, 11, 12, 13].map((x) => t(x))), [11000, 12000], '第五次的範圍');
eq([best([t(10, '+2'), t(11)]), best([]), best([t(9, 'dnf')]) === Infinity], [11000, null, true], '最佳');
console.log('訣竅與計時規則：檢查完成');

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
