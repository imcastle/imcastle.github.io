import { demo, demos, register, stageList, compute, esc, pretty } from '../ui.js';
import { netView } from '../view/diagram.js';
import { HEX } from '../view/colors.js';
import { solved, applyMoves, colorOf, kindOf, pieceOf } from '../core/cube.js';
import { parseAlg, algStr, invertMoves } from '../core/alg.js';
import { LETTER, OP, M2, opCornerSetups, opEdgeSetups, m2Setups, trace, cwCycle } from '../solve/bld.js';

export const name = '盲解';

const inv = (s) => algStr(invertMoves(s));
const setupBtn = (kind, t, setup, core) => {
  const su = algStr(setup);
  const alg = su ? `(${su}) ${core} (${inv(setup)})` : core;
  return `<button type="button" data-demo="${register({ title: `${kind} ${LETTER[t]}`, note: su ? `前置 ${pretty(su)}，做公式，再還原。` : '不用前置，直接做公式。', alg, base: '', setup: '', labels: kind === '角塊' ? 'corners' : 'edges' })}"><b>${LETTER[t]}</b><span>${su ? pretty(su) : '直接做'}</span></button>`;
};
const table = (kind, map, core) => `<div class="letters">${Object.keys(map).map(Number).sort((a, b) => (LETTER[a] < LETTER[b] ? -1 : 1)).map((t) => setupBtn(kind, t, map[t], core)).join('')}</div>`;
const comm = (title, alg, note, sub) => demo({ title, note, alg, base: '' }, { sub });

