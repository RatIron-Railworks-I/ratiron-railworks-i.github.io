(function () {
  'use strict';

  var svg = document.querySelector('[data-editor-svg]');
  if (!svg) return;
  var statusEl = document.querySelector('[data-editor-status]');
  var emptyEl = document.querySelector('[data-editor-empty]');
  var stationPanel = document.querySelector('[data-editor-station]');
  var linePanel = document.querySelector('[data-editor-line]');
  var stationTitle = document.querySelector('[data-station-title]');
  var stationMeta = document.querySelector('[data-station-meta]');
  var stationFile = document.querySelector('[data-station-file]');
  var stationFile = document.querySelector('[data-station-file]');
  var lineTitle = document.querySelector('[data-line-title]');
  var lineMeta = document.querySelector('[data-line-meta]');
  var linePathInput = document.querySelector('[data-line-path]');
  var stationX = document.querySelector('[data-station-x]');
  var stationY = document.querySelector('[data-station-y]');
  var stationDx = document.querySelector('[data-station-dx]');
  var stationDy = document.querySelector('[data-station-dy]');
  var stationAnchor = document.querySelector('[data-station-anchor]');
  var NS = 'http://www.w3.org/2000/svg';
  var initial = null;
  var data = null;
  var lines = [];
  var stations = [];
  var selected = null;
  var drag = null;

  function setStatus(text, isError) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.classList.toggle('is-error', Boolean(isError));
  }

  function svgEl(name, attrs) {
    var el = document.createElementNS(NS, name);
    Object.keys(attrs || {}).forEach(function (key) {
      if (key === 'text') el.textContent = attrs[key];
      else el.setAttribute(key, attrs[key]);
    });
    return el;
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function simplePoints(path) {
    if (!path || !/^[\sMLml0-9.,-]+$/.test(path)) return null;
    var tokens = path.match(/[MLml]|-?\d+(?:\.\d+)?/g);
    if (!tokens || (tokens[0] !== 'M' && tokens[0] !== 'm')) return null;
    var points = [];
    var command = tokens[0];
    for (var i = 1; i < tokens.length; i += 1) {
      if (tokens[i] === 'M' || tokens[i] === 'L' || tokens[i] === 'm' || tokens[i] === 'l') {
        command = tokens[i];
        continue;
      }
      var x = parseFloat(tokens[i]);
      var y = parseFloat(tokens[i + 1]);
      if (isNaN(x) || isNaN(y)) return null;
      points.push({ x: x, y: y, command: command });
      i += 1;
    }
    return points.length >= 2 ? points : null;
  }

  function pathFromPoints(points) {
    return points.map(function (point, index) {
      return (index === 0 ? 'M' : 'L') + point.x + ' ' + point.y;
    }).join(' ');
  }

  function findStation(id) {
    return stations.find(function (station) { return station.id === id; });
  }

  function findLine(id) {
    return lines.find(function (line) { return line.id === id; });
  }

  function stationPosition(id) {
    var station = findStation(id);
    return station ? station.map : null;
  }

  function updateStationPosition(id, x, y) {
    var station = findStation(id);
    if (!station) return;
    var oldX = Number(station.map.x);
    var oldY = Number(station.map.y);
    station.map.x = Math.round(x);
    station.map.y = Math.round(y);
    lines.forEach(function (line) {
      var points = simplePoints(line.path);
      if (!points) return;
      points.forEach(function (point) {
        if (Math.abs(point.x - oldX) < 0.51 && Math.abs(point.y - oldY) < 0.51) {
          point.x = station.map.x;
          point.y = station.map.y;
        }
      });
      line.path = pathFromPoints(points);
    });
  }

  function drawBackground() {
    var defs = svgEl('defs');
    var pattern = svgEl('pattern', { id: 'editor-grid', width: 20, height: 20, patternUnits: 'userSpaceOnUse' });
    pattern.appendChild(svgEl('path', { d: 'M20 0H0V20', fill: 'none', stroke: '#5f655c', 'stroke-opacity': '.1' }));
    defs.appendChild(pattern);
    svg.appendChild(defs);
    svg.appendChild(svgEl('rect', { width: 1200, height: 820, fill: '#fbf7ed' }));
    svg.appendChild(svgEl('rect', { width: 1200, height: 820, fill: 'url(#editor-grid)' }));
    svg.appendChild(svgEl('rect', { x: 24, y: 24, width: 1152, height: 772, fill: 'none', stroke: '#414840', 'stroke-opacity': '.38' }));
    svg.appendChild(svgEl('text', { x: 44, y: 58, fill: '#b54831', 'font-family': 'Cascadia Mono, Consolas, monospace', 'font-size': 9, 'letter-spacing': 1.5, text: 'RATIRON RAILWORKS I / MAP WORKBENCH' }));
    svg.appendChild(svgEl('text', { x: 44, y: 84, fill: '#252a25', 'font-family': 'Noto Serif SC, Songti SC, serif', 'font-size': 21, 'letter-spacing': 2, text: '鼠铁路网 · 编辑视图' }));
  }

  function drawLines() {
    lines.forEach(function (line) {
      var group = svgEl('g', { 'data-editor-line-id': line.id, class: 'editor-line' + (selected && selected.type === 'line' && selected.id === line.id ? ' is-selected' : '') });
      group.appendChild(svgEl('path', { d: line.path, fill: 'none', stroke: '#fbf7ed', 'stroke-width': 14, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'pointer-events': 'none' }));
      var path = svgEl('path', {
        d: line.path, fill: 'none', stroke: line.color,
        'stroke-width': line.status === 'construction' ? 4 : 5,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round',
        'stroke-dasharray': line.status === 'construction' ? '12 9' : '',
        'pointer-events': 'stroke', 'data-line-hit': line.id
      });
      group.appendChild(path);
      svg.appendChild(group);
    });
  }

  function drawStations() {
    stations.forEach(function (station) {
      var map = station.map;
      var group = svgEl('g', {
        class: 'editor-station' + (station.status === 'construction' ? ' is-construction' : '') + (selected && selected.type === 'station' && selected.id === station.id ? ' is-selected' : ''),
        'data-editor-station-id': station.id
      });
      if (station.interchange) {
        group.appendChild(svgEl('circle', { cx: map.x, cy: map.y, r: 14, fill: 'none', stroke: station.color || '#b54831', 'stroke-width': 1, 'stroke-dasharray': '2 3', opacity: '.6' }));
      }
      group.appendChild(svgEl('circle', { cx: map.x, cy: map.y, r: 20, fill: 'transparent', 'data-station-hit': station.id, class: 'editor-station__hit' }));
      group.appendChild(svgEl('circle', { cx: map.x, cy: map.y, r: 6.5, class: 'editor-station__dot', 'data-station-hit': station.id }));
      group.appendChild(svgEl('text', {
        x: Number(map.x) + Number(map.label_dx || 0),
        y: Number(map.y) + Number(map.label_dy || 0),
        'text-anchor': map.anchor || 'start',
        class: 'editor-station__label',
        'data-station-label': station.id,
        text: station.name
      }));
      svg.appendChild(group);
    });
  }

  function render() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    drawBackground();
    drawLines();
    drawStations();
    renderInspector();
  }

  function renderInspector() {
    if (!selected) {
      if (emptyEl) emptyEl.hidden = false;
      if (stationPanel) stationPanel.hidden = true;
      if (linePanel) linePanel.hidden = true;
      return;
    }
    if (emptyEl) emptyEl.hidden = true;
    if (selected.type === 'station') {
      var station = findStation(selected.id);
      if (!station) return;
      if (stationPanel) stationPanel.hidden = false;
      if (linePanel) linePanel.hidden = true;
      if (stationTitle) stationTitle.textContent = station.name;
      if (stationMeta) stationMeta.textContent = station.code + ' · station_id: ' + station.id + ' · ' + (station.status === 'open' ? '运营中' : '未启用');
      if (stationFile) stationFile.textContent = '文件：_stations/' + station.slug + '.md';
      if (stationX) stationX.value = station.map.x;
      if (stationY) stationY.value = station.map.y;
      if (stationDx) stationDx.value = station.map.label_dx;
      if (stationDy) stationDy.value = station.map.label_dy;
      if (stationAnchor) stationAnchor.value = station.map.anchor || 'start';
    } else {
      var line = findLine(selected.id);
      if (!line) return;
      if (stationPanel) stationPanel.hidden = true;
      if (linePanel) linePanel.hidden = false;
      if (lineTitle) lineTitle.textContent = line.code + ' · ' + line.name;
      if (lineMeta) lineMeta.textContent = line.status === 'open' ? '运营中 / 可与站点拖动同步' : '在建 / 路径可手动编辑';
      if (linePathInput) linePathInput.value = line.path;
    }
  }

  function toSvgPoint(event) {
    var point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    var matrix = svg.getScreenCTM();
    if (!matrix) return { x: 0, y: 0 };
    return point.matrixTransform(matrix.inverse());
  }

  function startDrag(event, type, id) {
    event.stopPropagation();
    event.preventDefault();
    selected = { type: type === 'label' ? 'station' : type, id: id };
    var station = findStation(id);
    if (!station) return;
    var point = toSvgPoint(event);
    drag = {
      type: type,
      id: id,
      start: point,
      x: Number(station.map.x),
      y: Number(station.map.y),
      dx: Number(station.map.label_dx || 0),
      dy: Number(station.map.label_dy || 0)
    };
    render();
  }

  function onPointerMove(event) {
    if (!drag) return;
    var point = toSvgPoint(event);
    var station = findStation(drag.id);
    if (!station) return;
    if (drag.type === 'label') {
      station.map.label_dx = Math.round(drag.dx + point.x - drag.start.x);
      station.map.label_dy = Math.round(drag.dy + point.y - drag.start.y);
    } else {
      updateStationPosition(drag.id, drag.x + point.x - drag.start.x, drag.y + point.y - drag.start.y);
    }
    render();
  }

  function endDrag() {
    if (!drag) return;
    drag = null;
    setStatus('修改仅保存在当前浏览器。记得复制 YAML。');
  }

  svg.addEventListener('pointerdown', function (event) {
    var stationHit = event.target.closest('[data-station-hit]');
    if (stationHit) {
      startDrag(event, 'station', stationHit.getAttribute('data-station-hit'));
      return;
    }
    var label = event.target.closest('[data-station-label]');
    if (label) {
      startDrag(event, 'label', label.getAttribute('data-station-label'));
      return;
    }
    var lineHit = event.target.closest('[data-line-hit]');
    if (lineHit) {
      selected = { type: 'line', id: lineHit.getAttribute('data-line-hit') };
      render();
      return;
    }
    selected = null;
    render();
  });

  document.addEventListener('pointermove', onPointerMove);
  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', endDrag);
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      selected = null;
      render();
    }
  });

  function bindNumber(input, callback) {
    if (!input) return;
    input.addEventListener('change', function () {
      if (!selected || selected.type !== 'station') return;
      var value = parseFloat(input.value);
      if (isNaN(value)) return;
      callback(findStation(selected.id), value);
      render();
    });
  }

  bindNumber(stationX, function (station, value) { updateStationPosition(station.id, value, station.map.y); });
  bindNumber(stationY, function (station, value) { updateStationPosition(station.id, station.map.x, value); });
  bindNumber(stationDx, function (station, value) { station.map.label_dx = Math.round(value); });
  bindNumber(stationDy, function (station, value) { station.map.label_dy = Math.round(value); });
  if (stationAnchor) {
    stationAnchor.addEventListener('change', function () {
      if (!selected || selected.type !== 'station') return;
      var station = findStation(selected.id);
      if (station) station.map.anchor = stationAnchor.value;
      render();
    });
  }

  var applyLine = document.querySelector('[data-apply-line-path]');
  if (applyLine) {
    applyLine.addEventListener('click', function () {
      if (!selected || selected.type !== 'line' || !linePathInput) return;
      var line = findLine(selected.id);
      if (!line) return;
      line.path = linePathInput.value.trim();
      render();
      setStatus('线路路径已应用到当前草稿。');
    });
  }

  function copyText(text, message) {
    function done() { setStatus(message); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { setStatus('复制失败，请手动选择文本。', true); });
    } else {
      var area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try { document.execCommand('copy'); done(); } catch (error) { setStatus('复制失败。', true); }
      document.body.removeChild(area);
    }
  }

  function stationYaml(station) {
    return '# _stations/' + station.slug + '.md\nmap:\n  x: ' + station.map.x + '\n  y: ' + station.map.y + '\n  label_dx: ' + station.map.label_dx + '\n  label_dy: ' + station.map.label_dy + '\n  anchor: ' + station.map.anchor;
  }

  function allStationsYaml() {
    return stations.map(function (station) {
      return '# ' + station.code + ' / ' + station.name + '\n' + stationYaml(station);
    }).join('\n\n');
  }

  function lineYaml(line) {
    return '# ' + line.code + ' / ' + line.name + '\n- id: ' + line.id + '\n  path: "' + line.path + '"';
  }

  function allLinesYaml() {
    return '# _data/network.yml\n' + lines.map(lineYaml).join('\n\n');
  }

  var copyStation = document.querySelector('[data-copy-station]');
  if (copyStation) {
    copyStation.addEventListener('click', function () {
      if (!selected || selected.type !== 'station') return;
      var station = findStation(selected.id);
      if (station) copyText(stationYaml(station), '已复制 ' + station.name + ' 的 map 字段。');
    });
  }
  var copyLine = document.querySelector('[data-copy-line]');
  if (copyLine) {
    copyLine.addEventListener('click', function () {
      if (!selected || selected.type !== 'line') return;
      var line = findLine(selected.id);
      if (line) copyText(lineYaml(line), '已复制 ' + line.name + ' 的 path 字段。');
    });
  }
  var copyStationsBtn = document.querySelector('[data-editor-copy-stations]');
  if (copyStationsBtn) {
    copyStationsBtn.addEventListener('click', function () { copyText(allStationsYaml(), '已复制全部车站 map 字段。'); });
  }
  var copyLinesBtn = document.querySelector('[data-editor-copy-lines]');
  if (copyLinesBtn) {
    copyLinesBtn.addEventListener('click', function () { copyText(allLinesYaml(), '已复制全部线路 path 字段。'); });
  }

  var download = document.querySelector('[data-editor-download]');
  if (download) {
    download.addEventListener('click', function () {
      var payload = {
        updated: new Date().toISOString(),
        lines: lines.map(function (line) { return { id: line.id, code: line.code, name: line.name, path: line.path }; }),
        stations: stations.map(function (station) {
          return { id: station.id, slug: station.slug, name: station.name, code: station.code, map: station.map };
        })
      };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = 'ratiron-network-draft.json';
      link.click();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      setStatus('已下载草稿 JSON。它不会被站点自动读取。');
    });
  }

  var reset = document.querySelector('[data-editor-reset]');
  if (reset) {
    reset.addEventListener('click', function () {
      data = clone(initial);
      lines = data.lines;
      stations = data.stations;
      selected = null;
      drag = null;
      render();
      setStatus('已重置到打开页面时的状态。');
    });
  }

  fetch('/assets/data/network.json')
    .then(function (response) {
      if (!response.ok) throw new Error('network data unavailable');
      return response.json();
    })
    .then(function (payload) {
      initial = clone(payload);
      data = payload;
      lines = data.lines;
      stations = data.stations;
      render();
      setStatus('已载入 ' + lines.length + ' 条线路 / ' + stations.length + ' 座车站。拖动圆点或站名开始。');
    })
    .catch(function () {
      setStatus('路网数据加载失败。请确认 assets/data/network.json 已构建。', true);
    });
})();
