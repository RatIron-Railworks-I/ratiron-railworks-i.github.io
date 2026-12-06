(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;

  /* ---------- Mobile navigation ---------- */
  var navToggle = doc.querySelector('[data-nav-toggle]');
  var siteNav = doc.querySelector('[data-site-nav]');
  var navScrim = doc.querySelector('[data-nav-scrim]');
  var navOpen = false;

  function setNav(open, restoreFocus) {
    if (!navToggle || !siteNav) return;
    navOpen = open;
    navToggle.setAttribute('aria-expanded', String(open));
    siteNav.classList.toggle('is-open', open);
    doc.body.classList.toggle('nav-open', open);
    if (navScrim) navScrim.hidden = !open;
    var label = navToggle.querySelector('.sr-only');
    if (label) label.textContent = open ? '关闭导航菜单' : '打开导航菜单';
    if (!open && restoreFocus) navToggle.focus();
  }

  if (navToggle && siteNav) {
    navToggle.addEventListener('click', function () {
      setNav(!navOpen, false);
    });
    siteNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () { setNav(false, false); });
    });
    if (navScrim) {
      navScrim.addEventListener('click', function () { setNav(false, true); });
    }
    doc.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && navOpen) setNav(false, true);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 980 && navOpen) setNav(false, false);
    });
  }

  /* ---------- Header state & back to top ---------- */
  var header = doc.querySelector('[data-site-header]');
  var backToTop = doc.querySelector('[data-back-to-top]');
  var scrollTicking = false;

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle('is-scrolled', y > 10);
    if (backToTop) backToTop.classList.toggle('is-visible', y > 760);
    scrollTicking = false;
  }

  window.addEventListener('scroll', function () {
    if (!scrollTicking) {
      window.requestAnimationFrame(onScroll);
      scrollTicking = true;
    }
  }, { passive: true });
  onScroll();

  if (backToTop) {
    backToTop.addEventListener('click', function () {
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  /* ---------- Current year ---------- */
  doc.querySelectorAll('[data-current-year]').forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* ---------- Reveal on scroll ---------- */
  var revealItems = Array.prototype.slice.call(doc.querySelectorAll('[data-reveal]'));
  if (revealItems.length) {
    if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      var revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
      revealItems.forEach(function (el) { revealObserver.observe(el); });
    } else {
      revealItems.forEach(function (el) { el.classList.add('is-visible'); });
    }
  }

  /* ---------- Project filters ---------- */
  var filterScope = doc.querySelector('[data-filter-scope="projects"]');
  if (filterScope) {
    var filterButtons = Array.prototype.slice.call(filterScope.querySelectorAll('[data-filter]'));
    var groups = Array.prototype.slice.call(doc.querySelectorAll('[data-project-group]'));
    var countEl = filterScope.querySelector('[data-filter-count]');

    function applyFilter(filter) {
      var total = 0;
      groups.forEach(function (group) {
        var cards = Array.prototype.slice.call(group.querySelectorAll('.project-card'));
        var visible = 0;
        cards.forEach(function (card) {
          var show = filter === 'all' || card.getAttribute('data-status') === filter;
          card.hidden = !show;
          if (show) visible += 1;
        });
        group.hidden = visible === 0;
        total += visible;
      });
      if (countEl) countEl.textContent = '显示 ' + total + ' 项工程';
    }

    filterButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        var filter = button.getAttribute('data-filter') || 'all';
        filterButtons.forEach(function (item) {
          var active = item === button;
          item.classList.toggle('is-active', active);
          item.setAttribute('aria-pressed', String(active));
        });
        applyFilter(filter);
      });
    });

    applyFilter('all');
  }

  /* ---------- Gallery lightbox ---------- */
  var dialog = doc.querySelector('[data-lightbox]');
  var galleryButtons = Array.prototype.slice.call(doc.querySelectorAll('[data-gallery-open]'));

  if (dialog && galleryButtons.length) {
    var lbImage = dialog.querySelector('[data-lightbox-image]');
    var lbTitle = dialog.querySelector('[data-lightbox-title]');
    var lbMeta = dialog.querySelector('[data-lightbox-meta]');
    var lbDescription = dialog.querySelector('[data-lightbox-description]');
    var lastTrigger = null;

    function openLightbox(button) {
      lastTrigger = button;
      var title = button.getAttribute('data-title') || '';
      if (lbImage) {
        lbImage.src = button.getAttribute('data-full') || '';
        lbImage.alt = title;
      }
      if (lbTitle) lbTitle.textContent = title;
      if (lbMeta) lbMeta.textContent = button.getAttribute('data-meta') || '';
      if (lbDescription) lbDescription.textContent = button.getAttribute('data-description') || '';
      doc.body.classList.add('lightbox-open');
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }

    function closeLightbox() {
      if (typeof dialog.close === 'function' && dialog.open) dialog.close();
      else dialog.removeAttribute('open');
    }

    galleryButtons.forEach(function (button) {
      button.addEventListener('click', function () { openLightbox(button); });
    });

    dialog.querySelectorAll('[data-lightbox-close]').forEach(function (button) {
      button.addEventListener('click', closeLightbox);
    });

    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) closeLightbox();
    });

    dialog.addEventListener('close', function () {
      doc.body.classList.remove('lightbox-open');
      if (lastTrigger) lastTrigger.focus();
      if (lbImage) lbImage.removeAttribute('src');
    });
  }

  /* ---------- Respect reduced motion in inline SVG ---------- */
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    doc.querySelectorAll('svg').forEach(function (svg) {
      if (typeof svg.pauseAnimations === 'function') svg.pauseAnimations();
    });
  }
})();
