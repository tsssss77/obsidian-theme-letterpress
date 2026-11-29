# Letterpress 主题 · 更新日志

> 本文件自 v1.0.35 起维护，供后续接手者（人或 agent）快速对齐上下文。
> 主题文件只有两个：`theme.css`（全部样式）与 `manifest.json`（版本）。
> 用户主要在**实时预览 / 编辑模式**写小说，阅读模式基本不用——改样式时优先保证实时预览。

## 怎么接手

1. 先读 `theme.css` 顶部的 `@settings` 区块（Style Settings 开关）和 `01 色板` / `02 语义变量`，所有颜色都应走 `--lp-*` 变量，浅深色各定义一遍。
2. 改完跑回归：`node .workbuddy/verify-theme.cjs`（需要本机 Edge/Chrome；可用 `LETTERPRESS_BROWSER` 指定路径）。脚本把 `theme.css` 注入一份模拟 Obsidian DOM 的样张，读取 `getComputedStyle` + `getBoundingClientRect()` 做 **54 项断言**；样张里注入了核心的表格 widget 布局、引用竖线、以及**列表缩进（`--list-indent-editing` / `.cm-formatting-list-*` padding / `.cm-line{padding:0}`）** 规则（故意放在主题之后，逼选择器写得够长），在 probe 里动态模拟**本库真实启用的 CSS 片段与 Style Settings 配置**（v1.0.41），并按核心 r3 算法模拟**列表行内悬挂缩进**（v1.0.43）。**连续六轮的教训：样张里缺了什么真机有的东西，断言就会全绿但白测**——尤其别漏「加载顺序更靠后 / 优先级更高 / 行内样式」这一类干扰；加新功能时先补真机机制，断言尽量量真实渲染位置而不是只读取声明值。v1.0.45 起列表断言改为按上下文分场景：正文带出的一级圆点必须与段首同 x、标题后 / 后续 / 隔空行的必须回到核心左缘、两级必须递进；同时审计「改列表左侧几何的规则只能有一条 `+` 链且只设前缀变量」。不再断言某个具体 px 值，也不再用「所有圆点同一条左缘」。探针有 try/catch 错误上报；注意 probe 是模板字符串，**别在其中写含 `\(` 之类反斜杠的正则**（会被吞掉导致整个探针脚本语法错误）。
3. 侧栏宽度同步依赖可选插件 `.workbuddy/sidebar-sync/`（源码），本库已装到 `.obsidian/plugins/letterpress-sidebar-sync/`。**主题分发给别人时不会附带它**，CSS 会自动回退到 Style Settings 里的宽度。
4. 本库真机环境比样张多四类东西，排查「没生效」时先查它们：`.obsidian/snippets/两端对齐.css`（含 `padding-left:1.2em !important`）、`.obsidian/plugins/obsidian-style-settings/data.json`（`lp-paragraph-space: true` 等）、另外三个启用片段、以及**核心写入的列表行内悬挂缩进**（v1.0.43 确认真机 51px 来自 `textIndent=-f / paddingInlineStart=f`）。**核实某个类名或核心行为，一律搜 `D:/obsidian/resources/obsidian.asar`。**
5. 改动后记得 bump `manifest.json` 的 `version`（当前 **1.1.0**）。
6. 目视对照仓库根目录的 `Letterpress 样张.md`：引用、标签、链接、列表混排、着重号、脚注、callout、表格居中、纸纹开关各看一遍。无头浏览器测不到 CM6 的软换行折行、真实字体和窗口宽度相关的媒体查询。

---

## v1.1.0 — 2026-11-30

### 小版本进位（1.0.99 → 1.1.0）

到 1.0.99 攒满了一百个小版本，按"逢百进一"接到 `1.1.0`。**这一版没有新功能**——
只是版本号进位，顺便把 1.0.9x 这一批改动做个索引，免得回头翻 90 多条记录：

- **古籍标题定型**：书牌双线框、H2 文武线、H3–H5 题花、印章；印章改成方印 + `ic` 单位排版，
  不管什么字体都"两个字一行、四个字上二下二"；标题行的上下内边距钉死，光标进出框高不再跳。
- **实时预览**：代码块加 1px 文线框、内部行号（每块从 1 起，可关）、当前代码行上下灰细线；
  代码块底色透明不随光标变色；表格行悬停不再铺灰底、改成细灰下划线；
  当前段落标记从"左侧竖线"改成"文字下划线"（细灰，不再是朱红）。
- **阅读模式**：鼠标悬停的段落浮起细灰下划线。
- **深色模式**：正文 / 标题的墨色调暗一档（`#e9e8e0` → `#d6d3c8`），不再发亮。
- **属性区**：列表类（标签 / 多值）与文本类的值左缘对齐，整列统一留 8px。
- **仓库**：新增 `obsidian/` 目录（和真实 `.obsidian` 同构，整包拖进去即可安装），
  去掉 `.workbuddy` 等只有作者用得上的文件。

之后的小版本从 `1.1.1` 继续。

---

## v1.0.99 — 2026-11-29

### 属性区对齐（二）：标签文字还差 5.46px

v1.0.98 清掉了核心给列表值容器的 8px，chip 的**盒子**对齐了；但标签行的字看着还是靠右一点。
实测残留不在容器上，而在 chip 内部：`.multi-select-pill-content` 自带
`margin-inline-start: 5.46px`，所以标签文字比文本类的值右移 5.46px。

按"反其道而行之"的思路一起做了：

1. `.multi-select-pill-content` 的左外边距清零 → 标签文字和文本类的值真正对齐；
2. 给**所有类型**的属性值统一加 `padding-inline-start: 8px` → 整列离属性名松一点、看起来更整齐。

实测（样张）：文本 / 数字 / 多值 / 标签，值的文字起点全部是 **x = 923**，完全一致。

回归：断言扩到「chip 内容左边距清零」，**76/76 PASS**。

---

## v1.0.98 — 2026-11-29

### 修：属性区里列表类（标签 / 多值）的值比文本类的值右移 8px

核心给列表值的容器 `.multi-select-container` 加了一道 `padding-inline-start: 8px`，
而文本类（`.metadata-input-longtext`）、数字类（`.metadata-input-number`）都是 0——
于是"类型 → 主题样张"、"字数 → 1200"这些贴左边，而"人物 → 校对者"、"tags → letterpress"
的 chip 整体右移 8px，牌记里一行一个缩进，看着对不齐。

修法：`padding-inline-start: 0`（选择器写到 `.metadata-container .metadata-property-value`，
保证压得住核心那条同优先级的规则）。

回归：样张里补了一个「列表类属性值」+ 核心的 8px mock，断言"列表类与文本类值左缘对齐"，
**75/75 PASS**。

---

## v1.0.97 — 2026-11-29

### 印章排版写死：不管字体多窄，都保证"每行两个字"

**症状**：13 寸笔记本 / 手机上，印章里的字变成一行一个字
（`天 / 水` 甚至 `天 / 水 / 一 / 色` 竖着排）。

**根因**：方印是 `2.2em` 的盒子 + `0.18em` 左右内边距，能放字的净宽只有 `1.84em`——
中文一个字 1em，两个就要 2em，所以永远是"放得下一个、放不下两个"。字宽不同的字体
（比如你测试用的窄篆体）表现更乱：窄到能塞下三个字。

**修法**：把左右内边距改成用 **`ic` 单位**（`ic` = 当前字体的一个汉字字身宽度）反推，
让"能放字的净宽"恒等于 `2ic + 0.5em`：

```css
padding-inline: calc((2.6em - 2ic - 0.5em) / 2);
```

这样无论字体多宽多窄，**每行正好两个字**：两个字的印章是一行、四个字就是上二下二。
方框仍然用 `em` 保持正方形；字号从 `0.55em` 略降到 `0.5em`，给两行留出高度。
内联标题印、牌记小印同样处理。

回归：新增「印章排版按字宽折行（ic 单位）」，**74/74 PASS**。

---

## v1.0.96 — 2026-11-29

### 修：标题的书牌框/文武线"时高时矮"、光标进出会跳

v1.0.95 只在"光标所在行"上顶回内边距，但你反馈反了：光标在行上正常、移开又坏；而且相邻
两个一级标题之间空一行就会出错，空两行就正常——听着像"行间距不够"。

实测发现真正的原因不是行距，而是**同一种标题行的 `padding-top` 会自己丢掉**：
同一篇笔记里两条 class 完全一样的 H2，一条算出来 `padding-top: 0`、另一条 `0.2em`
（5.72px）。框高因此 61 ↔ 55 来回变，光标进出、滚动重排时就会"抽"一下、看着像字跑出框外。
H1 同理（102 ↔ 80），只是幅度更大更显眼。

**修法**：不再区分"光标在不在这一行"，给「古籍标题」下的一级、二级标题行**无条件钉死**
上下内边距（继续用 `!important`，因为清 padding 的那条规则带 `!important`）：

```css
body.lp-classic-headings .markdown-source-view.mod-cm6 .cm-line.HyperMD-header-1 { padding-block: 0.6em !important; }
body.lp-classic-headings .markdown-source-view.mod-cm6 .cm-line.HyperMD-header-2 { padding-block: 0.2em 0.42em !important; }
```

修后实测：所有 H1 一律 102px、所有 H2 一律 61px；光标离开 / 落在 H1 / 落在 H2 三种状态
位置完全一致，不再跳动。没有动行距——框高本来就没有互相压到（相邻两个书牌之间还有 79px）。

回归：断言改为「标题行的上下内边距被钉死」，**73/73 PASS**。

---

## v1.0.95 — 2026-11-29

### 修：光标进入一级标题时，书牌框"塌"一截、字跑到框外

**症状**（实时预览）：两个一级标题并排时，光标所在的那个书牌框比另一个矮一截，
文字和印章贴着上边框、甚至压到内框线上；把光标移开就恢复正常。

**根因**：光标停在标题行上时，核心（或某个插件）会给这一行加
`padding-top: 0 !important`（为了让编辑态的行首对齐）。书牌框的上下内边距本来是
`0.6em`，上边被清掉后框就矮了 22px（102 → 80），文字自然顶到框线上。

**修法**：用同样的 `!important` 把上内边距顶回来（选择器带上 `.cm-active` 保证只覆盖编辑态）：
`body.lp-classic-headings .markdown-source-view.mod-cm6 .cm-line.HyperMD-header-1.cm-active { padding-block: 0.6em !important; }`
二级标题同理，顶回 `0.2em 0.42em`，免得光标进出时文武线距字的距离跳一下。

回归：新增「光标进入一级标题时书牌框不矮一截」，**73/73 PASS**。

---

## v1.0.94 — 2026-11-29

### 表格行的悬停：灰底 → 文线灰下划线

表格悬停一直是"整行铺一层浅墨色"，看起来像"选中了这行"，和正文现在的下划线语言也不统一。
改成：悬停那一行的单元格文字浮起一道细灰下划线（`--lp-rule-strong`，与正文相同），
底色不再铺（`--table-row-background-hover: transparent`）。阅读模式与实时预览的表格组件都生效。

一个坑：`text-decoration` 挂在 `<tr>` 上时，浏览器算得出 `underline` 却画不出来（表格单元格会截断
装饰的传播），必须挂到 `td`/`th` 上才会真正渲染。

回归：新增「表格行悬停不铺灰底、改画文线灰下划线」，**72/72 PASS**。

---

## v1.0.93 — 2026-11-29

### 代码块改版：文线框 + 行号 + 当前行灰线；文字下划线改灰

1. **代码块成为"书页"**：四周一道 1px 文线框（`--lp-rule-strong`），底色改成透明——
   和纸面同色，光标进入某行时也不会变（核心原本会给代码行一层 3.5% 墨色、光标行又刷成透明，
   看起来"会变色"）。阅读模式的 `<pre>` 同步改成透明底 + 文线框、去掉圆角。
2. **行号**：实时预览里用 CSS 计数器给每个代码块从 1 编号（开头围栏行归零、结尾围栏行不计数），
   与 Obsidian 自带行号互不影响。新开关「代码 · 隐藏行号」（`lp-hide-code-lines`，默认关=行号开）。
   阅读模式做不到——那边整段代码是一个 `<pre>`，没有逐行元素。
3. **当前代码行**：实时预览里给光标所在行上下各一道 `--lp-rule` 的 1px 灰细线（VSCode 那种行标记，
   但不填底色），比边框更淡。
4. **文字下划线改灰**：当前段落的下划线、阅读模式悬停段落的下划线，从朱红改成文线灰
   （`--lp-rule-strong`，浅色 #c2c2b7 / 深色 #45474f），更像古籍里的铅笔界行，不再和"朱红=批注"抢含义。

回归：新增「代码块有文线框、底色透明」「下划线是文线灰」，**71/71 PASS**。

---

## v1.0.92 — 2026-11-28

### 阅读模式：鼠标停在哪一段，哪一段浮起朱红下划线

实时预览已经有了"当前段落"的下划线，阅读模式没有光标概念，但用纯 `:hover` 就能做到同样的观感：

- `.markdown-reading-view .markdown-rendered p:hover`（以及列表项里**最内层**的 `li`）
  加 1px 朱红下划线，透明度 52%（比实时预览的 58% 再淡一点，因为悬停是临时动作）；
- 只影响正在悬停的那一段，移开即消失；链接、行内代码、加粗这些子元素一起跟着划线；
- 用 `:has()` 排掉带子列表的 `li`，避免父子项一起亮。

回归新增一条结构断言（样式表里确实存在这条 `p:hover` 下划线规则），**70/70 PASS**。

---

## v1.0.91 — 2026-11-28

### 修：实时预览的代码块整体偏左

**症状**：代码块的灰底左贴版心、右边空出一截，看着整体偏左；把行宽调成 30 / 34 / 42 字
都一样。

**根因**：核心给实时预览的代码块行加了一道 `max-inline-size: 86%`（实测 42 字版心 924px →
上限 794.64px）。因为是**百分比**，换任何行宽都是同样比例，所以怎么调都"偏左"。
（阅读模式用的是 `<pre>`，没有这道限制，所以只有实时预览有这个现象。）

**修法**：`body .markdown-source-view.mod-cm6 .cm-line.HyperMD-codeblock { max-inline-size: none; }`
—— 前面挂 `body` 是为了压过核心那套（回归脚本里核心 CSS 故意注入在主题之后）。

回归：核心 mock 里补上这条 86% 的上限 + 一条代码块样张行，断言"代码块撑满版心"，
**69/69 PASS**。

---

## v1.0.90 — 2026-11-28

### 当前段落标记：左侧朱红竖线 → 文字下划线

用户提的：那条竖线怎么摆都对不齐——正文没有左内缩，画在版心会压到每段第一个字，
画在外面 10px 又和引用线 / 书牌框线错开一列。

干脆不画线了：**当前段落的文字加一道 1px 朱红下划线**
（`text-decoration`，58% 不透明、offset 0.26em、`skip-ink: auto`）。
下划线只跟着文字走，软换行、首行缩进、两端对齐天然对齐，也不跟任何竖线抢位置。

范围：只作用于正文段落行；引用行（本来就有核心的朱红竖线）、标题行（有自己的装饰）、
代码块、frontmatter、带图片的行、表格 / 嵌入块里的迷你编辑器一律不加。

回归：两条竖线断言换成「下划线 1px 朱红 + 引用/表格当前行不加下划线」，**68/68 PASS**。

---

## v1.0.89 — 2026-11-28

### 修：实时预览里 H2 的文线比武线短一截

**根因**：文线是 `::before`（绝对定位、`inset-inline: 0`、宽度 auto），
而主题早期给 H2 画蓝色小方块时留过 `margin-inline-end: 0.55em`——这条 margin 一直还在，
把文线右端往里挤了 `0.55em × 28.6px ≈ 15.7px`。武线是 `border-block-end`，不吃 margin，
所以只有文线短。阅读模式的 H2 方块规则不同，所以那边看不出来。

修法：给这条 `::before` 显式 `margin: 0`。修后量出来文线 924px = 行宽 924px（原来 908.28px）。

回归：新增「文线宽 = 元素宽（±2px）」一条，**68/68 PASS**。

---

## v1.0.88 — 2026-11-28

### 深色模式的字略微调暗

深色模式原来用 `#e9e8e0`（暖白，对比度约 13.4:1），确实有点扎眼。把墨夜色阶顶端两档各压一档：

| token | 之前 | 现在 |
| --- | --- | --- |
| `--color-base-100`（正文 / 标题 / 内联标题的墨色） | `#e9e8e0` | **`#d6d3c8`** |
| `--color-base-90` | `#dadbd5` | `#cacbc5` |

对比度从约 13.4:1 降到 **约 11.8:1**，仍然远高于 WCAG AAA 的 7:1，只是把"发亮"压下去一档。
浅色模式完全没动。所有深色文字（正文、标题、书牌边框、题记）都跟着这一档变，因为主题里
它们统一出自 `--lp-ink = --color-base-100`。

回归 67/67 PASS（不涉及断言）。

---

## v1.0.87 — 2026-11-28（只动文档与截图）

### README 与截图全线更新，并声明玉佩图像由 AI 生成

主题已经从"标题记号"那版走到了"书牌 + 文武线 + 题花 + 牌记"，但 README 里的描述、
截图、断言数都还停在旧版。这次一起补齐：

- **截图全部重拍**（阅读模式 / 实时预览各一张，另加标题阶梯、属性牌记、玉佩特写）：
  `assets/live-1.png`（书牌标题 + 玉佩 + 牌记）、`live-2.png`（账簿表格与清单）、
  `live-3.png`（实时预览的着重号 / 链接 / 标签 / 多色高亮）、
  `headings.png`（H1–H6 整条阶梯）、`metadata.png`（牌记 + 内联标题书牌）、`jade.png`（玉佩）；
- **两色表的落点重写**：H4 墨蓝题花、H3 朱红题花、印章、牌记外框等新元素归位；
- **版面/实时预览/样式设置**里的描述同步到第四版标题与牌记；
- 回归条数 54 → **67**；
- **玉佩素材来源声明**：底图由 AI 生成（腾讯元宝），抠图后用 VTracer 矢量化，
  裁边、base64 内联进插件；README 在玉佩一节与「许可」里各写了一次，并注明
  "主题本体不含任何 AI 生成图像，布纹/噪点/题花/印章都是手写 CSS/SVG"。

只改 README 与 `assets/`，`theme.css` 未变。

---

## v1.0.86 — 2026-11-28

### 玉佩插件 v0.2.0：方向修正、晃得更久、移动端可点

1. **方向修正**：之前想反了。CSS 的 `rotate(+deg)` 是顺时针，而玉佩挂在绳子上端、
   `transform-origin` 在上沿——所以 **正值视觉上是"往左摆"**。冲量改成取 `vx` 的反号：
   鼠标向左划 → 玉佩向左摆，向右划 → 向右摆。
2. **晃得更久**：阻尼 `C` 从 3.2 降到 2.1（劲度 K 26 → 24）。最大幅度下从约 2.5 秒
   延长到约 **5 秒**才完全停，来回换向多次，手感更像真的挂着。