export const html = () => `
<h1>盲解</h1>
<p class="lead">看一遍、記起來、蒙上眼睛轉完。聽起來像超能力，其實是把方塊翻譯成二十個左右的字母。</p>
<p>要先能穩定解開 3×3，並且會 T perm 和 Y perm。學會之後第一次成功大約需要幾天到幾週。</p>

<h2 data-s="原理">原理：一次只送一塊回家</h2>
<p>選定一個<b>緩衝位置</b>，看現在待在那裡的塊「家在哪裡」，用公式把它和家裡的塊交換。它回家了，換來一個新的塊，再送它回家，一直接力下去。公式只動你要的兩塊，其他地方都不變，所以不用看。</p>

<h2 data-s="編碼">編碼：每張貼紙一個字母</h2>
<p>這裡用國際通用的 Speffz 編碼：依照上、左、前、右、後、下的順序，每面從左上角順時針給四個字母。角塊和邊塊各有一套 A 到 X。</p>
<div class="row"><div class="seg" id="schemeSeg"><button type="button" data-k="2" aria-pressed="true">角塊</button><button type="button" data-k="1" aria-pressed="false">邊塊</button></div><button type="button" class="btn" id="schemeStage">把字母貼到 3D 方塊上</button></div>
<div id="scheme"></div>
<p class="note">粉紅框是緩衝塊。華語圈也常用「彳亍法」的編碼，把同一塊的三個面編成連續字母。概念相同，選一套用到底就好。</p>

<h2 data-s="角塊">角塊：Old Pochmann</h2>
<p>緩衝在 <b>A</b>（左後上角塊的頂面）。下面這條公式會把 A 和 <b>P</b>（右前下角塊的右面）交換：</p>
${demo({ title: '角塊交換公式', note: 'Y perm 去掉頭尾的 F。同時會交換 UB、UL 兩個邊塊，做偶數次就抵銷。', alg: OP.cornerAlg, base: '', setup: '', labels: 'corners' })}
<p>目標不在 P 怎麼辦？先用一兩步<b>前置動作</b>把它搬到 P，做公式，再把前置倒著還原。前置只能用 R、F、D，才不會動到緩衝。點字母看示範：</p>
<div id="opc"></div>

<h2 data-s="邊塊">邊塊：同樣的方法配 T perm</h2>
<p>緩衝在 <b>B</b>（頂層右邊），T perm 會把它和 <b>D</b>（頂層左邊）交換。前置只用 L、D 和寬轉 l、d。</p>
${demo({ title: '邊塊交換公式（T perm）', note: '同時會交換 UFR、UBR 兩個角塊，做偶數次就抵銷。', alg: OP.edgeAlg, base: '', setup: '', labels: 'edges' })}
<div id="ope"></div>

<h2 data-s="記憶">記憶：從緩衝開始念字母</h2>
<ol>
<li>看緩衝位置的貼紙，它的家是哪個字母？記下來。</li>
<li>到那個字母的位置，看<b>那張貼紙</b>的家是哪個字母，繼續記。</li>
<li>繞回緩衝塊本身，這一圈就結束。還有沒歸位的塊，就隨便挑一塊開新的一圈，並在最後回到同一塊時再記一次。</li>
<li>位置對但方向錯的塊，就是只有自己的一圈，記它的兩張貼紙。</li>
</ol>
<p class="note">位置對但翻錯的塊，也可以<a href="#tips-7">直接用一條公式翻正</a>，不用記字母。</p>
<p>兩個字母湊一組，變成人、物或動作，再串成故事，例如 KR 想成「烤肉」。<b>邊塊用聲音、角塊用畫面</b>是常見的分工：先記角、後記邊，先解邊、後解角，剛記的聲音馬上用掉。</p>

<h2 data-s="奇偶">奇偶校驗</h2>
<p>邊塊字母是<b>奇數個</b>時，角塊也一定是奇數個。解完邊塊、開始角塊之前，插入一次奇偶公式就會抵銷：</p>
${demo({ title: '奇偶公式', note: 'Ra perm 再加一個 U′。', alg: OP.parity, base: '', setup: '' })}
<p>整個流程就是：<b>邊塊 → 奇偶（需要才做）→ 角塊</b>。</p>

<h2 data-s="練習">完整示範與記憶練習</h2>
<p>產生一個打亂，自己把字母寫下來再對答案。開新循環的選擇可以不一樣，只要照你寫的順序真的解得開就算對。</p>
<div class="row"><button type="button" class="btn pri" id="newScr">換一個打亂</button><div class="seg" id="edgeSeg"><button type="button" data-e="op" aria-pressed="true">邊塊用 OP</button><button type="button" data-e="m2" aria-pressed="false">邊塊用 M2</button></div></div>
<p class="scr" id="bScr"></p>
<label class="f" for="memC">角塊字母（緩衝 A）</label><input type="text" id="memC" autocomplete="off" autocapitalize="characters" spellcheck="false">
<label class="f" for="memE">邊塊字母（緩衝 <span id="bufE">B</span>）</label><input type="text" id="memE" autocomplete="off" autocapitalize="characters" spellcheck="false">
<div class="row"><button type="button" class="btn" id="chk">對答案</button><button type="button" class="btn" id="showSol">看答案並播放解法</button></div>
<div id="memOut" aria-live="polite"></div>
<ol class="stages" id="bStages"></ol>

<h2 data-s="M2">進階：M2 邊塊</h2>
<p>把邊塊從每個 14 步縮短到大約 8 步。緩衝改成 <b>U</b>（底層前面），公式只有一步 <b>M2</b>，把它和 <b>A</b>（頂層後面）交換。</p>
<div id="m2t"></div>
<p>M2 做奇數次時，中間那一圈是上下顛倒的，因此中間層的目標有特別公式：</p>
${demos(Object.entries(M2.special).map(([t, a]) => demo({ title: `目標 ${LETTER[t]}`, alg: a, base: '', setup: '', labels: 'edges' })))}
<p>如果中間層目標出現在<b>第偶數個</b>，改做對面的公式：C 和 W 互換，I 和 S 互換。邊塊總數是奇數時，用這條奇偶公式接回角塊：</p>
${demo({ title: 'M2 的奇偶公式', alg: M2.parity, base: '', setup: '' })}

<h2 data-s="三循環">再進階：三循環（3-style）</h2>
<p>一次送兩塊回家，是目前盲解選手的主流。核心是<b>交換子</b> <span class="alg">[A, B] = A B A′ B′</span>：A 只動到某一層的一塊，B 轉那一層，倒回來之後就只有三塊輪換。前面再加前置動作，就能涵蓋所有情況。</p>
${demos([
    comm('純交換子', "[R U R', D]", '三個角塊輪換，其他完全不動。', "A 是 R U R′，B 是 D"),
    comm('加上前置', "[U: [R U R', D]]", '先轉 U，做完再轉回來，換成另外三個角。', '冒號前面是前置動作'),
    comm('邊塊三循環', "[M', U2]", '最短的邊塊三循環，只要四步。', "A 是 M′，B 是 U2"),
  ])}
<p>角塊加邊塊共有 818 種三循環，不用硬背，理解之後每天推幾個就好。</p>
<div class="pager"><a class="btn" href="#cfop">先補 T perm、Y perm</a><a class="btn pri" href="#timer">計時練習</a></div>`;

