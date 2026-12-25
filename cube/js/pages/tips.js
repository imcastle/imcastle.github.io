import { demo, demos } from '../ui.js';
import { topView, isoView, caseState, showLayer } from '../view/diagram.js';
import { solved, applyMoves, pieceOf } from '../core/cube.js';
import { parseAlg, invertMoves } from '../core/alg.js';
import { ids } from '../solve/ids.js';
import { PLL } from '../data/pll.js';
import { PBL } from '../data/two.js';
import { CORNER, LAYER, CROSS, SLOTS, KEYHOLE, SLEDGE, LIGHTS, SOLID, REVERSE, SUNE, WRAP, TWIST, FLIP } from '../data/tips.js';

export const name = '訣竅';

const low = (i) => !pieceOf[i].some((j) => j < 9);
const hide = (names) => { const x = new Set(ids(names).flatMap((i) => pieceOf[i])); return (i) => (low(i) && !x.has(i) ? 2 : 0); };
const top = (alg, m) => topView(caseState(alg), m);
const card = (t, mask, pic, more = {}) => demo({ title: t.title, note: t.note, alg: t.alg, mask, ...more }, { pic, sub: t.sub || '' });
const oll = (list) => demos(list.map((t) => card({ ...t, sub: `OLL ${t.oll}${t.sub ? `，${t.sub}` : ''}` }, 'oll', top(t.alg, 'oll'))));
const pll = (id, title) => { const p = PLL.find((x) => x.id === id); return card({ title, alg: p.alg }, 'pll', top(p.alg, 'pll')); };
const two = (id, sub) => { const p = PBL.find((x) => x.id === id); return demo({ size: 2, title: id, note: p.note, alg: p.alg }, { pic: isoView(caseState(p.alg), undefined, 2), sub }); };
const perms = (s) => s.split(' ').join('、');

// 大槌示範：同一個起點，兩種放法
const start = applyMoves(applyMoves(solved(), parseAlg('z2')), invertMoves(parseAlg(SLEDGE.alg)));
const cross = (i) => (low(i) || (i < 9 && i % 2) ? 2 : 0);

