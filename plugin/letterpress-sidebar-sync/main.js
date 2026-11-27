'use strict';

/* =============================================================================
 * Letterpress · 侧栏宽度同步（可选插件）
 *
 * 主题本身只有 CSS，读不到 Obsidian 存在 workspace.json / split.size 里的宽度，
 * 也没法把「拖悬浮侧栏」的结果写回去。这个插件只做这一件事：
 *
 *   1. 把 app.workspace.leftSplit / rightSplit 记住的 size 写进 body 的
 *      --lp-side-left-width / --lp-side-right-width，theme.css 拿来当悬浮宽度；
 *   2. 固定侧栏被拖动时（核心 setSize 会改内联 style.width）实时跟上；
 *   3. 悬浮侧栏的边界可以拖，松手时 setSize + requestSaveLayout 写回同一份
 *      layout，于是固定侧栏下次打开就是这个宽度。
 *
 * 记忆完全交给 Obsidian 自己（workspace.json 的 left.width / right.width），
 * 插件不另存任何状态，所以「直到下次修改」天然成立，重启也在。
 * ========================================================================== */

const { Plugin } = require('obsidian');

const SIDES = ['left', 'right'];
const MIN_WIDTH = 180;

module.exports = class LetterpressSidebarSync extends Plugin {
  async onload() {
    this.sync = this.sync.bind(this);
    this.dragging = null;
    this.draggingValue = null;

    this.app.workspace.onLayoutReady(() => {
      this.install();
      this.sync();
    });

    this.registerEvent(this.app.workspace.on('resize', this.sync));
    this.registerEvent(this.app.workspace.on('layout-change', this.sync));
  }

  onunload() {
    document.body.style.removeProperty('--lp-side-left-width');
    document.body.style.removeProperty('--lp-side-right-width');
    document.body.classList.remove('lp-side-dragging');
  }

  split(side) {
    const ws = this.app.workspace;
    const s = side === 'left' ? ws.leftSplit : ws.rightSplit;
    return s && s.containerEl ? s : null;
  }

  size(side) {
    const s = this.split(side);
    if (!s) return null;
    // 关键：收起时核心会把 containerEl.style.width 动画成 0，
    // 所以不能读内联 width 或 getBoundingClientRect()。
    // split.size 才是那份被 serialize() 写进 workspace.json 的真值。
    if (typeof s.size === 'number' && isFinite(s.size) && s.size > 0) return s.size;
    const inline = parseFloat(s.containerEl.style.width);
    if (isFinite(inline) && inline > 0) return inline;
    return null;
  }

  sync() {
    if (this.dragging) return; // 拖动中别让 resize 事件把视觉宽度抢回去
    for (const side of SIDES) {
      const px = this.size(side);
      if (px != null) {
        document.body.style.setProperty(`--lp-side-${side}-width`, `${Math.round(px)}px`);
      }
    }
  }

  install() {
    for (const side of SIDES) {
      const s = this.split(side);
      if (!s) continue;
      const el = s.containerEl;

      // 固定侧栏被拖动时核心调用 setSize()，会改内联 style.width。
      // MutationObserver 比 resize 事件更及时，拖的过程中就能同步。
      const observer = new MutationObserver(() => this.sync());
      observer.observe(el, { attributes: true, attributeFilter: ['style'] });
      this.register(() => observer.disconnect());

      const handle = el.createDiv({ cls: `lp-side-resizer lp-side-resizer-${side}` });
      handle.setAttribute('aria-label', side === 'left' ? '调整左侧栏宽度' : '调整右侧栏宽度');
      handle.addEventListener('pointerdown', (e) => this.beginDrag(e, side, handle));
      this.register(() => handle.remove());
    }
  }

  beginDrag(e, side, handle) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation(); // 别让核心的 resize handle 接手（它会 expand 成固定侧栏）

    const split = this.split(side);
    if (!split) return;

    const startX = e.clientX;
    const startSize = this.size(side) || 320;
    const maxWidth = Math.max(MIN_WIDTH, window.innerWidth * 0.8);

    this.dragging = side;
    handle.classList.add('is-dragging');
    document.body.classList.add('is-grabbing', 'lp-side-dragging');

    const onMove = (ev) => {
      const delta = side === 'left' ? ev.clientX - startX : startX - ev.clientX;
      const next = Math.min(Math.max(startSize + delta, MIN_WIDTH), maxWidth);
      this.draggingValue = Math.round(next);
      document.body.style.setProperty(`--lp-side-${side}-width`, `${this.draggingValue}px`);
      ev.preventDefault();
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      handle.classList.remove('is-dragging');
      document.body.classList.remove('is-grabbing', 'lp-side-dragging');

      const value = this.draggingValue;
      this.dragging = null;
      this.draggingValue = null;

      if (typeof value === 'number' && value > 0) {
        // 写回 Obsidian 自己那份状态：setSize 更新 split.size + 内联 width，
        // requestSaveLayout 让 serialize() 的 width 落到 workspace.json。
        // 之后固定侧栏展开、以及本会话的悬浮侧栏，读到的都是这个值。
        if (typeof split.setSize === 'function') split.setSize(value);
        this.app.workspace.requestSaveLayout();
        this.sync();
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }
};
