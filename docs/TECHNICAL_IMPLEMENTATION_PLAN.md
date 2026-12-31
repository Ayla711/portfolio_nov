# Yuanqian (Ayla) Liu 个人作品集网站技术实现规划

> 版本：V2.0 · 更新于 2026-12-31  
> 文档状态：网站已部署于 https://yuanqianayla.com/，推送到 `main` 后自动发布。  
> 设计依据：[PORTFOLIO_WEBSITE_PLAN.md](PORTFOLIO_WEBSITE_PLAN.md)  
> 核心要求：易维护、项目可替换、结构清晰、适合 GitHub 管理与静态发布。

## 1. 版本边界与优先级

（这是 2026-11 的记录，不代表现状；现在的做法从第 2 节开始。）

本版记录本地已实现的 V2 首页，取代旧的“前两个完整案例 + 其余紧凑项目”布局。
本地实现不等于已上线；Others 的两项既往课程作业保留首页卡片与现有 Overview，其后改为原 PDF 正文展示，不再改写为研究项目叙事。第三项 Where Is My Body?（2023）使用同站极简视频详情，不设 Overview 或案例章节。Education 已按 2026-11-02 的要求退出首页和导航。
Phase A–E.1 文件只记录历史，不作为 V2 已验收的证据。

| 部分       | 本地实现                                                             | 尚待处理             |
| ---------- | -------------------------------------------------------------------- | -------------------- |
| 左侧身份栏 | 圆形 headshot + 精确姓名 `Yuanqian(Ayla) Liu`，移除巨型职业标题      | 最终视觉确认         |
| 右侧介绍   | About Me 成为第一节，不重复照片                                      | 文案可继续维护       |
| 项目区     | 统一两列卡片，窄屏单列；五个项目保留                                 | 新内容加入后复核     |
| 主导航     | 顶部 About Me / Projects / Others 三项，首页与详情共享；旧锚点兼容   | 发布前完整无障碍复核 |
| Others     | 两项课程作业、定格动画与末尾的 LingGou 共用卡片和 projects 内容集合  | 新视频内容专项复核   |
| 项目详情   | 原五个案例与 PhageX 视频保留，作业为 Overview + 原文，动画为极简视频 | 新视频详情专项复核   |
| 部署       | `site: "https://yuanqianayla.com"`，已移除 `base`，根路径部署        | 已部署至独立域名     |

### 1.1 已落地与未执行事项

- `BaseLayout` 通过共享 `SiteNavigation` 提供 About Me、Projects、Others 三个首页栏目入口。
- `IdentityRail` 使用用户指定的 headshot 圆形头像，显示完整姓名及 Resume / LinkedIn / Email；姓名旁不再显示猫咪标识，原标识文件改由 `BaseLayout` 用作全站 favicon。
- `AboutPanel` 移至项目区前，照片只在身份栏出现。
- 介绍区移除可见的 About Me 标题，保留 `h2.visually-hidden`、`#about-me`、旧 `#about` 以及顶部导航；正文仍为两个段落。
- `ProjectSummary` 已改为单图卡片；首页不再加载旧的预览播放器。
- Schema 和验证器已解除位置与展示类型强绑定，项目模板同步简化。
- `homeSection` 与 `caseStudyType` 按首页分区和设计 / 研究 / 课程作业 / 视频语义复用同一内容集合、卡片和详情路由；原五份 MDX 默认行为保持不变。
- 未删除旧兼容字段、图片或案例正文，未合并 GitHub 工作流。
- 未注册域名、未推送、未部署。

Education 章节、对应导航入口及其空数据和专用类型已移除；不再要求补充教育数据。
Others 的两项课程作业忠实展示用户提供的既往作业 PDF，不新增发表记录、用户测试或验证声明；保留原文论点不代表独立确认其正确性，也不表示本次验证或正式发布已完成。

## 2. 保留的技术基础

继续沿用已有 Astro 静态网站，不更换框架，不增加后台。

- Astro + TypeScript：静态页面及类型检查。
- Build-time Content Collections：项目读取、状态和字段验证。
- `@astrojs/mdx`：项目正文与共享案例组件。
- Astro Assets：本地图片验证、响应式尺寸与优化。
- `@astrojs/sitemap`：构建时生成 Sitemap。
- CSS Variables + Scoped CSS：统一视觉变量与局部样式。
- 必要时使用少量原生 JavaScript，不引入 SPA 生命周期。
- npm 锁文件、GitHub Actions、GitHub Pages：可复现检查与发布。

不增加 React、CMS、数据库、登录、搜索、筛选或全站状态管理。
静态内容与普通锚点导航无需额外框架。

## 3. 页面结构与导航

### 3.1 路由保持两层

- 首页：`/`，包括身份栏和 About Me、Projects、Others 三个内容章节。
- 详情：`/project/[id]/`，按已发布项目生成。
- 404：基础错误页，不算新增内容层级。
- 不建立独立的 About、Others 页面；Education 已移除，不另建替代页面。
- 当前项目文件名继续作为稳定 ID，不因改显示名称而改 URL。

### 3.2 当前首页结构

顶部主导航经 `BaseLayout` 渲染，独立于侧栏，详情页也共享同样的三个入口。
导航下方为左侧身份栏与右侧主内容区；右侧按以下顺序排列：

1. About Me
2. Selected Projects
3. Others
4. 页脚

“项目两列”指右侧 Projects 的网格每行并排两个项目；Others 是一行横向滚动的胶片。两者的卡片都是 `ProjectCard`。
不能误实现为每个项目各自使用“左文字、右图片”的旧式双栏。
靠前的项目排在首行，但不独占整行或保留超大摘要。