3. **移动端**：没有悬停，改成**轻点标题一下**——随机方向、随机力度（55~130°/s）摆一下；
   桌面端的鼠标划动逻辑不变，两套互不干扰（`pointerType === 'mouse'` 交给划动）。

插件版本 0.2.0。主题本体未变（278 KB）。

---

## v1.0.85 — 2026-11-28

### 玉佩改成独立插件：真正的"拨一下"物理摆动

CSS 做不了"按鼠标方向/速度摆、离开后继续晃"，所以按要求写了个小插件
`plugin/letterpress-jade-sway/`（`manifest.json` + `main.js` + `styles.css`，无构建步骤）：

- **阻尼摆模型**：`θ'' = -K·θ - C·θ'`（K=26, C=3.2），逐帧 `requestAnimationFrame` 积分，
  角度写进 CSS 变量 `--lp-jade-angle`，样式表里 `transform: rotate(var(--lp-jade-angle))`；
- **按方向与速度拨动**：监听 `pointermove`（伪元素属于 `.inline-title`，所以划过玉佩本身也算），
  用两次采样算横向速度 `vx`，`ω += vx × 0.05`（夹在 ±150°/s），右划向右、左划向左，越快越大；
- **离开鼠标继续晃**：冲量只加一次，之后全靠 K/C 自然衰减，摆幅 15° → 10° → 5° → 2° → 停；
- **再次划过叠加/重置**：同向继续加力，反向抵消；45 ms 内不重复施加，避免一次划动叠加过猛；
- 尊重 `prefers-reduced-motion`；卸载时清掉变量与 rAF。

同时删掉 `snippets/letterpress-jade.css|svg`（主题仓库不再带那份 160 KB 的片段），
README 改为"装可选插件"。主题本体仍是 278 KB、未变。

---

## v1.0.84 — 2026-11-28（只改玉佩片段）

### 玉佩摆动：离开鼠标时平滑收住 + 重复划过会重播

用户提的两件事——"鼠标离开后动画继续"和"播放期间再划过要重播"——纯 CSS 只能做一半：

- **重播**：没问题。`:hover` 结束时 animation 被撤掉，再进入时从 0 重新开始，天然就是重播；
- **离开后继续摆完**：做不到。CSS 的 animation 绑在选择器上，`:hover` 一撤动画就没了，
  CSS 也没有"状态消失后再播完"的机制（`animation-play-state` 只会在原地冻结，不是继续）。
- 折中办法：在 `::before` 上加 `transition: transform 0.45s cubic-bezier(...)`。
  动画被撤掉时，transform 会从"当前摆到的角度"平滑回 0——看起来像余摆收住，而不是瞬间弹回。
  真正的"离开后继续摆几下"需要一小段 JS（读 mousemove 的角速度），这次按要求不做插件。

改动只在 `snippets/letterpress-jade.css`，主题本体（theme.css）未变。

---

## v1.0.83 — 2026-11-28

### 玉佩从主题里摘出来，改成独立 CSS 片段（theme.css 436 KB → 278 KB）

那张手绘 SVG 内联进 theme.css 会多出 ~155 KB，既占体积、以后改主题也碍事。
现在拆成可选片段：

- `snippets/letterpress-jade.css`（片段本体，图仍是 base64 内联，装法见仓库 README）；
- `snippets/letterpress-jade.svg`（图源，已裁空白边、坐标 1 位小数，改图后重新转 base64）；
- theme.css 里的 `lp-jade` 开关、规则、关键帧全部删除，**体积回到 278 KB**。

同时：

- **玉佩往上挪了**：SVG 的 `viewBox` 裁到墨迹边界（原图 144×469 里内容只占 23..140 / 34..455），
  片段的定位改成 `inset-block-start: 100%`，绳圈顶端正好贴在标题框下沿；
- **摆动改成"被拨一下"的阻尼效果**：`lp-jade-flick` 关键帧 9 段、幅度 4.6° → 0.3° 递减，
  2.4 s `ease-out` 收住。**注**：纯 CSS 读不到鼠标的方向和速度，只能做成固定方向衰减；
  要"从左往右划 → 向右摆、划得越快摆得越大"那种，需要一小段 JS。

回归脚本同步删掉玉佩相关项（改为片段后主题里没有了），**67/67 PASS**。

---

## v1.0.82 — 2026-11-28

### 玉佩换成手绘版（用户提供的 SVG）

把主题里那枚"代码画的"玉佩换成了用户给的手绘 SVG（VTracer 描的 312 条路径，144×469）：

- 先做了一遍瘦身：去掉 XML 声明 / 注释、折叠空白、路径坐标保留 1 位小数，
  **137 KB → 118 KB**，再转 base64 内联进 theme.css；
- 尺寸放到 72×235px（等比例），绳圈从标题框下沿接出去、玉璧正好压在牌记上沿、
  穗子垂在牌记里；
- 悬停摇晃的动画不变（`transform-origin` 在绳子顶端）。

**关于"能不能把 SVG 单独放一个文件、CSS 里写链接"**：主题不行。Obsidian 把主题 CSS
**内联注入成 `<style>`**（我验证过：文档里只有 `app.css` 是 `<link>`，主题是 style 标签，
`baseURI` 是 `app://obsidian.md/index.html`），所以相对路径 `url("xxx.svg")` 解析不到主题目录。
可行做法只有：① base64 内联（现在这样）；② 写绝对 `app://` 路径（换台机器/换库就断，不通用）。
源文件已存进仓库 `assets/jade-pendant.svg`，方便以后改图后重新生成。

---

## v1.0.81 — 2026-11-28

### 内联标题留白放宽 + 可选「挂一枚玉佩」

1. **内联标题更宽敞**：书牌内边距从 `0.34em / 0.62em` 放到 `0.62em / 1.05em`，
   文武线和文字之间留出呼吸感（上下仍按墨迹重心成对补 2px）。

2. **玉佩挂饰**（新开关 `lp-jade`，默认关）：标题框右下角挂一枚玉佩——
   绳结 + 玉璧 + 穗子，纯 SVG data-URI 画的（渐变玉色、半透明高光），不引外部文件。
   - 绳子从标题框**下沿**接出去，玉璧正好压在**牌记的上沿**、压住框线，穗子垂在牌记里；
   - `pointer-events: auto`：鼠标移到玉佩上会触发 `.inline-title:hover`，
     用 `@keyframes lp-jade-sway` 让它左右轻摆一次（`transform-origin` 在绳子顶端，像真挂着）；
   - 尊重 `prefers-reduced-motion`，系统要求减少动效时不动。

**过程中的两个坑**（都是覆盖核心/旧样式时踩的）：
- 内联标题的 `::before` 原来被主题用来画左上角蓝色小横条，它带着 `background` 和
  `inset-inline-start: 0`；改挂玉佩时必须把 `background-color` 和 `inset-inline-start`
  显式重置，否则玉佩会带着一块蓝底、并且被 `left: 0` 拽到左边。

回归：新增一条「玉佩开关：挂在标题框下、带摇晃动画」，**68/68 PASS**。

---

## v1.0.80 — 2026-11-28

### 内联标题（inline title）也做成书牌：双线框 + 印章

用户问属性区上面那行「文章标题」（Obsidian 的内联标题 / 文件名标题）能不能改成
一级标题那样的文武线 + 印章。可以，而且不用动 DOM，纯 CSS：

- `body.lp-classic-headings .inline-title`：3px 墨色外框 + `::before` inset 9px 的 1px 内框
  （和 H1 书牌同一套比例），原来的底部发丝线和左上角那道蓝色小横条一并被顶掉
  （`::before` 的 width/height/background 全部重置，不然会残留）；
- 开「印章」开关时，`::after` 在标题文字后面钤一枚和白板印同样大小的朱印；
- 上下内边距仍按"汉字墨迹重心偏上"成对补 2px，保证标题在框里居中。

阅读模式、实时预览都生效；回归新增一条（内联标题框线 + 印章），**67/67 PASS**。

---

## v1.0.79 — 2026-11-28

### 印章印面固定正方形 + 牌记朱印回到框内横平竖直

1. **两字印章为什么是长方形**：之前靠 `aspect-ratio: 1` 想让它变方，但印是
   `display: inline-flex` 且宽高都是 auto —— CSS 里 `aspect-ratio` 在**两个方向都是 auto**
   时不生效，盒子就按内容收缩：两个字一行（宽 ≈ 2 字、高 ≈ 1 行）→ 长方形。
   H1 那枚同理，只是它整体更大、看着不明显。
   改成固定印面：`box-sizing: border-box; inline-size: 2.2em; block-size: 2.2em;`，
   两个字横排、四个字 2×2，都是正方形印面（印文在印面里居中）。

2. **牌记朱印**：撤销上一版的斜盖出框，回到框内右下角、横平竖直
   （`inset-block-end: 10px; inset-inline-end: 12px`，无旋转），大小仍与 H1 那枚一致。

回归：印章断言改为「宽高相等（±0.5px）」，另加一条「牌记朱印在框内、无旋转」，**66/66 PASS**。

---

## v1.0.78 — 2026-11-28

### 牌记朱印放大盖章 + 修 H1 不居中、H2 文线横穿文字

1. **牌记朱印**：改成和一级标题那枚**一样大**（`font-size: 21px`、上限 2.2em，
   4 字自动 2×2），`rotate(-4deg)` 斜着**盖在牌记右下角**，位置用负偏移
   （`inset-block-end: -16px; inset-inline-end: -14px`）让它压住框线、跨出边框——
   像真的钤印上去，而不是摆在里面。

2. **一级标题上下不居中**：H1 的上下内边距原来不对称
   （阅读 `0.32em / 0.48em`、实时预览 `0.52em / 0.68em`），底部多出来的那一截
   把内容整体顶高了。改成上下对称（阅读 `0.4em`、预览 `0.6em`），
   阅读模式再按汉字墨迹重心偏上补 2px（`calc(0.4em + 2px) / calc(0.4em - 2px)`）。

3. **H2 文线在阅读模式横穿文字**：1180px 媒体查询里给 `h2::before` 设了
   `inset-block-start: 0.9em`（原本是章节号的位置），与我们的 `inset-block-end`
   同时存在时 `top` 胜出、`bottom` 被忽略，1px 文线就跑到字号中间去了。
   显式写 `inset-block-start: auto` 解决。

回归新增三条（H1 上下内边距差 4px、H2 文线在下方、牌记印字号与旋转），**65/65 PASS**。

---

## v1.0.77 — 2026-11-28

### 属性区做成「牌记」：外粗武线 + 内细文线（古籍样式下）

用户看图提出来的：古籍版权页 / 牌记都用文武线框起来，笔记里起同样作用的
frontmatter（属性区）也可以这么处理。

- 外框 **3px 墨色武线**、内框 **1px 墨色文线**（inset 6px），和一级标题的书牌框同一套比例；
- 属性行之间保留原来那条极淡的分隔细线，相当于牌记里的界行；
- 打开「印章」开关时，牌记**右下角**多一枚小朱印（30px，印文/字体沿用 `--lp-seal-text` /
  `--lp-seal-font`），像版权页上的藏书印；
- 挂在「标题 · 古籍样式」这个总开关下（`body.lp-classic-headings`），不开启就不影响现有排版。

阅读模式与实时预览一致。回归新增两条（牌记框线、牌记小朱印），**63/63 PASS**。

---

## v1.0.76 — 2026-11-28

### 修：整行宽的图片，上面会多出一行空白

**根因**（用户自己看出来的，很准）：正文段落有 **2em 首行缩进**，图片嵌入是**行内盒**；
当图片宽度等于整行宽（如 `![924](fig3.png)`）时，"缩进 + 图片宽度" 超过了行宽，
图片只能**换行到下一行**——于是图片上方多出一条 40px 的空白（正好一行高），
图片顶边也比左边的当前段落竖线低一截。

**修法**：图片所在的行走 `.cm-line:has(.image-embed)`，给它 `text-indent: 0`
（阅读模式对应 `.markdown-rendered p:has(.image-embed)`）。
注意特异性的坑：正文缩进规则是 `0-5-0`（`.markdown-source-view.mod-cm6 .cm-line:not([class*="HyperMD"]):not(.cm-hmd-frontmatter)`），
所以新规则必须把 `:not(...)` 那两段也照抄，否则压不过它。

实测：图片行高从 520px 收到 481px（= 图片高度），图片上方的 40px 空带消失，
左边缘对齐版心；阅读模式同样处理。回归 **61/61 PASS**。

---

## v1.0.75 — 2026-11-28

### 新开关：强调 · 用真斜体（默认关闭）

`*强调*` 现在有两种渲染，二选一：

- **默认（关闭）**：中文着重号——字下一点、一字一点，中英文都逐字对齐（v1.0.74 的做法）；
- **打开**：回到真斜体，`em`/`i` 恢复 `font-style: italic`、不再画点。

英文为主的阅读场景（论文、外文笔记）大概会更喜欢斜体；中文没有真斜体字面，
打开后汉字会被浏览器合成倾倒，所以默认关掉。设置项 id `lp-em-italic`
（不写进主题的默认 class 状态，纯 Style Settings 开关）。

回归：新增「打开开关后是斜体、不再画点」一条，**60/60 PASS**。README 也补了这条说明。

---

## v1.0.74 — 2026-11-28

### 着重号改成逐字排点：斜体（着重号化的）单个拉丁字母也有点了

**症状**：论文笔记里 `*f*`、`*p*` 这类单字母的着重号不显示，`*M*`、`*F*` 却有
（而且点不在字母正下方）。

**根因**：之前用背景渐变画点——`background-size: 1em 1em` + `radial-gradient`
把点按**固定 1em 间距**铺一行。中文一个字正好 1em，所以对得齐；西文字宽不到 1em
（`f` 只有 ~8px，`1em` = 22px），点的位置落在 11px 处，跑出 8px 宽的盒子被裁掉，
于是"f 下面没点"，而宽一点的 M/F 只是点偏左。

**修法**：换成 CSS 标准实现 `text-emphasis: filled dot` + `text-emphasis-position: under`。
它是**逐字符**排点的：中文一字一点、西文逐字母一点，单字母多窄都会点在自己下面。
顺带去掉了原来为画点加的 `padding-bottom: 0.7em`（那个值会把行距撑开）。

排版规范方面（记录一下，免得以后再走弯路）：
- 中文着重号按 GB/T 15834-2011 是「字下一点、一字一点」，横排点在字的下方；
- 西文排版的惯例是**用斜体表示强调**，通常不叠着重号；真要加，也应是逐字母一点、
  且点在字母（含降部）下方——所以斜体字母的降部（f、p、g）会和点挨得很近，
  这也是西文很少用着重号的原因。

回归：断言从「背景是 radial-gradient」改成「text-emphasis 含 dot + 位置 under +
格式星号和源码模式都没有点」，**59/59 PASS**。

---

## v1.0.73 — 2026-11-28

### H2 的文武线再往上提一点，贴紧文字

`padding-block-end` 从 0.8em 收到 0.42em（顶部 0.25em → 0.2em），
文线到文字的间距从约 12px 收到约 6px——线跟得更紧，但仍不压到字的降部。
回归 59/59 PASS。

---

## v1.0.72 — 2026-11-28

### 标题微调：H3 去掉下划线、H2 文武线挪到标题下面、H4 换墨蓝题花

| 层级 | 现在 |
| --- | --- |
| H1 | 双线书牌框 + 可选朱红印章 |
| H2 | 标题**下面**一道文武线：上（贴近字）1px 细文线、下 3px 粗武线（武在外） |
| H3 | 左侧朱红菱形题花（**去掉**上一版补的下面那道文线） |
| H4 | 左侧**墨蓝**菱形题花（原来是 3px 武线段），比 H3 略小 |
| H5 | 左侧墨色菱形题花（更小） |
| H6 | 纯文字 |

H4 题花用新变量 `--lp-dia-h4`（默认 `--lp-ink-blue`），当前标题时和整组装饰一起变朱红。
回归：断言改为「H2 文武线在下方（下武 3px + 上文 1px）」「H4 是墨蓝题花」，
删掉「H3 下面一道文线」，**59/59 PASS**。

---

## v1.0.71 — 2026-11-28

### 补上 H3 下面那道文线

上一版漏了草图里「三级标题」下面那条细线：H3 现在带一条通栏文线
（`border-block-end: 1px`）收尾，和 H2 上方的文武线一组一收，层次才完整。
顺带把 H2 文武线的间距按草图放宽：武线 3px → 空 4px → 文线 1px（原来只空 2px）。

回归：新增「H3 下面补一道文线」一条，**60/60 PASS**。

---

## v1.0.70 — 2026-11-28

### 标题第四版：H2 文武线 / H3 朱红题花 / H4 武线段 / H5 墨色题花 / H6 纯文字

按用户第四版草图重做（书牌和印章不变）：

| 层级 | 装饰 |
| --- | --- |
| H1 | 双线书牌框 + 可选朱红印章 |
| H2 | **文武线（横向）**：外（上）3px 粗武线 + 内（下）1px 细文线，铺满整行 |
| H3 | **朱红菱形题花**（用分割线中间那枚菱形的形状） |
| H4 | **一截武线**（3px 粗、贴武线列） |
| H5 | **墨色菱形题花**，比 H3 小一号 |
| H6 | 纯文字，不加装饰 |

**竖线规矩**（这轮一次性统一，也是用户要求的）：

- **文线列** = 版心左缘：引用线、callout 语义线、H1 书牌边框都在这条线上
  （上一版把引用线挪到 -10px，这轮挪回来了——它属于文线，不该跟武线站一起）；
- **武线列** = 再往左 10px：H3/H5 题花、H4 的武线段、当前段落竖线
  （原来当前段落竖线是 `-0.45em`，随字号浮动，现在固定成 `-10px`）；
- 武线永远比文线更靠外，横向的文武线同理（粗线在上面、细线在下面）。

回归：断言按第四版重写（H2 文武线 / H3 朱红题花 / H4 武线段在 -10px / H5 墨题花 + H6 无装饰），
**58/58 PASS**。

---

## v1.0.69 — 2026-11-28

### 引用线向左收 10px，和武线 / 当前段落竖线落在同一条竖线上

用户指出来：引用的朱红竖线比别的竖线靠右一点。量了一下，引用线原本正好压在
版心左缘（和标题框的边框同一列），而「武线」和「当前段落」那道竖线都在版心左缘
再往左 10px——所以夹在中间看着偏右。

改法：只挪线、不挪字。

- 实时预览：核心的引用线是 `.HyperMD-quote::before`（`inset-inline-start: 0`），
  改成 `-10px`；
- 阅读模式：`blockquote` 的边框线靠 `margin-inline-start: -10px` 拉出去、
  `padding-inline-start: calc(1.9em + 10px)` 补回来，文字位置一动不动。

这样三条竖线（引用线、武线、当前段落标记）都落在版心左缘 -10px 那条线上，
标题框的边框仍在版心左缘。