export const html = () => `
<h1>解法訣竅</h1>
<p class="lead">已經會解了，接下來是少轉幾步、少停一下。每一招都附 3D 示範，挑自己常卡住的那一段看就好。</p>

<h2 data-s="新手">剛學會層先法：五個省步的地方</h2>
<p>白角塊不必一直重複右手四步。起點完全一樣，看白色朝哪邊，選一條就放好了。</p>
${demos(CORNER.map((t) => card(t, 'first', isoView(caseState(t.alg), showLayer))))}
<p>這三條會動到右前方的第二層邊塊，所以只在<b>第二層還沒做</b>的時候用。頂層也有兩個地方可以少做一次：</p>
${demos([card(LAYER[0], 'eo', top(LAYER[0].alg, 'eo')), card(LAYER[1], 'oll', top(LAYER[1].alg, 'oll'))])}

<h2 data-s="十字">十字：少拆、少翻</h2>
<ul>
<li><b>先對相對位置</b>。四塊之間的順序對了就好，不必每塊都對中心，最後轉一次底層全部對齊。</li>
<li><b>兩塊一起想</b>。先看有沒有兩塊能用同一段動作帶下去，比一塊一塊放省很多。</li>
<li><b>白色朝側面時，放到目標的隔壁</b>。放正上方反而要多一步。</li>
</ul>
<p>下面都是底面朝下做，前方是目標。做完不會弄壞其他三塊。</p>
${demos(CROSS.map((t) => card(t, 'cross', '')))}

<h2 data-s="F2L">F2L：不轉整顆，善用空槽</h2>
<h3>四個方向都直接放</h3>
<p>同一招換手、換方向，四個槽都能放。後面的槽用 R′ 和 L 開頭，就不必為了它轉整顆方塊。</p>
${demos(SLOTS.map((t) => card({ ...t, title: `放進${t.title}的槽` }, 'f2l', '')))}
<h3>鑰匙孔</h3>
<p>一組裡面<b>有一塊已經在家</b>，而且旁邊還有空槽時，先轉底層，讓空槽到那個位置下面，放進去，再把底層轉回來。灰色的是還空著的槽。</p>
${demos(KEYHOLE.map((t) => card(t, hide(t.empty), isoView(caseState(t.alg), (i) => hide(t.empty)(i) > 0))))}
<h3>最後一組，順便控制黃十字</h3>
<p>同一個狀況有兩種放法。大槌會多翻兩個頂層邊塊，挑對的那一種，頂面就直接是黃十字，後面只剩七種 OLL。兩個示範從同一個起點開始：</p>
${demos([
    demo({ title: '用大槌放：黃十字完成', alg: SLEDGE.alg, state: start, mask: cross }, { sub: '四個黃邊都朝上' }),
    demo({ title: '用一般放法：黃十字沒了', alg: SLEDGE.plain, state: start, mask: cross }, { sub: '只剩兩個黃邊朝上' }),
  ])}
<p>放之前先看頂層另外三個邊塊的黃色朝哪邊，就知道該用哪一種。</p>

<h2 data-s="PLL">PLL：先數車頭燈</h2>
<p>同一面左右兩個角同色，叫做車頭燈。看有幾面，21 種馬上分成三堆：</p>
<div class="scroll"><table class="stack"><thead><tr><th>車頭燈</th><th>代表什麼</th><th>剩下的可能</th></tr></thead><tbody>
<tr><td>四面都有</td><td>角塊都好了，只差邊塊</td><td data-l="可能是">${perms(LIGHTS[4])}</td></tr>
<tr><td>只有一面</td><td>角塊要換，車頭燈是基準</td><td data-l="可能是">${perms(LIGHTS[1])}</td></tr>
<tr><td>完全沒有</td><td>角塊要對角換，或兩組都要換（E）</td><td data-l="可能是">${perms(LIGHTS[0])}</td></tr>
</tbody></table></div>
${demos([pll('Ua', '四面都有：Ua'), pll('T', '只有一面：T'), pll('Y', '完全沒有：Y')])}
<ul>
<li>看到<b>一整面三格同色</b>，只剩 ${perms(SOLID)} 五種。</li>
<li><b>倒著做就是另一條</b>：${REVERSE.map((x) => x.replace(' ', ' 倒過來是 ')).join('、')}。其餘每一條倒著做，解的還是自己那一種。</li>
<li>開始前不必先轉 U 對準中心，公式做完再一次對齊。</li>
</ul>
<div class="row"><a class="btn" href="#pll">打開 PLL 圖鑑</a></div>

<h2 data-s="變形">三個手感，解掉 13 種 OLL</h2>
<p>不要一條一條硬背。很多公式是同一個動作換手、換層、倒著做。</p>
<h3>小魚家族：6 種</h3>
${oll(SUNE)}
<h3>右手四步家族：7 種</h3>
<p>前後加上 F 或 f，或接一個大槌。</p>
${oll(WRAP)}
<p>還有三個通用的變法：</p>
<ul>
<li><b>左右鏡像</b>：R 和 L 互換，每一步方向相反。</li>
<li><b>倒著做</b>：從最後一步往回，順變逆、逆變順，得到的是相反的狀況。</li>
<li><b>R 改成 r</b>：連中間層一起轉，角塊的結果一樣，邊塊不同，所以會變成另一種 OLL。</li>
</ul>
<div class="row"><a class="btn" href="#oll">打開 OLL 圖鑑</a></div>

<h2 data-s="2×2">2×2：底層沒對好反而快</h2>
<p>用 Ortega 時，第一面的側面不用刻意對齊。上下兩層都要換，公式最短；只剩頂層要換，本站的公式要 13 或 17 步。</p>
${demos([two('兩層都對角', '3 步'), two('兩層都相鄰', '7 步'), two('頂層相鄰＋底層對角', '7 步')])}
<p><b>看不到的顏色用推的</b>。每個白色角塊從白色開始，順時針的下兩個顏色只有四種：紅綠、綠橙、橙藍、藍紅。看到白色和綠色，順時針接綠的，第三面一定是橙；逆時針接綠的，第三面一定是紅。觀察時就不用把方塊翻來翻去。</p>

<h2 data-s="盲解">盲解：原地翻的塊不用記字母</h2>
<p>位置對、只是方向錯的塊，用字母要送兩次。記住「哪兩塊翻了」，最後用一條公式處理，更省步也更不容易忘。</p>
<h3>翻兩個角</h3>
<p>口訣：角放在右前上方，白色朝右做 2 次，朝前做 4 次，做到白色朝上。<b>轉 U</b> 換下一個角再做，最後把 U 轉回來。中途方塊看起來全亂是正常的。</p>
${demos(TWIST.map((t) => card(t, 'all', '', { base: '' })))}
<h3>翻兩個邊</h3>
${card(FLIP, 'all', '', { base: '' })}
<h3>記憶與穩定度</h3>
<ul>
<li>記完先閉眼從頭念一次，念不順的地方再看一眼，比直接開始可靠。</li>
<li>用手指按住翻轉的塊，或記成「右前、右後」這種位置，不要和字母混在一起。</li>
<li>前置動作做完，手的位置要和開始時一樣。失敗大多是還原前置時轉錯方向。</li>
<li>先練只盲解角塊，再練只盲解邊塊，最後才合起來。</li>
</ul>

<h2 data-s="練習">怎麼練才會進步</h2>
<div class="scroll"><table class="stack"><thead><tr><th>觀察 15 秒</th><th>做什麼</th></tr></thead><tbody>
<tr><td>0 到 8 秒</td><td>想完整個十字，知道每一步怎麼轉</td></tr>
<tr><td>8 到 12 秒</td><td>找第一組 F2L，想它在十字做完後會在哪裡</td></tr>
<tr><td>12 秒之後</td><td>放下方塊、雙手就位，最後想一次第一步</td></tr>
</tbody></table></div>
<ul>
<li><b>慢轉</b>：用不會停下來的最慢速度解完。停頓不見了，再慢慢加快。</li>
<li><b>分段計時</b>：只計十字加第一組，或只計頂層，找出自己最慢的一段。</li>
<li><b>錄影</b>：看停頓發生在哪裡，通常比手速更花時間。</li>
<li><b>公式拆三段</b>：卡住的公式分段練順，再接起來。</li>
<li><b>看平均，不看最佳</b>：五次平均才反映真正的程度，單次很快多半是運氣好。</li>
</ul>
<div class="pager"><a class="btn" href="#algs">背公式</a><a class="btn pri" href="#match">用比賽模式練習</a></div>`;

export function init(el, stage) {
  const t = KEYHOLE[0];
  stage.load({ title: '鑰匙孔', note: '灰色的槽還空著，借它把邊塊送進去，只要 5 步。', alg: t.alg, mask: hide(t.empty) });
}