### 3.3 导航与旧链接兼容

以下锚点与兼容入口已写入页面：

| 顶部标签 | 目标锚点    | 旧入口兼容                     |
| -------- | ----------- | ------------------------------ |
| About Me | `#about-me` | 旧 `#about` 仍定位到同一介绍区 |
| Projects | `#projects` | 旧 `#work` 仍定位到项目区      |
| Others   | `#others`   | 新增                           |

旧 ID 以同一区域顶部的 `anchor-alias` 保留，不增加路由或跳转脚本。
详情页三导航经 `withBase()` 指向对应的首页锚点；返回链接按项目 `homeSection` 指向首页 `#projects` 或 `#others`，不写成详情页内的本地锚点。
顶栏已使用 sticky，全局 `scroll-padding-top` 为锚点预留顶栏空间。
导航脚本只标出当前章节（`aria-current` 和下划线），并在页面滚动后给顶栏加底色；基本链接不依赖 JavaScript。
Others 链接指向两项课程作业、Tutela、LingGou EduBot 与定格动画卡片所在章节，不再显示旧的 Draft section 提示。将来若全部 Others 项目被隐藏，仍保留明确空状态与章节目标。导航不再产生 `#education` 链接。

### 3.4 响应式与阅读顺序

页面按 mobile-first 写：不带 media query 的样式就是手机样式，更宽的屏幕用 `min-width` 逐级增加，不用 `max-width` 组织布局。

按窗口宽度切换的断点只有三个，单位用 `rem`，跟着访客的字号设置走：

| 断点  | 默认约等于 | 从这个宽度起                                                       |
| ----- | ---------- | ------------------------------------------------------------------ |
| 38rem | 608px      | 首页、导航和详情页离开手机样式                                     |
| 60rem | 960px      | 首页两栏间距变宽，收起按钮移到照片旁边；详情页头部和章节的内容并排 |
| 74rem | 1184px     | PDF 详情页左侧出现章节导航                                         |

组件要适应的是自己所在栏的宽度时，用 container query，也尽量从窄到宽写，每个阈值旁有注释说明从这里起什么放得下：

- 首页侧栏 `.identity-rail`：可以收起，所以里面的姓名、学历和链接按侧栏宽度变化。
- 首页内容栏 `.content-stream`：项目网格 32rem 起两列；Others 一行 32rem 起同时显示两张、51rem 起三张；页脚 38rem 起左右排。
- 首页卡片 `.project-card`：在网格和横向滚动行里宽度不同，文字按卡片宽度变化。
- PDF 详情页正文 `.pdf-case`：32.4rem 起一行两张卡片，50.4rem 起左右分栏。

首页在任何宽度都是左侧身份栏 + 右侧主内容，身份栏可以收起。主内容的顺序是 About Me、Projects、Others、页脚。
卡片 DOM 顺序遵循排序后的逐行顺序，不做会改变阅读顺序的瀑布流。
导航使用可换行 Flex。侧栏在任何宽度都 sticky，只有窗口高度不超过 38rem 时回到正常文档流。
悬停样式放在 `@media (hover: hover)` 里，触屏点按后不会残留；键盘焦点的样式单独写。
遮挡、放大文字和横向溢出要在浏览器里实际看过才算通过；横向溢出可以用截图对比工具查。

## 4. 真实目录与文件职责

下列是已有主要目录，不为匹配旧规划创建空目录：

```text
portfolio/
├── .github/workflows/       # ci.yml、deploy.yml
├── docs/                    # 设计规划与本文件
├── public/                  # 不经处理的文件：favicon、og.jpg、字体许可证、robots.txt
├── scripts/                 # validate-content.ts
├── src/
│   ├── assets/              # 字体、纹理与小图形
│   │   └── projects/        # 每个项目一个图片目录；头像与签名在 profile/
│   ├── components/
│   │   ├── home/            # 只给首页用的组件
│   │   ├── layout/          # 全站共用：SiteNavigation、ArrowUpRight
│   │   └── project/         # 详情页组件
│   ├── content/projects/    # 每个项目一个 MDX
│   ├── content.config.ts    # Collection 与 Schema
│   ├── data/                # site.ts、profile.ts、ayla-loop.ts（名字动画的图形）
│   ├── layouts/             # BaseLayout、ProjectLayout
│   ├── pages/               # 首页、404、project/[id].astro
│   ├── plugins/             # 避免章节与标题的 id 重复
│   ├── services/            # 本地开发图片服务
│   ├── styles/              # tokens、global、typography、utilities
│   │   └── pdf/             # PDF 详情页：shared.css 与每个项目一个文件
│   └── utils/               # URL、图片版本、个人图标、名字动画的时间轴
├── templates/project.mdx
├── tests/                   # 内容校验与构建产物测试
│   └── visual/              # 截图对比
├── astro.config.mjs
├── playwright.config.ts     # 截图对比的配置
├── package.json
├── package-lock.json
└── README.md
```

当前简历是 `siteData.resumeUrl` 中的外部链接，不要求创建 `public/files/`。
独立域名已启用。Pages 通过 GitHub Actions 部署，域名由 Pages 设置与 DNS 决定，仓库里不需要 `CNAME` 文件。
`node_modules/`、`dist/`、`.astro/` 为依赖或生成内容，继续由 Git 忽略。
不删除锁文件、现有测试或图片处理工具来换取表面上的文件数减少。

## 5. 项目内容模型

### 5.1 稳定字段与状态

一个 MDX 是一个项目的内容入口；不要再建立第二份首页项目清单。