回归：新增「引用线向左收 10px」一条，**55/55 PASS**。
（过程中还修掉一次自己的失误：往一个注释块里插规则，把后面的 CSS 搅乱了，
回归脚本的「引用 / callout 里的列表回到 0」当场报红才发现。）

---

## v1.0.68 — 2026-11-28

### 印章再往上提一点（和标题视觉配平）

`vertical-align: middle` 之后还是"看着低一丁点"：中文汉字的墨迹重心比行盒中线略偏上，
只按盒子中点对齐会显得印章下沉。补 `position: relative; top: -0.18em`
（em 取印章自身字号，约 3px）后再量：印章中线与标题墨迹中线差 1px 以内，
两字横印和四字 2×2 方印都对齐。

回归 54/54 PASS。

---

## v1.0.67 — 2026-11-28

### 修两行印章：与标题没对齐、四字印排成「上三下一」

1. **两行印和标题不垂直对齐**。印是 inline-flex 伪元素，之前用固定的
   `vertical-align: 0.16em`——这个偏移是按"一行印"的高度算的，印文一多、盒子变成两行，
   整个盒子就往下掉。改成 `vertical-align: middle`，盒子按自身中点对齐标题中线，
   1/2/3/4 字都居中了。

2. **四字印变成上三下一、三字印变成一行三个**。根因是字身宽度不是 1em：
   篆体这类字体一个字大约 0.86em，而 `max-inline-size: 2.6em` 恰好能塞下三个字
   （3 × 0.86 = 2.58 ≤ 2.6），于是换行只在第四个字才发生。把上限压到 **2.2em**：
   0.86～1.05em 字身的字体都只能一行两个字——三字印 = 2+1，四字印 = 2×2，两字印 = 横排。

实测（峄山碑篆体，字身 ≈ 0.86em）：一/二/三/四字印分别是 1×1、1×2、2+1、2×2，
四枚印的垂直中线都和标题对齐（差值 ≤1.5px）。回归 54/54 PASS。

---

## v1.0.66 — 2026-11-28

### 印章字体终于能用上篆体了 + 修「编辑标题时多盖一枚印」

**字体设置到底填什么**：填**字体家族名**，不是文件名、也不带 `(TrueType)`。
例如 `"峄山碑篆体"`（中文名带英文双引号）。

**为什么一开始填了没反应**：这台机器上 Obsidian 的启动时间（13:44:01）比字体装好
（13:44:07）早 6 秒——Chromium 的字体列表是启动时读的，之后装的字它完全看不见。
**彻底退出 Obsidian（含托盘）再打开**就好了；用 canvas 逐字形比对验证过：
重开前 `"峄山碑篆体"` 与不存在的字体渲染完全一致，重开后立刻变成篆书。

**顺带修的 bug**：光标停在 H1 行上时，核心会把开头的「# 」也包成 `.cm-header-1`，
于是印章会在 `#` 后面再多盖一枚（一编辑标题就变两枚印）。选择器加
`:not(.cm-formatting)` 排掉。

---

## v1.0.65 — 2026-11-28

### 印章字体设置项的说明写清楚（只改文案，不改样式）

用户问"印章字体该填字体的哪个部分"。补清楚：

- 填**字体家族名**，不是文件名（`YiShanBeiZhuanTi-2.ttf` 不行），也不是字体属性窗口里
  带 `(TrueType)` 的那串显示名。中文名建议带英文双引号：`"峄山碑篆体"`。
- 新装的字体要**彻底退出 Obsidian（含托盘）再打开**才可能被用到。
- 填了没变化 = 没认到：先填 `KaiTi` 验证设置项通路，再换字体名。

排查记录（供以后参考）：这台机器上装了「峄山碑篆体」，注册在 HKCU（当前用户），
字体预览窗口能正常显示；但在 Obsidian 的 Chromium 里用 canvas 逐字形对比，
`"峄山碑篆体"` 的渲染结果与一个**不存在的字体名完全一致**（ASCII 宽 742.31 vs KaiTi 720），
说明这个 ttf 没被 Chromium 匹配上——GDI 能读、DirectWrite 可能过不了它的校验。
这不是主题或设置项的问题；可尝试「为所有用户安装」后重启、或换一个字体文件。

---

## v1.0.64 — 2026-11-28

### 修三个 bug：印章一改设置就消失、H2/H3 左武线歪、各级标题框宽度不一

1. **印章在改设置项后消失**。根因：`content` 只接受带引号的字符串，而 Style Settings
   的 `variable-text` 写进去的是裸文本（`--lp-seal-text: 天水`），`content: 天水` 非法
   → 整个印章伪元素失效。修法：用 `@property` 把印文注册成 `<string>` 类型并给初始值：

   ```css
   @property --lp-seal-text {
     syntax: "<string>";
     inherits: true;
     initial-value: "天水";
   }
   ```

   这样写坏的值（忘了引号）会被浏览器判为非法、**退回初始值**，印章还在；写对了就按你填的来。
   设置项说明也补了一句"要带英文双引号，否则退回默认的 天水"。

2. **H2/H3 左边的武线是歪的 / 只有一小截**。根因：核心旧版本给实时预览的 H2/H3 加了
   标题标记（H2 一枚小方块、H3 一枚菱形），那是同一条 `::before`——
   `block-size: 0.32em` 和 `transform: rotate(45deg)` 落到了新的武线上，于是方块变成短条、
   菱形变成斜线。修法：武线规则里显式 `block-size: auto; margin: 0; transform: none;`。

3. **四、五、六级标题的框比上面窄**。根因：有个 em 单位的 `max-inline-size: 42em`
   落在标题行上（按标题**自身**字号换算，字号越小上限越小：H5 = 0.94 → 868px、
   H6 = 0.88 → 813px）。修法：标题框显式 `max-inline-size: none`，一律铺满版心。

另外：武线的偏移从 `em` 改成固定 `px`（`-10px`），各级字号不同也不会错开，
两端的线现在在同一条竖线上。

回归：新增「印文没带引号也不会整个消失」一条，**54/54 PASS**。

---

## v1.0.63 — 2026-11-28

### 古籍标题第三版：书牌 + 文武线框 + 一级标题的朱红印章（按用户第三版草图）

鱼尾撤掉，改成「框」。新版：

| 层级 | 装饰 |
| --- | --- |
| H1 | 外粗 3px + 内细 1px 的双线书牌框（通栏）；标题文字后面可盖一枚**朱红印章** |
| H2–H6 | 通栏一圈细框（文线）+ 两端外侧各一道粗竖线（武线），**只靠字号区分层级** |

印章的实现（回答「CSS 能到什么程度」）：

- 印文来自 Style Settings 的 `variable-text`（`--lp-seal-text`，写成带引号的字符串，
  例如 `"天水"`），挂在一级标题文字那层 span 的 `::after` 上：`content: var(--lp-seal-text)`。
- 字体也是变量（`--lp-seal-font`，默认 `KaiTi`；清空则落回界面字体）。
- 字数排版交给排版本身：`max-inline-size: 2.6em` + `word-break: break-all` + `aspect-ratio: 1`，
  于是 1 字是方印、2 字并排、3/4 字自动折成两行（4 字正好 2×2），整体始终是方印。
- 另有独立开关 `lp-seal`，默认关；关着就只是一级标题的框。
- **限制**：CSS 读不到文档内容，所以印文只能是一个固定字符串（不能自动取标题文字、不能每篇不同）；
  想按文章自动换印文就得用 Templater 之类往标题里塞一段 HTML/占位。这不是 CSS 能做的。

回归：断言按新方案重写（书牌双线框 / H2–H6 细框 + 两端武线 / 当前标题整组变朱红 /
印章按开关出现、朱红底、方形按字数折行），**53/53 PASS**。

---

## v1.0.62 — 2026-11-28

### 古籍标题改版：单鱼尾 + 下鱼尾 + 文武线（按用户第二版草图）

第一版是「双鱼尾 + 象鼻」，用户觉得重了。新版：

| 层级 | 现在 | 上一版 |
| --- | --- | --- |
| H1 | 双线书牌框（不变） | 同 |
| H2 | **左侧一枚上鱼尾**（细线 + 实心尾） | 两侧双鱼尾 |
| H3 | **左侧一枚下鱼尾**：同一枚形状整体 `rotate(180deg)`，细线转到字这一侧、鱼尾朝下 | 两侧双鱼尾（只是间距不同） |
| H4–H6 | **文武线**：外粗（武）内细（文）两组竖线，只有左右、上下不封口，**铺满整行**（和 H1 一样贴版心两缘） | 两侧象鼻（紧贴文字） |

顺带简化掉两处实现：

- 上一版为了把右侧鱼尾塞进实时预览，要隐掉 `.cm-line` 末尾的 `<br>`（不然 `::after`
  会被顶到下一行）。新版只用 `::before`（左侧装饰）+ 背景渐变（文武线），
  **`<br>` hack 整段删掉**——少一个和编辑器抢 DOM 的隐患。
- 文武线用 `background-image` 的两条渐变画（`to right` / `to left` 各一条），
  只画在行两缘、不占布局；配 `padding-inline` 把正文让开。阅读视图与编辑器同一套。
- 装饰颜色统一走 `--lp-cl-mark`（默认 `--lp-ink`），标题行 `cm-active` 时只改这一个变量
  → 整组装饰（含文武线）一起变朱红，规则从三条并成一条。

回归：断言按新方案改（单鱼尾 / H3 旋转 / 文武线渐变 / 当前标题变朱红都单独一条），**55/55 PASS**。

---

## v1.0.61 — 2026-11-28

### 新增可选：「古籍标题」——书牌 / 鱼尾 / 象鼻（Style Settings 里开关，默认关）

用户翻了古籍，想试试把标题做成书里的样子。结论：**纯 CSS 能写**，难点不在
画形状，而在两个编辑器层面的坑。实现放在 `body.lp-classic-headings` 这个开关下，
打开后顶掉原来的标题装饰（书眉线 / 蓝方块 / 菱形），阅读模式与实时预览都生效。

| 层级 | 装饰 | 做法 |
| --- | --- | --- |
| H1 | 双线书牌框 | `border: 2px` + 一个 `inset: 10px` 的 1px 内框（`::before`，只画边不填色，纸纹透得过去） |
| H2 / H3 | 两侧鱼尾 | 细线 + 实心尾、尾的朝内一侧挖三角口；H3 的两枚离字更远 |
| H4–H6 | 两侧象鼻 | 细线 + 厚墨条 + 细线 |

形状用 **SVG mask** 画（`--lp-mask-tail` / `--lp-mask-trunk` 两个 data URI），
颜色交给 `background-color`——所以「光标停在标题上 → 整组装饰变朱红」只要一条规则。
两侧都用 `::before` / `::after`，H2–H6 用同一个形状、右侧加 `scaleX(-1)` 镜像。

三个必须记下来的坑：

1. **阅读模式要带 `.markdown-reading-view`**：1180px 那条媒体查询里
   「H2::before 绝对定位到页边当章节号」的优先级是 0-2-1，主题若只写
   `.markdown-rendered h2::before`（0-1-1）就压不过它——鱼尾会跑到页边去。
   选择器加一层 `.markdown-reading-view`（0-2-2）才赢。第一版就是这样：
   页边一枚鱼尾、字前面空一大块。
2. **实时预览里 `.cm-line` 末尾有个 `<br>`**：画在行上的 `::after` 会被顶到
   *下一行*（标题行高直接翻倍）。解法是 `.cm-line[class*="HyperMD-header"]:has(.cm-header) > br { display: none }`
   —— 只隐有正文的标题行，空标题行的 `<br>` 留着保行高。
3. **标题行的 `::after` 被「当前段落」那道朱红竖线占着**（v1.0.60）：两条规则
   会合并声明，正在编辑的标题会掉右侧装饰。所以 v1.0.60 那条边注改成
   `:not([class*="HyperMD-header"])`（标题行不画红竖线），标题的「正在编辑」
   改由**整组装饰变朱红**表示——比页边一条红线更贴合这套样式。
   表格 / 嵌入块里的排除规则同步把 `:not()` 链补全，否则优先级掉到边注之下。

回归：样张补一个 H1，断言改 1 条、加 3 条（标题行不画红竖线；H2 用 mask 画鱼尾；
H1 是双线框；当前标题装饰变朱红），**52/52 PASS**。

---

## v1.0.60 — 2026-11-28

### 当前段落：去掉整段色带，改成左缘一道朱红竖线

用户说桌面端「选中段落有阴影实在太难看」。先查了来源：**不是核心画的**——
`.cm-active` 在核心 CSS 里没有任何底色，`--line-background` 那几个命中全是
HyperMD 的类名巧合。真正铺色的是主题自己：

```css
.markdown-source-view.mod-cm6 .cm-line.cm-active {
  background: color-mix(in srgb, var(--lp-ink) 3%, transparent);
}
```

v1.0.x 给移动端加的 `transparent !important` 只清了手机，桌面一直留着；
LP 里一个段落就是一整条 `.cm-line`，3% 墨色横贯版心，看着像影子。

改法：

- 底色删掉（`background: transparent`），换成段落左缘一道 2px 朱红竖线：
  `inset-block: 0.15em`、`inset-inline-start: -0.45em`（≈8px，落在文字列左侧的页边），
  和引用线同一套语言——「这段正在改」。
- 竖线用 `::after`，**不能用 `::before`**：H2/H3 行本来就有 `::before`（蓝方块 /
  菱形标题标记），同一条 `.cm-line` 的 `::before` 会合并声明，实测把标题的小方块
  挤成了页边的一条竖线。换成 `::after` 后两者互不干扰。
- 排除两类「当前行」：
  1. `.table-cell-wrapper` / `.cm-embed-block` / `.markdown-embed` 里的迷你编辑器。
     Obsidian 1.15 的表格单元格是一套 65px 宽的嵌套 CM，`.cm-line.cm-active` 照样存在，
     不排除就会在表格格里画一道红线。
  2. 引用行（`[class*="HyperMD-quote"]`）。引用本来就有核心那条朱红线，再加一条
     就是并排两条——正是 v1.0.35–38 踩过的双线坑。引用里的当前行交给引用线本身。
- 移动端维持原样（只清色带、不画线），规则仍是 `body:not(.is-mobile)`。

回归：样张新增「当前段落 / 引用里的当前行 / 表格单元格里的当前行 / 当前标题行」四个节点，
断言补 3 条（不铺色带 + 朱红 2px；引用与表格里不重复画；标题行不与标题标记打架），
**49/49 PASS**。

---

## v1.0.59 — 2026-11-27

### 桌面端「右上角三个按钮」和「文件标题栏」：从平白一块改成同一张纸

三处表面此前只有纯色、没有纹理，压在布纹纸面上就露出边界：

1. `.view-header`（打开笔记后那条文件标题栏，39px 高）——核心只给纯色，实测该区域像素标准差 **0.00**，就是一条零纹理的白带。
2. `.titlebar-button-container.mod-right`（右上角「— □ ×」那三个按钮）——核心给它盖了一块 132px 宽、纯色 `--titlebar-background` 的板子，能看见硬边，像贴了个白补丁。
3. `.workspace-tab-header.is-active`（当前标签页，只改主区）——`--lp-paper` 纯色压在布纹标签栏上，同样是一块平的。

**改法：把「布纹 + 噪点」的组合算成一对变量**，每个"该和纸同一张"的表面只引用一处配方：

```css
body                { --lp-paper-image: var(--lp-grain), var(--lp-linen); --lp-paper-blend: multiply, normal; }
body.lp-no-grain    { --lp-paper-image: var(--lp-linen);  --lp-paper-blend: normal; }
body:not(.lp-linen) { --lp-paper-image: var(--lp-grain);  --lp-paper-blend: multiply; }
body.lp-no-grain:not(.lp-linen) { --lp-paper-image: none; --lp-paper-blend: normal; }

body:not(.is-mobile) .titlebar,
body:not(.is-mobile) .workspace-tab-header-container,
body:not(.is-mobile) .workspace-split.mod-root .workspace-tab-header.is-active,
body:not(.is-mobile) .view-header {
  background-color: var(--background-primary);
  background-image: var(--lp-paper-image);
  background-blend-mode: var(--lp-paper-blend);
}
```

- 窗口按钮那块板子直接放空（`background-color: transparent !important`），让底下标签栏的纸纹透出来——`.titlebar` 本身在隐藏边框模式下由核心设为 transparent 且浮在标签栏之上，铺底会盖住标签，所以不能动它。
- 「界面 · 布纹」（`lp-linen-ui`）的列表里**移走 `.workspace-tab-header-container`**：标签栏属于纸面，跟着「纸面 · 布纹」走；不然噪点一开，标签栏只剩布纹、又会比纸面亮一档（旧规则就是这个坑，这次一并堵上）。开关说明也同步改了。
- 侧栏那几个图标标签的选中态仍靠薄薄一层 hover 色块，不铺纸——所以 `.is-active` 那条限定 `.workspace-split.mod-root`。
- 顺手：Quiet Outline 的搜索框是 naive-ui 的纯白控件（`#fff`）+ 冷灰边框（`#e0e0e6`），改成纸底 + 布纹 + 发丝线 + 直角。

实测四种开关组合下，标签栏 / 文件头 / 当前标签页 / 搜索框的 `background-image` 与 `cm-scroller` **完全一致**（svg+png / png / svg / none 四种都对上），不会再出现"某一层比纸亮一档"。回归 46/46 PASS。

---

## v1.0.58 — 2026-11-27

### 文件树按钮行后面那条发白的渐隐带

核心在「文件列表」上面那排按钮后面铺了一块 120px 高的渐隐层：

```css
.nav-buttons-container::after {
  content: "";
  position: absolute; top: -64px; height: 120px;
  background: linear-gradient(to top, rgb(251,251,248) 30%, transparent);
}
```

它的作用本是让滚到按钮后面的文件名淡出。但它是**纯色、不带布纹**——压在布纹纸上就成了一条发白的带子。

改成「同一张布纹 + mask 淡出」：

```css
body.is-mobile .workspace-drawer .nav-buttons-container::after {
  background-image: var(--lp-linen) !important;
  background-color: transparent !important;
  -webkit-mask-image: linear-gradient(to top, #000 0 30%, transparent 100%);
  mask-image: linear-gradient(to top, #000 0 30%, transparent 100%);
}
```

纹理跟着纸走，内容照样在底下淡掉。

回归 46/46 PASS。

---

## v1.0.57 — 2026-11-27

设置界面的滑杆滑块原来是白色圆点（核心默认），在纸面上是两粒白斑。
改成 2px 发丝轨道 + 墨色方头：

```css
body .modal.mod-settings input[type='range'] { background: var(--lp-rule) !important; height: 2px !important; }
body .modal.mod-settings input[type='range']::-webkit-slider-thumb {
  border-radius: 0 !important; background: var(--lp-ink) !important; border: none !important;
}
```

回归 46/46 PASS。

---

## v1.0.56 — 2026-11-27

### 设置项措辞：两个「段落模式」统一说法

原来是「阅读模式 · 段落改为段间留白」和「实时预览 · 段落改为顶格」——同一件事，
一个说结果（留白）、一个说动作（顶格），读起来像两个功能。现在统一：

