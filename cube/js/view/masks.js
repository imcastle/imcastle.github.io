// 重點遮罩：依「復原後的位置」決定每張貼紙要全彩 2、淡化 1 或灰色 0。
import { STICKERS, pieceOf, kindOf } from '../core/cube.js';
import { ids } from '../solve/ids.js';

const set = (names) => new Set(ids(names).flatMap((i) => pieceOf[i]));
const y = (i) => STICKERS[i].pos[1];
const x = (i) => STICKERS[i].pos[0];
const z = (i) => STICKERS[i].pos[2];
const center = (i) => kindOf[i] === 0;
const CROSS = set('DF DR DB DL');
const LSE = set('UF UB UL UR DF DB');

export const MASKS = {
  all: () => 2,
  centers: (i) => (center(i) ? 2 : 0),
  edges: (i) => (kindOf[i] === 1 ? 2 : center(i) ? 1 : 0),
  corners: (i) => (kindOf[i] === 2 ? 2 : center(i) ? 1 : 0),
  cross: (i) => (CROSS.has(i) || center(i) ? 2 : 0),
  first: (i) => (y(i) === -1 || center(i) ? 2 : 0),
  f2l: (i) => (y(i) < 1 || center(i) ? 2 : 0),
  face: (i) => (STICKERS[i].face === 'D' ? 2 : 0),
  eo: (i) => (y(i) < 1 ? 1 : STICKERS[i].face === 'U' && kindOf[i] < 2 ? 2 : 0),
  oll: (i) => (y(i) < 1 ? 1 : STICKERS[i].face === 'U' ? 2 : 0),
  pll: (i) => (y(i) < 1 ? 1 : 2),
  fb: (i) => (x(i) === -1 && y(i) < 1 ? 2 : center(i) ? 1 : 0),
  sb: (i) => (Math.abs(x(i)) === 1 && y(i) < 1 ? 2 : 0),
  cmll: (i) => (y(i) === 1 && kindOf[i] === 2 ? 2 : Math.abs(x(i)) === 1 && y(i) < 1 ? 1 : 0),
  lse: (i) => (LSE.has(i) || (center(i) && x(i) === 0) ? 2 : 1),
  b222: (i) => (x(i) < 1 && y(i) < 1 && z(i) < 1 ? 2 : 0),
  b223: (i) => (x(i) < 1 && y(i) < 1 ? 2 : 0),
};
