(function () {
  'use strict';

  var doc = document;

  /* ---------- Line highlight ---------- */
  var filterButtons = Array.prototype.slice.call(doc.querySelectorAll('[data-network-filter]'));
  var routes = Array.prototype.slice.call(doc.querySelectorAll('.network-route'));
  var tags = Array.prototype.slice.call(doc.querySelectorAll('.network-line-tags [data-line]'));
  var stationNodes = Array.prototype.slice.call(doc.querySelectorAll('.network-station'));

  if (filterButtons.length) {
    filterButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        var filter = button.getAttribute('data-network-filter') || 'all';

        filterButtons.forEach(function (item) {
          var active = item === button;
          item.classList.toggle('is-active', active);
          item.setAttribute('aria-pressed', String(active));
        });

        routes.forEach(function (route) {
          route.classList.toggle('is-dimmed', filter !== 'all' && route.getAttribute('data-line') !== filter);
        });

        tags.forEach(function (tag) {
          tag.classList.toggle('is-dimmed', filter !== 'all' && tag.getAttribute('data-line') !== filter);
        });

        stationNodes.forEach(function (station) {
          var ids = (station.getAttribute('data-lines') || '').split(/\s+/);
          station.classList.toggle('is-dimmed', filter !== 'all' && ids.indexOf(filter) === -1);
        });
      });
    });
  }

  /* ---------- Departure board ---------- */
  var departurePanel = doc.querySelector('[data-departures]');
  if (departurePanel) {
    var clockEl = departurePanel.querySelector('[data-departure-clock]');
    var rows = Array.prototype.slice.call(departurePanel.querySelectorAll('[data-departure]'));

    function toMinutes(value) {
      if (!value || value.indexOf(':') === -1) return null;
      var parts = value.split(':');
      var h = parseInt(parts[0], 10);
      var m = parseInt(parts[1], 10);
      if (isNaN(h) || isNaN(m)) return null;
      return h * 60 + m;
    }

    function formatMinutes(total) {
      var day = Math.floor(total / 1440);
      var mins = ((total % 1440) + 1440) % 1440;
      var h = Math.floor(mins / 60);
      var m = mins % 60;
      var prefix = day > 0 ? '明日 ' : '';
      return prefix + String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
    }

    function updateBoard() {
      var now = new Date();
      var nowMinutes = now.getHours() * 60 + now.getMinutes();
      if (clockEl) clockEl.textContent = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');

      rows.forEach(function (row) {
        var nextEl = row.querySelector('[data-next]');
        if (!nextEl) return;
        if (row.getAttribute('data-status') !== 'open') {
          nextEl.textContent = '—';
          return;
        }
        var first = toMinutes(row.getAttribute('data-first'));
        var last = toMinutes(row.getAttribute('data-last'));
        var headway = parseInt(row.getAttribute('data-headway'), 10);
        if (first === null || last === null || !headway) {
          nextEl.textContent = '—';
          return;
        }

        var next;
        if (nowMinutes < first) {
          next = first;
        } else if (nowMinutes > last) {
          next = first + 1440;
        } else {
          next = first + Math.ceil((nowMinutes - first) / headway) * headway;
          if (next > last) next = first + 1440;
        }

        var diff = next - nowMinutes;
        nextEl.textContent = formatMinutes(next);
        nextEl.classList.toggle('is-soon', diff <= 2);
      });
    }

    updateBoard();
    window.setInterval(updateBoard, 30000);
  }

  /* ---------- Copy station coordinates ---------- */
  doc.querySelectorAll('[data-copy]').forEach(function (button) {
    button.addEventListener('click', function () {
      var text = button.getAttribute('data-copy') || '';
      var label = button.querySelector('i');
      function done() {
        if (!label) return;
        var old = label.textContent;
        label.textContent = '已复制';
        button.classList.add('is-copied');
        window.setTimeout(function () {
          label.textContent = old;
          button.classList.remove('is-copied');
        }, 1800);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () {});
      } else {
        var area = doc.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        doc.body.appendChild(area);
        area.select();
        try { doc.execCommand('copy'); done(); } catch (err) {}
        doc.body.removeChild(area);
      }
    });
  });
})();