| 旧 | 新 |
| --- | --- |
| 阅读模式 · 段落改为段间留白 | 阅读模式 · **段落改为段间留白** |
| 实时预览 · 段落改为顶格 | 实时预览 · **段落改为段间留白** |

描述里补了两句人话：

- 阅读模式那项：`取消首行缩进两字，改成像英文书那样在段与段之间留空。默认是中文习惯的「缩进两字」。`
- 实时预览那项：`同上，只作用于编辑器：不再缩进两字，段落顶格起排、靠段间距离分界。`

两项的 description 都互相指认「与另一项是同一件事，只是各管一个视图」。
`id` 未改动，用户已保存的开关状态不受影响。

回归 46/46 PASS。

---

## v1.0.55 — 2026-11-27

### 一、设置界面（移动端）改回纸与直角

核心 1.15 的移动端设置页是"卡片布局"：每组设置一张 30px 圆角的白卡、下拉框是 44px 胶囊、
主题色是圆点、搜索框是胶囊。真机量到的实际元素：

| 元素 | 核心给的 |
| --- | --- |
| `.vertical-tab-header-group-items`（首页每组） | `border-radius: 30px` + `rgb(251,251,248)` |
| `.setting-items`（子页面每组） | `border-radius: 30px` + 白底 |
| `.setting-item` | 首尾 30px 圆角切片 |
| `.dropdown` | `44px` 胶囊 + 独立底色 |
| `input[type=color]` 的 swatch | 圆形 |
| `.search-input-container` | `44px` 胶囊 |

全部拍平：

```css
body.is-mobile .modal.mod-settings .vertical-tab-header-group-items,
body .modal.mod-settings .setting-items { background-color: transparent !important; border-radius: 0 !important; }
body .modal.mod-settings .setting-item { border-radius: 0 !important; }
body .modal.mod-settings .dropdown,
body .modal.mod-settings button { border-radius: 0 !important; border: 1px solid var(--lp-rule); background: transparent !important; }
body .modal.mod-settings .checkbox-container,
body .modal.mod-settings .checkbox-container::after { border-radius: 0 !important; }
body .modal.mod-settings input[type='color']::-webkit-color-swatch { border-radius: 0 !important; }
```

页面底色统一成 `--background-primary`（子页面原来是 `--background-secondary`），
并让设置页也用同一张布纹。

### 二、头部「返回 / 关闭」两颗按钮的白方块

这两颗按钮内部有一块**纯白（255,255,255）**，`background` / `background-image` /
`box-shadow` / `mix-blend-mode: darken` 都盖不掉（`getComputedStyle` 里是 transparent，
`elementFromPoint` 命中的也是它自己）。最后只能用同色覆盖：填成头部那层纸色
`--background-secondary`，视觉上边界消失。经验记进 MEMORY.md。

### 三、删除「界面 · 全部直角」开关（`lp-flat`）

**它几乎是个假开关**：只归零了 `--radius-s/m/l/xl`、`--tab-radius` 等几个变量，
而设置界面/菜单那些大圆角是核心写死的 30px/44px，不读这些变量 —— 所以开关前后没区别，
用户也确实找不到变化。现在设置界面（以及此前的移动端 UI）已经默认直角，这个开关没有存在意义，
连同一个 CSS 块一起删除。若以后需要"柔和圆角"，应做成独立的 `--lp-radius-*` 体系而不是改核心变量。

回归 46/46 PASS。

---

## v1.0.54 — 2026-11-27

### 一、折叠箭头贴到文字右边

核心把 `.workspace-tab-header-inner` 设成 `justify-content: center`、标题撑满整行，
箭头就被顶到行尾。改成左对齐 + 标题收回内容宽度：

```css
body.is-mobile .workspace-drawer-tab-options .workspace-tab-header-inner { justify-content: flex-start; }
body.is-mobile .workspace-drawer-tab-options .workspace-tab-header-inner-title {
  flex: 0 0 auto; width: auto; max-width: 72%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
body.is-mobile .workspace-drawer-tab-options .workspace-tab-header-inner-chevron {
  margin-inline-start: 0.35em; margin-inline-end: auto;
}
```

实测：标题 52–152、箭头 165–183（原来在 275–293 的行尾）。

### 二、展开的面板选择菜单变透明（1.0.51 的连带伤害）

1.0.51 为了"抽屉一张纸"把 `.workspace-drawer-tab-options-list` 也设成了透明——
它既是折叠时的一行，也是**展开后的弹层**（文件列表 / 搜索 / 标签 / 添加笔记属性）。
弹层透明就透出下面的正文。现在只把「行内层」保持透明，弹层回到底色 + 布纹：

```css
body.is-mobile .workspace-drawer .workspace-drawer-tab-options-list { background-color: var(--background-primary) !important; }
body.lp-linen.is-mobile .workspace-drawer .workspace-drawer-tab-options-list {
  background-image: var(--lp-grain), var(--lp-linen) !important; background-blend-mode: multiply, normal;
}
```

回归 46/46 PASS。

---

## v1.0.53 — 2026-11-27

### 一、移动端文件头不再是一整条纸带（真正的「一条」）

用户上一轮说的"彩色一条"其实有两层：

1. **整条 `.view-header`**：核心把它固定在顶部（y≈40、高 45），正文从下面滚过。
   我们之前给顶栏铺了布纹/纸色 → 整条压掉一行字（截图中那行只剩半截）。
   现在移动端整条置空，只让按钮自己占位：

```css
body.is-mobile .view-header,
body.is-mobile .view-actions,
body.is-mobile .view-actions > * {
  background: transparent !important;
  background-image: none !important;
  box-shadow: none !important;
  border-radius: 0 !important;
  backdrop-filter: none !important;
}
```

2. **按钮的白底片**：`.view-actions.mod-raised` 的纸色渐变（见 1.0.52 的 `mod-raised` 处理），
   这轮把它连同 `.view-header` 上的 `lp-linen-ui` 布纹一起清掉——界面布纹列表里
   已把 `.view-header` 移出（它压在正文上，铺纹就是遮字）。

### 二、属性区那张白卡片

移动端 `.metadata-container .metadata-content` 被核心包成 `rgb(248,248,244)` + **24px 圆角**
的卡片，在布纹纸上是一块突兀的白块。去掉底色与圆角：

```css
body .metadata-container .metadata-content { background-color: transparent !important; border-radius: 0 !important; box-shadow: none !important; }
```

### 三、顺带确认

上一轮删掉的「当前段高亮」（`.cm-line.cm-active`）用户确认可以不留，继续保持透明。

回归 46/46 PASS。

---

## v1.0.52 — 2026-11-27

### 一、齿轮再往左下挪一点

- 水平：整格左移 3px（`margin-inline-end: 3px`），右侧留 3px 内缩，行宽同步改为 `calc(100% - 47px)`；
- 垂直：`margin-block-start: calc(-2.9rem + 2px)`，齿轮中心与「文件列表」行中心对齐（此前高 2px）。

实测：行 0–313、齿轮 313–357，两者中心 y 都是 754。

### 二、齿轮那个白框的真凶不是 `background-color`

`mod-raised` 的白底其实是 **`background-image: linear-gradient(...)`**，只清
`background-color` 清不掉。更阴的是：第一版我为了保住 hover 反馈写了
`:not(:hover)`，而**触屏上 `:hover` 会粘在最后点过的元素上**——齿轮被点过一次后
就一直命中 hover，白框永远不消失。改成无条件清除 + 用 `:active` 给按压反馈：

```css
body .mod-raised { background-color: transparent !important; background-image: none !important; box-shadow: none !important; }
body .mod-raised:active { background-color: var(--lp-tint) !important; }
```

回归 46/46 PASS。

---

## v1.0.51 — 2026-11-27

移动端专项（真机：安卓 16 / Obsidian 1.15.1）。四个问题里三个是真 bug，一个是误解。

### 一、顶上那条「彩色工具栏」= 当前段高亮

用户以为是一条工具栏。实际是实时预览的 `.cm-line.cm-active`：LP 里一个段落就是
一整条 `.cm-line`，核心给它铺了 3% 黑，于是纸上出现一条整段长的半透明色带。
移动端去掉：

```css
body.is-mobile .cm-line.cm-active { background-color: transparent !important; }
```

### 二、侧栏比正文「白」一档：被不透明容器盖住了布纹

抽屉底色（`.workspace-drawer-inner`）是有布纹的，但下面几层各自铺了纯色，
把纹路盖住了。真机枚举出的实际盖层：

| 元素 | 背景 |
| --- | --- |
| `.workspace-drawer-active-tab-container` | `rgb(251,251,248)` ← 主要元凶，整片文件树 |
| `.workspace-drawer-tab-options-list` | `rgb(248,248,244)` |
| `.workspace-drawer-tab-options .workspace-tab-header-inner` | `rgb(248,248,244)` |

全部改透明，由抽屉那一层统一铺布纹；同时给 `.mobile-navbar` 也补上布纹。

### 三、设置齿轮：从「浮在行上」改成「并排的一格」

之前齿轮是重叠在「文件列表」行右端的。现在：

```css
body.is-mobile .workspace-drawer-tab-options { margin-inline-end: 44px; width: calc(100% - 44px) !important; }
body.is-mobile .workspace-drawer .workspace-drawer-header > .clickable-icon.workspace-drawer-header-icon { margin: -2.9rem 0 0 auto; border-inline-start: 1px solid var(--lp-rule); }
```

实测：行 0–316、齿轮 316–360，中间一根发丝线，和用户画的分栏一致。
**注意特异性**：14 区那条用了 `.clickable-icon.workspace-drawer-header-icon`（5 个类），
所以这里也必须写两个类，否则压不住（第一次改就栽在这）。

### 四、按钮的白色底片

核心给带 `mod-raised` 的控件加了「纸色 65% + 投影」，铺在布纹纸上就是一块发白的贴片。
统一拍平（hover 反馈仍交给核心）：

```css
body .mod-raised:not(:hover) { background-color: transparent !important; box-shadow: none !important; }
body .titlebar-button { background-color: transparent; }
```

### 五、回归

`node .workbuddy/verify-theme.cjs` → **46/46 PASS**（本轮未改断言）。

---

## v1.0.50 — 2026-11-27

### 一、设置项命名与描述统一（用户要求）

原来同一件事分两种说法、有的描述还与实际行为不符。本次只改 `@settings` 的
`title` / `description`，**所有 id 一律不动**（用户已保存的开关状态不受影响）。

命名统一为 **「对象 · 动作」**，视图相关的再加前缀（阅读模式 / 实时预览 / 移动端）：

| 旧 | 新 |
| --- | --- |
| 行宽 | 行宽（每行字数） |
| 段落改为段间留白（阅读模式） | 阅读模式 · 段落改为段间留白 |
| 实时预览改为顶格（取消首行缩进） | 实时预览 · 段落改为顶格 |
| 关闭「正文带出的列表」右移 | 列表 · 紧跟正文的清单不右移 |
| 隐藏缩进参考线（大纲线） | 列表 · 隐藏缩进参考线 |
| 表格铺满版心（取消居中） | **表格 · 改为左对齐** |
| 表格文字居中 | 表格 · 单元格文字居中 |
| 隐藏左侧版心线 | 版心线 · 隐藏左侧竖线 |
| 布纹（正文）/ 布纹（界面） | 纸面 · 布纹 / 界面 · 布纹 |
| 关闭纸纹 | 纸面 · 关闭噪点 |
| 全直角 | 界面 · 全部直角 |
| 鼠标碰到边缘时展开侧栏 | 侧栏 · 鼠标碰到边缘时临时展开 |
| 悬浮侧栏宽度（回退值） | 侧栏 · 悬浮宽度 |
| 移动端隐藏「阅读视图」按钮 | 移动端 · 隐藏阅读视图按钮 |
| 移动端隐藏整个顶栏 | 移动端 · 隐藏整个顶栏 |

两条「段落」项的 description 互相指认，明确它们是**同一件事的两个视图**。

### 二、表格那项是真的名不副实（用户实测）

用户反馈：「表格铺满版心」的描述是错的——实测没有铺满，只是左对齐。

查下来是**两种视图行为不一致**：

- 阅读模式：`width:100%; max-width:none; margin-inline:0` → 窄表会被拉满整行；
- 实时预览：只设 `margin-inline:0` → 仅取消居中，宽度不变。

而用户主要用实时预览，所以他看到的就是「只是左对齐」。本次把阅读模式改成与
实时预览一致：

```css
body.lp-table-full-width .markdown-rendered table {
  margin-inline: 0;   /* 只改对齐，不改宽度 */
}
```

名字也随之改为「表格 · 改为左对齐」，描述写明「宽度不变，不会拉满整行」。

### 三、回归（46/46 PASS）

对应断言一并修正：

| 旧断言 | 新断言 |
| --- | --- |
| `铺满档取消居中并拉满宽度`（要求 `max-width:none` 且宽度变大） | `左对齐档只取消居中、不改宽度`（要求 margin 归零且**宽度与默认相同**） |

---

## v1.0.49 — 2026-11-27

### 一、标签行吃掉首行缩进（用户报的真机 bug）

**症状**：实时预览里，一行写成 `行内标签 —— #letterpress #排版样张` 时整行顶格，
而上下其他段落都正常缩进两字。

**根因**：1.0.35 加过两条「标签在段首就不缩进」的规则：

```css
.markdown-rendered p:has(> a.tag:first-child) { text-indent: 0; }
.markdown-source-view.mod-cm6 .cm-line:not([class*=HyperMD]):has(> .cm-hashtag-begin:first-child) { text-indent: 0; }
```

CSS 的 `:first-child` **只数元素、数不到文字节点**。上面那行里标签确实是第一个
*元素*（前面是纯文本），于是规则命中、缩进被清零。这不是选择器写短了，而是
纯 CSS **无法判断「标签前面有没有文字」**——所以两条规则都删除，恢复「所有正文
段落统一 2em」，带标签的行一样缩进（用户此前也认可「标签行空两格就空两格」）。

### 二、修掉一条错误的回归断言

`verify-theme.cjs` 里原有一条：

```js
"标题后的清单保持核心左缘": out.standaloneGap >= 18 && out.standaloneListPadding === out.bulletPadding
```

左边是**独立列表行**的 padding（模拟核心写入的 24px），右边是**正文带出列表的
圆点 span** 的 padding（主题 `2em` = 32px）——两个不同的量，必不相等，
于是长期 FAIL（CHANGELOG 里记的 45/45 与实际不符）。改为断言主题没有改写核心
前缀变量：

```js
"标题后的清单保持核心左缘": out.standaloneGap >= 18 && out.contextVars[1] === ".75em"
```

`contextVars` 本来就采集了（`["2em", ".75em", "2em"]`），只是此前没有任何断言用它。

### 三、样张与断言补强（45 → 46 项）

- 新增样张行 `#lp-tagmid` = 「行内标签 —— #插在行中 这一行必须照样缩进两字」，
  断言 `text-indent === 32px`，作为本次 bug 的回归守卫；
- `expectedIndents` 里 `r-tag`（阅读模式段首标签）与 `lp-tagline`（实时预览行首标签）
  从 `0px` 改为 `32px`，与删除规则后的实际行为一致。

### 四、回归

`node .workbuddy/verify-theme.cjs` → **46/46 PASS**（原 45 项 + 新增 1 项）。

### 五、插件

`letterpress-sidebar-sync` 已装在本库 `.obsidian/plugins/`，并随本版一并进入仓库
`plugin/letterpress-sidebar-sync/`。主题分发给别人时仍然不含它——CSS 会自动回退到
Style Settings 的 `lp-hover-side-width`。

---
## v1.0.48 — 2026-11-27

版本从 1.0.47 提升。用户指出：**callout 里的列表太靠右**，而**纯引用里的列表压根不渲染圆点**，
希望两边都出圆点、位置接近「输入 - 的地方」。

### 一、两个症状，两个完全不同的原因

1. **callout 太靠右**：callout 里的内容是一段正经的 `.markdown-rendered` HTML，于是吃到了
   03 区那条 `.markdown-rendered p:not(li > p) + ul { padding-inline-start: 3em }`。
   那 3em 是为了让列表圆点压在**正文段首两字**上；而 callout 里的正文本身不缩进，
   3em 就纯粹是把列表推远。真机估算：圆点比正文多出约 3.5em。
2. **引用里没有圆点**：实时预览的引用行是 CM6 原始行，核心只会给「正文列表」插入
   `.list-bullet` 圆点组件，引用行里的列表标记被当普通文本 → 你看到的是原始的 `- `。
   这不是主题藏了圆点，是核心没插。

两条都先用真机字形确认过：放大截图里那段引用是**连字符**，不是被隐藏的圆点。

### 二、核心的真实列表几何（从 asar 里解出 app.css 核对）

```css
.markdown-rendered ul, .markdown-rendered ol { padding-inline-start: 0 }
.markdown-rendered ul > li, .markdown-rendered ol > li { margin-inline-start: 3ch }
.markdown-rendered .list-bullet { float: inline-start; margin-inline-start: -.8em }
.markdown-rendered ul.has-list-bullet { list-style-type: "\200b" }
.markdown-rendered ul.has-list-bullet > li::marker { color: transparent }
```

也就是说：阅读模式列表的缩进**不在 ul 的 padding 上**，而是 `li` 的 `3ch` + 圆点浮动 `-.8em`。
所以「贴着正文左缘的列表」= **ul padding 0**，不是 1.55em。这一点决定了修复量。

### 三、改动（`theme.css` 03 区 + 09.5 区）

**1. 引用 / callout 里的列表回到 padding 0**（放在 3em 那条之后，靠特异性覆盖）：

```css
.markdown-rendered :is(.callout, blockquote) ul,
.markdown-rendered :is(.callout, blockquote) ol,
:is(.callout, blockquote) ul,
:is(.callout, blockquote) ol { padding-inline-start: 0; }
```

- 不限「段落之后」的列表：callout 直接以列表开头时也要同一套，否则两种开头差 1.55em；
- 不带 `.markdown-rendered` 的那份是给**实时预览里的 callout**用的——它在 LP 里也是
  渲染成 HTML（`.callout` / `.callout-content`），不一定外面还有 `.markdown-rendered`。

**2. 实时预览引用里的无序列表画成圆点**：

```css
.markdown-source-view.mod-cm6.is-live-preview
  .cm-line[class*="HyperMD-quote"] .cm-formatting-list-ul:not(:has(.list-bullet)) {
  position: relative;
  color: transparent;
}
/* ::after 画一个 --list-bullet-size 的圆点，颜色 var(--lp-ink-mute) */
```

三个要点，都是踩过的坑：

- `:not(:has(.list-bullet))` 守卫：核心哪天给引用也插了圆点组件，这条自动失效，**不会出现两个点**；
- 文字只设 `transparent`，**绝不用 `font-size: 0` / `display: none`**：核心量出来的行内
  `text-indent:-f / padding:f` 依赖这个宽度，抹掉宽度会让折行与缩进全乱；
