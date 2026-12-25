// 解法訣竅用到的公式。文字裡的說法（步數、能解哪些狀況）都由 tests/verify.mjs 檢查。
const S = "R U R' U'";
const T = (title, alg, extra = {}) => ({ title, alg, ...extra });

// 白角塊：was 是入門教的重複四步，alg 從同一個起點一次放好
export const CORNER = [
  T('白色朝右', "R U R'", { was: S, sub: '3 步，原本 4 步' }),
  T('白色朝上', "R2 U R2 U' R2", { was: `(${S})3`, sub: '5 步，原本 12 步' }),
  T('白色朝前', "F' U' F", { was: `(${S})5`, sub: '3 步，原本 20 步' }),
];
export const LAYER = [
  T('黃十字的 L 形', "f (R U R' U') f'", { oll: 44, sub: '一次就好，不用做兩遍' }),
  T('反小魚', "R U2 R' U' R U' R'", { oll: 26, sub: '一次取代兩次小魚' }),
];

// 十字：at 是前方白邊塊（DF）目前的位置，寫成「白色在哪一面＋另一面」；swap 是兩塊對調
export const CROSS = [
  T('位置對，但翻反了', "F D' L D", { at: 'FD', sub: '4 步原地翻正' }),
  T('在正上方，白色朝前', "U' R' F R", { at: 'FU', sub: '先移到隔壁，不要硬翻' }),
  T('在隔壁，白色朝外', "R' F R", { at: 'RU', sub: '白色朝側面時，隔壁才是好位置' }),
  T('相鄰兩塊放反', "R2 D R2 D' R2", { swap: ['DF', 'DR'], sub: '5 步對調，不用拆掉重做' }),
  T('對面兩塊放反', 'R2 L2 D2 R2 L2', { swap: ['DF', 'DB'], sub: '5 步對調' }),
];

// F2L 四個方向：slot 是這條公式放進去的槽
export const SLOTS = [
  T('右前', "U R U' R'", { slot: 'DFR FR' }), T('左前', "U' L' U L", { slot: 'DFL FL' }),
  T('右後', "U' R' U R", { slot: 'DBR BR' }), T('左後', "U L U' L'", { slot: 'DBL BL' }),
];
// 鑰匙孔：empty 是還空著的槽；f2l 是圖鑑裡同一個狀況的編號
export const KEYHOLE = [
  T('角塊已經好了，只差邊塊', "D R U' R' D'", { empty: 'DFL FL', f2l: 25, sub: '5 步，一般公式 8 步' }),
  T('邊塊已經好了，只差角塊', "D' L' U' L D", { empty: 'DFL FL', f2l: 33, sub: '5 步，一般公式 8 步' }),
];
export const SLEDGE = T('用大槌放', "R' F R F'", { plain: "U R U' R'" });

// 依車頭燈（同一面左右兩角同色）的面數分類
export const LIGHTS = { 4: 'Ua Ub H Z', 1: 'T F Ja Jb Aa Ab Ra Rb Ga Gb Gc Gd', 0: 'Y V Na Nb E' };
export const SOLID = 'Ua Ub Ja Jb F';
export const REVERSE = ['Ua Ub', 'Aa Ab', 'Ga Gb', 'Gc Gd'];

// 一條公式的變形各能解哪一種 OLL
export const SUNE = [
  T('小魚', "R U R' U R U2 R'", { oll: 27, sub: '原版' }),
  T('換左手', "L' U' L U' L' U2 L", { oll: 26, sub: '左右對稱，方向相反' }),
  T('右邊兩層', "r U R' U R U2 r'", { oll: 7, sub: '頭尾的 R 改成 r' }),
  T('左邊兩層', "l' U' L U' L' U2 l", { oll: 8, sub: '頭尾的 L 改成 l' }),
  T('兩層，倒著做', "r U2 R' U' R U' r'", { oll: 6, sub: '從最後一步往回做' }),
  T('左邊兩層，倒著做', "l' U2 L U L' U l", { oll: 5, sub: '左右對稱' }),
];
export const WRAP = [
  T('F 夾一次', `F (${S}) F'`, { oll: 45 }), T('f 夾一次', `f (${S}) f'`, { oll: 44 }),
  T('F 夾兩次', `F (${S})2 F'`, { oll: 48 }), T('f 夾兩次', `f (${S})2 f'`, { oll: 51 }),
  T('F 夾三次', `F (${S})3 F'`, { oll: 21 }),
  T('四步接大槌', `(${S}) (R' F R F')`, { oll: 33 }), T('兩層版', `(r U R' U') (r' F R F')`, { oll: 24 }),
];

// 盲解：home 是翻轉前後都待在原位的塊；at 是第一塊的頂面貼紙目前朝哪一面
const D = "(R' D' R D)";
export const TWIST = [
  T('右邊兩角，白色都朝右', `${D}2 U ${D}4 U'`, { home: 'UFR UBR', at: 'RR', sub: '先 2 次，再 4 次' }),
  T('右邊兩角，白色一前一後', `${D}4 U ${D}2 U'`, { home: 'UFR UBR', at: 'FB', sub: '先 4 次，再 2 次' }),
];
export const FLIP = T('前後兩個邊塊都翻反', "M' U M' U M' U2 M U M U M U2", { home: 'UF UB', at: 'FB', sub: '12 步，其他塊都不動' });
