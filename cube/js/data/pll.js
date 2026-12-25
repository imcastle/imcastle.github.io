// PLL：頂層歸位 21 種。tl = 二步 PLL。
const P = (id, group, alg, note, extra = {}) => ({ id, group, alg, note, ...extra });

export const PLL_GROUPS = [
  ['edge', '只換邊塊', '四個角都對了，每一面都有車頭燈。'],
  ['adj', '換相鄰的角', '只有一面有車頭燈（兩角同色）。'],
  ['diag', '換對角的角', '四面都沒有車頭燈。'],
  ['g', 'G 系列', '一面有車頭燈，角與邊各做三循環；最難辨認，留到最後。'],
];

export const PLL = [
  P('Ua', 'edge', "R U' (R U R U) R U' R' U' R2", '三個邊塊逆時針輪換。完成的那一面朝後。', { tl: 1, alt: "M2 U M U2 M' U M2" }),
  P('Ub', 'edge', "R2 U (R U R' U') R' U' R' U R'", '三個邊塊順時針輪換。完成的那一面朝後。', { tl: 1, alt: "M2 U' M U2 M' U' M2" }),
  P('H', 'edge', "M2 U M2 U2 M2 U M2", '兩組對面的邊塊互換。', { tl: 1 }),
  P('Z', 'edge', "M' U M2 U M2 U M' U2 M2", '兩組相鄰的邊塊互換。', { tl: 1 }),
  P('T', 'adj', "(R U R' U') R' F R2 U' R' U' (R U R' F')", '車頭燈在左。最常用的 PLL，盲解也會用到。', { tl: 1 }),
  P('Ja', 'adj', "R' U L' U2 R U' R' U2 R L", '一整排朝前。'),
  P('Jb', 'adj', "(R U R' F') (R U R' U') R' F R2 U' R'", '一整排在左。把 T perm 最後四步搬到最前面。'),
  P('F', 'adj', "R' U' F' (R U R' U') R' F R2 U' R' U' (R U R' U) R", '一整排在左，右邊沒有相鄰色塊。'),
  P('Aa', 'adj', "x (R' U R') D2 (R U' R') D2 R2 x'", '三個角輪換，邊塊全對。車頭燈在後。'),
  P('Ab', 'adj', "x R2 D2 (R U R') D2 (R U' R) x'", '三個角反方向輪換，車頭燈在右。'),
  P('Ra', 'adj', "R U' R' U' (R U R D) (R' U' R D') R' U2 R'", '車頭燈在左。盲解的奇偶公式也是它。'),
  P('Rb', 'adj', "R2 F (R U R U' R') F' R U2 R' U2 R", '車頭燈在左，和 Ra 互為鏡像類型。'),
  P('Y', 'diag', "F (R U' R' U') (R U R' F') (R U R' U') (R' F R F')", '對角互換最好用的一條。', { tl: 1 }),
  P('V', 'diag', "R' U R' U' R D' R' D R' U D' R2 U' R2 D R2", '左前方有一個 2×2 小塊。'),
  P('Na', 'diag', "(R U R' U) (R U R' F') (R U R' U') R' F R2 U' R' U2 R U' R'", '中間包著一條 Jb。'),
  P('Nb', 'diag', "R' U R U' R' F' U' F R U R' F R' F' R U' R", 'Na 的鏡像。'),
  P('E', 'diag', "x' (R U' R' D) (R U R' D') (R U R' D) (R U' R' D') x", '四個角兩兩互換，邊塊全對。'),
  P('Ga', 'g', "R2 U (R' U R' U' R U') R2 (D U' R' U) R D'", '車頭燈在左。R2 U 開頭。'),
  P('Gb', 'g', "(R' U' R U) D' R2 U (R' U R U' R U') R2 D", 'Ga 的反向。'),
  P('Gc', 'g', "R2 U' (R U' R U R' U) R2 (D' U R U') R' D", '車頭燈在左。R2 U\u2032 開頭。'),
  P('Gd', 'g', "(R U R' U') D R2 U' (R U' R' U R' U) R2 D'", 'Gc 的反向。'),
];
