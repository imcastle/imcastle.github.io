import { demo, demos } from '../ui.js';
import { topView, isoView, caseState, showLayer } from '../view/diagram.js';
import { solved, applyMoves, pieceOf } from '../core/cube.js';
import { parseAlg } from '../core/alg.js';
import { ids } from '../solve/ids.js';

export const name = '3×3 入門';

const DAISY = 'z2 F2 R2 B2 L2';
const WHITE = new Set(ids('DF DR DB DL').flatMap((i) => pieceOf[i]));
const petals = (i) => (WHITE.has(i) ? 2 : pieceOf[i].length === 1 ? 2 : 0);
const FLOWER = applyMoves(solved(), parseAlg(DAISY));
const inverse = (a) => parseAlg(a).reverse().map((m) => ({ ...m, turns: 4 - m.turns }));
const daisy = (title, note, alg, sub) => demo({ title, note, alg, state: applyMoves(FLOWER, inverse(alg)), mask: petals }, { sub });
const iso = (a, show) => isoView(caseState(a), show);
const top = (a, m) => topView(caseState(a), m);
const low = (i) => showLayer(i);
const second = (i) => !pieceOf[i].some((j) => j < 9);

const SEXY = "R U R' U'";
const EO = "F (R U R' U') F'";
const SUNE = "R U R' U R U2 R'";
const JB = "(R U R' F') (R U R' U') R' F R2 U' R'";

