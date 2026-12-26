// 3D 方塊：畫面永遠由「狀態 + 進行中的轉動角度」決定，因此可以任意跳步、倒轉。
import * as THREE from '../../vendor/three.module.min.js';
import { STICKERS, MOVE_DEF, applyMove, solved, isCorner, colorOf } from '../core/cube.js';
import { mk } from '../core/alg.js';
import { HEX, SOFT, OFF, BODY } from './colors.js';
import { LETTER } from '../solve/bld.js';

const HALF = Math.PI / 2;
const DEFAULT = { yaw: 0.62, pitch: 0.52 };
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function roundRect(w, r) {
  const s = new THREE.Shape();
  const h = w / 2;
  s.moveTo(-h + r, -h); s.lineTo(h - r, -h); s.quadraticCurveTo(h, -h, h, -h + r);
  s.lineTo(h, h - r); s.quadraticCurveTo(h, h, h - r, h);
  s.lineTo(-h + r, h); s.quadraticCurveTo(-h, h, -h, h - r);
  s.lineTo(-h, -h + r); s.quadraticCurveTo(-h, -h, -h + r, -h);
  return s;
}

// 圓角立方體：單位立方體的頂點投影到球面，再往八個角推開
function roundedBox(size, radius, seg = 3) {
  const n = seg * 2 + 1;
  const g = new THREE.BoxGeometry(1, 1, 1, n, n, n);
  const p = g.attributes.position;
  const b = size / 2 - radius;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const s = [Math.sign(v.x), Math.sign(v.y), Math.sign(v.z)];
    v.normalize();
    g.attributes.normal.setXYZ(i, v.x, v.y, v.z);
    p.setXYZ(i, s[0] * b + v.x * radius, s[1] * b + v.y * radius, s[2] * b + v.z * radius);
  }
  return g;
}

function studio(renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8c8088);
  const add = (w, h, x, y, z, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); scene.add(m);
  };
  add(8, 8, 0, 9, 1, 5); add(4, 7, -8, 3, 5, 3); add(3, 6, 8, 2, 3, 1.6); add(9, 3, 0, -7, 0, 0.3);
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(scene, 0.035).texture;
  pm.dispose();
  return tex;
}

export class Cube3D {
  constructor(canvas, { onTurn, onPick } = {}) {
    this.canvas = canvas;
    this.onTurn = onTurn || (() => {});
    this.onPick = onPick || (() => {});
    this.colors = null; // 塗色模式：54 格的顏色（-1 = 還沒塗），此時只能點貼紙和轉視角
    this.size = 3;
    this.state = solved();
    this.mask = null;
    this.labels = null; // null | 'corners' | 'edges' | 'both'
    this.back = true;
    this.view = { ...DEFAULT };
    this.anim = null;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.renderer.autoClear = false;
    this.scene = new THREE.Scene();
    this.scene.environment = studio(this.renderer);
    this.scene.environmentIntensity = 0.5;
    // 燈光跟著視角走，三個可見面都看得清楚顏色
    const light = (k, x, y, z) => { const l = new THREE.DirectionalLight(0xffffff, k); l.position.set(x, y, z); return l; };
    this.rig = new THREE.Group();
    this.roof = light(0.5, 0, 9, 1);
    this.rig.add(light(1.25, -4, 5, 7), light(1.15, 7, 3, 5), this.roof);
    this.scene.add(this.rig, new THREE.AmbientLight(0xffffff, 0.75));
    this.cam = new THREE.PerspectiveCamera(28, 1, 1, 60);
    this.backCam = new THREE.PerspectiveCamera(28, 1, 1, 60);
    this.root = new THREE.Group();
    this.pivot = new THREE.Group();
    this.root.add(this.pivot);
    this.scene.add(this.root);
    this.build();
    this.bind();
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    this.resize();
  }