| 字段                                        | 职责                                                                                                                          |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `title`、`summary`                          | 名称与简短产品定义；卡片直接使用                                                                                              |
| `year`、`role`、`team`、`duration`          | 项目事实；不是每项都必须在卡片显示                                                                                            |
| `platforms`、`capabilities`、`technologies` | 平台、能力、工具信息                                                                                                          |
| `cover`、`coverAlt`                         | 卡片图片及准确替代文字                                                                                                        |
| `status`                                    | `draft` / `published` / `archived`                                                                                            |
| `featuredOrder`                             | 可选首页排序值，不显示为作品编号                                                                                              |
| `homeSection`                               | `projects` / `others`，默认 `projects`，决定首页分区及详情返回位置                                                            |
| `caseStudyType`                             | `design` / `research` / `coursework` / `video` / `pdf`，默认 `design`，决定详情章节契约与元信息标签；`pdf` 见设计规划 7.1–7.2 |
| `detailPage`                                | 是否生成详情页                                                                                                                |
| `externalUrl`                               | 卡片改为打开的外部链接；只能和 `detailPage: false` 一起用                                                                     |
| `heroCover`                                 | 可选，只用于详情页头部的图片；卡片仍用 `cover`                                                                                |
| `pdfPage`                                   | `pdf` 类型必填：`rail` 是左侧章节导航的站点（必填），`tagline`、`facts`、`hideHeroMedia` 可选                                 |
| `heroVideo`                                 | 详情页 YouTube 视频，和首页媒体独立；`video` 类型必填，其他类型可选                                                           |

首页读取：`status === "published"` 且存在 `featuredOrder`，按 `homeSection` 分到 Projects / Others 后各自按排序值升序排列。排序值仍在所有项目间全局唯一，不因分区而允许重复。
详情读取：`status === "published"` 且 `detailPage === true`。
移除 `featuredOrder` 只退出首页，不自动删除公开详情页。
设为 draft 或 archived 时，同时移除首页排序；这样的项目不生成页面。
草稿或归档仍可保留 `detailPage: true` 作为日后恢复意图。
`homeSection` 与 `caseStudyType` 独立：详情类型不隐式决定分区。Selected Projects 顺序为 The Reader’s Atlas、PhageX、EchoBloom、The Reading Pensieve；Others 的顺序见 6.2。PhageX、EchoBloom、Tutela 使用 `pdf`，两项作业使用 `coursework`，定格动画使用 `video`。The Reader’s Atlas、The Reading Pensieve 和 LingGou EduBot 设置 `detailPage: false` 与 `externalUrl`，没有站内详情页。`design` 和 `research` 模式仍可用，当前没有已发布的详情页使用它们。

### 5.2 当前卡片内容

卡片直接复用基础字段，不新增重复的 cardTitle / cardSummary：

- 一张 `cover` 横图与准确的 `coverAlt`。
- `title`、`year`、`summary`；个人 `role` 只在 Selected Projects 显示。
- 有详情时显示 View project；有 `externalUrl` 时，Google Drive 链接显示 View PDF，其他显示 Visit site，并在新标签打开。整张卡片为一个明确命名的链接。
- 两者都没有时使用非链接容器，不生成假入口。
- Others 的卡片在胶片边框上显示编号和年份。

首页不渲染 Challenge / My contribution / Outcome、四格事实表、第二张图或视频。
详情正文和媒体保留；卡片正文不靠 Hover 才出现，也不自动截断摘要。
标题使用 h3，Selected Projects 与 Others 章节使用 h2，姓名使用 h1；两个分区共用相同的 16:9 封面、标题、入口提示和摘要布局。`capabilities` 不在卡片上显示，只出现在 `coursework`、`design` 和 `research` 详情页的头部。

### 5.3 已完成的旧字段兼容迁移

（这是 2026-11 的记录，不代表现状。下面提到的旧字段和 `ProjectPreview` 都已于 2026-12-07 删除。）

`presentation`、`home`、`homeSecondary` 仍为可选历史字段。
填写时仍检查合法类型与结构，但不再是首页必填项，也不决定卡片面积。
验证器已取消第一项 hero、第二项 standard、其余 compact 及唯一 hero 的要求。

当前可直接改变 `featuredOrder` 排序，不必同步改 `presentation`。
项目模板已同步；新增项目不再需要旧式双图完整摘要。
既有 MDX 的历史字段尚未删除，图片与正文也保留，后续清理需独立确认。

`homeSecondary` 图片仍可能被详情引用，不能只因首页不用就删除。
`previewPoster` / `previewVideo` 继续保留兼容校验，首页卡片不读取或播放它们。
旧 `ProjectPreview` 源文件暂留，但当前首页不导入；它和详情 `heroVideo` 相互独立。

### 5.4 保留内容质量保护

继续保留以下验证，不因首页变简单而取消：

- 必填字段、有效年份、合法 status、非空标题和摘要；capabilities 仍要求 3–5 项。
- 图片使用 Schema 的 `image()` 验证，替代文字非空。
- 排序在 Projects / Others 间全局不得重复；非 published 项目不进入任何首页网格。
- published 且没有首页入口、详情和 `externalUrl` 的不可达状态报错。
- YouTube provider、11 位视频 ID 与无障碍 title 校验。
- `externalUrl` 不能和 `detailPage: true` 同时设置。
- design / research 详情正文须具备五类章节和对应锚点；research 可使用独立可见章节名称，不要求捏造设计原型。
- coursework 详情不套用五章节要求，改为必须有 `CaseSection` Overview（`id="overview"`）和 `CourseworkContent`（`id="original"`）；原文标题与段落不强拆为设计章节。
- pdf 详情不套用五章节要求，改为 `pdfPage.rail` 至少一项，每一项的 `id` 都要在正文中有对应的 `<section id>`。
- video 类型必须有通过 provider、视频 ID 与 title 校验的 `heroVideo`，不要求 MDX 正文或章节，有正文时显示在标题下方；视频页不渲染 Overview 和案例章节导航。

