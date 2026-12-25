// Kociemba 兩階段演算法：找 20 步左右的短解，並用來產生隨機狀態打亂
import { PERM } from '../core/cube.js';
import { mk } from '../core/alg.js';
import { cwCycle } from './bld.js';
import { id } from './ids.js';

const C = ['UFR', 'UFL', 'ULB', 'UBR', 'DFR', 'DFL', 'DBL', 'DBR'].map((n) => cwCycle(id(n)));
const E = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'].map((n) => cwCycle(id(n)));

export function toCubie(s) {
  const cp = []; const co = []; const ep = []; const eo = [];
  C.forEach((c, i) => {
    const k = c.findIndex((p) => C.some((h) => h[0] === s[p]));
    co[i] = k;
    cp[i] = C.findIndex((h) => h[0] === s[c[k]]);
  });
  E.forEach((e, i) => {
    const k = E.some((h) => h[0] === s[e[0]]) ? 0 : 1;
    eo[i] = k;
    ep[i] = E.findIndex((h) => h[0] === s[e[k]]);
  });
  return { cp, co, ep, eo };
}

export function fromCubie({ cp, co, ep, eo }) {
  const s = Uint8Array.from({ length: 54 }, (_, i) => i);
  C.forEach((c, i) => { for (let k = 0; k < 3; k++) s[c[(co[i] + k) % 3]] = C[cp[i]][k]; });
  E.forEach((e, i) => { for (let k = 0; k < 2; k++) s[e[(eo[i] + k) % 2]] = E[ep[i]][k]; });
  return s;
}

const FACE = ['U', 'R', 'F', 'D', 'L', 'B'];
const MV = FACE.map((f) => toCubie(PERM[f][1]));
const mult = (a, b) => ({ // 先 a 後 b
  cp: b.cp.map((k) => a.cp[k]), co: b.cp.map((k, i) => (a.co[k] + b.co[i]) % 3),
  ep: b.ep.map((k) => a.ep[k]), eo: b.ep.map((k, i) => (a.eo[k] + b.eo[i]) % 2),
});

const rank = (p) => { let r = 0; for (let i = 0; i < p.length; i++) { let n = 0; for (let j = i + 1; j < p.length; j++) if (p[j] < p[i]) n++; r = r * (p.length - i) + n; } return r; };
const unrank = (r, n) => { const d = []; for (let i = n - 1; i >= 0; i--) { d[i] = r % (n - i); r = (r / (n - i)) | 0; } const a = Array.from({ length: n }, (_, i) => i); return d.map((k) => a.splice(k, 1)[0]); };
const CNK = Array.from({ length: 13 }, (_, n) => Array.from({ length: 5 }, (__, k) => { let v = 1; for (let i = 0; i < k; i++) v = (v * (n - i)) / (i + 1); return Math.round(v); }));
// 0 代表四個中層邊都在 FR FL BL BR
const sliceOf = (ep) => { let r = 0; let k = 4; for (let i = 0; i < 12; i++) if (ep[i] >= 8) r += CNK[11 - i][k--]; return r; };
const sliceTo = (r) => { const ep = Array(12).fill(-1); let k = 4; for (let i = 0; i < 12; i++) { if (k && r >= CNK[11 - i][k]) { r -= CNK[11 - i][k--]; ep[i] = 11 - k; } } let o = 0; return ep.map((v) => (v < 0 ? o++ : v)); };
const base3 = (co) => co.slice(0, 7).reduce((a, v) => a * 3 + v, 0);
const base2 = (eo) => eo.slice(0, 11).reduce((a, v) => a * 2 + v, 0);
const digits = (r, b, n) => { const d = []; let s = 0; for (let i = n - 2; i >= 0; i--) { d[i] = r % b; s += d[i]; r = (r / b) | 0; } d[n - 1] = (b - (s % b)) % b; return d; };
const ID = { cp: [0, 1, 2, 3, 4, 5, 6, 7], co: Array(8).fill(0), ep: Array.from({ length: 12 }, (_, i) => i), eo: Array(12).fill(0) };

