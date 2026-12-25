import { register, store, icon, esc, pretty } from '../ui.js';
import { topView, isoView, caseState, showF2L } from '../view/diagram.js';
import { OLL, OLL_GROUPS } from '../data/oll.js';
import { PLL, PLL_GROUPS } from '../data/pll.js';
import { F2L, F2L_GROUPS } from '../data/f2l.js';
import { CLL, CLL_GROUPS, ORTEGA_OLL, PBL } from '../data/two.js';

export const name = '公式圖鑑';

const two = [
  ...OLL.filter((o) => o.tl || o.n === 2).map((o) => ({ ...o, group: [2, 44, 45].includes(o.n) ? 'eo' : 'co', nm: { 2: '一點', 44: 'L 形', 45: '一字' }[o.n] || o.name })),
  ...PLL.filter((p) => p.tl).map((p) => ({ ...p, id: p.id, group: ['T', 'Y'].includes(p.id) ? 'cp' : 'ep', nm: `${p.id} perm` })),
];
const SETS = {
  '2look': { tab: '二步法 16', title: '二步 OLL／PLL', list: two, intro: '速解的第一站。16 條就能解完整個頂層。', groups: [['eo', '1. 黃十字', '只看邊塊。'], ['co', '2. 翻角塊', '十字完成後的七種。'], ['cp', '3. 換角塊', '找車頭燈。'], ['ep', '4. 換邊塊', '最後一步。']], pic: (c) => topView(caseState(c.alg), ['cp', 'ep'].includes(c.group) ? 'pll' : c.group === 'eo' ? 'eo' : 'oll'), mask: (c) => (['cp', 'ep'].includes(c.group) ? 'pll' : c.group === 'eo' ? 'eo' : 'oll') },
  f2l: { tab: 'F2L 41', title: 'F2L 前兩層', list: F2L, intro: '以右前方的槽為準，亮色的是要配對的角塊與邊塊。', groups: F2L_GROUPS, pic: (c) => isoView(caseState(c.alg), showF2L), mask: () => 'f2l' },
  oll: { tab: 'OLL 57', title: 'OLL 頂面翻色', list: OLL, intro: '俯視圖。黃色格是朝上的黃色，外圈的黃條是朝側面的黃色。', groups: OLL_GROUPS, pic: (c) => topView(caseState(c.alg), 'oll'), mask: () => 'oll' },
  pll: { tab: 'PLL 21', title: 'PLL 頂層歸位', list: PLL.map((p) => ({ ...p, nm: `${p.id} perm` })), intro: '俯視圖。箭頭是方塊要去的位置，外圈是側面顏色。', groups: PLL_GROUPS, pic: (c) => topView(caseState(c.alg), 'pll'), mask: () => 'pll' },
  ortega: { tab: '2×2 Ortega 12', title: '2×2 Ortega', size: 2, list: [...ORTEGA_OLL.map((c) => ({ ...c, group: 'o' })), ...PBL.map((c) => ({ ...c, group: 'p' }))], intro: '底面先做成同一色（側面不用對），再用這 12 條。', groups: [['o', '翻頂面', '底面會保持同色。'], ['p', '兩層一起歸位', '看車頭燈決定用哪一條。']], pic: (c) => (c.group === 'o' ? topView(caseState(c.alg), 'oll', 2) : isoView(caseState(c.alg), undefined, 2)), mask: () => 'all' },
  cll: { tab: '2×2 CLL 40', title: '2×2 CLL', size: 2, list: CLL, intro: '第一層完成後，一條公式同時翻面加歸位。外圈是側面顏色，角度要完全一樣才能開始。', groups: CLL_GROUPS, pic: (c) => topView(caseState(c.alg), 'full', 2), mask: () => 'all' },
};
const keyOf = (set, c) => `${set}:${c.id}`;
const canon = (k) => k.replace(/^2look:(OLL|.*)/, (m, r) => (r.startsWith('OLL') ? 'oll:' : 'pll:') + r);

let set = 'pll';
let known = {};
let onlyNew = false;
let api = null;

export const html = () => `
<h1>公式圖鑑</h1>
<p class="lead">點圖就會在 3D 方塊上從那個狀況開始示範。背起來的標記「已學會」，進度會存在這台裝置。</p>
<div class="tabs" role="tablist" id="tabs">${Object.entries(SETS).map(([k, s]) => `<button type="button" role="tab" data-set="${k}">${s.tab}</button>`).join('')}</div>
<div id="set"></div>`;