`src/content.config.ts` 负责字段和条件校验；
`scripts/validate-content.ts` 负责重复 ID 与顺序、可达性、章节和视频字段检查。
脚本已导出 `validateProjectRecords()` 供测试传入记录，导入时不自动读取工作区。
两者分工互补，新测试覆盖不同项目数量和重排序，不建设新的大型通用内容框架。

## 6. 个人资料与 Others

### 6.1 统一身份信息

`profile.ts` 集中维护姓名、介绍、学历和照片。
当前姓名为 `Yuanqian (Ayla) Liu`，身份栏、首页标题、详情页标题与详情页顶部统一读取；`about.preferredName`（Ayla）用于问候语和收起后的侧栏。

介绍区依次读取 `about.greeting` 与 `about.preferredName`、`statement` 与 `focus`、`availability`，显示为问候语、一句专长和跳到页脚的 Open to Work 链接。学历读取 `about.field` 与 `about.program`，显示在侧栏。
`AboutPanel` 保留 `aria-labelledby="about-title"` 和仅供屏幕阅读器读取的 `h2#about-title`，没有可见标题不影响章节语义或导航目标。

当前照片为 `src/assets/projects/profile/headshot.png`，由 `profile.ts` 导入后通过 `profileData.about.portrait` 提供给侧栏。
容器采用 1:1 比例与 `border-radius: 50%`，图片居中 `object-fit: cover`，无需新增圆形裁切文件或复制资产。
`portraitAlt` 与 `portraitPosition` 在同一数据对象维护，无照片时使用姓名缩写降级。侧栏的尺寸和各宽度下的样子见设计规划 3.2。

`site.ts` 集中保存 Email、LinkedIn、GitHub、Resume、页脚时区与状态句、SEO 文案和分享图路径。
侧栏辅助入口顺序为 Resume / LinkedIn / GitHub / Email；外部链接不经过 `withBase()`。
顶部只有 About Me、Projects、Others 三个主栏目，不混入其他目录。

### 6.2 Others：共用项目集合

Others 读取同一 Astro `projects` 集合中 `homeSection: others` 的已发布首页项目，复用 `ProjectCard` 和 `/project/[id]/`。

| MDX 文件                                              | 名称                           | year | featuredOrder | 类型                                        |
| ----------------------------------------------------- | ------------------------------ | ---- | ------------- | ------------------------------------------- |
| `src/content/projects/evolution-of-commemoration.mdx` | The Evolution of Commemoration | 2026 | 50            | `caseStudyType: coursework`                 |
| `src/content/projects/tutela.mdx`                     | Tutela                         | 2025 | 60            | `caseStudyType: pdf`                        |
| `src/content/projects/following-to-discovery.mdx`     | From Following to Discovery    | 2025 | 70            | `caseStudyType: coursework`                 |
| `src/content/projects/linggou-edubot.mdx`             | LingGou EduBot                 | 2024 | 80            | `detailPage: false`，`externalUrl` 指向 PDF |
| `src/content/projects/where-is-my-body.mdx`           | Where Is My Body?              | 2023 | 90            | `caseStudyType: video`                      |

五项都设置 `homeSection: others`。全部隐藏时保留中性空状态。

两项 coursework 详情保留现有 Overview；其后通过 `CourseworkContent.astro` 以居中单栏展示原作业完整题目、标题、段落、原图及参考文献。页面章节导航仅保留 Overview（`#overview`）和 Original coursework（`#original`），Hero badge 为 Coursework。
coursework 与 research 的 Hero 元信息继续将 Team、Duration、Platform 分别显示为 Format、Document date、Methods/tools，复用 team、duration、platforms 等基础字段。详情页的返回入口按 `homeSection` 决定：PhageX、EchoBloom 返回 Projects，Tutela、两项作业和定格动画返回 Others。

research 模式继续支持 Overview、Research approach、Analysis、Findings、Reflection 五个可见标题和 overview、insight、decisions、prototype、reflection 锚点；当前两项作业不再使用该模式。`caseStudyType` 不会改写 MDX 正文，维护时需同时采用对应结构，而不是仅切换字段。

当前 Document date 分别为 December 2025（From Following to Discovery）、January 2026（The Evolution of Commemoration），依据 PDF 导出元数据，不代表已确认的项目持续时间、完成日期或论文发表日期。

Where Is My Body? 使用 `heroVideo` 的 YouTube ID `uyxzaYrkF1g`，首页与详情播放器初始封面复用 `src/assets/projects/where-is-my-body/cover.jpg`，与用户提供的封面一致。播放器提供无障碍 Play 按钮，激活后才加载既有 `youtube-nocookie.com` iframe。卡片进入 `/project/where-is-my-body/`，不直接跳转 YouTube；详情只呈现影片标题、简介、播放器、返回 Others 的入口与 Watch on YouTube 备用链接，不增加 Overview、案例章节或章节导航。首页卡片的 `summary` 是一句短简介，用户提供的完整文本写在 MDX 正文里，显示在详情页标题下方：

> A collaborative stop-motion animation created in London in summer 2023, following a bodyless dragon's whimsical journey through the city in search of his missing parts, only to discover he had been whole all along.

### 6.3 Education 移除范围