let T = null;
const P2 = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16]; // U* D* R2 F2 L2 B2（編號 = 面*3 + 次數-1）
function init() {
  if (T) return T;
  const build = (n, dec, enc, list) => {
    const t = new Uint16Array(n * 18);
    for (let i = 0; i < n; i++) {
      const c0 = dec(i);
      for (let f = 0; f < 6; f++) {
        let c = c0;
        for (let k = 0; k < 3; k++) { c = mult(c, MV[f]); const m = f * 3 + k; if (!list || list.includes(m)) t[i * 18 + m] = enc(c); }
      }
    }
    return t;
  };
  const twist = build(2187, (i) => ({ ...ID, co: digits(i, 3, 8) }), (c) => base3(c.co));
  const flip = build(2048, (i) => ({ ...ID, eo: digits(i, 2, 12) }), (c) => base2(c.eo));
  const slice = build(495, (i) => ({ ...ID, ep: sliceTo(i) }), (c) => sliceOf(c.ep));
  const cp = build(40320, (i) => ({ ...ID, cp: unrank(i, 8) }), (c) => rank(c.cp), P2);
  const ep = build(40320, (i) => ({ ...ID, ep: [...unrank(i, 8), 8, 9, 10, 11] }), (c) => rank(c.ep.slice(0, 8)), P2);
  const sp = build(24, (i) => ({ ...ID, ep: [0, 1, 2, 3, 4, 5, 6, 7, ...unrank(i, 4).map((v) => v + 8)] }), (c) => rank(c.ep.slice(8).map((v) => v - 8)), P2);
  const prune = (a, na, b, nb, s0b, list) => {
    const d = new Uint8Array(na * nb).fill(255);
    d[s0b] = 0;
    let fr = [s0b];
    for (let l = 1; fr.length; l++) {
      const nx = [];
      for (const v of fr) {
        const x = (v / nb) | 0; const y = v % nb;
        for (const m of list) { const t = a[x * 18 + m] * nb + b[y * 18 + m]; if (d[t] === 255) { d[t] = l; nx.push(t); } }
      }
      fr = nx;
    }
    return d;
  };
  const allM = Array.from({ length: 18 }, (_, i) => i);
  T = {
    twist, flip, slice, cp, ep, sp,
    pt: prune(twist, 2187, slice, 495, 0, allM), pf: prune(flip, 2048, slice, 495, 0, allM),
    pc: prune(cp, 40320, sp, 24, 0, P2), pe: prune(ep, 40320, sp, 24, 0, P2),
  };
  return T;
}

export function kociemba(state, { limit = 22, ms = 400 } = {}) {
  const t = init();
  const c0 = toCubie(state);
  const t0 = Date.now();
  const path = [];
  let best = null;
  let max = limit;
  let nodes = 0;
  const bad = (m, last) => last >= 0 && (((m / 3) | 0) === ((last / 3) | 0) || (((m / 3) | 0) % 3 === ((last / 3) | 0) % 3 && m < last));

  const phase2 = (cp, ep, sp, left, last) => {
    if (Math.max(t.pc[cp * 24 + sp], t.pe[ep * 24 + sp]) > left) return false;
    if (cp === 0 && ep === 0 && sp === 0) return true;
    for (const m of P2) {
      if (bad(m, last)) continue;
      path.push(m);
      if (phase2(t.cp[cp * 18 + m], t.ep[ep * 18 + m], t.sp[sp * 18 + m], left - 1, m)) return true;
      path.pop();
    }
    return false;
  };
  const phase1 = (tw, fl, sl, left, last) => {
    if (best && Date.now() - t0 > ms && (++nodes & 255) === 0) return true;
    if (Math.max(t.pt[tw * 495 + sl], t.pf[fl * 495 + sl]) > left) return false;
    if (left === 0) {
      const c = path.reduce((a, m) => { for (let k = 0; k <= m % 3; k++) a = mult(a, MV[(m / 3) | 0]); return a; }, c0);
      const cp = rank(c.cp); const ep = rank(c.ep.slice(0, 8)); const sp = rank(c.ep.slice(8).map((v) => v - 8));
      const n1 = path.length;
      const lo = Math.max(t.pc[cp * 24 + sp], t.pe[ep * 24 + sp]);
      for (let d = lo; d <= Math.min(10, max - n1); d++) {
        if (phase2(cp, ep, sp, d, last)) { best = path.slice(); max = best.length - 1; path.length = n1; break; }
      }
      return best && Date.now() - t0 > ms;
    }
    for (let m = 0; m < 18; m++) {
      if (bad(m, last)) continue;
      path.push(m);
      if (phase1(t.twist[tw * 18 + m], t.flip[fl * 18 + m], t.slice[sl * 18 + m], left - 1, m)) return true;
      path.pop();
    }
    return false;
  };
  for (let d = 0; d <= Math.min(max, 20); d++) {
    path.length = 0;
    if (phase1(base3(c0.co), base2(c0.eo), sliceOf(c0.ep), d, -1)) break;
  }
  return best && best.map((m) => mk(FACE[(m / 3) | 0], (m % 3) + 1));
}

const shuffle = (n, rnd) => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const parity = (p) => { let v = 0; for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) v ^= 1; return v; };

// 均勻隨機的合法狀態
export function randomState(rnd = Math.random) {
  const cp = shuffle(8, rnd);
  const ep = shuffle(12, rnd);
  if (parity(cp) !== parity(ep)) [ep[0], ep[1]] = [ep[1], ep[0]];
  const co = digits(Math.floor(rnd() * 2187), 3, 8);
  const eo = digits(Math.floor(rnd() * 2048), 2, 12);
  return fromCubie({ cp, co, ep, eo });
}
export { C as CORNER_SLOTS, E as EDGE_SLOTS };
