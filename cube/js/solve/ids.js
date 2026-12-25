// 常用方塊的貼紙編號（以名稱第一個字母那一面的貼紙代表整塊）
import { FACES, STICKERS, pieceOf } from '../core/cube.js';

const byName = new Map();
STICKERS.forEach((s, i) => {
  const others = pieceOf[i].filter((j) => j !== i).map((j) => STICKERS[j].face);
  if (others.length === 0) byName.set(s.face, i);
  if (others.length === 1) byName.set(s.face + others[0], i);
  if (others.length === 2) {
    byName.set(s.face + others[0] + others[1], i);
    byName.set(s.face + others[1] + others[0], i);
  }
});

export const id = (name) => {
  if (!byName.has(name)) throw new Error('no sticker ' + name);
  return byName.get(name);
};
export const ids = (names) => names.split(' ').map(id);

export const FACE_ZH = { U: '上', R: '右', F: '前', D: '下', L: '左', B: '後' };
export const COLOR_ZH = ['白', '紅', '綠', '黃', '橙', '藍'];
export const nameOf = (i) => {
  const s = STICKERS[i];
  return s.face + pieceOf[i].filter((j) => j !== i).map((j) => STICKERS[j].face)
    .sort((a, b) => FACES.indexOf(a) - FACES.indexOf(b)).join('');
};