（这是 2026-11 的记录；`experience.ts` 已于 2026-12-07 整个删除。）

2026-11-02，按用户要求移除首页 Education section、共享导航中的 Education 入口，以及 `experience.ts` 中未填内容的 `education` 数组和 `EducationEntry` 类型。仅供教育条目使用的样式随之移除，不删除 Others、现有五个项目或其他数据，也不生成替代教育页。

## 7. 当前组件与样式职责

| 现有位置                                    | 已实现职责                                                            |
| ------------------------------------------- | --------------------------------------------------------------------- |
| `BaseLayout` / `SiteNavigation`             | 首页、详情与错误页共享的页面外壳与三个顶部入口                        |
| `index.astro`                               | 读取并按 homeSection 分组项目，页面骨架、侧栏宽度与两栏间距           |
| `IdentityRail`                              | 侧栏外框、圆形头像、姓名、学历与猫咪签名                              |
| `ProfileLinks` / `ProfileToggle`            | 侧栏里的四个联系链接；收起按钮和它的脚本                              |
| `AboutPanel` / `AylaLoop`                   | 右侧首节介绍，保留旧 about 锚点；名字变成猫咪的动画与暂停             |
| `ProjectSections`                           | Selected Projects 与 Others 两个区块的标题与项目网格                  |
| `ProjectCard`                               | Projects / Others 共用的单图卡片、条件链接与 Others 的胶片边框        |
| `ProjectRail` / `RailControls`              | Others 横向滚动行、位置按钮和脚本；标题旁的三个播放按钮               |
| `SiteFooter` / `LocalClock`                 | 首页页脚与复制邮箱；安娜堡时钟与状态句                                |
| `[id].astro` / `ProjectLayout`              | 生成详情页，引入 PDF 页样式；详情页外框与紧凑版式                     |
| `ProjectBar` / `ProjectHero` / `HeroFooter` | 顶部返回栏；标题、头图或视频与项目信息；非 PDF 页的能力标签与章节链接 |
| `ChapterRail`                               | PDF 页左侧章节导航                                                    |
| `VideoProject`                              | video 类型的极简页面，点击后才加载播放器                              |
| `ProjectNavigation`                         | 上一项 / 下一项、返回所在分区、Email 与 Resume                        |
| `CaseSection`、`MediaFigure` 等案例组件     | 供 MDX 正文使用                                                       |
| `CourseworkContent`                         | `id="original"` 原文区，完整作业标题与居中单栏阅读样式                |

组件的样式写在各自 `.astro` 文件的 `<style>` 里。例外是 PDF 详情页：正文是 MDX 里的普通 HTML，组件的隔离样式够不着，所以样式在 `src/styles/pdf/`，每条规则都以 `.pdf-` 或项目前缀类限定范围。

项目区使用 CSS Grid，两列时奇数项最后一张仍保持单卡宽度。
图片比例和卡片间距统一，不用超大固定高度撑齐内容。
字号适配姓名、章节与卡片，不再和已删除的巨型职业标题比较。

多个组件共用的颜色、间距、层级和时长在 `src/styles/tokens.css`；只在一个组件里用的颜色定义成该组件根元素上的变量，规则里引用变量。PDF 详情页的颜色取自各项目的 PDF，变量定义在 `src/styles/pdf/`，见设计规划 7.2.2。About 保留浅色背景与柔和渐变。
`BaseLayout` 使用已有 `getPersonalMarkPath()` 与 `withBase()` 输出共享的 `rel="icon"`，覆盖首页、项目详情与错误页。复用 `public/images/personal-mark.svg`，不新增副本或转换格式；SVG 优先、PNG 备用，两者都不存在时不输出自定义 favicon 链接。
文件内容版本与子路径兼容机制保持不变；替换文件后刷新，浏览器仍缓存旧标签页图标时可关闭并重新打开标签页。线上更新仍需重新构建部署。

除视频页外，`design` 以外的类型都使用 `ProjectLayout` 的紧凑版式；现在已发布的详情页里，除视频页外都是紧凑版式。

## 8. 媒体与详情内容

首页卡片图使用 16:9 比例，源图仍保存在 `src/assets/projects/<id>/`，由 Astro Assets 优化。
卡片图片提供多个尺寸，并使用 lazy loading。
身份照片使用 eager loading 和独立 sizes，不继续沿用旧 About 大图的加载估算。

现有 `image-service.ts` 与 `dev-image-version.ts` 解决同名替换的本地缓存问题。
它们有实际用途，不作为“文件过多”直接删除；线上更新仍需重新构建。
保留文件内容版本、图片 alt、纵横比和非首屏 lazy loading 保护。

项目详情仍使用统一 `[id].astro`；正文通过 `render()` 与共享 MDX 组件呈现，video 分支把正文作为标题下的简介。
design / research 既有锚点为 overview、insight、decisions、prototype、reflection，研究项目可以改变可见标题而保留这些稳定 ID。coursework 使用 overview 与 original 两个章节目标，完整原文不再强行拆成五个设计阶段。pdf 的章节以 PDF 自身结构为准，左侧导航由 `pdfPage.rail` 决定。video 使用有效的 `heroVideo`，不设 Overview 或章节导航。
所有类型使用同一集合和路由，不创建第三层或专门的页面体系。
PhageX 的头图视频（YouTube `rArbDeBju0M`）和 Tutela 正文里的视频（`JR25iHxkywU`）用隐私增强域直接嵌入，带 `loading="lazy"`；只有 video 类型的页面在点击 Play 后才加载播放器。
详情视频不因首页卡片改为静态图片而被恢复成封面。

