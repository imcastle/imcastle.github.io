import { demo, demos } from '../ui.js';
import { topView, isoView, caseState, showF2L } from '../view/diagram.js';
import { OLL } from '../data/oll.js';
import { PLL } from '../data/pll.js';
import { F2L } from '../data/f2l.js';
import { solved, applyMoves } from '../core/cube.js';
import { parseAlg } from '../core/alg.js';

export const name = 'CFOP 速解';

const oll = (n, title, mode = 'oll') => { const o = OLL[n - 1]; return demo({ title: title || o.name, note: o.note, alg: o.alg, mask: mode }, { pic: topView(caseState(o.alg), mode) }); };
const pll = (id, title) => { const p = PLL.find((x) => x.id === id); return demo({ title, note: p.note, alg: p.alg, mask: 'pll' }, { pic: topView(caseState(p.alg), 'pll') }); };
const f2l = (n, title) => { const f = F2L[n - 1]; return demo({ title, alg: f.alg, mask: 'f2l' }, { pic: isoView(caseState(f.alg), showF2L) }); };

export const html = () => `
<h1>CFOP 速解法</h1>
<p class="lead">比賽選手用得最多的方法。跟層先法的差別有兩個：前兩層一起做，頂層用公式一次解決。</p>
<ol class="bars" aria-label="CFOP 各階段的大約步數">
${[['Cross 底面十字', 7], ['F2L 前兩層', 28], ['OLL 頂面翻色', 10], ['PLL 頂層歸位', 13]].map(([t, n]) => `<li><div class="b"><span class="t">${t}</span><span class="w"><i style="width:${(n / 28) * 100}%"></i></span><span class="n">${n}</span></div></li>`).join('')}
</ol>
<p class="note">每一段的大約步數。時間大多花在 F2L，所以進步空間也在那裡。</p>

<h2 data-s="Cross">Cross：十字做在底面</h2>
<p>不要再做小花，也不要做在頂面再翻過來。白色直接在底下完成，做完馬上就能看 F2L。</p>
<ul>
<li>任何打亂的十字都能在 <b>8 步以內</b>完成，最佳解平均不到 6 步。</li>
<li>四個邊塊只要<b>彼此的相對位置</b>正確，最後轉一下 D 就全部對齊。順序是白底朝下時，綠的右邊是橙，再來是藍、紅。</li>
<li>比賽有 15 秒觀察時間。先練到能閉著眼睛把十字做完，再練觀察第一組 F2L。可以用<a href="#match">比賽模式</a>練這 15 秒。</li>
</ul>
${demo({ title: '十字示範', note: '五步完成。拖曳空白處把底面翻上來看。', state: applyMoves(solved(), parseAlg("D L2 B2 R2 D B2 D' F2 D F2 R' D U' L' F U L2 R2 F' U2 L U' z2")), alg: "B D' L' D' L", mask: 'cross' }, { sub: '前面五步就把四個白色邊塊送到底面' })}

<h2 data-s="F2L">F2L：角塊和邊塊一起放</h2>
<p>把一個白色角塊和它旁邊的邊塊在頂層配成一對，再一起放進槽裡。四個槽做四次。所有狀況都是同樣三步：</p>
<ol>
<li><b>拿出來</b>：讓角塊和邊塊都到頂層，而且彼此分開。</li>
<li><b>配對</b>：看角塊的白色朝哪邊，讓兩塊靠攏或錯開。</li>
<li><b>放進去</b>：變成下面四種基本狀況之一，三到四步入槽。</li>
</ol>
${demos([f2l(4, '已配好，往右放'), f2l(3, '已配好，往前放'), f2l(1, '錯開，白色朝右'), f2l(2, '錯開，白色朝前')])}
<p>先靠理解做，不急著背。做得順了，再到<a href="#f2l">F2L 圖鑑</a>查自己常卡住的狀況。</p>
<h3>讓 F2L 變快的關鍵</h3>
<ul>
<li><b>不要停頓</b>。轉慢一點但連續，比轉很快再停下來找塊還快。</li>
<li>做這一組的時候，眼睛已經在找下一組。</li>
<li>盡量用 R、U、L 解決，少轉整顆方塊，少用 B。</li>
<li>先解後面的槽，前面留空比較好觀察。</li>
</ul>
<p>想再省步數，看<a href="#tips-3">F2L 訣竅</a>：鑰匙孔、四個方向入槽、用最後一組控制黃十字。</p>

<h2 data-s="二步 OLL">二步 OLL：10 條公式翻完頂面</h2>
<p>先做黃十字，再翻角塊。十字的三條：</p>
${demos([oll(45, '一字'), oll(44, 'L 形'), oll(2, '一點')])}
<p>十字完成後剩七種角塊狀況。小魚和反小魚你已經會一半了。</p>
${demos([27, 26, 21, 22, 23, 24, 25].map((n) => oll(n)))}

<h2 data-s="二步 PLL">二步 PLL：6 條公式收尾</h2>
<p>先看角塊：有一面車頭燈做 T perm，完全沒有做 Y perm，四面都有就跳過。再看邊塊，從四條裡選一條。</p>
${demos([pll('T', '相鄰角 T perm'), pll('Y', '對角 Y perm'), pll('Ua', '三邊逆時針 Ua'), pll('Ub', '三邊順時針 Ub'), pll('H', '對面互換 H'), pll('Z', '相鄰互換 Z')])}

<h2 data-s="學習順序">學習順序</h2>
<div class="scroll"><table class="stack"><thead><tr><th>大約程度</th><th>專心練什麼</th></tr></thead><tbody>
<tr><td>2 分鐘以內</td><td>十字做在底面；用理解的方式做 F2L</td></tr>
<tr><td>1 分鐘以內</td><td>二步 OLL 與二步 PLL，共 16 條</td></tr>
<tr><td>40 秒以內</td><td>學完 21 條 PLL，F2L 減少停頓</td></tr>
<tr><td>25 秒以內</td><td>學完 57 條 OLL，十字全部在觀察時間想好</td></tr>
<tr><td>15 秒以內</td><td>觀察到第一、二組 F2L；特殊角度入槽；頂層進階公式（COLL、ZBLL）</td></tr>
</tbody></table></div>
<p class="note">時間只是概略參考，每個人差異很大。</p>
<div class="pager"><a class="btn" href="#timer">去計時練習</a><a class="btn pri" href="#2look">打開公式圖鑑</a></div>`;

export function init(el, stage) {
  const f = F2L[3];
  stage.load({ title: 'F2L 基本入槽', note: '角塊和邊塊配成一對，一起放進右前方的槽。', alg: f.alg, mask: 'f2l' });
}
