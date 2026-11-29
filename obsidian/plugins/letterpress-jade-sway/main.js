const { Plugin } = require('obsidian');

/* 阻尼摆：theta'' = -K*theta - C*theta'
   鼠标划过时把"横向速度"换算成角动量；移动端轻点一下给一个随机冲量。

   注意旋转方向：CSS 的 rotate(+deg) 是顺时针，玉佩挂在绳子顶端、
   transform-origin 在上沿，所以 +deg 实际是"往左摆"。
   因此冲量取 vx 的反号：鼠标向左划 → 玉佩向左摆。 */
const K = 24;             // 回正劲度（越小摆得越慢）
const C = 2.1;            // 阻尼（越小晃得越久；2.1 ≈ 4~5 秒收住）
const GAIN = 0.05;        // 横向速度(px/s) → 角速度(deg/s)
const MAX_OMEGA = 130;    // 角速度上限 deg/s
const MAX_ANGLE = 15;     // 最大摆角（度）
const MIN_VX = 60;        // 横向速度低于这个不算"拨"
const KICK_GAP = 45;      // 两次冲量的最小间隔 ms
const SLEEP_ANGLE = 0.05;
const TAP_MIN = 55;       // 移动端点一下的最小力度
const TAP_MAX = 130;      // 移动端点一下的最大力度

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
    this.registerDomEvent(document, 'pointerdown', (ev) => this.onPointerDown(ev), { passive: true });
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

  jadeHost(ev) {
    const target = ev.target;
    if (!target || typeof target.closest !== 'function') return null;
    const el = target.closest('.inline-title');
    return el && el.classList.contains('inline-title') ? el : null;
  }

  /* 移动端：轻点一下 → 随机方向、随机力度地拨一下 */
  onPointerDown(ev) {
    if (this.reduced.matches) return;
    if (ev.pointerType === 'mouse') return;      // 鼠标交给 pointermove
    const el = this.jadeHost(ev);
    if (!el) return;
    const power = TAP_MIN + Math.random() * (TAP_MAX - TAP_MIN);
    const dir = Math.random() < 0.5 ? -1 : 1;
    const st = this.stateFor(el);
    st.omega = clamp(st.omega + dir * power, -MAX_OMEGA, MAX_OMEGA);
    st.lastKick = performance.now();
    this.startLoop();
  }

  /* 桌面：按鼠标划过方向与速度拨动（vx 取反，见文件头注释） */
  onPointerMove(ev) {
    if (this.reduced.matches) return;
    const el = this.jadeHost(ev);
    if (!el) return;

    const now = performance.now();
    const prev = this.samples.get(el);
    this.samples.set(el, { x: ev.clientX, t: now });
    if (!prev) return;

    const dt = (now - prev.t) / 1000;
    if (dt <= 0 || dt > 0.15) return;

    const vx = (ev.clientX - prev.x) / dt;   // px/s，右正左负
    if (Math.abs(vx) < MIN_VX) return;

    const st = this.stateFor(el);
    if (now - st.lastKick < KICK_GAP) return;
    st.lastKick = now;
    st.omega = clamp(st.omega - clamp(vx * GAIN, -MAX_OMEGA, MAX_OMEGA), -MAX_OMEGA, MAX_OMEGA);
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
        st.omega *= -0.25;          // 撞到上限，反弹一点
      }
      if (Math.abs(st.angle) < SLEEP_ANGLE && Math.abs(st.omega) < 0.4) {
        el.style.removeProperty('--lp-jade-angle');
        this.states.delete(el);
        continue;
      }
      el.style.setProperty('--lp-jade-angle', st.angle.toFixed(3) + 'deg');
    }
  }
};
