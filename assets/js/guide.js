(function () {
  'use strict';

  var root = document.querySelector('[data-planner]');
  if (!root) return;

  var form = root.querySelector('[data-planner-form]');
  var originSelect = root.querySelector('[data-planner-origin]');
  var destinationSelect = root.querySelector('[data-planner-destination]');
  var swapButton = root.querySelector('[data-planner-swap]');
  var resultBox = root.querySelector('[data-planner-result]');
  var endpoint = root.getAttribute('data-network-json');
  var data = null;
  var stationMap = {};
  var lineMap = {};
  var adjacency = {};

  function addEdge(from, to, edge) {
    if (!adjacency[from]) adjacency[from] = [];
    adjacency[from].push(edge);
  }

  function buildGraph(payload) {
    data = payload;
    payload.stations.forEach(function (station) {
      stationMap[station.id] = station;
    });
    payload.lines.forEach(function (line) {
      lineMap[line.id] = line;
      if (line.status !== 'open') return;
      var stops = (line.stations || []).filter(function (id) { return stationMap[id]; });
      if (stops.length < 2) return;
      var segment = Math.max(2, Math.round(line.duration / (stops.length - 1)));
      for (var i = 0; i < stops.length - 1; i += 1) {
        addEdge(stops[i], stops[i + 1], { from: stops[i], to: stops[i + 1], lineId: line.id, time: segment });
        addEdge(stops[i + 1], stops[i], { from: stops[i + 1], to: stops[i], lineId: line.id, time: segment });
      }
    });
  }

  function solve(origin, destination) {
    if (!adjacency[origin] || !adjacency[destination]) return null;
    if (origin === destination) return { legs: [], minutes: 0, stops: 0, same: true };

    var startKey = origin + '|';
    var distances = {};
    var previous = {};
    var queue = [{ key: startKey, station: origin, line: null, cost: 0 }];
    distances[startKey] = 0;

    while (queue.length) {
      queue.sort(function (a, b) { return a.cost - b.cost; });
      var state = queue.shift();
      if (state.cost > distances[state.key]) continue;
      if (state.station === destination) {
        return reconstruct(previous, state.key, origin, destination);
      }

      (adjacency[state.station] || []).forEach(function (edge) {
        var transfer = state.line && state.line !== edge.lineId ? 5 : 0;
        var nextCost = state.cost + edge.time + transfer;
        var nextKey = edge.to + '|' + edge.lineId;
        if (distances[nextKey] === undefined || nextCost < distances[nextKey]) {
          distances[nextKey] = nextCost;
          previous[nextKey] = { key: state.key, edge: edge, transfer: transfer };
          queue.push({ key: nextKey, station: edge.to, line: edge.lineId, cost: nextCost });
        }
      });
    }
    return null;
  }

  function reconstruct(previous, endKey, origin, destination) {
    var keys = [];
    var key = endKey;
    var guard = 0;
    while (key && guard < 100) {
      keys.unshift(key);
      var prev = previous[key];
      key = prev ? prev.key : null;
      guard += 1;
    }

    var edges = [];
    for (var i = 1; i < keys.length; i += 1) {
      var record = previous[keys[i]];
      if (record && record.edge) edges.push(record.edge);
    }

    var legs = [];
    edges.forEach(function (edge) {
      var last = legs[legs.length - 1];
      if (!last || last.lineId !== edge.lineId) {
        legs.push({ lineId: edge.lineId, stations: [edge.from, edge.to], time: edge.time });
      } else {
        last.stations.push(edge.to);
        last.time += edge.time;
      }
    });

    var minutes = edges.reduce(function (sum, edge) { return sum + edge.time; }, 0) + Math.max(0, legs.length - 1) * 5;
    return { legs: legs, minutes: minutes, stops: edges.length, same: false, origin: origin, destination: destination };
  }

  function stationName(id) {
    return stationMap[id] ? stationMap[id].name : id;
  }

  function lineName(id) {
    return lineMap[id] ? lineMap[id].name : id;
  }

  function render(route) {
    if (!route) {
      resultBox.innerHTML = '<p class="planner-result__placeholder">暂时没有找到可达路线。请尝试其他起终点，或查看路网图。</p>';
      return;
    }
    if (route.same) {
      resultBox.innerHTML = '<p class="planner-result__placeholder">起点和终点是同一座车站。你已经在目的地了。</p>';
      return;
    }

    var origin = stationName(route.origin || originSelect.value);
    var destination = stationName(route.destination || destinationSelect.value);
    var html = '<div class="planner-route">';
    html += '<div class="planner-route__head"><span>SUGGESTED ROUTE</span><div><strong>' + route.minutes + '</strong><small>分钟</small></div></div>';
    html += '<p class="planner-route__summary">' + origin + ' → ' + destination + ' · ' + route.stops + ' 站' + (route.legs.length > 1 ? ' · ' + (route.legs.length - 1) + ' 次换乘' : ' · 直达') + '</p>';
    html += '<ol class="planner-legs">';

    route.legs.forEach(function (leg, index) {
      var line = lineMap[leg.lineId];
      var first = leg.stations[0];
      var last = leg.stations[leg.stations.length - 1];
      html += '<li style="--line-color: ' + (line ? line.color : '#b54831') + '">';
      html += '<span class="planner-leg__line">' + (line ? line.code : '—') + '</span>';
      html += '<div><strong>' + (line ? line.name : '') + '</strong>';
      html += '<p>' + (index === 0 ? '在 ' + stationName(first) + ' 上车' : '在 ' + stationName(first) + ' 换乘') + '，乘 ' + (leg.stations.length - 1) + ' 站到 ' + stationName(last) + '。</p></div>';
      html += '</li>';
    });

    html += '</ol>';
    html += '<div class="planner-route__foot"><span>预计用时</span><strong>' + route.minutes + ' 分钟</strong><small>含换乘步行 5 分钟 / 次</small></div>';
    html += '<p class="planner-route__note">按固定站间用时估算，不含候车与临时调度。实际请以站台信号为准。</p>';
    html += '</div>';
    resultBox.innerHTML = html;
  }

  function calculate() {
    if (!data) return;
    var origin = originSelect.value;
    var destination = destinationSelect.value;
    render(solve(origin, destination));
  }

  fetch(endpoint)
    .then(function (response) {
      if (!response.ok) throw new Error('network data unavailable');
      return response.json();
    })
    .then(function (payload) {
      buildGraph(payload);
      calculate();
    })
    .catch(function () {
      resultBox.innerHTML = '<p class="planner-result__placeholder">路线数据暂时无法加载。可以先查看 <a href="/network/">路网总览</a>。</p>';
    });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    calculate();
  });

  if (swapButton) {
    swapButton.addEventListener('click', function () {
      var origin = originSelect.value;
      originSelect.value = destinationSelect.value;
      destinationSelect.value = origin;
      calculate();
    });
  }
})();
