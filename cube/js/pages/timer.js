import { compute, store, pretty, esc, toast } from '../ui.js';

export const name = '計時';

export const html = () => `
<h1>計時練習</h1>
<div class="row"><div class="seg" id="tSeg"><button type="button" data-n="3">3×3</button><button type="button" data-n="2">2×2</button></div><button type="button" class="btn" id="tNew">換一個打亂</button></div>
<p class="scr" id="tScr">產生打亂中…</p>
<p class="note">白色朝上、綠色朝前開始打亂，結果應該和 3D 方塊一樣。</p>
<button type="button" class="clock" id="clock"><b id="cv">0.00</b><span id="cs">按住空白鍵或按住這裡，變綠色後放開開始</span></button>
<div class="stats" id="stats"></div>
<ol class="times" id="times"></ol>
<div class="row"><button type="button" class="btn" id="tAll">顯示全部成績</button><button type="button" class="btn" id="tClr">清除這一組成績</button></div>`;

const fmt = (ms) => {
  if (ms === null || ms === undefined) return '–';
  if (ms === Infinity) return 'DNF';
  const c = Math.floor(ms / 10);
  const m = Math.floor(c / 6000);
  const s = ((c % 6000) / 100).toFixed(2);
  return m ? `${m}:${s.padStart(5, '0')}` : s;
};
const val = (t) => (t.p === 'dnf' ? Infinity : t.ms + (t.p === '+2' ? 2000 : 0));
// 去頭去尾平均；兩次以上 DNF 則整組 DNF
const avg = (list, n) => {
  if (list.length < n) return null;
  const v = list.slice(-n).map(val).sort((a, b) => a - b);
  const mid = v.slice(1, -1);
  return mid.includes(Infinity) ? Infinity : mid.reduce((a, b) => a + b, 0) / mid.length;
};