目前没有本地视频；长视频优先沿用外部嵌入。
不把原始作品集 PDF、未压缩视频、设计工程和整套拆页放进发布仓库。
图片体积目标不是硬性删除条件，优先保留可读性并检查优化后的输出。

### 8.1 课程作业原文与素材边界

- `src/assets/projects/following-to-discovery/`：`cover.webp`、`explore-2015.jpg`、`explore-comparison.jpg`；两张截图来自第一份 PDF 的原图。
- `src/assets/projects/evolution-of-commemoration/`：保留 `cover.svg`、`cooccurrence.jpg`（原图 6）、`crosstab.jpg`（原图 8）；补充 figure-1 至 figure-5、figure-7、figure-9、figure-10、figure-11-1 至 figure-11-7、figure-12、figure-13 对应素材，按原作业顺序展示全部 19 张图。
- 两份封面（`cover.webp`、`cover.svg`）均为原图的 16:9 展示组合，不生成虚构研究结果。保留源图可读性，排除 PDF 页眉和学生学号。
- 现有 Overview 不变，其后是完整原文。From Following to Discovery 约 2,050 词、11 条参考文献、2 张图；The Evolution of Commemoration 对应原 13 页、19 张图、2 条参考文献。保留原始标题层级、段落、图片顺序与引用，不用改写叙事替代原文。
- 原 PDF 不复制进公开站点、不提供下载链接。只清理 PDF 提取造成的空格与段落断行，并移除页眉、学号；不做编辑性改写、纠正或删减原论点。
- 原文的统计数字及 Formulaicity Index / H2 等结论按原样保留。页面明确是既往课程作业原文；忠实呈现不等于独立验证数值有效性或因果推论，不新增已发表、原创用户测试或新验证声明。

## 9. URL、SEO 与发布

`astro.config.mjs` 决定页面 URL 的域名与 base；只有 `public/robots.txt` 里的 Sitemap 地址是另外写死的：

- `withBase(path)`：站内路由、资源与首页锚点。
- `absoluteUrl(path, Astro.site)`：Canonical 与社交分享绝对 URL。
- 外部 Resume / LinkedIn / YouTube 不添加站点 base。
- 锚点改名不应造成旧分享链接或详情页返回链接失效。
- Canonical 保持页面级 URL，不把不同首页锚点作为独立页面。

当前配置为 `site: "https://yuanqianayla.com"`，已移除 `base`，网站从独立域名根路径提供。

部署方式：推送到 `main` 后由 `.github/workflows/deploy.yml` 构建并发布到 GitHub Pages（仓库 `Ayla711/portfolio_nov`）。

1. 自定义域名由 Pages 设置（Settings → Pages → Custom domain，启用 Enforce HTTPS）与 DNS 决定；仓库根目录的 `CNAME` 文件不参与 Actions 部署。
2. 更换域名时，同步修改 `site`、`public/robots.txt` 里的 Sitemap 地址、Pages 设置与 DNS，然后重新构建。
3. 每次 URL 变更重新构建，核查 Canonical、OG URL、Sitemap、图片与导航。
4. 页面链接测试从生成首页的 Canonical 读取 base，不固定断言 `/portfolio/`；`tests/dev-image-version.test.ts` 中的 `/portfolio/...` 仅为路径示例数据，不代表站点 base。
   首页标题读取姓名与 `focus`，详情标题读取项目名 + 姓名。
   分享图片是 `public/images/og.jpg`，路径在 `site.ts` 的 `socialImagePath`；Sitemap 不包含 draft、archived 或无详情页的项目路由。

## 10. 日常维护与自动检查

### 10.1 当前可用命令

```sh
npm ci
npm run dev
npm run ci
```

本地入口为根路径 `http://localhost:4321/`。
`npm run ci` 当前依次执行 Astro 检查、内容验证、格式检查、构建和测试。
改动样式时另用截图对比检查外观：改动前 `npm run visual:baseline`，改动后 `npm run visual`；说明见 README 的 “Visual check”。它不在 `npm run ci` 里。
测试包含读取 dist 的页面断言，因此不能在未构建的全新目录里只跑测试并期待完整通过。
Node 版本继续由 `.nvmrc` 与工作流统一，提交 `package-lock.json`。

### 10.2 当前项目维护方式

1. 从更新后的 MDX 模板建立项目和同 ID 图片目录。
2. 填基础信息、一张卡片图、可选详情正文。
3. 通过 status、featuredOrder、detailPage 管理可见性、全局唯一排序及详情；homeSection 选择 Projects 或 Others。
4. caseStudyType 选择 design、research、coursework、video 或 pdf 详情语义（pdf 为按项目 PDF 重建的详情，结构、样式与验收方法见设计规划 7.2）；课程作业复制现有 coursework MDX 以保留 Overview + CourseworkContent 结构，类型字段不会自动改写正文。视频可复制 where-is-my-body.mdx，只需有效 heroVideo，不要求 MDX 章节。只想让卡片打开外部链接时，用 `detailPage: false` 加 `externalUrl`。
5. 运行完整检查，预览手机与桌面，再提交发布。

替换照片时覆盖现有文件；改文件名才修改 import，不重复保留两套维护教程。
修改详情文件名会改变 URL，已有公开链接需另行评估兼容。

### 10.3 工作流精简建议，未执行

当前 ci.yml 与 deploy.yml 都监听 main 推送，重复安装、校验和构建。
部署流程未明确等待另一流程里的完整测试结果。
建议后续整理为检查成功后再部署，尽可能复用一次构建产物；PR 只检查不发布。
2026-12-07 把 deploy.yml 拆成 build 和 deploy 两个任务，触发条件没有变，两个工作流也没有合并。

