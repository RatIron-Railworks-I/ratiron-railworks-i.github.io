# 鼠铁轨道工程一局 · 官方网站

> 鼠，是老鼠的鼠；铁，是铁路的铁。<br>
> RatIron Railworks I — Minecraft 铁路工程公会

一个纯静态、仅浅色主题的 GitHub Pages 官网。使用 Jekyll 构建，没有后端、没有外部运行时依赖；所有正文内容都在 Markdown 与 YAML 中维护。

线上地址：<https://ratiron-railworks-i.github.io/>

---

## 站点包含什么

| 页面 | 路径 | 内容来源 |
| --- | --- | --- |
| 首页 | `/` | `index.md` + `_layouts/home.html` |
| 路网总览 | `/network/` | `network.md` + `_data/network.yml` + `_stations/*.md` |
| 路网工作台 | 本地 `tools/network-editor.html` | `tools/network-editor.*`（不随站点发布） |
| 车站档案 | `/network/stations/<文件名>/` | `_stations/*.md` |
| 工程一览 | `/projects/` | `projects.md` + `_projects/*.md` |
| 工务日志 | `/log/` | `log.md` + `_logs/*.md` |
| 乘车指南 | `/guide/` | `guide.md` + `assets/data/network.json` |
| 画廊 | `/gallery/` | `gallery.md` + `_gallery/*.md` |
| 成员列表 | `/members/` | `members.md` + `_members/*.md` |
| 公会介绍 | `/about/` | `about.md` |
| 公会历史 | `/history/` | `history.md` + `_history/*.md` |
| 工务手册 | `/manual/` | `manual.md` + `assets/images/manual/*.svg` |
| 访客通行证 | `/pass/` | `pass.md` + `assets/js/pass.js` |
| 特别鸣谢 | `/thanks/` | `thanks.md` |
| 404 | `/404.html` | `404.md` |

纯前端交互包括：工程状态筛选、画廊灯箱、通车前后对比滑块、可过滤路网图、中央枢纽出发板、行程计算器、全站搜索、访客通行证生成与移动端导航。全部由原生 JavaScript 完成，不依赖后端或第三方接口。

`assets/data/network.json` 由 Jekyll 在构建时生成，供行程计算器读取；`assets/data/search.json` 生成全站搜索索引。

---

## 本地预览

需要 Ruby 3.x。首次运行：

```bash
bundle install
bundle exec jekyll serve --livereload
```

打开 <http://127.0.0.1:4000/>。

如果只想构建、不启动服务器：

```bash
bundle exec jekyll build
```

生成结果在 `_site/`，该目录已被 `.gitignore` 忽略。

> Windows 上如果 `bundle` 不在 PATH 中，请使用 RubyInstaller 自带的 Ruby 命令行，或把 `C:\Ruby33-x64\bin` 加入 PATH 后再执行。

---

## 内容维护

### 1. 全站信息

- `_config.yml`：站名、描述、网址、导航、社交链接、Open Graph 图。
- `_data/site.yml`：顶部工务播报、更新时间、线路数据、联络方式、首页按钮文案。

改完这些，页头、首页、页脚会同步更新。

### 2. 新增一项工程

在 `_projects/` 新建一个 `.md` 文件，例如 `_projects/08-new-line.md`：

```yaml
---
title: 工程名称
title_en: PROJECT NAME
code: P-08
status: ongoing          # completed 或 ongoing
order: 8                 # 列表排序，越小越靠前
period: 2026.12 — 2027.12（计划）
location: 所在区段
chief: 负责人
featured: false          # true 会进入首页精选（首页取 2 个已完工 + 1 个在建）
facts:
  - label: 线路里程
    value: 5.0 km
  - label: 车站
    value: 2 座
  - label: 桥隧
    value: 1 隧 / 1 桥
progress: 30             # 仅在建工程显示；已完工可写 100
cover: /assets/images/gallery/your-image.svg
cover_alt: 图片替代文字
cover_caption: 工程概念插画
summary: 一句话工程简介，会显示在卡片和详情页顶部。
tags: [在建, 新线]
description: 用于搜索结果与分享卡片的页面描述。
---

## 工程背景
正文……

## 当前进展
正文……
```

工程详情页会自动生成在 `/projects/<文件名>/`。

### 3. 新增一位成员

在 `_members/` 新建 `.md` 文件，按 `order` 排序：

```yaml
---
name: 游戏 ID
name_en: English ID
code: RI-010
role: 工种 / 职位
department: 规划组      # 现有：规划组、工程组、技术组、建筑组、运营组
joined: "2026.12"       # 建议加引号，避免被 YAML 解析成数字
order: 10
tone: rust              # rust / steel / moss / brass
sigil: 鼠               # 头像里的单字
lead: false             # true 显示「核心」
status: 在岗            # 在岗 / 暂离
specialties: [选线, 测绘]
bio: 一句话成员介绍。
---
```

