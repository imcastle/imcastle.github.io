import { stageList, compute, store, stacked, toast, icon } from '../ui.js';
import { netView } from '../view/diagram.js';
import { HEX } from '../view/colors.js';
import { solved, applyMoves, colorOf, isCorner, isSolved } from '../core/cube.js';
import { parseAlg, countSTM } from '../core/alg.js';
import { METHODS } from '../solve/index.js';
import { fromColors } from '../solve/paint.js';

export const name = '解題器';
const NAMES = ['白', '紅', '綠', '黃', '橙', '藍'];

export const html = () => `
<h1>解題器</h1>
<p class="lead">輸入你的方塊，所有解法一次算給你比較，再用 3D 方塊一步一步帶你轉。</p>
<div class="row"><div class="seg" id="sizeSeg"><button type="button" data-n="3">3×3</button><button type="button" data-n="2">2×2</button></div>
<div class="seg" id="modeSeg"><button type="button" data-m="paint">塗上顏色</button><button type="button" data-m="scr">輸入打亂公式</button></div></div>
<div id="inScr"><label class="f" for="scr">打亂公式（白色朝上、綠色朝前開始轉）</label><input type="text" id="scr" autocomplete="off" spellcheck="false" autocapitalize="off">
<div class="row"><button type="button" class="btn" id="rnd">隨機打亂</button></div></div>
<div id="inPaint" hidden><p id="paintTip"></p><div class="palette" id="pal" role="group" aria-label="選擇顏色"></div><p id="pmsg" aria-live="polite"></p><div id="net"></div>
<div class="row"><button type="button" class="btn" id="clr">全部清空</button><button type="button" class="btn" id="fill">填成復原狀態</button></div></div>
<p id="msg" aria-live="polite"></p>
<div id="res" hidden><h2>選一種解法</h2><ol class="bars" id="cmp"></ol><p class="note">數字是總步數，中間層算一步。</p>
<h2 id="resT"></h2><div class="row"><button type="button" class="btn pri" id="go">${icon('play')}從頭播放</button></div><div id="memo"></div><ol class="stages" id="steps"></ol></div>`;

