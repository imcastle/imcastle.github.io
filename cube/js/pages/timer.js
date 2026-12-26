import { compute, store, pretty, esc, toast, awake, buzz, icon } from '../ui.js';
import { val, avg, best, range, fmt, sheet } from '../core/times.js';
import { attempt } from './mat.js';

export const name = '計時';

const EVENTS = { 3: { t: '3×3', size: 3 }, 2: { t: '2×2', size: 2 }, bf: { t: '3×3 盲解', size: 3, blind: true } };
let api = null;
export const show = (hash) => { if (hash === 'match') api?.mode('comp'); };

export const html = () => `
<h1>計時練習</h1>
<div class="row"><div class="seg" id="tMode"><button type="button" data-m="easy">簡單計時</button><button type="button" data-m="comp">比賽模式</button></div></div>
<div class="row"><div class="seg" id="tSeg">${['3', '2', 'bf'].map((k) => `<button type="button" data-n="${k}">${EVENTS[k].t}</button>`).join('')}</div><button type="button" class="btn" id="cSay"></button></div>
<div class="scrow"><p class="scr" id="tScr">產生打亂中…</p><button type="button" class="btn" id="tNew">${icon('reset')}換一個</button></div>
<p class="note">白色朝上、綠色朝前打亂，再和 3D 方塊對一下。</p>

<div id="easy">
<button type="button" class="clock" id="clock"><b id="cv">0.00</b><span id="cs"></span></button>
<div class="stats" id="stats"></div>
<ol class="times" id="times"></ol>
<div class="row"><button type="button" class="btn" id="tAll">顯示全部成績</button><button type="button" class="btn" id="tClr">清除這一組成績</button></div>
</div>

<div id="comp">
<div class="row cta"><button type="button" class="btn pri big" id="cGo"></button></div>
<p class="note" id="cHow"></p>
<h2>成績單</h2>
<ol class="times card" id="card"></ol>
<div class="stats three" id="cSum"></div>
<p id="cNote" aria-live="polite"></p>
<div class="row"><button type="button" class="btn" id="cNew">重新開始這一輪</button></div>
<div id="cOld"></div>
<h2>比賽規則重點</h2>
<ul>
<li><b>觀察 15 秒</b>：可以拿起來看，但不能轉。裁判在 8 秒和 12 秒報秒。滿 15 秒才開始加 2 秒，滿 17 秒就是 DNF。</li>
<li><b>開始</b>：方塊放在墊子上，手不能碰到方塊，掌心朝下放上計時器，亮綠燈後手離開就開始。</li>
<li><b>停止</b>：先放開方塊，再用雙手按停。沒放開就按、或只用一隻手，都加 2 秒。</li>
<li><b>停表後別再碰方塊</b>：裁判判定前碰到加 2 秒，轉了就是 DNF。</li>
<li><b>差一轉加 2 秒</b>：有一層歪超過 45° 就算差一轉；差兩轉以上是 DNF。</li>
<li><b>3×3、2×2 看平均</b>：五次去掉最好和最差，中間三次平均。一次 DNF 當作最差，兩次就沒有平均。</li>
<li><b>3×3 盲解看最佳</b>：五次取最好的一次。沒有觀察時間，手一離開計時器就開始算，記憶也包含在內。</li>
</ul>
<p>2027 年 1 月 2 日起，計時器改用四點感應：<b>手指按大的感應區、拇指按小的感應區</b>。平常練習就可以先養成這個手勢。</p>
<p class="note">依 <a href="https://www.worldcubeassociation.org/regulations/">WCA 規則</a> 2026 年 4 月版與 2027 年 1 月版整理。實際比賽以英文原文和現場代表的說明為準。</p>
</div>`;

const mark = (t) => (val(t) === Infinity ? 'DNF' : fmt(val(t)) + (t.i === '+2' || t.p === '+2' ? '+' : ''));
const tools = (t) => `<span><button type="button" data-p="+2" aria-pressed="${t.p === '+2'}">+2</button><button type="button" data-p="dnf" aria-pressed="${t.p === 'dnf'}">DNF</button><button type="button" data-p="x">刪除</button></span>`;
const stats = (list) => list.map(([t, v]) => `<div><b>${typeof v === 'string' ? v : fmt(v)}</b><span>${t}</span></div>`).join('');

