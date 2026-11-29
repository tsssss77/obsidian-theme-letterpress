#!/usr/bin/env node
/* =============================================================================
 * Letterpress 主题 · 计算样式回归检查
 *
 *   用法： node .workbuddy/verify-theme.cjs
 *   依赖： Node.js + 本机 Chromium 内核浏览器（Edge / Chrome 均可）
 *   可选： LETTERPRESS_BROWSER=C:/path/to/msedge.exe 指定浏览器
 *
 * 不启动 Obsidian，而是把 theme.css 注入一份模拟 Obsidian DOM 的样张，
 * 用无头浏览器读取 getComputedStyle + getBoundingClientRect() 做断言（当前 43 项）。
 * 改完 theme.css 跑一遍；失败时先看 computed 字段定位是哪条规则失效。
 *
 * v1.0.43：按核心 r3 算法模拟列表行内悬挂缩进，样张带真实正负行内值，
 * 并加入从属/独立列表的二级行。断言同时检查圆点实际位置、上下文差异、
 * 层级增量和正负行内对，避免「只把 padding 改成 25px」式的假修复。
 * v1.0.44：曾把列表左侧几何完全交还核心（主题零规则）——已废弃。
 * v1.0.45：按用户判据重写为「只看紧邻上一行」——正文带出的列表用 20 层 `+` 链
 * 设核心前缀变量（不得用 `~`，它会一直选到文档末尾）；标题后 / 后续 / 隔空行
 * 必须回到核心左缘。断言按场景分组，另审计「改列表左侧几何的规则只有一条」。
 * v1.0.46：新增三个 Style Settings 开关的断言（实时预览顶格 / 关闭列表右移 /
 * 隐藏大纲线）——probe 里 add/remove 类后重新量，开关写错会直接 FAIL。
 * v1.0.47：删掉两个假开关（lp-sub-list-indent / lp-list-flush），改为审计
 * 「主题里不再有任何规则引用它们」，并确认阅读模式从属列表仍是写死的 3em。
 * ========================================================================== */

const fs = require("fs");
const path = require("path");
const http = require("http");
const { spawn } = require("child_process");

const themeRoot = path.resolve(__dirname, "..");
const css = fs.readFileSync(path.join(themeRoot, "theme.css"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(themeRoot, "manifest.json"), "utf8"));

const browserCandidates = [
  process.env.LETTERPRESS_BROWSER,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
].filter(Boolean);
const browser = browserCandidates.find((p) => fs.existsSync(p));
if (!browser) {
  console.error("找不到 Edge / Chrome，可用 LETTERPRESS_BROWSER 指定路径。");
  process.exit(2);
}

/* 模拟 DOM 的类名按 Obsidian 1.15 的真实结构写：
   - callout 源码行同时带 HyperMD-quote 与 HyperMD-callout；
   - CM6 列表行是 HyperMD-list-line（不是 HyperMD-list）；
   - 侧栏是 .workspace > .mod-*-split.is-sidedock-collapsed；
   - 实时预览表格是 .cm-table-widget > .table-wrapper > table 三层，
     光标进入单元格时单元格内容是 .table-cell-wrapper 里的 .cm-line；
   - 引用行的「>」被核心替换成 span.cm-blockquote-border（透明占位）。 */
