# 前端代码规范（作品集网站）

本文件是这个项目的硬性规则。规则和我的某条指令冲突时，先指出冲突再动手，不要默默选一边。

代码质量和页面效果同样重要。

## 0. 项目信息

- 技术栈：Astro 7（静态输出）+ TypeScript strict + MDX。没有客户端框架，交互用 `.astro` 文件里的 `<script>` 写原生 TS。
- 样式方案：原生 CSS。全局变量在 `src/styles/tokens.css`，组件样式写在各自 `.astro` 文件的 `<style>` 里（Astro 默认按组件隔离）。没有 Tailwind，也不要引入。
- 内容：项目内容在 `src/content/projects/<id>.mdx`，字段规则在 `src/content.config.ts` 和 `scripts/validate-content.ts`。个人信息在 `src/data/profile.ts` 和 `src/data/site.ts`。
- 图片：放在 `src/assets/projects/<id>/`，由 Astro 处理。
- 页面语言是英文（`<html lang="en">`），只有浅色模式。
- 部署：推送到 `main` 会自动发布到线上 https://yuanqianayla.com/ 。
- 主要目标设备：手机和桌面都要可用。
- 文件位置对照表见 `README.md` 的 "Where things live"；设计决定见 `docs/PORTFOLIO_WEBSITE_PLAN.md`，技术决定见 `docs/TECHNICAL_IMPLEMENTATION_PLAN.md`。

命令：

- `npm run dev`：本地开发，http://localhost:4321/
- `npm run ci`：类型检查、内容校验、格式检查、构建、测试，一次跑完。部分测试读取 `dist`，所以要跑完整的 `ci`，不要单独跑 `npm test`。
- `npm run visual:baseline` 和 `npm run visual`：截图对比。改界面之前拍基线，改完之后比较，列出外观有变化的页面和宽度。第一次用先跑 `npm run visual:install`。说明见 `README.md` 的 "Visual check"。
- 格式化只针对改过的文件：`npx prettier --write <文件>`。不要跑 `npm run format`，它会改动整个仓库。

## 1. 工作方式

- 改之前先读相关的现有代码，沿用已有的命名和文件结构。
- 只改任务需要的部分。功能任务里不顺手重构；重构单独做，单独提交。
- 修 bug 要改根源。不要在原规则后面追加一条覆盖规则来盖住问题。
- 不为了让报错消失而删功能、删校验、注释掉代码、放宽类型或跳过检查。这包括 `content.config.ts` 的字段规则、`validate-content.ts` 和 `tests/` 里的测试。
- 不改写页面上的文案。coursework 类型的项目是原文照录，一个字都不改；其他文案需要调整时先问我。
- 新增依赖、新增断点、新增 `tokens.css` 变量之前，先问我。
- 同一个组件已经被打过两次补丁还有问题时，停下来说明情况，提议重写这个组件的样式，不要打第三个补丁。
- 需求不明确且猜错代价大时先问；小细节自己决定，并在汇报里写明。
- 不推送到 `main`，除非我明确要求。推送到 `main` 就是发布上线。

## 2. 响应式

### 2.1 方向：mobile-first，只用 `min-width`

- 不带 media query 的样式就是手机样式（最窄屏幕）。
- 更宽的屏幕用 `@media (min-width: …)` 逐级增加样式。
- 不用 `max-width` media query 组织布局。
- 唯一例外：某条样式只该在一个区间生效时，用范围写法并加注释说明原因：`@media (38rem <= width < 60rem)`。
- 一个文件里的 media query 集中放在该文件样式的末尾，从小到大排列。同一个断点在一个 `<style>` 块里只写一次。
- 即使我只描述了桌面版的样子，也按 mobile-first 实现：手机版默认单列堆叠，桌面布局放进 `min-width`。

### 2.2 断点

单位用 `rem`。只使用下面三个，不新增、不写临时数值：

| 数值  | 默认约等于 | 从这个宽度起                                 |
| ----- | ---------- | -------------------------------------------- |
| 38rem | 608px      | 首页、导航和详情页离开手机样式               |
| 60rem | 960px      | 首页两栏间距变宽；详情页头部和章节的内容并排 |
| 74rem | 1184px     | PDF 详情页左侧出现章节导航                   |

这三个值来自设计文档里写明的布局切换点，按内容而不是按设备型号定的。

某个布局在断点之间出问题时，改成流式布局（`flex-wrap`、grid 的 `auto-fit`/`minmax`、`clamp()`）或 container query，不要加断点。

### 2.3 Container query

组件要适应的是自己所在容器的宽度时，用 container query，不用 viewport media query。典型情况：`IdentityRail`（侧栏可收窄）、`ProjectCard`（卡片在两列网格和横向滚动条里宽度不同）。

