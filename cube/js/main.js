import { Stage } from './view/stage.js';
import { getDemo, clearDemos, store, icon, esc, stacked } from './ui.js';
import * as start from './pages/start.js';
import * as basics from './pages/basics.js';
import * as beginner from './pages/beginner.js';
import * as cfop from './pages/cfop.js';
import * as algs from './pages/algs.js';
import * as blind from './pages/blind.js';
import * as methods from './pages/methods.js';
import * as two from './pages/two.js';
import * as solver from './pages/solver.js';
import * as timer from './pages/timer.js';
import * as tips from './pages/tips.js';

const PAGES = { start, basics, beginner, cfop, two, blind, methods, tips, algs, solver, timer };
const LESSONS = ['basics', 'beginner', 'cfop', 'two', 'blind', 'methods', 'tips'];
const TOOLS = ['algs', 'solver', 'timer'];
const FOLLOW = ['basics', 'beginner', 'cfop', 'two', 'blind', 'tips']; // 捲到哪一節，方塊就擺成那一節
const ALIAS = { '2look': 'algs', f2l: 'algs', oll: 'algs', pll: 'algs', cll: 'algs', ortega: 'algs', match: 'timer' };

const $ = (s) => document.querySelector(s);
const main = $('#main');
const link = (k) => `<a href="#${k}">${PAGES[k].name}</a>`;
$('#nav').innerHTML = `${LESSONS.map(link).join('')}<i></i>${TOOLS.map(link).join('')}`;
const stage = new Stage($('#stage'));

// 固定在上方的元件有多高，跳到段落時才不會被蓋住
const measure = () => {
  const css = document.documentElement.style;
  css.setProperty('--st', $('#stage').offsetHeight + 'px');
  css.setProperty('--toc', ($('#main .toc')?.offsetHeight || 0) + 'px');
};
new ResizeObserver(measure).observe($('#stage'));
new ResizeObserver(measure).observe(main);

const FOOT = `<footer><p>所有公式都由程式逐條驗證，解題結果在顯示前會先模擬一次確認能復原。</p>
<p>延伸閱讀（英文）：<a href="https://www.speedsolving.com/wiki/">Speedsolving Wiki</a>、<a href="https://jperm.net/">J Perm</a>、<a href="https://ruwix.com/">Ruwix</a>、<a href="https://www.worldcubeassociation.org/">世界方塊協會 WCA</a></p>
<p>3D 繪圖使用 three.js（MIT 授權）。</p></footer>`;

let leave = null;
let current = '';

/* ---- 頁內目錄：標題加上 data-s 就會列入 ---- */
let sections = [];
let here = -1;
function contents(base) {
  main.querySelector('.toc')?.remove();
  sections = [...main.querySelectorAll('[data-s]')];
  here = null;
  if (sections.length > 1) {
    sections.forEach((h, i) => { h.id = `${base}-${i + 1}`; });
    sections[0].insertAdjacentHTML('beforebegin', `<nav class="toc" aria-label="本頁目錄">${sections.map((h) => `<a href="#${h.id}">${esc(h.dataset.s)}</a>`).join('')}</nav>`);
  } else sections = [];
  marks();
  measure();
  where();
}
// 已完成的步驟打勾
function marks() {
  main.querySelectorAll('.toc a').forEach((a, i) => a.classList.toggle('ok', 'done' in sections[i].dataset));
}
function where() {
  let top = stacked() ? $('#stage').getBoundingClientRect().bottom : $('#bar').offsetHeight;
  top += (innerHeight - top) * 0.4;
  let i = -1;
  if (scrollY > 40) sections.forEach((h, k) => { if (h.getBoundingClientRect().top < top) i = k; });
  if (i === here) return;
  here = i;
  const toc = main.querySelector('.toc');
  toc?.querySelectorAll('a').forEach((a, k) => {
    if (k !== i) { a.removeAttribute('aria-current'); return; }
    a.setAttribute('aria-current', 'true');
    toc.scrollLeft = a.offsetLeft - (toc.clientWidth - a.offsetWidth) / 2;
  });
  label();
  if (LESSONS.includes(current)) store.set('last', { hash: i < 0 ? current : sections[i].id, page: PAGES[current].name, part: i < 0 ? '' : sections[i].dataset.s });
}
function label() {
  $('#where').textContent = current === 'start' ? '選單' : PAGES[current].name + (sections[here] ? `・${sections[here].dataset.s}` : '');
}

// 方塊閒著的時候，換成目前這一節的第一個示範
let shown = -1;
function follow() {
  if (!FOLLOW.includes(current) || here < 0 || here === shown) return;
  if (stage.playing || stage.demo.hold || (stage.i > 0 && (stage.freeMode || stage.i < stage.moves.length))) return;
  shown = here;
  const all = [...main.querySelectorAll('[data-s],[data-demo]')];
  const at = all.indexOf(sections[here]);
  const end = here + 1 < sections.length ? all.indexOf(sections[here + 1]) : all.length;
  const mine = all.slice(at + 1, end).filter((x) => x.dataset.demo);
  if (mine.length && !mine.some((x) => x.hasAttribute('aria-current'))) show(mine[0], false);
}

