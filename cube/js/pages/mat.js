// 全螢幕的比賽計時器：觀察、雙手按住、放開開始、雙手停止、裁判判定
import { icon, awake, buzz } from '../ui.js';
import { fmt, cut, inspection } from '../core/times.js';

const HOLD = 550; // 雙手按住多久才亮綠燈
const KEYS = { KeyF: 'l', KeyJ: 'r' };
const keyboard = () => matchMedia('(hover:hover)').matches;

// 報秒：提示音一定有，裝置有英文語音時再念出來
function caller() {
  let ctx = null;
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { /* 沒有音效就只看文字 */ }
  const talk = window.speechSynthesis;
  talk?.getVoices();
  return {
    say(text) {
      if (ctx) {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.frequency.value = 880; g.gain.value = 0.14;
        o.connect(g).connect(ctx.destination);
        o.start(); o.stop(ctx.currentTime + 0.12);
      }
      if (talk?.getVoices().some((v) => v.lang.startsWith('en'))) { const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; talk.speak(u); }
    },
    end() { talk?.cancel(); ctx?.close(); },
  };
}

// 進行一次。回傳 { result: Promise<{ms,i,p}|null>, close }；取消時結果是 null
export function attempt({ inspect, sound, title }) {
  const el = document.createElement('dialog');
  el.id = 'mat';
  el.tabIndex = -1;
  el.setAttribute('aria-label', '比賽計時器');
  const pad = (side, name, key) => `<div class="pad" data-pad="${side}"><b>${name}</b><kbd>${key}</kbd></div>`;
  el.innerHTML = `
    <button type="button" class="close" aria-label="取消這次">${icon('x')}</button>
    ${pad('l', '左手', 'F')}
    <div class="unit">
      <p class="phase"></p>
      <b class="lcd">0.00</b>
      <div class="look" aria-hidden="true"><i></i><s style="left:${(8 / 17) * 100}%">8</s><s style="left:${(12 / 17) * 100}%">12</s><s style="left:${(15 / 17) * 100}%">15</s></div>
      <div class="lamps" aria-hidden="true"><i></i><i></i></div>
      <p class="tip" aria-live="polite"></p>
      <div class="judge"></div>
    </div>
    ${pad('r', '右手', 'J')}`;
  document.body.append(el);
  const $ = (s) => el.querySelector(s);
  const phase = $('.phase'); const lcd = $('.lcd'); const tip = $('.tip');
  const hands = { l: new Set(), r: new Set() };
  const calls = sound ? caller() : null;
  const sleep = awake();
  const how = keyboard() ? '同時按住 F 和 J（或空白鍵）' : '兩手各按住一邊';
  let st = 'look'; // look 觀察或準備 → hold → ready → run → stop → judge
  let clear = false; let begin = 0; let ms = 0; let i = ''; let raf = 0; let hold = 0; let judged = 0;
  const timers = [];
  let done;
  const result = new Promise((r) => { done = r; });

  const set = (s, text) => { st = s; el.dataset.st = s; if (text !== undefined) tip.textContent = text; };
  const wait = () => set('look', inspect ? `看好方塊放下，再${how}` : `${how}，亮綠燈後放開`);
  // 用事件本身的時間，不受畫面更新延遲影響
  const at = (e) => { const n = performance.now(); return e && e.timeStamp > 0 && Math.abs(n - e.timeStamp) < 1000 ? e.timeStamp : n; };
  const both = () => hands.l.size > 0 && hands.r.size > 0;

  function end(out) {
    cancelAnimationFrame(raf); clearTimeout(hold); timers.forEach(clearTimeout);
    calls?.end(); sleep();
    removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); removeEventListener('blur', lost);
    if (el.open) el.close();
    el.remove();
    done(out);
  }
  function show() {
    const now = performance.now();
    if (st === 'run') lcd.textContent = fmt(now - begin);
    else if (inspect && st !== 'stop' && st !== 'judge') {
      const t = now - begin; const p = inspection(t);
      lcd.textContent = p ? (p === 'dnf' ? 'DNF' : '+2') : Math.floor(t / 1000);
      el.dataset.late = p;
      $('.look i').style.width = `${Math.min(100, (t / 17000) * 100)}%`;
    }
    raf = requestAnimationFrame(show);
  }
  const light = () => { for (const k of 'lr') $(`[data-pad=${k}]`).classList.toggle('on', hands[k].size > 0); };

  function down(side, key, e) {
    if (st === 'judge') return;
    for (const k of side) hands[k].add(key);
    light();
    if (!both()) return;
    if (st === 'look') {
      set('hold', '繼續按住…');
      hold = setTimeout(() => { set('ready', '放開就開始'); buzz(25); }, HOLD);
    } else if (st === 'run' && clear) {
      ms = at(e) - begin;
      cancelAnimationFrame(raf);
      lcd.textContent = fmt(cut(ms));
      buzz(40);
      phase.textContent = '停止';
      set('stop', '放開雙手');
    }
  }
  function up(key, e, go = true) {
    const was = both();
    hands.l.delete(key); hands.r.delete(key);
    light();
    const none = !hands.l.size && !hands.r.size;
    if (none) clear = true;
    if (st === 'hold' && was) { clearTimeout(hold); wait(); }
    else if (st === 'ready' && was) {
      if (!go) { wait(); return; }
      const now = at(e);
      if (inspect) i = inspection(now - begin);
      timers.forEach(clearTimeout);
      begin = now;
      clear = none;
      phase.textContent = '計時中';
      set('run', keyboard() ? '同時按 F 和 J 停止（或空白鍵）' : '兩手同時按下停止');
    } else if (st === 'stop' && none) judge();
  }
  function judge() {
    judged = performance.now();
    phase.textContent = '裁判檢查';
    set('judge', i === 'dnf' ? '觀察超過 17 秒，這次是 DNF。' : `${i ? '觀察超過 15 秒，加 2 秒。' : ''}方塊復原了嗎？`);
    $('.judge').innerHTML = i === 'dnf' ? '<button type="button" data-p=""><b>知道了</b></button>'
      : '<button type="button" data-p=""><b>復原了</b><span>不加秒</span></button><button type="button" data-p="+2"><b>差一轉</b><span>+2 秒</span></button><button type="button" data-p="dnf"><b>沒復原</b><span>DNF</span></button>';
    $('.judge button').focus({ preventScroll: true });
  }

  el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    e.preventDefault();
    // 滑鼠只有一個指標，按下就當作兩手；觸控看按在哪一半
    down(e.pointerType === 'mouse' ? 'lr' : e.clientX < innerWidth / 2 ? 'l' : 'r', e.pointerId, e);
  });
  el.addEventListener('pointerup', (e) => up(e.pointerId, e));
  el.addEventListener('pointercancel', (e) => up(e.pointerId, e, false));
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.className === 'close') { end(null); return; }
    if (performance.now() - judged > 400) end({ ms: Math.round(ms), i, p: b.dataset.p });
  });
  el.addEventListener('cancel', (e) => { if (st === 'look' || st === 'hold' || st === 'ready') return; e.preventDefault(); });
  el.addEventListener('close', () => { if (el.isConnected) end(null); });
  const sideOf = (e) => (e.code === 'Space' ? 'lr' : KEYS[e.code]);
  function kd(e) {
    const s = sideOf(e);
    if (!s || st === 'judge' || (e.target.closest?.('button') && e.code === 'Space')) return;
    e.preventDefault();
    if (!e.repeat) down(s, e.code, e);
  }
  function ku(e) {
    if (!sideOf(e)) return;
    if (st !== 'judge') e.preventDefault();
    up(e.code, e);
  }
  // 切到別的視窗時收不到放開的訊號，直接當作手離開，但不要因此開始計時
  function lost() { for (const k of new Set([...hands.l, ...hands.r])) up(k, null, false); }
  addEventListener('keydown', kd, true);
  addEventListener('keyup', ku, true);
  addEventListener('blur', lost);

  el.dataset.kind = inspect ? 'look' : 'none';
  phase.textContent = inspect ? `${title}・觀察` : title;
  wait();
  el.showModal();
  el.focus();
  begin = performance.now();
  if (inspect) {
    for (const s of [8, 12]) timers.push(setTimeout(() => { calls?.say(`${s} seconds`); buzz(s === 8 ? 60 : [60, 90, 60]); phase.textContent = `${s} 秒！`; el.dataset.call = s; }, s * 1000));
    timers.push(setTimeout(() => { phase.textContent = '超過 15 秒，加 2 秒'; }, 15000), setTimeout(() => { phase.textContent = '超過 17 秒，DNF'; }, 17000));
  }
  show();
  return { result, close: () => end(null) };
}
