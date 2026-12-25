// 公式解析：支援 R U' R2、寬轉 r / Rw、M E S、x y z、括號重複 (R U R' U')3、
// 交換子 [A, B] = A B A' B' 與共軛 [S: A] = S A S'。
import { PERM, solved, applyMoves, ROTATIONS } from './cube.js';

const SUFFIX = ['', '', '2', "'"];
export const mk = (base, turns, g = 0) => ({ base, turns, g });
export const moveStr = (m) => m.base + SUFFIX[m.turns];
export const algStr = (moves) => moves.map(moveStr).join(' ');
export const invertMoves = (moves) => [...moves].reverse().map((m) => mk(m.base, 4 - m.turns, m.g));

export class AlgError extends Error {}

export function parseAlg(text) {
  if (Array.isArray(text)) return text;
  const s = String(text || '')
    .replace(/[’‘`´′]/g, "'").replace(/[（]/g, '(').replace(/[）]/g, ')').replace(/[，]/g, ',').replace(/[：]/g, ':');
  let i = 0;
  let group = 0;
  const skip = () => { while (i < s.length && /[\s.]/.test(s[i])) i++; };
  const count = () => {
    const m = /^\s*[x×*]?\s*(\d+)(?![\w'])/.exec(s.slice(i));
    if (!m || !/^[x×*]?\d/.test(s.slice(i).trimStart())) return 1;
    i += m[0].length;
    return +m[1];
  };
  function seq(stop, g) {
    let out = [];
    for (;;) {
      skip();
      if (i >= s.length) {
        if (stop) throw new AlgError('括號沒有成對');
        return out;
      }
      const c = s[i];
      if (stop && stop.includes(c)) return out;
      if (c === '(') {
        i++;
        const inner = seq(')', ++group);
        i++;
        const n = s[i] === "'" ? (i++, -1) : count();
        if (n === -1) out = out.concat(invertMoves(inner));
        else {
          for (let k = 0; k < n; k++) {
            const gg = k ? ++group : 0;
            out = out.concat(k ? inner.map((m) => mk(m.base, m.turns, gg)) : inner);
          }
        }
      } else if (c === '[') {
        i++;
        const a = seq(',:', ++group);
        const op = s[i++];
        const b = seq(']', ++group);
        i++;
        const re = (ms) => { const gg = ++group; return ms.map((m) => mk(m.base, m.turns, gg)); };
        const whole = op === ',' ? [...a, ...b, ...re(invertMoves(a)), ...re(invertMoves(b))]
          : [...a, ...b, ...re(invertMoves(a))];
        for (let n = count(); n > 0; n--) out = out.concat(whole);
      } else {
        const m = /^([URFDLB]w?|[urfdlbMESxyzmes])(2'|'2|2|3|'|)/.exec(s.slice(i));
        if (!m) throw new AlgError(`看不懂「${s.slice(i, i + 4).trim()}」`);
        i += m[0].length;
        let base = m[1];
        if (base[1] === 'w') base = base[0].toLowerCase();
        if ('mes'.includes(base)) base = base.toUpperCase();
        out.push(mk(base, m[2].includes('2') ? 2 : m[2] === "'" || m[2] === '3' ? 3 : 1, g));
      }
    }
  }
  return seq('', 0);
}

// 合併相鄰的同面轉動
export function simplify(moves) {
  const out = [];
  for (const m of moves) {
    const last = out[out.length - 1];
    if (last && last.base === m.base) {
      const t = (last.turns + m.turns) % 4;
      out.pop();
      if (t) out.push(mk(m.base, t, last.g));
    } else out.push(m);
  }
  return out.length < moves.length ? simplify(out) : out;
}

// 左右鏡像：R↔L，方向相反
const MIRROR = { R: 'L', L: 'R', r: 'l', l: 'r' };
export const mirrorLR = (moves) => moves.map((m) => {
  const base = MIRROR[m.base] || m.base;
  const keep = m.base === 'M' || m.base === 'x';
  return mk(base, keep ? m.turns : 4 - m.turns, m.g);
});

export const countHTM = (moves) => moves.filter((m) => !'xyz'.includes(m.base))
  .reduce((n, m) => n + ('MES'.includes(m.base) ? 2 : 1), 0);
export const countSTM = (moves) => moves.filter((m) => !'xyz'.includes(m.base)).length;

// 公式做完後整顆方塊轉了多少（以中心塊判斷）
export function netRotation(moves) {
  const s = applyMoves(solved(), moves);
  for (const r of ROTATIONS) {
    const t = applyMoves(solved(), parseAlg(r));
    if ([4, 13, 22].every((c) => t[c] === s[c])) return r;
  }
  return '';
}

export const doAlg = (state, text) => applyMoves(state, parseAlg(text));
export { PERM };
