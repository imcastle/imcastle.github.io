import { Stage } from './view/stage.js';
import { getDemo, clearDemos } from './ui.js';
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

const PAGES = { start, basics, beginner, cfop, algs, two, blind, methods, solver, timer };
const NAV = Object.entries(PAGES).filter(([k]) => k !== 'start');
const ALIAS = { '2look': 'algs', f2l: 'algs', oll: 'algs', pll: 'algs', cll: 'algs', ortega: 'algs' };

const $ = (s) => document.querySelector(s);
const main = $('#main');
$('#nav').innerHTML = NAV.map(([k, p]) => `<a href="#${k}">${p.name}</a>`).join('');
const stage = new Stage($('#stage'));

// 手機版：可以把方塊收起來專心看文字
const fold = document.createElement('button');
fold.id = 'fold'; fold.type = 'button'; fold.textContent = '收起';
fold.onclick = () => { fold.textContent = document.body.classList.toggle('folded') ? '展開' : '收起'; measure(); };
$('#stage').append(fold);
const measure = () => document.documentElement.style.setProperty('--st', $('#stage').offsetHeight + 'px');
new ResizeObserver(measure).observe($('#stage'));

const FOOT = `<footer><p>所有公式都由程式逐條驗證，解題結果在顯示前會先模擬一次確認能復原。</p>
<p>延伸閱讀（英文）：<a href="https://www.speedsolving.com/wiki/">Speedsolving Wiki</a>、<a href="https://jperm.net/">J Perm</a>、<a href="https://ruwix.com/">Ruwix</a>、<a href="https://www.worldcubeassociation.org/">世界方塊協會 WCA</a></p>
<p>3D 繪圖使用 three.js（MIT 授權）。</p></footer>`;

let leave = null;
let current = '';
function route() {
  const hash = decodeURIComponent(location.hash.slice(1));
  const key = PAGES[hash] ? hash : ALIAS[hash] || 'start';
  if (hash && hash !== 'start' && !PAGES[hash] && !ALIAS[hash]) { // 頁內錨點
    if (current) return;
  }
  const same = key === current;
  if (same && key === 'algs') { PAGES.algs.show(hash); return; }
  if (leave) leave();
  leave = null;
  current = key;
  clearDemos();
  document.body.dataset.page = key;
  document.title = key === 'start' ? '方塊教室' : `${PAGES[key].name}｜方塊教室`;
  document.querySelectorAll('#nav a').forEach((a) => {
    const on = a.hash === '#' + key;
    if (on) { a.setAttribute('aria-current', 'page'); a.scrollIntoView({ block: 'nearest', inline: 'center' }); } else a.removeAttribute('aria-current');
  });
  stage.setLabels(null);
  main.innerHTML = PAGES[key].html(hash) + FOOT;
  leave = PAGES[key].init(main, stage, hash) || null;
  scrollTo(0, 0);
}

main.addEventListener('click', (e) => {
  const b = e.target.closest('[data-demo]');
  if (!b) return;
  const d = getDemo(b.dataset.demo);
  if (!d) return;
  main.querySelectorAll('[aria-current]').forEach((x) => x.removeAttribute('aria-current'));
  b.setAttribute('aria-current', 'true');
  if (document.body.classList.contains('folded')) fold.click();
  stage.load({ labels: null, ...d, play: d.play ?? true });
});

addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.target.closest('input,textarea,select')) return;
  if (document.body.dataset.page === 'timer') return;
  if (e.key === ' ' && e.target.closest('button,a')) return;
  if (stage.key(e)) e.preventDefault();
});
addEventListener('hashchange', route);
route();
window.cubeStage = stage; // 方便在主控台試玩