export function init(el, stage) {
  const $ = (s) => el.querySelector(s);
  let kind = 2;
  const scheme = () => {
    $('#scheme').innerHTML = netView((p) => {
      const c = colorOf(p);
      const on = kindOf[p] === kind;
      const buf = pieceOf[kind === 2 ? OP.cornerBuffer : OP.edgeBuffer].includes(p);
      return { fill: on || kindOf[p] === 0 ? HEX[c] : '#4a3f45', text: on ? LETTER[p] : '', ink: [0, 3, 4].includes(c) ? '#17131a' : '#fff', ring: on && buf };
    });
  };
  scheme();
  $('#schemeSeg').onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    kind = +b.dataset.k;
    el.querySelectorAll('#schemeSeg button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    scheme();
    if (stage.demo.tag === 'scheme') stage.setLabels(kind === 2 ? 'corners' : 'edges');
  };
  const showScheme = () => stage.load({ tag: 'scheme', title: 'Speffz 編碼', note: '轉一轉看：字母跟著貼紙走，字母就是它的家。', base: '', setup: '', alg: '', free: true, labels: kind === 2 ? 'corners' : 'edges' });
  $('#schemeStage').onclick = showScheme;
  $('#opc').innerHTML = table('角塊', opCornerSetups(), OP.cornerAlg);
  $('#ope').innerHTML = table('邊塊', opEdgeSetups(), OP.edgeAlg);
  $('#m2t').innerHTML = table('邊塊', m2Setups(), 'M2');
  showScheme();

  // ---- 記憶練習 ----
  let scr = ''; let state = solved(); let edges = 'op'; let off = () => {}; let dead = false;
  const reset = () => { $('#memOut').innerHTML = ''; $('#bStages').innerHTML = ''; off(); off = () => {}; };
  const put = () => stage.load({ title: '盲解練習', note: '白色朝上、綠色朝前。從緩衝開始念字母。', base: '', state, alg: '', free: true, hold: true });
  async function fresh(show) {
    reset();
    $('#memC').value = ''; $('#memE').value = '';
    const s = await compute({ fn: 'scramble', size: 3 });
    if (dead) return;
    scr = s; state = applyMoves(solved(), parseAlg(s));
    $('#bScr').textContent = pretty(s);
    if (show) put();
  }
  fresh(false);
  $('#newScr').onclick = () => fresh(true);
  $('#edgeSeg').onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    edges = b.dataset.e;
    el.querySelectorAll('#edgeSeg button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    $('#bufE').textContent = edges === 'm2' ? 'U' : 'B';
    reset();
  };
  // 依使用者寫的順序模擬交換，全部歸位才算對
  const simulate = (text, buffer, k) => {
    const s = Uint8Array.from(state);
    const at = (ch) => LETTER.findIndex((l, i) => l === ch && kindOf[i] === k);
    for (const ch of text.toUpperCase().replace(/[^A-X]/g, '')) {
      const t = at(ch);
      if (pieceOf[buffer].includes(t)) return `${ch} 是緩衝塊自己的字母，不會出現在記憶裡。`;
      const a = cwCycle(buffer); const b = cwCycle(t);
      a.forEach((p, i) => { [s[p], s[b[i]]] = [s[b[i]], s[p]]; });
    }
    const left = s.reduce((n, v, i) => n + (kindOf[i] === k && v !== i ? 1 : 0), 0) / (k + 1);
    return left ? `照這個順序做完，還有 ${left} 塊沒歸位。` : '';
  };
  $('#chk').onclick = () => {
    const bufE = edges === 'm2' ? M2.buffer : OP.edgeBuffer;
    const rows = [['角塊', $('#memC').value, OP.cornerBuffer, 2], ['邊塊', $('#memE').value, bufE, 1]].map(([t, v, b, k]) => {
      const r = simulate(v, b, k);
      const first = trace(state, b)[0];
      return `<p><b>${t}</b>：${r ? `<span class="err">${esc(r)}</span>${v.trim() ? '' : ` 提示：第一個字母是 ${first ? first.letter : '（已完成）'}。`}` : '<span class="good">正確，照這個順序就能解開。</span>'}</p>`;
    });
    $('#memOut').innerHTML = rows.join('');
  };
  $('#showSol').onclick = async () => {
    reset();
    const r = await compute({ fn: 'solve', size: 3, state, method: edges });
    if (dead) return;
    $('#memOut').innerHTML = `<p><b>角塊</b> <span class="alg">${r.memo.corners}</span></p><p><b>邊塊</b> <span class="alg">${r.memo.edges}</span></p><p>${r.memo.parity ? '字母是奇數個，需要做奇偶公式。' : '字母是偶數個，不用奇偶公式。'}</p>`;
    const ol = $('#bStages');
    stage.load({ base: '', state, stages: r.stages, owner: ol, labels: 'both', hold: true });
    off = stage.on(stageList(ol, r.stages, stage));
    stage.play();
  };
  return () => { dead = true; off(); };
}
