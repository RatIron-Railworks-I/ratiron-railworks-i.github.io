(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var svg = document.querySelector('[data-svg]');
  if (!svg) return;

  var els = {
    status: document.querySelector('[data-status]'),
    count: document.querySelector('[data-count]'),
    empty: document.querySelector('[data-empty]'),
    stationPanel: document.querySelector('[data-station-panel]'),
    linePanel: document.querySelector('[data-line-panel]'),
    stationTitle: document.querySelector('[data-station-title]'),
    stationMeta: document.querySelector('[data-station-meta]'),
    stationFile: document.querySelector('[data-station-file]'),
    stationX: document.querySelector('[data-station-x]'),
    stationY: document.querySelector('[data-station-y]'),
    stationDx: document.querySelector('[data-station-dx]'),
    stationDy: document.querySelector('[data-station-dy]'),
    stationAnchor: document.querySelector('[data-station-anchor]'),
    stationLines: document.querySelector('[data-station-lines]'),
    deleteStation: document.querySelector('[data-delete-station]'),
    copyStationMd: document.querySelector('[data-copy-station-md]'),
    copyStation: document.querySelector('[data-copy-station]'),
    lineTitle: document.querySelector('[data-line-title]'),
    lineMeta: document.querySelector('[data-line-meta]'),
    linePath: document.querySelector('[data-line-path]'),
    lineStations: document.querySelector('[data-line-stations]'),
    lineHint: document.querySelector('[data-line-hint]'),
    rebuildLine: document.querySelector('[data-rebuild-line]'),
    flattenLine: document.querySelector('[data-flatten-line]'),
    applyLinePath: document.querySelector('[data-apply-line-path]'),
    copyLine: document.querySelector('[data-copy-line]'),
    importBtn: document.querySelector('[data-import]'),
    importInput: document.querySelector('[data-import-input]'),
    addStation: document.querySelector('[data-add-station]'),
    download: document.querySelector('[data-download]'),
    copyStations: document.querySelector('[data-copy-stations]'),
    copyLines: document.querySelector('[data-copy-lines]'),
    reset: document.querySelector('[data-reset]')
  };

  var state = { lines: [], stations: [], updated: '', initial: null };
  var selected = null;
  var drag = null;

  function setStatus(text, isError) {
    if (!els.status) return;
    els.status.textContent = text;
    els.status.classList.toggle('is-error', Boolean(isError));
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

  function num(value, fallback) {
    var parsed = Number(value);
    return isFinite(parsed) ? parsed : fallback;
  }

  function round(value) {
    return Math.round(Number(value) * 10) / 10;
  }

  function fmt(value) {
    var rounded = round(value);
    return String(rounded);
  }

  function findStation(id) {
    return state.stations.find(function (station) { return station.id === id; });
  }

  function findLine(id) {
    return state.lines.find(function (line) { return line.id === id; });
  }

  function stationAt(x, y) {
    return state.stations.find(function (station) {
      return Math.abs(Number(station.map.x) - x) <= 0.75 && Math.abs(Number(station.map.y) - y) <= 0.75;
    });
  }

  /* ---------- SVG path parsing ---------- */

  function tokenizePath(d) {
    var tokens = [];
    var re = /([a-zA-Z])|(-?(?:\d+\.?\d*|\.\d+))/g;
    var match;
    while ((match = re.exec(String(d || '')))) {
      tokens.push(match[1] ? match[1] : parseFloat(match[2]));
    }
    return tokens;
  }

  function parseEditablePath(d) {
    var tokens = tokenizePath(d);
    if (!tokens.length) return { ok: false, curved: false, points: null };
    if (typeof tokens[0] !== 'string' || tokens[0].toUpperCase() !== 'M') {
      return { ok: false, curved: false, points: null };
    }
    var points = [];
    var cur = { x: 0, y: 0 };
    var cmd = null;
    var i = 0;
    while (i < tokens.length) {
      if (typeof tokens[i] === 'string') {
        cmd = tokens[i];
        var upper = cmd.toUpperCase();
        if (upper !== 'M' && upper !== 'L') return { ok: false, curved: true, points: null };
        i += 1;
        continue;
      }
      if (!cmd) return { ok: false, curved: false, points: null };
      var upperCmd = cmd.toUpperCase();
      if (upperCmd !== 'M' && upperCmd !== 'L') return { ok: false, curved: true, points: null };
      var x = Number(tokens[i]);
      var y = Number(tokens[i + 1]);
      if (!isFinite(x) || !isFinite(y)) return { ok: false, curved: false, points: null };
      var relative = cmd === cmd.toLowerCase();
      cur = {
        x: relative ? cur.x + x : x,
        y: relative ? cur.y + y : y
      };
      points.push({ x: cur.x, y: cur.y });
      if (upperCmd === 'M') cmd = relative ? 'l' : 'L';
      i += 2;
    }
    if (points.length < 2) return { ok: false, curved: false, points: null };
    return { ok: true, curved: false, points: points };
  }

  function flattenPath(d) {
    var tokens = tokenizePath(d);
    if (!tokens.length) return null;
    var points = [];
    var cmd = null;
    var cur = { x: 0, y: 0 };
    var start = null;
    var firstMove = true;
    var i = 0;

    function pair(index) {
      return { x: Number(tokens[index]), y: Number(tokens[index + 1]) };
    }

    while (i < tokens.length) {
      if (typeof tokens[i] === 'string') {
        cmd = tokens[i];
        i += 1;
        if (cmd.toUpperCase() === 'Z') {
          if (start) points.push({ x: start.x, y: start.y });
          break;
        }
        continue;
      }
      if (!cmd) return null;
      var upper = cmd.toUpperCase();
      var relative = cmd === cmd.toLowerCase();

      if (upper === 'M' || upper === 'L') {
        var p = pair(i);
        if (!isFinite(p.x) || !isFinite(p.y)) return null;
        cur = {
          x: relative ? cur.x + p.x : p.x,
          y: relative ? cur.y + p.y : p.y
        };
        if (upper === 'M' && firstMove) start = { x: cur.x, y: cur.y };
        firstMove = false;
        points.push({ x: cur.x, y: cur.y });
        if (upper === 'M') cmd = relative ? 'l' : 'L';
        i += 2;
        continue;
      }

      if (upper === 'C') {
        var c1 = pair(i);
        var c2 = pair(i + 2);
        var end = pair(i + 4);
        if (![c1.x, c1.y, c2.x, c2.y, end.x, end.y].every(isFinite)) return null;
        var base = { x: cur.x, y: cur.y };
        var p1 = { x: relative ? base.x + c1.x : c1.x, y: relative ? base.y + c1.y : c1.y };
        var p2 = { x: relative ? base.x + c2.x : c2.x, y: relative ? base.y + c2.y : c2.y };
        var p3 = { x: relative ? base.x + end.x : end.x, y: relative ? base.y + end.y : end.y };
        var steps = 12;
        for (var step = 1; step <= steps; step += 1) {
          var t = step / steps;
          var mt = 1 - t;
          points.push({
            x: round(mt * mt * mt * base.x + 3 * mt * mt * t * p1.x + 3 * mt * t * t * p2.x + t * t * t * p3.x),
            y: round(mt * mt * mt * base.y + 3 * mt * mt * t * p1.y + 3 * mt * t * t * p2.y + t * t * t * p3.y)
          });
        }
        cur = p3;
        i += 6;
        continue;
      }

      return null;
    }

    return points.length >= 2 ? points : null;
  }

  function pathFromPoints(points) {
    return points.map(function (point, index) {
      return (index === 0 ? 'M' : 'L') + fmt(point.x) + ' ' + fmt(point.y);
    }).join(' ');
  }

  function closestSegment(points, x, y) {
    var best = { index: -1, t: 0, x: 0, y: 0, distance: Infinity };
    for (var i = 0; i < points.length - 1; i += 1) {
      var a = points[i];
      var b = points[i + 1];
      var dx = b.x - a.x;
      var dy = b.y - a.y;
      var lengthSq = dx * dx + dy * dy;
      var t = lengthSq ? ((x - a.x) * dx + (y - a.y) * dy) / lengthSq : 0;
      t = Math.max(0, Math.min(1, t));
      var px = a.x + dx * t;
      var py = a.y + dy * t;
      var distance = (px - x) * (px - x) + (py - y) * (py - y);
      if (distance < best.distance) {
        best = { index: i, t: t, x: px, y: py, distance: distance };
      }
    }
    return best;
  }

  /* ---------- data ---------- */

  function normalizeData(payload) {
    if (!payload || !Array.isArray(payload.lines) || !Array.isArray(payload.stations)) {
      throw new Error('数据需要包含 lines 与 stations 数组');
    }
    return {
      updated: payload.updated || '',
      lines: payload.lines.map(function (line) {
        return Object.assign({}, line, {
          path: String(line.path || '').trim(),
          stations: Array.isArray(line.stations) ? line.stations.slice() : []
        });
      }),
      stations: payload.stations.map(function (station) {
        var map = station.map || {};
        return Object.assign({}, station, {
          map: {
            x: num(map.x, 600),
            y: num(map.y, 410),
            label_dx: num(map.label_dx, 16),
            label_dy: num(map.label_dy, -12),
            anchor: map.anchor || 'start'
          },
          lines: Array.isArray(station.lines) ? station.lines.slice() : []
        });
      })
    };
  }

  function loadData(payload, source) {
    var normalized;
    try {
      normalized = normalizeData(payload);
    } catch (error) {
      setStatus('载入失败：' + error.message, true);
      return;
    }
    state.lines = normalized.lines;
    state.stations = normalized.stations;
    state.updated = normalized.updated;
    state.initial = clone(normalized);
    selected = null;
    drag = null;
    render();
    setStatus('已载入 ' + state.lines.length + ' 条线路 / ' + state.stations.length + ' 座车站 · ' + source);
  }

  /* ---------- rendering ---------- */

  function drawBackground() {
    var defs = svgEl('defs');
    var pattern = svgEl('pattern', { id: 'workbench-grid', width: 20, height: 20, patternUnits: 'userSpaceOnUse' });
    pattern.appendChild(svgEl('path', { d: 'M20 0H0V20', fill: 'none', stroke: '#5f655c', 'stroke-opacity': '.1' }));
    defs.appendChild(pattern);
    svg.appendChild(defs);

    svg.appendChild(svgEl('rect', { width: 1200, height: 820, fill: '#fbf7ed' }));
    svg.appendChild(svgEl('rect', { width: 1200, height: 820, fill: 'url(#workbench-grid)' }));
    svg.appendChild(svgEl('rect', { x: 24, y: 24, width: 1152, height: 772, fill: 'none', stroke: '#414840', 'stroke-opacity': '.38' }));
    svg.appendChild(svgEl('text', {
      x: 44, y: 58, fill: '#b54831',
      'font-family': 'Cascadia Mono, Consolas, monospace',
      'font-size': 9, 'letter-spacing': 1.5,
      text: 'RATIRON RAILWORKS I / MAP WORKBENCH'
    }));
    svg.appendChild(svgEl('text', {
      x: 44, y: 84, fill: '#252a25',
      'font-family': 'Noto Serif SC, Songti SC, serif',
      'font-size': 21, 'letter-spacing': 2,
      text: '鼠铁路网 · 编辑视图'
    }));
    if (!state.lines.length) {
      svg.appendChild(svgEl('text', {
        x: 600, y: 420, fill: '#6f7469', 'text-anchor': 'middle',
        'font-family': 'Noto Sans SC, PingFang SC, sans-serif',
        'font-size': 14,
        text: '请导入 network.json 开始编辑'
      }));
    }
  }

  function drawLines() {
    state.lines.forEach(function (line) {
      var isSelected = selected && selected.type === 'line' && selected.id === line.id;
      var group = svgEl('g', { 'data-line-group': line.id });
      group.appendChild(svgEl('path', {
        d: line.path, fill: 'none', stroke: '#fbf7ed',
        'stroke-width': 14, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
        'pointer-events': 'none'
      }));
      group.appendChild(svgEl('path', {
        d: line.path, fill: 'none', stroke: line.color || '#b54831',
        'stroke-width': line.status === 'construction' ? 4 : 5,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round',
        'stroke-dasharray': line.status === 'construction' ? '12 9' : '',
        class: 'map-line' + (isSelected ? ' is-selected' : ''),
        'pointer-events': 'none'
      }));
      group.appendChild(svgEl('path', {
        d: line.path, fill: 'none', stroke: 'transparent',
        'stroke-width': 18, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
        'pointer-events': 'stroke', 'data-line-hit': line.id
      }));
      svg.appendChild(group);
    });
  }

  function drawStations() {
    state.stations.forEach(function (station) {
      var map = station.map;
      var isSelected = selected && selected.type === 'station' && selected.id === station.id;
      var group = svgEl('g', {
        class: 'station' + (station.status === 'construction' ? ' is-construction' : '') + (isSelected ? ' is-selected' : ''),
        'data-station-group': station.id
      });
      if (station.interchange) {
        group.appendChild(svgEl('circle', {
          cx: map.x, cy: map.y, r: 14, fill: 'none',
          stroke: station.color || '#b54831', 'stroke-width': 1,
          'stroke-dasharray': '2 3', opacity: '.6'
        }));
      }
      group.appendChild(svgEl('circle', {
        cx: map.x, cy: map.y, r: 20, fill: 'transparent',
        class: 'station__hit', 'data-station-hit': station.id
      }));
      group.appendChild(svgEl('circle', {
        cx: map.x, cy: map.y, r: 6.5,
        class: 'station__dot', 'data-station-hit': station.id
      }));
      group.appendChild(svgEl('text', {
        x: Number(map.x) + Number(map.label_dx || 0),
        y: Number(map.y) + Number(map.label_dy || 0),
        'text-anchor': map.anchor || 'start',
        class: 'station__label',
        'data-station-label': station.id,
        text: station.name
      }));
      svg.appendChild(group);
    });
  }

  function drawBends() {
    if (!selected || selected.type !== 'line') return;
    var line = findLine(selected.id);
    if (!line) return;
    var parsed = parseEditablePath(line.path);
    if (!parsed.ok) return;
    var points = parsed.points;

    for (var i = 0; i < points.length - 1; i += 1) {
      var a = points[i];
      var b = points[i + 1];
      var mx = round((a.x + b.x) / 2);
      var my = round((a.y + b.y) / 2);
      var addGroup = svgEl('g', { 'data-add-bend': i, 'data-add-line': line.id });
      addGroup.appendChild(svgEl('circle', { cx: mx, cy: my, r: 12, class: 'add-handle__hit' }));
      addGroup.appendChild(svgEl('circle', { cx: mx, cy: my, r: 6, class: 'add-handle' }));
      addGroup.appendChild(svgEl('circle', { cx: mx, cy: my, r: 1.6, fill: '#65764d', 'pointer-events': 'none' }));
      svg.appendChild(addGroup);
    }

    points.forEach(function (point, index) {
      if (stationAt(point.x, point.y)) return;
      var bendGroup = svgEl('g', { 'data-bend-index': index, 'data-bend-line': line.id });
      bendGroup.appendChild(svgEl('rect', {
        x: point.x - 10, y: point.y - 10, width: 20, height: 20,
        class: 'bend-handle__hit'
      }));
      bendGroup.appendChild(svgEl('rect', {
        x: point.x - 5, y: point.y - 5, width: 10, height: 10,
        class: 'bend-handle'
      }));
      svg.appendChild(bendGroup);
    });
  }

  function updateCount() {
    if (!els.count) return;
    els.count.textContent = state.lines.length + ' 条线路 · ' + state.stations.length + ' 座车站' + (state.updated ? ' · ' + state.updated : '');
  }

  function render() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    drawBackground();
    drawLines();
    drawStations();
    drawBends();
    updateCount();
    renderInspector();
  }

  function renderInspector() {
    if (!selected) {
      if (els.empty) els.empty.hidden = false;
      if (els.stationPanel) els.stationPanel.hidden = true;
      if (els.linePanel) els.linePanel.hidden = true;
      return;
    }
    if (els.empty) els.empty.hidden = true;

    if (selected.type === 'station') {
      var station = findStation(selected.id);
      if (!station) {
        selected = null;
        renderInspector();
        return;
      }
      if (els.stationPanel) els.stationPanel.hidden = false;
      if (els.linePanel) els.linePanel.hidden = true;
      if (els.stationTitle) els.stationTitle.textContent = station.name || station.id;
      if (els.stationMeta) {
        els.stationMeta.textContent = (station.code || '—') + ' · station_id: ' + station.id + ' · ' + (station.status === 'open' ? '运营中' : '未启用');
      }
      if (els.stationFile) els.stationFile.textContent = '文件：_stations/' + (station.slug || '??-') + '.md';
      if (els.stationX) els.stationX.value = station.map.x;
      if (els.stationY) els.stationY.value = station.map.y;
      if (els.stationDx) els.stationDx.value = station.map.label_dx;
      if (els.stationDy) els.stationDy.value = station.map.label_dy;
      if (els.stationAnchor) els.stationAnchor.value = station.map.anchor || 'start';
      renderLineChecks(station);
      if (els.deleteStation) els.deleteStation.hidden = !station.isNew;
      if (els.copyStationMd) els.copyStationMd.hidden = !station.isNew;
      return;
    }

    var line = findLine(selected.id);
    if (!line) {
      selected = null;
      renderInspector();
      return;
    }
    if (els.stationPanel) els.stationPanel.hidden = true;
    if (els.linePanel) els.linePanel.hidden = false;
    var parsed = parseEditablePath(line.path);
    if (els.lineTitle) els.lineTitle.textContent = (line.code || '—') + ' · ' + (line.name || line.id);
    if (els.lineMeta) {
      els.lineMeta.textContent = (line.status === 'open' ? '运营中' : '在建') + ' · ' +
        (parsed.ok ? '折线路径，可直接编辑' : '曲线路径，需展开') + ' · ' +
        (line.stations || []).length + ' 座车站';
    }
    if (els.linePath) els.linePath.value = line.path;
    if (els.lineStations) {
      els.lineStations.innerHTML = '';
      if (!line.stations || !line.stations.length) {
        var emptyChip = document.createElement('span');
        emptyChip.className = 'is-empty';
        emptyChip.textContent = '尚未接入车站';
        els.lineStations.appendChild(emptyChip);
      } else {
        line.stations.forEach(function (id, index) {
          var station = findStation(id);
          var chip = document.createElement('span');
          chip.textContent = (index + 1) + '. ' + (station ? station.name : id);
          chip.title = station ? '选中 ' + station.name : id;
          if (station) {
            chip.style.cursor = 'pointer';
            chip.addEventListener('click', function () {
              selected = { type: 'station', id: station.id };
              render();
            });
          }
          els.lineStations.appendChild(chip);
        });
      }
    }
    if (els.flattenLine) els.flattenLine.hidden = parsed.ok;
    if (els.rebuildLine) els.rebuildLine.disabled = (line.stations || []).length < 2;
    if (els.lineHint) {
      els.lineHint.textContent = parsed.ok
        ? '折线路径：选中线路后在图上拖动方形弯点，右键弯点删除；拖动线段中点的小圆可插入新弯点。'
        : '曲线路径（C 命令）不能直接拖动弯点。点「展开曲线为折线」后即可编辑，展开会重置为折线。';
    }
  }

  function renderLineChecks(station) {
    if (!els.stationLines) return;
    els.stationLines.innerHTML = '';
    state.lines.forEach(function (line) {
      var label = document.createElement('label');
      label.className = 'line-check';
      var checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = (station.lines || []).indexOf(line.id) !== -1;
      checkbox.addEventListener('change', function () {
        toggleStationLine(station, line, checkbox.checked);
      });
      var name = document.createElement('span');
      name.textContent = line.name || line.id;
      var code = document.createElement('span');
      code.className = 'line-check__code';
      code.textContent = line.code || line.id;
      label.appendChild(checkbox);
      label.appendChild(name);
      label.appendChild(code);
      els.stationLines.appendChild(label);
    });
  }

  /* ---------- geometry edits ---------- */

  function updateStationPosition(id, x, y) {
    var station = findStation(id);
    if (!station) return;
    var oldX = Number(station.map.x);
    var oldY = Number(station.map.y);
    station.map.x = Math.round(x);
    station.map.y = Math.round(y);
    state.lines.forEach(function (line) {
      var parsed = parseEditablePath(line.path);
      if (!parsed.ok) return;
      var changed = false;
      parsed.points.forEach(function (point) {
        if (Math.abs(point.x - oldX) <= 0.75 && Math.abs(point.y - oldY) <= 0.75) {
          point.x = station.map.x;
          point.y = station.map.y;
          changed = true;
        }
      });
      if (changed) line.path = pathFromPoints(parsed.points);
    });
  }

  function syncLineStations(line) {
    var parsed = parseEditablePath(line.path);
    if (!parsed.ok) return;
    var ids = [];
    parsed.points.forEach(function (point) {
      var station = stationAt(point.x, point.y);
      if (station && ids.indexOf(station.id) === -1) ids.push(station.id);
    });
    line.stations = ids;
  }

  function addStationToLineGeometry(line, station) {
    var parsed = parseEditablePath(line.path);
    if (!parsed.ok) return false;
    var points = parsed.points;
    var already = points.some(function (point) {
      return Math.abs(point.x - station.map.x) <= 0.75 && Math.abs(point.y - station.map.y) <= 0.75;
    });
    if (!already) {
      var segment = closestSegment(points, station.map.x, station.map.y);
      if (segment.index < 0) return false;
      var insertAt = segment.t > 0.5 ? segment.index + 2 : segment.index + 1;
      points.splice(insertAt, 0, { x: station.map.x, y: station.map.y });
      line.path = pathFromPoints(points);
    }
    syncLineStations(line);
    return true;
  }

  function removeStationFromLineGeometry(line, station) {
    var parsed = parseEditablePath(line.path);
    if (!parsed.ok) return;
    var points = parsed.points.filter(function (point) {
      return !(Math.abs(point.x - station.map.x) <= 0.75 && Math.abs(point.y - station.map.y) <= 0.75);
    });
    if (points.length >= 2) {
      line.path = pathFromPoints(points);
      syncLineStations(line);
    }
  }

  function ensureEditable(line) {
    if (parseEditablePath(line.path).ok) return true;
    if (!window.confirm('这条线是曲线路径。展开为折线后才能接入或移除车站，继续吗？')) return false;
    var points = flattenPath(line.path);
    if (!points) return false;
    line.path = pathFromPoints(points);
    return true;
  }

  function toggleStationLine(station, line, on) {
    if (on) {
      if ((station.lines || []).indexOf(line.id) === -1) station.lines.push(line.id);
      if ((line.stations || []).indexOf(station.id) === -1) {
        if (!ensureEditable(line)) {
          station.lines = station.lines.filter(function (id) { return id !== line.id; });
          render();
          return;
        }
        line.stations.push(station.id);
        addStationToLineGeometry(line, station);
      }
      setStatus('已把 ' + station.name + ' 接入 ' + line.name + '。');
    } else {
      station.lines = (station.lines || []).filter(function (id) { return id !== line.id; });
      line.stations = (line.stations || []).filter(function (id) { return id !== station.id; });
      removeStationFromLineGeometry(line, station);
      setStatus('已把 ' + station.name + ' 从 ' + line.name + ' 移除。');
    }
    render();
  }

  /* ---------- interaction ---------- */

  function toSvgPoint(event) {
    var point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    var matrix = svg.getScreenCTM();
    if (!matrix) return { x: 0, y: 0 };
    return point.matrixTransform(matrix.inverse());
  }

  function startStationDrag(event, type, id) {
    event.preventDefault();
    event.stopPropagation();
    var station = findStation(id);
    if (!station) return;
    selected = { type: 'station', id: id };
    var point = toSvgPoint(event);
    drag = {
      type: type,
      id: id,
      start: point,
      x: Number(station.map.x),
      y: Number(station.map.y),
      dx: Number(station.map.label_dx || 0),
      dy: Number(station.map.label_dy || 0),
      moved: false
    };
    render();
  }

  function startBendDrag(event, lineId, index) {
    event.preventDefault();
    event.stopPropagation();
    var line = findLine(lineId);
    if (!line) return;
    var parsed = parseEditablePath(line.path);
    if (!parsed.ok || !parsed.points[index]) return;
    selected = { type: 'line', id: lineId };
    var point = toSvgPoint(event);
    drag = {
      type: 'bend',
      lineId: lineId,
      index: index,
      start: point,
      x: Number(parsed.points[index].x),
      y: Number(parsed.points[index].y),
      moved: false
    };
    render();
  }

  function addBendAt(event, lineId, segmentIndex) {
    event.preventDefault();
    event.stopPropagation();
    var line = findLine(lineId);
    if (!line) return;
    var parsed = parseEditablePath(line.path);
    if (!parsed.ok) return;
    var a = parsed.points[segmentIndex];
    var b = parsed.points[segmentIndex + 1];
    if (!a || !b) return;
    var point = { x: round((a.x + b.x) / 2), y: round((a.y + b.y) / 2) };
    parsed.points.splice(segmentIndex + 1, 0, point);
    line.path = pathFromPoints(parsed.points);
    selected = { type: 'line', id: lineId };
    drag = {
      type: 'bend',
      lineId: lineId,
      index: segmentIndex + 1,
      start: toSvgPoint(event),
      x: point.x,
      y: point.y,
      moved: false
    };
    render();
    setStatus('已插入弯点。拖动调整位置，右键删除。');
  }

  function removeBend(lineId, index) {
    var line = findLine(lineId);
    if (!line) return;
    var parsed = parseEditablePath(line.path);
    if (!parsed.ok) return;
    var point = parsed.points[index];
    if (!point) return;
    if (stationAt(point.x, point.y)) {
      setStatus('车站节点不能作为弯点删除。', true);
      return;
    }
    if (parsed.points.length <= 2) {
      setStatus('至少保留两个节点。', true);
      return;
    }
    parsed.points.splice(index, 1);
    line.path = pathFromPoints(parsed.points);
    selected = { type: 'line', id: lineId };
    render();
    setStatus('已删除弯点。');
  }

  function endDrag() {
    if (!drag) return;
    var moved = drag.moved;
    var type = drag.type;
    drag = null;
    if (!moved) return;
    setStatus(type === 'bend' ? '弯点已移动。右键可删除。' : '车站已移动。记得同步 YAML。');
  }

  function onPointerMove(event) {
    if (!drag) return;
    var point = toSvgPoint(event);
    if (drag.type === 'station' || drag.type === 'label') {
      var station = findStation(drag.id);
      if (!station) return;
      if (drag.type === 'label') {
        station.map.label_dx = Math.round(drag.dx + point.x - drag.start.x);
        station.map.label_dy = Math.round(drag.dy + point.y - drag.start.y);
      } else {
        updateStationPosition(drag.id, drag.x + point.x - drag.start.x, drag.y + point.y - drag.start.y);
      }
    } else if (drag.type === 'bend') {
      var line = findLine(drag.lineId);
      if (!line) return;
      var parsed = parseEditablePath(line.path);
      if (!parsed.ok || !parsed.points[drag.index]) return;
      parsed.points[drag.index].x = round(drag.x + point.x - drag.start.x);
      parsed.points[drag.index].y = round(drag.y + point.y - drag.start.y);
      line.path = pathFromPoints(parsed.points);
    } else {
      return;
    }
    drag.moved = true;
    render();
  }

  svg.addEventListener('pointerdown', function (event) {
    var addHandle = event.target.closest('[data-add-bend]');
    if (addHandle) {
      addBendAt(event, addHandle.getAttribute('data-add-line'), Number(addHandle.getAttribute('data-add-bend')));
      return;
    }

    var bendHandle = event.target.closest('[data-bend-index]');
    if (bendHandle) {
      startBendDrag(event, bendHandle.getAttribute('data-bend-line'), Number(bendHandle.getAttribute('data-bend-index')));
      return;
    }

    var stationHit = event.target.closest('[data-station-hit]');
    if (stationHit) {
      startStationDrag(event, 'station', stationHit.getAttribute('data-station-hit'));
      return;
    }

    var label = event.target.closest('[data-station-label]');
    if (label) {
      startStationDrag(event, 'label', label.getAttribute('data-station-label'));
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

  svg.addEventListener('dblclick', function (event) {
    var bendHandle = event.target.closest('[data-bend-index]');
    if (!bendHandle) return;
    event.preventDefault();
    event.stopPropagation();
    removeBend(bendHandle.getAttribute('data-bend-line'), Number(bendHandle.getAttribute('data-bend-index')));
  });

  svg.addEventListener('contextmenu', function (event) {
    var bendHandle = event.target.closest('[data-bend-index]');
    if (!bendHandle) return;
    event.preventDefault();
    removeBend(bendHandle.getAttribute('data-bend-line'), Number(bendHandle.getAttribute('data-bend-index')));
  });

  document.addEventListener('pointermove', onPointerMove);
  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', endDrag);

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      selected = null;
      drag = null;
      render();
      setStatus('已取消选择。');
    }
  });

  /* ---------- inspector fields ---------- */

  function bindNumber(input, callback) {
    if (!input) return;
    input.addEventListener('change', function () {
      if (!selected || selected.type !== 'station') return;
      var station = findStation(selected.id);
      if (!station) return;
      var value = parseFloat(input.value);
      if (!isFinite(value)) return;
      callback(station, value);
      render();
    });
  }

  bindNumber(els.stationX, function (station, value) {
    updateStationPosition(station.id, value, station.map.y);
  });
  bindNumber(els.stationY, function (station, value) {
    updateStationPosition(station.id, station.map.x, value);
  });
  bindNumber(els.stationDx, function (station, value) { station.map.label_dx = Math.round(value); });
  bindNumber(els.stationDy, function (station, value) { station.map.label_dy = Math.round(value); });

  if (els.stationAnchor) {
    els.stationAnchor.addEventListener('change', function () {
      if (!selected || selected.type !== 'station') return;
      var station = findStation(selected.id);
      if (station) station.map.anchor = els.stationAnchor.value;
      render();
    });
  }

  if (els.applyLinePath) {
    els.applyLinePath.addEventListener('click', function () {
      if (!selected || selected.type !== 'line' || !els.linePath) return;
      var line = findLine(selected.id);
      if (!line) return;
      var value = els.linePath.value.trim();
      if (!/^[Mm]\s*-?[0-9.]/.test(value)) {
        setStatus('路径需要以 M x y 开头。', true);
        return;
      }
      line.path = value;
      render();
      setStatus(parseEditablePath(value).ok ? '已应用手写折线路径。' : '已应用路径；曲线路径不能拖动弯点。');
    });
  }

  if (els.rebuildLine) {
    els.rebuildLine.addEventListener('click', function () {
      if (!selected || selected.type !== 'line') return;
      var line = findLine(selected.id);
      if (!line) return;
      var points = (line.stations || []).map(function (id) {
        var station = findStation(id);
        return station ? { x: station.map.x, y: station.map.y } : null;
      }).filter(Boolean);
      if (points.length < 2) {
        setStatus('该线少于两座车站，仍需手写 path。', true);
        return;
      }
      line.path = pathFromPoints(points);
      render();
      setStatus('已按站序重建 ' + line.name + ' 的折线，原有弯点已清除。');
    });
  }

  if (els.flattenLine) {
    els.flattenLine.addEventListener('click', function () {
      if (!selected || selected.type !== 'line') return;
      var line = findLine(selected.id);
      if (!line) return;
      var points = flattenPath(line.path);
      if (!points) {
        setStatus('无法解析这条曲线路径。', true);
        return;
      }
      if (!window.confirm('展开后曲线会变成多段折线，可以拖动弯点，但不再保留 C 命令。继续吗？')) return;
      line.path = pathFromPoints(points);
      render();
      setStatus('已展开为折线。现在可以拖动方形弯点，右键删除。');
    });
  }

  /* ---------- clipboard / export ---------- */

  function copyText(text, message) {
    function done() { setStatus(message); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallbackCopy(text, message);
      });
    } else {
      fallbackCopy(text, message);
    }
  }

  function fallbackCopy(text, message) {
    var area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy');
      setStatus(message);
    } catch (error) {
      setStatus('复制失败，请手动选择文本。', true);
    }
    document.body.removeChild(area);
  }

  function quote(value) {
    return JSON.stringify(String(value == null ? '' : value));
  }

  function stationYaml(station) {
    var ids = station.lines || [];
    var labels = ids.map(function (id) {
      var line = findLine(id);
      return line ? line.code : id;
    });
    return '# _stations/' + (station.slug || '??-') + '.md\n' +
      'station_id: ' + quote(station.id) + '\n' +
      'line_ids: [' + ids.join(', ') + ']\n' +
      'line_labels: [' + labels.join(', ') + ']\n' +
      'map:\n' +
      '  x: ' + station.map.x + '\n' +
      '  y: ' + station.map.y + '\n' +
      '  label_dx: ' + station.map.label_dx + '\n' +
      '  label_dy: ' + station.map.label_dy + '\n' +
      '  anchor: ' + (station.map.anchor || 'start');
  }

  function allStationsYaml() {
    return '# 站点坐标与线路归属。逐站替换 _stations/*.md 的同名字段。\n\n' +
      state.stations.map(function (station) {
        return stationYaml(station);
      }).join('\n\n');
  }

  function lineYaml(line) {
    return '# ' + (line.code || '') + ' / ' + (line.name || line.id) + '\n' +
      'path: ' + quote(line.path) + '\n' +
      'stations: [' + (line.stations || []).join(', ') + ']';
  }

  function allLinesYaml() {
    return '# 只替换 _data/network.yml 中每条线的 path 与 stations 字段。\n\n' +
      state.lines.map(function (line) {
        return '- id: ' + line.id + '\n  ' + lineYaml(line).split('\n').join('\n  ');
      }).join('\n\n');
  }

  function stationMarkdown(station) {
    var ids = station.lines || [];
    var labels = ids.map(function (id) {
      var line = findLine(id);
      return line ? line.code : id;
    });
    var lineNames = ids.map(function (id) {
      var line = findLine(id);
      return line ? line.name : id;
    });
    return '---\n' +
      'title: ' + station.name + '\n' +
      'title_en: ' + String(station.name).toUpperCase() + '\n' +
      'code: ' + station.code + '\n' +
      'station_id: ' + quote(station.id) + '\n' +
      'order: ' + (state.stations.length + 1) + '\n' +
      'line_ids: [' + ids.join(', ') + ']\n' +
      'line_labels: [' + labels.join(', ') + ']\n' +
      'station_type: 中间站\n' +
      'status: construction\n' +
      'status_text: 未启用\n' +
      'opened: "待定"\n' +
      'zone: ' + (station.zone || '待定') + '\n' +
      'coords: ' + quote(station.coords || 'X 0 / Z 0') + '\n' +
      'platforms: 2\n' +
      'tracks: 2\n' +
      'interchange: false\n' +
      'map:\n' +
      '  x: ' + station.map.x + '\n' +
      '  y: ' + station.map.y + '\n' +
      '  label_dx: ' + station.map.label_dx + '\n' +
      '  label_dy: ' + station.map.label_dy + '\n' +
      '  anchor: ' + (station.map.anchor || 'start') + '\n' +
      'facilities: [站台, 雨棚]\n' +
      'connections: [' + lineNames.join(', ') + ']\n' +
      'summary: 待补充。\n' +
      'description: 待补充。\n' +
      '---\n\n' +
      '## 站台与设施\n\n待补充。\n\n' +
      '## 周边\n\n待补充。\n';
  }

  if (els.copyStation) {
    els.copyStation.addEventListener('click', function () {
      if (!selected || selected.type !== 'station') return;
      var station = findStation(selected.id);
      if (station) copyText(stationYaml(station), '已复制 ' + station.name + ' 的 YAML 字段。');
    });
  }

  if (els.copyStationMd) {
    els.copyStationMd.addEventListener('click', function () {
      if (!selected || selected.type !== 'station') return;
      var station = findStation(selected.id);
      if (station && station.isNew) {
        copyText(stationMarkdown(station), '已复制新站 Markdown，保存为 _stations/99-' + station.id + '.md。');
      }
    });
  }

  if (els.copyLine) {
    els.copyLine.addEventListener('click', function () {
      if (!selected || selected.type !== 'line') return;
      var line = findLine(selected.id);
      if (line) copyText(lineYaml(line), '已复制 ' + line.name + ' 的 path 与 stations。');
    });
  }

  if (els.copyStations) {
    els.copyStations.addEventListener('click', function () {
      copyText(allStationsYaml(), '已复制全部车站的 YAML 字段。');
    });
  }

  if (els.copyLines) {
    els.copyLines.addEventListener('click', function () {
      copyText(allLinesYaml(), '已复制全部线路的 path 与 stations。');
    });
  }

  if (els.download) {
    els.download.addEventListener('click', function () {
      if (!state.lines.length) {
        setStatus('还没有可导出的数据。', true);
        return;
      }
      var payload = {
        updated: state.updated,
        lines: state.lines.map(function (line) {
          return clone(line);
        }),
        stations: state.stations.map(function (station) {
          var copy = clone(station);
          delete copy.isNew;
          return copy;
        })
      };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = 'ratiron-network-draft.json';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      setStatus('已下载 ratiron-network-draft.json。下次可以重新导入继续改。');
    });
  }

  /* ---------- add / delete / reset ---------- */

  if (els.addStation) {
    els.addStation.addEventListener('click', function () {
      if (!state.lines.length) {
        setStatus('先导入路网数据。', true);
        return;
      }
      var name = window.prompt('新站站名：', '新车站');
      if (!name) return;
      var id = window.prompt('station_id（小写字母、数字、连字符，线路站序会使用它）：', 'new-station');
      if (!id || !/^[a-z0-9-]+$/.test(id)) {
        setStatus('station_id 只能使用小写字母、数字和连字符。', true);
        return;
      }
      if (findStation(id)) {
        setStatus('station_id 已存在。', true);
        return;
      }
      var code = window.prompt('车站编号：', 'S-' + String(state.stations.length + 1).padStart(2, '0'));
      if (!code) return;

      var line = selected && selected.type === 'line' ? findLine(selected.id) : null;
      if (!line && selected && selected.type === 'station') {
        var current = findStation(selected.id);
        line = current ? state.lines.find(function (item) {
          return (current.lines || []).indexOf(item.id) !== -1;
        }) : null;
      }
      if (!line) line = state.lines[0];
      if (!line) {
        setStatus('没有可用线路。', true);
        return;
      }
      if (!ensureEditable(line)) return;

      var parsed = parseEditablePath(line.path);
      if (!parsed.ok) {
        setStatus('线路路径无法解析。', true);
        return;
      }
      var segment = closestSegment(parsed.points, 600, 410);
      var x = 600;
      var y = 410;
      if (segment.index >= 0) {
        x = round((parsed.points[segment.index].x + parsed.points[segment.index + 1].x) / 2);
        y = round((parsed.points[segment.index].y + parsed.points[segment.index + 1].y) / 2);
      }

      var station = {
        id: id,
        slug: '99-' + id,
        name: name,
        code: code,
        status: 'construction',
        interchange: false,
        lines: [line.id],
        zone: '待定',
        coords: 'X 0 / Z 0',
        map: { x: x, y: y, label_dx: 16, label_dy: -12, anchor: 'start' },
        isNew: true
      };
      state.stations.push(station);
      if ((line.stations || []).indexOf(id) === -1) line.stations.push(id);
      addStationToLineGeometry(line, station);
      selected = { type: 'station', id: id };
      render();
      setStatus('已新增 ' + name + ' 并接入 ' + line.name + '。拖动调整位置，再复制 Markdown。');
    });
  }

  if (els.deleteStation) {
    els.deleteStation.addEventListener('click', function () {
      if (!selected || selected.type !== 'station') return;
      var station = findStation(selected.id);
      if (!station || !station.isNew) return;
      if (!window.confirm('从草稿移除 ' + station.name + '？')) return;
      var map = { x: station.map.x, y: station.map.y };
      state.stations = state.stations.filter(function (item) { return item.id !== station.id; });
      state.lines.forEach(function (line) {
        line.stations = (line.stations || []).filter(function (id) { return id !== station.id; });
        var parsed = parseEditablePath(line.path);
        if (!parsed.ok) return;
        var points = parsed.points.filter(function (point) {
          return !(Math.abs(point.x - map.x) <= 0.75 && Math.abs(point.y - map.y) <= 0.75);
        });
        if (points.length >= 2) {
          line.path = pathFromPoints(points);
          syncLineStations(line);
        }
      });
      selected = null;
      render();
      setStatus('已从草稿移除 ' + station.name + '。');
    });
  }

  if (els.reset) {
    els.reset.addEventListener('click', function () {
      if (!state.initial) return;
      if (!window.confirm('重置到本次载入时的状态？未导出的修改会丢失。')) return;
      var copy = clone(state.initial);
      state.lines = copy.lines;
      state.stations = copy.stations;
      state.updated = copy.updated;
      selected = null;
      drag = null;
      render();
      setStatus('已重置到载入时的状态。');
    });
  }

  /* ---------- import ---------- */

  function importFile(file) {
    if (!file) return;
    if (!/\.json$/i.test(file.name) && file.type !== 'application/json') {
      setStatus('请选择 .json 文件。', true);
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var payload = JSON.parse(String(reader.result));
        loadData(payload, file.name);
      } catch (error) {
        setStatus('JSON 解析失败：' + error.message, true);
      }
    };
    reader.onerror = function () {
      setStatus('文件读取失败。', true);
    };
    reader.readAsText(file, 'utf-8');
  }

  if (els.importBtn && els.importInput) {
    els.importBtn.addEventListener('click', function () { els.importInput.click(); });
    els.importInput.addEventListener('change', function () {
      importFile(els.importInput.files && els.importInput.files[0]);
      els.importInput.value = '';
    });
  }

  ['dragenter', 'dragover'].forEach(function (name) {
    document.addEventListener(name, function (event) {
      event.preventDefault();
      document.body.classList.add('is-dragover');
    });
  });

  document.addEventListener('dragleave', function (event) {
    if (!event.relatedTarget) document.body.classList.remove('is-dragover');
  });

  document.addEventListener('drop', function (event) {
    event.preventDefault();
    document.body.classList.remove('is-dragover');
    var file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    importFile(file);
  });

  /* ---------- boot ---------- */

  if (window.RRI_SEED_DATA) {
    loadData(window.RRI_SEED_DATA, '内置快照');
  } else {
    render();
    setStatus('没有内置快照。请点「导入 network.json」选择构建后的数据。', true);
  }
})();
