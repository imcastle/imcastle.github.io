// 3×3 解法：層先、CFOP、Roux、ZZ、Petrus
import { applyMoves, isCorner, pieceOf, PERM } from '../core/cube.js';
import { mk, parseAlg } from '../core/alg.js';
import { ids, id, COLOR_ZH } from './ids.js';
import { descend, ida, iddfs, table, locate, moveSet, distance } from './search.js';
import {
  ALL, CROSS, f2l, oll, pll, cross, cube, lookup, oriented, llSolved, repeat,
} from './stages.js';
import { OLL } from '../data/oll.js';
import { Run } from './run.js';

const zh = (run, i) => COLOR_ZH[(run.base[i] / 9) | 0];
const pieceZh = (run, i) => pieceOf[i].map((j) => zh(run, j))
  .sort((a, b) => '白黃紅橙藍綠'.indexOf(a) - '白黃紅橙藍綠'.indexOf(b)).join('');

// ---------------- 層先法 ----------------
const SEXY = "(R U R' U')";
const INSERT_R = "U R U' R' U' F' U F";
const INSERT_L = "U' L' U L U F U' F'";
export const SUNE = "R U R' U R U2 R'";
export const JB = "R U R' F' R U R' U' R' F R2 U' R'";
const EDGE_ALG = "F (R U R' U') F'";
const UA = "R U' R U R U R U' R' U' R2";
const UB = "R2 U R U R' U' R' U' R' U R'";

// 用 y 轉向讓貼紙所在的角 / 邊來到右前方，回傳需要的 y 次數
const yTo = (state, goal) => {
  for (const t of [0, 1, 3, 2]) if (goal(t ? applyMoves(state, [mk('y', t)]) : state)) return t;
  return 0;
};
const face = (run, turns) => { if (turns) run.do([mk('y', turns)]); };

export function firstCorners(run, two = false) {
  const D = ids('DFR DFL DBL DBR');
  const done = () => D.filter((c) => run.r[c] === c);
  for (let n = 1; done().length < 4 && n < 9; n++) {
    // 優先處理已在頂層的白角
    const todo = D.filter((c) => run.r[c] !== c);
    const top = todo.filter((c) => pieceOf[run.r.indexOf(c)].some((j) => j < 9));
    if (top.length) {
      // 選轉動最少的那顆：先把它的家轉到右前方，再用 U 把它帶到家的正上方
      const spot = pieceOf[id('UFR')];
      let best = null;
      for (const c of top) {
        const home = pieceOf[c];
        for (const y of [0, 1, 3, 2]) {
          const yb = y ? parseAlg(['', 'y', 'y2', "y'"][y]) : [];
          const after = applyMoves(Uint8Array.from({ length: 54 }, (_, i) => i), yb);
          if (!pieceOf[id('DFR')].some((p) => home.includes(after[p]))) continue;
          for (const u of [0, 1, 3, 2]) {
            const s = applyMoves(run.r, [...yb, ...(u ? [mk('U', u)] : [])]);
            if (!spot.some((p) => home.includes(s[p]))) continue;
            const cost = (y ? 0.6 : 0) + (u ? 1 : 0);
            if (!best || cost < best.cost) best = { c, y, u, cost };
          }
        }
      }
      const name = pieceZh(run, best.c);
      run.stage(`白色角塊：${name}`, '先轉 U 讓角塊停在目標正上方，再重複 R U R′ U′ 直到白色朝下歸位。', { focus: 'first' });
      face(run, best.y);
      run.u(best.u);
      const home = id('DFR');
      for (let k = 0; k < 6 && run.r[home] !== home; k++) run.do(SEXY);
    } else {
      const c = todo[0];
      run.stage(`先把角塊請出來：${pieceZh(run, c)}`, '角塊卡在底層但方向或位置不對，用一次 R U R′ U′ 換到頂層。', { focus: 'first' });
      const at = pieceOf[run.r.indexOf(c)];
      face(run, yTo(Uint8Array.from({ length: 54 }, (_, i) => i), (s) => pieceOf[id('DFR')].some((p) => at.includes(s[p]))));
      run.do(SEXY);
    }
  }
  return two;
}