const dom = [
  '<div class="markdown-reading-view"><div class="markdown-preview-view"><div class="markdown-rendered">',
  '  <p id="r-normal">正文</p>',
  '  <p id="r-imgp"><span class="image-embed"><img id="r-img" alt=""></span></p>',
  '  <p id="r-tag"><a class="tag" href="#tag">#标签</a></p>',
  '  <p><a class="external-link" id="r-ext" href="https://example.com">官网</a></p>',
  '  <h2 id="r-head">清单</h2>',
  '  <h1 class="inline-title" id="r-inlinetitle">笔记标题</h1>',
  '  <h1 id="r-h1">书牌</h1>',
  '  <h3 id="r-h3">三级</h3>',
  '  <h4 id="r-h4">四级</h4>',
  '  <h5 id="r-h5">五级</h5>',
  '  <h6 id="r-h6">六级</h6>',
  '  <ul id="r-standalone"><li>独立列表（前面是标题）</li></ul>',
  '  <p id="r-lead">衡：</p>',
  '  <ul id="r-sub"><li>沉稳、理性、克制。</li></ul>',
  '  <p id="r-after">列表之后的段落</p>',
  '  <ul id="r-host"><li><p id="r-li-p">列表项内段落</p><ul id="r-nested"><li>嵌套列表</li></ul></li></ul>',
  '  <blockquote><p id="r-quote">引用</p></blockquote>',
  '  <blockquote><p id="r-qlead">他说：</p><ul id="r-qlist"><li><span class="list-bullet"></span>引用里的列表</li></ul></blockquote>',
  '  <div class="callout" id="r-callout"><div class="callout-content"><p id="r-clead">注意：</p><ul id="r-clist"><li><span class="list-bullet"></span>callout 里的列表</li></ul></div></div>',
  '  <div class="callout" id="r-callout2"><div class="callout-content"><ul id="r-clist2"><li><span class="list-bullet"></span>callout 直接以列表开头</li></ul></div></div>',
  '  <div class="metadata-container" id="r-meta"><div class="metadata-properties-heading">属性</div><div class="metadata-property"><div class="metadata-property-key">作者</div></div></div>',
  '  <table id="r-table"><thead><tr><th id="r-th">人物</th></tr></thead><tbody><tr><td id="r-td">校对者</td></tr></tbody></table>',
  '  <div class="dataview table-view-table"><table id="r-dvtable"><thead><tr><th>人物</th></tr></thead><tbody><tr><td>校对者</td></tr></tbody></table></div>',
  '  <section class="footnotes"><ol><li><p id="r-fnp">脚注正文</p></li></ol></section>',
  '</div></div></div>',
'<div class="markdown-source-view mod-cm6 is-live-preview"><div class="cm-scroller" id="paper"><div class="cm-content">',
'  <div class="cm-line HyperMD-header HyperMD-header-2">清单</div>',
'  <div id="lp-standalone" class="cm-line HyperMD-list-line HyperMD-list-line-1"><span class="cm-formatting-list-ul"><span id="lp-dot3">•</span> </span>独立列表项（前面是标题）</div>',
'  <div id="lp-standalone-nested" class="cm-line HyperMD-list-line HyperMD-list-line-2">  <span class="cm-formatting-list-ul"><span id="lp-dot7">•</span> </span>独立列表的二级项</div>',
'  <div id="lp-normal" class="cm-line"><span id="lp-first">正</span>文</div>',
'  <div id="lp-tagline" class="cm-line"><span class="cm-hashtag cm-hashtag-begin">#</span><span id="lp-tagend" class="cm-hashtag cm-hashtag-end">标签</span></div>',
  '  <div id="lp-tagmid" class="cm-line">行内标签 —— <span class="cm-hashtag cm-hashtag-begin">#</span><span class="cm-hashtag cm-hashtag-end">插在行中</span> 这一行必须照样缩进两字</div>',
'  <div id="lp-lead" class="cm-line"><span id="lp-lead-first">衡</span>：</div>',
'  <div id="lp-list1" class="cm-line HyperMD-list-line HyperMD-list-line-1" style="text-indent:-51px;padding-inline-start:51px"><span class="cm-formatting-list-ul" id="lp-bullet1"><span id="lp-dot1">•</span> </span>沉稳、理性</div>',
'  <div id="lp-list2" class="cm-line HyperMD-list-line HyperMD-list-line-1"><span class="cm-formatting-list-ul"><span id="lp-dot2">•</span> </span>审慎，重视事实</div>',
'  <div id="lp-nested1" class="cm-line HyperMD-list-line HyperMD-list-line-2">  <span class="cm-formatting-list-ul" id="lp-bullet2"><span id="lp-dot6">•</span> </span>从属列表的二级项</div>',
'  <div id="lp-after" class="cm-line">列表之后</div>',
'  <div class="cm-line HyperMD-header HyperMD-header-2">另一份清单</div>',
'  <div id="lp-late" class="cm-line HyperMD-list-line HyperMD-list-line-1"><span class="cm-formatting-list-ul"><span id="lp-dot4">•</span> </span>后续独立列表（已知边界）</div>',
'  <div id="lp-lead2" class="cm-line">再如：</div>',
'  <div class="cm-line"><br></div>',
'  <div id="lp-list3" class="cm-line HyperMD-list-line HyperMD-list-line-1"><span class="cm-formatting-list-ul"><span id="lp-dot5">•</span> </span>引导段落与列表之间隔一个空行</div>',
  '  <div id="callout" class="cm-line HyperMD-quote HyperMD-quote-1 HyperMD-callout">[!note] 标题</div>',
  '  <div class="cm-line">普通行</div>',
  '  <div id="q1" class="cm-line HyperMD-quote HyperMD-quote-1"><span class="cm-blockquote-border" id="qborder">&gt;</span>引用一</div>',
  '  <div id="q2" class="cm-line HyperMD-quote HyperMD-quote-1"><span class="cm-blockquote-border">&gt;</span>引用二</div>',
  '  <div id="nested" class="cm-line HyperMD-quote HyperMD-quote-2">嵌套引用</div>',
  '  <div id="ql1" class="cm-line HyperMD-quote HyperMD-quote-1 HyperMD-list-line HyperMD-list-line-1"><span class="cm-formatting cm-formatting-list cm-formatting-list-ul" id="qlmark">- </span>引用里的列表项</div>',
  '  <div class="cm-line"><a class="cm-hmd-internal-link"><span id="intext" class="cm-underline">内链</span></a></div>',
  '  <div class="cm-line"><a class="cm-link"><span id="extext" class="cm-underline">外链</span></a></div>',
  '  <div class="cm-line"><a class="cm-hmd-internal-link is-unresolved"><span id="untext" class="cm-underline">未建笔记</span></a></div>',
  '  <div class="cm-line"><span id="em" class="cm-em">着重</span><span id="emmark" class="cm-em cm-formatting cm-formatting-em">*</span></div>',
  '  <div class="cm-line"><a class="cm-hmd-footnote"><span id="fnnum" class="cm-underline">1</span></a></div>',
  '  <div id="fndef" class="cm-line HyperMD-footnote">脚注定义</div>',
  '  <div class="cm-line"><div class="cm-table-widget" id="lp-widget"><div class="table-wrapper" id="lp-wrapper"><table><thead><tr><th id="lp-th">人物</th></tr></thead><tbody><tr><td id="lp-td">校对者</td></tr></tbody></table></div></div></div>',
  '  <div class="cm-line" id="lp-imgline"><div class="image-embed" id="lp-img"></div></div>',
  '  <div class="cm-line HyperMD-codeblock HyperMD-codeblock-bg" id="lp-codeblock">x = 1</div>',
  '  <div class="cm-line cm-active HyperMD-header HyperMD-header-1" id="lp-active-h1">主控思想</div>',
'  <div class="cm-line"><div class="cm-table-widget"><div class="table-cell-wrapper"><div id="cellline" class="cm-line cm-active">单元格文字</div></div></div></div>',
'  <div id="lp-h1" class="cm-line HyperMD-header HyperMD-header-1"><span id="lp-h1text" class="cm-header cm-header-1">一级</span></div>',
'  <div id="lp-h3" class="cm-line HyperMD-header HyperMD-header-3">三级</div>',
'  <div id="lp-h4" class="cm-line HyperMD-header HyperMD-header-4">四级</div>',
'  <div id="lp-active" class="cm-line cm-active">当前段落</div>',
'  <div id="lp-active-quote" class="cm-line cm-active HyperMD-quote HyperMD-quote-1"><span class="cm-blockquote-border">&gt;</span>引用里的当前行</div>',
'  <div id="lp-active-h2" class="cm-line cm-active HyperMD-header HyperMD-header-2">当前标题</div>',
'</div></div></div>',
  '<div class="markdown-source-view mod-cm6"><span id="sourceem" class="cm-em">源码模式</span></div>',
  '<div class="workspace">',
  '  <div class="workspace-split mod-left-split is-sidedock-collapsed" id="lsplit"><div class="lp-side-resizer lp-side-resizer-left" id="lresizer"></div></div>',
  '  <div class="workspace-split mod-right-split is-sidedock-collapsed" id="rsplit"><div class="lp-side-resizer lp-side-resizer-right" id="rresizer"></div></div>',
  '  <div class="workspace-split mod-left-split" id="lopen"></div>',
  '  <div class="workspace-split mod-right-split" id="ropen"></div>',
  '</div>',
  '<pre id="results"></pre>',
].join("\n");

/* 只模拟 Obsidian 核心里会影响断言的布局规则（摘自 obsidian.asar）：
   - 表格 widget：.table-wrapper 的 width:fit-content 与外层 !important 负 margin
     （没有它们，wrapper 填满父宽，auto margin 无可分空间，居中断言会假阳性）；
   - 引用竖线：核心在行 ::before 和 .cm-blockquote-border::before 各画一条，
     颜色/粗细读 --blockquote-border-color / --blockquote-border-thickness。
     v1.0.39 起主题不再自己画引用线、也不关这两处；断言改为验证
     「主题没有额外 border / padding / 引号」+「核心线确实是朱红 2px」；
   - 列表缩进（v1.0.40 新增）：核心给圆点 span 0.75em 的 padding，并给
     .cm-line 设 padding:0。之前这里没注入列表规则，主题的 padding 在没有
     竞争对手的样张里轻松通过 —— 这正是「混排列表没生效」却 32/32 PASS
     的假阳性根源。现在补齐，并改用「圆点与段首文字的实际渲染位置」断言。
   - 真实环境干扰（v1.0.41 新增，在 probe 里动态注入）：本库启用的
     「两端对齐」片段含 padding-left:1.2em !important，以及用户开着的
     lp-paragraph-space。片段挂的 .cm-list 在核心里不存在，只压阅读模式；
     这里验证它不会误伤实时预览列表。
   - 核心行内悬挂缩进（v1.0.43 修正，v1.0.44 定调）：真机 51px 来自核心 r3
     测量后的行内 textIndent=-f / paddingInlineStart=f，不是插件或后置 <style>。
     probe 会按同一算法重算。结论：主题既不覆盖这对行内值，也不设
     --list-padding-inline-start / --indentation-guide-* —— 一碰就和大纲线错位。
   核心 CSS 故意注入在主题之后，逼主题选择器写够长（防回归）。 */