## 11. V2 验证状态与发布前待办

（这是 2026-11 的记录，不代表现状；网站已经上线。）

### 11.1 2026-11-01 历史验收与自动检查范围

本节保留当时的验证记录，其中四导航为旧状态，不覆盖 2026-11-02 的 Education 移除；最新检查结果与发布待办见第 11.2 节。

本地已完成顶栏、身份栏、About 前置、双列卡片、数据入口、旧锚点及内容模型调整。
2026-11-01 完整 `npm run ci` 通过：39 个 Astro 文件零错误、零警告；五个项目内容校验、格式检查通过；七个页面构建成功；21 项测试全部通过。
浏览器实测 320、390、768、1024、1280、1440 px，无横向溢出；1024 × 600 时身份栏正常回到文档流。已检查双列 / 单列、五张卡片、四导航、新旧锚点、详情返回和键盘焦点。PhageX 视频播放器已加载，未测试完整播放。
本地首页 HTTP 返回 200；重启旧开发服务后排除了旧组件样式缓存。项目 MDX、原图片、个人标识、Astro 配置及工作流的校验和与修改前一致。这不是部署完成声明。

新增或更新的保护：

- `tests/content-validation.test.ts`：不同项目数量、重排序、重复 ID / 顺序、不可达状态、章节、草稿 / 归档和媒体路径。
- `tests/portfolio-links.test.ts`：四导航、精确姓名、照片、章节顺序、旧锚点、单图卡片、待补栏目和全部公开详情。
- 原有 PhageX 视频、图片版本和个人标识测试继续保留。
- 页面测试读取真实构建产物，不只检查组件源码。

### 11.2 发布前必须完成

2026-11-02：Education 移除后完整 `npm run ci` 通过，39 个 Astro 文件零错误、零警告，五个项目校验通过，生成七页，23 项测试全部通过。更新后的测试覆盖三导航、Education 章节及入口移除、全部详情导航与原有锚点。浏览器确认三个章节目标均存在、Education 已移除、五个项目卡片仍在；未重复所有断点和完整键盘路径。

以上是 Others 研究项目加入前的历史结果。以下研究改写版结果同样属于课程作业原文恢复前的历史记录，不覆盖当前修改：后续在新 MDX、ImageComparison 及最后研究头图与手机标题 CSS 调整后执行的最终完整 CI 已通过：39 个 Astro 文件零错误、零警告、零提示，七个项目校验通过，生成九页，24 项测试全部通过。

Others 研究改写版当时的浏览器专项结果：

- 1280 与 936 px：两项 Others 与原五项使用相同卡片布局，原五个 Selected Projects 保留。
- 320 px：首页单列，首页及两项新研究详情均无横向溢出。
- 两项研究各五个章节目标存在；第一项 ImageComparison 的两张具名插槽图片和第二项 Findings 图表均实际加载。
- 顶部 Others 与两项研究返回 Others 的入口已实际点击验证。
- 修复研究 SVG 头图固有 900 px 高度导致的比例失真：研究头图使用自动高度，恢复 16:9；研究详情标题增加仅 research 生效的窄屏 clamp（最低 32 px），320 px 视口下页面宽度复核为 320 px。

最后 CSS 修复后的最终完整 CI 已通过，构建产物也独立确认 ImageComparison 包含两张实际图片。当时尚未部署（历史记录：网站现已部署于 https://yuanqianayla.com/）；完整无障碍与更多放大文字场景仍需检查。

- [x] Education 移除后重新执行完整 `npm run ci` 并记录结果；不以 2026-11-01 的通过记录替代本次验证。
- [x] 原研究改写版与 ImageComparison 调整后完整 CI 通过，七项目、九页面、24 测试历史结果已记录。
- [x] 原研究改写版头图与手机标题 CSS 修复后的完整 CI 通过，历史结果已记录。
- [x] 桌面确认右侧两列、五个项目与最后单卡宽度。
- [ ] 手机、平板、小高度窗口和放大文字下无溢出或遮挡。
- [ ] 实测键盘焦点、当前三导航、新旧 about / work 锚点、详情返回及减少动效，确认无残留 Education 入口。
- [ ] 所有详情与 PhageX 视频可访问，图片内容和 alt 对应。
- [x] Others 两张卡片与原五项使用相同响应式布局，无 Draft section；本轮保留首页卡片不变。
- [x] 本轮 coursework 恢复通过完整 `npm run ci`：40 个 Astro 文件零错误、零警告、零提示，七项内容校验、九页构建、25/25 测试通过。两篇详情浏览器检查均确认 Overview 后接 Original coursework，分别加载 2 / 19 张图；320 与 1280 px 下 document scrollWidth 均等于视口，无横向溢出。独立复核通过，原文无遗漏，21 张图的 SHA-256 与源 PDF 内嵌图逐一一致，渲染 HTML 无学号。
- [ ] 核对 Coursework 标识、元信息标签、PDF 导出日期及既往作业说明；不公开学号或原 PDF，不将原文统计 / FI / H2 结论当作本站独立验证。
- [x] 检查原素材与正文未误删，草稿内容未被当成正式信息。
- [ ] 发布前填写真实 site，复核 Canonical、Sitemap 和分享信息。
- [ ] 用户确认发布；本地服务器可访问不代表网站已上线。

### 11.3 后续清理

新增、排序、隐藏和归档已走独立内容路径，不必逐个改组件。
旧 home / homeSecondary 数据、旧预览组件和 PhageX 详情专属样式仍保留。
这些可在布局稳定后另行处理，不混入当前验收或擅自删除媒体。