function secondLayer(run) {
  const E = ids('FR FL BL BR');
  const idn = Uint8Array.from({ length: 54 }, (_, i) => i);
  for (let n = 0; E.some((e) => run.r[e] !== e) && n < 12; n++) {
    const todo = E.filter((e) => run.r[e] !== e);
    let best = null;
    for (const e of todo) {
      for (const st of pieceOf[e]) { // st：要貼著側面的那張貼紙
        for (const y of [0, 1, 3, 2]) {
          const yb = y ? [mk('y', y)] : [];
          const rot = applyMoves(idn, yb);
          const inv = (h) => rot.indexOf(h);
          if (inv(st) < 18 || inv(st) > 26) continue; // 這張貼紙的家要在 F 面
          for (const u of [0, 1, 3, 2]) {
            const s = applyMoves(run.r, [...yb, ...(u ? [mk('U', u)] : [])]);
            if (s[id('FU')] !== st) continue;
            const right = pieceOf[id('FR')].includes(inv(st));
            const cost = (y ? 0.6 : 0) + (u ? 1 : 0);
            if (!best || cost < best.cost) best = { e, y, u, right, cost };
          }
        }
      }
    }
    if (best) {
      run.stage(`第二層邊塊：${pieceZh(run, best.e)}`, best.right ? '和前面中心同色後，往右插入。' : '和前面中心同色後，往左插入。', { focus: 'f2l' });
      face(run, best.y);
      run.u(best.u).do(best.right ? INSERT_R : INSERT_L);
    } else {
      const at = pieceOf[run.r.indexOf(todo[0])];
      run.stage(`先把邊塊請出來：${pieceZh(run, todo[0])}`, '邊塊卡在第二層，用任意一次右插把它換到頂層。', { focus: 'f2l' });
      face(run, yTo(idn, (s) => pieceOf[id('FR')].some((p) => at.includes(s[p]))));
      run.do(INSERT_R);
    }
  }
}

const cornersPlaced = (s) => [0, 1, 2, 3].some((u) => llSolved(u ? applyMoves(s, [mk('U', u)]) : s, isCorner));

export function lbl(state) {
  const run = new Run(state);
  run.stage('握法', '白色中心朝下、黃色朝上。', { focus: 'all' }).do('z2');
  run.stage('白色十字', '四個白色邊塊放到底面，側面顏色要對齊中心。', { focus: 'cross' });
  cross(run);
  firstCorners(run);
  secondLayer(run);
  const edgeUp = (s) => oriented(s, (i) => !isCorner(i));
  if (!edgeUp(run.r)) { run.stage('黃色十字', '重複 F (R U R′ U′) F′，直到出現黃十字。', { focus: 'eo' }); repeat(run, [{ alg: EDGE_ALG }], edgeUp, 3); }
  if (!oriented(run.r)) { run.stage('黃色面', '重複小魚公式，直到頂面全黃。', { focus: 'oll' }); repeat(run, [{ alg: SUNE }], oriented, 4); }
  if (!cornersPlaced(run.r)) { run.stage('角塊歸位', '把同色的兩個角（車頭燈）放左邊，做 J perm。沒有車頭燈就先做一次。', { focus: 'pll' }); repeat(run, [{ alg: JB }], cornersPlaced, 2); }
  const last = [0, 1, 2, 3].some((u) => llSolved(u ? applyMoves(run.r, [mk('U', u)]) : run.r));
  run.stage(last ? '最後對齊' : '邊塊歸位', last ? '轉一下 U 就完成。' : '完成的那面朝後，做三邊換。', { focus: 'pll' });
  repeat(run, [{ alg: UA }, { alg: UB }], llSolved, 2);
  return run.drop();
}

// ---------------- CFOP ----------------
export function cfop(state) {
  const run = new Run(state);
  run.stage('握法', '白色朝下，十字在底部完成，不用再翻面。').do('z2');
  run.stage('Cross 十字', '最佳解八步以內。觀察時間內就要全部想好。', { focus: 'cross' });
  cross(run);
  f2l(run);
  oll(run);
  pll(run);
  return run.drop();
}

// ---------------- Roux ----------------
const FB = ids('DL BL FL DBL DFL');
const SB = ids('DR BR FR DBR DFR');
const OCLL = cube(OLL.filter((o) => o.group === 'ocll'));
const CPERM = cube([{ id: 'J perm', alg: JB }, { id: 'Y perm', alg: "F (R U' R' U') (R U R' F') (R U R' U') (R' F R F')" }]);
const LSE_E = ids('UF UB UL UR DF DB');
const udEdge = new Set([...ids('UF UB UL UR DF DB')]);