- 只选 `.cm-formatting-list-ul`，有序列表的数字保持原样。

### 四、回归（45/45 PASS，新增 2 项）

| 断言 | 实测 |
|---|---|
| 引用 / callout 里的列表回到核心默认 0 | `['0px','0px','0px']`（含 callout 直接以列表开头） |
| 正文的从属列表仍是 3em（没被误伤） | `r-sub = 48px` |
| 实时预览引用里的无序列表画成圆点 | 文字 `rgba(0,0,0,0)`、`::after` 背景 `rgb(99,99,90)`、`position:absolute` |

另外用**真实的 `app.css`**（从 `obsidian.asar` 解出）做了一次目视对照：三种上下文
（callout 段落之后 / callout 直接以列表开头 / 引用）的圆点都落在正文左缘右侧约 8px，
即「输入 - 的位置」。

### 五、待真机确认

1. callout 里的列表圆点是否贴着 callout 正文左缘（不再空出一大截）；
2. 引用里的列表是否出现圆点、且位置与 `-` 差不多；
3. 有序列表在引用里仍显示数字。

---

## v1.0.47 — 2026-11-27

版本从 1.0.46 提升。用户指出 Style Settings 里「正文带出的列表缩进」「引导段落取消缩进
（两种视图）」两项看起来没用，要求核实后删除。核实结果是：**两项都还接着 CSS，但在用户
当前配置下已经完全空转**，属于假开关，删除后默认观感不变。

### 一、为什么它们是「假开关」

| 项 | 原本想做的事 | 为什么失效 |
|---|---|---|
| `lp-sub-list-indent`（正文带出的列表缩进，2em） | 调「正文带出的列表」右移多少 | 实时预览里它只是 `var(--lp-list-align, …)` 的**回退值**；用户开了「关闭正文带出的列表右移」(`lp-no-list-indent: true`)，`--lp-list-align` 被设成 `--list-indent-editing`，这个值再也不会被读到。阅读模式虽然读它，但用户不关心阅读模式 |
| `lp-list-flush`（引导段落取消缩进，两种视图） | 取消引导段落两字缩进 + 列表回左缘 | 前半段被「实时预览改为顶格」(`lp-live-flush: true`) 覆盖（所有段落已顶格）；后半段与「关闭列表右移」完全等价。两项功能都是别人的子集 |

截图里那个 `undefined 2` 也是它的症状：未写入 `data.json` 的 `variable-number`
只会显示默认值，说明这个值从来没被真正应用过。

### 二、删掉了什么

1. `@settings`：移除 `lp-sub-list-indent`、`lp-list-flush` 两个条目。
2. 实时预览：`--list-padding-inline-start: var(--lp-list-align, var(--lp-sub-list-indent, 2em))`
   → `var(--lp-list-align, 2em)`；删掉 `body.lp-list-flush { --lp-list-align: … }`
   及其两条牵引段落 `text-indent: 0`。
3. 阅读模式：`padding-inline-start: calc(var(--lp-sub-list-indent, 2em) + 1em)`
   → 字面量 `3em`（= 段首 2em + 核心列表 1em，与原来的默认值完全一致）；
   删掉 `body.lp-list-flush` 的四处阅读模式覆盖。

默认观感零变化：两项默认值分别是 2em / false，删除后写死的正是这两个值。

### 三、现在的设置面板（列表相关只剩三项）

| id | 标题 | 默认 |
|---|---|---|
| `lp-no-list-indent` | 关闭「正文带出的列表」右移 | 关 |
| `lp-hide-indent-guide` | 隐藏缩进参考线（大纲线） | 关 |
| `lp-live-flush` | 实时预览改为顶格（取消首行缩进） | 关 |

### 四、回归（43/43 PASS）

删掉旧的「回退档」断言，换成两项新断言：

- 「已删除的两个假开关不再被任何规则引用」：CSSOM 里所有规则的 `cssText` 都不含
  `lp-list-flush` / `--lp-sub-list-indent`，且阅读模式从属列表规则的字面量是 `3em`；
- 其余列表断言不变：`subGap=0`、`standaloneGap=20`、`nestedStep=7.17`、
  `listGeomRuleCount=1`、`liveFlush=['0px','0px','justify']`、
  `noListIndent=[20,20,'32px']`、`hideGuide=['0px','transparent']`。

阅读模式 `r-sub` 实测 `48px`（16px 基准 × 3em），与删除前一致。

---

## v1.0.46 — 2026-11-27

版本从 1.0.45 提升。用户接受「圆点对齐段首」与「圆点在参考线上」不可兼得，改为
**把三件事做成 Style Settings 开关**，让使用者自己决定。

### 一、新增三个开关（都在「排版」分组）

| id | 标题 | 默认 | 作用 |
|---|---|---|---|
| `lp-live-flush` | 实时预览改为顶格（取消首行缩进） | 关 | 实时预览正文段落 `text-indent: 0`，两端对齐保留 |
| `lp-no-list-indent` | 关闭「正文带出的列表」右移 | 关 | 只还原列表对齐量，不动段落缩进 |
| `lp-hide-indent-guide` | 隐藏缩进参考线（大纲线） | 关 | 把核心参考线宽度归零、颜色透明 |

### 二、实现要点

**`lp-live-flush`** 只加一条规则，靠 `body.` 前缀压过默认缩进规则：

```css
body.lp-live-flush .markdown-source-view.mod-cm6 .cm-line:not([class*="HyperMD"]):not(.cm-hmd-frontmatter) {
  text-indent: 0;
}
```

默认规则是 `.markdown-source-view.mod-cm6 .cm-line:not(...)`，新规则多了 `body.lp-*`，
特异性更高，不需要 `!important`。`text-align: justify` 不在覆盖范围里，所以顶格后两端
对齐仍在（回归量到 `textAlign === "justify"`）。

**`lp-no-list-indent`** 复用 v1.0.45 的内部开关变量：

```css
body.lp-no-list-indent { --lp-list-align: var(--list-indent-editing); }
```

与 `lp-list-flush` 的区别：后者还会把引导段落的两字缩进一起去掉，这一项只管列表。

**`lp-hide-indent-guide`** 读核心变量，不用 `display: none`：

```css
body.lp-hide-indent-guide {
  --indentation-guide-color: transparent;
  --indentation-guide-color-active: transparent;
  --indentation-guide-width: 0px;
  --indentation-guide-width-active: 0px;
}
```

核心的线是 `.cm-indent:before` 上的 `border-inline-end`，颜色与宽度分别读这两个变量
（asar 里 `--indentation-guide-width: var(--border-width)`）；阅读模式的 `li > ul:before`
用的是同一组变量，所以一处覆盖两边都生效。**没有用 `display: none`**：那条伪元素还
参与行内盒占位，隐藏掉会让列表行的高度与缩进计算跟着变。

### 三、回归（43/43 PASS，新增 3 项）

| 断言 | 实测 |
|---|---|
| 顶格只去缩进、保留两端对齐 | `0px / 0px / justify` |
| 关闭右移后圆点回到核心左缘 | 正文后 `x=20` == 标题后 `x=20`，段落仍 `32px` |
| 隐藏大纲线宽度与颜色归零 | `0px / transparent` |

其余列表断言仍全绿：`subGap=0`、`standaloneGap=20`、`nestedStep=7.17`、
`listGeomRuleCount=1`。

### 四、给后续接手者

新增 Style Settings 开关时，**回归脚本要同步补断言**（至少在 probe 里 add/remove
类后量一次 computed 值），否则开关写错了没人知道——本项目已经有过四轮「断言全绿、
真机不生效」的教训。

---

## v1.0.45 — 2026-11-27

版本从 1.0.44 提升。用户给出最终判据并明确「重点不是阅读模式，阅读模式能不能改都无所谓，
重点在实时预览」。v1.0.44 的「主题零规则」因此被取代——不是推翻结论，而是把 v1.0.44
证明会越界的写法（`~` 通用兄弟）换成不会越界的写法（`+` 链）。

### 一、需求（用户原话归纳）

只看一级列表项**紧邻的上一行**：

- 上一行是普通正文段落 → 这整个列表块向右挪，一级圆点对齐正文首行缩进（两字）；
- 上一行是标题 / 其他列表项 / 空行 / 文首 → 列表正常贴核心左缘，不做任何缩进。

### 二、为什么用 `+` 链，不用 `~`

CM6 的列表行是扁平的 `.cm-line` 兄弟，没有「列表块」容器。`~` 是**通用兄弟**选择器，
它没有「块到此结束」的概念——只要文档前面出现过一段正文，后面所有清单（包括标题下的）
都会被选中。v1.0.43 就是这么让标题后的清单也一起右移的（真机量到：段首 88、大纲线 63、
圆点 99）。

`+` 链逐行递推：`P + L`、`P + L + L`、`P + L + L + L`……**链一断就停**，天然等于
「同一列表块的第 N 行」。枚举到 20 层，覆盖 20 项以内的清单。

链里用的是 `.HyperMD-list-line`（任意层级），不是 `.HyperMD-list-line-1`：二级行必须
跟着一级一起换起点，否则一级右移到 2em、二级还停在默认 0.75em，会出现「二级比一级还
靠左」的倒挂（第一轮回归实测 `nestedStep = -12.83`）。层级递进仍由核心按行首空格叠加。

### 三、为什么排除 `<br>`

CM6 的空行是 `<div class="cm-line"><br></div>`，不带任何 HyperMD 类。光看类名会把空行
当成正文，于是「段落 + 空行 + 列表」也会被右移。`:not([class*=HyperMD], :has(>br))`
把空行排除掉，正好对应用户说的「上一行是空行 → 贴左缘」。

### 四、为什么只设 `--list-padding-inline-start`

核心先量「行首空白 + 列表标记」的像素宽度 f，再给整行写行内
`style="text-indent:-f; padding-inline-start:f"`。主题直接覆盖这两个属性只会剩下一半
（v1.0.42 把圆点拉左）。设前缀变量等于让核心自己把 f 重新量对，正负值始终成对。

规则本体（20 条 `+` 链，这里只示意前两条）：

```css
.mod-cm6.is-live-preview .cm-line:not([class*=HyperMD],:has(>br)) + .HyperMD-list-line,
.mod-cm6.is-live-preview .cm-line:not([class*=HyperMD],:has(>br)) + .HyperMD-list-line + .HyperMD-list-line,
/* ……枚举到第 20 层 */
{
  --list-padding-inline-start: var(--lp-list-align, var(--lp-sub-list-indent, 2em));
}
```

`--lp-list-align` 是内部回退开关：`body.lp-list-flush` 时改成 `--list-indent-editing`，
列表回到核心左缘，引导段落同时取消缩进。

### 五、回归（40/40 PASS）

| 场景 | 圆点 x | 判断 |
|---|---|---|
| 段首第一个字 | 40 | 基准 |
| 正文后一级（第 1 项 / 第 2 项） | 40 / 40 | 对齐段首 ✓ |
| 标题后一级 | 20 | 核心左缘 ✓ |
| 后续独立列表 / 隔空行后 | 20 / 20 | 核心左缘 ✓ |
| 正文后二级 | 47.17 | 比一级深 ✓ |
| 独立清单二级 | 27.17 | 比一级深 ✓ |

审计：命中列表行且改左侧几何的规则**只有 1 条**，且满足「带 `+` 链、不含 `~`、只设
`--list-padding-inline-start`、不设 padding / text-indent」。核心行内仍是成对
`-52px / +52px`。`realEnvGap = 0`（片段 `!important` 与段间留白干扰下仍对齐）。

### 六、已知边界

- 枚举 20 层：超过 20 项的清单，第 21 项起回到核心默认位置。
- 列表项之间夹**普通空行**（loose list）时 `+` 链断开，后续项不再右移；带 HyperMD 类的空行不断链。
- 真机若差几像素，用 Style Settings 的「正文带出的列表缩进」微调（em，默认 2）。

### 七、待真机确认

重载后看三件事：① 正文后的清单圆点是否压在段首两字上；② 标题后 / 空行后的清单是否
贴左缘；③ 同一清单第 1 项与第 5 项左缘是否齐平。

---

## v1.0.44 — 2026-11-27

> **本版方案已被 v1.0.45 取代。** 结论「`~` 认不出列表块结束、会越界」仍然成立，
> 但「主题完全不写规则」不是用户想要的——他要的是「正文带出的列表右移、其余贴左缘」，
> v1.0.45 用 `+` 链实现了。本段保留，作为「为什么不能用 `~`」的证据。

版本从 1.0.43 提升。用户贴了一张实时预览截图并指出两点：**标题后的清单和正文后的清单都被推到了右边**；**大纲线（缩进参考线）的位置才应该是原来的左缘，而它现在也没对齐**。

结论：**只要主题插手列表左侧几何，圆点就一定和参考线分家。v1.0.44 把这一块完全交还核心——主题一条列表缩进规则都不写。**

### 一、真机像素证据

对截图逐列测量（脚本 `python3` + PIL 扫列亮度/最左暗像素）：

| 元素 | x |
|---|---|
| 内容左缘（H2 方块的左缘） | 45 |
| 段首文字「测」 | 88（= 左缘 + 2em） |
| 缩进参考线（大纲线） | **63**（= 左缘 + 0.85em） |
| 一级圆点（标题后 / 正文后） | **99 / 99** |
| 二级圆点 | 125 / 126 |

参考线 63 只跨列表那两行，位置正好是「内容左缘 + `--indentation-guide-editing-indent`(.85em)」——即核心自己画的那条线，**主题从来没动过它**。而两个上下文的一级圆点都跑到 99，比参考线右 36px，且彼此一致。这直接说明：`~` 那条上下文规则**没有区分列表块**，凡是文档里前面出现过段落，后面所有清单都被推右了。

### 二、根因链（完整版，别再来一遍）

1. 核心（asar @2586458）先量「行首空白 + 列表标记」的像素宽度 `f`，再写行内 `text-indent:-f; padding-inline-start:f`。这是一对悬挂缩进：正 padding 让折行对齐，负 text-indent 把首行拉回行左缘。
2. 一级圆点的默认落点是「内容左缘 + 前缀宽度」，参考线的落点是「内容左缘 + .85em」——原生状态两者就贴着同一条竖线。
3. v1.0.42 用 `!important` 只压 padding，留下 `-51px` 负缩进 → 圆点被拉左。
4. v1.0.43 改为给「正文带出的列表块」设 `--list-padding-inline-start: 2em` → 圆点整体右移两个字，而参考线纹丝不动 → 列表压在参考线右侧；同时 `:has() + ~` 在 CM6 的扁平兄弟结构里**无法判断列表块在哪结束**（`~` 一直选到文档末尾），标题下的清单、后面所有清单全被推右。
5. 教训升级：**不是"变量值调多少"的问题，而是"主题该不该碰"的问题。** 列表左侧几何（padding / `--list-padding-inline-start` / `--indentation-guide-*`）属于核心的测量结果，主题一旦介入，两侧必然错位。

### 三、改动

- `theme.css` 09.5 区：删除唯一的 `--list-padding-inline-start` 覆盖规则（原 `body:not(.lp-list-flush) … :has(+ .cm-line.HyperMD-list-line, …) ~ .cm-line.HyperMD-list-line`），改为**零规则**，只留一段说明性注释记录踩坑过程。
- `lp-list-flush` 保留但职责收窄：只取消**引导段落**的两字缩进（与列表共用左缘），不再需要动列表本身。
- `@settings`：`lp-sub-list-indent` 改名「阅读模式·从属列表缩进」，说明它只作用于阅读模式（实时预览已不使用）；`lp-list-flush` 描述同步改。
- 层级递进继续交给核心（`--list-indent: 2em`，见 02 区），二级自然更深，主题不再给任何层级设值。

### 四、回归补强（43 → 41 项）

- 新增 `listGeomRules` 审计：主题里**不允许存在任何**命中 `HyperMD-list-line` 且设置 `padding-inline-start` / `padding-left` / `--list-padding-inline-start` / `--indentation-guide-editing-indent` / `--indentation-guide-source-indent` 的规则。断言 `listGeomRuleCount === 0`。
- 断言语义从「从属列表对齐段首」改为「**标题后 / 正文后 / 隔空行 / 文首清单落在同一条左缘**」：比较 5 个一级圆点的 x 极差（`leftSpread < 1.5`），并要求左缘偏移在 0–22px（内容左缘附近），且比段首缩进靠左（`subGap > 10`）。
- 删掉两条已失效的断言（`2em` 前缀、`:has()+~` 上下文感知），合并「隔空行列表」到左缘极差里。
- 结果 **41/41 PASS**：`leftSpread = 0`、`edgeOffset = 12`、`nestedStep = 7.17`、`listGeomRuleCount = 0`、核心行内仍是成对 `-32px / +32px`。

### 五、待真机确认

重载主题后看：① `# 标题` 下面的清单是否和正文带出的清单**左缘齐平**；② 一级圆点是否压在缩进参考线上；③ 二级是否仍然更深；④ 折叠/展开列表、编辑中光标进出时圆点是否跳动。

> 已知取舍：实时预览列表现在贴核心左缘，而**正文段落仍保留 2em 首行缩进**，所以列表会显得比段首文字靠左——这是"大纲线即左缘"的必然结果。若想反过来（列表对齐段首）又会把圆点和参考线分开，两者不可兼得，已按用户本轮要求取前者。

---

## v1.0.43 — 2026-11-27

> ⚠️ **本版的列表方案已在 v1.0.44 整体撤销**：给「正文带出的列表块」设 `--list-padding-inline-start: 2em` 会把圆点推到大纲线右侧，且 `:has() + ~` 无法识别列表块的结束，标题下的清单也被连带推右。下方记录的「核心行内悬挂缩进」机制说明仍然有效，但列表缩进规则不要照抄。当前正确做法见 v1.0.44。

版本从 1.0.42 提升。用户重载后贴回新一轮控制台和两张截图：computed padding 确实变成了 25px，但**从属一级列表反而更偏左，二级列表也被压平**。这证明 v1.0.42 的「强制整行 padding」是错误方向，必须撤销。

### 一、纠正 v1.0.42 的错误诊断

新的真机输出给出决定性证据：

```json
{
  "fontSize": "20px",
  "paddingInlineStart": "25px",
  "paddingLeft": "25px",
  "inlineStyle": "text-indent: -51px; padding-inline-start: 51px;",
  "hits": []
}
```

- `hits: []` 说明**没有任何样式表规则在覆盖主题**；之前推断的「插件后置 `<style>`」不存在。
- `inlineStyle` 说明 51px 是**元素行内样式**，并且 `text-indent:-51px` 与 `padding-inline-start:51px` 是一组正负悬挂缩进，必须成对处理。
- v1.0.42 只把 padding 强行压成 25px，却留下 `-51px` 的负缩进：首行净位移变成 `25 - 51 = -26px`，所以圆点偏左。
- v1.0.42 把一级、二级都压成同一个 25px，所以二级层级也被抹平。

### 二、核心机制（这次直接查 asar）

`obsidian.asar` @2214357 / @2583675 / @2586458 核实：

