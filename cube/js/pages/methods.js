import { demo, demos, stageList, compute, pretty, esc } from '../ui.js';
import { topView, caseState } from '../view/diagram.js';
import { solved, applyMoves } from '../core/cube.js';
import { parseAlg, countSTM } from '../core/alg.js';
import { OLL } from '../data/oll.js';

export const name = '各種解法';

// 本站解題器對 120 個隨機狀態的平均步數（node cube/tests/verify.mjs）
const AVG = [['petrus', 'Petrus', 50], ['cfop', 'CFOP', 56], ['roux', 'Roux', 56], ['zz', 'ZZ', 58], ['lbl', '層先法', 142], ['m2', '盲解 M2', 238], ['op', '盲解 OP', 378]];
const DEMO = "F2 U' R2 D B2 U L2 F2 D2 R' B D' L F' U2 R D L2 B'";
const oll = (n) => { const o = OLL[n - 1]; return demo({ title: o.name || o.id, note: '只看角塊。', alg: o.alg, mask: 'cmll' }, { pic: topView(caseState(o.alg), 'oll') }); };
const live = (m, t) => `<button type="button" class="btn pri" data-live="${m}">用 3D 方塊看 ${t} 解一次</button><ol class="stages" id="live-${m}"></ol>`;

export const html = () => `
<h1>各種解法</h1>
<p class="lead">同一顆方塊有很多條路。差別在於先蓋哪裡、要背多少、手要怎麼動。</p>
<ol class="bars">${AVG.map(([k, t, n]) => `<li><button type="button" data-live="${k}"><span class="t">${t}</span><span class="w"><i style="width:${(n / 378) * 100}%"></i></span><span class="n">${n}</span></button></li>`).join('')}</ol>
<p class="note">平均步數，由本站解題器解 120 個隨機打亂統計而來（中間層算一步）。真人選手因為經驗不同會有出入，頂尖 Roux 選手大約 45 步。點長條可以看該解法示範。</p>
<ol class="stages" id="live-any"></ol>

<h2 data-s="怎麼選">該選哪一個</h2>
<div class="scroll"><table class="stack"><thead><tr><th>解法</th><th>怎麼走</th><th>要背的公式</th><th>適合</th></tr></thead><tbody>
<tr><td>CFOP</td><td data-l="怎麼走">十字、前兩層、頂層翻色、歸位</td><td data-l="公式">入門 16，完整 78</td><td data-l="適合">想比賽、想要最多教學資源</td></tr>
<tr><td>Roux</td><td data-l="怎麼走">左右兩座橋、四角、M 層收尾</td><td data-l="公式">入門 9，完整 42</td><td data-l="適合">喜歡動腦、手指靈活、單手</td></tr>
<tr><td>ZZ</td><td data-l="怎麼走">先翻正所有邊，再只用 R U L</td><td data-l="公式">入門 13，完整 28</td><td data-l="適合">喜歡不轉整顆方塊、單手</td></tr>
<tr><td>Petrus</td><td data-l="怎麼走">2×2×2 擴成 2×2×3 再擴</td><td data-l="公式">和 ZZ 相近</td><td data-l="適合">最少步解、訓練空間感</td></tr>
</tbody></table></div>

<h2 data-s="Roux">Roux：兩座橋加中間一條</h2>
<p>法國選手 Gilles Roux 發明。不做十字，左右各蓋一個 1×2×3，中間那一整條留到最後，用 M 和 U 收尾。</p>
<ol><li><b>左橋</b>：左下方的 1×2×3，完全靠理解。</li><li><b>右橋</b>：右下方的 1×2×3，只用 U、R、r、M。</li><li><b>CMLL</b>：一次處理頂層四個角，不用管邊塊。新手先用兩步：翻角七條，換角兩條。</li><li><b>LSE</b>：最後六個邊塊，只用 M 和 U，分成翻正、左右、中間三小步。</li></ol>
${demos([oll(27), oll(24), oll(22)])}
${demos([
    demo({ title: 'LSE：翻正四個邊', alg: "M' U M", mask: 'lse' }, { sub: 'M′ U M 是翻正邊塊的主力' }),
    demo({ title: 'LSE：中間三循環', alg: "M' U2 M U2", mask: 'lse' }, { sub: '三個邊塊輪換' }),
    demo({ title: 'LSE：前後對調', alg: "M2 U2 M2 U2", mask: 'lse' }, { sub: '兩組邊塊互換' }),
  ])}
${live('roux', 'Roux')}

<h2 data-s="ZZ">ZZ：先把壞邊翻正</h2>
<p>波蘭選手 Zbigniew Zborowski 提出。邊塊分成「好」和「壞」：只用 U、D、R、L 就回得了家的是好邊。一開始用 F、B 把壞邊全部翻正，之後整個前兩層都<b>不用 F、B，也不用轉整顆方塊</b>，頂面的黃十字還會自動完成。</p>
<ul><li>壞邊一定是偶數個，平均六個。前面（或後面）湊齊四個壞邊時，轉那一面 90° 就全部翻正。</li><li>翻正之後 F、B 只能轉半圈，否則又會弄壞。</li><li>頂層只剩七種 OLL，再接 21 種 PLL。</li></ul>
${live('zz', 'ZZ')}

<h2 data-s="Petrus">Petrus：從一個角長出來</h2>
<p>Lars Petrus 發明。先做一個 2×2×2 小方塊，再擴成 2×2×3，接著翻正剩下的邊塊，最後只用 R、U 完成前兩層。步數少、公式少，是<b>最少步項目</b>的基本功。</p>
${live('petrus', 'Petrus')}

<h2 data-s="其他">還有這些</h2>
<ul>
<li><b>角先法</b>：先解八個角，再補邊塊。1980 年代的主流，現在比較少見，但會了 2×2 就等於會一半。</li>
<li><b>COLL、ZBLL</b>：CFOP 或 ZZ 的頂層進階公式。黃十字完成後，COLL 大約 40 條，一次解決角塊；ZBLL 將近 500 條，一次解決整個頂層。</li>
<li><b>電腦解法</b>：Kociemba 兩階段演算法，約 20 步。任何狀態最多 20 步能解，這個數字叫做「上帝之數」，2010 年由電腦窮舉證明。<a href="#solver">解題器</a>可以直接用。</li>
</ul>
<div class="pager"><a class="btn" href="#blind">盲解</a><a class="btn pri" href="#solver">用自己的打亂比較所有解法</a></div>`;

