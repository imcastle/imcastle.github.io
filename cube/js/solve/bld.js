// 盲解：Speffz 編碼、循環追蹤、Old Pochmann（OP）與 M2
import { FACES, STICKERS, pieceOf, kindOf, isCorner, applyMoves, solved, ROTATIONS } from '../core/cube.js';
import { parseAlg, invertMoves, mk, algStr } from '../core/alg.js';
import { id } from './ids.js';
import { moveSet } from './search.js';
import { Run } from './run.js';

// Speffz：U L F R B D 各四個字母，自左上順時針
export const LETTER = Array(54).fill('');
['U', 'L', 'F', 'R', 'B', 'D'].forEach((f, k) => {
  const base = FACES.indexOf(f) * 9;
  [0, 2, 8, 6].forEach((c, j) => { LETTER[base + c] = String.fromCharCode(65 + k * 4 + j); });
  [1, 5, 7, 3].forEach((c, j) => { LETTER[base + c] = String.fromCharCode(65 + k * 4 + j); });
});

// 從貼紙 i 起，順時針列出同一塊的貼紙
export function cwCycle(i) {
  const others = pieceOf[i].filter((j) => j !== i);
  if (others.length < 2) return [i, ...others];
  const [a, b] = others;
  const n = STICKERS[i].n;
  const m = STICKERS[a].n;
  const p = STICKERS[i].pos;
  const det = (n[1] * m[2] - n[2] * m[1]) * p[0] + (n[2] * m[0] - n[0] * m[2]) * p[1] + (n[0] * m[1] - n[1] * m[0]) * p[2];
  return det < 0 ? [i, a, b] : [i, b, a];
}

const PRIMARY = (kind) => STICKERS.map((s, i) => i)
  .filter((i) => kindOf[i] === kind && i === Math.min(...pieceOf[i]))
  .map((i) => pieceOf[i].slice().sort((a, b) => (LETTER[a] < LETTER[b] ? -1 : 1))[0])
  .sort((a, b) => (LETTER[a] < LETTER[b] ? -1 : 1));
export const CORNERS = PRIMARY(2);
export const EDGES = PRIMARY(1);

// 追蹤循環：回傳要依序送去的目標貼紙，以及每一步是不是「開新循環」
export function trace(state, buffer) {
  const s = Uint8Array.from(state);
  const list = kindOf[buffer] === 2 ? CORNERS : EDGES;
  const bp = pieceOf[buffer];
  const out = [];
  for (let guard = 0; guard < 40; guard++) {
    let t = s[buffer];
    let fresh = false;
    if (bp.includes(t)) {
      t = list.find((p) => !bp.includes(p) && s[p] !== p);
      if (t === undefined) break;
      fresh = true;
    }
    out.push({ t, letter: LETTER[t], fresh });
    const a = cwCycle(buffer);
    const b = cwCycle(t);
    a.forEach((p, k) => { [s[p], s[b[k]]] = [s[b[k]], s[p]]; });
  }
  return out;
}

export const OP = {
  cornerAlg: "R U' R' U' (R U R' F') (R U R' U') (R' F R)",
  edgeAlg: "(R U R' U') R' F R2 U' R' U' (R U R' F')",
  parity: "R U' R' U' (R U R D) (R' U' R D') R' U2 R' U'",
  cornerBuffer: id('ULB'), // A
  edgeBuffer: id('UR'), // B
  edgeTarget: id('UL'), // D
};
// 角塊公式會和緩衝塊交換的那張貼紙（由公式本身算出來）
const afterY = applyMoves(solved(), parseAlg(OP.cornerAlg));
OP.cornerTarget = afterY[OP.cornerBuffer];

export const M2 = {
  buffer: id('DF'), // U
  target: id('UB'), // A
  parity: "D' L2 D M2 D' L2 D",
  special: {
    [id('UF')]: "U2 M' U2 M'", // C
    [id('DB')]: "M U2 M U2", // W
    [id('FU')]: "D M' (U R2 U') M (U R2 U') D' M2", // I
    [id('BD')]: "M2 D (U R2 U') M' (U R2 U') M D'", // S
  },
};