- 方向和 2.1 一致：默认样式是最窄的容器，用 `@container (min-width: …)` 往上加。
- 阈值是组件自己的，不受 2.2 的断点表限制，用 `rem`。
- 每个阈值旁写一句注释，说明从这个宽度起什么能放下了。

### 2.4 流式尺寸

- 容器不写固定 `width`。用 `max-width` + `width: 100%`，或交给 flex/grid。页面级宽度用 `tokens.css` 里已有的 `--content-max`、`--home-max`、`--reading-width`、`--page-gutter`。
- 有文字的容器不写固定 `height`，用 `min-height`。
- 全屏高度用 `100svh`。
- 图片和视频已有全局的 `max-width: 100%`，不用重复写。
- 从 320px 起，任何宽度下页面都不能横向溢出；`body` 的 `min-width: 20rem` 是有意的下限。不用 `overflow-x: hidden` 掩盖溢出，找到溢出的元素修掉。有意做成横向滚动的区域（首页 Others 一行、PDF 页的表格）自己带 `overflow-x: auto`。
- 检查溢出：在浏览器控制台比较 `document.documentElement.scrollWidth` 和 `clientWidth`，不只靠肉眼。滚动条占宽度的电脑（Windows、Linux、接了鼠标的 Mac）也要算在内：`100vw` 包含滚动条，比页面宽，量页面宽度不要用它。

### 2.5 触屏与悬停

- 可点击元素最小 2.75rem × 2.75rem（44px），参照 `.text-link` 的 `min-height: 2.75rem`。
- `:hover` 效果放进 `@media (hover: hover)`。
- 功能和信息不能只靠 hover 才能触达。
- 不用 user agent 判断设备。

## 3. 布局

- 布局用 flexbox 和 grid。间距用 `gap`，不要给子元素加 margin 再对最后一个取消。
- 不用 `position: absolute`、负 margin、`transform` 偏移来摆放常规内容。绝对定位只用于真正的叠加层（角标、弹层、装饰、`[data-grain]` 的纹理层）。
- 负 margin 只允许四种，旁边都要有注释说明原因：抵消为了让点击区域达到 2.75rem 而多出来的高度或宽度，免得撑大所在的那一行；大字号文字的视觉对齐，用 `em`；在间距统一的一组内容里，把相邻的两项收紧一点（比如标题和它下面的来源说明）；抵消图片自带的透明边。`.visually-hidden` 里的 `-1px` 是通用写法，不算。
- 不写凑出来的数字。数值必须来自 `tokens.css`，或在旁边用注释说明由来（例如 "the 2x2 image has ~0.45rem of transparent space on its left"）。
- `z-index`：跨组件的层级只用 `tokens.css` 里的变量，不写裸数字。组件内部的局部叠放可以在 `isolation: isolate` 的容器里用 `1` 和 `-1`。

## 4. CSS 组织

### 4.1 样式写在哪里

- 组件的样式写在该组件 `.astro` 文件的 `<style>` 里。
- 多个组件共用的类放 `src/styles/utilities.css`，新增之前先看里面有没有（`.eyebrow`、`.text-link`、`.visually-hidden`、`[data-grain]`）。
- 全局样式只用于两处：`src/styles/` 下的基础文件，以及 PDF 详情页给 MDX 正文写的样式。后者在 `src/styles/pdf/`：`shared.css` 是三个 PDF 页共用的，`phagex.css`、`tutela.css`、`echobloom.css` 各管一个项目。每条规则都必须以 `.pdf-case`、`.pdf-` 开头的类或项目前缀类（`.phagex-`、`.tutela-`、`.eb-`）起头，不能出现会影响其他页面的裸选择器。
- 这四个文件由 `src/pages/project/[id].astro` 按 shared、phagex、tutela、echobloom 的顺序引入，放在组件 import 之后。引入顺序决定同优先级的规则谁生效：不要给这些 import 排序，新增的组件 import 加在这四行上面。
- 项目里没有 `is:global`，不要新增。
- 行内 `style` 只用来传 CSS 变量给某个类使用，或传来自数据的值。现有用法：MDX 里的 `style="--split: …"`、`--r`、`--cols`，以及 `ProjectHero` 的 `--fact-count`。不用行内 `style` 写普通的声明（`style="margin-top: 2rem"` 这类）。

### 4.2 设计变量

界面用的颜色、字号、间距、圆角、层级、时长都在 `src/styles/tokens.css`。

