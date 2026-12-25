// 方塊核心：以 54 個貼紙的排列表示 3×3；2×2 只使用其中 8 個角塊的貼紙。
// 貼紙編號沿用 Kociemba 順序：U 0-8、R 9-17、F 18-26、D 27-35、L 36-44、B 45-53。
// state[位置] = 目前在該位置的貼紙原本的編號，因此可以追蹤每一塊的身分。

export const FACES = ['U', 'R', 'F', 'D', 'L', 'B'];

// 每一面：法向量、左上角座標、往右一格、往下一格
const FACE_GEO = {
  U: { n: [0, 1, 0], o: [-1, 1, -1], r: [1, 0, 0], d: [0, 0, 1] },
  R: { n: [1, 0, 0], o: [1, 1, 1], r: [0, 0, -1], d: [0, -1, 0] },
  F: { n: [0, 0, 1], o: [-1, 1, 1], r: [1, 0, 0], d: [0, -1, 0] },
  D: { n: [0, -1, 0], o: [-1, -1, 1], r: [1, 0, 0], d: [0, 0, -1] },
  L: { n: [-1, 0, 0], o: [-1, 1, -1], r: [0, 0, 1], d: [0, -1, 0] },
  B: { n: [0, 0, -1], o: [1, 1, -1], r: [-1, 0, 0], d: [0, -1, 0] },
};

// STICKERS[i] = { pos:[x,y,z], n:[x,y,z], face }
export const STICKERS = [];
for (const f of FACES) {
  const g = FACE_GEO[f];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      STICKERS.push({
        face: f,
        n: g.n,
        pos: [0, 1, 2].map((k) => g.o[k] + g.r[k] * col + g.d[k] * row),
      });
    }
  }
}

const keyOf = (pos, n) => pos.join() + '|' + n.join();
const INDEX = new Map(STICKERS.map((s, i) => [keyOf(s.pos, s.n), i]));
export const stickerAt = (pos, n) => INDEX.get(keyOf(pos, n));

// 種類：0 中心、1 邊、2 角
export const kindOf = STICKERS.map((s) => s.pos.filter((v) => v !== 0).length - 1);
export const isCorner = (i) => kindOf[i] === 2;
export const isEdge = (i) => kindOf[i] === 1;

// 同一塊方塊上的所有貼紙
export const pieceOf = STICKERS.map((s) =>
  STICKERS.map((t, j) => j).filter((j) => STICKERS[j].pos.join() === s.pos.join()));

// 轉動定義：軸、層、方向（-1 表示沿正軸看為順時針）
export const MOVE_DEF = {
  R: [0, [1], -1], L: [0, [-1], 1], M: [0, [0], 1], r: [0, [0, 1], -1], l: [0, [-1, 0], 1], x: [0, [-1, 0, 1], -1],
  U: [1, [1], -1], D: [1, [-1], 1], E: [1, [0], 1], u: [1, [0, 1], -1], d: [1, [-1, 0], 1], y: [1, [-1, 0, 1], -1],
  F: [2, [1], -1], B: [2, [-1], 1], S: [2, [0], -1], f: [2, [0, 1], -1], b: [2, [-1, 0], 1], z: [2, [-1, 0, 1], -1],
};

export function rotVec(v, axis, dir) {
  const [x, y, z] = v;
  if (axis === 0) return dir > 0 ? [x, -z, y] : [x, z, -y];
  if (axis === 1) return dir > 0 ? [z, y, -x] : [-z, y, x];
  return dir > 0 ? [-y, x, z] : [y, -x, z];
}

// PERM[base][turns] : 長度 54，from[dest] = src
export const PERM = {};
for (const [base, [axis, layers, dir]] of Object.entries(MOVE_DEF)) {
  const one = new Uint8Array(54);
  STICKERS.forEach((s, i) => {
    if (!layers.includes(s.pos[axis])) { one[i] = i; return; }
    const fix = (v) => rotVec(v, axis, dir).map((k) => k + 0);
    one[stickerAt(fix(s.pos), fix(s.n))] = i;
  });
  const two = one.map((_, i) => one[one[i]]);
  const three = one.map((_, i) => two[one[i]]);
  PERM[base] = [null, one, two, three];
}

export const solved = () => Uint8Array.from({ length: 54 }, (_, i) => i);

export function applyMove(state, m) {
  const p = PERM[m.base][m.turns];
  const out = new Uint8Array(54);
  for (let i = 0; i < 54; i++) out[i] = state[p[i]];
  return out;
}

export const applyMoves = (state, moves) => moves.reduce(applyMove, state);

// 24 種整顆方塊的轉向
export const ROTATIONS = [];
for (const a of ['', 'x', 'x2', "x'", 'z', "z'"]) {
  for (const b of ['', 'y', 'y2', "y'"]) ROTATIONS.push([a, b].filter(Boolean).join(' '));
}

export const colorOf = (id) => (id / 9) | 0;

// 用貼紙所在位置判斷是否復原（容許整顆轉向）
export function isSolved(state, size = 3) {
  for (let f = 0; f < 6; f++) {
    let c = -1;
    for (let k = 0; k < 9; k++) {
      const i = f * 9 + k;
      if (size === 2 && !isCorner(i)) continue;
      const v = colorOf(state[i]);
      if (c < 0) c = v; else if (c !== v) return false;
    }
  }
  return true;
}

// 把「以 base 為復原狀態」的 state 改寫成標準編號（base 會變成單位排列）
export function relabel(state, base) {
  const inv = new Uint8Array(54);
  base.forEach((id, pos) => { inv[id] = pos; });
  return state.map((id) => inv[id]);
}