成员集合不需要正文；所有信息都在 front matter 里。

### 4. 新增画廊作品

1. 把图片放进 `assets/images/gallery/`。支持 `.svg`、`.png`、`.jpg`、`.webp`。
2. 在 `_gallery/` 新建 `.md` 文件：

```yaml
---
title: 作品标题
title_en: Work Title
category: 站房          # 站房 / 桥梁 / 线路 / 货场 / 隧道 / 信号 / 图纸
shot_date: "2026.12"    # 注意加引号
location: 拍摄地点
order: 9
image: /assets/images/gallery/your-image.jpg
alt: 图片替代文字
description: 灯箱里显示的说明。
---
```

画廊卡片会自动进入瀑布网格，点击可打开灯箱。第一幅作品会占据较大的版位。

### 5. 新增历史节点

在 `_history/` 新建 `.md`，正文就是该节点的时间线内容：

```yaml
---
slug: node-slug
year: 2026
season: 冬
archive: A-009
category: 节点
order: 9
title: 节点标题
---

这里写发生了什么事。支持普通 Markdown 段落、引用与列表。
```

### 6. 新增车站

车站同时出现在路网图、车站索引、行程计算器和搜索里。在 `_stations/` 新建 `.md`，需要同时满足两套键名：

- `station_id`：给 `_data/network.yml` 的线路站序和行程计算器使用，必须与线路数据完全一致；
- `line_ids`：必须匹配 `_data/network.yml` 里的线路 `id`（`r1` / `f1` / `r2` / `ring`）。

```yaml
---
title: 车站名
title_en: STATION NAME
code: S-13
station_id: new-station          # 与线路数据中的站序一致
order: 13
line_ids: [r1]
line_labels: [R1]
station_type: 中间站
status: open                     # open 或 construction
status_text: 运营中
opened: "2027.01"
zone: 所在区段
coords: "X 0 / Z 0"
platforms: 2
tracks: 2
interchange: false
map:
  x: 500                         # 路网 SVG 坐标
  y: 520
  label_dx: 16
  label_dy: 4
  anchor: start                  # start / middle / end
facilities: [站台, 雨棚, 信号所]
connections: [鼠铁一号线]
summary: 一句话车站简介。
description: 页面描述。
---

## 站台与设施
正文……
```

新增车站后，记得把 `station_id` 加入 `_data/network.yml` 对应线路的 `stations` 数组，否则路网图与行程计算器不会把它串进线路。

### 7. 新增工务日志

在 `_logs/` 新建 `.md`。日志会按 `sort_date` 倒序显示在 `/log/`，首页取最近三条：

```yaml
---
title: 日志标题
log_no: L-015
date_label: "2027.01"
sort_date: 202701
category: 工程进度
project: 工程名
project_url: /projects/your-project/
author: 记录人
summary: 一句话摘要。
description: 页面描述。
---

日志正文，支持 Markdown。
```

### 8. 更新线路数据与运行图

- `_data/network.yml`：线路名、颜色、状态、站序、首末班、间隔、全程用时、路网 SVG 坐标与路径。
- `assets/data/network.json`：构建时自动生成，**不要手动编辑**。
- 出发板会读取线路的 `first_train` / `last_train` / `headway`；在建线路不进入出发板。
- 行程计算器只使用 `status: open` 的线路，按站间用时相加，并在换乘时加 5 分钟步行时间。

修改线路站序或站名后，务必同步更新 `_stations/*.md` 的 `station_id` 和 `line_ids`。

### 9. Logo 与品牌

- 页头和页脚 Logo：`_includes/logo.html`（内联 SVG）。
- 浏览器标签页图标：`assets/images/favicon.svg`。
- 移动端主屏图标：`assets/images/apple-touch-icon.png`。
- 社交分享图：`assets/images/og-cover.png`（1200 × 630）。

当前标志是「鼠头 + 双轨」：鼠耳、鼠脸、胡须在上，双轨与枕木在下；背景为鼠铁红钢印。它同时对应「老鼠的鼠」和「铁路的铁」。

### 10. 工具页