- 界面样式不写十六进制色值，引用 `--color-*`。间距引用 `--space-*`，字号引用 `--text-*`，过渡引用 `--duration-*` 和 `--ease-out`。
- 只在一个组件里用的颜色不进 `tokens.css`：在该组件的根元素上定义成组件自己的变量，规则里引用变量，不直接写色值。
- 组件专属、只用一次的流式字号（`clamp()` 配 `cqi` 或 `vw` 这类）直接写在组件里；跨组件共用的字号才进 `tokens.css`。
- 需要的值不存在时，先看有没有接近的可用；确实没有再问我要不要加。
- PDF 详情页的颜色取自各项目的原始 PDF，和界面颜色无关。它们同样要定义成变量：共用色是 `.pdf-case` 上的 `--pdf-*`（`.pdf-case` 外面也要用的两个例外，定义在外层的 `.pdf-page` 上：页面白底 `--pdf-paper`，头部和 `.pdf-body` 要用；章节标题色 `--pdf-heading`，左侧章节导航的短线要用，各项目自己的值写在 `.pdf-page--<id>` 上），项目专属色定义在该项目的作用域上（如 `--phagex-*`），规则里引用变量，不直接写色值。从 PDF 取来的颜色用作文字时对比度不够 4.5:1 的，要调深。
- 没有深色模式，不要加 `prefers-color-scheme` 规则。

### 4.3 单位

- 字号用 `rem`；需要随屏幕缩放时用 `clamp(最小, 首选, 最大)`，随容器缩放时首选值用 `cqi`。
- 间距用 `--space-*`，没有合适的才写 `rem`。尺寸和距离不用 `px`。
- 线条和焦点框的粗细（`border`、`outline`）、焦点框的偏移（`outline-offset`）可以用 `px`：这类值不该跟着字号放大。`1px` 的边线用 `--line`、`--line-strong`。用 `border` 画出来的形状（比如小三角）算尺寸，不算线条。用 `height`、`width` 或 `box-shadow` 画出来的细线，以及 `blur()` 的半径，和线条一样可以用 `px`。
- media query 和 container query 都用 `rem`。
- 行高用无单位数值。
- 相对于当前字号的微调（字距、图标与文字的间隙）用 `em`。

### 4.4 选择器与优先级

- 用 class，不用 ID 选择器写样式。嵌套不超过 3 层。
- 命名沿用现有风格：小写加连字符，组件名做前缀（`.project-card`、`.identity-rail`），变体用 `--`（`.media-figure--wide`）。
- 禁止 `!important`。觉得需要它时，说明是哪条规则在冲突，去改那条。唯一的例外是 `global.css` 里 `prefers-reduced-motion` 的全局重置。
- 同一个选择器在同一断点下只出现一次。要改就改原来那条，不在文件后面再写一遍。
- 删掉不再使用的样式。不留注释掉的旧代码。

## 5. HTML 与无障碍

- 用语义元素：`header` `nav` `main` `section` `article` `footer`，不全用 `div`。
- 每页一个 `h1`，标题层级不跳级，不为了字号选标题级别。PDF 详情页的层级固定：章节是 `h2`，带竖线或箭头的小标题是 `h3`，更小的标签是 `h4`。
- 跳转用 `<a href>`，触发动作用 `<button>`。不给 `div` 加点击事件充当按钮。
- 站内链接用 `src/utils/url.ts` 的 `withBase()`，路径以 `/` 结尾（`trailingSlash: "always"`）。
- 图片都有 `alt`，内容与图片一致；纯装饰图写 `alt=""`。项目封面的替代文字在 frontmatter 的 `coverAlt`。
- 表单控件都有关联的 `<label>`。
- 键盘能操作所有交互元素。不覆盖全局的 `:focus-visible` 样式，除非换成同样清晰的替代样式。
- 当前状态（当前导航项、当前章节）不能只靠颜色表达。
- 正文文字对比度至少 4.5:1。
- 动效：`global.css` 已经在 `prefers-reduced-motion: reduce` 下关掉所有 CSS 动画和过渡，CSS 动效不用逐条处理。由 JS 驱动的动效（滚动、循环动画、自动播放）必须自己用 `matchMedia("(prefers-reduced-motion: reduce)")` 判断，写法参照 `AylaLoop.astro` 和 `ChapterRail.astro`。关掉动效后内容必须仍然完整。
- 视频不自动播放声音。YouTube 视频走 `heroVideo` 字段和 `VideoProject` 组件，点击 Play 之后才加载。

## 6. JavaScript