const coreCss = `
:root{--list-indent-editing:.75em;--list-indent-source:0;--list-spacing:.075em}
.markdown-source-view{--list-padding-inline-start:var(--list-indent-source);--list-marker-space:0}
.markdown-source-view.is-live-preview{--list-padding-inline-start:var(--list-indent-editing);--list-marker-space:.25em}
.cm-formatting-list-ul,.cm-formatting-list-ol{font-variant-numeric:tabular-nums;padding-inline-start:var(--list-padding-inline-start)}
.markdown-source-view.mod-cm6 .cm-line{position:relative;padding:0;white-space:pre-wrap}
.cm-line.HyperMD-list-line{tab-size:var(--list-indent)}.markdown-source-view.mod-cm6 .cm-line.HyperMD-codeblock{max-inline-size:86%}
/* 模拟真实环境：光标停在标题行上时，核心会把这一行的上内边距清成 0（带 !important） */
.markdown-source-view.mod-cm6 .cm-line.cm-active[class*="HyperMD-header"]{padding-top:0!important}
.markdown-source-view.mod-cm6 .cm-table-widget{padding:4px;margin:0 -4px !important;overflow-x:auto}
.markdown-source-view.mod-cm6 .cm-table-widget .table-wrapper{width:fit-content}
.markdown-source-view.mod-cm6 .cm-blockquote-border{display:inline-block}
.markdown-source-view.mod-cm6.is-live-preview .HyperMD-quote::before{content:"\\200b";display:block;width:1px;border-inline-start:var(--blockquote-border-thickness) solid var(--blockquote-border-color);position:absolute;top:0;bottom:0}
.markdown-source-view.mod-cm6 .cm-blockquote-border::before{content:"\\200b";display:block;width:1px;border-inline-start:var(--blockquote-border-thickness) solid var(--blockquote-border-color);position:absolute;top:0;bottom:0}
`;

/* v1.0.43：真机证明 51px 是核心写入的行内悬挂缩进，不是后置样式表。
   样张首条列表原样带 text-indent:-51px + padding-inline-start:51px；probe
   按核心 r3 算法先清除旧行内值、量前缀宽度，再成对写回。这样既能测试
   上下文变量是否进入核心测量，也能防止后人只覆盖 padding 而留下负缩进。 */