```js
var Bt=/^([>\s]*)(([*+-] |(\d+)([.)] ))(?:\[(.)\] )?)?/;
function lce(o){let t=Bt.exec(o);return !t||!t[0]?null:t[0]}
// r3.updateDomInternal：量出行首空白 + 列表标记的像素宽度 f，然后写：
lineEl.style.textIndent = `${-f}px`;
lineEl.style.paddingInlineStart = `${f}px`;
```

这是 Obsidian 自己为列表折行对齐做的**悬挂缩进**。v1.0.40 的 `:has()` 并非真机不可用，而是它改的行 padding 会被核心行内值覆盖；当时把根因误判为选择器不可靠。

### 三、恢复真正的「上下文感知」

用户最初的定义不是「所有列表统一右移」，而是：

1. 正文段落带出的列表：一级圆点对齐段首两字；
2. 文首 / 标题后的独立列表：保持原左缘，不浪费左侧空间；
3. 二级及更深层级：在一级基础上继续递进，绝不能统一压平；
4. 核心正负行内悬挂缩进必须完整保留。

实现只改核心前缀变量，不碰行内 padding / text-indent：

```css
body:not(.lp-list-flush)
.markdown-source-view.mod-cm6.is-live-preview
.cm-line:not([class*="HyperMD"]):has(
  + .cm-line.HyperMD-list-line,
  + .cm-line + .cm-line.HyperMD-list-line
) ~ .cm-line.HyperMD-list-line {
  --list-padding-inline-start: var(--lp-sub-list-indent, 2em);
}
```

- `--list-padding-inline-start` 是核心 `.cm-formatting-list-ul/ol` 实际读取的变量；改为 2em 后，核心下次测量时会把新的前缀宽度算进同一对正负行内值。
- 规则作用于**整块从属列表**，一级对齐段首；二级行仍保留自己的行首空白，所以在新起点上继续右移。
- `lp-sub-list-indent` 恢复为阅读 / 实时预览共用设置；`lp-list-flush` 通过 `body:not()` 真正关闭这条上下文规则。
- **已知边界**：纯 CSS 无法在 CM6 的扁平兄弟结构中识别「列表块的结束」。同一引导段落之后，隔着其他内容再出现的独立列表仍可能被 `~` 选中；但各级层级增量不会再被压平。

### 四、回归脚本改为模拟真机机制（43 项）

`.workbuddy/verify-theme.cjs` 不再注入假的「敌对样式表」，而是：

- 首条列表原样带真机的 `style="text-indent:-51px;padding-inline-start:51px"`；
- probe 按核心 r3 算法先清旧值、量前缀宽度，再成对写回 `textIndent=-f / paddingInlineStart=f`；
- 新增从属列表二级、独立清单二级样本；
- 断言圆点真实 `getBoundingClientRect().left`、核心变量、层级增量、正负行内对，以及主题不再覆盖任何列表行的左 padding。

结果 **43/43 PASS**。样张为 16px 基准时：

- 段首文字与从属一级圆点同为 `x=40`；
- 标题后的独立一级圆点为 `x=20`，保持原位；
- 从属二级圆点为 `x≈47.17`，比一级更深；
- 独立清单二级为 `x≈27.17`，层级未丢；
- 核心行内值保持完整，例如 `text-indent:-52px; padding-inline-start:52px`。

### 五、真机预期与验证

重载主题后**不要**再把 `paddingInlineStart` 是否等于 25px 当目标。核心会重新测量并写入更大的正负对（20px 字号下可能接近 `±76px`），关键是视觉位置：

- 正文带出的列表：一级圆点对齐段首文字；
- 标题后的清单：一级仍在原左缘；
- 二级列表：比一级更深；
- 行内 `textIndent` 与 `paddingInlineStart` 应等值反号。

---

## v1.0.42 — 2026-11-27

> ⚠️ **本版的列表修复有严重回归，已由 v1.0.43 撤销。** 本版把 51px 误判为「插件后置样式表注入」，并用 `!important` 统一覆盖所有列表行的 padding；真机证明 51px 是核心行内悬挂缩进，且负 `text-indent` 被留下，导致一级偏左、二级被压平。以下内容仅保留为错误排查记录，实际实现以 v1.0.43 为准。

版本从 1.0.41 提升。用户第四次反馈混排列表没生效，并明确判断「不是 CSS 片段的问题」——**这个判断是对的**。本轮第一次拿到真机控制台实测值并尝试定位；v1.0.43 证明本版的「插件注入」结论仍不完整，真正的 51px 来源是核心行内悬挂缩进。

### 一、决定性证据（用户粘贴的控制台输出）

```
chrome: "150"
bodyClass: "... lp-width-wide lp-paragraph-space lp-linen ..."
hasList: true
lineClass: "cm-line HyperMD-list-line HyperMD-list-line-1"
prevClass: "cm-line"
padInlineStart: "51px"     <-- 列表行左 padding
padLeft:        "51px"
bulletPad:      "15px"     <-- 圆点 span 的 padding
listAlignVar:   ""         <-- --lp-list-align 在 body 上是空的
```

本机 `appearance.json` 里 `baseFontSize: 20`，所以：
- `bulletPad: 15px` = 核心的 `.75em`（`--list-indent-editing`），**完全吻合**，说明核心列表 CSS 正常；
- 主题写的 `1.25em` 应该是 **25px**，真机却是 **51px** —— 主题那条声明**根本没赢过另一条声明**。

### 二、排除法：51px 不可能来自哪里

逐一查过，全部排除：

| 嫌疑 | 结论 |
| --- | --- |
| 核心 CSS | asar 里核心只给 `.cm-formatting-list-ul/ol` 设 `padding-inline-start: var(--list-padding-inline-start)`；对 `.cm-line.HyperMD-list-line` 只有 `tab-size`、`padding:0`、`padding-top/bottom`，**没有任何左 padding 规则**。另有 `.cm-line{padding-inline-start:var(--size-4-2)}`，但那是 `--size-4-2`（约 8px）且被 `padding:0` 覆盖。 |
| 4 个启用片段 | `两端对齐.css` 唯一带 `padding-left:1.2em !important`，但选择器是 `.markdown-preview-view ul/ol, .cm-list`；**`.cm-list` 在 asar 里根本不存在**，且它是阅读模式选择器，命中不了实时预览的 `.cm-line`。`editor-full.css` 只有 4 个宽度变量，`文件列表换行.css` 只动文件列表。 |
| Style Settings | `data.json` 里 `letterpress@@*` 共 10 个键，**没有 `lp-list-align`**；控制台 `listAlignVar: ""` 也印证变量没被注入。主题用的 `var(--lp-list-align, 1.25em)` 应回退到 25px。 |
| 插件 styles.css | 遍历所有插件样式表，没有任何一条命中 `.cm-line.HyperMD-list-line` 且设左 padding 的规则；`obsidian-list-callouts/main.js` 里的 `padding-left:12px` 是给它自己的 callout 元素写的内联样式，不匹配列表行。 |
| 其他 10 个主题 | Blue Topaz / Minimal / Baseline 等命中列表行的规则全是 `padding-top/bottom` 或 `font-family`，且**未启用的主题 CSS 不会加载**。 |

### 三、根因

51px 只能来自**运行时注入**：某插件在运行时生成 `<style>` 标签（Style Settings 的 `css-settings-manager` 就是这么做的，见其 `main.js` 里 `this.styleTag=document.createElement("style"); this.styleTag.id="css-settings-manager"`），或直接给列表行写行内 `style`。这类声明**加载在主题之后、或优先级高于普通规则**，所以主题那句不带 `!important` 的 `padding-inline-start: var(--lp-list-align, 1.25em)` 永远赢不了。

这也解释了四轮的共同现象：**样张里从来没有一条「加载在主题之后、优先级更高」的 padding 声明**，所以每次断言都全绿，真机却始终不生效。v1.0.36 缺核心列表 CSS、v1.0.40 缺片段与设置、v1.0.41 缺片段+设置，v1.0.42 缺的正是这一层。教训升级为：**样张不仅要补「真机有的干扰」，还要补「真机有的干扰类型」——尤其是后置/高优先级注入。**

### 四、修复（`theme.css` 09.5 区）

不再依赖变量、加载顺序、插件配合，三管齐下：

```css
body .markdown-source-view.mod-cm6 .cm-content .cm-line.HyperMD-list-line {
  padding-left: 1.25em !important;
  padding-inline-start: 1.25em !important;
}
```

1. **字面量 `1.25em`**：删掉 `var(--lp-list-align, ...)`。变量在 body 上量到是空的，且可能被别处同名注入污染。基础效果必须是任何环境都成立的常量。
2. **`!important`**：压过后置普通规则、后置低特异性 `!important` 规则、以及不带 `!important` 的行内样式。
3. **提高一档特异性**（`body` + `.cm-content`）：`!important` 之间比特异性时也能赢。
4. **同时声明 `padding-left` 与 `padding-inline-start`**：防止外部用物理属性名绕过逻辑属性（或反过来）。
5. `lp-list-flush` 回退档同步加 `!important` 与同款特异性，否则会被主规则压死。
6. `@settings` 里删除 `lp-list-align` 变量项（已无人读取，留着只会误导）；`lp-list-flush` 描述改为「贴左缘」。

### 五、回归脚本补强（`.workbuddy/verify-theme.cjs`）

- 新增 `hostileCss`，作为**第三个 `<style>` 注入在主题与核心 CSS 之后**，模拟后置普通规则 `padding-left:2.55em` 与后置低特异性 `padding-inline-start:3em !important`；probe 里再动态模拟行内 `style`。
- 新增 2 项断言（39 → **41**）：列表规则自带 `!important` 且为字面量；三种运行时注入都压不住主题（`hostileGap = 0`、padding 回到 20px）。
- 新增 `hostileInlineImportant` 记录（不进断言）：行内 `style` 带 `!important` 时纯 CSS 无解，量到 51px。**这是硬边界**，见下。
- CSSOM 审计新增 `listPadImportant` / `listPadNoVar`，防止后人把 `!important` 或字面量改回去。

结果：**41/41 PASS**，`hostile.padInlineStart = "20px"`、圆点 x 与段首 x 均为 40。

### 六、遗留与真机验证

未在真实 Obsidian 窗口目视确认。请**重载主题**（Ctrl+R 或切换主题再切回）后重跑下面的诊断脚本，确认 `computed.paddingInlineStart` 变成 **25px**（20px 字号 × 1.25em）。⚠️ 这一目标已由 v1.0.43 纠正：computed padding 不应被当作修复目标，真正要确认的是核心正负行内对完整、圆点视觉位置正确、层级未丢。

**唯一压不过的情况**：如果某插件用 `element.style.setProperty("padding-inline-start", "...", "important")` 写行内 `!important`，纯 CSS 无解，只能关掉该插件的缩进选项。下面脚本会列出所有命中该列表行、设了左 padding 的规则及其来源（含 `<style>` 标签 id），一次就能抓到真凶：

```js
(() => {
  const li = document.querySelector('.markdown-source-view.mod-cm6.is-live-preview .cm-line.HyperMD-list-line');
  if (!li) { console.log('没找到列表行'); return; }
  const cs = getComputedStyle(li);
  const out = {
    fontSize: cs.fontSize,
    computed: {
      paddingInlineStart: cs.paddingInlineStart,
      paddingLeft: cs.paddingLeft,
      textIndent: cs.textIndent
    },
    inlineStyle: li.getAttribute('style') || '(无)',
    rules: []
  };
  const scan = (rules, sheet) => {
    for (const r of rules) {
      if (r.cssRules) { scan(r.cssRules, sheet); continue; }
      if (!r.selectorText) continue;
      let hit = false;
      try { hit = li.matches(r.selectorText); } catch (e) { continue; }
      if (!hit) continue;
      const st = r.style || {};
      const val = st.getPropertyValue('padding-inline-start') ||
                  st.getPropertyValue('padding-left') ||
                  st.getPropertyValue('padding');
      if (!val) continue;
      const node = sheet.ownerNode;
      out.rules.push({
        selector: r.selectorText,
        value: val,
        important: st.getPropertyPriority('padding-inline-start') ||
                   st.getPropertyPriority('padding-left') || '',
        source: (node && (node.id || node.getAttribute('data-snippet') || node.tagName)) ||
                sheet.href || '(style 标签)'
      });
    }
  };
  for (const sheet of document.styleSheets) {
    let rules;
    try { rules = sheet.cssRules; } catch (e) { continue; }
    scan(rules, sheet);
  }
  const t = JSON.stringify(out, null, 2);
  console.log(t);
  try { copy(t); } catch (e) {}
  return out;
})()
```

把输出贴回来即可定位具体是哪个插件的哪条规则。

---

## v1.0.41 — 2026-11-27

版本从 1.0.40 提升。用户第三次反馈混排列表**仍然没生效**：阅读模式下独立列表与有上文的列表缩进量差不多（用户认可的参照），实时预览里即使上一段是正文，一级列表依旧偏左。本轮不再打补丁，改为**做减法**，并第一次把「真机实际存在的干扰」纳入回归。

### 一、新发现：真机上有两样样张里没有的东西

排查时第一次去查了主题目录之外的库配置，找到两条硬证据：

1. `.obsidian/snippets/两端对齐.css` 第 53–58 行：
   ```css
   .markdown-preview-view ul, .markdown-preview-view ol,
   .cm-list { word-spacing: -0.08em; padding-left: 1.2em !important; }
   ```
   **`cm-list` 在 `obsidian.asar` 里完全搜不到**（不是核心类名），所以这条 `!important` 只作用于阅读模式：主题 03 区给 `p:not(li > p) + ul/ol` 的 `calc(2em + 1em)` 被抹平成 1.2em，独立列表也是 1.2em。**用户看到的「两种列表差不多的缩进量」，其实是这个片段造成的，不是主题设计。**

2. `.obsidian/plugins/obsidian-style-settings/data.json`：`letterpress@@lp-paragraph-space: true`（阅读模式段落已改为段间留白、`text-indent: 0`），而 **没有 `lp-live-list-shift` 键** → 用户从未手动设过该变量，Style Settings 变量缓存假设排除。

于是两种模式的差异被放大：阅读模式段落顶格 + 列表统一 1.2em（协调）；实时预览段落仍 `text-indent: 2em`（40px）+ 圆点 1.2em（24px）→ 列表比段首文字**靠左 0.8em**，也就是用户说的「偏左」。

### 二、根因判定与决策

v1.0.40 那条 `引导段落:has(+ 列表行, + 普通行 + 列表行) ~ 列表行` 在无头样张里 38/38 全绿，真机却始终没有落地。三次「没生效」的共同教训：**样张里缺了什么真机有的东西，断言就会全绿但白测**（v1.0.36 缺核心列表 CSS、v1.0.40 缺真机片段/设置、这次则是复杂 `:has()` 规则本身在真机不可靠）。与其继续猜选择器为什么没匹配，不如让基础效果**不依赖任何不确定因素**。

### 三、修复：撤掉 :has()，统一对齐段首

- **删除** 09.5 区 v1.0.40 的整条 `:has() + ~` 从属规则（连同其「已知边界」）。
- **基础规则**改为一条最简单、任何 Chromium 都生效的声明：
  ```css
  .markdown-source-view.mod-cm6 .cm-line.HyperMD-list-line {
    padding-inline-start: var(--lp-list-align, 1.25em);
  }
  ```
  核心圆点 0.75em + 主题 1.25em = **2em**，与正文 `text-indent: 2em` 齐平。
- **设置项** `lp-live-list-shift` → **`lp-list-align`**（新变量名，彻底避开旧值缓存），标题改「实时预览列表缩进」，默认 1.25；调 0 即整体贴左缘。
- **基础规则不依赖** `:has()`、Style Settings 变量是否注入、CSS 加载顺序；`lp-list-flush` 回退档保留（引导段落取消缩进、列表回 0，特异性 5 类 > 基础 4 类）。回退档里那条 `:has()` 只用于「取消引导段落缩进」，即使真机不支持它，列表回 0 仍生效，不会拖累基础效果。
- 顺带核实变量单位：Style Settings 的 `gl()`（`plugins/obsidian-style-settings/main.js`）对 `variable-number` 生成 `value: \`${oe}${F||""}\``，`format: em` 会注入 `--lp-list-align: 1.25em` 而非裸数字，所以 `var(--lp-list-align, 1.25em)` 在真机不会退化成无效值；用户未设置时用 `default` 同样拼出 `1.25em`。
- **取舍**：独立列表也一齐右移，不再单独贴左缘。这正是用户本轮认可的阅读模式观感；若仍想要「段落与列表共享左缘」，开 `lp-list-flush`。阅读模式的 `p + ul/ol` 规则未动（真机上被片段压平，但用户认可该观感）。

### 四、回归脚本（39 项）

- `probe` 里新增 **真实环境探针**：动态注入片段的 `padding-left:1.2em !important` 并给 body 加 `lp-paragraph-space`，量完立即移除；断言「实时预览列表仍对齐段首」「阅读模式列表被压成 19.2px」「阅读模式段落缩进为 0」。
- 新增 **CSSOM 审计**：所有给列表行设 `padding-inline-start` 的规则都不得含 `:has(`、不得引用废弃的 `--lp-live-list-shift`。
- 列表断言从「区分独立 / 从属」改为「**所有**列表行统一对齐段首」；`subGap / standaloneGap / lateGap` 全部期望 0。
- 工程改进：探针加 `try/catch` 错误上报、解析失败时打印 DOM 尾部、`LP_DEBUG=1` 打印请求日志。**踩了一个新坑**：probe 是模板字符串，其中写 `/:has\(/` 时反斜杠会被吞掉，浏览器收到非法正则导致整个脚本不执行、`<pre>` 为空——已改用字符串判断并在注释里标注。

实测：段首文字 x=40，从属 / 独立 / 后续 / 隔空行列表圆点**全部 x=40**；核心圆点 padding 12px + 主题 20px = 32px；真实环境 `realEnvGap = 0`；`lp-list-flush` 回退仍是 `0 / 24.8px / 0 / 0`。**39/39 PASS，CSS 335 条规则完整解析**，插件 `main.js` 未改动、语法检查通过。本轮未改任何颜色。

### 五、遗留与真机确认

- 请重载主题后目视：实时预览里列表圆点是否与段首文字齐平。若仍不齐平，说明真机还有第四条样张里没有的规则——用户已打开 Obsidian 控制台，可用下面这段脚本一次性取回真机证据（贴回输出即可定位）：
  ```js
  (() => {
    const li = document.querySelector('.markdown-source-view.mod-cm6.is-live-preview .cm-line.HyperMD-list-line');
    const o = {
      chrome: (navigator.userAgent.match(/Chrome\/(\d+)/)||[])[1],
      bodyClass: document.body.className,
      hasList: CSS.supports('selector(.a:has(+ .b, + .c + .b))'),
      lineClass: li && li.className,
      prevClass: li && li.previousElementSibling && li.previousElementSibling.className,
      padInlineStart: li && getComputedStyle(li).paddingInlineStart,
      padLeft: li && getComputedStyle(li).paddingLeft,
      bulletPad: li && li.querySelector('.cm-formatting-list-ul,.cm-formatting-list-ol') && getComputedStyle(li.querySelector('.cm-formatting-list-ul,.cm-formatting-list-ol')).paddingInlineStart,
      listAlignVar: getComputedStyle(document.body).getPropertyValue('--lp-list-align')
    };
    const t = JSON.stringify(o, null, 2); console.log(t); try { copy(t) } catch (e) {} return o;
  })()
  ```
