import { stageList, compute } from '../ui.js';
import { applyMoves, solved } from '../core/cube.js';
import { parseAlg, countSTM, algStr } from '../core/alg.js';

export const name = '首頁';
const SCRAMBLE = "D L2 B2 R2 D B2 D' F2 D F2 R' D U' L' F U L2 R2 F' U2 L U'";

const WAYS = [
  ['beginner', '完全不會解', '層先法七個步驟，只要記四條公式。', '從這裡開始'],
  ['cfop', '會解，想變快', 'CFOP：十字、F2L、OLL、PLL，先學二步法再補完整公式。', '速解'],
  ['two', '手上是 2×2', '層先、Ortega、CLL 三種解法，由淺入深。', '2×2'],
  ['blind', '想蒙眼解', '編碼、記憶、Old Pochmann 與 M2，附記憶練習。', '盲解'],
  ['methods', '想看別的解法', 'Roux、ZZ、Petrus 用同一個打亂示範給你比較。', '各種解法'],
  ['solver', '這顆解不回來了', '塗上顏色，選一種解法，跟著 3D 方塊一步一步轉。', '解題器'],
];

export const html = () => `
<h1>魔術方塊，轉給你看</h1>
<p class="lead">3×3、2×2、盲解和各種速解法。每一條公式都能在旁邊的 3D 方塊上播放、倒退、放慢，也可以直接用手指或滑鼠跟著轉。</p>
<ul class="ways">${WAYS.map(([k, t, d, a]) => `<li><a href="#${k}"><b>${t}</b><span>${d}</span><em>${a}</em></a></li>`).join('')}</ul>
<h2>正在示範：用 CFOP 解一顆打亂的方塊</h2>
<p>打亂公式 <span class="alg">${SCRAMBLE.replace(/'/g, '′')}</span>。點任何一段，方塊就從那裡開始轉。</p>
<ol class="stages" id="demoStages"></ol>
<p class="note" id="demoSum"></p>`;

export function init(el, stage) {
  const state = applyMoves(solved(), parseAlg(SCRAMBLE));
  let off = () => {};
  let dead = false;
  stage.load({ title: '打亂的方塊', note: '正在計算解法…', base: '', setup: SCRAMBLE, alg: '' });
  compute({ fn: 'solve', size: 3, state, method: 'cfop' }).then((r) => {
    if (dead) return;
    const ol = el.querySelector('#demoStages');
    stage.load({ base: '', state, stages: r.stages, owner: ol });
    off = stage.on(stageList(ol, r.stages, stage));
    const all = r.stages.flatMap((s) => s.moves);
    el.querySelector('#demoSum').textContent = `共 ${countSTM(all)} 步。${algStr(all).length ? '這是程式即時算出來的，不是預錄的影片。' : ''}`;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setTimeout(() => { if (!dead && stage.demo.owner === ol && stage.i === 0) stage.play(); }, 900);
  }).catch(() => { el.querySelector('#demoSum').textContent = '示範解法計算失敗，請重新整理頁面。'; });
  return () => { dead = true; off(); };
}