const probe = `
try {
const $ = id => document.getElementById(id);
const s = (id, pseudo) => getComputedStyle($(id), pseudo || null);
const bg = v => v.backgroundImage;
// 模拟 asar @2586458 的核心 r3 算法：Bt 匹配「行首空白 + 列表标记」，
// 先清旧值，再量前缀实际宽度，最后成对写回负 text-indent / 正 padding。
// 这里用真实 DOM 中 marker 右缘作为前缀右缘；二级行前的两个空格也参与测量。
const liveListLines = Array.from(document.querySelectorAll(".cm-line.HyperMD-list-line"));
const syncCoreListIndent = () => {
  for (const line of liveListLines) {
    line.style.removeProperty("text-indent");
    line.style.removeProperty("padding-inline-start");
    line.style.removeProperty("padding-left");
  }
  for (const line of liveListLines) {
    const marker = line.querySelector(".cm-formatting-list-ul,.cm-formatting-list-ol");
    if (!marker) continue;
    const size = Math.round(marker.getBoundingClientRect().right - line.getBoundingClientRect().left);
    if (!size) continue;
    line.style.textIndent = (-size) + "px";
    line.style.paddingInlineStart = size + "px";
  }
};
syncCoreListIndent();
const out = {
  cssRules: document.styleSheets[0].cssRules.length,
  hasSupport: CSS.supports("selector(.cm-line:has(+ .cm-line.HyperMD-list-line))"),
  hasListSupport: CSS.supports("selector(.cm-line:has(+ .cm-line.HyperMD-list-line, + .cm-line + .cm-line.HyperMD-list-line) ~ .cm-line.HyperMD-list-line)"),
  complexNot: CSS.supports("selector(.cm-line.HyperMD-quote:not(.HyperMD-quote + .HyperMD-quote))"),
  nestedNot: CSS.supports("selector(p:not(li > p) + ul)"),
  widgetNot: CSS.supports("selector(.cm-line:not(.cm-table-widget *))"),
  indents: ["r-normal","r-tag","r-lead","r-after","r-fnp","r-quote","lp-normal","lp-tagline","lp-lead","lp-after","lp-tagmid"].map(id => s(id).textIndent),
  listPadding: ["r-standalone","r-sub","r-nested"].map(id => s(id).paddingInlineStart),
  // v1.0.48：引用 / callout 里的列表不能吃到「正文从属列表」那 3em
  quoteListPadding: ["r-qlist","r-clist","r-clist2"].map(id => s(id).paddingInlineStart),
  // 实时预览引用里的无序列表标记：文字透明 + 自画圆点
  quoteMarker: [s("qlmark").color, s("qlmark","::after").backgroundColor, s("qlmark","::after").position],
  leadGap: s("r-lead").marginBottom,
  liveListPadding: ["lp-list1","lp-list2"].map(id => s(id).paddingInlineStart),
  standaloneListPadding: s("lp-standalone").paddingInlineStart,
  nestedListPadding: s("lp-nested1").paddingInlineStart,
  lateListPadding: s("lp-late").paddingInlineStart,
  spacedListPadding: s("lp-list3").paddingInlineStart,
  bulletPadding: s("lp-bullet1").paddingInlineStart,
  bulletPaddingStandalone: getComputedStyle($("lp-standalone").querySelector(".cm-formatting-list-ul")).paddingInlineStart,
  nestedBulletPadding: s("lp-bullet2").paddingInlineStart,
  contextVars: [s("lp-list1").getPropertyValue("--list-padding-inline-start").trim(), s("lp-standalone").getPropertyValue("--list-padding-inline-start").trim(), s("lp-nested1").getPropertyValue("--list-padding-inline-start").trim()],
  listX: {
    paragraphFirst: $("lp-lead-first").getBoundingClientRect().left,
    subDot1: $("lp-dot1").getBoundingClientRect().left,
    subDot2: $("lp-dot2").getBoundingClientRect().left,
    standaloneDot: $("lp-dot3").getBoundingClientRect().left,
    lateDot: $("lp-dot4").getBoundingClientRect().left,
    spacedDot: $("lp-dot5").getBoundingClientRect().left,
    nestedDot: $("lp-dot6").getBoundingClientRect().left,
    standaloneNestedDot: $("lp-dot7").getBoundingClientRect().left,
    contentLeft: $("lp-after").getBoundingClientRect().left
  },
  quote: [s("q1").borderInlineStartWidth, s("q1").paddingInlineStart, s("q1","::before").content, s("q2","::before").content],
  quoteSingle: [s("q1").borderInlineStartWidth, s("qborder","::before").content, s("q1","::before").content, s("q2","::before").content],
  quoteCoreLine: [s("qborder","::before").borderInlineStartWidth, s("qborder","::before").borderInlineStartColor, s("q1","::before").borderInlineStartColor],
  // 引用线往左收 10px（v1.0.69）：和武线 / 当前段落竖线同一条竖线
  quoteLineInset: [s("q1","::before").insetInlineStart, s("q1","::before").borderInlineStartWidth],
  callout: [s("callout").borderInlineStartWidth, s("callout","::before").content, s("callout").paddingInlineStart],
  nested: [s("nested","::before").content, s("nested").borderInlineStartColor],
  tag: [s("lp-tagend").fontSize, s("lp-tagend").borderInlineEndWidth, s("lp-tagend","::after").content],
  links: [s("intext").textDecorationStyle, s("extext").textDecorationStyle, s("extext","::after").content, s("untext").textDecorationStyle, s("untext").color],
  linkTransition: [s("intext").transition, s("r-ext").transition],
  extArrow: s("r-ext","::after").content,
  imgIndent: [s("lp-imgline").textIndent, s("r-imgp").textIndent],
  codeBlockMax: [s("lp-codeblock").maxInlineSize, s("lp-codeblock").width],
  codeFrame: [s("lp-codeblock").borderLeftColor, s("lp-codeblock").borderLeftWidth, s("lp-codeblock").backgroundColor],
  tableHoverToken: (getComputedStyle(document.body).getPropertyValue("--table-row-background-hover") || "").trim(),
  tableHoverRule: [...document.styleSheets].some(sh => { try { return [...sh.cssRules].some(r => r.selectorText && /tbody tr:hover td/.test(r.selectorText) && /underline/.test(r.cssText)); } catch (e) { return false; } }),
  emphasis: /dot/.test(s("em").textEmphasis || ""),
  emphasisStyle: [s("em").fontStyle, (s("em").textEmphasisPosition || ""), bg(s("emmark")), bg(s("sourceem")), /dot/.test(s("emmark").textEmphasis || "")],
  footnote: [s("fnnum").fontSize, s("fndef").fontSize, s("fndef").borderInlineStartWidth, s("fndef").textIndent],
  linen: bg(s("paper")).includes("data:image/png") && !bg(s("paper")).includes("svg+xml"),
  sideFallback: [s("lsplit").width, s("rsplit").width, s("lresizer").display, s("lsplit").transform],
  rightInset: s("rsplit").insetInlineEnd,
  sideMin: [s("lopen").minWidth, s("ropen").minWidth],
  tableDefault: [s("r-table").marginInlineStart, s("r-table").marginInlineEnd, s("r-table").maxWidth, s("r-table").width],
  tableDataview: [s("r-dvtable").marginInlineStart, s("r-dvtable").maxWidth],
  tableWidget: [s("lp-wrapper").marginInlineStart, s("lp-widget").marginInlineStart],
  tableCell: s("cellline").textIndent,
  tableTextDefault: [s("r-th").textAlign, s("r-td").textAlign, s("lp-th").textAlign, s("lp-td").textAlign]
};
// 真实渲染位置（v1.0.45）：判据是「紧邻上一行是不是正文」。
//   正文带出的一级圆点 → 对齐段首；标题后 / 后续 / 隔空行 → 保持核心左缘。
out.subGap = +(out.listX.paragraphFirst - out.listX.subDot1).toFixed(2);
out.standaloneGap = +(out.listX.paragraphFirst - out.listX.standaloneDot).toFixed(2);
out.lateGap = +(out.listX.paragraphFirst - out.listX.lateDot).toFixed(2);
out.spacedGap = +(out.listX.paragraphFirst - out.listX.spacedDot).toFixed(2);
out.blockStep = +(out.listX.subDot2 - out.listX.subDot1).toFixed(2);
out.nestedStep = +(out.listX.nestedDot - out.listX.subDot1).toFixed(2);
out.standaloneNestedStep = +(out.listX.standaloneNestedDot - out.listX.standaloneDot).toFixed(2);
// 非正文带出的三个一级圆点必须完全同一条左缘
const backDots = [out.listX.standaloneDot, out.listX.lateDot, out.listX.spacedDot];
out.backSpread = +(Math.max.apply(null, backDots) - Math.min.apply(null, backDots)).toFixed(2);
// 全部一级圆点的极差（现在允许两个位置，仅记录）
const lvl1Dots = [out.listX.subDot1, out.listX.subDot2, out.listX.standaloneDot, out.listX.lateDot, out.listX.spacedDot];
out.leftSpread = +(Math.max.apply(null, lvl1Dots) - Math.min.apply(null, lvl1Dots)).toFixed(2);
out.edgeOffset = +(out.listX.subDot1 - out.listX.contentLeft).toFixed(2);
// 核心行内悬挂缩进必须完整保留：每一行的 padding 与 text-indent 等值反号。
out.coreInlinePairs = liveListLines.every(line => {
  const cs = getComputedStyle(line);
  const pad = parseFloat(cs.paddingInlineStart), indent = parseFloat(cs.textIndent);
  return pad > 0 && Math.abs(pad + indent) < 0.1 &&
    line.style.paddingInlineStart === cs.paddingInlineStart &&
    line.style.textIndent === cs.textIndent;
});

// v1.0.41：模拟真机上真实存在的两处干扰 —— 本库启用的「两端对齐」片段
// （padding-left:1.2em !important，.cm-list 在核心里不存在）与用户开着的
// lp-paragraph-space（阅读模式段落取消缩进）。量完立即移除，不影响主断言。
const userStyle = document.createElement("style");
userStyle.textContent = ".markdown-preview-view ul,.markdown-preview-view ol,.cm-list{padding-left:1.2em !important;word-spacing:-.08em}";
document.head.appendChild(userStyle);
// v1.0.75：强调开关 —— 打开 lp-em-italic 后回到真斜体、不再画点
document.body.classList.add("lp-em-italic");
out.emItalic = [s("em").fontStyle, /dot/.test(s("em").textEmphasis || "")];
document.body.classList.remove("lp-em-italic");

document.body.classList.add("lp-paragraph-space");
out.realEnv = {
  paraFirst: $("lp-lead-first").getBoundingClientRect().left,
  subDot: $("lp-dot1").getBoundingClientRect().left,
  liveListPad: s("lp-list1").paddingInlineStart,
  liveListPadLeft: s("lp-list1").paddingLeft,
  readListPadLeft: s("r-sub").paddingLeft,
  readParaIndent: s("r-normal").textIndent
};
out.realEnvGap = +(out.realEnv.paraFirst - out.realEnv.subDot).toFixed(2);
userStyle.remove();
document.body.classList.remove("lp-paragraph-space");

// 真机同类证据：保留核心行内 style，并记录计算后的正负值与圆点位置。
out.coreInlineExample = {
  inlineStyle: $("lp-list1").getAttribute("style"),
  padInlineStart: s("lp-list1").paddingInlineStart,
  textIndent: s("lp-list1").textIndent,
  dotX: $("lp-dot1").getBoundingClientRect().left,
  paraX: $("lp-lead-first").getBoundingClientRect().left
};

// v1.0.39：用 CSSOM 审计三条链接 hover 规则，确认没有衬底 / 圆角 / box-decoration-break
const sheetRules = Array.from(document.styleSheets[0].cssRules);
const findRule = pred => sheetRules.find(r => r.selectorText && pred(r.selectorText));
const hoverAudit = r => r ? {
  present: true,
  noBg: !/background/.test(r.cssText),
  noRadius: !/border-radius/.test(r.cssText),
  noBdb: !/box-decoration-break/.test(r.cssText),
  hoverColor: /--lp-link-hover/.test(r.cssText)
} : { present: false };
out.hoverAudit = [
  hoverAudit(findRule(s => s.trim() === ".markdown-rendered a:hover")),
  hoverAudit(findRule(s => s.startsWith(".markdown-source-view.mod-cm6.is-live-preview .cm-hmd-internal-link:hover,"))),
  hoverAudit(findRule(s => s.startsWith(".markdown-source-view.mod-cm6.is-live-preview .cm-hmd-internal-link:hover .cm-underline"))),
];
out.linkHoverLight = getComputedStyle(document.body).getPropertyValue("--lp-link-hover").trim();
out.linkHoverDarkDefined = sheetRules.some(r => r.selectorText === ".theme-dark" && /--lp-link-hover/.test(r.cssText));

// v1.0.45：列表几何只允许一条「+ 链 + 只设前缀变量」的上下文规则。
// 禁止出现的东西——v1.0.42 直接压 padding（留下负 text-indent，圆点被拉左）、
// v1.0.43 用 ~ 通用兄弟（认不出列表块结束，标题下的清单也被推右）——
// 都由 listContextOk 守住：选择器必须带 + 链、不得出现 ~、只写
// --list-padding-inline-start，绝不碰 padding / text-indent。
const listGeomProps = ["padding-inline-start", "padding-left", "--list-padding-inline-start",
  "--indentation-guide-editing-indent", "--indentation-guide-source-indent"];
const listGeomRules = sheetRules.filter(r => {
  const sel = r.selectorText || "";
  if (!sel.includes("HyperMD-list-line")) return false;
  const st = r.style || {};
  return listGeomProps.some(p => st.getPropertyValue(p));
});
out.listGeomRuleCount = listGeomRules.length;
out.listGeomRules = listGeomRules.map(r => r.cssText.slice(0, 160));
out.listContextOk = listGeomRules.every(r => {
  const sel = r.selectorText || "", st = r.style || {};
  return sel.includes(':not([class*="HyperMD"]') && sel.includes("+ .HyperMD-list-line") &&
    !sel.includes("~") && st.getPropertyValue("--list-padding-inline-start") &&
    !st.getPropertyValue("padding-inline-start") && !st.getPropertyValue("padding-left") &&
    !st.getPropertyValue("text-indent");
});
out.listPadRulesNoOldVar = sheetRules.every(r => !r.cssText.includes("--lp-live-list-shift"));

// v1.0.47：删掉了两个假开关（lp-sub-list-indent / lp-list-flush）。
// 前者只在 --lp-list-align 为空时才被读到，一开「关闭列表右移」就彻底失效；
// 后者等于「关闭列表右移 + 取消引导段落缩进」，而后者已被 lp-live-flush 覆盖。
// 这里守住两件事：主题里不再有任何规则引用它们；阅读模式从属列表的 3em 写死。
// 注意：probe 是模板字符串，别写含反斜杠的正则，一律用 indexOf。
out.deadSettingsGone = !sheetRules.some(r =>
  r.cssText.indexOf("lp-list-flush") >= 0 || r.cssText.indexOf("--lp-sub-list-indent") >= 0);
const readSubRule = sheetRules.find(r => (r.selectorText || "").includes(".markdown-rendered p:not(li > p) + ul"));
out.readSubPad = readSubRule ? readSubRule.style.getPropertyValue("padding-inline-start") : "(未找到)";

// 模拟 sidebar-sync 插件写入的实时宽度（body 内联变量优先级最高）
document.body.style.setProperty("--lp-side-left-width", "312px");
out.sideSynced = [s("lsplit").width, s("rsplit").width, s("lopen").minWidth];
// transform 有 0.16s 过渡，同一帧读到的是过渡中间值；临时关掉过渡再断言终值
$("lsplit").style.transition = "none";
document.body.classList.add("lp-side-dragging");
out.sideDragging = s("lsplit").transform;
document.body.classList.remove("lp-side-dragging");
$("lsplit").style.transition = "";
document.body.style.removeProperty("--lp-side-left-width");

// v1.0.46 新增的三个 Style Settings 开关。
// lp-live-flush：实时预览正文顶格，只去 text-indent，两端对齐必须保留。
document.body.classList.add("lp-live-flush");
out.liveFlush = [s("lp-lead").textIndent, s("lp-normal").textIndent, s("lp-lead").textAlign];
document.body.classList.remove("lp-live-flush");
// lp-no-list-indent：只关列表右移，圆点应回到与标题后清单相同的 x。
document.body.classList.add("lp-no-list-indent");
syncCoreListIndent();
out.noListIndent = [$("lp-dot1").getBoundingClientRect().left, $("lp-dot3").getBoundingClientRect().left,
  s("lp-lead").textIndent];
document.body.classList.remove("lp-no-list-indent");
syncCoreListIndent();
// lp-hide-indent-guide：核心画线的宽度与颜色都归零。
document.body.classList.add("lp-hide-indent-guide");
out.hideGuide = [getComputedStyle(document.body).getPropertyValue("--indentation-guide-width").trim(),
  getComputedStyle(document.body).getPropertyValue("--indentation-guide-color").trim()];
document.body.classList.remove("lp-hide-indent-guide");

// 左对齐档 lp-table-full-width（v1.0.50 改名）：两种视图都只取消居中，宽度不变。
// 原来阅读模式那条会 width:100% 拉满，和实时预览（只改 margin）行为不一致，已统一。
out.tableDefaultWidth = s("r-table").width;
document.body.classList.add("lp-table-full-width");
out.tableFull = [s("r-table").marginInlineStart, s("r-table").width, s("lp-wrapper").marginInlineStart];
document.body.classList.remove("lp-table-full-width");

// 可选档 lp-table-center-text：两种视图的 th / td 都居中
document.body.classList.add("lp-table-center-text");
out.tableTextCentered = [s("r-th").textAlign, s("r-td").textAlign, s("lp-th").textAlign, s("lp-td").textAlign];
document.body.classList.remove("lp-table-center-text");

// 关掉悬浮开关后把手必须隐藏，固定侧栏不能被挡
document.body.classList.remove("lp-hover-sidebar");
out.resizerHidden = s("lresizer").display;
document.body.classList.add("lp-hover-sidebar");

document.body.classList.remove("lp-linen");
// 当前段落（v1.0.60）：不再铺色带，改为左缘一道 2px 朱红竖线；
// 引用行、表格单元格里不重复画（引用本来就有核心的朱红线）。
out.activeLineBg = s("lp-active").backgroundColor;
out.activeMark = [s("lp-active", "::after").content, s("lp-active", "::after").width, s("lp-active", "::after").backgroundColor];
out.activeUnderline = [s("lp-active").textDecorationLine, s("lp-active").textDecorationThickness, s("lp-active").textDecorationColor, s("lp-active").textUnderlineOffset];
out.activeUnderlineOther = [s("lp-active-quote").textDecorationLine, s("cellline").textDecorationLine];
out.hoverUnderline = [...document.styleSheets].some(sh => { try { return [...sh.cssRules].some(r => r.selectorText && /\.markdown-rendered p:hover/.test(r.selectorText) && /underline/.test(r.cssText)); } catch (e) { return false; } });
out.activeMarkLeft = s("lp-active", "::after").insetInlineStart;
out.activeQuoteMark = s("lp-active-quote", "::after").content;
out.activeCellMark = s("cellline", "::after").content;
out.activeHeadingMark = [s("lp-active-h2", "::after").content, s("lp-active-h2", "::after").width];
// 古籍标题（v1.0.63）：H1 书牌双线框 + 可选印章；H2–H6 文武线框；当前标题变朱红
document.body.classList.add("lp-classic-headings");
out.classicH1 = [s("r-h1").borderTopWidth, s("r-h1", "::before").borderTopWidth];
out.classicH1Pad = [s("r-h1").paddingTop, s("r-h1").paddingBottom];
out.inlineTitleFrame = [s("r-inlinetitle").borderTopWidth, s("r-inlinetitle").outlineWidth, s("r-inlinetitle").outlineOffset];
out.classicH2Before = s("r-head", "::before").insetBlockStart;
out.classicH2 = [s("r-head").borderBottomWidth, s("r-head").borderBottomColor, s("r-head", "::before").position, s("r-head", "::before").height, s("r-head", "::before").insetBlockEnd];
out.classicH2Width = [s("r-head", "::before").width, s("r-head").width];
out.classicH3 = [s("r-h3", "::before").width, s("r-h3", "::before").backgroundColor, /matrix|rotate/.test(s("r-h3", "::before").transform)];
out.classicH3Line = [s("r-h3").borderBottomWidth, s("r-h3").borderBottomColor, s("r-h3").paddingBottom];
out.classicH4 = [s("r-h4", "::before").width, s("r-h4", "::before").backgroundColor, /matrix|rotate/.test(s("r-h4", "::before").transform)];
out.classicH5 = [s("r-h5", "::before").width, s("r-h5", "::before").backgroundColor];
out.classicH6 = s("r-h6", "::before").content;
  out.plaqueFrame = [s("r-meta").borderTopWidth, s("r-meta").borderTopColor, s("r-meta", "::before").borderTopWidth, s("r-meta", "::before").inset];
out.classicTint = [s("lp-active-h2").borderBottomColor, s("r-head").borderBottomColor];
document.body.classList.add("lp-seal");
document.body.style.setProperty("--lp-seal-text", '"天水"');
out.classicSeal = [s("lp-h1text", "::after").content, s("lp-h1text", "::after").backgroundColor, s("lp-h1text", "::after").display, s("lp-h1text", "::after").width, s("lp-h1text", "::after").height];
  out.inlineTitleSeal = [s("r-inlinetitle", "::after").content, s("r-inlinetitle", "::after").backgroundColor];
  document.body.classList.add("lp-jade");
  document.body.classList.remove("lp-jade");
  out.plaqueSeal = [s("r-meta", "::after").content, s("r-meta", "::after").backgroundColor, s("r-meta", "::after").position, s("r-meta", "::after").fontSize, s("r-meta", "::after").transform, s("r-meta", "::after").insetBlockEnd, s("r-meta", "::after").insetInlineEnd];
// 印章文字忘了打引号：@property 把它当成非法字符串，退回初始值「天水」而不是整个消失
document.body.style.setProperty("--lp-seal-text", "天水");
out.classicSealFallback = s("lp-h1text", "::after").content;
document.body.style.removeProperty("--lp-seal-text");
document.body.classList.remove("lp-seal");
document.body.classList.remove("lp-classic-headings");
out.noTexture = bg(s("paper"));
$("results").textContent = JSON.stringify(out);
} catch (e) {
  document.getElementById("results").textContent = JSON.stringify({ __probeError: String(e), stack: e && e.stack });
}
document.querySelectorAll("style").forEach(el => el.remove());
document.body.innerHTML = document.getElementById("results").outerHTML;
`;

