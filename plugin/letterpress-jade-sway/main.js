const { Plugin } = require('obsidian');

/* 物理参数：阻尼摆。
   theta'' = -K * theta - C * theta'
   鼠标划过时把水平速度按系数转成角速度（impulse），
   之后交给 K/C 自己衰减，所以离开鼠标后还会继续晃、渐渐停。 */
const K = 26;            // 回正劲度
const C = 3.2;           // 阻尼系数
const GAIN = 0.05;       // 横向速度(px/s) → 角速度(deg/s) 的系数
const MAX_OMEGA = 150;   // 角速度上限 deg/s
const MAX_ANGLE = 15;    // 最大摆角（度）
const MIN_VX = 60;       // 横向速度低于这个不算"拨"
const KICK_GAP = 45;     // 两次施加冲量的最小间隔 ms
const SLEEP_ANGLE = 0.06; // 小于这个角度就归零收工

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

module.exports = class LetterpressJadeSway extends Plugin {
  onload() {
    this.states = new Map();   // el -> { angle, omega, lastKick }
    this.samples = new Map();  // el -> { x, t }
    this.raf = 0;
    this.lastFrame = 0;
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    this.registerDomEvent(document, 'pointermove', (ev) => this.onPointerMove(ev), { passive: true });
    this.registerDomEvent(document, 'pointerleave', () => this.samples.clear(), { passive: true });
    this.registerEvent(this.app.workspace.on('layout-change', () => this.samples.clear()));
    this.registerEvent(this.app.workspace.on('file-open', () => this.samples.clear()));
  }

  onunload() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    for (const el of this.states.keys()) el.style.removeProperty('--lp-jade-angle');
    this.states.clear();
    this.samples.clear();
  }

  onPointerMove(ev) {
    if (this.reduced.matches) return;
    const target = ev.target;
    if (!target || typeof target.closest !== 'function') return;
    const el = target.closest('.inline-title');
    if (!el || !el.classList.contains('inline-title')) return;

    const now = performance.now();
    const prev = this.samples.get(el);
    this.samples.set(el, { x: ev.clientX, t: now });
    if (!prev) return;

    const dt = (now - prev.t) / 1000;
    if (dt <= 0 || dt > 0.15) return;   // 停顿太久，不算速度

    const vx = (ev.clientX - prev.x) / dt;   // px/s，右正左负
    if (Math.abs(vx) < MIN_VX) return;

    const st = this.stateFor(el);
    if (now - st.lastKick < KICK_GAP) return;  // 同一次划动里别疯狂叠加
    st.lastKick = now;
    st.omega = clamp(st.omega + clamp(vx * GAIN, -MAX_OMEGA, MAX_OMEGA), -MAX_OMEGA, MAX_OMEGA);
    this.startLoop();
  }

  stateFor(el) {
    let st = this.states.get(el);
    if (!st) {
      st = { angle: 0, omega: 0, lastKick: 0 };
      this.states.set(el, st);
    }
    return st;
  }

  startLoop() {
    if (this.raf) return;
    this.lastFrame = performance.now();
    const tick = (t) => {
      const dt = Math.min((t - this.lastFrame) / 1000, 0.032);
      this.lastFrame = t;
      this.step(dt);
      this.raf = this.states.size ? requestAnimationFrame(tick) : 0;
    };
    this.raf = requestAnimationFrame(tick);
  }

  step(dt) {
    for (const [el, st] of this.states) {
      st.omega += (-K * st.angle - C * st.omega) * dt;
      st.angle += st.omega * dt;
      if (Math.abs(st.angle) > MAX_ANGLE) {
        st.angle = Math.sign(st.angle) * MAX_ANGLE;
        st.omega *= -0.25;      // 撞到上限，反弹一点
      }
      if (Math.abs(st.angle) < SLEEP_ANGLE && Math.abs(st.omega) < 0.6) {
        el.style.removeProperty('--lp-jade-angle');
        this.states.delete(el);
        continue;
      }
      el.style.setProperty('--lp-jade-angle', st.angle.toFixed(3) + 'deg');
    }
  }
};
