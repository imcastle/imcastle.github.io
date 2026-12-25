// 通用搜尋：追蹤指定貼紙的位置，用反向 BFS 建剪枝表，再做 IDA* 或直接沿表下降。
import { PERM, kindOf, applyMoves } from '../core/cube.js';
import { mk } from '../core/alg.js';

const COMP = new Uint8Array(54); // 位置 → 該種類中的序號（邊 0-23、角 0-23、中心 0-5）
const LIST = [[], [], []];
for (let i = 0; i < 54; i++) { COMP[i] = LIST[kindOf[i]].length; LIST[kindOf[i]].push(i); }
const RADIX = [6, 24, 24];

const moveCache = new Map();
export function moveSet(spec) {
  if (moveCache.has(spec)) return moveCache.get(spec);
  const out = [];
  for (const tok of spec.split(' ')) {
    const base = tok[0];
    for (const turns of tok.endsWith('2') ? [2] : [1, 2, 3]) {
      const from = PERM[base][turns];
      const to = new Uint8Array(54);
      for (let d = 0; d < 54; d++) to[from[d]] = d;
      out.push({ base, turns, to });
    }
  }
  out.spec = spec;
  moveCache.set(spec, out);
  return out;
}

const encode = (locs, ids) => {
  let e = 0;
  for (let i = 0; i < ids.length; i++) e = e * RADIX[kindOf[ids[i]]] + COMP[locs[i]];
  return e;
};

const tables = new Map();
// 從復原狀態出發的距離表
export function table(ids, spec) {
  const key = ids.join() + '/' + spec;
  if (tables.has(key)) return tables.get(key);
  const moves = moveSet(spec);
  const n = ids.length;
  const size = ids.reduce((a, i) => a * RADIX[kindOf[i]], 1);
  const dist = new Uint8Array(size).fill(255);
  const start = Uint8Array.from(ids);
  dist[encode(start, ids)] = 0;
  let frontier = [start];
  for (let d = 1; frontier.length; d++) {
    const next = [];
    for (const locs of frontier) {
      for (const m of moves) {
        const t = new Uint8Array(n);
        for (let i = 0; i < n; i++) t[i] = m.to[locs[i]];
        const e = encode(t, ids);
        if (dist[e] === 255) { dist[e] = d; next.push(t); }
      }
    }
    frontier = next;
  }
  const res = { ids, dist };
  tables.set(key, res);
  return res;
}

export const locate = (state, ids) => {
  const where = new Uint8Array(54);
  state.forEach((id, pos) => { where[id] = pos; });
  return Uint8Array.from(ids, (id) => where[id]);
};

const OPP = { U: 'D', D: 'U', R: 'L', L: 'R', F: 'B', B: 'F' };
const redundant = (m, last) => last && (m.base === last || (OPP[m.base] === last && m.base < last));

export const distance = (state, ids, spec) => {
  const t = table(ids, spec);
  return t.dist[encode(locate(state, ids), ids)];
};

// 追蹤的貼紙全在同一張表裡時：直接沿最短路下降
export function descend(state, ids, spec) {
  const t = table(ids, spec);
  let locs = locate(state, ids);
  let d = t.dist[encode(locs, ids)];
  if (d === 255) return null;
  const out = [];
  while (d > 0) {
    for (const m of moveSet(spec)) {
      const nx = locs.map((p) => m.to[p]);
      if (t.dist[encode(nx, ids)] === d - 1) { out.push(mk(m.base, m.turns)); locs = nx; d--; break; }
    }
  }
  return out;
}

// IDA*：goalIds 全部回家；heur 為多組貼紙子集（各自建表取最大值）
export function ida(state, goalIds, spec, heur, max = 20) {
  const moves = moveSet(spec);
  const tabs = heur.map((ids) => {
    const t = table(ids, spec);
    return { dist: t.dist, idx: ids.map((i) => goalIds.indexOf(i)), rad: ids.map((i) => RADIX[kindOf[i]]) };
  });
  const h = (locs) => {
    let best = 0;
    for (const t of tabs) {
      let e = 0;
      for (let i = 0; i < t.idx.length; i++) e = e * t.rad[i] + COMP[locs[t.idx[i]]];
      if (t.dist[e] > best) best = t.dist[e];
    }
    return best;
  };
  const start = locate(state, goalIds);
  const path = [];
  const n = goalIds.length;
  const dfs = (locs, left, last) => {
    const hv = h(locs);
    if (hv > left) return false;
    if (hv === 0 && locs.every((p, i) => p === goalIds[i])) return true;
    if (!left) return false;
    for (const m of moves) {
      if (redundant(m, last)) continue;
      const nx = new Uint8Array(n);
      for (let i = 0; i < n; i++) nx[i] = m.to[locs[i]];
      path.push(m);
      if (dfs(nx, left - 1, m.base)) return true;
      path.pop();
    }
    return false;
  };
  for (let d = h(start); d <= max; d++) if (dfs(start, d, '')) return path.map((m) => mk(m.base, m.turns));
  return null;
}

// 小範圍逐層加深搜尋，用任意條件判斷完成
export function iddfs(state, spec, goal, max) {
  const moves = moveSet(spec);
  const path = [];
  const dfs = (s, left, last) => {
    if (left === 0) return goal(s);
    for (const m of moves) {
      if (redundant(m, last)) continue;
      const p = PERM[m.base][m.turns];
      const nx = new Uint8Array(54);
      for (let i = 0; i < 54; i++) nx[i] = s[p[i]];
      path.push(m);
      if (dfs(nx, left - 1, m.base)) return true;
      path.pop();
    }
    return false;
  };
  for (let d = 0; d <= max; d++) if (dfs(state, d, '')) return path.map((m) => mk(m.base, m.turns));
  return null;
}

// 公式組合搜尋：每一步 = 先轉 U，再做一條公式
export function algBfs(state, algs, goal, maxDepth) {
  const pre = [0, 1, 3, 2];
  let layer = [{ s: state, seq: [] }];
  const finish = (n) => {
    for (const u of pre) {
      const s = u ? applyMoves(n.s, [mk('U', u)]) : n.s;
      if (goal(s)) return [...n.seq, ...(u ? [{ u, alg: null }] : [])];
    }
    return null;
  };
  for (let d = 0; d <= maxDepth; d++) {
    for (const n of layer) { const f = finish(n); if (f) return f; }
    const next = [];
    for (const n of layer) {
      for (const u of pre) {
        const s0 = u ? applyMoves(n.s, [mk('U', u)]) : n.s;
        for (const a of algs) next.push({ s: applyMoves(s0, a.moves), seq: [...n.seq, { u, alg: a }] });
      }
    }
    layer = next;
  }
  return null;
}
