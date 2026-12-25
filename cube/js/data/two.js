// 2×2 公式：CLL（40 種）＋ Ortega（OLL 7＋PBL 5）
const C = (id, group, alg) => ({ id, group, alg });

export const CLL_GROUPS = [
  ['sune', '小魚 Sune', '一個黃色朝上，其餘三個順著同一方向。'],
  ['anti', '反小魚 Anti-Sune', '一個黃色朝上，方向和小魚相反。'],
  ['t', 'T 形', '兩個相鄰黃色朝上，另外兩個一前一後。'],
  ['u', 'U 形', '兩個相鄰黃色朝上，另外兩個同一面，像車頭燈。'],
  ['l', 'L 形', '兩個黃色在對角。'],
  ['pi', 'Pi 形', '沒有黃色朝上，一側有車頭燈。'],
  ['h', 'H 形', '沒有黃色朝上，前後（或左右）兩兩相對。'],
];

export const CLL = [
  C('Sune 1', 'sune', "R U R' U R U2 R'"),
  C('Sune 2', 'sune', "(F R' F' R) U2 (R U2 R')"),
  C('Sune 3', 'sune', "R' F2 R U2 R U' R' F"),
  C('Sune 4', 'sune', "(R U' R') (F R' F' R)"),
  C('Sune 5', 'sune', "(R U R' U') (R' F R F') (R U R' U R U2 R')"),
  C('Sune 6', 'sune', "R U R' U (R' F R F') R U2 R'"),
  C('Anti 1', 'anti', "R U2 R' U' R U' R'"),
  C('Anti 2', 'anti', "(R U2 R') U2 (R' F R F')"),
  C('Anti 3', 'anti', "F' R U R' U2 R' F2 R"),
  C('Anti 4', 'anti', "F R F' U R U' R U R' U R'"),
  C('Anti 5', 'anti', "(R' F R F') (R U R')"),
  C('Anti 6', 'anti', "R U2 R' (F R' F' R) U' R U' R'"),
  C('T 1', 't', "(R U R' U') (R' F R F')"),
  C('T 2', 't', "R' U R U2 R2 F R F' R"),
  C('T 3', 't', "(F R F' R) (U R' U' R')"),
  C('T 4', 't', "R U' R U' R U R' U R' U R'"),
  C('T 5', 't', "R' U' R' U (R' F R F') R U' R2"),
  C('T 6', 't', "F (R U R' U') (R U' R' U') (R U R') F'"),
  C('U 1', 'u', "F (R U R' U') F'"),
  C('U 2', 'u', "R' U (R' F R F') R U2 R' U R"),
  C('U 3', 'u', "R U' R U' R U' R' U R' U R'"),
  C('U 4', 'u', "F R U R' U2 F' R U' R' F"),
  C('U 5', 'u', "R' F U' R F R' U R F'"),
  C('U 6', 'u', "R U R2 U R U2 R' F R2 F'"),
  C('L 1', 'l', "(F R' F' R) (U R U' R')"),
  C('L 2', 'l', "F' (R U R' U') R' F R"),
  C('L 3', 'l', "R U2 R2 F R F' R U2 R'"),
  C('L 4', 'l', "R2 U R' U2 R U2 R' U R2"),
  C('L 5', 'l', "R' F R' F' U' R U' R U2 R2"),
  C('L 6', 'l', "(F R F') R U R2 U' (R' F R F')"),
  C('Pi 1', 'pi', "F (R U R' U')2 F'"),
  C('Pi 2', 'pi', "(R' F R F') R U' R' U' R U' R'"),
  C('Pi 3', 'pi', "(F R F') R U' R U2 R' U R'"),
  C('Pi 4', 'pi', "R' U' (R' F R F') R U' R' U2 R"),
  C('Pi 5', 'pi', "R U2 R' F U2 R' F R U F'"),
  C('Pi 6', 'pi', "R' U2 R F' R2 U R' F' R' F"),
  C('H 1', 'h', "R2 U2 R U2 R2"),
  C('H 2', 'h', "R U R' U R U (R' F R' F' R)"),
  C('H 3', 'h', "F (R U R' U')3 F'"),
  C('H 4', 'h', "R U' R U2 R' U R' F R' F'"),
];

export const ORTEGA_OLL = [
  { id: 'Sune 小魚', alg: "R U R' U R U2 R'" },
  { id: 'Anti-Sune 反小魚', alg: "R U2 R' U' R U' R'" },
  { id: 'H 形', alg: "R2 U2 R U2 R2" },
  { id: 'Pi 形', alg: "F (R U R' U')2 F'" },
  { id: 'U 形', alg: "F (R U R' U') F'" },
  { id: 'T 形', alg: "(R U R' U') (R' F R F')" },
  { id: 'L 形', alg: "(F R' F' R) (U R U' R')" },
];

// top / bottom：該層是 solved（已好）、adj（換相鄰）、diag（換對角）
export const PBL = [
  { id: '頂層相鄰', top: 'adj', bottom: 'solved', alg: "(R U R' F') (R U R' U') R' F R2 U' R'", note: '底層已好、頂層一條車頭燈。車頭燈放左邊。' },
  { id: '頂層對角', top: 'diag', bottom: 'solved', alg: "F (R U' R' U') (R U R' F') (R U R' U') (R' F R F')", note: '底層已好、頂層沒有車頭燈。' },
  { id: '兩層都相鄰', top: 'adj', bottom: 'adj', alg: "R2 U' B2 U2 R2 U' R2", note: '兩層的車頭燈都朝前放。' },
  { id: '頂層相鄰＋底層對角', top: 'adj', bottom: 'diag', alg: "R U' R F2 R' U R'", note: '有車頭燈的那層放上面、車頭燈朝前。' },
  { id: '兩層都對角', top: 'diag', bottom: 'diag', alg: "R2 F2 R2", note: '四面都沒有車頭燈，三步解決。' },
];