export function roux(state) {
  const run = new Run(state);
  run.stage('握法', '白色朝下。Roux 全程不需要十字。').do('z2');
  run.stage('左邊 1×2×3 方塊', '在左下方蓋出一個 1×2×3。', { focus: 'fb' });
  run.do(ida(run.r, FB, ALL, [ids('DL BL FL DFL'), ids('DL BL DBL DFL')]));

  const spec = 'U R r M';
  const back = ids('DR BR DBR');
  const front = ids('DR FR DFR');
  const first = distance(run.r, back, spec) <= distance(run.r, front, spec) ? back : front;
  run.stage('右邊：先做 1×2×2', '只用 U、R、r、M，不會破壞左邊。', { focus: 'sb' }).do(descend(run.r, first, spec));
  run.stage('右邊：補上最後一對', '完成右邊的 1×2×3。', { focus: 'sb' });
  run.do(ida(run.r, SB, spec, [ids('DR BR DBR DFR'), ids('DR FR DFR DBR'), ids('BR FR DBR DFR')], 24));

  const cOri = (s) => [0, 2, 6, 8].every((i) => s[i] < 9);
  if (!cOri(run.r)) {
    const f = lookup(run.r, OCLL, cOri);
    run.stage(`CMLL 翻角：${f.a.name}`, '只看四個角，不用管邊塊與中心。', { focus: 'cmll' }).u(f.u).do(f.a.moves);
  }
  if (!cornersPlaced(run.r)) {
    const f = lookup(run.r, CPERM, cornersPlaced);
    run.stage(`CMLL 換角：${f.a.id}`, '四個角就定位。', { focus: 'cmll' }).u(f.u).do(f.a.moves);
  }

  const eo = (s) => [4, 31].every((c) => s[c] === 4 || s[c] === 31) && LSE_E.every((p) => udEdge.has(s[p]));
  const cornerHome = (s) => [0, 2, 6, 8].every((i) => s[i] === i);
  const ulur = (s) => eo(s) && cornerHome(s) && s[id('UL')] === id('UL') && s[id('UR')] === id('UR');
  const all = (s) => s.every((v, i) => v === i);
  if (!eo(run.r)) run.stage('LSE 4a：邊塊翻正', '用 M 和 U 讓剩下六個邊塊的黃/白都朝上或朝下。', { focus: 'lse' }).do(iddfs(run.r, 'M U', eo, 14));
  if (!ulur(run.r)) run.stage('LSE 4b：左右邊塊', '把 UL、UR 兩個邊塊放好，同時對齊角塊。', { focus: 'lse' }).do(iddfs(run.r, 'M U', ulur, 14));
  if (!all(run.r)) run.stage('LSE 4c：中間一圈', '只剩 M 層的四個邊塊。', { focus: 'lse' }).do(iddfs(run.r, 'M U', all, 14));
  return run.drop();
}

// ---------------- 邊塊方向（EO） ----------------
// 只用 U D R L F2 B2 能互相到達的貼紙位置屬同一類；邊塊「好」＝貼紙類別與位置類別一致
const CLASS_A = new Set([id('UF')]);
for (let grew = true; grew;) {
  grew = false;
  for (const m of moveSet('U D R L F2 B2')) for (const p of [...CLASS_A]) if (!CLASS_A.has(m.to[p])) { CLASS_A.add(m.to[p]); grew = true; }
}
const EO_POS = [...CLASS_A];
export const eoMask = (s) => EO_POS.reduce((v, p, i) => v | (CLASS_A.has(s[p]) ? 0 : 1 << i), 0);
const slotOf = new Map(EO_POS.flatMap((p, i) => pieceOf[p].map((q) => [q, i])));
const eoMoves = new Map();
function eoMoveSet(spec) {
  if (!eoMoves.has(spec)) {
    eoMoves.set(spec, moveSet(spec).map((m) => ({
      ...m,
      from: EO_POS.map((p) => slotOf.get(PERM[m.base][m.turns][p])),
      flip: EO_POS.map((p) => (CLASS_A.has(PERM[m.base][m.turns][p]) ? 0 : 1)),
    })));
  }
  return eoMoves.get(spec);
}
const eoStep = (mask, m) => {
  let v = 0;
  for (let i = 0; i < 12; i++) v |= (((mask >> m.from[i]) & 1) ^ m.flip[i]) << i;
  return v;
};
const eoTabs = new Map();
function eoTable(spec) {
  if (eoTabs.has(spec)) return eoTabs.get(spec);
  const dist = new Uint8Array(4096).fill(255);
  dist[0] = 0;
  let fr = [0];
  for (let d = 1; fr.length; d++) {
    const nx = [];
    for (const v of fr) for (const m of eoMoveSet(spec)) { const t = eoStep(v, m); if (dist[t] === 255) { dist[t] = d; nx.push(t); } }
    fr = nx;
  }
  eoTabs.set(spec, dist);
  return dist;
}
export const badEdges = (s) => { let n = 0; for (let v = eoMask(s); v; v >>= 1) n += v & 1; return n; };