- v1.0.40 的 `:has() + ~` 上下文方案**已整体撤销**，别照旧改回去；若将来拿到真机证据想恢复「独立列表贴左缘」，务必先把基础效果保持为不依赖 `:has()` 的统一规则，再把上下文判断做成**可选增强**（失败时降级回统一值，而不是降级回 0.45em）。
- 其余遗留不变：阅读模式未全量审计、着重号跨软换行、侧栏插件重启后拖一次确认、实时预览核心箭头的 asar 挂载点。

---

## v1.0.40 — 2026-11-27

> ⚠️ **本版的实时预览列表上下文方案已在 v1.0.41 整体撤销**（`:has() + ~` 在真机始终未落地）。以下内容仅作为「为什么不能这么做」的记录保留；实际实现以 v1.0.41 为准。

版本从 1.0.39 提升。用户真机反馈：「之前那个混排列表似乎没有生效，再检查一下」。**结论：规则其实生效了，但量只有 0.45em、离目标还差 0.8em；而回归脚本没注入核心列表 CSS，32/32 全是假 PASS。**

### 一、根因：核心给圆点自带 0.75em，主题只补了 0.45em

查 `D:/obsidian/resources/obsidian.asar` 得到实时预览列表缩进的真实机制：

```css
/* @160450 变量定义 */
--list-indent: calc(var(--indent-unit) * var(--indent-size));
--list-indent-editing: .75em;
--list-indent-source: 0;

/* @452050 */
.markdown-source-view{--list-padding-inline-start:var(--list-indent-source);--list-marker-space:0}
.markdown-source-view.is-live-preview{--list-padding-inline-start:var(--list-indent-editing);--list-marker-space:.25em}
.cm-formatting-list-ul,.cm-formatting-list-ol{padding-inline-start:var(--list-padding-inline-start)}
.cm-line.HyperMD-list-line{tab-size:var(--list-indent)}

/* @211028 */
.markdown-source-view.mod-cm6 .cm-line{position:relative;padding:0}
```

- **圆点的位置由行内 `span.cm-formatting-list-ul/ol` 的 `padding-inline-start` 决定**（实时预览 = 0.75em = 12px @16px），不是 `.cm-line` 的 padding；主题给 `.cm-line` 加的 `padding-inline-start` 只是叠加在这一层之上。
- 主题 09.5 区规则特异性 4 类 > 核心 `padding:0` 的 3 类，**没有被盖掉**，实测 `padding-inline-start: 7.2px`（0.45em）确实生效。
- 但合计只有 `0.75 + 0.45 = 1.2em`，而段首文字是 `text-indent: 2em`。用真实 DOM 量出来：段首文字 x=40、圆点 x=27.19，**还差 12.8px（0.8em）** → 视觉上就是「没动」。要对齐需补到 **1.25em**（`0.75 + 1.25 = 2em`）。

### 二、修复：实时预览也做成上下文感知，而不是继续统一右移

用户第一轮就明确反对「所有列表统一右移」（纯列表会浪费左侧空间）。v1.0.36 因 CM6 扁平兄弟结构判定做不到，退而求其次给了 0.45em 统一微调——正是这轮被判「没生效」的方案。本版改用 `:has()` + `~`：

- **基础规则**：所有 `.cm-line.HyperMD-list-line` 保留 `padding-inline-start: 0.45em`（独立列表几乎贴左缘，也是旧 Chromium 不支持 `:has()` 时的降级）。
- **从属规则**：`引导段落:has(+ 列表行, + 普通行 + 列表行) ~ 列表行` → `padding-inline-start: var(--lp-live-list-shift, 1.25em)`。圆点精确落在段首文字那条竖线上；`~` 覆盖整块，首行 / 后续行不再错位。
- `:has()` 的选择器列表覆盖「段落直接接列表」和「中间隔一个空行」两种真实写法；`body:not(.lp-list-flush)` 前缀让回退档能真正关掉它（否则从属规则特异性 ≈10 类，会压过回退档）。
- `lp-live-list-shift` 默认值 0.45 → **1.25**（Style Settings 的 `default` 与 CSS 的 `var()` 回退值同步），标题改为「混排列表对齐段首」。阅读模式的 `p:not(li > p) + ul/ol` 与 `lp-sub-list-indent` 不动。

### 三、已知边界（写清楚，别以后当 bug 修）

`~` 会选中引导段落之后**所有**列表行；空行本身也是 `.cm-line`（asar 里搜不到 `cm-empty` 类），也会被当成引导段落。所以：

- 「标题 / 空行 / 独立列表」以及「混排之后又出现的独立列表」会被一起右移；
- 需要严格区分时打开 `lp-list-flush`（引导段落取消缩进、列表回 0）；
- 回归脚本里 `lp-late` 专门断言这个**已知行为**，防止以后有人「顺手修好」却没同步文档。

纯 CSS 在 CM6 的扁平兄弟结构里仍无法精确判断「列表行之前最近的非列表行是正文还是标题」，这是能力边界，不是实现缺陷。

### 四、回归脚本：修掉假 PASS（本轮最重要的工程教训）

`verify-theme.cjs` 之前注入的核心 CSS 只有表格 widget 和引用竖线，**没有任何列表规则** → 主题的 `padding-inline-start` 在没有竞争对手的样张里轻松通过，`「CM6 列表整块一致」` 断言 7.2px 稳过，真机却完全不是这回事。本版：

- `coreCss` 补齐 `--list-indent-editing` / `--list-padding-inline-start` / `.cm-formatting-list-*` padding / `.cm-line{padding:0}` / `tab-size`；
- DOM 给列表行补上真实的 `span.cm-formatting-list-ul` 与圆点 `<span>`，并加入「独立列表」「隔空行列表」「后续独立列表」三种样本；
- 断言从「读 padding 计算值」改成 **量圆点与段首文字的实际渲染 `getBoundingClientRect().left` 差值**：从属 `subGap ≈ 0`、独立 `standaloneGap ≈ 12.8`；
- 新增「核心列表 CSS 已注入」「`:has()` 选择器列表 + `~` 可用」「已知边界」「隔空行同样生效」等断言，**32 → 38 项**。

### 验证结果（v1.0.40）

- `node .workbuddy/verify-theme.cjs`：**38/38 PASS**，CSS 336 条规则完整解析。
- 实测：核心圆点 padding `12px`；从属列表 `20px`（1.25em）、独立列表 `7.2px`（0.45em）；段首文字 x=40、从属圆点 x=40（差 **0**）、独立圆点 x=27.19（差 **12.81**）；从属两行一致；回退档 4 项仍为 `0px / 24.8px / 0px / 0px`。
- 未改任何颜色，对比度沿用 v1.0.39 结论；插件 `main.js` 未改动。

### 真机确认

重启 / 重载主题后按 `Letterpress 样张.md` 看混排列表：圆点应与段首文字齐平，标题下的独立清单仍贴左缘。若觉得从属感过强，调 `lp-live-list-shift`；若文档里混排之后还有独立清单被误伤，开 `lp-list-flush`。

---

## v1.0.39 — 2026-11-27

版本从 1.0.38 提升。用户真机反馈三件事，其中**引用是回退决策**：「引用双线并没有解决，算了，引用这块改回最开始只是单纯修改引用线颜色的版本，别整花活了」。

### 一、实时预览引用退回「只改线颜色」（整块撤销）

- **用户明确放弃** v1.0.35 起「把阅读视图的朱红侧线 + 挂角引号搬进实时预览」这一整套，以及 v1.0.38 的「关掉核心两处线、只留主题 border」修补。要求回到最开始那条只被染了色的引用线。
- **核心事实（重新核对 `D:/obsidian/resources/obsidian.asar` @402150）**：
  ```css
  .markdown-source-view.mod-cm6.is-live-preview .HyperMD-quote:before,
  .markdown-source-view.mod-cm6 .cm-blockquote-border:before{
    content:"\200b";display:block;width:1px;
    border-inline-start:var(--blockquote-border-thickness) solid var(--blockquote-border-color);
    color:transparent;position:absolute;top:0;bottom:0;pointer-events:none}
  .markdown-source-view.mod-cm6.is-live-preview .HyperMD-quote{
    font-style:var(--blockquote-style);background-color:var(--blockquote-background-color)}
  .markdown-source-view.mod-cm6.is-live-preview .HyperMD-quote:before{inset-inline-start:0}
  ```
  引用线**本来就是核心画的**，颜色/粗细读 `--blockquote-border-color` / `--blockquote-border-thickness`，主题 02 区已配成朱红 / 2px。行 `::before` 固定在 `inset-inline-start:0`，行内 `span.cm-blockquote-border::before`（核心把「>」替换成的透明占位）用静态位置——**只要主题不给引用行加 `padding-inline-start`，两处线就在行首重合，视觉上正是单独一条朱红线**。
- **之前为什么一直双线**：v1.0.35 给引用行加了 `padding-inline-start: 1.9em` 和自画 `border-inline-start`，把核心那两条线推到 1.9em 处与主题 border 分开；v1.0.38 试图用 `content:none` 关核心线，但真机仍报双线（核心 CSS 加载顺序 / 选择器匹配与无头环境不一致，且关线后 callout 行首也受影响）。反复打补丁不如整块撤销。
- **做法**：`09.5` 里 4 条实时预览引用规则（关核心线、行 border + padding、首行挂角「、嵌套灰线）连同 `content:none` **全部删除，一条规则都不留**，只留一段说明注释。引用行不再被主题碰，缩进仍由 09 区 `:not([class*="HyperMD"])` 天然排除。
- **阅读视图（03 区）的朱红侧线 + 挂角引号保留不变**——那是用户第一轮说「很喜欢」的样式，本轮反馈只针对实时预览的双线；若以后用户想连阅读模式一起简化，再删 899–930 行那段。

### 二、链接 hover 去掉衬底，只靠颜色

- 用户：「加了衬底感觉不太好看了，把底色去掉吧，就单纯加强一下颜色上的变化」。
- 阅读模式 `a:hover` 与实时预览两处 hover 规则删掉 `background`、`border-radius`、`-webkit-box-decoration-break` / `box-decoration-break`；两条 `transition` 去掉 `background-color`（保留 `color` / `text-decoration-color` 的 0.16s）。
- 新增专用变量 `--lp-link-hover`（`01 色板` 明暗各一份）：浅色 `#123047`、深色 `#d9ecf7`。文字与下划线 hover 同时切到它，点线转实线保留。02 区 `--link-color-hover` / `--link-external-color-hover` 也指向它，核心链接 hover 与主题一致。
- 实测：hover 文字对底色对比度 **13.16:1 / 14.76:1**（均 ≥ 4.5:1）；常态→hover 的两色对比度从原来的 1.37:1 / 1.34:1 拉大到 **1.58:1 / 1.78:1**，不靠衬底也一眼可辨。
- 无关的两处保留：`.cm-highlight` 的 `box-decoration-break`（高亮跨行）、`.menu-item:hover` 与 `.cm-hashtag:hover` 的淡底（菜单 / 标签，不是链接）。

### 三、实时预览外链的主题箭头也删掉

- 用户真机确认「实时预览模式下的外链 obsidian 本来也是自带一个箭头的」——推翻了 v1.0.38 里「实时预览外链 span 没有 `.external-link` 类、核心箭头不作用」的推断。
- 删除 `.cm-line:not(.cm-active) ... .cm-underline::after { content:"↗" }` 整条规则。**两种视图现在都只用核心那枚箭头**，主题一律不挂 `::after ↗`。
- 注：实时预览那枚箭头的 asar 具体挂载点本轮未再深挖（用户真机证言已足够）；若以后出现「实时预览没箭头」，再查核心给 CM6 外链 span 的 background/decoration，别把主题的 ↗ 加回来。

### 验证结果（v1.0.39）

- `node .workbuddy/verify-theme.cjs`：**32 项断言全 PASS**，CSS 335 条规则完整解析。
- 引用断言重写：主题 `border-inline-start` / `padding-inline-start` 均为 0、两行 `::before` 不含「、`callout` 行无主题装饰；新增「核心引用线保留且为朱红 2px」（行 `::before` 与 `.cm-blockquote-border::before` 的 `border-inline-start` 读变量后为 `2px` / `rgb(176, 58, 44)`）。
- 链接断言重写：实时预览 `.cm-underline::after` computed `none`、阅读 `.external-link::after` `none`、transition 不再含 `background`；新增 CSSOM 审计三条 hover 规则（无 `background` / `border-radius` / `box-decoration-break`，且都用 `--lp-link-hover`）与「明暗两套都定义了 `--lp-link-hover`」。
- 对比度：见上，13.16 / 14.76:1。

### 已知遗留

1. 阅读模式引用仍带挂角引号（本轮按用户语义保留）；若用户要「引用整体回到最简」，删 03 区 899–930 行即可，但要同步去掉 `CHANGELOG` / `MEMORY` 里相关描述。
2. 实时预览核心自带箭头的具体实现未在 asar 定位（用户真机确认存在）；核心版本升级后若箭头消失，先查核心而不是补主题箭头。
3. 前几轮遗留不变：阅读模式未全量审计、着重号跨软换行需真机目视、侧栏插件需重启后拖一次确认、min-width 地板在没装插件且核心记忆宽小于回退宽时会托住固定侧栏。
4. **本轮仍需真机确认**：实时预览引用只剩一条朱红线（点开光标所在行看 `>` 露出时是否仍只有一条）、hover 颜色力度是否合口味、两种视图外链各只有一枚箭头。

---

## v1.0.38 — 2026-11-27

> 注：本轮的「关核心引用线 / 主题自画 border」与「hover 淡蓝衬底」两套方案**已在 v1.0.39 整体撤销或简化**，以下仅为历史记录，别照此实现。表格单元格、侧栏闪烁等修复仍然有效。

版本从 1.0.37 提升。本轮修用户真机反馈的五个问题：实时预览引用双线、外链双箭头、链接 hover 不明显、表格单元格空两格、悬浮侧栏点击展开闪烁。

### 一、实时预览引用出现两条竖线

根因（asar 核实）：核心在**两处**画引用竖线——

1. 每个引用行的 `::before`（`content:"\200b"`，`top:0 bottom:0` 的一段 border，颜色/粗细走 `--blockquote-border-color` / `--blockquote-border-thickness`，主题已配成朱红 2px）；
2. 行内 `span.cm-blockquote-border` 的 `::before`——该 span 是核心把「>」标记替换成透明占位（`createSpan({cls:"cm-blockquote-border cm-transparent", text:">"})`），线画在文本流里（padding 1.9em 处，紧贴文字左侧）。

主题自己的行 border 画在版心左缘，与核心第二处线相距 1.9em → 首行就是「 + 两条竖线。v1.0.36 只排除了 callout，没把核心这两处线关掉（它们不带 `:not(.HyperMD-callout)` 地作用于所有引用行，callout 行首其实也被画了一条，是当时的遗留）。

修复：主题行 border 保留（位置与阅读视图一致），核心的两处线统一 `content: none`。两个细节——

- 关线规则**不能带 `:not(.HyperMD-callout)`**（否则 callout 行首保留核心那条线）；
- 关行 `::before` 的选择器要带 `.cm-line` 凑够 5 个类：核心是 4 个类，真实环境主题后加载能赢，但回归脚本把核心 CSS 注入在主题**之后**，同特异性会输——写长一点两边都稳。

### 二、阅读模式外链双箭头

根因：核心给 `.external-link` 的箭头是 **`background-image: url(public/external-link.svg)`**（asar 里有这个资源，不是 `::after`），主题又挂了一个 `::after ↗`。删除主题的阅读模式箭头，保留核心那枚。实时预览的外链 span 没有 `.external-link` 类（核心箭头不作用），主题 `.cm-underline::after` 的 ↗ 保留——两种模式各一枚，来源不同、视觉略有差异。

### 三、链接 hover 更明显

- 阅读模式：`a` 加 `transition`（color / background-color / text-decoration-color 0.16s）；hover 文字沉入 `--lp-ink-blue-deep` + 9% 蓝衬底（`box-decoration-break: clone`，跨行折行每行各自包住圆角）+ 点线变实线。删掉 `a.internal-link:hover`（并入通用 hover）。
- 实时预览：链接 span 与 `.cm-underline` 各加对应 transition；hover 加 10% 蓝衬底 + 圆角 + clone。
- 标签、脚注的 hover 规则选择器更长，不受影响。对比度复核（deep 文字 + 衬底合成后）：浅色 9.98–11.44:1、深色 6.97–8.30:1，全部 ≥ 4.5:1。

### 四、表格单元格「空两格」

根因：光标进入单元格时，核心把单元格内容变成 CM6 的一行 `.cm-line`（包在 `.table-cell-wrapper` 里），没有 HyperMD 前缀 → 命中 09 区「段首缩进 2em」→ 正在编辑的单元格第一行空两格（渲染态单元格是纯文本节点不继承，所以只有编辑中的那格明显，正是截图里光标所在格）。

修复：`.cm-table-widget .cm-line:not([class*="HyperMD"]):not(.cm-hmd-frontmatter) { text-indent: 0 }`——两个 `:not` 照抄缩进规则，6 个类 > 5 个类，特异性压得住。

### 五、点击「展开侧边栏」按钮时闪一下

根因（asar 核实 `expand()`）：点击按钮 → 核心先移除 `is-sidedock-collapsed`（主题的 fixed/width/transform 规则瞬间全部失效）→ `r.show()` 后 **`addProp("width","0",size)`**——展开动画从 **0 宽** 涨到记忆宽度。而悬浮 hover 已把侧栏画成全宽 → 画面经历「全宽 → 0 宽 → 涨开」= 闪一下。

修复：给**固定展开态**的左右 split（`:not(.is-sidedock-collapsed)`）加 `min-width: var(--lp-hover-side-left/right)` 地板。核心的内联 width 动画在 min-width 面前无效化，渲染宽度直接到位，悬浮全宽无缝切到固定全宽。拖核心分隔条调宽不受影响（`setSize` 写内联 width，只有小于 min-width 才被托住；装了 sidebar-sync 后变量与 split.size 同源，天然一致）。

### 验证结果（v1.0.38）

