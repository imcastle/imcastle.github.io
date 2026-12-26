// 固定舞台（寬螢幕在左側、直式手機在上方）：一顆 3D 方塊＋公式播放器，全站共用。
import { solved, applyMove, applyMoves, colorOf, isSolved } from '../core/cube.js';
import { parseAlg, invertMoves, moveStr, mk } from '../core/alg.js';
import { MASKS } from './masks.js';
import { HEX } from './colors.js';
import { icon } from './icons.js';
import { describe } from './words.js';

const TURN_FACE = { M: 'L', E: 'D', S: 'F', x: 'R', y: 'U', z: 'F' };
const CENTER = { U: 4, R: 13, F: 22, D: 31, L: 40, B: 49 };
const SPEEDS = [['慢速', 900], ['中速', 480], ['快速', 230], ['極速', 110]];
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pretty = (s) => s.replace(/'/g, '′').replace(/\)(\d)/g, ')×$1');

// 公式 → 轉動代號方塊（底部色條 = 當下被轉那一面的中心顏色）
export function tokensHtml(moves, state, { strips = true, from = 0 } = {}) {
  let s = state;
  let g = 0;
  let out = '';
  moves.forEach((m, i) => {
    if (m.g !== g) { if (g) out += '</span>'; if (m.g) out += '<span class="grp">'; g = m.g; }
    const f = TURN_FACE[m.base] || m.base.toUpperCase();
    const c = strips ? HEX[colorOf(s[CENTER[f]])] : 'transparent';
    out += `<button type="button" class="mv${'xyz'.includes(m.base) ? ' rot' : ''}" data-i="${from + i + 1}" style="--c:${c}">${pretty(moveStr(m))}</button>`;
    s = applyMove(s, m);
  });
  return out + (g ? '</span>' : '');
}