  build() {
    const mat = (hex, extra) => new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.3, ...extra });
    this.mats = { full: HEX.map((h) => mat(h)), soft: SOFT.map((h) => mat(h, { clearcoat: 0 })), off: mat(OFF, { clearcoat: 0, roughness: 0.6 }) };
    const bodyMat = mat(BODY, { roughness: 0.5, clearcoat: 0.15 });
    const bodyGeo = roundedBox(0.985, 0.11);
    const stickGeo = new THREE.ExtrudeGeometry(roundRect(0.83, 0.13), { depth: 0.012, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 2, curveSegments: 6 });
    const labelGeo = new THREE.PlaneGeometry(0.62, 0.62);
    this.slots = new Map();
    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          if (!x && !y && !z) continue;
          const g = new THREE.Group();
          g.add(new THREE.Mesh(bodyGeo, bodyMat));
          g.userData.pos = [x, y, z];
          this.root.add(g);
          this.slots.set([x, y, z].join(), g);
        }
      }
    }
    const zAxis = new THREE.Vector3(0, 0, 1);
    this.stickers = STICKERS.map((s, i) => {
      const slot = this.slots.get(s.pos.join());
      const n = new THREE.Vector3(...s.n);
      const holder = new THREE.Group();
      holder.quaternion.setFromUnitVectors(zAxis, n);
      if (s.face === 'B') holder.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
      holder.position.copy(n).multiplyScalar(0.487);
      const mesh = new THREE.Mesh(stickGeo, this.mats.full[0]);
      const label = new THREE.Mesh(labelGeo, null);
      label.position.z = 0.034;
      label.visible = false;
      holder.add(mesh, label);
      slot.add(holder);
      return { mesh, label, i };
    });
    this.letterMats = new Map();
    this.shadow = this.makeShadow();
    this.scene.add(this.shadow);
    this.layout();
  }

  makeShadow() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 10, 64, 64, 64);
    g.addColorStop(0, 'rgba(40,8,24,.42)'); g.addColorStop(0.55, 'rgba(40,8,24,.2)'); g.addColorStop(1, 'rgba(40,8,24,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    m.rotation.x = -HALF; m.position.y = -1.7;
    return m;
  }

  letterMat(ch, dark) {
    const key = ch + dark;
    if (!this.letterMats.has(key)) {
      const c = document.createElement('canvas');
      c.width = c.height = 96;
      const x = c.getContext('2d');
      x.font = '700 72px Rubik, Arial, sans-serif';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = dark ? '#17131a' : '#fff';
      x.fillText(ch, 48, 53);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      this.letterMats.set(key, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    }
    return this.letterMats.get(key);
  }

  // 2×2 只留角塊並靠攏放大
  layout() {
    const two = this.size === 2;
    for (const g of this.slots.values()) {
      const [x, y, z] = g.userData.pos;
      g.visible = !two || Boolean(x && y && z);
      const k = two ? 0.5 : 1;
      g.position.set(x * k, y * k, z * k);
    }
    this.root.scale.setScalar(two ? 1.32 : 1);
    this.paint();
  }

  setSize(n) { if (n !== this.size) { this.size = n; this.layout(); } }

  setState(state) { this.state = state; this.anim = null; this.release(); this.paint(); }

  setMask(fn) { this.mask = fn; this.paint(); }

  setLabels(kind) { this.labels = kind; this.paint(); }

  paint() {
    for (const s of this.stickers) {
      if (this.colors) { s.mesh.material = this.mats.full[this.colors[s.i]] || this.mats.off; s.label.visible = false; continue; }
      const v = this.state[s.i];
      const lvl = this.mask ? this.mask(v) : 2;
      const c = colorOf(v);
      s.mesh.material = lvl === 2 ? this.mats.full[c] : lvl === 1 ? this.mats.soft[c] : this.mats.off;
      const kind = isCorner(v) ? 'corners' : 'edges';
      const on = this.labels && LETTER[v] && (this.labels === 'both' || this.labels === kind);
      s.label.visible = Boolean(on);
      if (on) s.label.material = this.letterMat(LETTER[v], c === 0 || c === 3 || c === 4);
    }
    this.draw();
  }

  // ---- 轉動 ----
  grab(axis, layers) {
    this.release();
    this.pivot.rotation.set(0, 0, 0);
    for (const g of this.slots.values()) if (layers.includes(g.userData.pos[axis])) this.pivot.add(g);
  }

  release() {
    for (const g of [...this.pivot.children]) this.root.add(g);
    this.pivot.rotation.set(0, 0, 0);
  }

  spin(axis, angle) { this.pivot.rotation[['x', 'y', 'z'][axis]] = angle; this.draw(); }

  // 播放一步，完成後套用狀態
  play(move, ms = 360, from = 0) {
    this.finish();
    const [axis, layers, dir] = MOVE_DEF[move.base];
    const q = move.turns === 3 ? -1 : move.turns;
    const target = dir * q * HALF;
    const next = applyMove(this.state, move);
    if (ms < 30 || reduced()) { this.setState(next); return Promise.resolve(true); }
    this.grab(axis, layers);
    const dur = (move.turns === 2 ? 1.35 : 1) * ms * (from ? Math.max(0.3, Math.abs(target - from) / Math.abs(target)) : 1);
    return new Promise((res) => {
      this.anim = { axis, from, target, t0: performance.now(), dur, next, res };
      this.tick();
    });
  }

  // 立刻結束進行中的動畫
  finish() {
    if (!this.anim) return;
    const a = this.anim;
    this.anim = null;
    this.setState(a.next);
    a.res(true);
  }

  // 中止動畫、停在原狀態（外部即將改寫狀態時使用）
  cancel() {
    if (!this.anim) return;
    const a = this.anim;
    this.anim = null;
    this.release();
    a.res(false);
  }

  tick() {
    if (this.ticking) return;
    this.ticking = true;
    const step = () => {
      const a = this.anim;
      if (!a) { this.ticking = false; return; }
      const t = Math.min(1, (performance.now() - a.t0) / a.dur);
      const e = t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
      if (t >= 1) { this.finish(); } else this.spin(a.axis, a.from + (a.target - a.from) * e);
      if (this.anim) requestAnimationFrame(step); else this.ticking = false;
    };
    requestAnimationFrame(step);
  }

  // ---- 視角 ----
  setView(yaw, pitch, ms = 420) {
    const from = { ...this.view };
    const t0 = performance.now();
    if (reduced()) ms = 1;
    const id = (this.viewAnim = {});
    const step = () => {
      if (this.viewAnim !== id) return;
      const t = Math.min(1, (performance.now() - t0) / ms);
      const e = 1 - (1 - t) ** 3;
      this.view = { yaw: from.yaw + (yaw - from.yaw) * e, pitch: from.pitch + (pitch - from.pitch) * e };
      this.draw();
      if (t < 1) requestAnimationFrame(step);
    };
    step();
  }

  resetView() { this.setView(DEFAULT.yaw, DEFAULT.pitch); }

  // 轉到正對某一面（U R F D L B），走最近的方向
  look(f) {
    const side = { F: 0, R: 1, B: 2, L: 3 }[f];
    const yaw = 0.42 + (side || 0) * HALF;
    const full = 4 * HALF;
    this.setView(yaw + Math.round((this.view.yaw - yaw) / full) * full, side === undefined ? (f === 'U' ? 1 : -1) : 0.4);
  }

  flipView(on) { if (on) this.setView(DEFAULT.yaw + Math.PI, -DEFAULT.pitch); else this.resetView(); }

  resize() {
    const box = this.canvas.parentElement;
    const w = box.clientWidth; const h = box.clientHeight;
    if (!w || !h) return;
    this.w = w; this.h = h;
    // 內距 = 被文字和小方塊佔用的地方，主方塊要避開（手機版才有）
    const cs = getComputedStyle(box);
    this.pad = ['Left', 'Right', 'Top', 'Bottom'].map((k) => parseFloat(cs['padding' + k]) || 0);
    this.top = box.querySelector('.st-mini')?.offsetTop || 0;
    this.mini = this.pad[1] ? Math.round(Math.max(48, Math.min(84, h - this.top - 30))) : Math.round(Math.max(84, Math.min(w, h) * 0.24));
    box.style.setProperty('--mini', this.mini + 6 + 'px');
    this.renderer.setSize(w, h, false);
    this.draw();
  }

  draw() {
    if (this.queued) return;
    this.queued = true;
    requestAnimationFrame(() => { this.queued = false; this.render(); });
  }

  place(cam, yaw, pitch, dist) {
    cam.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }

  // 燈光跟著視角。越接近正上方，頂燈和天花板的反光越弱，顏色才不會被洗白
  lamp(yaw, pitch) {
    const k = Math.min(1, Math.max(0, (Math.abs(pitch) - DEFAULT.pitch) / 0.6));
    this.rig.rotation.set(0, yaw, pitch < 0 ? Math.PI : 0, 'YXZ');
    this.roof.intensity = 0.5 * (1 - k);
    this.scene.environmentIntensity = 0.5 - (pitch > 0 ? 0.36 : 0) * k;
  }

  render() {
    if (!this.w) return;
    const r = this.renderer;
    const { yaw, pitch } = this.view;
    const [pl, pr, pt, pb] = this.pad;
    this.cam.aspect = this.w / this.h;
    if (pl) { // 放大到剛好填滿剩下的空間，並移到那塊空間的正中央
      const uw = this.w - pl - pr; const uh = this.h - pt - pb;
      this.cam.zoom = (Math.min(uh / 5.05, uw / 4.35) * 5.78) / this.h;
      this.cam.setViewOffset(this.w, this.h, (pr - pl) / 2, (pb - pt) / 2, this.w, this.h);
      this.place(this.cam, yaw, pitch, 11.6);
    } else {
      this.cam.zoom = 1;
      this.cam.clearViewOffset();
      this.place(this.cam, yaw, pitch, 11.6 / Math.max(0.45, Math.min(1, this.w / this.h)));
    }
    r.setScissorTest(false);
    r.setViewport(0, 0, this.w, this.h);
    r.clear();
    this.shadow.visible = pitch > 0.05;
    this.lamp(yaw, pitch);
    r.render(this.scene, this.cam);
    if (this.back) {
      const s = this.mini;
      this.backCam.aspect = 1;
      this.place(this.backCam, yaw + Math.PI, -pitch, 11.6);
      this.shadow.visible = false;
      this.lamp(yaw + Math.PI, -pitch);
      r.setScissorTest(true);
      r.setViewport(this.w - s - 6, this.h - this.top - s - 6, s, s);
      r.setScissor(this.w - s - 6, this.h - this.top - s - 6, s, s);
      r.clearDepth();
      r.render(this.scene, this.backCam);
      r.setScissorTest(false);
    }
  }

  // ---- 指標操作：拖貼紙轉層、拖背景轉視角 ----
  hit(e) {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.cam);
    const half = this.size === 2 ? 1.32 : 1.5;
    const p = ray.ray.intersectBox(new THREE.Box3(new THREE.Vector3(-half, -half, -half), new THREE.Vector3(half, half, half)), new THREE.Vector3());
    if (!p) return null;
    const a = p.toArray();
    const axis = a.map(Math.abs).indexOf(Math.max(...a.map(Math.abs)));
    const n = [0, 0, 0];
    n[axis] = Math.sign(a[axis]);
    const cell = a.map((v, i) => (i === axis ? n[axis] : this.size === 2 ? Math.sign(v) || 1 : Math.max(-1, Math.min(1, Math.round(v)))));
    return { p, n, axis, cell };
  }

  screenDir(p, t) {
    const a = p.clone().project(this.cam);
    const b = p.clone().addScaledVector(t, 1).project(this.cam);
    return new THREE.Vector2(((b.x - a.x) * this.w) / 2, (-(b.y - a.y) * this.h) / 2);
  }

  bind() {
    const c = this.canvas;
    c.style.touchAction = 'none';
    const live = new Map();
    let d = null;
    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture(e.pointerId);
      live.set(e.pointerId, e);
      this.viewAnim = null;
      if (live.size > 1) { if (d && d.axis !== undefined) { this.release(); this.draw(); } d = { orbit: true, x: e.clientX, y: e.clientY, id: e.pointerId }; return; }
      const h = this.hit(e);
      if (this.colors) { d = { orbit: true, pick: h, x: e.clientX, y: e.clientY, id: e.pointerId }; return; }
      d = h && e.button === 0 ? { h, x: e.clientX, y: e.clientY, id: e.pointerId } : { orbit: true, x: e.clientX, y: e.clientY, id: e.pointerId };
      if (h) this.finish();
    });
    c.addEventListener('pointermove', (e) => {
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x; const dy = e.clientY - d.y;
      if (d.orbit) {
        if (d.pick && Math.hypot(dx, dy) < 9) return;
        d.pick = null;
        this.view.yaw -= dx * 0.009;
        this.view.pitch = Math.max(-1.45, Math.min(1.45, this.view.pitch + dy * 0.009));
        d.x = e.clientX; d.y = e.clientY;
        this.draw();
        return;
      }
      if (d.axis === undefined) {
        if (Math.hypot(dx, dy) < 9) return;
        let best = null;
        for (let k = 0; k < 3; k++) {
          if (k === d.h.axis) continue;
          const t = new THREE.Vector3().setComponent(k, 1);
          const s = this.screenDir(d.h.p, t);
          const cos = (s.x * dx + s.y * dy) / (s.length() * Math.hypot(dx, dy) || 1);
          if (!best || Math.abs(cos) > Math.abs(best.cos)) best = { cos, t, s };
        }
        const a = new THREE.Vector3(...d.h.n).cross(best.t).toArray();
        d.axis = a.findIndex((v) => Math.abs(v) > 0.5);
        d.sign = a[d.axis];
        d.layer = d.h.cell[d.axis];
        d.dir = best.s;
        this.grab(d.axis, [d.layer]);
      }
      const len = d.dir.length();
      d.angle = Math.max(-2.2, Math.min(2.2, ((d.dir.x * dx + d.dir.y * dy) / (len * len)) * 0.75 * d.sign * (this.size === 2 ? 0.9 : 1)));
      this.spin(d.axis, d.angle);
    });
    const up = (e) => {
      live.delete(e.pointerId);
      if (!d || e.pointerId !== d.id) return;
      const g = d;
      d = null;
      if (g.pick && e.type === 'pointerup') this.onPick(STICKERS.findIndex((s) => s.pos.join() === g.pick.cell.join() && s.n.join() === g.pick.n.join()));
      if (g.axis === undefined) return;
      const q = Math.abs(g.angle) > 0.38 ? Math.sign(g.angle) * Math.max(1, Math.round(Math.abs(g.angle) / HALF)) : 0;
      this.release();
      if (!q || e.type === 'pointercancel') { this.draw(); return; }
      const base = [['L', 'M', 'R'], ['D', 'E', 'U'], ['B', 'S', 'F']][g.axis][g.layer + 1];
      const dir = MOVE_DEF[base][2];
      this.onTurn(mk(base, (((q * dir) % 4) + 4) % 4), g.angle);
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    c.addEventListener('dblclick', (e) => { if (!this.hit(e)) this.resetView(); });
  }
}
