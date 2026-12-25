// 解題器入口：在 Web Worker 或主執行緒都可直接呼叫
import { applyMoves, isSolved, ROTATIONS } from '../core/cube.js';
import { invertMoves, algStr, parseAlg } from '../core/alg.js';
import { lbl, cfop, roux, zz, petrus } from './methods3.js';
import { lbl2, cll, ortega, optimal2, random2, optimal2Moves } from './methods2.js';
import { blind } from './bld.js';
import { kociemba, randomState } from './twophase.js';
import { Run } from './run.js';

function shortest(state) {
  const run = new Run(state);
  run.stage('電腦短解', 'Kociemba 兩階段演算法。人腦無法即時想出，但可以拿來救回任何方塊。').do(kociemba(state));
  return run.drop();
}

export const METHODS = {
  3: {
    lbl: ['層先法（新手）', lbl], cfop: ['CFOP', cfop], roux: ['Roux 橋式', roux], zz: ['ZZ', zz], petrus: ['Petrus', petrus],
    op: ['盲解：Old Pochmann', (s) => blind(s, { edges: 'op' })], m2: ['盲解：M2／OP', (s) => blind(s, { edges: 'm2' })],
    short: ['電腦短解', shortest],
  },
  2: {
    lbl: ['層先法（新手）', lbl2], ortega: ['Ortega', ortega], cll: ['CLL', cll],
    op: ['盲解：Old Pochmann', (s) => blind(s, { size: 2 })], short: ['最少步解', optimal2],
  },
};

export function solve({ size, state, method }) {
  const input = Uint8Array.from(state);
  if (isSolved(input, size)) return { stages: [], memo: null, solved: true };
  let s = input;
  const pre = [];
  if (size === 3) { // 打亂含整顆轉向或寬轉時，先把中心塊轉回標準位置
    const home = (t) => [4, 13, 22].every((c) => t[c] === c);
    const r = ROTATIONS.find((x) => home(applyMoves(input, parseAlg(x))));
    if (r) {
      const moves = parseAlg(r);
      s = applyMoves(input, moves);
      pre.push({ title: '轉回標準握法', note: '白色中心朝上、綠色中心朝前。', moves });
    }
  }
  const run = METHODS[size][method][1](s);
  const stages = [...pre, ...run.stages];
  if (!isSolved(applyMoves(input, stages.flatMap((x) => x.moves)), size)) throw new Error('解題結果驗證失敗');
  return { stages, memo: run.memo || null };
}

// 官方式隨機狀態打亂
export function scramble({ size }) {
  for (;;) {
    const moves = size === 2 ? invertMoves(optimal2Moves(random2())) : invertMoves(kociemba(randomState(), { ms: 60 }));
    if (moves.length >= (size === 2 ? 4 : 12)) return algStr(moves);
  }
}
