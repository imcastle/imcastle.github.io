// 各方法共用的階段：十字、F2L、OLL、PLL 以及新手公式組合
import { applyMoves, pieceOf, solved } from '../core/cube.js';
import { parseAlg, mk } from '../core/alg.js';
import { ids, id, COLOR_ZH } from './ids.js';
import { descend, algBfs } from './search.js';
import { OLL } from '../data/oll.js';
import { PLL } from '../data/pll.js';

export const ALL = 'U R F D L B';
export const CROSS = ids('DF DR DB DL');
const LL = [];
for (let i = 0; i < 54; i++) if (pieceOf[i].some((j) => j < 9)) LL.push(i);

export const oriented = (s, test = () => true) => {
  for (let i = 0; i < 9; i++) if (test(i) && s[i] > 8) return false;
  return true;
};
export const llSolved = (s, test = () => true) => LL.every((i) => !test(i) || s[i] === i);

// ---- F2L ----
export const SLOTS = {
  FR: { c: id('DFR'), e: id('FR'), fam: [['R', 1], ['F', 3]] },
  FL: { c: id('DFL'), e: id('FL'), fam: [['L', 3], ['F', 1]] },
  BL: { c: id('DBL'), e: id('BL'), fam: [['L', 1], ['B', 3]] },
  BR: { c: id('DBR'), e: id('BR'), fam: [['R', 3], ['B', 1]] },
};
const slotName = (base, k) => {
  const c = (i) => COLOR_ZH[(base[i] / 9) | 0];
  const e = SLOTS[k].e;
  return pieceOf[e].map(c).join('');
};

// 每個槽可用的動作：U 調整 + (X Un X')，預先算好每個位置會被帶到哪裡
const ACTS = {};
for (const [k, slot] of Object.entries(SLOTS)) {
  ACTS[k] = [];
  for (const [b, t] of slot.fam) {
    for (const n of [1, 2, 3]) {
      for (const u of [0, 1, 2, 3]) {
        const mv = [...(u ? [mk('U', u)] : []), mk(b, t), mk('U', n), mk(b, 4 - t)];
        const to = new Uint8Array(54);
        applyMoves(solved(), mv).forEach((from, at) => { to[from] = at; });
        ACTS[k].push({ mv, to, rl: 'RL'.includes(b), cost: mv.length + (b === 'B' ? 0.9 : b === 'F' ? 0.3 : 0) });
      }
    }
  }
}

// 對單一槽做 Dijkstra：狀態 = 角、邊的位置
function solvePair(state, target, open, rlOnly) {
  const { c, e } = SLOTS[target];
  const acts = open.flatMap((k) => ACTS[k].filter((a) => a.rl || !rlOnly)
    .map((a) => (k === target ? a : { ...a, cost: a.cost + 0.2 })));
  const start = [state.indexOf(c), state.indexOf(e)];
  const key = (a) => a[0] * 54 + a[1];
  const best = new Map([[key(start), { cost: 0, at: start, prev: null, act: null }]]);
  const queue = [best.get(key(start))];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const n = queue.shift();
    if (n.done) continue;
    n.done = true;
    if (n.at[0] === c && n.at[1] === e) {
      const out = [];
      for (let k = n; k.act; k = k.prev) out.unshift(k.act.mv);
      return { cost: n.cost, moves: out.flatMap((mv, i) => mv.map((m, j) => mk(m.base, m.turns, mv.length === 4 && j === 0 ? 0 : i + 1))) };
    }
    for (const a of acts) {
      const at = [a.to[n.at[0]], a.to[n.at[1]]];
      const k = key(at);
      const cost = n.cost + a.cost;
      const old = best.get(k);
      if (!old || cost < old.cost - 1e-9) {
        const node = { cost, at, prev: n, act: a };
        best.set(k, node);
        queue.push(node);
      }
    }
  }
  return null;
}

export function f2l(run, { rlOnly = false } = {}) {
  let best = null;
  const search = (state, open, acc, cost) => {
    if (best && cost >= best.cost) return;
    if (!open.length) { best = { cost, acc }; return; }
    const cand = open.map((k) => ({ k, ...solvePair(state, k, open, rlOnly) })).sort((a, b) => a.cost - b.cost);
    for (const s of cand.slice(0, 2)) {
      search(applyMoves(state, s.moves), open.filter((x) => x !== s.k), [...acc, s], cost + s.cost);
    }
  };
  const isDone = (k) => run.r[SLOTS[k].c] === SLOTS[k].c && run.r[SLOTS[k].e] === SLOTS[k].e;
  search(run.r, Object.keys(SLOTS).filter((k) => !isDone(k)), [], 0);
  best.acc.forEach((p, i) => {
    run.stage(`F2L 第 ${i + 1} 組`, `把${slotName(run.base, p.k)}的角塊與邊塊配成一對，放進 ${p.k} 槽。`, { focus: 'f2l' }).do(p.moves);
  });
}

// ---- 頂層查表 ----
export const cube = (algs) => algs.map((a) => ({ ...a, moves: parseAlg(a.alg) }));
const OLLM = cube(OLL);
const PLLM = cube(PLL);

// 找到「轉 U ＋ 一條公式 ＋ 轉 U」就能達成目標的最短組合
export function lookup(state, algs, goal, post = false) {
  let best = null;
  for (const u of [0, 1, 3, 2]) {
    const s0 = u ? applyMoves(state, [mk('U', u)]) : state;
    for (const a of algs) {
      const s1 = applyMoves(s0, a.moves);
      for (const v of post ? [0, 1, 3, 2] : [0]) {
        if (goal(v ? applyMoves(s1, [mk('U', v)]) : s1)) {
          const cost = a.moves.length + (u ? 1 : 0) + (v ? 1 : 0);
          if (!best || cost < best.cost) best = { u, a, v, cost };
        }
      }
    }
  }
  return best;
}

export function oll(run) {
  if (oriented(run.r)) return run;
  const f = lookup(run.r, OLLM, oriented);
  run.stage(`OLL：${f.a.id}`, '一次把頂面全部翻成同一色。', { focus: 'oll', ref: f.a.id }).u(f.u).do(f.a.moves);
  return run;
}

export function pll(run) {
  for (const u of [0, 1, 3, 2]) {
    if (llSolved(u ? applyMoves(run.r, [mk('U', u)]) : run.r)) {
      if (u) run.stage('最後對齊', '頂層已經好了，轉一下 U 就完成。').u(u);
      return run;
    }
  }
  const f = lookup(run.r, PLLM, llSolved, true);
  run.stage(`PLL：${f.a.id} perm`, '頂面顏色已對，交換位置就完成。', { focus: 'pll', ref: f.a.id }).u(f.u).do(f.a.moves).u(f.v);
  return run;
}

// 新手法：重複同一條公式直到達成
export function repeat(run, algs, goal, maxDepth) {
  const seq = algBfs(run.r, cube(algs), goal, maxDepth);
  if (!seq) throw new Error('repeat: 找不到解');
  for (const p of seq) { run.u(p.u); if (p.alg) run.do(p.alg.moves); }
  return seq;
}

export const cross = (run) => run.do(descend(run.r, CROSS, ALL));