const html = [
  '<!doctype html><html><head><meta charset="utf-8"><style>',
  css,
  '</style><style>',
  coreCss,
  '</style></head><body class="theme-light lp-linen lp-no-grain lp-hover-sidebar">',
  dom,
  '<script src="/probe.js"></script>',
  '</body></html>',
].join("\n");

(async () => {
  const server = http.createServer((req, res) => {
    if (process.env.LP_DEBUG) console.error("REQ " + req.url);
    if (req.url === "/probe.js") {
      res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8" });
      res.end(probe);
    } else {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(html);
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = "http://127.0.0.1:" + server.address().port + "/";
  const child = spawn(browser, [
    "--headless", "--disable-gpu", "--no-first-run",
    "--dump-dom", "--virtual-time-budget=1500", url,
  ], { stdio: ["ignore", "pipe", "pipe"] });
  let stdout = "", stderr = "";
  child.stdout.on("data", (d) => (stdout += d));
  child.stderr.on("data", (d) => (stderr += d));
  const code = await new Promise((resolve) => child.on("close", resolve));
  server.close();

  const match = stdout.match(/<pre id="results">([\s\S]*?)<\/pre>/);
  if (!match) {
    console.error(stderr.slice(-2000) || stdout.slice(-2000));
    process.exit(1);
  }
  let out;
  try {
    out = JSON.parse(match[1].replace(/&quot;/g, '"').replace(/&amp;/g, "&"));
  } catch (e) {
    console.error("探针返回内容无法解析，前 800 字符：\n" + match[1].slice(0, 800));
    console.error("\nDOM 尾部：\n" + stdout.slice(-1200));
    console.error("\n浏览器 stderr：\n" + stderr.slice(-1500));
    process.exit(1);
  }
  if (out.__probeError) {
    console.error("探针 JS 异常：\n" + out.__probeError + "\n" + (out.stack || ""));
    process.exit(1);
  }

  /* v1.0.49：两条「标签在段首就不缩进」的规则已删除（:first-child 数不到文字节点，
     会把「行内标签 —— #tag」这种行误判）。现在带标签的段落一律保留 2em：
     · r-tag（阅读模式，段首是标签）→ 32px
     · lp-tagline（实时预览，行首是标签）→ 32px
     · lp-tagmid（实时预览，文字在前、标签在中）→ 32px ← 这条是本次 bug 的回归守卫 */
  const expectedIndents = [
    "32px", "32px", "32px", "32px", "0px", "0px",
    "32px", "32px", "32px", "32px", "32px",
  ];
  const checks = {
    "CSS 完整解析": out.cssRules > 300,
    ":has() / 复杂 :not() 可用": out.hasSupport && out.complexNot && out.nestedNot && out.widgetNot,
    "首行缩进（含标签行一律两字）": JSON.stringify(out.indents) === JSON.stringify(expectedIndents),
    "行内标签不再吃掉实时预览缩进": out.indents[10] === "32px" && out.indents[7] === "32px",
    "阅读模式从属列表右移、独立列表贴左缘": parseFloat(out.listPadding[1]) > parseFloat(out.listPadding[0]) + 10 && out.listPadding[0] === "24.8px" && out.listPadding[2] === "24.8px",
    "引导语与列表贴紧": parseFloat(out.leadGap) < 10,
    "实时预览：正文带出的一级圆点对齐段首两字": Math.abs(out.subGap) < 2,
    "正文带出的列表块整块右移（块内不错位）": Math.abs(out.blockStep) < 1 && out.liveListPadding[0] === out.liveListPadding[1],
    // v1.0.49 修：原来拿「独立列表行的 padding」去比「正文带出列表的圆点 padding」，
    // 是两个不同的量（24px vs 32px），必然 FAIL。这里改成断言主题没有改写
    // 核心的前缀变量（仍是 :root 的 .75em），配合圆点位置即可证明「贴着左缘」。
    "标题后的清单保持核心左缘": out.standaloneGap >= 18 && out.contextVars[1] === ".75em",
    "后续 / 隔空行的清单同样保持左缘": out.lateGap >= 18 && out.spacedGap >= 18 && out.backSpread < 1.5 && out.spacedListPadding === out.standaloneListPadding,
    "正文带出列表的二级比一级更深": out.nestedStep > 4,
    "独立清单的二级层级也未被压平": out.standaloneNestedStep > 4,
    "列表几何只有一条 + 链规则且只设前缀变量": out.listGeomRuleCount === 1 && out.listContextOk === true && out.listPadRulesNoOldVar === true,
    "核心正负行内悬挂缩进成对保留": out.coreInlinePairs === true && out.coreInlineExample.inlineStyle.includes("text-indent") && Math.abs(parseFloat(out.coreInlineExample.padInlineStart) + parseFloat(out.coreInlineExample.textIndent)) < 0.1,
    "真实环境（片段 !important + 段间留白）下列表仍对齐": Math.abs(out.realEnvGap) < 2 && parseFloat(out.realEnv.liveListPad) > 19 && out.realEnv.readListPadLeft === "19.2px" && out.realEnv.readParaIndent === "0px",
    "已删除的两个假开关不再被任何规则引用": out.deadSettingsGone === true && out.readSubPad === "3em",
    "引用 / callout 里的列表不再吃正文那 3em（回到核心默认 0）": out.quoteListPadding.every(v => v === "0px") && parseFloat(out.listPadding[1]) > 40,
    "实时预览引用里的无序列表标记画成圆点": out.quoteMarker[0] === "rgba(0, 0, 0, 0)" && out.quoteMarker[1] !== "rgba(0, 0, 0, 0)" && out.quoteMarker[2] === "absolute",
    "开关：实时预览顶格只去缩进、保留两端对齐": out.liveFlush[0] === "0px" && out.liveFlush[1] === "0px" && out.liveFlush[2] === "justify",
    "开关：关闭右移后正文带出的圆点回到核心左缘": Math.abs(out.noListIndent[0] - out.noListIndent[1]) < 1.5 && out.noListIndent[2] === "32px",
    "开关：隐藏大纲线把宽度与颜色都归零": parseFloat(out.hideGuide[0]) === 0 && out.hideGuide[1] === "transparent",
    "实时预览引用退回纯颜色（主题零规则）": out.quote[0] === "0px" && out.quote[1] === "0px" && !out.quote[2].includes("「") && !out.quote[3].includes("「") && out.quoteSingle[0] === "0px" && out.quoteSingle[1] !== "none",
    "核心引用线保留且为朱红 2px": out.quoteCoreLine[0] === "2px" && out.quoteCoreLine[1] === "rgb(176, 58, 44)" && out.quoteCoreLine[2] === "rgb(176, 58, 44)",
    "引用线回到文线列（和 callout / H1 边框同一列）": out.quoteLineInset[0] === "0px" && parseFloat(out.quoteLineInset[1]) >= 1.5,
    "callout 不被引用样式污染": out.callout[0] === "0px" && out.callout[2] === "0px" && !out.callout[1].includes("「"),
    "嵌套引用无主题装饰": !out.nested[0].includes("「"),
    "标签双框与右下细衬线": out.tag[1] === "2px" && out.tag[2] === '""' && parseFloat(out.tag[0]) > 0,
    "三类链接状态可辨（实时预览不再有主题箭头）": out.links[0] === "solid" && out.links[1] === "dotted" && out.links[2] === "none" && out.links[3] === "dashed",
    "链接有平滑过渡且不再过渡背景色": out.linkTransition[0].includes("0.16s") && out.linkTransition[1].includes("0.16s") && !out.linkTransition[0].includes("background") && !out.linkTransition[1].includes("background"),
    "阅读与实时预览外链都只剩核心箭头": out.extArrow === "none" && out.links[2] === "none",
    "hover 无衬底 / 圆角，只靠颜色": out.hoverAudit.length === 3 && out.hoverAudit.every(a => a.present && a.noBg && a.noRadius && a.noBdb && a.hoverColor),
    "hover 专用色明暗两套都定义": out.linkHoverLight === "#123047" && out.linkHoverDarkDefined === true,
    "着重号改成 text-emphasis 逐字排点（单个西文字母也有点）": out.emphasis === true && out.emphasisStyle[0] === "normal" && /under/.test(out.emphasisStyle[1]) && out.emphasisStyle[2] === "none" && out.emphasisStyle[3] === "none" && out.emphasisStyle[4] === false,
    "强调 · 用真斜体开关：打开后是斜体、不再画点": out.emItalic[0] === "italic" && out.emItalic[1] === false,
    "图片行不带首行缩进（整行宽图不会被挤到下一行）": out.imgIndent[0] === "0px" && out.imgIndent[1] === "0px",
    "实时预览代码块撑满版心（不被核心的 86% 上限限住）": out.codeBlockMax[0] === "none",
    "代码块有文线框、底色透明不变色": parseFloat(out.codeFrame[1]) <= 1.5 && /194, 194, 183|69, 71, 79/.test(String(out.codeFrame[0])) && out.codeFrame[2] === "rgba(0, 0, 0, 0)",
    "标题行的上下内边距被钉死（书牌框不会时高时矮、光标进出不跳）": css.includes("padding-block: 0.6em !important") && css.includes("padding-block: 0.2em 0.42em !important"),
    "表格行悬停不铺灰底、改画文线灰下划线": (out.tableHoverToken === "transparent" || out.tableHoverToken === "") && out.tableHoverRule === true,
    "脚注上标 / 定义行 / 不缩进": parseFloat(out.footnote[0]) > 0 && out.footnote[1] === "14.4px" && out.footnote[2] === "1px" && out.footnote[3] === "0px",
    "关闭纸纹不误伤布纹": out.linen === true && out.noTexture === "none",
    "当前段落改为文字下划线（1px 细灰）": out.activeLineBg === "rgba(0, 0, 0, 0)" && out.activeMark[0] === "none" && out.activeUnderline[0] === "underline" && parseFloat(out.activeUnderline[1]) <= 1.5 && parseFloat(out.activeUnderline[3]) > 0,
    "下划线是文线灰、引用与表格里的当前行不加下划线": (String(out.activeUnderline[2]).includes("194, 194, 183") || String(out.activeUnderline[2]).includes("69, 71, 79")) && out.activeUnderlineOther[0] === "none" && out.activeUnderlineOther[1] === "none",
    "阅读模式悬停段落会浮现细灰下划线（:hover）": out.hoverUnderline === true,
    "引用 / 表格单元格里的当前行不重复画线": out.activeQuoteMark === "none" && out.activeCellMark === "none",
    "标题行不画当前段落竖线（::after 留给右侧装饰）": out.activeHeadingMark[0] === "none",
    "古籍标题：H1 是外粗内细双线框": out.classicH1[0] === "3px" && out.classicH1[1] === "1px",
    "古籍标题：H2 文武线在标题下方（下武 3px + 上文 1px）": parseFloat(out.classicH2[0]) >= 2.5 && out.classicH2[2] === "absolute" && parseFloat(out.classicH2[3]) <= 1.5,
    "H2 的文线和武线一样长（别继承蓝方块的 margin）": Math.abs(parseFloat(out.classicH2Width[0]) - parseFloat(out.classicH2Width[1])) < 2,
    "H1 标题在框里上下居中（上内边距比下多 4px 补墨迹重心）": Math.abs(parseFloat(out.classicH1Pad[0]) - parseFloat(out.classicH1Pad[1]) - 4) < 1.5,
    "内联标题也是书牌（外 3px + 内 1px）、开印章时带印": parseFloat(out.inlineTitleFrame[0]) >= 2.5 && parseFloat(out.inlineTitleFrame[1]) <= 1.5 && parseFloat(out.inlineTitleFrame[2]) < 0 && String(out.inlineTitleSeal[0]).includes("天水") && out.inlineTitleSeal[1] === "rgb(176, 58, 44)",
    "H2 的文线贴在标题下方（阅读模式不被章节号定位抢走 top）": parseFloat(out.classicH2Before) > 30,
    "属性区做成牌记（外武粗 3px + 内文细 1px）": parseFloat(out.plaqueFrame[0]) >= 2.5 && out.plaqueFrame[1] === "rgb(31, 32, 25)" && parseFloat(out.plaqueFrame[2]) <= 1.5,
    "牌记右下角随印章开关出现小朱印": String(out.plaqueSeal[0]).includes("天水") && out.plaqueSeal[1] === "rgb(176, 58, 44)" && out.plaqueSeal[2] === "absolute",
    "牌记朱印和 H1 那枚一样大、框内横平竖直（不斜、不出框）": parseFloat(out.plaqueSeal[3]) >= 18 && out.plaqueSeal[4] === "none" && parseFloat(out.plaqueSeal[5]) >= 5 && parseFloat(out.plaqueSeal[6]) >= 5,
    "古籍标题：H3 是朱红菱形题花": parseFloat(out.classicH3[0]) >= 6 && out.classicH3[1] === "rgb(176, 58, 44)" && out.classicH3[2] === true,
    "古籍标题：H4 是墨蓝题花": parseFloat(out.classicH4[0]) >= 6 && out.classicH4[1] === "rgb(46, 79, 102)" && out.classicH4[2] === true,
    "古籍标题：H5 是墨色小菱形、H6 无装饰": parseFloat(out.classicH5[0]) >= 5 && out.classicH5[1] === "rgb(31, 32, 25)" && out.classicH6 === "none",
    "古籍标题：当前标题整组变朱红": out.classicTint[0] === "rgb(176, 58, 44)" && out.classicTint[1] === "rgb(31, 32, 25)",
    "古籍标题：印章按开关出现、朱红底、方形按字数折行": out.classicSeal[0] === '"天水"' && out.classicSeal[1] === "rgb(176, 58, 44)" && out.classicSeal[2] === "inline-flex" && Math.abs(parseFloat(out.classicSeal[3]) - parseFloat(out.classicSeal[4])) < 0.5 && parseFloat(out.classicSeal[3]) >= 15,
    "印章排版按字宽折行（ic 单位，不受字体宽窄影响）": css.includes("2ic"),
    "古籍标题：印章文字没带引号也不会整个消失（退回初始值）": out.classicSealFallback === '"天水"',
    "侧栏宽度回退值 320px、把手可见": out.sideFallback[0] === "320px" && out.sideFallback[1] === "320px" && out.sideFallback[2] === "block" && out.sideFallback[3] !== "none",
    "插件变量覆盖左栏、右栏独立": out.sideSynced[0] === "312px" && out.sideSynced[1] === "320px",
    "固定展开侧栏有 min-width 地板（防点击闪烁）": out.sideMin[0] === "320px" && out.sideMin[1] === "320px" && out.sideSynced[2] === "312px",
    "拖动时钉住悬浮侧栏": out.sideDragging === "none",
    "关掉悬浮后把手隐藏": out.resizerHidden === "none",
    "右侧隐藏偏移与宽度联动": out.rightInset === "-320px",
    "阅读模式表格整块居中": parseFloat(out.tableDefault[0]) > 0 && out.tableDefault[0] === out.tableDefault[1] && out.tableDefault[2] === "100%",
    "Dataview 数据表格不被居中": out.tableDataview[0] === "0px" && out.tableDataview[1] === "none",
    "实时预览表格居中且不碰外层容器": parseFloat(out.tableWidget[0]) > 0 && parseFloat(out.tableWidget[1]) <= 0,
    "左对齐档只取消居中、不改宽度": out.tableFull[0] === "0px" && out.tableFull[2] === "0px" && out.tableFull[1] === out.tableDefaultWidth,
    "文字居中档覆盖两种视图": out.tableTextDefault[0] === "start" && out.tableTextCentered.every(v => v === "center"),
    "表格单元格不空两格": out.tableCell === "0px",
  };

  console.log("主题版本: " + manifest.version + " | 浏览器: " + path.basename(browser));
  for (const [name, ok] of Object.entries(checks)) {
    console.log((ok ? "  PASS  " : "  FAIL  ") + name);
  }
  console.log("\n计算值:\n" + JSON.stringify(out, null, 2));
  if (code !== 0 || Object.values(checks).some((v) => !v)) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