// 找出把 from 送到 to、且不動到 keep 的最短前置動作
function setups(targets, to, spec, keep, weight) {
  const moves = spec.split(' ').flatMap((x) => moveSet(x));
  const out = {};
  for (const from of targets) {
    if (from === to) { out[from] = []; continue; }
    const start = [from, ...keep];
    const key = (l) => l.join();
    const best = new Map([[key(start), 0]]);
    let queue = [{ l: start, c: 0, p: [] }];
    while (queue.length) {
      queue.sort((a, b) => a.c - b.c);
      const n = queue.shift();
      if (n.c > best.get(key(n.l))) continue;
      if (n.l[0] === to && keep.every((k, i) => n.l[i + 1] === k)) { out[from] = n.p.map((m) => mk(m.base, m.turns)); break; }
      if (n.p.length > 6) continue;
      for (const m of moves) {
        if (n.p.length && n.p[n.p.length - 1].base === m.base) continue;
        const l = n.l.map((q) => m.to[q]);
        const c = n.c + (weight[m.base] || 1) + (m.turns === 2 ? 0.1 : 0) + n.p.length * 0.001;
        const k = key(l);
        if (!best.has(k) || c < best.get(k) - 1e-9) { best.set(k, c); queue.push({ l, c, p: [...n.p, m] }); }
      }
    }
  }
  return out;
}
const all = (kind, buffer) => STICKERS.map((s, i) => i).filter((i) => kindOf[i] === kind && !pieceOf[buffer].includes(i));

const lazy = (fn) => { let v; return () => (v ??= fn()); };
export const opCornerSetups = lazy(() => setups(all(2, OP.cornerBuffer), OP.cornerTarget, 'R F D', [], { D: 0.9 }));
export const opEdgeSetups = lazy(() => setups(all(1, OP.edgeBuffer), OP.edgeTarget, 'L l d D', [], { D: 1.05, l: 1.1 }));
export const m2Setups = lazy(() => {
  const keep = [id('DF'), id('UF'), id('DB')];
  const t = all(1, M2.buffer).filter((i) => ![id('UF'), id('FU'), id('DB'), id('BD')].includes(i));
  return setups(t, M2.target, 'U B L R', keep, { B: 1.05 });
});

const seqStr = (list) => {
  const letters = list.map((x) => x.letter);
  const pairs = [];
  for (let i = 0; i < letters.length; i += 2) pairs.push(letters.slice(i, i + 2).join(''));
  return pairs.join(' ') || '（不用動）';
};

function shoot(run, item, setup, alg, note) {
  run.stage(`${item.letter}${item.fresh ? '（開新循環）' : ''}`, note, { letter: item.letter, focus: isCorner(item.t) ? 'corners' : 'edges' });
  run.do([...setup.map((m) => mk(m.base, m.turns, 1)), ...parseAlg(alg).map((m) => mk(m.base, m.turns, 2)), ...invertMoves(setup).map((m) => mk(m.base, m.turns, 3))]);
}

export function blind(state, { edges = 'op', size = 3 } = {}) {
  const run = new Run(state);
  run.merge = false; // 保留「前置／公式／還原」的完整結構
  if (size === 2) { // 2×2 先轉成「左後下角塊已在家」的握法
    const home = pieceOf[id('DBL')];
    const r = ROTATIONS.find((x) => { const s = applyMoves(state, parseAlg(x)); return home.every((p) => s[p] === p); });
    if (r) run.stage('握法', '讓左後下的角塊就定位，再開始記憶。', { focus: 'corners' }).do(r);
    run.base = solved();
    run.sync();
  }
  const c = trace(run.r, OP.cornerBuffer);
  const cs = opCornerSetups();
  const memo = { corners: seqStr(c), edges: null, parity: c.length % 2 === 1 };
  if (size === 3) {
    const m2 = edges === 'm2';
    const e = trace(run.r, m2 ? M2.buffer : OP.edgeBuffer);
    memo.edges = seqStr(e);
    e.forEach((item, i) => {
      if (!m2) {
        const su = opEdgeSetups()[item.t];
        shoot(run, item, su, OP.edgeAlg, su.length ? `前置 ${algStr(su)}，做 T perm，再還原前置。` : '目標就在 UL，直接做 T perm。');
        return;
      }
      // M2：偶數步時 M 層上下顛倒，M 層目標要改用對面的字母
      let t = item.t;
      const swap = { [id('UF')]: id('DB'), [id('DB')]: id('UF'), [id('FU')]: id('BD'), [id('BD')]: id('FU') };
      const flipped = i % 2 === 1 && swap[t] !== undefined;
      if (flipped) t = swap[t];
      if (M2.special[t]) {
        shoot(run, item, [], M2.special[t], `M 層特例公式${flipped ? `（第偶數個目標，改做 ${LETTER[t]}）` : ''}。`);
      } else {
        const su = m2Setups()[t];
        shoot(run, item, su, 'M2', su.length ? `前置 ${algStr(su)}，M2，再還原前置。` : '目標就在 UB，直接 M2。');
      }
    });
    if (e.length % 2) {
      run.stage('奇偶校驗', '邊塊是奇數個目標，中間插入一次奇偶公式再做角塊。', { focus: 'all' }).do(m2 ? M2.parity : OP.parity);
    }
  }
  c.forEach((item) => {
    const su = cs[item.t];
    shoot(run, item, su, OP.cornerAlg, su.length ? `前置 ${algStr(su)}，做角塊公式，再還原前置。` : '目標已在交換位置，直接做角塊公式。');
  });
  run.memo = memo;
  return run.drop();
}
