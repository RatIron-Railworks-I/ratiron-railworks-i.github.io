---
layout: manual
title: 工务手册
title_en: Engineering Manual
nav: manual
permalink: /manual/
section_no: "09"
eyebrow: "ENGINEERING MANUAL / 标准图集"
lead: 鼠铁怎么定轨距、怎么留净空、怎么把站台修到矿车旁边。这里把工务所内部使用的标准画成图，也写明哪些地方可以按现场调整。
aside: "4 张标准图\n先有标准，再谈手感。"
description: 鼠铁工务手册：轨道断面、隧道净空、站台标准与红石闭塞信号图集。
---

这本手册不是服务器规则，也不是唯一正确的修法。它更像工务所墙上的一组标准图：让不同的人在不同时间修出来的铁路，至少能接得上。

所有尺寸以 Minecraft 方块为单位。遇到地形、既有建筑或风景保护冲突时，先停工、测绘，再由对应专业组决定是否调整。

## 图 01 · 轨道断面 {#track}

<div class="manual-figure">
  <img src="{{ '/assets/images/manual/track-section.svg' | relative_url }}" alt="轨道标准横断面图，标注单线轨距与双线中心距" width="1200" height="760" loading="lazy">
  <p><span>FIG. 01 / TRACK SECTION</span> 单线与双线区间的基本断面。黄色为尺寸线，灰色为道砟与路基范围。</p>
</div>

鼠铁正线采用 **1 格轨距**，双线区间中心距 **5 格**。轨距是两根钢轨内侧面的距离，不是中心距；双线中心距则从两条线路的中心线量起。

| 项目 | 常规值 | 说明 |
| --- | --- | --- |
| 单线轨距 | 1 格 | 矿车横向不脱轨的最小稳定间距 |
| 双线中心距 | 5 格 | 留出会车、检修与信号设备空间 |
| 枕木间距 | 1 格 | 曲线段可局部加密 |
| 道砟厚度 | 1—2 格 | 软土与跨河段适当加深 |
| 路基宽度 | 轨面外各 2 格 | 含排水沟与检修步道 |

## 图 02 · 隧道净空 {#tunnel}

<div class="manual-figure">
  <img src="{{ '/assets/images/manual/tunnel-section.svg' | relative_url }}" alt="隧道净空标准图，标注三格宽三格高的通行净空与衬砌" width="1200" height="760" loading="lazy">
  <p><span>FIG. 02 / TUNNEL CLEARANCE</span> 新建隧道的最小通行断面。曲线段按曲率向外加宽，不把净空卡死在最低值。</p>
</div>

隧道净空以 **3 格宽 × 3 格高** 为底线。这只是“矿车不碰头”的最低标准，长隧道、曲线段与需要检修的区段会做到 4 格高。

衬砌厚度按岩层决定，一般 1 格；洞口段加至 2 格并做明洞。排水沟放在线路一侧，坡度朝向洞口，避免积水漫过轨面。

## 图 03 · 站台标准 {#platform}

<div class="manual-figure">
  <img src="{{ '/assets/images/manual/platform-section.svg' | relative_url }}" alt="车站站台标准图，标注站台高度、黄色安全线与雨棚尺度" width="1200" height="760" loading="lazy">
  <p><span>FIG. 03 / PLATFORM SECTION</span> 站台、股道与雨棚的关系。黄色安全线是站台上唯一不能商量的颜色。</p>
</div>

站台面与轨面高差保持 1 格，边缘设 1 格宽的黄色安全线。站台有效长度按停靠编组确定，鼠铁常规站台为 24—40 格，枢纽站按 8 股道另行设计。

雨棚高度不低于 4 格，避免遮挡信号与站牌。夜间照明以暖光为主，灯具不直射司机视线。

## 图 04 · 红石闭塞与信号 {#signal}

<div class="manual-figure">
  <img src="{{ '/assets/images/manual/signal-section.svg' | relative_url }}" alt="红石闭塞区间示意图，车站、闭塞分区、信号机与列车位置" width="1200" height="760" loading="lazy">
  <p><span>FIG. 04 / BLOCK SIGNALLING</span> 双线自动闭塞的基本逻辑。每一段轨道只允许一列车占用，红灯不是装饰。</p>
</div>

双线区间采用红石闭塞。每个闭塞分区入口设一架通过信号机，分区内检测到矿车时，后方信号自动转红；站场咽喉与单线会让段必须联锁。

信号机应设在司机能提前看见的位置，弯道与隧道口适当外移。任何“为了方便”而旁路联锁的做法，都不在手册允许范围内。

## 现场调整 {#notes}

标准解决的是“怎么接得上”，不是“怎么修得一模一样”。以下情况允许调整，但需要记录在工程档案里：

- 地形高差导致站台长度不足时，可改为错台式站台；
- 曲线段隧道净空按曲率加宽；
- 保护区内的线路可改用桥隧通过，避免削山；
- 既有线改造时，信号制式可延续原标准，但必须通过联锁测试。

> 标准是为了让后来的人能接着修，不是为了把每个人都变成同一双手。

<div class="manual-signoff">
  <span>RATIRON RAILWORKS I / ENGINEERING MANUAL</span>
  <span>REV. 2026.12 · 中央平原工务所</span>
</div>