export class Stage {
  constructor(root) {
    this.root = root;
    root.innerHTML = `
      <div class="st-head"><h2 id="stTitle"></h2><span class="st-side"><span class="st-count" id="stCount"></span><button type="button" class="st-back" id="stOrigin" data-act="origin" hidden>回到示範</button><button type="button" class="st-back" id="stDo" data-act="do" hidden></button><button type="button" id="fold" data-act="fold" aria-expanded="true" aria-label="收起方塊">${icon('up')}</button></span><p id="stNote" aria-live="polite"></p></div>
      <div class="st-view"><canvas id="stCanvas" aria-label="可轉動的 3D 魔術方塊"></canvas>
        <button type="button" class="st-mini" data-act="flip" aria-pressed="false"><span>看背面</span></button>
        <p class="st-msg" id="stMsg">正在載入 3D 方塊…</p>
        <p class="st-cap" id="stCap" hidden></p>
        <div class="st-done" id="stDone" hidden>復原完成</div></div>
      <div class="st-track" id="stTrack"></div>
      <div class="st-quiz" id="stQuiz" hidden><button type="button" data-act="know">會，下一題</button><button type="button" data-act="miss">還不熟，下一題</button><button type="button" data-act="endquiz">結束</button></div>
      <div class="st-prog" aria-hidden="true"><i id="stProg"></i></div>
      <div class="st-bar">
        <button type="button" data-act="reset" title="回到開頭" aria-label="回到開頭">${icon('reset')}</button>
        <button type="button" data-act="prev" title="上一步" aria-label="上一步">${icon('prev')}</button>
        <button type="button" data-act="play" class="big" title="播放" aria-label="播放">${icon('play')}</button>
        <button type="button" data-act="next" title="下一步" aria-label="下一步">${icon('next')}</button>
        <button type="button" data-act="speed" class="txt" title="切換播放速度"></button>
        <span class="gap"></span>
        <button type="button" data-act="more" class="txt" id="stMoreBtn" aria-expanded="false" aria-controls="stMore">更多</button>
      </div>
      <div class="st-more" id="stMore" hidden>
        <button type="button" data-act="mix">${icon('dice')}隨機打亂，自己轉</button>
        <button type="button" data-act="abc" aria-pressed="false">${icon('abc')}<span>顯示盲解字母</span></button>
        <button type="button" data-act="view">${icon('eye')}視角歸位</button>
        <p class="keys">鍵盤：空白鍵播放，左右鍵逐步，<br>R L U D F B 轉動，加 Shift 逆時針。</p>
      </div>`;
    this.$ = (id) => root.querySelector('#' + id);
    this.speed = 1;
    try { this.speed = Math.min(3, Math.max(0, +(localStorage.getItem('cube.speed') ?? 1))) || 0; } catch { /* 無法儲存時用預設 */ }
    this.listeners = new Set();
    this.cube = null; // 3D 引擎較大，另外載入；載入前文字與按鈕就能先用
    this.labels = null;
    root.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.i !== undefined) { this.pause(); this.seek(+b.dataset.i, true); return; }
      const act = b.dataset.act;
      const f = {
        reset: () => this.reset(), prev: () => this.step(-1), next: () => this.step(1), play: () => this.toggle(), speed: () => this.cycleSpeed(),
        flip: () => this.flip(), abc: () => this.toggleLabels(), mix: () => this.free(true), view: () => this.flip(false), origin: () => this.reset(), do: () => this.demo.act?.run(),
        more: () => this.menu(this.$('stMore').hidden), fold: () => this.fold(),
        reveal: () => this.reveal(), know: () => this.demo.quiz?.(true), miss: () => this.demo.quiz?.(false), endquiz: () => this.load({ ...this.demo, quiz: null, hidden: false }),
      }[act];
      if (f) f();
      if (b.closest('#stMore') && act !== 'abc') this.menu(false);
    });
    addEventListener('pointerdown', (e) => { if (!e.target.closest?.('#stMore,#stMoreBtn')) this.menu(false); });
    this.paintSpeed();
    this.load({ title: '', alg: '' });
    // 等課文先畫出來再啟動 3D，初始化會佔住主執行緒
    const painted = new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
    Promise.all([import('./cube3d.js'), painted]).then(([{ Cube3D }]) => {
      try { this.cube = new Cube3D(this.$('stCanvas'), { onTurn: (m, a) => this.userMove(m, a), onPick: (p) => this.demo.paint?.onPick(p) }); } catch {
        this.$('stMsg').textContent = '這個瀏覽器沒有開啟 WebGL，無法顯示 3D。公式與圖解仍可閱讀，也可以換用 Chrome、Safari 或 Edge。';
        return;
      }
      this.$('stMsg').remove();
      this.apply();
      if (this.want) this.play();
    }, () => { this.$('stMsg').textContent = '3D 方塊載入失敗，請檢查網路後重新整理。公式與圖解仍可閱讀。'; });
  }

  // 把目前內容送進 3D 方塊
  apply() {
    if (!this.cube) return;
    this.cube.cancel();
    this.cube.setSize(this.size);
    this.cube.labels = this.labels;
    this.cube.colors = this.demo.paint ? this.demo.paint.colors : null;
    this.cube.mask = this.mask;
    this.cube.setState(this.states[this.i]);
  }

  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }

  emit() { this.listeners.forEach((f) => f(this)); }

  /* 載入內容
     size 2|3、base 起始握法、state 直接給狀態、setup 從 base 先做的公式
     alg 或 stages[{title,note,moves,mask}]；沒給 state/setup 時，起始狀態 = 公式的反向
     act {icon,text,run} 標題旁的按鈕；speed 這個示範專用的速度；rest 每步之間停多久（單位是一步的時間）；lead 播放前先停多久 */
  load(d) {
    this.playing = null;
    this.want = false;
    this.origin = null;
    this.demo = d;
    const size = d.size || 3;
    const base = applyMoves(solved(), parseAlg(d.base ?? 'z2'));
    const stages = d.stages || [{ title: d.title, note: d.note, moves: parseAlg(d.alg || ''), mask: d.mask }];
    this.moves = [];
    this.stages = stages.map((s) => {
      const from = this.moves.length;
      this.moves.push(...s.moves);
      return { ...s, from, to: this.moves.length };
    });
    let start;
    if (d.state) start = Uint8Array.from(d.state);
    else if (d.setup !== undefined) start = applyMoves(base, parseAlg(d.setup));
    else start = applyMoves(base, invertMoves(this.moves));
    this.states = [start];
    for (const m of this.moves) this.states.push(applyMove(this.states[this.states.length - 1], m));
    this.size = size;
    this.base = base;
    this.strips = size === 3 || !d.state;
    this.i = 0;
    this.freeMode = Boolean(d.free);
    this.hidden = Boolean(d.hidden);
    this.shown = -1;
    // 示範專用的速度不寫進使用者的設定，離開就換回來
    if (d.speed !== undefined) { this.usual ??= this.speed; this.speed = d.speed; } else if (this.usual !== undefined) { this.speed = this.usual; this.usual = undefined; }
    this.paintSpeed();
    this.$('stDo').hidden = !d.act;
    if (d.act) this.$('stDo').innerHTML = icon(d.act.icon) + esc(d.act.text);
    if (d.labels !== undefined) this.setLabels(d.labels);
    this.$('stNote').setAttribute('aria-live', d.quiet ? 'off' : 'polite');
    this.root.classList.toggle('still', Boolean(d.still)); // 沒有東西可播時收掉播放列
    this.root.classList.toggle('quiz', Boolean(d.quiz));
    this.menu(false);
    this.$('stDone').hidden = true;
    this.sync(true);
    this.apply();
    if (d.play) this.play();
  }

  // 目前步數所屬的階段
  stageAt(i) {
    let k = this.stages.findIndex((s) => i < s.to);
    if (k < 0) k = this.stages.length - 1;
    return k;
  }

  sync(force) {
    const k = this.stageAt(this.i);
    const s = this.stages[k];
    const n = this.moves.length;
    const track = this.$('stTrack');
    if (force || k !== this.shown) {
      this.shown = k;
      this.$('stTitle').textContent = this.hidden ? '這是哪一種？' : s.title || '';
      this.$('stNote').textContent = this.hidden ? '先看出狀況，再想公式。' : s.note || '';
      track.innerHTML = this.hidden ? '<button type="button" class="reveal" data-act="reveal">看答案</button>'
        : s.moves.length ? tokensHtml(s.moves, this.states[s.from], { strips: this.strips, from: s.from })
          : `<span class="hint">${this.freeMode ? '拖曳方塊的一層來轉動，拖曳空白處轉視角。' : ''}</span>`;
      const name = s.mask || s.focus || this.demo.mask;
      const inv = new Uint8Array(54);
      (s.base || this.base).forEach((id, pos) => { inv[id] = pos; });
      const fn = typeof name === 'function' ? name : MASKS[name];
      this.mask = fn && name !== 'all' ? (id) => fn(inv[id]) : null;
      if (this.cube) this.cube.setMask(this.mask);
      this.$('stOrigin').hidden = !this.origin;
      this.$('stQuiz').hidden = !this.demo.quiz || this.hidden;
    }
    const all = [...track.querySelectorAll('.mv')];
    all.forEach((b) => {
      const j = +b.dataset.i;
      b.classList.toggle('done', j <= this.i);
      b.classList.toggle('now', j === this.i + 1);
    });
    const now = track.querySelector('.now') || all[all.length - 1];
    if (now) { // 目前這一步保持在看得到的地方：寬螢幕上下捲、手機左右捲
      track.scrollTop = now.offsetTop - (track.clientHeight - now.offsetHeight) / 2;
      track.scrollLeft = now.offsetLeft - (track.clientWidth - now.offsetWidth) / 2;
    }
    const next = !this.hidden && !this.freeMode && this.moves[this.i];
    this.$('stCap').hidden = !next;
    if (next) this.$('stCap').innerHTML = `<b>${pretty(moveStr(next))}</b>${describe(next)}`;
    this.$('stCount').textContent = n > 1 && !this.hidden && !this.freeMode ? `${this.i} / ${n}` : '';
    this.$('stProg').style.width = n && !this.freeMode ? `${(this.i / n) * 100}%` : 0;
    this.buttons();
    this.emit();
  }

  // 按鈕狀態：沒得按的變淡，播完變成重播
  buttons() {
    const n = this.moves.length;
    const set = (act, off) => this.root.querySelector(`.st-bar [data-act=${act}]`).setAttribute('aria-disabled', off);
    set('reset', !this.i && !this.origin);
    set('prev', !this.i);
    set('next', this.i >= n);
    set('play', !n);
    const [ic, label] = this.playing ? ['pause', '暫停'] : n && this.i >= n ? ['replay', '重播'] : ['play', '播放'];
    const b = this.root.querySelector('.st-bar [data-act=play]');
    if (b.dataset.ic === ic) return;
    b.dataset.ic = ic;
    b.innerHTML = icon(ic);
    b.title = label;
    b.setAttribute('aria-label', label);
  }

  repaint() { if (this.cube) this.cube.paint(); }

  menu(open) {
    this.$('stMore').hidden = !open;
    this.$('stMoreBtn').setAttribute('aria-expanded', open);
  }

  // 直式手機可以把方塊收起來，專心看文字
  fold(on = !document.body.classList.contains('folded')) {
    document.body.classList.toggle('folded', on);
    const b = this.$('fold');
    b.setAttribute('aria-expanded', !on);
    b.setAttribute('aria-label', on ? '展開方塊' : '收起方塊');
  }

  reveal() { this.hidden = false; this.sync(true); }

  get ms() { return SPEEDS[this.speed][1]; }

  paintSpeed() { this.root.querySelector('[data-act=speed]').textContent = SPEEDS[this.speed][0]; }

  cycleSpeed() {
    this.speed = (this.speed + 1) % SPEEDS.length;
    if (this.usual === undefined) try { localStorage.setItem('cube.speed', this.speed); } catch { /* 忽略 */ }
    this.paintSpeed();
  }

  async play() {
    if (this.playing || !this.moves.length) return;
    if (!this.cube) { this.want = true; return; }
    if (this.hidden) this.reveal();
    if (this.i >= this.moves.length) this.seek(0);
    const run = (this.playing = {});
    this.buttons();
    this.emit();
    await new Promise((r) => setTimeout(r, this.i ? 260 : this.demo.lead ?? 260));
    while (this.playing === run && this.i < this.moves.length) {
      const k = this.stageAt(this.i);
      const m = this.moves[this.i];
      const ok = await this.cube.play(m, this.ms);
      if (!ok || this.playing !== run) return;
      this.i++;
      if (this.stageAt(this.i) !== k && this.i < this.moves.length) { this.sync(); await new Promise((r) => setTimeout(r, this.ms * 1.2)); }
      this.sync();
      this.celebrate();
      await new Promise((r) => setTimeout(r, this.ms * (this.demo.rest ?? 0.12)));
    }
    if (this.playing === run) this.pause();
  }

  pause() { this.playing = null; this.want = false; this.buttons(); this.emit(); }

  toggle() { if (this.playing) this.pause(); else this.play(); }

  reset() { if (this.freeMode) this.load({ ...(this.origin || this.demo), play: false }); else { this.pause(); this.seek(0); } }

  seek(i) {
    this.i = Math.max(0, Math.min(this.moves.length, i));
    if (this.cube) { this.cube.cancel(); this.cube.setState(this.states[this.i]); }
    this.$('stDone').hidden = true;
    this.sync();
  }

  async step(dir) {
    this.pause();
    if (this.hidden) this.reveal();
    if (!this.cube) { this.seek(this.i + dir); return; }
    this.cube.finish();
    if (dir > 0 && this.i < this.moves.length) {
      const m = this.moves[this.i++];
      this.sync();
      await this.cube.play(m, Math.min(this.ms, 380));
      this.celebrate();
    } else if (dir < 0 && this.i > 0) {
      const m = this.moves[--this.i];
      this.$('stDone').hidden = true;
      if (this.freeMode) { this.moves.pop(); this.states.pop(); this.stages[0].moves = this.moves; this.stages[0].to = this.moves.length; }
      this.sync(this.freeMode);
      this.cube.play(mk(m.base, 4 - m.turns), Math.min(this.ms, 380));
    }
  }

  // 使用者自己轉：若剛好是示範的下一步就跟著前進，否則切換成自由模式
  async userMove(m, angle = 0) {
    if (!this.cube || this.demo.paint) return;
    this.pause();
    this.cube.finish();
    const want = this.moves[this.i];
    if (!this.freeMode && want && want.base === m.base && want.turns === m.turns) {
      this.i++;
      this.sync();
      await this.cube.play(m, 200, angle);
      this.celebrate();
      return;
    }
    if (!this.freeMode) {
      const origin = this.demo;
      const s = this.states[this.i];
      this.load({ size: this.size, base: this.demo.base, state: s, alg: '', title: '自由轉動', note: '已離開示範，隨時可以回去。', free: true, mask: this.demo.stages ? undefined : this.demo.mask });
      this.origin = origin;
    }
    this.moves.length = this.i; // 倒退後再轉：從目前這一步接下去
    this.states.length = this.i + 1;
    this.moves.push(m);
    this.states.push(applyMove(this.states[this.states.length - 1], m));
    this.stages[0].moves = this.moves;
    this.stages[0].to = this.moves.length;
    this.i = this.moves.length;
    this.shown = -1;
    this.sync(true);
    await this.cube.play(m, 200, angle);
    this.celebrate();
  }

  celebrate() {
    const done = this.i === this.moves.length && this.moves.length > 0 && isSolved(this.states[this.i], this.size) && !isSolved(this.states[0], this.size);
    this.$('stDone').hidden = !done;
  }

  // 自由模式；mix = 先隨機打亂
  free(mix) {
    const bases = this.size === 2 ? 'URF' : 'URFDLB';
    const ms = [];
    while (mix && ms.length < (this.size === 2 ? 11 : 22)) {
      const b = bases[Math.floor(Math.random() * bases.length)];
      if (ms.length && ms[ms.length - 1].base === b) continue;
      ms.push(mk(b, 1 + Math.floor(Math.random() * 3)));
    }
    const origin = this.freeMode ? this.origin : this.demo;
    this.load({ size: this.size, base: '', state: applyMoves(solved(), ms), alg: '', title: mix ? '換你來轉' : '自由轉動', note: '拖曳方塊的一層就能轉。也可以按鍵盤 R U F L D B，加 Shift 是逆時針。', free: true });
    this.origin = origin;
  }

  flip(to) {
    const b = this.root.querySelector('[data-act=flip]');
    const on = to ?? b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', on);
    b.firstElementChild.textContent = on ? '看正面' : '看背面';
    if (this.cube) this.cube.flipView(on);
  }

  setLabels(kind) {
    this.labels = kind;
    this.root.querySelector('[data-act=abc]').setAttribute('aria-pressed', Boolean(kind));
    this.root.querySelector('[data-act=abc] span').textContent = kind ? '隱藏盲解字母' : '顯示盲解字母';
    if (this.cube) this.cube.setLabels(kind);
  }

  toggleLabels() { this.setLabels(this.labels ? null : 'both'); }

  key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    if (e.key === 'Escape' && !this.$('stMore').hidden) { this.menu(false); this.$('stMoreBtn').focus(); return true; }
    if (e.key === 'ArrowRight') { this.step(1); return true; }
    if (e.key === 'ArrowLeft' || e.key === 'Backspace') { this.step(-1); return true; }
    if (e.key === ' ') { this.toggle(); return true; }
    const k = e.key.toLowerCase();
    if (!this.cube || this.demo.paint || !(this.size === 2 ? 'urfdlbxyz' : 'urfdlbmesxyz').includes(k) || k.length !== 1) return false;
    this.userMove(mk('xyz'.includes(k) ? k : k.toUpperCase(), e.shiftKey ? 3 : 1));
    return true;
  }
}
