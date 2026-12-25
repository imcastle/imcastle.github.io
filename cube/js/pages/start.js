import { stageList, compute, store, esc } from '../ui.js';
import { applyMoves, solved } from '../core/cube.js';
import { parseAlg, countSTM, algStr } from '../core/alg.js';
import { progress } from './beginner.js';

export const name = '首頁';
const SCRAMBLE = "D L2 B2 R2 D B2 D' F2 D F2 R' D U' L' F U L2 R2 F' U2 L U'";

const WAYS = [
  ['basics', '看不懂 R U R′ U′', '先認識方塊的構造、轉動代號和基本手法。', '基礎'],
  ['cfop', '會解，想變快', 'CFOP：十字、F2L、OLL、PLL，先學二步法再補完整公式。', '速解'],
  ['two', '手上是 2×2', '層先、Ortega、CLL 三種解法，由淺入深。', '2×2'],
  ['blind', '想蒙眼解', '編碼、記憶、Old Pochmann 與 M2，附記憶練習。', '盲解'],
  ['methods', '想看別的解法', 'Roux、ZZ、Petrus 用同一個打亂示範給你比較。', '各種解法'],
  ['tips', '會了，但想更省步、更順', '鑰匙孔、控制邊塊、一條公式變多條，還有盲解的翻角翻邊。', '訣竅'],
  ['algs', '要背公式', 'F2L、OLL、PLL、CLL 圖鑑，可以標記學會、隨機抽考。', '公式圖鑑'],
  ['timer', '練到更快', '簡單計時，或模仿比賽：15 秒觀察、雙手開始、五次平均。', '計時'],
];

// 第一次來給入門按鈕；看過課程就接著上次的地方
function go() {
  const last = store.get('last', null);
  const n = progress();
  const main = last && /^[a-z0-9-]+$/.test(last.hash)
    ? `<a class="btn pri big" href="#${last.hash}"><span>繼續：${esc(last.page)}${last.part ? `・${esc(last.part)}` : ''}</span></a>`
    : '<a class="btn pri big" href="#beginner">從零開始學 3×3</a>';
  return `<div class="row cta">${main}<a class="btn big" href="#solver">解我手上這顆</a></div>${n ? `<p class="note">3×3 入門已學會 ${n}／7 步。</p>` : ''}`;
}

export const html = () => `
<h1>魔術方塊，轉給你看</h1>
<p class="lead">3×3、2×2、盲解和各種速解法。每一條公式都能在 3D 方塊上播放、倒退、放慢，也可以自己動手轉。</p>
${go()}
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
