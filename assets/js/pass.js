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
  var barcodeCode = randomDigits(12);

  logo.onload = function () { logoReady = true; draw(); };
  logo.src = '/assets/images/favicon.svg';

  function randomDigits(length) {
    var out = '';
    if (window.crypto && window.crypto.getRandomValues) {
      var bytes = new Uint8Array(length);
      window.crypto.getRandomValues(bytes);
      for (var i = 0; i < length; i += 1) out += String(bytes[i] % 10);
    } else {
      for (var j = 0; j < length; j += 1) out += String(Math.floor(Math.random() * 10));
    }
    return out;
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

    // 随机装饰条码：不编码姓名、车站或身份，也不覆盖钢印
    var bx = 764;
    var by = 492;
    var bw = 168;
    var bh = 44;
    var seed = hash(barcodeCode);
    ctx.fillStyle = '#252a25';
    var cursor = bx;
    var guard = 4;
    ctx.fillRect(cursor, by, 2, bh);
    cursor += guard;
    while (cursor < bx + bw - guard) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      var barW = 1 + (seed % 3);
      var gapW = 1 + ((seed >> 3) % 2);
      ctx.fillRect(cursor, by, barW, bh);
      cursor += barW + gapW;
    }
    ctx.fillRect(bx + bw - 2, by, 2, bh);
    ctx.fillStyle = '#73756a';
    ctx.font = '8.5px "Cascadia Mono", Consolas, monospace';
    ctx.fillText('RANDOM STUB / 随机存根 · 不关联身份', 764, 556);
    ctx.fillText(barcodeCode.replace(/(\d{4})(?=\d)/g, '$1 '), 764, 570);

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
