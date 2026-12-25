// 解題過程記錄器：處理整顆轉向後的相對座標，並累積每個階段的轉動。
import { solved, applyMoves, relabel, ROTATIONS, pieceOf } from '../core/cube.js';
import { parseAlg, mk } from '../core/alg.js';
import { id } from './ids.js';

export class Run {
  constructor(state, base = solved()) {
    this.s = state;
    this.base = base;
    this.stages = [];
    this.merge = true;
    this.sync();
  }

  sync() { this.r = relabel(this.s, this.base); }

  // 開始新階段；focus 供 3D 畫面標示重點
  stage(title, note = '', extra = {}) {
    this.cur = { title, note, moves: [], base: this.base, ...extra };
    this.stages.push(this.cur);
    return this;
  }

  // 執行轉動；若含整顆轉向則同步改變「復原基準」
  do(algOrMoves) {
    const moves = parseAlg(algOrMoves);
    for (const m of moves) {
      this.s = applyMoves(this.s, [m]);
      if ('xyz'.includes(m.base)) this.cur.base = this.base = applyMoves(this.base, [m]);
      const last = this.cur.moves[this.cur.moves.length - 1];
      if (this.merge && last && last.base === m.base) { // 合併連續的同面轉動
        this.cur.moves.pop();
        const t = (last.turns + m.turns) % 4;
        if (t) this.cur.moves.push(mk(m.base, t, m.g));
      } else this.cur.moves.push(m);
    }
    this.sync();
    return this;
  }

  u(turns) { if (turns % 4) this.do([mk('U', turns % 4)]); return this; }

  drop() { this.stages = this.stages.filter((x) => x.moves.length || x.keep); return this; }
}

// 2×2 沒有中心塊：以左後下角塊決定座標系
export function base2x2(state) {
  const spots = pieceOf[id('DBL')];
  for (const r of ROTATIONS) {
    const b = applyMoves(solved(), parseAlg(r));
    if (spots.every((p) => b[p] === state[p])) return b;
  }
  throw new Error('角塊狀態不合法');
}