export function init(el, stage, hash) {
  const $ = (s) => el.querySelector(s);
  let comp = hash === 'match' || store.get('tmode', 'easy') === 'comp';
  let ev = store.get('tsize', 3);
  if (!EVENTS[ev] || (EVENTS[ev].blind && !comp)) ev = 3;
  const size = () => EVENTS[ev].size;
  const all = { 2: [], 3: [], ...store.get('times', {}) };
  const rounds = store.get('comp', {});
  const cur = () => (rounds[ev] ??= { cur: [], old: [] });
  let scr = '';
  let st = 'idle'; // 簡單計時：idle → hold → ready → run
  let t0 = 0; let hold; let raf; let dead = false; let full = false; let stopped = 0; let sleep = null;
  let mat = null;

  /* 3D 方塊：平常擺成打亂後的樣子，也可以從復原狀態照公式慢慢轉一次 */
  let lit = null; // 跟著轉的時候手機不自動關螢幕
  const unwatch = () => { lit?.(); lit = null; };
  const result = (n, s) => { unwatch(); stage.load({ size: n, title: '打亂後的樣子', note: s ? '' : '產生打亂中…', base: '', setup: s, alg: '', free: true, still: true, act: s ? { icon: 'play', text: '看打亂過程', run: () => watch(n, s) } : null }); };
  function watch(n, s) {
    unwatch();
    lit = awake();
    stage.fold(false);
    stage.flip(false);
    stage.load({ size: n, title: '從復原開始打亂', note: '', base: '', setup: '', alg: s, speed: 0, rest: 0.9, lead: 1500, play: true, act: { icon: 'eye', text: '看打亂結果', run: () => result(n, s) } });
  }

  let turn = 0;
  async function next() {
    const mine = ++turn;
    const n = size();
    scr = '';
    $('#tScr').textContent = '產生打亂中…';
    unwatch();
    if (!stage.demo.still || stage.size !== n) result(n, '');
    const s = await compute({ fn: 'scramble', size: n });
    if (dead || mine !== turn) return;
    scr = s;
    $('#tScr').textContent = pretty(s);
    result(n, s);
  }

  /* ---- 簡單計時 ---- */
  function paint() {
    const l = all[ev] || [];
    const ok = l.map(val).filter((v) => v !== Infinity);
    $('#stats').innerHTML = stats([['最佳', best(l)], ['五次平均', avg(l, 5)], ['十二次平均', avg(l, 12)], ['總平均', ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null]]);
    $('#times').innerHTML = l.length ? l.map((t, i) => (!full && i < l.length - 20 ? '' : `<li data-i="${i}"><span class="note">${i + 1}</span><span class="v">${mark(t)}</span><span class="q">${esc(pretty(t.s))}</span>${tools(t)}</li>`)).reverse().join('') : '<li class="note" style="display:block;padding:14px 0">還沒有成績。解完第一次就會出現在這裡，連續五次會算平均。</li>';
    $('#tClr').hidden = !l.length;
    $('#tAll').hidden = full || l.length <= 20;
  }
  const save = () => { store.set('times', all); paint(); };
  const cls = (c, t) => { $('#clock').className = 'clock ' + c; if (t) $('#cs').textContent = t; };
  const mouse = matchMedia('(hover:hover)').matches;
  const HINT = mouse ? '按住空白鍵或按住這裡，變綠色後放開開始' : '按住這裡，變綠色後放開開始';
  $('#cs').textContent = HINT;
  // 計時中只留下時間，避免分心
  const focus = (on) => { document.body.classList.toggle('timing', on); sleep?.(); sleep = on ? awake() : null; };
  function press() {
    if (st === 'run') {
      const ms = performance.now() - t0;
      cancelAnimationFrame(raf);
      st = 'stop';
      stopped = performance.now();
      $('#cv').textContent = fmt(ms);
      buzz(40);
      cls('', HINT);
      focus(false);
      all[ev].push({ ms: Math.round(ms), p: '', s: scr, at: Date.now() });
      save();
      next();
      return;
    }
    if (st !== 'idle' || performance.now() - stopped < 350) return;
    stage.pause();
    st = 'hold';
    cls('hold', '繼續按住…');
    hold = setTimeout(() => { st = 'ready'; $('#cv').textContent = '0.00'; cls('ready', '放開開始'); buzz(25); }, 400);
  }
  function release() {
    clearTimeout(hold);
    if (st === 'ready') {
      st = 'run';
      t0 = performance.now();
      cls('', mouse ? '按任何鍵停止' : '按任何地方停止');
      focus(true);
      const tick = () => { $('#cv').textContent = fmt(performance.now() - t0); if (st === 'run') raf = requestAnimationFrame(tick); };
      tick();
    } else if (st === 'hold') { st = 'idle'; cls('', HINT); } else if (st === 'stop') st = 'idle';
  }
  const kd = (e) => {
    if (mat) return;
    if (st === 'run') { e.preventDefault(); if (!e.repeat) press(); return; }
    if (e.key !== ' ' || e.target.closest('input') || (e.target.closest('button,a') && !e.target.closest('#clock'))) return;
    e.preventDefault();
    if (e.repeat) return;
    if (comp) go(); else press();
  };
  const ku = (e) => { if (!comp && (e.key === ' ' || st === 'stop')) { if (st !== 'idle') e.preventDefault(); release(); } };
  addEventListener('keydown', kd);
  addEventListener('keyup', ku);
  const pd = (e) => { if (st === 'run') { e.preventDefault(); press(); } else if (e.target.closest && e.target.closest('#clock')) press(); };
  const pu = () => release();
  addEventListener('pointerdown', pd, true);
  addEventListener('pointerup', pu, true);
  addEventListener('pointercancel', pu, true);

  const undo = (text, back) => toast(text, () => { back(); if (!dead) refresh(); });
  $('#times').onclick = (e) => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    const i = +b.closest('li').dataset.i;
    const t = all[ev][i];
    if (b.dataset.p === 'x') { const n = ev; const old = all[n]; undo(`已刪除第 ${i + 1} 次成績。`, () => { all[n] = old; store.set('times', all); }); all[n] = old.filter((_, k) => k !== i); } else t.p = t.p === b.dataset.p ? '' : b.dataset.p;
    save();
  };
  $('#tClr').onclick = () => { const n = ev; const old = all[n]; undo(`已清除 ${old.length} 次成績。`, () => { all[n] = old; store.set('times', all); }); all[n] = []; save(); };
  $('#tAll').onclick = () => { full = true; paint(); };

  /* ---- 比賽模式 ---- */
  const say = () => store.get('say', true);
  function card() {
    const e = EVENTS[ev];
    const { cur: l, old } = cur();
    const n = l.length;
    const v = l.map(val);
    const lo = n === 5 && !e.blind ? v.indexOf(Math.min(...v)) : -1;
    const hi = n === 5 && !e.blind ? v.lastIndexOf(Math.max(...v)) : -1;
    $('#cGo').textContent = n === 5 ? '開始新的一輪' : `第 ${n + 1} 次：${e.blind ? '準備好了' : '開始觀察'}`;
    $('#cSay').textContent = `報秒聲：${say() ? '開' : '關'}`;
    $('#cSay').setAttribute('aria-pressed', say());
    $('#cHow').textContent = `${e.blind ? '按下後雙手放好，亮綠燈後放開就開始算時間。' : '先打亂方塊，按下後開始 15 秒觀察。'}${mouse ? '左手按 F、右手按 J，或用空白鍵代替雙手。' : '手機平放在桌上，兩手各按住螢幕一邊。'}`;
    $('#card').innerHTML = [0, 1, 2, 3, 4].map((i) => {
      const t = l[i];
      if (!t) return `<li><span class="note">${i + 1}</span><span class="v">–</span><span class="q"></span><span></span></li>`;
      return `<li data-i="${i}"><span class="note">${i + 1}</span><span class="v">${i === lo || (i === hi && hi !== lo) ? `(${mark(t)})` : mark(t)}</span><span class="q">${sheet(t)}</span>${tools(t)}</li>`;
    }).join('');
    const top = Math.min(...[...old.map((r) => r.a), l].map((a) => (e.blind ? best(a) : avg(a, 5)) ?? Infinity));
    $('#cSum').innerHTML = stats([
      e.blind ? ['這一輪最佳', best(l)] : ['五次平均', avg(l, 5)],
      e.blind ? ['成功次數', `${v.filter((x) => x !== Infinity).length}/${n}`] : ['這一輪最佳', best(l)],
      [e.blind ? '歷來最佳' : '歷來最佳平均', top === Infinity ? null : top],
    ]);
    let note = '';
    if (n === 4 && !e.blind) { const [a, b] = range(l); note = a === Infinity ? '已經有兩次 DNF，這一輪不會有平均。' : `還剩一次，平均會落在 ${fmt(a)} 到 ${fmt(b)} 之間。`; }
    if (n === 5) note = e.blind ? `這一輪的最佳成績是 ${fmt(best(l))}。` : `這一輪的平均是 ${fmt(avg(l, 5))}。括號是去掉的最好與最差。`;
    $('#cNote').textContent = note;
    $('#cNew').hidden = !n || n === 5;
    $('#cOld').innerHTML = old.length ? `<h2>之前幾輪</h2><ol class="times past">${old.map((r, i) => ({ r, i })).slice(-12).reverse().map(({ r, i }) => `<li><span class="note">${i + 1}</span><span class="v">${fmt(e.blind ? best(r.a) : avg(r.a, 5))}</span><span class="q">${r.a.map(mark).join('、')}</span><span class="note">${new Date(r.at).toLocaleDateString('zh-TW', { month: 'numeric', day: 'numeric' })}</span></li>`).join('')}</ol>` : '';
  }
  const saveComp = () => { store.set('comp', rounds); card(); };
  async function go() {
    if (mat) return;
    const c = cur();
    if (c.cur.length === 5) { c.old = [...c.old, { at: Date.now(), a: c.cur }].slice(-60); c.cur = []; saveComp(); return; }
    if (!scr) return;
    stage.pause();
    const s = scr;
    mat = attempt({ inspect: !EVENTS[ev].blind, sound: say(), title: `第 ${c.cur.length + 1} 次` });
    const r = await mat.result;
    mat = null;
    if (dead) return;
    $('#cGo').focus({ preventScroll: true });
    if (!r) { toast('這次取消了，不列入成績。'); return; }
    c.cur = [...c.cur, { ...r, s, at: Date.now() }];
    saveComp();
    next();
  }
  $('#cGo').onclick = go;
  $('#cSay').onclick = () => { store.set('say', !say()); card(); };
  const swap = (text, list) => { const c = cur(); const old = c.cur; undo(text, () => { c.cur = old; store.set('comp', rounds); }); c.cur = list; saveComp(); };
  $('#cNew').onclick = () => swap('這一輪已清空。', []);
  $('#card').onclick = (e) => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    const i = +b.closest('li').dataset.i;
    const t = cur().cur[i];
    if (b.dataset.p === 'x') { swap(`已刪除第 ${i + 1} 次。`, cur().cur.filter((_, k) => k !== i)); return; }
    t.p = t.p === b.dataset.p ? '' : b.dataset.p;
    saveComp();
  };

  /* ---- 切換 ---- */
  function refresh() {
    el.querySelectorAll('#tMode button').forEach((b) => b.setAttribute('aria-pressed', (b.dataset.m === 'comp') === comp));
    el.querySelectorAll('#tSeg button').forEach((b) => { b.setAttribute('aria-pressed', b.dataset.n === String(ev)); b.hidden = b.dataset.n === 'bf' && !comp; });
    $('#easy').hidden = comp;
    $('#comp').hidden = !comp;
    $('#cSay').hidden = !comp || Boolean(EVENTS[ev].blind);
    if (comp) card(); else paint();
  }
  function pick(k) {
    if (st !== 'idle') return;
    const n = size();
    ev = k; full = false;
    store.set('tsize', ev);
    refresh();
    if (size() !== n || !scr) next();
  }
  api = { mode: (m) => {
    if (st !== 'idle') return;
    comp = m === 'comp';
    store.set('tmode', m);
    if (!comp && EVENTS[ev].blind) pick(3); else refresh();
  } };
  $('#tMode').onclick = (e) => { const b = e.target.closest('button'); if (b) api.mode(b.dataset.m); };
  $('#tSeg').onclick = (e) => { const b = e.target.closest('button'); if (b) pick(b.dataset.n === 'bf' ? 'bf' : +b.dataset.n); };
  $('#tNew').onclick = next;
  if (hash === 'match') store.set('tmode', 'comp');
  refresh();
  next();
  return () => {
    dead = true; api = null; unwatch(); mat?.close(); focus(false); cancelAnimationFrame(raf); clearTimeout(hold);
    removeEventListener('keydown', kd); removeEventListener('keyup', ku);
    removeEventListener('pointerdown', pd, true); removeEventListener('pointerup', pu, true); removeEventListener('pointercancel', pu, true);
  };
}