/* ---- 示範按鈕 ---- */
let active = null;
function show(b, play) {
  const d = getDemo(b.dataset.demo);
  if (!d) return;
  if (play && active === b && stage.demo.src === d && d.alg) { stage.toggle(); return; }
  main.querySelectorAll('[data-demo][aria-current]').forEach((x) => x.removeAttribute('aria-current'));
  mark('play');
  active = b;
  b.setAttribute('aria-current', 'true');
  if (play) stage.fold(false);
  stage.load({ labels: null, ...d, src: d, play: play && (d.play ?? true), quiet: !play });
}
function mark(ic) {
  const go = active?.querySelector('.go');
  if (go && go.dataset.ic !== ic) { go.dataset.ic = ic; go.innerHTML = icon(ic); }
}
stage.on(() => {
  if (!active) return;
  if (stage.demo.src !== getDemo(active.dataset.demo)) { mark('play'); active.removeAttribute('aria-current'); active = null; return; }
  mark(stage.playing ? 'pause' : stage.moves.length && stage.i >= stage.moves.length ? 'replay' : 'play');
});
main.addEventListener('click', (e) => {
  const b = e.target.closest('[data-demo]');
  if (b) { shown = here; show(b, true); }
});

/* ---- 路由 ---- */
history.scrollRestoration = 'manual';
const keep = () => { try { history.replaceState({ y: scrollY }, ''); } catch { /* 無法記錄就從頁首開始 */ } };
const pageOf = (h) => (PAGES[h] ? h : ALIAS[h]);
function route(first) {
  const hash = decodeURIComponent(location.hash.slice(1));
  const base = pageOf(hash) ? hash : hash.replace(/-\d+$/, '');
  if (hash && !pageOf(base) && current) return; // 頁內錨點（例如「跳到內容」）
  const key = pageOf(base) || 'start';
  const y = history.state?.y;
  if (key !== current) {
    if (leave) leave();
    leave = null;
    active = null;
    shown = -1;
    current = key;
    clearDemos();
    document.body.classList.remove('typing');
    document.body.dataset.page = key;
    document.title = key === 'start' ? '方塊教室' : `${PAGES[key].name}｜方塊教室`;
    document.querySelectorAll('#nav a').forEach((a) => (a.hash === '#' + key ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    stage.setLabels(null);
    main.innerHTML = PAGES[key].html(base) + FOOT;
    leave = PAGES[key].init(main, stage, base) || null;
    contents(key === 'algs' ? algs.current() : key);
    if (first !== true) main.focus({ preventScroll: true });
    if (y === undefined && hash === base) scrollTo(0, 0);
  } else if (key === 'timer' || (key === 'algs' && ALIAS[base] && base !== algs.current())) PAGES[key].show(base);
  if (y !== undefined) scrollTo(0, y); else if (hash !== base) document.getElementById(hash)?.scrollIntoView();
  where();
}
main.addEventListener('sections', (e) => contents(e.detail));
main.addEventListener('marks', marks);

/* ---- 直式手機：往下讀就收起頂列，往回捲再出現 ---- */
const root = document.documentElement;
let turnY = 0; // 這次往同一個方向捲的起點
let lastY = 0;
let down = false;
function tuck() {
  const y = Math.max(0, Math.min(scrollY, root.scrollHeight - innerHeight)); // 忽略回彈
  if (y === lastY) return;
  if (down !== y > lastY) { down = !down; turnY = lastY; }
  lastY = y;
  if (y < 60 || !stacked()) root.classList.remove('deep');
  else if (Math.abs(y - turnY) > (down ? 24 : 36)) root.classList.toggle('deep', down);
}
$('#bar').addEventListener('focusin', () => root.classList.remove('deep'));

/* ---- 手機打字時先收起方塊，鍵盤跳出來才看得到輸入框 ---- */
let typing;
main.addEventListener('focusin', (e) => {
  clearTimeout(typing);
  if (e.target.matches('input') && stacked()) document.body.classList.add('typing');
});
// 等點擊完成再展開，按鈕才不會在手指下移動
main.addEventListener('focusout', () => { typing = setTimeout(() => document.body.classList.remove('typing'), 260); });
main.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input')) e.target.blur(); });

let tick = 0; let rest;
addEventListener('scroll', () => {
  if (!tick) tick = requestAnimationFrame(() => { tick = 0; tuck(); where(); });
  clearTimeout(rest);
  rest = setTimeout(() => { keep(); follow(); }, 160);
}, { passive: true });
addEventListener('click', (e) => { if (e.target.closest?.('a[href^="#"]')) keep(); }, true);

/* ---- 選單（窄螢幕） ---- */
const sheet = $('#sheet');
$('#menu').onclick = () => {
  const group = (t, list) => `<h2>${t}</h2><div class="g">${list.map((k) => `<a href="#${k}"${k === current ? ' aria-current="page"' : ''}>${PAGES[k].name}</a>`).join('')}</div>`;
  sheet.innerHTML = `<div><button type="button" class="close" aria-label="關閉選單">${icon('x')}</button>
    ${sections.length ? `<h2>這一頁</h2><div class="g sm">${sections.map((h, i) => `<a href="#${h.id}"${i === here ? ' aria-current="true"' : ''}>${esc(h.dataset.s)}</a>`).join('')}</div>` : ''}
    ${group('教學', LESSONS)}${group('工具', TOOLS)}</div>`;
  sheet.showModal();
};
sheet.onclick = (e) => { if (e.target === sheet || e.target.closest('a,.close')) sheet.close(); };

addEventListener('keydown', (e) => {
  if (e.defaultPrevented || sheet.open || e.target.closest('input,textarea,select')) return;
  if (document.body.dataset.page === 'timer') return;
  if (e.key === ' ' && e.target.closest('button,a')) return;
  if (stage.key(e)) e.preventDefault();
});
addEventListener('hashchange', route);
route(true);
window.cubeStage = stage; // 方便在主控台試玩
