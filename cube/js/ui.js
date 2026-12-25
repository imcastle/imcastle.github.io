// 頁面共用元件
import { parseAlg, algStr, countSTM } from './core/alg.js';
import { esc, pretty } from './view/stage.js';
import { icon } from './view/icons.js';

export { esc, pretty, icon };

// 示範按鈕：點了就把內容送上 3D 舞台並播放
const DEMOS = new Map();
let seq = 0;
export function demo(d, { pic = '', sub = '' } = {}) {
  const key = 'd' + ++seq;
  DEMOS.set(key, d);
  return `<button type="button" class="demo" data-demo="${key}"><span class="go">${icon('play')}</span><span><span class="t">${esc(d.title)}</span>${d.alg ? `<span class="alg">${esc(pretty(d.show || d.alg))}</span>` : ''}${sub ? `<span class="s">${sub}</span>` : ''}</span>${pic}</button>`;
}
export const demos = (list) => `<div class="demos">${list.join('')}</div>`;
export const register = (d) => { const key = 'd' + ++seq; DEMOS.set(key, d); return key; };
export const getDemo = (key) => DEMOS.get(key);
export const clearDemos = () => { DEMOS.clear(); };

// 階段清單，與舞台進度同步
export function stageList(el, stages, stage) {
  el.innerHTML = stages.map((s, i) => `<li data-k="${i}"><button type="button"><span class="t">${esc(s.title)}</span><span class="n">${countSTM(s.moves) || ''}</span><span class="alg">${esc(pretty(algStr(s.moves)))}</span></button></li>`).join('');
  const from = [];
  stages.reduce((n, s, i) => { from[i] = n; return n + s.moves.length; }, 0);
  el.onclick = (e) => { const li = e.target.closest('li'); if (li) { stage.pause(); stage.seek(from[+li.dataset.k]); stage.play(); } };
  const sync = () => {
    const mine = stage.demo && stage.demo.owner === el;
    const k = mine ? stage.stageAt(stage.i) : -1;
    [...el.children].forEach((li, i) => li.classList.toggle('on', i === k));
  };
  sync();
  return sync;
}

export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('cube.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('cube.' + k, JSON.stringify(v)); } catch { /* 無痕模式：不保存 */ } },
};

// 解題器：優先放在 Web Worker，失敗就在主執行緒執行
let worker; let local; let rid = 0;
const wait = new Map();
export function compute(req) {
  const inline = () => (local ??= import('./solve/index.js')).then((m) => m[req.fn](req));
  if (worker === undefined) {
    try {
      worker = new Worker(new URL('./solve/worker.js', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }) => { const w = wait.get(data.id); wait.delete(data.id); if (w) (data.error ? w.rej(new Error(data.error)) : w.res(data.result)); };
      worker.onerror = () => { worker = null; for (const w of wait.values()) w.fallback(); wait.clear(); };
    } catch { worker = null; }
  }
  if (!worker) return inline();
  return new Promise((res, rej) => {
    const id = ++rid;
    wait.set(id, { res, rej, fallback: () => inline().then(res, rej) });
    worker.postMessage({ id, ...req });
  });
}
export { parseAlg };