## 12. 自查清单与历史记录

（下面的清理项和按日期写的段落是 2026-11 的记录，不代表现状；“文档职责”是现在的分工。）

文档重复和首页布局已整理；下列清理项仍需按状态分别处理：

| 候选                         | 当前状态与处理原则                                                           |
| ---------------------------- | ---------------------------------------------------------------------------- |
| 两份主规划重复说明           | 已分工整理并同步本地实现状态                                                 |
| README 照片维护说明          | 与真实路径同步，不再保留两套首次添加教程                                     |
| Others 数据                  | 两项课程作业与一项视频保留在 projects 集合；移除空数组和专用类型，保留空状态 |
| 旧 home / homeSecondary 数据 | 已解除必填但保留内容；不删除详情媒体                                         |
| 旧首页视频预览               | 新首页不再加载；源文件保留，是否删除另行确认                                 |
| PhageX ID 专属样式           | 保留原详情行为，配置化留待后续                                               |
| LingGou 重复图片与合照说明   | 先确认用途再决定合并或替换，未执行                                           |
| 重复构建流程                 | 尚未整理，不减少必要测试                                                     |
| 依赖、锁文件、图片版本工具   | 保留，不把本地体积当成线上页面体积                                           |

文档职责：

- [设计规划](PORTFOLIO_WEBSITE_PLAN.md)：唯一视觉与信息架构基准。
- 本文件：实现边界、内容模型、迁移、维护与发布契约。
- [README](../README.md)：简短上手入口，说明日常命令、内容位置和怎样增改项目。
- Phase A–E.1 验收记录：已于 2026-12-07 删除，可在 git 历史中查阅。

2026-11-01：先依据四项新要求重整规划，再同步本地 V2 实现。
保留静态内容架构、既有详情及 URL 兼容；本轮本地检查通过，Education / Others 与发布检查待完成，未部署。

2026-11-02：按用户要求移除 Education 模块、导航入口、空数据及专用类型和样式；当前保留 About Me、Projects、Others 三个栏目。五个项目、所有详情及其他数据继续保留，待补内容只剩 Others；本次完整 CI 和浏览器专项检查通过，发布前完整验收仍待完成，未部署。

2026-11-02，后续内容扩展：Others 接入 From Following to Discovery 与 The Evolution of Commemoration，原五个 Selected Projects 不变。新增 homeSection / caseStudyType、研究详情语义和按分区返回机制，提取必要原图而不公开源 PDF；Others 不再是待补栏目。MDX、ImageComparison 与最后样式修复后的最终 CI 以及本地浏览器专项检查通过，未部署。

2026-11-02，课程作业原文恢复：用户明确两项内容是既往作业，要求保留 Overview 并在后续呈现原 PDF 内容。新增 coursework 类型与 CourseworkContent 原文单栏，两项 MDX 切换类型，保留首页卡片、路由及元信息；恢复原文论点、统计、全部原图和参考文献，仅整理提取空格 / 段落并去掉学号页眉。research 模式仍可用，原有验证结果保留为历史；本轮状态集中记录于第 11.2 节，未部署。

## 2026-12-07 清理

- 删除未使用的组件 `ProjectPreview`、`ImageComparison`、`ProcessGallery`、`SystemDiagram`、`VideoFigure`，以及 `src/data/experience.ts`、`profile.ts` 中不再显示的 `role` / `approach` / `capabilities`。`InsightQuote`、`ReflectionBlock` 因 `templates/project.mdx` 仍使用而保留。
- 删除旧字段 `presentation`、`home`、`homeSecondary`、`previewPoster`、`previewVideo`（schema、frontmatter、校验与测试），以及只被这些字段引用的图片和未用的 `profile/ayla.jpg`。上文提到这些字段或组件“暂留”的段落属于历史记录。
- 删除 Phase A–E.1 验收文档与无效的根目录 `CNAME`；README 精简为使用说明。
- 新增 `public/images/og.jpg` 分享图（`og:image`）、`public/robots.txt`，viewport 加 `initial-scale=1`；From Following to Discovery 封面由 476 KB 的 SVG 改为 64 KB 的 webp。
- 名字统一为 `Yuanqian (Ayla) Liu`；Where Is My Body? 卡片简介缩短为一句，完整原句移到视频详情页标题下方。
- 修复手机宽度下详情页信息表格第二行的缩进与分隔线。

## 2026-12-31 代码整理

2026-12-28 至 12-31 整理了代码，设计基本不变。看得见的变化主要是最后三条，另外少数宽度下切换排版的位置略有移动。

- 首页按区块拆成 `src/components/home/` 里的小组件，`index.astro` 只保留数据、页面骨架和它自己的样式。`ProjectSummary` 改名为 `ProjectCard`。
- PDF 详情页的样式从 `[id].astro` 移到 `src/styles/pdf/`，共用的和每个项目的分开。
- 样式改为 mobile-first，按窗口宽度切换只用 `min-width`；窗口断点统一为 38、60、74rem。
- 组件需要适应自己所在的栏时改用 container query，也从窄到宽写。
- 重复的颜色、层级、间距和时长改用变量；悬停样式放进 `@media (hover: hover)`，与键盘焦点分开写。
- 新增截图对比工具（`tests/visual/`），用来确认整理前后的页面外观一致。
- PDF 详情页有六处文字颜色调深，达到正文 4.5:1 的对比度。
- Others 的按钮更容易点中：播放按钮 2.75rem 见方，位置按钮 2.75rem 高。
- 开了“减少动态效果”时，页脚的箭头不再移动。