- CSS 能做的不用 JS 做（布局、显隐、响应式切换、简单动画）。
- 脚本写在所属组件的 `<script>` 里，用原生 TS。不引入 React、Vue、Alpine 等客户端框架，不加 `client:*` 指令。
- 不在 JS 里判断屏幕宽度。确实需要时用 `matchMedia`，数值与 2.2 一致。
- 用 `const`/`let`，不用 `var`。
- 没有 JS 时页面内容和导航仍然可用；JS 只做增强。
- 密钥、token 不写进代码和仓库。
- 提交前删掉调试用的 `console.log`。
- 新建工具函数或组件之前，先搜 `src/utils/` 和 `src/components/` 里是否已有同样功能的。

## 7. 文件与命名

- 沿用现有目录：全站共用的组件在 `src/components/layout/`，只给首页用的在 `src/components/home/`，详情页组件在 `src/components/project/`，布局在 `src/layouts/`，工具函数在 `src/utils/`，数据在 `src/data/`。
- 组件文件用 PascalCase（`ProjectHero.astro`），工具和数据文件用 kebab-case（`dev-image-version.ts`）。项目 MDX 的文件名就是它的 URL，改名等于改链接，先问我。
- 一个组件一个文件，一个文件只负责一件事。文件超过约 300 行时提议拆分（项目内容的 MDX 不算）。
- 不创建 `final`、`new`、`v2`、`copy`、`backup` 这类名字的文件。要替换就直接替换，旧版本留在 git 历史里。
- 本文件是 `CLAUDE.md`，规则只在这里维护，不另存副本。
- 草稿、截图、临时脚本、日志放 `tmp/`（已被 git 忽略），不放进 `src/` 和 `public/`。
- 提交信息沿用仓库现有风格：一句英文，说清这次改动做了什么（如 "Move the collapse control into the profile rail and simplify its icon"）。一个提交只做一件事。

## 8. 图片与性能

- 图片放 `src/assets/projects/<id>/`，在 MDX 或组件里 `import` 后交给 `ProjectImage`、`MediaFigure` 或 `astro:assets` 的 `<Image>`。Astro 会生成 WebP、响应式尺寸和 `width`/`height`，不要手写 `<img>` 和 `srcset`。
- `public/` 只放不需要处理的文件（`og.jpg`、favicon、`robots.txt`、字体）。项目图片不放 `public/`。
- 替换图片时用同名文件覆盖原路径，不新增一个改名的副本。
- 优先用 webp 或 jpg，不用内嵌照片的大 SVG。源 PDF 和其他大体积原始文件不进仓库。
- 首屏的主图用 `loading="eager"`，其余用 `loading="lazy"`。
- 字体已自托管并带 `font-display: swap`（Geist、Figtree 可变字体）。不新增字体和字重文件。
- 不为一个小功能引入库。

## 9. 这些情况必须先停下来问

- 要违反本文件任何一条规则才能完成任务
- 要安装新依赖或升级主要版本
- 要改动 `astro.config.mjs`、`tsconfig.json`、`package.json` 的 scripts、`.github/workflows/`、`src/services/image-service.ts`
- 要改动 `content.config.ts` 的字段结构，或放宽 `validate-content.ts` 和测试
- 要新增 `tokens.css` 变量，或改动已有变量的值
- 要删除文件、图片或大段代码。删图片前先全仓搜索引用
- 要推送到 `main`、合并到 `main`，或做任何会触发部署的操作
- 重构时发现某处无法在不改变外观的前提下改对

## 10. 完成前自检

每次改动界面后，逐项确认，再汇报：

1. `npm run ci` 通过。
2. 在浏览器里看过改动涉及的页面，宽度覆盖 360、600、620、768、950、970、1180、1200、1440（三个断点的两侧都在里面）。改了共用组件或 PDF 页的共用规则时，PhageX、Tutela、EchoBloom 三个 PDF 页都要看。这一项和下一项用截图对比工具来跑（改动前 `npm run visual:baseline`，改动后 `npm run visual`）；它覆盖不到的交互状态仍要在浏览器里手动看。
3. 每个宽度下 `document.documentElement.scrollWidth` 不大于 `clientWidth`。
4. 没有新增：`max-width` media query、`!important`、写死的色值、表外的断点、`is:global`、写普通声明的行内 `style`。
5. 没有重复的选择器，没有留下注释掉的旧代码和调试输出。
6. 键盘 Tab 能走完新增或改动的交互元素，焦点可见。
7. 系统开启"减少动态效果"时，改动涉及的动效停止，内容完整。
8. `git status` 里只有任务范围内的文件。

没有实际运行或查看过的项，如实写"未验证"，不要写成已通过。

## 11. 汇报格式

完成后用几句话说明：

- 改了哪些文件，各做了什么
- 自己做的决定和理由
- 未验证的部分，以及需要我确认的问题
- 这次改动让 `README.md` 或 `docs/` 里的哪段描述过时了（只指出，等我确认后再更新）