export function init(el, stage) {
  const $ = (s) => el.querySelector(s);
  const saved = store.get('solver', {});
  let size = saved.size === 2 ? 2 : 3;
  let mode = saved.mode === 'scr' ? 'scr' : 'paint';
  let method = saved.method || 'lbl';
  let state = null;
  let results = {};
  let off = () => {};
  let dead = false;
  let job = 0;
  let color = 0;
  let paint = null;

  const save = () => store.set('solver', { size, method, mode, paint: { ...(store.get('solver', {}).paint || {}), ...(paint && { [size]: paint }) }, scr: { ...(store.get('solver', {}).scr || {}), ...(mode === 'scr' && { [size]: $('#scr').value }) } });
  // 塗色時訊息放在色盤旁邊，不用捲到展開圖下面才看得到
  const say = (t, bad) => { const m = $(mode === 'paint' ? '#pmsg' : '#msg'); m.className = bad ? 'err' : 'note'; m.textContent = t; };

  function select(m) {
    method = m;
    save();
    el.querySelectorAll('#cmp li').forEach((li) => li.classList.toggle('on', li.dataset.m === m));
    const r = results[m];
    if (!r || r.error) return;
    $('#resT').textContent = METHODS[size][m][0];
    $('#memo').innerHTML = r.memo ? `<p>角塊字母 <span class="alg">${r.memo.corners}</span></p>${r.memo.edges ? `<p>邊塊字母 <span class="alg">${r.memo.edges}</span></p>` : ''}${size === 3 ? `<p class="note">${r.memo.parity ? '奇數個，需要奇偶公式。' : '偶數個，不需要奇偶公式。'}</p>` : ''}` : '';
    const ol = $('#steps');
    off();
    stage.load({ size, base: '', state, stages: r.stages, owner: ol, labels: r.memo ? 'both' : null });
    off = stage.on(stageList(ol, r.stages, stage));
  }

  async function run(jump) {
    const id = ++job;
    results = {};
    $('#res').hidden = true;
    off(); off = () => {};
    stage.load({ size, title: '你的方塊', note: '', base: '', state, alg: '', free: true, labels: null });
    if (isSolved(state, size)) { say('這顆已經復原了。'); return; }
    say('計算中…');
    const keys = Object.keys(METHODS[size]);
    const n = (m) => (!results[m] || results[m].error ? 0 : countSTM(results[m].stages.flatMap((s) => s.moves)));
    // 算好一種就先顯示一種
    const bars = () => {
      const max = Math.max(1, ...keys.map(n));
      $('#cmp').innerHTML = keys.map((m) => `<li data-m="${m}" class="${m === method ? 'on' : ''}"><button type="button"><span class="t">${METHODS[size][m][0]}</span><span class="w"><i style="width:${(n(m) / max) * 100}%"></i></span><span class="n">${results[m] ? n(m) || '失敗' : '…'}</span></button></li>`).join('');
    };
    if (!METHODS[size][method]) method = 'lbl';
    const order = [method, ...keys.filter((m) => m !== method)];
    await Promise.all(order.map(async (m) => {
      let r;
      try { r = await compute({ fn: 'solve', size, state, method: m }); } catch (e) { r = { error: e.message }; }
      if (dead || id !== job) return;
      results[m] = r;
      bars();
      $('#res').hidden = false;
      if (m === method) { select(m); if (jump) $('#res').scrollIntoView(); }
    }));
    if (dead || id !== job) return;
    say(`算好了。${stacked() ? '上方' : '左邊'}的方塊已經擺成你的狀態，選一種解法後按播放。`);
  }

  function fromText() {
    const t = $('#scr').value;
    save();
    try {
      const mv = parseAlg(t);
      if (!mv.length) { say('輸入打亂公式，或按「隨機打亂」。'); return; }
      if (size === 2 && mv.some((m) => !'URFDLBxyz'.includes(m.base))) { say('2×2 只能用 U R F D L B 和 x y z。', true); return; }
      state = applyMoves(solved(), mv);
      run();
    } catch (e) { say(`${e.message}。代號請用 U R F D L B，加 ' 或 2。`, true); }
  }
  let timer;
  $('#scr').oninput = () => { clearTimeout(timer); timer = setTimeout(fromText, 450); };
  $('#rnd').onclick = async () => {
    say('產生打亂中…');
    const s = await compute({ fn: 'scramble', size });
    if (dead) return;
    $('#scr').value = s;
    fromText();
  };

  // ---- 塗色 ----
  const blank = (full) => Array.from({ length: 54 }, (_, i) => (full || (size === 3 && i % 9 === 4) ? colorOf(i) : -1));
  function drawNet() {
    $('#net').innerHTML = netView((p) => ({ fill: paint[p] < 0 ? '#6a6067' : HEX[paint[p]], attr: size === 3 && p % 9 === 4 ? '' : `data-p="${p}"` }), size, true);
  }
  // 展開圖和 3D 方塊共用同一份顏色
  function mirror() {
    if (stage.demo.paint && stage.demo.paint.colors === paint) { stage.repaint(); return; }
    stage.load({ size, title: '塗上你的顏色', note: '點方塊或展開圖上的格子上色，拖曳轉視角。', base: '', setup: '', alg: '', still: true, labels: null, paint: { colors: paint, onPick: (p) => { if (fill(p)) tally(true); } } });
  }
  function tally(jump) {
    save();
    pal();
    const per = size === 3 ? 9 : 4;
    const cells = paint.filter((_, i) => size === 3 || isCorner(i));
    const left = cells.filter((v) => v < 0).length;
    if (left) {
      const over = NAMES.filter((n, c) => cells.filter((v) => v === c).length > per);
      say(over.length ? `${over.join('、')}色塗太多了，每種顏色只有 ${per} 格。` : `還剩 ${left} 格。色塊上的數字是還沒塗的格數。`, over.length > 0);
      job++; $('#res').hidden = true; mirror();
      return;
    }
    const r = fromColors(paint, size);
    if (r.error) { say(r.error, true); if (jump) toast(r.error); job++; $('#res').hidden = true; mirror(); return; }
    state = r.state;
    run(jump);
  }
  const pal = () => {
    const per = size === 3 ? 9 : 4;
    $('#pal').innerHTML = HEX.map((h, c) => {
      const left = per - paint.filter((v, i) => v === c && (size === 3 || isCorner(i))).length;
      return `<button type="button" data-c="${c}" style="background:${h};color:${[0, 3, 4].includes(c) ? '#17131a' : '#fff'}" aria-label="${NAMES[c]}色，還剩 ${left} 格" title="${NAMES[c]}" aria-pressed="${c === color}">${left > 0 ? left : left ? `多${-left}` : '✓'}</button>`;
    }).join('');
  };
  $('#pal').onclick = (e) => { const b = e.target.closest('[data-c]'); if (b) { color = +b.dataset.c; pal(); } };
  const put = (e, erase) => {
    const t = document.elementFromPoint(e.clientX, e.clientY);
    const g = t && t.closest && t.closest('[data-p]');
    if (!g || !$('#net').contains(g)) return;
    if (fill(+g.dataset.p, erase)) stage.repaint();
  };
  // 再點一次同色就擦掉；中心固定
  function fill(p, erase = true) {
    if (p < 0 || (size === 3 ? p % 9 === 4 : !isCorner(p))) return false;
    const v = paint[p] === color ? (erase ? -1 : color) : color;
    if (v === paint[p]) return false;
    paint[p] = v;
    $(`#net g[data-p="${p}"] rect`).setAttribute('fill', v < 0 ? '#6a6067' : HEX[v]);
    return true;
  }
  let down = false;
  $('#net').onpointerdown = (e) => { down = true; put(e, true); };
  $('#net').onpointermove = (e) => { if (down && e.pointerType === 'mouse') put(e, false); };
  const up = () => { if (down) { down = false; tally(true); } };
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  const swap = (next) => { paint = next; drawNet(); tally(); };
  const undo = (text) => { const old = paint; const n = size; toast(text, () => { if (!dead && mode === 'paint' && size === n) swap(old); }); };
  $('#clr').onclick = () => { undo('已清空塗色。'); swap(blank(false)); };
  $('#fill').onclick = () => { undo('已填成復原狀態。'); swap(blank(true)); };

  function layout() {
    el.querySelectorAll('#sizeSeg button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.n === size));
    el.querySelectorAll('#modeSeg button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === mode));
    $('#inScr').hidden = mode !== 'scr';
    $('#inPaint').hidden = mode !== 'paint';
    $('#msg').textContent = '';
    $('#paintTip').textContent = size === 3 ? '白色中心朝上、綠色中心朝前拿好，照著你手上的方塊上色。'
      : '隨便選一個方向拿好，全程不要換，照著你手上的方塊上色。';
    if (mode === 'paint') {
      const old = (store.get('solver', {}).paint || {})[size];
      paint = Array.isArray(old) && old.length === 54 ? old : blank(false);
      drawNet();
      tally();
    } else {
      paint = null;
      $('#scr').value = (store.get('solver', {}).scr || {})[size] || '';
      if ($('#scr').value) fromText(); else $('#rnd').click();
    }
  }
  $('#sizeSeg').onclick = (e) => { const b = e.target.closest('button'); if (b && +b.dataset.n !== size) { save(); paint = null; size = +b.dataset.n; job++; $('#res').hidden = true; layout(); } };
  $('#modeSeg').onclick = (e) => { const b = e.target.closest('button'); if (b && b.dataset.m !== mode) { save(); mode = b.dataset.m; job++; $('#res').hidden = true; layout(); } };
  $('#cmp').onclick = (e) => { const li = e.target.closest('li'); if (li) select(li.dataset.m); };
  $('#go').onclick = () => { if (stage.demo.owner !== $('#steps')) select(method); stage.fold(false); stage.seek(0); stage.play(); };
  layout();
  return () => { dead = true; off(); clearTimeout(timer); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
}
