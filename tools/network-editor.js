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
    lineSelect: document.querySelector('[data-line-select]'),
    linePath: document.querySelector('[data-line-path]'),
    lineStations: document.querySelector('[data-line-stations]'),
    lineHint: document.querySelector('[data-line-hint]'),
    segmentList: document.querySelector('[data-segment-list]'),
    segmentCount: document.querySelector('[data-segment-count]'),
    segmentEditor: document.querySelector('[data-segment-editor]'),
    segmentTitle: document.querySelector('[data-segment-title]'),
    segmentMeta: document.querySelector('[data-segment-meta]'),
    segmentCurve: document.querySelector('[data-segment-curve]'),
    segmentValue: document.querySelector('[data-segment-value]'),
    segmentStraight: document.querySelector('[data-segment-straight]'),
    segmentReverse: document.querySelector('[data-segment-reverse]'),
    segmentInsert: document.querySelector('[data-segment-insert]'),
    selectAllSegments: document.querySelector('[data-select-all]'),
    selectNoneSegments: document.querySelector('[data-select-none]'),
    nodeList: document.querySelector('[data-node-list]'),
    nodeCount: document.querySelector('[data-node-count]'),
    undo: document.querySelector('[data-undo]'),
    redo: document.querySelector('[data-redo]'),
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
  var history = { undo: [], redo: [], limit: 80 };
  var curveGestureActive = false;

  function setStatus(text, isError) {
    if (!els.status) return;
    els.status.textContent = text;
    els.status.classList.toggle('is-error', Boolean(isError));
  }

  function snapshotState() {
    return JSON.stringify({
      lines: state.lines,
      stations: state.stations,
      updated: state.updated
    });
  }

  function cloneSelection() {
    return selected ? JSON.parse(JSON.stringify(selected)) : null;
  }

  function restoreSnapshot(snapshot, selection) {
    var data = JSON.parse(snapshot);
    state.lines = data.lines;
    state.stations = data.stations;
    state.updated = data.updated;
    selected = selection ? JSON.parse(JSON.stringify(selection)) : null;
    drag = null;
    curveGestureActive = false;
    render();
    updateHistoryButtons();
  }

  function updateHistoryButtons() {
    if (els.undo) els.undo.disabled = history.undo.length === 0;
    if (els.redo) els.redo.disabled = history.redo.length === 0;
  }

  function pushHistory(label) {
    if (!state.lines.length) return;
    history.undo.push({ label: label, snapshot: snapshotState(), selection: cloneSelection() });
    if (history.undo.length > history.limit) history.undo.shift();
    history.redo = [];
    updateHistoryButtons();
  }

  function undo() {
    if (!history.undo.length) return;
    var entry = history.undo.pop();
    history.redo.push({ label: entry.label, snapshot: snapshotState(), selection: cloneSelection() });
    restoreSnapshot(entry.snapshot, entry.selection);
    setStatus('已撤销：' + entry.label);
  }

  function redo() {
    if (!history.redo.length) return;
    var entry = history.redo.pop();
    history.undo.push({ label: entry.label, snapshot: snapshotState(), selection: cloneSelection() });
    restoreSnapshot(entry.snapshot, entry.selection);
    setStatus('已重做：' + entry.label);
  }

  function getSelectedSegments() {
    if (!selected || selected.type !== 'line') return [];
    var line = findLine(selected.id);
    if (!line) return [];
    var parsed = parseEditablePath(line.path);
    if (!parsed.ok) return [];
    var max = parsed.points.length - 2;
    var list = Array.isArray(selected.segments) ? selected.segments : (selected.segment == null ? [] : [selected.segment]);
    return list.filter(function (index, position) {
      return Number.isInteger(index) && index >= 0 && index <= max && list.indexOf(index) === position;
    }).sort(function (a, b) { return a - b; });
  }

  function setLineSelection(lineId, segments, primary, anchor) {
    curveGestureActive = false;
    var line = findLine(lineId);
    if (!line) return;
    var parsed = parseEditablePath(line.path);
    if (!parsed.ok) {
      selected = { type: 'line', id: lineId, segment: null, segments: [] };
      return;
    }
    var max = parsed.points.length - 2;
    var clean = [];
    (segments || []).forEach(function (index) {
      var value = Number(index);
      if (Number.isInteger(value) && value >= 0 && value <= max && clean.indexOf(value) === -1) clean.push(value);
    });
    clean.sort(function (a, b) { return a - b; });
    if (!clean.length) clean.push(0);
    var main = clean.indexOf(primary) === -1 ? clean[clean.length - 1] : primary;
    selected = {
      type: 'line',
      id: lineId,
      segment: main,
      segments: clean,
      anchor: anchor == null ? main : anchor
    };
  }

  function selectSegmentFromEvent(lineId, index, event) {
    curveGestureActive = false;
    var additive = event && (event.ctrlKey || event.metaKey);
    var range = event && event.shiftKey;
    var current = getSelectedSegments();
    var sameLine = selected && selected.type === 'line' && selected.id === lineId;
    if (range && sameLine && current.length) {
      var anchor = selected.anchor == null ? current[0] : selected.anchor;
      var start = Math.min(anchor, index);
      var end = Math.max(anchor, index);
      var list = [];
      for (var i = start; i <= end; i += 1) list.push(i);
      setLineSelection(lineId, list, index, anchor);
      return;
    }
    if (additive && sameLine) {
      var next = current.slice();
      var at = next.indexOf(index);
      if (at === -1) next.push(index);
      else if (next.length > 1) next.splice(at, 1);
      setLineSelection(lineId, next, index, selected.anchor);
      return;
    }
    setLineSelection(lineId, [index], index, index);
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

  function curveFromControl(a, b, control) {
    var dx = b.x - a.x;
    var dy = b.y - a.y;
    var length = Math.sqrt(dx * dx + dy * dy);
    if (length < 0.0001) return 0;
    var midX = (a.x + b.x) / 2;
    var midY = (a.y + b.y) / 2;
    var nx = -dy / length;
    var ny = dx / length;
    return ((control.x - midX) * nx + (control.y - midY) * ny) / length;
  }

  function parseEditablePath(d) {
    var tokens = tokenizePath(d);
    if (!tokens.length) return { ok: false, curved: false, points: null, curves: null };
    if (typeof tokens[0] !== 'string' || tokens[0].toUpperCase() !== 'M') {
      return { ok: false, curved: false, points: null, curves: null };
    }
    var points = [];
    var curves = [];
    var cur = { x: 0, y: 0 };
    var start = null;
    var cmd = null;
    var firstMove = true;
    var i = 0;

    function pair(index) {
      return { x: Number(tokens[index]), y: Number(tokens[index + 1]) };
    }

    function absolute(point, relative) {
      return relative ? { x: cur.x + point.x, y: cur.y + point.y } : { x: point.x, y: point.y };
    }

    function lineTo(point) {
      points.push({ x: point.x, y: point.y });
      curves.push(0);
    }

    while (i < tokens.length) {
      if (typeof tokens[i] === 'string') {
        cmd = tokens[i];
        var upper = cmd.toUpperCase();
        if (upper !== 'M' && upper !== 'L' && upper !== 'Q' && upper !== 'C') {
          return { ok: false, curved: true, points: null, curves: null };
        }
        i += 1;
        continue;
      }
      if (!cmd) return { ok: false, curved: false, points: null, curves: null };
      var upperCmd = cmd.toUpperCase();
      var relative = cmd === cmd.toLowerCase();

      if (upperCmd === 'M' || upperCmd === 'L') {
        var point = pair(i);
        if (!isFinite(point.x) || !isFinite(point.y)) return { ok: false, curved: false, points: null, curves: null };
        var abs = absolute(point, relative);
        if (upperCmd === 'M' && firstMove) {
          points.push({ x: abs.x, y: abs.y });
          start = { x: abs.x, y: abs.y };
          firstMove = false;
        } else {
          lineTo(abs);
        }
        cur = abs;
        if (upperCmd === 'M') cmd = relative ? 'l' : 'L';
        i += 2;
        continue;
      }

      if (upperCmd === 'Q') {
        var control = absolute(pair(i), relative);
        var end = absolute(pair(i + 2), relative);
        if (![control.x, control.y, end.x, end.y].every(isFinite)) {
          return { ok: false, curved: false, points: null, curves: null };
        }
        curves.push(curveFromControl(cur, end, control));
        points.push({ x: end.x, y: end.y });
        cur = end;
        i += 4;
        continue;
      }

      if (upperCmd === 'C') {
        var c1 = absolute(pair(i), relative);
        var c2 = absolute(pair(i + 2), relative);
        var c3 = absolute(pair(i + 4), relative);
        if (![c1.x, c1.y, c2.x, c2.y, c3.x, c3.y].every(isFinite)) {
          return { ok: false, curved: false, points: null, curves: null };
        }
        var mid = {
          x: (cur.x + c3.x + 3 * c1.x + 3 * c2.x) / 8,
          y: (cur.y + c3.y + 3 * c1.y + 3 * c2.y) / 8
        };
        var chordMid = { x: (cur.x + c3.x) / 2, y: (cur.y + c3.y) / 2 };
        var qControl = { x: 2 * mid.x - chordMid.x, y: 2 * mid.y - chordMid.y };
        curves.push(curveFromControl(cur, c3, qControl));
        points.push({ x: c3.x, y: c3.y });
        cur = c3;
        i += 6;
        continue;
      }
    }

    if (points.length < 2) return { ok: false, curved: false, points: null, curves: null };
    return {
      ok: true,
      curved: curves.some(function (value) { return Math.abs(value) > 0.004; }),
      points: points,
      curves: curves,
      start: start
    };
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

  function pathFromGeometry(points, curves) {
    var parts = [];
    points.forEach(function (point, index) {
      if (index === 0) {
        parts.push('M' + fmt(point.x) + ' ' + fmt(point.y));
        return;
      }
      var previous = points[index - 1];
      var curve = Number(curves && curves[index - 1]) || 0;
      if (Math.abs(curve) < 0.004) {
        parts.push('L' + fmt(point.x) + ' ' + fmt(point.y));
        return;
      }
      var dx = point.x - previous.x;
      var dy = point.y - previous.y;
      var length = Math.sqrt(dx * dx + dy * dy);
      if (length < 0.0001) {
        parts.push('L' + fmt(point.x) + ' ' + fmt(point.y));
        return;
      }
      var midX = (previous.x + point.x) / 2;
      var midY = (previous.y + point.y) / 2;
      var nx = -dy / length;
      var ny = dx / length;
      var controlX = midX + nx * curve * length;
      var controlY = midY + ny * curve * length;
      parts.push('Q' + fmt(controlX) + ' ' + fmt(controlY) + ' ' + fmt(point.x) + ' ' + fmt(point.y));
    });
    return parts.join(' ');
  }

  function pathFromPoints(points) {
    return pathFromGeometry(points, []);
  }

  function segmentPath(a, b, curve) {
    return pathFromGeometry([a, b], [curve]);
  }

  function segmentPointAt(a, b, curve, t) {
    var dx = b.x - a.x;
    var dy = b.y - a.y;
    var length = Math.sqrt(dx * dx + dy * dy);
    if (length < 0.0001 || Math.abs(curve) < 0.004) {
      return { x: a.x + dx * t, y: a.y + dy * t };
    }
    var midX = (a.x + b.x) / 2;
    var midY = (a.y + b.y) / 2;
    var control = {
      x: midX + (-dy / length) * curve * length,
      y: midY + (dx / length) * curve * length
    };
    var mt = 1 - t;
    return {
      x: mt * mt * a.x + 2 * mt * t * control.x + t * t * b.x,
      y: mt * mt * a.y + 2 * mt * t * control.y + t * t * b.y
    };
  }

  function splitSegmentGeometry(a, b, curve) {
    var point = segmentPointAt(a, b, curve, 0.5);
    if (Math.abs(curve) < 0.004) {
      return { point: point, first: 0, second: 0 };
    }
    var dx = b.x - a.x;
    var dy = b.y - a.y;
    var length = Math.sqrt(dx * dx + dy * dy);
    var midX = (a.x + b.x) / 2;
    var midY = (a.y + b.y) / 2;
    var control = {
      x: midX + (-dy / length) * curve * length,
      y: midY + (dx / length) * curve * length
    };
    return {
      point: point,
      first: curveFromControl(a, point, { x: (a.x + control.x) / 2, y: (a.y + control.y) / 2 }),
      second: curveFromControl(point, b, { x: (control.x + b.x) / 2, y: (control.y + b.y) / 2 })
    };
  }

  function removeGeometryPoint(points, curves, index) {
    points.splice(index, 1);
    if (index === 0) {
      curves.shift();
    } else if (index >= points.length) {
      curves.pop();
    } else {
      curves.splice(index - 1, 2, 0);
    }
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
    history.undo = [];
    history.redo = [];
    updateHistoryButtons();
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
      var parsed = parseEditablePath(line.path);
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
      if (isSelected && parsed.ok) {
        getSelectedSegments().forEach(function (index) {
          if (!parsed.points[index + 1]) return;
          group.appendChild(svgEl('path', {
            d: segmentPath(parsed.points[index], parsed.points[index + 1], parsed.curves[index]),
            fill: 'none', stroke: line.color || '#b54831',
            'stroke-width': 12, 'stroke-opacity': '.24',
            'stroke-linecap': 'round', 'pointer-events': 'none',
            class: 'segment-highlight'
          }));
        });
      }
      if (parsed.ok) {
        for (var i = 0; i < parsed.points.length - 1; i += 1) {
          group.appendChild(svgEl('path', {
            d: segmentPath(parsed.points[i], parsed.points[i + 1], parsed.curves[i]),
            fill: 'none', stroke: 'transparent',
            'stroke-width': 20, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
            'pointer-events': 'stroke',
            'data-segment-hit': i, 'data-segment-line': line.id
          }));
        }
      } else {
        group.appendChild(svgEl('path', {
          d: line.path, fill: 'none', stroke: 'transparent',
          'stroke-width': 18, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
          'pointer-events': 'stroke', 'data-line-hit': line.id
        }));
      }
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
    var curves = parsed.curves;

    if (selected.segment != null && points[selected.segment] && points[selected.segment + 1]) {
      var a = points[selected.segment];
      var b = points[selected.segment + 1];
      var curve = curves[selected.segment] || 0;
      var peak = segmentPointAt(a, b, curve, 0.5);
      var chordMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (Math.abs(curve) > 0.004) {
        svg.appendChild(svgEl('line', {
          x1: chordMid.x, y1: chordMid.y, x2: peak.x, y2: peak.y,
          stroke: '#65764d', 'stroke-width': 1, 'stroke-dasharray': '3 4',
          'stroke-opacity': '.55', 'pointer-events': 'none'
        }));
      }
      var curveGroup = svgEl('g', {
        'data-curve-handle': selected.segment,
        'data-curve-line': line.id
      });
      curveGroup.appendChild(svgEl('circle', {
        cx: peak.x, cy: peak.y, r: 13, class: 'curve-handle__hit'
      }));
      curveGroup.appendChild(svgEl('circle', {
        cx: peak.x, cy: peak.y, r: 6.5, class: 'curve-handle'
      }));
      curveGroup.appendChild(svgEl('circle', {
        cx: peak.x, cy: peak.y, r: 1.8, fill: '#65764d', 'pointer-events': 'none'
      }));
      svg.appendChild(curveGroup);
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
    if (parsed.ok) {
      var currentSegments = getSelectedSegments();
      if (!currentSegments.length) {
        setLineSelection(line.id, [0], 0, 0);
      } else {
        selected.segments = currentSegments;
        if (selected.segment == null || currentSegments.indexOf(selected.segment) === -1) {
          selected.segment = currentSegments[currentSegments.length - 1];
        }
        if (selected.anchor == null || currentSegments.indexOf(selected.anchor) === -1) {
          selected.anchor = selected.segment;
        }
      }
    } else {
      selected.segment = null;
    }
    if (els.lineTitle) els.lineTitle.textContent = (line.code || '—') + ' · ' + (line.name || line.id);
    if (els.lineMeta) {
      els.lineMeta.textContent = (line.status === 'open' ? '运营中' : '在建') + ' · ' +
        (parsed.ok ? (parsed.points.length - 1) + ' 段 · ' + (parsed.curved ? '含曲线' : '全直线') : '复杂路径') + ' · ' +
        (line.stations || []).length + ' 座车站';
    }
    if (els.lineSelect) {
      els.lineSelect.innerHTML = state.lines.map(function (item) {
        return '<option value="' + item.id + '">' + (item.code || '') + ' · ' + (item.name || item.id) + '</option>';
      }).join('');
      els.lineSelect.value = line.id;
    }
    if (els.linePath) els.linePath.value = line.path;
    renderLineStations(line);
    renderSegments(line, parsed);
    renderSegmentEditor(line, parsed);
    renderNodeList(line, parsed);
    if (els.flattenLine) els.flattenLine.hidden = parsed.ok;
    if (els.rebuildLine) els.rebuildLine.disabled = (line.stations || []).length < 2;
    if (els.lineHint) {
      els.lineHint.textContent = parsed.ok
        ? '点击图上任意线段选中，再在右侧调整弯曲度；拖动图上的圆形手柄也可以直接改弧度。方形弯点可以直接拖动。'
        : '这条路径包含暂不支持分段的命令。点「转为可编辑路径」展开后，才能按线段调弯曲度。';
    }
  }

  function renderLineStations(line) {
    if (!els.lineStations) return;
    els.lineStations.innerHTML = '';
    if (!line.stations || !line.stations.length) {
      var emptyChip = document.createElement('span');
      emptyChip.className = 'is-empty';
      emptyChip.textContent = '尚未接入车站';
      els.lineStations.appendChild(emptyChip);
      return;
    }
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

  function nodeLabel(point, index) {
    var station = stationAt(point.x, point.y);
    return station ? station.name : '弯点 ' + (index + 1);
  }

  function curveLabel(curve) {
    if (Math.abs(curve) < 0.004) return '直线';
    var value = Math.round(curve * 100);
    return '弯曲 ' + (value > 0 ? '+' : '') + value + '%';
  }

  function renderSegments(line, parsed) {
    if (!els.segmentList) return;
    els.segmentList.innerHTML = '';
    if (!parsed.ok) {
      els.segmentList.innerHTML = '<p class="node-empty">当前路径无法分段。请先转为可编辑路径。</p>';
      if (els.segmentCount) els.segmentCount.textContent = '—';
      return;
    }
    var count = parsed.points.length - 1;
    var selectedIndexes = getSelectedSegments();
    if (els.segmentCount) els.segmentCount.textContent = count + ' 段';
    for (var i = 0; i < count; i += 1) {
      var row = document.createElement('button');
      row.type = 'button';
      row.className = 'segment-row' + (selectedIndexes.indexOf(i) !== -1 ? ' is-selected' : '');
      row.setAttribute('data-segment-row', i);
      row.innerHTML = '<span class="segment-row__index">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<span class="segment-row__name">' + nodeLabel(parsed.points[i], i) + ' → ' + nodeLabel(parsed.points[i + 1], i + 1) + '</span>' +
        '<span class="segment-row__curve">' + curveLabel(parsed.curves[i] || 0) + '</span>';
      row.addEventListener('click', function (index) {
        return function (event) {
          selectSegmentFromEvent(line.id, index, event);
          render();
        };
      }(i));
      els.segmentList.appendChild(row);
    }
  }

  function renderSegmentEditor(line, parsed) {
    if (!els.segmentEditor) return;
    var indexes = getSelectedSegments();
    if (!parsed.ok || !indexes.length) {
      els.segmentEditor.hidden = true;
      return;
    }
    els.segmentEditor.hidden = false;
    var primary = selected.segment == null || indexes.indexOf(selected.segment) === -1 ? indexes[indexes.length - 1] : selected.segment;
    var curves = indexes.map(function (index) { return parsed.curves[index] || 0; });
    var first = curves[0];
    var mixed = curves.some(function (value) { return Math.abs(value - first) > 0.004; });
    var percent = mixed ? 0 : Math.round(Math.max(-1, Math.min(1, first)) * 100);
    if (els.segmentTitle) {
      els.segmentTitle.textContent = indexes.length === 1
        ? (primary + 1) + '. ' + nodeLabel(parsed.points[primary], primary) + ' → ' + nodeLabel(parsed.points[primary + 1], primary + 1)
        : '已选 ' + indexes.length + ' 段';
    }
    if (els.segmentMeta) {
      els.segmentMeta.textContent = indexes.length === 1
        ? '节点 ' + (primary + 1) + ' → ' + (primary + 2) + ' · ' + (Math.abs(first) < 0.004 ? '直线段' : '曲线段')
        : '第 ' + String(indexes[0] + 1).padStart(2, '0') + '–' + String(indexes[indexes.length - 1] + 1).padStart(2, '0') + ' 段 · ' + (mixed ? '弯曲度混合' : curveLabel(first));
    }
    if (els.segmentCurve) els.segmentCurve.value = percent;
    if (els.segmentValue) els.segmentValue.textContent = mixed ? '混合' : percent + '%';
    if (els.segmentInsert) {
      els.segmentInsert.disabled = indexes.length !== 1;
      els.segmentInsert.title = indexes.length === 1 ? '在当前段中点插入一个节点' : '多选时请先缩成一段再插入节点';
    }
  }

  function renderNodeList(line, parsed) {
    if (!els.nodeList) return;
    els.nodeList.innerHTML = '';
    if (!parsed.ok) {
      els.nodeList.innerHTML = '<p class="node-empty">路径无法解析。</p>';
      if (els.nodeCount) els.nodeCount.textContent = '—';
      return;
    }
    var bends = [];
    parsed.points.forEach(function (point, index) {
      if (!stationAt(point.x, point.y)) bends.push({ point: point, index: index });
    });
    if (els.nodeCount) els.nodeCount.textContent = bends.length + ' 个';
    if (!bends.length) {
      els.nodeList.innerHTML = '<p class="node-empty">没有非车站节点；需要拐点时，在分段编辑器里点「在此段插入节点」。</p>';
      return;
    }
    bends.forEach(function (item) {
      var row = document.createElement('div');
      row.className = 'node-row';
      var label = document.createElement('span');
      label.textContent = '节点 ' + (item.index + 1) + ' · (' + item.point.x + ', ' + item.point.y + ')';
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'node-row__delete';
      button.textContent = '删除';
      button.addEventListener('click', function () {
        removeNode(line, item.index);
      });
      row.appendChild(label);
      row.appendChild(button);
      els.nodeList.appendChild(row);
    });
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
      if (changed) line.path = pathFromGeometry(parsed.points, parsed.curves);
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
    var curves = parsed.curves;
    var already = points.some(function (point) {
      return Math.abs(point.x - station.map.x) <= 0.75 && Math.abs(point.y - station.map.y) <= 0.75;
    });
    if (!already) {
      var segment = closestSegment(points, station.map.x, station.map.y);
      if (segment.index < 0) return false;
      if (segment.t > 0.5) {
        points.splice(segment.index + 2, 0, { x: station.map.x, y: station.map.y });
        curves.splice(segment.index + 1, 0, 0);
      } else {
        points.splice(segment.index + 1, 0, { x: station.map.x, y: station.map.y });
        curves.splice(segment.index, 1, 0, 0);
      }
      line.path = pathFromGeometry(points, curves);
    }
    syncLineStations(line);
    return true;
  }

  function removeStationFromLineGeometry(line, station) {
    var parsed = parseEditablePath(line.path);
    if (!parsed.ok) return;
    var index = -1;
    parsed.points.some(function (point, i) {
      if (Math.abs(point.x - station.map.x) <= 0.75 && Math.abs(point.y - station.map.y) <= 0.75) {
        index = i;
        return true;
      }
      return false;
    });
    if (index === -1 || parsed.points.length <= 2) return;
    removeGeometryPoint(parsed.points, parsed.curves, index);
    line.path = pathFromGeometry(parsed.points, parsed.curves);
    syncLineStations(line);
  }

  function ensureEditable(line) {
    if (parseEditablePath(line.path).ok) return true;
    if (!window.confirm('这条路径包含暂不支持分段的命令。转为可编辑路径后才能接入或移除车站，继续吗？')) return false;
    var points = flattenPath(line.path);
    if (!points) return false;
    line.path = pathFromPoints(points);
    return true;
  }

  function toggleStationLine(station, line, on) {
    pushHistory('调整站点线路');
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
      moved: false,
      history: false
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
    var indexes = getSelectedSegments();
    var max = parsed.points.length - 2;
    if (!indexes.length) indexes = [Math.max(0, Math.min(index, max))];
    var primary = selected && selected.type === 'line' && selected.id === lineId && selected.segment != null ? selected.segment : indexes[0];
    if (indexes.indexOf(primary) === -1) primary = indexes[0];
    var anchor = selected && selected.type === 'line' && selected.id === lineId && selected.anchor != null ? selected.anchor : primary;
    selected = { type: 'line', id: lineId, segment: primary, segments: indexes, anchor: anchor };
    var point = toSvgPoint(event);
    drag = {
      type: 'bend',
      lineId: lineId,
      index: index,
      start: point,
      x: Number(parsed.points[index].x),
      y: Number(parsed.points[index].y),
      moved: false,
      history: false
    };
    render();
  }

  function startCurveDrag(event, lineId, index) {
    event.preventDefault();
    event.stopPropagation();
    var line = findLine(lineId);
    if (!line) return;
    var parsed = parseEditablePath(line.path);
    if (!parsed.ok || !parsed.points[index] || !parsed.points[index + 1]) return;
    var a = parsed.points[index];
    var b = parsed.points[index + 1];
    var dx = b.x - a.x;
    var dy = b.y - a.y;
    var length = Math.sqrt(dx * dx + dy * dy);
    if (length < 0.0001) return;
    setLineSelection(lineId, [index], index, index);
    drag = {
      type: 'curve',
      lineId: lineId,
      index: index,
      mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      normal: { x: -dy / length, y: dx / length },
      length: length,
      moved: false,
      history: false
    };
    render();
  }

  function removeNode(line, index) {
    if (!line) return;
    var parsed = parseEditablePath(line.path);
    if (!parsed.ok) return;
    var point = parsed.points[index];
    if (!point) return;
    if (stationAt(point.x, point.y)) {
      setStatus('车站节点请在车站检查器里取消线路归属。', true);
      return;
    }
    if (parsed.points.length <= 2) {
      setStatus('至少保留两个节点。', true);
      return;
    }
    pushHistory('删除节点');
    removeGeometryPoint(parsed.points, parsed.curves, index);
    line.path = pathFromGeometry(parsed.points, parsed.curves);
    if (selected && selected.type === 'line' && selected.id === line.id) {
      var next = Math.max(0, Math.min(index, parsed.points.length - 2));
      setLineSelection(line.id, [next], next, next);
    }
    render();
    setStatus('已删除节点。');
  }

  function insertNodeAtSegment(line, index) {
    var parsed = parseEditablePath(line.path);
    if (!parsed.ok || !parsed.points[index] || !parsed.points[index + 1]) return false;
    pushHistory('插入节点');
    var split = splitSegmentGeometry(parsed.points[index], parsed.points[index + 1], parsed.curves[index] || 0);
    parsed.points.splice(index + 1, 0, { x: round(split.point.x), y: round(split.point.y) });
    parsed.curves.splice(index, 1, split.first, split.second);
    line.path = pathFromGeometry(parsed.points, parsed.curves);
    setLineSelection(line.id, [index], index, index);
    render();
    setStatus('已在本段插入节点，可继续拖动或调弯曲度。');
    return true;
  }

  function applyCurves(line, indexes, percent) {
    var parsed = parseEditablePath(line.path);
    if (!parsed.ok) return;
    var curve = Math.max(-1, Math.min(1, Number(percent) / 100));
    indexes.forEach(function (index) {
      if (parsed.points[index + 1]) parsed.curves[index] = curve;
    });
    line.path = pathFromGeometry(parsed.points, parsed.curves);
    render();
  }

  function reverseCurves(line, indexes) {
    var parsed = parseEditablePath(line.path);
    if (!parsed.ok) return;
    indexes.forEach(function (index) {
      if (parsed.points[index + 1]) parsed.curves[index] = -(parsed.curves[index] || 0);
    });
    line.path = pathFromGeometry(parsed.points, parsed.curves);
    render();
  }

  function endDrag() {
    if (!drag) return;
    var moved = drag.moved;
    var type = drag.type;
    drag = null;
    if (!moved) return;
    setStatus(type === 'curve' ? '线段弧度已调整。' : (type === 'bend' ? '弯点已移动。右键可删除。' : '车站已移动。记得同步 YAML。'));
  }

  function onPointerMove(event) {
    if (!drag) return;
    var point = toSvgPoint(event);
    if (!drag.history) {
      pushHistory(drag.type === 'curve' ? '调整线段弧度' : (drag.type === 'bend' ? '移动弯点' : '移动车站'));
      drag.history = true;
    }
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
      line.path = pathFromGeometry(parsed.points, parsed.curves);
    } else if (drag.type === 'curve') {
      var curveLine = findLine(drag.lineId);
      if (!curveLine) return;
      var curveParsed = parseEditablePath(curveLine.path);
      if (!curveParsed.ok || !curveParsed.points[drag.index + 1]) return;
      var offset = (point.x - drag.mid.x) * drag.normal.x + (point.y - drag.mid.y) * drag.normal.y;
      curveParsed.curves[drag.index] = Math.max(-1, Math.min(1, (offset * 2) / drag.length));
      curveLine.path = pathFromGeometry(curveParsed.points, curveParsed.curves);
    } else {
      return;
    }
    drag.moved = true;
    render();
  }

  svg.addEventListener('pointerdown', function (event) {
    var curveHandle = event.target.closest('[data-curve-handle]');
    if (curveHandle) {
      startCurveDrag(event, curveHandle.getAttribute('data-curve-line'), Number(curveHandle.getAttribute('data-curve-handle')));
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

    var segmentHit = event.target.closest('[data-segment-hit]');
    if (segmentHit) {
      selectSegmentFromEvent(
        segmentHit.getAttribute('data-segment-line'),
        Number(segmentHit.getAttribute('data-segment-hit')),
        event
      );
      render();
      return;
    }

    var lineHit = event.target.closest('[data-line-hit]');
    if (lineHit) {
      setLineSelection(lineHit.getAttribute('data-line-hit'), [0], 0, 0);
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
    removeNode(findLine(bendHandle.getAttribute('data-bend-line')), Number(bendHandle.getAttribute('data-bend-index')));
  });

  svg.addEventListener('contextmenu', function (event) {
    var bendHandle = event.target.closest('[data-bend-index]');
    if (!bendHandle) return;
    event.preventDefault();
    removeNode(findLine(bendHandle.getAttribute('data-bend-line')), Number(bendHandle.getAttribute('data-bend-index')));
  });

  document.addEventListener('pointermove', onPointerMove);
  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', endDrag);

  document.addEventListener('keydown', function (event) {
    var mod = event.ctrlKey || event.metaKey;
    if (mod && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
      return;
    }
    if (mod && event.key.toLowerCase() === 'y') {
      event.preventDefault();
      redo();
      return;
    }
    if (mod && event.key.toLowerCase() === 'a' && selected && selected.type === 'line') {
      event.preventDefault();
      var line = findLine(selected.id);
      if (!line) return;
      var parsed = parseEditablePath(line.path);
      if (!parsed.ok) return;
      var all = [];
      for (var i = 0; i < parsed.points.length - 1; i += 1) all.push(i);
      setLineSelection(line.id, all, all[0], all[0]);
      render();
      setStatus('已选中本线全部 ' + all.length + ' 段。');
      return;
    }
    if (event.key === 'Escape') {
      selected = null;
      drag = null;
      curveGestureActive = false;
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
      pushHistory('修改车站字段');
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
      if (station) {
        pushHistory('修改站名方向');
        station.map.anchor = els.stationAnchor.value;
      }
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
      pushHistory('应用手写路径');
      line.path = value;
      setLineSelection(line.id, [0], 0, 0);
      render();
      setStatus(parseEditablePath(value).ok ? '已应用手写路径。' : '已应用路径；当前路径暂不支持分段编辑。');
    });
  }

  if (els.segmentCurve) {
    els.segmentCurve.addEventListener('input', function () {
      if (!selected || selected.type !== 'line') return;
      var indexes = getSelectedSegments();
      if (!indexes.length) return;
      if (!curveGestureActive) {
        pushHistory('调整线段弧度');
        curveGestureActive = true;
      }
      var line = findLine(selected.id);
      if (line) applyCurves(line, indexes, els.segmentCurve.value);
    });
    els.segmentCurve.addEventListener('change', function () {
      curveGestureActive = false;
      setStatus(getSelectedSegments().length > 1 ? '已批量调整所选线段的弯曲度。' : '线段弧度已调整。');
    });
  }

  if (els.segmentStraight) {
    els.segmentStraight.addEventListener('click', function () {
      var indexes = getSelectedSegments();
      if (!indexes.length) return;
      var line = findLine(selected.id);
      if (!line) return;
      pushHistory('拉直线段');
      applyCurves(line, indexes, 0);
      setStatus(indexes.length > 1 ? '已拉直所选 ' + indexes.length + ' 段。' : '本段已拉直。');
    });
  }

  if (els.segmentReverse) {
    els.segmentReverse.addEventListener('click', function () {
      var indexes = getSelectedSegments();
      if (!indexes.length) return;
      var line = findLine(selected.id);
      if (!line) return;
      pushHistory('反向弯曲');
      reverseCurves(line, indexes);
      setStatus('已反向所选线段的弯曲方向。');
    });
  }

  if (els.segmentInsert) {
    els.segmentInsert.addEventListener('click', function () {
      var indexes = getSelectedSegments();
      if (indexes.length !== 1) {
        setStatus('插入节点一次只能处理一段，请先单选。', true);
        return;
      }
      var line = findLine(selected.id);
      if (line) insertNodeAtSegment(line, indexes[0]);
    });
  }

  if (els.selectAllSegments) {
    els.selectAllSegments.addEventListener('click', function () {
      if (!selected || selected.type !== 'line') return;
      var line = findLine(selected.id);
      if (!line) return;
      var parsed = parseEditablePath(line.path);
      if (!parsed.ok) return;
      var all = [];
      for (var i = 0; i < parsed.points.length - 1; i += 1) all.push(i);
      setLineSelection(line.id, all, all[0], all[0]);
      render();
      setStatus('已选中本线全部 ' + all.length + ' 段。');
    });
  }

  if (els.selectNoneSegments) {
    els.selectNoneSegments.addEventListener('click', function () {
      if (!selected || selected.type !== 'line') return;
      setLineSelection(selected.id, [0], 0, 0);
      render();
      setStatus('已取消多选，保留第 1 段。');
    });
  }

  if (els.undo) els.undo.addEventListener('click', undo);
  if (els.redo) els.redo.addEventListener('click', redo);

  if (els.lineSelect) {
    els.lineSelect.addEventListener('change', function () {
      var line = findLine(els.lineSelect.value);
      if (!line) return;
      setLineSelection(line.id, [0], 0, 0);
      render();
      setStatus('已切换到 ' + line.name + '。');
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
      pushHistory('按站序重建');
      line.path = pathFromPoints(points);
      setLineSelection(line.id, [0], 0, 0);
      render();
      setStatus('已按站序重建直线，原有弧度和弯点已清除。');
    });
  }

  if (els.flattenLine) {
    els.flattenLine.addEventListener('click', function () {
      if (!selected || selected.type !== 'line') return;
      var line = findLine(selected.id);
      if (!line) return;
      var points = flattenPath(line.path);
      if (!points) {
        setStatus('无法解析这条路径。', true);
        return;
      }
      if (!window.confirm('转换后路径会变成折线，可以按段调弯曲度。继续吗？')) return;
      pushHistory('转换路径');
      line.path = pathFromPoints(points);
      setLineSelection(line.id, [0], 0, 0);
      render();
      setStatus('已转为可编辑折线。现在可以按线段调弯曲度。');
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
      pushHistory('新增车站');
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
      pushHistory('删除车站');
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
      history.undo = [];
      history.redo = [];
      updateHistoryButtons();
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
      var text = String(reader.result || '').replace(/^\uFEFF/, '').trim();
      if (text.charAt(0) === '-' && text.slice(0, 3) === '---') {
        setStatus('这是 Jekyll 源模板，不是构建后的数据。请选择 _site/assets/data/network.json，或刷新工作台使用内置快照。', true);
        return;
      }
      try {
        var payload = JSON.parse(text);
        loadData(payload, file.name);
      } catch (error) {
        setStatus('JSON 解析失败：' + error.message + '（请选择构建后的 _site/assets/data/network.json）', true);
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