- **乘车指南**：`guide.md` 是正文，`_layouts/guide.html` 提供计算器外壳，`assets/js/guide.js` 负责前端寻路。
- **路网工作台**：不在站点内，直接双击 `tools/network-editor.html` 打开。选中线路后在右侧按分段编辑：支持 Ctrl/⌘ 加选、Shift 连选、批量调弯曲度、拉直/反向、插入或删除节点，以及撤销/重做；也可拖动站点/标签、调整站点所属线路，导出 JSON 或复制 YAML。只改浏览器内的草稿，不会写服务器。`tools/` 已在 `_config.yml` 中排除，不会部署。
- **工务手册**：`manual.md` 是正文，四张标准图在 `assets/images/manual/`，`_layouts/manual.html` 提供目录与版式。
- **访客通行证**：`pass.md` 是说明，`_layouts/pass.html` 提供表单，`assets/js/pass.js` 用 Canvas 绘制并下载 PNG；右下角为随机生成的装饰条码，不编码个人信息。
- **全站搜索**：索引由 `assets/data/search.json` 自动生成，`assets/js/search.js` 负责读取、过滤、键盘快捷键与结果渲染。新增内容集合时，记得把对应字段加进这个模板。

---

## 视觉与样式

全部样式在 `assets/css/main.css`。主题色集中在文件开头的 `:root` 变量：

```css
--paper: #f4efe4;   /* 纸张底色 */
--rust:  #b54831;   /* 鼠铁红 */
--steel: #3f6068;   /* 钢蓝 */
--moss:  #65764d;   /* 苔绿 */
--brass: #ad7e40;   /* 黄铜 */
```

站点只有浅色主题，没有暗色模式切换；`<meta name="color-scheme" content="light">` 已固定浏览器原生控件为浅色。

页面使用系统字体栈，不加载 Google Fonts 或其他外部字体，因此在网络受限时也能保持完整排版。

---

## 添加真实游戏截图

目前 `assets/images/gallery/` 中 9 张图都是原创矢量概念插画（8 幅画廊作品 + 1 张施工对比），并非服务器实景截图。若要换成真实截图：

1. 将截图压缩为 WebP 或 JPG（建议宽度 1600–2000px，单张控制在 400KB 内）。
2. 放进 `assets/images/gallery/`。
3. 修改对应 `_gallery/*.md` 的 `image` 字段。
4. 如果某张图同时是工程封面，也同步修改对应 `_projects/*.md` 的 `cover`。
5. 画廊卡片会按容器比例裁切；尽量把主体放在画面中间偏上。

---

## 关于当前示例内容

工程、成员、历史、车站、日志与联络方式目前是**可直接替换的示例文案**，用于把页面结构撑起来。上线前建议逐项核对：

- `_data/site.yml` 中的服务器名称、联络人与驻地；
- `_data/network.yml` 中的线路、站序、首末班与路网坐标；
- `_stations/` 中的 12 座车站档案；
- `_members/` 中的成员名册；
- `_projects/` 中的里程、进度、负责人和日期；
- `_logs/` 中的工务日志；
- `_history/` 中的年份与事件；
- `about.md` 中的加入方式与服务器规则。

如果内容暂不确定，保留「示例」也可以，但请避免把虚构数据当成真实运营信息对外宣传。

---

## 目录速查

```text
.
├── _config.yml          # 站点配置、导航、集合
├── _data/
│   ├── site.yml         # 全站公共数据
│   └── network.yml      # 线路、站序、首末班、路网坐标
├── _includes/           # 页头、页脚、Logo、地图、搜索、对比滑块
├── _layouts/            # 首页、内页、工程/车站详情与工具页布局
├── _projects/           # 工程 Markdown
├── _stations/           # 车站 Markdown
├── _members/            # 成员 Markdown
├── _gallery/            # 画廊 Markdown
├── _history/            # 历史 Markdown
├── _logs/               # 工务日志 Markdown
├── assets/
│   ├── css/main.css
│   ├── data/
│   │   ├── network.json # 构建时生成，供行程计算器使用
│   │   └── search.json  # 构建时生成，供全站搜索使用
│   ├── js/
│   │   ├── main.js      # 导航、筛选、灯箱、对比、滚动
│   │   ├── network.js   # 路网高亮、出发板、坐标复制
│   │   ├── guide.js     # 前端寻路
│   │   ├── pass.js      # Canvas 通行证与随机条码
│   │   └── search.js    # 搜索弹窗
│   └── images/          # Logo、社交图、画廊插画、标准图
├── index.md
├── network.md
├── projects.md
├── log.md
├── guide.md
├── gallery.md
├── members.md
├── about.md
├── history.md
├── manual.md
├── pass.md
├── thanks.md
├── 404.md
├── sitemap.xml
├── robots.txt
└── tools/              # 本地贡献者工具，不参与 Jekyll 构建
    ├── network-editor.html
    ├── network-editor.css
    ├── network-editor.js
    └── seed-data.js
```

---

## 许可与声明

站点代码与原创矢量插画由鼠铁轨道工程一局成员维护。Minecraft 是 Mojang Studios 的商标；本站为非官方玩家公会站点，与 Mojang Studios 无隶属关系。