export function init(el, stage) {
  const $ = (s) => el.querySelector(s);
  let size = store.get('tsize', 3) === 2 ? 2 : 3;
  let all = store.get('times', { 2: [], 3: [] });
  let scr = '';
  let st = 'idle'; // idle → hold → ready → run
  let t0 = 0; let hold; let raf; let dead = false; let full = false; let stopped = 0;

  let turn = 0;
  async function next() {
    const mine = ++turn;
    scr = '';
    $('#tScr').textContent = '產生打亂中…';
    const show = (setup, note) => stage.load({ size, title: '打亂後的樣子', note, base: '', setup, alg: '', free: true, still: true });
    if (!stage.demo.still || stage.size !== size) show('', '產生打亂中…');
    const s = await compute({ fn: 'scramble', size });
    if (dead || mine !== turn) return;
    scr = s;
    $('#tScr').textContent = pretty(s);
    show(s, '照公式打亂後對一下。');
  }
  function paint() {
    el.querySelectorAll('#tSeg button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.n === size));
    const l = all[size];
    const ok = l.map(val).filter((v) => v !== Infinity);
    $('#stats').innerHTML = [['最佳', ok.length ? Math.min(...ok) : null], ['五次平均', avg(l, 5)], ['十二次平均', avg(l, 12)], ['總平均', ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null]].map(([t, v]) => `<div><b>${fmt(v)}</b><span>${t}</span></div>`).join('');
    $('#times').innerHTML = l.length ? l.map((t, i) => (!full && i < l.length - 20 ? '' : `<li data-i="${i}"><span class="note">${i + 1}</span><span class="v">${t.p === 'dnf' ? 'DNF' : fmt(val(t)) + (t.p === '+2' ? '+' : '')}</span><span class="q">${esc(pretty(t.s))}</span><span><button type="button" data-p="+2" aria-pressed="${t.p === '+2'}">+2</button><button type="button" data-p="dnf" aria-pressed="${t.p === 'dnf'}">DNF</button><button type="button" data-p="x">刪除</button></span></li>`)).reverse().join('') : '<li class="note" style="display:block;padding:14px 0">還沒有成績。解完第一次就會出現在這裡，連續五次會算平均。</li>';
    $('#tClr').hidden = !l.length;
    $('#tAll').hidden = full || l.length <= 20;
  }
  const save = () => { store.set('times', all); paint(); };
  const cls = (c, t) => { $('#clock').className = 'clock ' + c; if (t) $('#cs').textContent = t; };
  const HINT = matchMedia('(hover:hover)').matches ? '按住空白鍵或按住這裡，變綠色後放開開始' : '按住這裡，變綠色後放開開始';
  $('#cs').textContent = HINT;
  // 計時中只留下時間，避免分心
  const focus = (on) => document.body.classList.toggle('timing', on);
  function press() {
    if (st === 'run') {
      const ms = performance.now() - t0;
      cancelAnimationFrame(raf);
      st = 'stop';
      stopped = performance.now();
      $('#cv').textContent = fmt(ms);
      cls('', HINT);
      focus(false);
      all[size].push({ ms: Math.round(ms), p: '', s: scr, at: Date.now() });
      save();
      next();
      return;
    }
    if (st !== 'idle' || performance.now() - stopped < 350) return;
    st = 'hold';
    cls('hold', '繼續按住…');
    hold = setTimeout(() => { st = 'ready'; $('#cv').textContent = '0.00'; cls('ready', '放開開始'); }, 400);
  }
  function release() {
    clearTimeout(hold);
    if (st === 'ready') {
      st = 'run';
      t0 = performance.now();
      cls('', matchMedia('(hover:hover)').matches ? '按任何鍵停止' : '按任何地方停止');
      focus(true);
      const tick = () => { $('#cv').textContent = fmt(performance.now() - t0); if (st === 'run') raf = requestAnimationFrame(tick); };
      tick();
    } else if (st === 'hold') { st = 'idle'; cls('', HINT); } else if (st === 'stop') st = 'idle';
  }
  const kd = (e) => {
    if (st === 'run') { e.preventDefault(); if (!e.repeat) press(); return; }
    if (e.key === ' ' && !e.target.closest('input') && (!e.target.closest('button,a') || e.target.closest('#clock'))) { e.preventDefault(); if (!e.repeat) press(); }
  };
  const ku = (e) => { if (e.key === ' ' || st === 'stop') { if (st !== 'idle') e.preventDefault(); release(); } };
  addEventListener('keydown', kd);
  addEventListener('keyup', ku);
  const pd = (e) => { if (st === 'run') { e.preventDefault(); press(); } else if (e.target.closest && e.target.closest('#clock')) press(); };
  const pu = () => release();
  addEventListener('pointerdown', pd, true);
  addEventListener('pointerup', pu, true);
  addEventListener('pointercancel', pu, true);

  $('#tSeg').onclick = (e) => { const b = e.target.closest('button'); if (b && st === 'idle') { size = +b.dataset.n; store.set('tsize', size); full = false; paint(); next(); } };
  $('#tNew').onclick = next;
  const undo = (text) => { const old = all[size]; const n = size; toast(text, () => { all[n] = old; store.set('times', all); if (!dead) paint(); }); };
  $('#times').onclick = (e) => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    const i = +b.closest('li').dataset.i;
    const t = all[size][i];
    if (b.dataset.p === 'x') { undo(`已刪除第 ${i + 1} 次成績。`); all[size] = all[size].filter((_, k) => k !== i); } else t.p = t.p === b.dataset.p ? '' : b.dataset.p;
    save();
  };
  $('#tClr').onclick = () => { undo(`已清除 ${all[size].length} 次成績。`); all[size] = []; save(); };
  $('#tAll').onclick = () => { full = true; paint(); };
  all = { 2: all[2] || [], 3: all[3] || [] };
  paint();
  next();
  return () => {
    dead = true; focus(false); cancelAnimationFrame(raf); clearTimeout(hold);
    removeEventListener('keydown', kd); removeEventListener('keyup', ku);
    removeEventListener('pointerdown', pd, true); removeEventListener('pointerup', pu, true); removeEventListener('pointercancel', pu, true);
  };
}
