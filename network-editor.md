---
layout: default
title: 路网可视化编辑
nav: none
permalink: /network/editor/
robots: noindex,nofollow
description: 鼠铁路网总图的贡献者可视化编辑工具。
---

<section class="editor-hero">
  <div class="container">
    <nav class="breadcrumb" aria-label="面包屑导航">
      <a href="{{ '/' | relative_url }}">首页</a>
      <span aria-hidden="true">/</span>
      <a href="{{ '/network/' | relative_url }}">路网总览</a>
      <span aria-hidden="true">/</span>
      <span aria-current="page">可视化编辑</span>
    </nav>

    <div class="editor-hero__grid">
      <div>
        <p class="eyebrow"><span class="eyebrow__num">TOOL</span> CONTRIBUTOR MAP EDITOR</p>
        <h1>路网总图编辑器<span class="title-mark">。</span></h1>
        <p class="editor-hero__lead">拖动站点改变坐标，拖动站名调整标签。改完把 YAML 复制回仓库，刷新页面就能在正式总图上看到。</p>
      </div>
      <aside class="editor-hero__aside">
        <p><strong>只在浏览器里修改</strong><br>本工具不写服务器、不提交仓库，也不会自动发布。</p>
        <p><strong>建议桌面使用</strong><br>窄屏可以横向滚动查看图纸。</p>
      </aside>
    </div>
  </div>
</section>

<div class="page-section editor-page">
  <div class="container">
    <div class="editor-toolbar">
      <div class="editor-status" data-editor-status aria-live="polite">正在读取路网数据…</div>
      <div class="editor-actions">
        <button class="editor-button editor-button--primary" type="button" data-add-station>＋ 新增车站</button>
        <button class="editor-button" type="button" data-editor-reset>重置</button>
        <button class="editor-button" type="button" data-editor-copy-stations>复制站点坐标</button>
        <button class="editor-button" type="button" data-editor-copy-lines>复制线路路径</button>
        <button class="editor-button editor-button--primary" type="button" data-editor-download>下载草稿 JSON</button>
      </div>
    </div>

    <div class="editor-layout">
      <div class="editor-canvas-panel">
        <div class="editor-canvas-head">
          <p><span class="editor-dot"></span>鼠铁路网 · 编辑视图 / 1200 × 820</p>
          <p>拖动圆点移动站点；拖动站名只移动标签</p>
        </div>
        <div class="editor-canvas-scroll">
          <svg class="editor-map" viewBox="0 0 1200 820" data-editor-svg role="img" aria-label="鼠铁路网可视化编辑画布"></svg>
        </div>
        <div class="editor-legend">
          <span><i class="editor-legend__line" style="--c:#b54831"></i>一号线</span>
          <span><i class="editor-legend__line" style="--c:#65764d"></i>货运支线</span>
          <span><i class="editor-legend__line editor-legend__line--dash" style="--c:#3f6068"></i>在建线路</span>
          <span><i class="editor-legend__dot"></i>车站</span>
          <span><i class="editor-legend__label"></i>站名标签</span>
        </div>
      </div>

      <aside class="editor-inspector" aria-label="编辑检查器">
        <div class="editor-empty" data-editor-empty>
          <p class="index-label">INSPECTOR</p>
          <h2>选择图上的元素</h2>
          <p>点击车站圆点或站名，修改坐标和标签偏移；点击线路可查看或编辑 SVG 路径。</p>
          <p>所有修改只保存在当前浏览器内存中，刷新会丢失。</p>
        </div>

        <div class="editor-inspector__body" data-editor-station hidden>
          <p class="index-label">STATION / 车站</p>
          <h2 data-station-title>—</h2>
          <p class="editor-inspector__meta" data-station-meta></p>
          <p class="editor-inspector__file" data-station-file></p>

          <div class="editor-field-grid">
            <label>X<input type="number" step="1" data-station-x></label>
            <label>Y<input type="number" step="1" data-station-y></label>
            <label>标签 X 偏移<input type="number" step="1" data-station-dx></label>
            <label>标签 Y 偏移<input type="number" step="1" data-station-dy></label>
          </div>

          <label class="editor-field">站名方向
            <select data-station-anchor>
              <option value="start">start / 文字在右</option>
              <option value="middle">middle / 居中</option>
              <option value="end">end / 文字在左</option>
            </select>
          </label>

          <button class="editor-button editor-button--primary editor-inspector__copy" type="button" data-copy-station>复制此站 YAML</button>
          <button class="editor-button" type="button" data-copy-station-md hidden>复制新站 Markdown 模板</button>
          <button class="editor-button" type="button" data-delete-station hidden>从草稿移除</button>
          <p class="editor-inspector__hint">修改 X/Y 会同步移动线路上的同名节点；曲线路径（如环线）需要手动编辑路径。</p>
        </div>

        <div class="editor-inspector__body" data-editor-line hidden>
          <p class="index-label">LINE / 线路</p>
          <h2 data-line-title>—</h2>
          <p class="editor-inspector__meta" data-line-meta></p>
          <label class="editor-field">SVG path
            <textarea rows="7" data-line-path spellcheck="false"></textarea>
          </label>
          <button class="editor-button editor-button--primary" type="button" data-rebuild-line>按站序重建路径</button>
          <div class="editor-line-stations" data-line-stations></div>
          <button class="editor-button" type="button" data-apply-line-path>应用手写路径</button>
          <button class="editor-button editor-inspector__copy" type="button" data-copy-line>复制此线 YAML</button>
          <p class="editor-inspector__hint">只有 M/L 路径可以与站点拖动同步；C 曲线路径保留手工编辑。</p>
        </div>
      </aside>
    </div>

    <div class="editor-notes">
      <h2>怎么把修改带回去</h2>
      <ol>
        <li>拖动站点或站名，确认线路仍然穿过车站。</li>
        <li>点「复制站点坐标」或「复制此站 YAML」，粘贴到 `_stations/*.md` 的 `map` 字段。</li>
        <li>如果改过线路，点「复制线路路径」，粘贴到 `_data/network.yml` 对应线路的 `path`。</li>
        <li>本地构建，检查 `/network/` 与 `/guide/`，再提交 PR。</li>
      </ol>
      <p>编辑器的「下载草稿 JSON」只用于备份和讨论，不会被站点自动读取。</p>
    </div>
  </div>
</div>

<script src="{{ '/assets/js/map-editor.js' | relative_url }}" defer></script>