// ---------------- ZZ ----------------
export function zz(state) {
  const run = new Run(state);
  run.stage('握法', '白色朝下。').do('z2');
  const bad = badEdges(run.r);
  run.stage('EO：翻正所有邊塊', `有 ${bad} 個壞邊。壞邊只有轉 F、B 才能翻正，翻正後就不再需要 F、B。`, { focus: 'edges' });
  const dist = eoTable(ALL);
  for (let v = eoMask(run.r); dist[v];) {
    const m = eoMoveSet(ALL).find((x) => dist[eoStep(v, x)] === dist[v] - 1);
    run.do([mk(m.base, m.turns)]);
    v = eoStep(v, m);
  }
  run.stage('十字', '只用 U、D、R、L、F2、B2，不破壞邊塊方向。', { focus: 'cross' }).do(descend(run.r, CROSS, 'U D R L F2 B2'));
  f2l(run, { rlOnly: true });
  oll(run);
  pll(run);
  return run.drop();
}

// ---------------- Petrus ----------------
export function petrus(state) {
  const run = new Run(state);
  run.stage('握法', '白色朝下。').do('z2');
  const B222 = ids('DL DB BL DBL');
  let y = 0;
  let bestD = 99;
  for (const t of [0, 1, 2, 3]) {
    const probe = new Run(run.s, run.base).stage('');
    if (t) probe.do([mk('y', t)]);
    const d = distance(probe.r, B222, ALL);
    if (d < bestD) { bestD = d; y = t; }
  }
  run.stage('2×2×2 方塊', '先在左後下角蓋出一個 2×2×2。', { focus: 'b222' });
  if (y) run.do([mk('y', y)]);
  run.do(descend(run.r, B222, ALL));
  run.stage('擴成 2×2×3', '只用 U、R、F，不會動到剛才的方塊。', { focus: 'b223' }).do(descend(run.r, ids('DF FL DFL'), 'U R F'));

  if (eoMask(run.r)) {
    run.stage('翻正剩餘邊塊', `還有 ${badEdges(run.r)} 個壞邊，現在處理掉，後面只要轉 R 和 U。`, { focus: 'edges' });
    const spec = 'U R F';
    const B = ids('DF FL DFL');
    const bt = table(B, spec).dist;
    const et = eoTable(spec);
    const mv = eoMoveSet(spec);
    const cIdx = (l) => { // 與 table 相同的編碼
      let e = 0;
      for (let i = 0; i < 3; i++) e = e * 24 + COMP54[l[i]];
      return e;
    };
    const path = [];
    const dfs = (l, v, left, last) => {
      if (Math.max(bt[cIdx(l)], et[v]) > left) return false;
      if (!left) return true;
      for (const m of mv) {
        if (m.base === last) continue;
        path.push(m);
        if (dfs(l.map((p) => m.to[p]), eoStep(v, m), left - 1, m.base)) return true;
        path.pop();
      }
      return false;
    };
    for (let d = 1; d < 16; d++) if (dfs(locate(run.r, B), eoMask(run.r), d, '')) break;
    run.do(path.map((m) => mk(m.base, m.turns)));
  }
  run.stage('完成前兩層', '只用 R 和 U。', { focus: 'f2l' });
  run.do(ida(run.r, SB, 'R U', [ids('DR BR DBR DFR'), ids('DR FR DFR DBR'), ids('BR FR DBR DFR')], 30));
  oll(run);
  pll(run);
  return run.drop();
}
const COMP54 = (() => {
  const c = [0, 0, 0];
  return Uint8Array.from({ length: 54 }, (_, i) => c[pieceOf[i].length - 1]++);
})();
