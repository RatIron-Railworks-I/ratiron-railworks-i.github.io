(function () {
  'use strict';

  var dialog = document.querySelector('[data-search-dialog]');
  if (!dialog) return;
  var openButton = document.querySelector('[data-search-open]');
  var closeButton = dialog.querySelector('[data-search-close]');
  var input = dialog.querySelector('[data-search-input]');
  var results = dialog.querySelector('[data-search-results]');
  var endpoint = '/assets/data/search.json';
  var items = [];
  var loaded = false;
  var loading = false;

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }

  function quickLinks() {
    return '<div class="search-quick">'
      + '<p>试试这些地方</p>'
      + '<div>'
      + '<a href="/network/">路网总览</a>'
      + '<a href="/projects/">工程一览</a>'
      + '<a href="/log/">工务日志</a>'
      + '<a href="/guide/">乘车指南</a>'
      + '</div></div>';
  }

  function render(query) {
    if (!loaded) {
      results.innerHTML = '<p class="search-status">正在读取档案…</p>';
      return;
    }
    var q = query.trim().toLowerCase();
    if (!q) {
      results.innerHTML = quickLinks();
      return;
    }

    var matches = items.filter(function (item) {
      return (item.title + ' ' + item.category + ' ' + item.excerpt).toLowerCase().indexOf(q) !== -1;
    }).slice(0, 9);

    if (!matches.length) {
      results.innerHTML = '<p class="search-status">没有找到“' + escapeHtml(query) + '”。试试车站名、线路编号或工程名。</p>' + quickLinks();
      return;
    }

    results.innerHTML = matches.map(function (item) {
      return '<a class="search-result" href="' + escapeHtml(item.url) + '">'
        + '<span class="search-result__cat">' + escapeHtml(item.category) + '</span>'
        + '<span class="search-result__body"><strong>' + escapeHtml(item.title) + '</strong><small>' + escapeHtml(item.excerpt) + '</small></span>'
        + '<span class="search-result__arrow" aria-hidden="true">↗</span>'
        + '</a>';
    }).join('');
  }

  function load() {
    if (loaded || loading) return;
    loading = true;
    fetch(endpoint)
      .then(function (response) {
        if (!response.ok) throw new Error('search index unavailable');
        return response.json();
      })
      .then(function (payload) {
        items = payload.items || [];
        loaded = true;
        loading = false;
        render(input.value);
      })
      .catch(function () {
        loading = false;
        results.innerHTML = '<p class="search-status">搜索索引暂时无法加载，请刷新页面后重试。</p>';
      });
  }

  function open() {
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    document.body.classList.add('search-open');
    load();
    window.setTimeout(function () { input.focus(); }, 60);
  }

  function close() {
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
    document.body.classList.remove('search-open');
  }

  if (openButton) {
    openButton.addEventListener('click', function (event) {
      event.preventDefault();
      open();
    });
  }

  if (closeButton) closeButton.addEventListener('click', close);

  dialog.addEventListener('click', function (event) {
    if (event.target === dialog) close();
  });

  dialog.addEventListener('close', function () {
    document.body.classList.remove('search-open');
  });

  input.addEventListener('input', function () { render(input.value); });
  input.addEventListener('keydown', function (event) {
    if (event.key !== 'Enter') return;
    var first = results.querySelector('.search-result');
    if (first) {
      event.preventDefault();
      first.click();
    }
  });

  results.addEventListener('click', function (event) {
    var link = event.target.closest('a');
    if (link) close();
  });

  document.addEventListener('keydown', function (event) {
    var tag = (event.target.tagName || '').toLowerCase();
    var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || event.target.isContentEditable;
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (dialog.open) close(); else open();
    } else if (event.key === '/' && !typing && !dialog.open) {
      event.preventDefault();
      open();
    }
  });
})();
