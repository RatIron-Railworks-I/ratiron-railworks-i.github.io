(function () {
  'use strict';

  var canvas = document.querySelector('[data-pass-canvas]');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var form = document.querySelector('[data-pass-form]');
  var nameInput = document.querySelector('[data-pass-name]');
  var stationSelect = document.querySelector('[data-pass-station]');
  var roleSelect = document.querySelector('[data-pass-role]');
  var downloadButton = document.querySelector('[data-pass-download]');
  var logo = new Image();
  var logoReady = false;
  var W = canvas.width;
  var H = canvas.height;
  var query = new URLSearchParams(window.location.search);

  if (query.get('name') && nameInput) nameInput.value = query.get('name').slice(0, 16);
  if (query.get('station') && stationSelect) {
    Array.prototype.forEach.call(stationSelect.options, function (option) {
      if (option.value === query.get('station')) stationSelect.value = option.value;
    });
  }
  if (query.get('role') && roleSelect) {
    Array.prototype.forEach.call(roleSelect.options, function (option) {
      if (option.value === query.get('role')) roleSelect.value = option.value;
    });
  }

  logo.onload = function () { logoReady = true; draw(); };
  logo.src = '/assets/images/favicon.svg';

  function passUrl(name, station, role) {
    var canonical = document.querySelector('link[rel="canonical"]');
    var base = canonical && canonical.href ? canonical.href : window.location.origin + window.location.pathname;
    var url = new URL(base);
    url.search = '';
    url.searchParams.set('name', name);
    url.searchParams.set('station', station);
    url.searchParams.set('role', role);
    return url.toString();
  }

  function hash(value) {
    var h = 2166136261;
    for (var i = 0; i < value.length; i += 1) {
      h ^= value.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function passNumber(name, station) {
    var value = hash(name + '|' + station).toString(36).toUpperCase();
    return 'RRI-' + value.slice(0, 4) + '-' + value.slice(4, 8).padEnd(4, '0');
  }

  function today() {
    var d = new Date();
    return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0');
  }

  function fitText(text, maxWidth, startSize, family) {
    var size = startSize;
    do {
      ctx.font = '700 ' + size + 'px ' + family;
      if (ctx.measureText(text).width <= maxWidth) return size;
      size -= 2;
    } while (size > 26);
    return size;
  }

  function draw() {
    var name = (nameInput && nameInput.value.trim()) || '无名旅客';
    var station = stationSelect ? stationSelect.value : '中央枢纽';
    var role = roleSelect ? roleSelect.value : '访客';
    var number = passNumber(name, station);

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#f7f0e1';
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(65,72,64,.12)';
    ctx.lineWidth = 1;
    for (var x = 40; x < W; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (var y = 40; y < H; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(65,72,64,.38)';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, W - 56, H - 56);
    ctx.strokeStyle = 'rgba(65,72,64,.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(38, 38, W - 76, H - 76);

    ctx.fillStyle = '#b54831';
    ctx.fillRect(0, 0, 22, H);
    ctx.fillRect(0, 0, W, 24);
    ctx.fillStyle = '#252a25';
    ctx.fillRect(0, 24, W, 64);
    ctx.fillStyle = '#f5edd9';
    ctx.font = '600 18px "Cascadia Mono", Consolas, monospace';
    ctx.fillText('RATIRON RAILWORKS I', 56, 49);
    ctx.font = '11px "Cascadia Mono", Consolas, monospace';
    ctx.fillStyle = 'rgba(245,237,217,.7)';
    ctx.fillText('VISITOR PASS / CENTRAL PLAIN DIVISION', 56, 72);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#e8c79a';
    ctx.font = '600 11px "Cascadia Mono", Consolas, monospace';
    ctx.fillText('EST. 2023 / RRI', W - 56, 55);
    ctx.textAlign = 'left';

    if (logoReady) {
      ctx.drawImage(logo, 56, 116, 78, 78);
    }

    ctx.fillStyle = '#252a25';
    ctx.font = '700 28px "Songti SC", "SimSun", serif';
    ctx.fillText('鼠铁轨道工程一局', 154, 148);
    ctx.fillStyle = '#73756a';
    ctx.font = '11px "Cascadia Mono", Consolas, monospace';
    ctx.fillText('MINECRAFT RAIL ENGINEERING BUREAU', 154, 170);

    ctx.fillStyle = '#b54831';
    ctx.fillRect(56, 228, 74, 4);
    ctx.fillStyle = '#252a25';
    ctx.font = '700 22px "Cascadia Mono", Consolas, monospace';
    ctx.fillText('VISITOR PASS', 56, 266);
    ctx.fillStyle = '#73756a';
    ctx.font = '12px "Cascadia Mono", Consolas, monospace';
    ctx.fillText('访 客 通 行 证 / 纪 念 票', 56, 288);

    ctx.fillStyle = '#73756a';
    ctx.font = '11px "Cascadia Mono", Consolas, monospace';
    ctx.fillText('NAME / 姓名', 56, 344);
    var nameSize = fitText(name, 560, 62, '"Songti SC", "SimSun", serif');
    ctx.fillStyle = '#252a25';
    ctx.font = '700 ' + nameSize + 'px "Songti SC", "SimSun", serif';
    ctx.fillText(name, 56, 410);
    ctx.strokeStyle = 'rgba(65,72,64,.32)';
    ctx.beginPath(); ctx.moveTo(56, 428); ctx.lineTo(676, 428); ctx.stroke();

    var fields = [
      { label: 'STATION / 常去车站', value: station, x: 56 },
      { label: 'ROLE / 身份', value: role, x: 342 },
      { label: 'ISSUED / 签发', value: today(), x: 590 }
    ];
    fields.forEach(function (field) {
      ctx.fillStyle = '#73756a';
      ctx.font = '10px "Cascadia Mono", Consolas, monospace';
      ctx.fillText(field.label, field.x, 470);
      ctx.fillStyle = '#252a25';
      ctx.font = '600 22px "Songti SC", "SimSun", serif';
      ctx.fillText(field.value, field.x, 502);
    });

    ctx.fillStyle = '#73756a';
    ctx.font = '10px "Cascadia Mono", Consolas, monospace';
    ctx.fillText('PASS NO.', 56, 548);
    ctx.fillStyle = '#b54831';
    ctx.font = '700 16px "Cascadia Mono", Consolas, monospace';
    ctx.fillText(number, 56, 570);

    // 大型水印
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = '#252a25';
    ctx.font = '700 190px "Bahnschrift", "Arial Narrow", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('RRI', W - 44, 396);
    ctx.restore();
    ctx.textAlign = 'left';

    // 透明背景二维码：只绘制模块，不铺白色底板；静区用票面同色纸底
    if (typeof qrcode === 'function') {
      try {
        var qr = qrcode(0, 'L');
        qr.addData(passUrl(name, station, role));
        qr.make();
        var count = qr.getModuleCount();
        var qx = 756;
        var qy = 400;
        var qrSize = 168;
        var cell = Math.max(1, Math.floor(qrSize / count));
        var actual = cell * count;
        var startX = qx + Math.floor((qrSize - actual) / 2);
        var startY = qy + Math.floor((qrSize - actual) / 2);
        var pad = 18;
        var patchX = qx - pad;
        var patchY = qy - pad;
        var patchW = qrSize + pad * 2;
        var patchH = qrSize + pad * 2;
        ctx.fillStyle = '#f7f0e1';
        ctx.fillRect(patchX, patchY, patchW, patchH);
        // 让静区保留纸张网格，避免出现一块突兀的浅色方块
        ctx.strokeStyle = 'rgba(65,72,64,.10)';
        ctx.lineWidth = 1;
        for (var gx = 40; gx < W; gx += 40) {
          if (gx >= patchX && gx <= patchX + patchW) {
            ctx.beginPath(); ctx.moveTo(gx, patchY); ctx.lineTo(gx, patchY + patchH); ctx.stroke();
          }
        }
        for (var gy = 40; gy < H; gy += 40) {
          if (gy >= patchY && gy <= patchY + patchH) {
            ctx.beginPath(); ctx.moveTo(patchX, gy); ctx.lineTo(patchX + patchW, gy); ctx.stroke();
          }
        }
        ctx.fillStyle = '#252a25';
        for (var row = 0; row < count; row += 1) {
          for (var col = 0; col < count; col += 1) {
            if (qr.isDark(row, col)) {
              ctx.fillRect(startX + col * cell, startY + row * cell, cell, cell);
            }
          }
        }
        ctx.fillStyle = '#73756a';
        ctx.font = '8.5px "Cascadia Mono", Consolas, monospace';
        ctx.fillText('SCAN TO REISSUE / 扫码复原此票', 756, 584);
      } catch (error) {
        ctx.fillStyle = '#73756a';
        ctx.font = '10px "Cascadia Mono", Consolas, monospace';
        ctx.fillText('QR DATA TOO LONG', 756, 490);
      }
    }

    // 底部轨道
    ctx.strokeStyle = 'rgba(65,72,64,.45)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(56, 596); ctx.lineTo(W - 56, 596); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(56, 604); ctx.lineTo(W - 56, 604); ctx.stroke();
    ctx.strokeStyle = 'rgba(65,72,64,.22)';
    for (var tx = 60; tx < W - 56; tx += 24) {
      ctx.beginPath(); ctx.moveTo(tx, 590); ctx.lineTo(tx, 610); ctx.stroke();
    }

    ctx.fillStyle = '#73756a';
    ctx.font = '9px "Cascadia Mono", Consolas, monospace';
    ctx.fillText('NOT A TRAVEL DOCUMENT / 纪念票，不作乘车凭证', 56, 626);
  }

  [nameInput, stationSelect, roleSelect].forEach(function (el) {
    if (el) el.addEventListener('input', draw);
    if (el) el.addEventListener('change', draw);
  });

  if (downloadButton) {
    downloadButton.addEventListener('click', function () {
      var link = document.createElement('a');
      var safeName = ((nameInput && nameInput.value.trim()) || 'visitor').replace(/[\\/:*?"<>|]/g, '_');
      link.download = 'ratiron-pass-' + safeName + '.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    });
  }

  draw();
})();