export function init(el, stage) {
  const state = applyMoves(solved(), parseAlg(DEMO));
  let off = () => {}; let dead = false;
  stage.load({ title: '同一顆打亂，不同解法', note: `打亂：${pretty(DEMO)}`, base: '', setup: DEMO, alg: '' });
  const click = async (e) => {
    const b = e.target.closest('[data-live]');
    if (!b) return;
    const m = b.dataset.live;
    const bar = Boolean(b.closest('.bars'));
    const ol = el.querySelector(bar ? '#live-any' : '#live-' + m);
    el.querySelectorAll('.stages').forEach((x) => { x.innerHTML = ''; });
    el.querySelectorAll('.bars li').forEach((x) => x.classList.toggle('on', x.contains(b)));
    try {
      const r = await compute({ fn: 'solve', size: 3, state, method: m });
      if (dead) return;
      off();
      stage.load({ base: '', state, stages: r.stages, owner: ol });
      off = stage.on(stageList(ol, r.stages, stage));
      ol.insertAdjacentHTML('beforeend', `<li class="note" style="padding:10px 12px">共 ${countSTM(r.stages.flatMap((s) => s.moves))} 步</li>`);
      stage.play();
    } catch (err) { ol.innerHTML = `<li class="err">${esc(err.message)}</li>`; }
  };
  el.addEventListener('click', click);
  return () => { dead = true; off(); el.removeEventListener('click', click); };
}