export const html = () => `
<h1>3×3 層先法</h1>
<p class="lead">從底層往上，一層一層蓋起來。前三步靠理解，後四步靠四條公式。多數人一到兩個下午就能第一次自己解開。</p>
<p>需要背的只有：<b>右手四步</b>、<b>黃十字公式</b>、<b>小魚公式</b>、<b>換角公式</b>，再加一條換邊公式。</p>

<h2>第一步：白色小花，再翻成白十字</h2>
<p>黃色中心朝上，把四個白色邊塊放到黃色中心的四周，看起來像一朵花。這一步沒有公式，看著它轉就好。放新花瓣之前，先轉 U 確認那個位置是空的，才不會把舊的撞掉。</p>
${demos([
    daisy('白色在側面中間', '直接往上轉就到頂面。', 'R', '最常見，一步到位'),
    daisy('白色在底面', '轉半圈上來。', 'F2', '轉半圈'),
    daisy('在頂層但白色朝前', '先轉到側面，讓出位置，再轉上去。', "F U' R U", '先放倒再轉上去'),
    daisy('在底層且白色朝前', '同樣先轉到側面。', "F' U' R U", '和上面相反方向'),
  ])}
<p>小花完成後，轉 U 讓每片花瓣的<b>側面顏色對上那一面的中心</b>，對上就把那一面轉 180°，白色就到底面了。四片都做完就是白十字。</p>
${demo({ title: '花瓣翻到底面', note: '每片的側面顏色都對上中心後，那一面轉半圈。', alg: 'F2 R2 B2 L2', mask: petals }, { pic: isoView(FLOWER, (i) => petals(i) > 0) })}

<h2>第二步：四個白色角塊</h2>
<p>白十字在下面。在頂層找一個有白色的角塊，轉 U 把它帶到<b>它的家的正上方</b>（看另外兩個顏色夾在哪兩個中心之間），讓這個位置在右前方，然後重複右手四步，直到白色朝下歸位。</p>
${demos([
    demo({ title: '白色朝右：做 1 次', alg: SEXY, mask: 'first' }, { pic: iso(SEXY, low) }),
    demo({ title: '白色朝上：做 3 次', alg: `(${SEXY})3`, mask: 'first' }, { pic: iso(`(${SEXY})3`, low) }),
    demo({ title: '白色朝前：做 5 次', alg: `(${SEXY})5`, mask: 'first' }, { pic: iso(`(${SEXY})5`, low) }),
  ])}
<p class="note">白色角塊卡在底層但方向錯了？把它轉到右前方，做一次右手四步就會跑到頂層，再重新來過。</p>

<h2>第三步：第二層的四個邊塊</h2>
<p>在頂層找一個<b>沒有黃色</b>的邊塊，轉 U 讓它的側面顏色對上同色中心，形成一條直線。再看它頂面的顏色要往右還是往左。</p>
${demos([
    demo({ title: '往右插入', alg: "U R U' R' U' F' U F", mask: 'f2l' }, { pic: iso("U R U' R' U' F' U F", (i) => second(i)) }),
    demo({ title: '往左插入', alg: "U' L' U L U F U' F'", mask: 'f2l' }, { pic: iso("U' L' U L U F U' F'", (i) => second(i)) }),
  ])}
<p class="note">頂層的邊塊都有黃色，但第二層還沒好？代表有邊塊放錯位置或裝反了。對著它做一次「往右插入」，把它換到頂層。</p>

<h2>第四步：黃色十字</h2>
<p>只看頂面的黃色<b>邊塊</b>，角塊先不管。依照形狀擺好，重複同一條公式。</p>
${demos([
    demo({ title: '一字：橫放，做 1 次', alg: EO, mask: 'eo' }, { pic: top(EO, 'eo') }),
    demo({ title: 'L 形：放左後，做 2 次', alg: `${EO} ${EO}`, show: `${EO}  × 2`, mask: 'eo' }, { pic: top(`${EO} ${EO}`, 'eo') }),
    demo({ title: '只有一點：做 3 次', note: '做一次變 L 形，再做兩次。', alg: `${EO} ${EO} U ${EO}`, show: `${EO}  × 3`, mask: 'eo' }, { pic: top(`${EO} ${EO} U ${EO}`, 'eo'), sub: '中間記得把一字轉成橫的' }),
  ])}

<h2>第五步：整個黃色面</h2>
<p>用小魚公式，做一到三次。每次開始前先數<b>黃色朝上的角塊有幾個</b>，決定怎麼擺：</p>
<div class="scroll"><table class="stack"><thead><tr><th>黃角數量</th><th>左前方那個角要長這樣</th></tr></thead><tbody>
<tr><td>0 個</td><td>黃色朝<b>左</b></td></tr><tr><td>1 個</td><td>黃色朝<b>上</b>（魚頭在左前）</td></tr><tr><td>2 個</td><td>黃色朝<b>前</b></td></tr></tbody></table></div>
${demos([
    demo({ title: '小魚公式', note: '右手四步的變形，R′ 之後接 U。', alg: SUNE, mask: 'oll' }, { pic: top(SUNE, 'oll') }),
    demo({ title: '要做兩次的例子', note: '沒有黃角朝上：左前角的黃色朝左，做一次；看到魚再做一次。', alg: `${SUNE} U ${SUNE}`, mask: 'oll' }, { pic: top(`${SUNE} U ${SUNE}`, 'oll') }),
  ])}

<h2>第六步：角塊歸位</h2>
<p>看側面最上排，找<b>兩個角同色的那一面</b>，像一對車頭燈。把車頭燈放在<b>左邊</b>，做換角公式。四面都沒有車頭燈的話，任意方向先做一次就會出現。</p>
${demo({ title: '換角公式（J perm）', note: '交換右邊兩個角。', alg: JB, mask: 'pll' }, { pic: top(JB, 'pll') })}

<h2>第七步：邊塊歸位</h2>
<p>轉 U 讓角塊都對上，會有一面已經整面同色，把它放到<b>後面</b>。剩下三個邊塊輪流換位子，看方向選一條。同一條做兩次就等於另一條，所以只背一條也能解完。</p>
${demos([
    demo({ title: '逆時針換', alg: "R U' (R U R U) R U' R' U' R2", mask: 'pll' }, { pic: top("R U' R U R U R U' R' U' R2", 'pll') }),
    demo({ title: '順時針換', alg: "R2 U (R U R' U') R' U' R' U R'", mask: 'pll' }, { pic: top("R2 U R U R' U' R' U' R' U R'", 'pll') }),
  ])}
<p class="note">沒有任何一面完成？隨便一面放後面，做一次就會出現。</p>

<h2>最後卡住的三種狀況</h2>
<ul>
<li><b>只剩一個角塊轉不過來</b>：方塊曾經被拆開裝錯或角塊被擰過。把那個角用手擰正就好。</li>
<li><b>只剩一個邊塊翻反</b>：同樣是裝錯，拆下來翻面裝回去。</li>
<li><b>前兩層突然壞掉</b>：公式中途漏了一步。回到第一步重來最快，多解幾次就不會了。</li>
</ul>
<div class="pager"><a class="btn" href="#solver">用解題器對照自己的方塊</a><a class="btn pri" href="#cfop">會了，接著學 CFOP</a></div>`;

export function init(el, stage) {
  stage.load({ title: '白色小花', note: '第一步的目標：黃色中心，四片白色花瓣。', state: FLOWER, alg: '', mask: petals });
}