- `node .workbuddy/verify-theme.cjs`：**30 项断言全 PASS**，CSS 346 条规则完整解析。
- 回归模拟新增：核心引用双线（行 `::before` + `.cm-blockquote-border::before`，**注入在主题之后**，反向逼特异性）、`.table-cell-wrapper > .cm-line`、非收起态 split（`lopen`/`ropen`）、阅读模式 `.external-link`。
- 新增 5 项断言：引用只留一条线（span 线 none、连续行行 `::before` none、首行「保留）、callout 行首无核心线、单元格 `text-indent:0`、固定展开 split 的 min-width 跟随插件变量（312px）、阅读外链 `::after` 已删（computed `"none"`）、链接 transition 含 0.16s。
- 对比度复核：hover deep 文字与蓝衬底合成后 6.97–11.44:1，全部 ≥ 4.5:1。

### 已知遗留

1. 侧栏 min-width 地板在**没装 sidebar-sync、且核心记忆宽度小于 Style Settings 回退宽度**时，会把固定侧栏托到回退宽度（hover 宽度语义优先）。当前库已装插件，两边同源，不触发。
2. 核心外链箭头是固定 SVG，深色模式靠核心的 `--link-external-filter` 反色；若以后想统一两枚箭头的视觉，需要动这个变量。
3. 前几轮遗留不变：阅读模式未全量审计、着重号跨软换行；本轮 min-width 改动**尤其要在真机点一次「展开侧边栏」按钮**确认闪烁消失。

---

## v1.0.37 — 2026-11-27

版本从 1.0.36 提升。本轮只做一件事：**表格居中渲染**。

### 需求与歧义

「让表格居中渲染」可能指 (A) 整块表格在版心内水平居中，或 (B) 单元格文字居中。默认按 (A) 实现（排版主题里更常见的诉求），另把 (B) 做成独立开关，两项可叠加，避免猜错返工。**居中写成基础规则，不依赖 Style Settings 插件**；两个开关只用于回退与叠加。

### 根因与做法

- 查 `obsidian.asar`：核心对 `.markdown-rendered table` 只给了 `margin-block: var(--p-spacing)` / `border-collapse` / `line-height`，**没有设 width**。所以 table 本来就是 `width:auto` 的 shrink-to-fit，一句 `margin-inline:auto` 就能平分剩余空白完成居中。`03 · 正文` 的表格规则加 `margin-inline:auto` + `max-width:100%`，**故意不写 width**，免得盖掉 Dataview 等插件自己的宽度声明。
- 实时预览不能照抄：核心的表格是三层结构 —— `.cm-table-widget`（`padding`、`margin: 0 -X !important`、`overflow-x:auto`）→ `.table-wrapper`（`width: fit-content`）→ `table`。居中的必须是内层 `.table-wrapper`（有确定宽度、不带 `!important`）；**绝不能改外层 widget 的 margin**，那道负边距是留给表格拖动手柄的，且是 `!important`。宽表溢出时 `auto` margin 会自动归零，仍可从左向右滚动，正是 `overflow-x:auto` 需要的退化行为。内层 `table` 也一起设，兼容没有 wrapper 的版本。
- Dataview / Bases 数据表格显式排除（`.dataview table` / `.block-language-dataview table` / `table.table-view-table`），只复位 `margin-inline` 与 `max-width`，不碰 width：它们列多、自带横向滚动，居中会在版心中间晃。
- 打印样式（`@media print`）用 `body:not(.lp-table-full-width)` 同步居中；用户选了铺满档就照他的选择。
- 新增 Style Settings：
  - `lp-table-full-width`（`class-toggle`，默认关）：回到拉满整行、左缘对齐；阅读表 `width:100%`，实时预览 wrapper 取消 auto margin。
  - `lp-table-center-text`（`class-toggle`，默认关）：单元格文字居中；显式覆盖阅读模式与实时预览的 `th`（两处都写了 `text-align:start`）和 `td`。

### 验证结果（v1.0.37）

- `node .workbuddy/verify-theme.cjs`：**25 项断言全 PASS**，CSS 339 条规则完整解析。
- 回归脚本新增模拟：阅读模式表格、Dataview 表格、实时预览 `cm-table-widget > .table-wrapper > table` 三层，并注入核心那几条带 `!important` 的布局规则（否则 wrapper 填满父宽、auto margin 无剩余空间，会假阳性）。
- 新增 5 项断言：阅读表左右 auto margin 相等且 > 0、`max-width:100%`；Dataview 表 `margin-inline:0` / `max-width:none`；实时预览 wrapper 居中而外层 widget 仍是核心负边距（未被污染）；铺满档取消居中且宽度变大；文字居中档覆盖两种视图的 th/td（默认 th 为 `start`）。
- 本轮未改任何颜色，明暗对比度沿用 v1.0.35 的结论（均 ≥ 4.5:1）。

### 已知遗留

1. 样张第 44–48 行已有一个 4 列表格，列宽接近版心时「居中」视觉上不明显；想直观看效果，临时建一个两列窄表对照即可。
2. `max-width:100%` 会让阅读模式的极宽表格折行而不是溢出；若某张表必须横向滚动，给它单独写 CSS 片段（`width: max-content; max-width: none`）。实时预览的 widget 自带 `overflow-x:auto`，不受影响。
3. 前几轮遗留不变：阅读模式未全量审计、着重号跨软换行需真机目视、侧栏插件需重启 Obsidian 后拖一次确认。

---

## v1.0.36 — 2026-11-27

版本从 1.0.35 提升。本轮处理用户反馈的两个结构性问题：**列表与正文混排**、**悬浮侧栏宽度写死**。

### 一、「段落 + 列表」混排：列表显得太靠左

**问题**：正文段落首行缩进 2em，一级列表却贴着左缘，看起来不像这段的补充。但把一级列表统一右移，纯列表排版又会浪费最左侧。

**方案（上下文感知）**：只让「紧跟正文段落」的一级列表右移，独立列表（前面是标题、分割线或文首）原地不动。

- 阅读模式（`03 · 正文`）：`p:not(li > p) + ul/ol` 把 `padding-inline-start` 设为 `calc(var(--lp-sub-list-indent, 2em) + 1em)`，默认圆点正好落在段落首行那条竖线上；`:not(li > p)` 排除列表项内段落，嵌套列表不被误推。引导语 `margin-block-end` 收到 `0.35em`，和列表读成一组。
- 实时预览（`09.5`）：**这里不能照搬上下文选择器**。CM6 把每个列表项渲染成独立 `.cm-line`，CSS 无法把「连续的一段列表」划成块；只匹配首行会让第二行起错位。所以改成给所有 `.cm-line.HyperMD-list-line` 一个极小的统一右移 `--lp-live-list-shift`（默认 `0.45em` ≈ 7px）：混排时列表贴近段首竖线，纯列表时只多出不到半个字，几乎不浪费左侧。
- **顺手修 bug**：上一轮写的是 `.cm-line.HyperMD-list`，核心里**没有这个类**，真实类名是 `HyperMD-list-line`（在 `obsidian.asar` 中核对过 `line-HyperMD-list-line-*`）。旧规则因此整条失效，这是截图里混排仍显别扭的直接原因之一。
- 新增 Style Settings：
  - `lp-sub-list-indent`（`variable-number`，em，默认 2）：阅读模式从属列表缩进量，可调到 0（不缩进）或更大。
  - `lp-live-list-shift`（`variable-number`，em，默认 0.45）：实时预览列表统一右移量，按视觉手感调。
  - `lp-list-flush`（`class-toggle`，默认关）：回到旧行为——引导段落取消缩进、与列表共享左缘。
  - `lp-hover-side-width`（`variable-number`，px，默认 320）：未装插件时的悬浮侧栏宽度。
- `lp-paragraph-space`（段间留白）模式下段落本来不缩进，从属列表会自动回到 `1.55em`，不会出现「段落不缩、列表猛缩」。

### 二、悬浮侧栏宽度

**技术边界（重要，别再试着用纯 CSS 解）**：查 `D:/obsidian/resources/obsidian.asar` 得到三条结论——
1. 宽度真值在 `WorkspaceSidedock.size`，由 `serialize()` 写进 `workspace.json` 的 `left.width` / `right.width`；`setSize(e)` 会 `this.size=e` 并写 `containerEl.style.width`。
2. `collapse()` 收起时把内联 `style.width` 动画到 `0` 并 `hide()`。所以 CSS 在收起态**读不到**记住的宽度，去掉 `width` 覆盖只会让悬浮侧栏变成 0 宽。
3. `onSidedockResizeStart()` 里 `if(this.collapsed && d>=k4) this.expand()`：收起态一拖核心的分隔条就直接把侧栏展开成固定侧栏，根本走不到 `setSize`。

结论：**主题 CSS 无法读取 `split.size`，也无法把拖动结果写回 layout**。因此拆成两层：

- **CSS 层（必需）**：宽度不再是写死的 `420px`，改成变量链
  `var(--lp-side-left-width, var(--lp-hover-side-width, 320px))`，左右各自独立；`--lp-hover-side-width` 由 Style Settings 提供（默认 320）。没装插件时用户也能在设置里改宽度并记忆。
  另外禁用收起态核心分隔条的 `pointer-events`，加一个只在悬浮态出现的 `.lp-side-resizer` 把手，以及拖动期间用 `lp-side-dragging` 把侧栏钉住（否则鼠标一滑出 `:hover` 就收起）。
- **插件层（可选，完整双向）**：`.workbuddy/sidebar-sync/`（本库已装到 `.obsidian/plugins/letterpress-sidebar-sync/` 并加入 `community-plugins.json`）。它只做一件事——把 `split.size` 写进 body 的 `--lp-side-{left,right}-width`，用 `MutationObserver` 跟上固定侧栏的拖动；悬浮侧栏边界可拖，松手时 `split.setSize()` + `requestSaveLayout()` 写回**同一份 layout**。记忆完全交给 Obsidian 的 `workspace.json`，插件不另存状态，重启后仍在。

这样用户描述的两条路径都成立：固定侧栏 320 → 拖成 312 → 悬浮侧栏变 312；再拖悬浮侧栏到 200 → `split.size` 变 200 → 固定侧栏下次打开也是 200。左右两侧宽度互不干扰。

### 验证结果（v1.0.36）

- `node .workbuddy/verify-theme.cjs`：**20 项断言全 PASS**，CSS 334 条规则完整解析，`:has()` / `:not(li > p)` / `:not(A + A)` 均可用。
- 新增断言覆盖：从属列表 48px vs 独立列表 24.8px、嵌套列表不被误推、引导语间距 5.6px、CM6 两行列表同为 7.2px（整块一致）、回退档、侧栏回退 320px、插件变量覆盖左栏而右栏保持 320px、拖动钉住、把手显隐、右侧偏移联动。
- 明暗配色对比度上一轮已验（均 ≥ 4.5:1），本轮未改颜色。
- 插件 `main.js` 通过 `node --check`。**未在真实 Obsidian 窗口内目视验证**，需要重启 Obsidian 让插件加载。

### 已知遗留

1. 实时预览的「统一微调」是 CM6 扁平 DOM 下的取舍：想要更强的从属缩进可以调大 `--lp-live-list-shift`，但纯列表也会跟着右移。阅读模式没有这个限制。
2. 插件依赖内部属性 `split.size` / `split.setSize()`；Obsidian 大版本更新后若改名，只需改 `main.js` 的 `size()` 与 `setSize` 两处。
3. 主题分发时不含插件；没有插件时宽度由 Style Settings 的 `lp-hover-side-width` 决定，不会崩，但也没有「双向同步」。
4. 阅读模式仍未做全量审计；着重号跨软换行需在真机确认。

---

## v1.0.35 — 2026-11-27

版本从 1.0.34 提升。本轮集中修用户长期反馈的问题，并统一阅读模式与实时预览的排版语言。

### 一、阅读模式标签前「空两格」

- **根因**：`.markdown-rendered p { text-indent: 2em }` 无条件套到了「整段只有一个 `#标签`」的段落上，看起来像标签前多了两个空格。
- **修复**（`03 · 正文`，约 730 行）：新增
  `.markdown-rendered p:has(> a.tag:first-child)` → `text-indent: 0`。
- 同时把 `li / blockquote / td / th / .callout / .markdown-embed / .footnotes / figcaption / .math-block` 里的段落统一取消缩进（`text-align: start`），避免嵌套场景再漏。

### 二、段首缩进遇到列表混排会「左缘跳动」

- **根因**：正文两字缩进 + 列表无缩进，正文→列表→正文的左缘来回横跳。
- **修复**：
  - 阅读模式：`p:has(+ ul)`、`p:has(+ ol)`、`ul + p`、`ol + p` 一律 `text-indent: 0`。
  - 实时预览（`09.5`，约 2319 行）：`.cm-line:not([class*="HyperMD"])` 才缩进 2em；并给「行首标签」「紧邻列表的正文」「列表后紧接的正文」加同类回退。
  - 删除了 `09 · 移动端` 里那条 `.is-mobile .markdown-rendered p { text-indent: 2em }` 的旧覆盖，否则手机端会把上面的修复盖掉。
- 纯长文（没有列表）仍保留两字缩进 + 两端对齐，这是主题的核心观感，不要动。
- `lp-paragraph-space` 开关仍可整体切到「段间留白」模式。

### 三、把阅读模式的引用样式搬进实时预览

- **根因**：实时预览此前完全没有 blockquote 对应样式。
- **修复**（`09.5`，约 2347 行）：`.cm-line.HyperMD-quote` 逐行画 2px 朱红侧线（连成一条）、段首 `::before` 挂一枚淡朱红「、文字用 `--lp-ink-soft`、`text-indent: 0`；`HyperMD-quote-2/3/4` 改灰线且不重复挂引号。
- **坑（重要）**：Obsidian 的 **callout 源码行同时带 `HyperMD-quote` 和 `HyperMD-callout`**。已在 `D:/obsidian/resources/obsidian.asar` 里核实（`line-HyperMD-callout hmd-callout line-HyperMD-quote ...`）。因此**四条引用规则全部**加了 `:not(.HyperMD-callout)`，否则编辑 callout 时会多出一层朱红引用框和引号。以后任何针对 `HyperMD-quote` 的新规则都要同样排除。

### 四、实时预览链接样式重做

- 之前只有内链一条点线，三种链接分不清。
- **修复**（`03 · 正文`，约 1008 行）：
  - 内链：蓝黑文字 + 安静**细实线**下划线；
  - 外链 / URL：**点线** + 右上角 `↗` 小箭头（光标所在行 `.cm-active` 刻意隐藏箭头，露出原始 Markdown 标记）；
  - 未创建笔记：灰色**虚线** + `--link-unresolved-color`。
- 顺手把 `--link-unresolved-color` 从过淡的 `--lp-ink-faint` 提到 `--lp-ink-mute`；明暗两套配色的对比度实测 5.85:1 / 7.20:1。
- `.cm-formatting` 标记统一退成淡灰，不抢链接色。

### 五、实时预览标签与阅读模式对齐

- **根因**：旧实现把框拆给 `begin`/`end` 两个 span 画、再用 `box-shadow` 补外侧细线，多段标签（`#小说/人物`）会断框，也和阅读模式的双框对不上。
- **修复**（`12`，约 2537 行）：所有 `.cm-hashtag` 段统一 `border-block: 2px`、`font-size: 0.74em`、`line-height: 1.5`；`begin` 补左边框、`end` 补右边框；右下细衬线改用 `end::after` 的**两层 `linear-gradient` 背景**（inline span 上的伪元素位置不可靠，别改回 `box-shadow`）。

### 六、着重号：源码模式和星号标记不再渲染半个点

- **根因**：旧选择器 `.cm-em` 把「源码模式的强调」和「同时带 `cm-em` 的 `*` 标记 span」一起选中了。
- **修复**（`12`，约 2585 行）：只在
  `.markdown-rendered em/i` 与 `.markdown-source-view.mod-cm6.is-live-preview .cm-em:not([class*="cm-formatting"])` 上画点；并显式给 `.cm-em[class*="cm-formatting"]`、`.mod-cm6:not(.is-live-preview) .cm-em` 复位 `background-image: none`。
- 仍然用 `radial-gradient` 背景圆点而不是 `text-emphasis`：后者在 Chrome 里会撑高行、点离字太远。

### 七、脚注

- 阅读模式：`.footnotes` 缩到 0.84em / `--lp-ink-mute`，`hr` 收成 3.6em 短细线，`li::marker` 与 `.footnote-ref` 改朱红，`footnote-backref` 用蓝黑，hover 态补下划线。
  **注意**：Obsidian 自己会在 `.footnotes` 里插一条 `<hr>`，别再加 `border-top`，否则出现两条线。
- 实时预览：正文引用 token `.cm-hmd-footnote .cm-underline` 做朱红小号上标；定义行 `.cm-line.HyperMD-footnote` 用 1px 灰侧线 + 0.9em 注释字号 + `text-indent: 0`；定义行内的编号再复位回 1em / baseline。
- 核心「脚注」侧栏 `.footnotes-view`：统一 `--footnote-id-color`、`--footnote-divider-color*`、输入背景等变量，不再退回默认 accent 色。

### 八、顺手修的既有问题

- `lp-no-grain`（关纸纹）此前会连 `lp-linen`（布纹）一起关掉。现在两者独立：`lp-no-grain.lp-linen` 只留布纹，`lp-no-grain:not(.lp-linen)` 才全关；顶栏/标签栏同理。
- 输入控件焦点态补齐 `email/password/number/date` 等类型，另有全局 `:focus-visible` 描边。
- `prefers-reduced-motion` 下关闭侧栏、标签页、建议项等过渡动画。
- 未创建笔记的链接颜色整体提亮一级（见第四节）。

### 验证结果（v1.0.35）

- `node .workbuddy/verify-theme.cjs`：11 项断言全 PASS，CSS 共 318 条规则完整解析，`:has()` 与 `:not(A + A)` 复杂选择器在当前 Chromium 可用。
- 明暗两套链接 / 批注 / 未建笔记文字对比度：8.35 / 5.81 / 5.85 / 8.30 / 6.07 / 7.20 : 1，全部 ≥ 4.5:1。
- 无头 Chromium 用模拟 DOM 验证，**没有**在真实 Obsidian 窗口内目视确认。

### 已知遗留 / 下一步建议

1. 阅读模式本轮只处理了标签、脚注、引用与段落缩进，**没有做全量审计**（用户平时不用）。若以后要精修阅读模式，需单独走一遍表格、callout、嵌入、代码块、打印样式。
2. 着重号走 `background-image` 圆点，跨软换行时会每行重复；模拟 DOM 复现不了 CM6 折行，需在真实长文里目视确认。
3. `.footnotes-view` 只统一了 CSS 变量，没逐元素精修；Obsidian 若改类名要复查。
4. `09.5` 里引用 / 标签 / 缩进依赖 `:has()` 和 `:not(兄弟选择器)`，要求较新的 Chromium；`manifest.json` 的 `minAppVersion` 是 1.6.0，若下游报「老版本不生效」优先考虑降级选择器而不是删功能。
5. `CHANGELOG.md`、`.workbuddy/verify-theme.cjs` 是给接手者看的辅助文件，不参与主题渲染；Obsidian 只读取 `theme.css` 和 `manifest.json`。

---

## v1.0.34 及以前

本文件从 v1.0.35 开始记录，此前改动没有单独留档；历史上下文见 `.workbuddy/memory/`。

