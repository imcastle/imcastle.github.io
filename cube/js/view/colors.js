// 六色與狀態顏色（順序：U 白、R 紅、F 綠、D 黃、L 橙、B 藍）
export const HEX = ['#f6f5f2', '#d81e34', '#06a04b', '#ffd60a', '#ff7a12', '#1257d6'];
export const OFF = '#6a6067';
export const BODY = '#17131a';
export const SOFT = HEX.map((h) => mix(h, OFF, 0.72));

export function mix(a, b, t) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a); const y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
