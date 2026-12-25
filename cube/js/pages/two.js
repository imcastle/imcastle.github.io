import { demo, demos } from '../ui.js';
import { topView, isoView, caseState, showLayer } from '../view/diagram.js';
import { ORTEGA_OLL, PBL, CLL } from '../data/two.js';

export const name = '2×2';

const SEXY = "R U R' U'";
const SUNE = "R U R' U R U2 R'";
const JB = "(R U R' F') (R U R' U') R' F R2 U' R'";
const d2 = (d, x) => demo({ size: 2, ...d }, x);
const iso = (a, f) => isoView(caseState(a), f, 2);
const top = (a, m = 'oll') => topView(caseState(a), m, 2);

export const html = () => `
<h1>2×2 口袋方塊</h1>
<p class="lead">2×2 就是只有角塊的 3×3。沒有邊塊、沒有中心，三個步驟就能解開，最厲害的地方是任何打亂都能在 11 步以內完成。</p>
<p>沒有中心塊，所以顏色要靠角塊自己判斷：白對黃、紅對橙、綠對藍，相對的顏色永遠不會出現在同一塊上。</p>

<h2 data-s="層先法">層先法：三步解完</h2>
<h3>1. 做好白色一層</h3>
<p>選一個白角當基準，白色朝下放在左後方。其他三個白角逐一帶到右前上方，重複右手四步直到歸位。<b>側面顏色也要兩兩相同</b>，不是只有底面全白。</p>
${demos([
    d2({ title: '白色朝右：做 1 次', alg: SEXY }, { pic: iso(SEXY, showLayer) }),
    d2({ title: '白色朝上：做 3 次', alg: `(${SEXY})3` }, { pic: iso(`(${SEXY})3`, showLayer) }),
    d2({ title: '白色朝前：做 5 次', alg: `(${SEXY})5` }, { pic: iso(`(${SEXY})5`, showLayer) }),
  ])}
<h3>2. 頂面翻黃</h3>
<p>重複小魚公式。黃角 0 個時左前角黃色朝左，1 個時放左前方，2 個時左前角黃色朝前。</p>
${d2({ title: '小魚公式', alg: SUNE }, { pic: top(SUNE) })}
<h3>3. 頂層歸位</h3>
<p>找側面同色的兩個角（車頭燈）放左邊，做一次就完成。沒有車頭燈就先做一次，再找一次。</p>
${d2({ title: '換角公式', alg: JB }, { pic: top(JB, 'full') })}

<h2 data-s="Ortega">Ortega：12 條公式，平均快一倍</h2>
<p>關鍵是第一步<b>只做一面</b>，不管側面，通常四步以內就好。上下兩層的位置最後一次處理。</p>
<ol><li>做出一個白色面（側面不用對）。</li><li>頂面翻黃，七條。</li><li>兩層一起歸位（PBL），五條。</li></ol>
<h3>翻頂面</h3>
${demos(ORTEGA_OLL.map((o) => d2({ title: o.id, alg: o.alg }, { pic: top(o.alg) })))}
<h3>兩層一起歸位</h3>
<p>側面看得到車頭燈的那層是「相鄰」，四面都沒有是「對角」，四面都有是已經完成。</p>
${demos(PBL.map((p) => d2({ title: p.id, note: p.note, alg: p.alg }, { pic: iso(p.alg), sub: p.note })))}

<h2 data-s="CLL">CLL：40 條，一次結束</h2>
<p>完整做好第一層後，一條公式同時翻面加歸位，整顆平均不到 16 步。先從小魚和反小魚各六條開始，每學會一組就能立刻用上。</p>
${demos(['Sune 1', 'Sune 4', 'Anti 5', 'L 2'].map((k) => { const c = CLL.find((x) => x.id === k); return d2({ title: c.id, alg: c.alg }, { pic: top(c.alg, 'full') }); }))}
<div class="row"><a class="btn" href="#cll">看全部 40 條 CLL</a><a class="btn" href="#ortega">Ortega 圖鑑</a></div>
<h3>再往上：EG</h3>
<p>EG-1 和 EG-2 是把 Ortega 和 CLL 合起來：只做好一個面，就用一條公式解完整顆。三組加起來超過 120 條，是頂尖 2×2 選手的做法。</p>

<h2 data-s="盲解">2×2 盲解</h2>
<p>和 3×3 的角塊完全一樣：緩衝 A、目標 P、同一條公式。沒有邊塊，也就<b>沒有奇偶問題</b>，非常適合當盲解的第一步。</p>
<div class="pager"><a class="btn" href="#blind">學盲解</a><a class="btn pri" href="#solver">解我手上的 2×2</a></div>`;

export function init(el, stage) {
  stage.load({ title: '2×2 方塊', note: '拖曳轉轉看，或點內文的示範。', size: 2, base: '', setup: '', alg: '', free: true });
}