function paint(el, stage) {
  const s = SETS[set];
  el.querySelectorAll('#tabs button').forEach((b) => { const on = b.dataset.set === set; b.setAttribute('aria-selected', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'center' }); });
  const isKnown = (c) => Boolean(known[canon(keyOf(set, c))]);
  const n = s.list.filter(isKnown).length;
  const box = el.querySelector('#set');
  const payload = (c) => ({ title: c.nm || (c.name ? `${c.id} ${c.name}` : c.id), note: c.note || '', alg: c.alg, mask: s.mask(c), size: s.size });
  box.innerHTML = `<h2 style="margin-top:26px">${s.title}</h2><p>${s.intro}</p>
    <div class="prog"><span>已學會 <b>${n}</b> / ${s.list.length}</span><span class="meter"><i style="width:${(n / s.list.length) * 100}%"></i></span></div>
    <div class="row"><button type="button" class="btn pri" id="quiz">隨機考我一題</button><button type="button" class="btn" id="only" aria-pressed="${onlyNew}">${onlyNew ? '顯示全部' : '只看還沒學會的'}</button></div>
    ${s.groups.map(([g, t, d]) => {
    const list = s.list.filter((c) => c.group === g && !(onlyNew && isKnown(c)));
    return list.length ? `<h3>${t}</h3><p class="note">${d}</p><div class="cases">${list.map((c) => `
      <article class="case" data-key="${esc(keyOf(set, c))}"><button type="button" class="pic" data-demo="${register(payload(c))}">${s.pic(c)}<span class="nm">${esc(c.nm || c.id)}${c.name && !c.nm ? `<br>${esc(c.name)}` : ''}</span><span class="alg">${esc(pretty(c.alg))}</span></button>
      ${c.note ? `<p class="note">${esc(c.note)}</p>` : ''}${c.alt ? `<button type="button" class="know" data-demo="${register({ ...payload(c), alg: c.alt })}">另一條：${esc(pretty(c.alt))}</button>` : ''}
      <button type="button" class="know" data-know aria-pressed="${isKnown(c)}">${icon('check')}<span>${isKnown(c) ? '已學會' : '標記為學會'}</span></button></article>`).join('')}</div>` : '';
  }).join('')}`;
  if (onlyNew && n === s.list.length) box.insertAdjacentHTML('beforeend', '<p class="good">這一組全部學會了。</p>');
  box.querySelector('#quiz').onclick = () => {
    const pool = s.list.filter((c) => !isKnown(c));
    const from = pool.length ? pool : s.list;
    const c = from[Math.floor(Math.random() * from.length)];
    const d = payload(c);
    // 頂層類的題目隨機轉個方向，練習從任何角度認出來
    const u = set === 'f2l' ? '' : ['', 'U ', 'U2 ', "U' "][Math.floor(Math.random() * 4)];
    stage.load({ ...d, alg: u + d.alg, hidden: true, labels: null });
  };
  box.querySelector('#only').onclick = () => { onlyNew = !onlyNew; paint(el, stage); };
}

export function show(hash) {
  if (SETS[hash]) set = hash;
  if (api) api();
}

export function init(el, stage, hash) {
  if (SETS[hash]) set = hash;
  known = store.get('known', {});
  api = () => paint(el, stage);
  api();
  el.querySelector('#tabs').onclick = (e) => {
    const b = e.target.closest('[data-set]');
    if (!b) return;
    if (location.hash === '#' + b.dataset.set) show(b.dataset.set); else location.hash = b.dataset.set;
  };
  const click = (e) => {
    const card = e.target.closest('.case');
    if (!card) return;
    if (e.target.closest('[data-know]')) {
      const k = canon(card.dataset.key);
      if (known[k]) delete known[k]; else known[k] = 1;
      store.set('known', known);
      const on = Boolean(known[k]);
      const b = card.querySelector('[data-know]');
      b.setAttribute('aria-pressed', on);
      b.querySelector('span').textContent = on ? '已學會' : '標記為學會';
      const s = SETS[set];
      const n = s.list.filter((c) => known[canon(keyOf(set, c))]).length;
      el.querySelector('.prog b').textContent = n;
      el.querySelector('.meter i').style.width = `${(n / s.list.length) * 100}%`;
      return;
    }
    el.querySelectorAll('.case.on').forEach((c) => c.classList.remove('on'));
    card.classList.add('on');
  };
  el.addEventListener('click', click);
  const c = SETS[set].list[0];
  stage.load({ title: c.nm || c.id, note: c.note || SETS[set].intro, alg: c.alg, mask: SETS[set].mask(c), size: SETS[set].size });
  return () => { api = null; el.removeEventListener('click', click); };
}
