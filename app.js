/* EMA-X home page behaviour
   - language switch (ar/en) with dir flip
   - header dark -> white on any scroll (300ms)
   - hero counters: 1 -> target over 1500ms, linear, on idle
   - reveal on view: opacity + translateY(24px), 0.55s, stagger 0.1s, once
   - join band: triggers its own measured choreography via .in
   - app card: scroll-driven phone stack (wheel captured while the card is fully visible)
*/
(function () {
  'use strict';

  var doc = document.documentElement;
  var header = document.getElementById('header');
  var langBtn = document.getElementById('langBtn');
  var burger = document.getElementById('burger');
  var mobileNav = document.getElementById('mobileNav');
  var lang = 'ar';

  /* ---------- language ---------- */
  function setLang(next) {
    lang = next;
    doc.lang = next;
    doc.dir = next === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-ar][data-en]').forEach(function (el) {
      var v = el.getAttribute('data-' + next);
      if (v != null) el.textContent = v;
    });
    langBtn.querySelector('.lang-current').textContent = next === 'ar' ? 'EN' : 'ع';
    langBtn.setAttribute('aria-label', next === 'ar' ? 'Switch to English' : 'التبديل إلى العربية');
  }
  langBtn.addEventListener('click', function () { setLang(lang === 'ar' ? 'en' : 'ar'); });

  /* ---------- header ---------- */
  function onScroll() {
    if (window.scrollY > 4) header.classList.add('is-stuck');
    else header.classList.remove('is-stuck');
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- mobile nav ---------- */
  burger.addEventListener('click', function () {
    var open = mobileNav.classList.toggle('open');
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  mobileNav.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') {
      mobileNav.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
    }
  });

  /* ---------- counters ---------- */
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var counters = document.querySelectorAll('.num[data-count]');

  function runCounters() {
    counters.forEach(function (el) {
      var target = parseInt(el.getAttribute('data-count'), 10);
      var suffix = el.getAttribute('data-suffix') || '';
      if (reduce) { el.textContent = target.toLocaleString('en-US') + suffix; return; }
      var start = null;
      el.textContent = '1' + suffix;
      function step(ts) {
        if (!start) start = ts;
        var p = Math.min((ts - start) / 1500, 1);
        el.textContent = Math.floor(p * (target - 1) + 1).toLocaleString('en-US') + suffix;
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = target.toLocaleString('en-US') + suffix;
      }
      requestAnimationFrame(step);
    });
  }
  if (counters.length) {
    if (reduce) runCounters();
    else if ('requestIdleCallback' in window) requestIdleCallback(runCounters, { timeout: 2000 });
    else setTimeout(runCounters, 1000);
  }

  /* ---------- reveal ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.15 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- join band ---------- */
  var joinBand = document.getElementById('join');
  if (joinBand) {
    if ('IntersectionObserver' in window && !reduce) {
      var jo = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { joinBand.classList.add('in'); jo.unobserve(joinBand); }
        });
      }, { threshold: 0.15 });
      jo.observe(joinBand);
    } else {
      joinBand.classList.add('in');
    }
  }

  /* ---------- app card: scroll-driven phone stack ---------- */
  var card = document.getElementById('appCard');
  if (!card) return;

  var slides = [
    {
      tag: 'لوحة تحكم',
      tagEn: 'Dashboard',
      bullets: [
        ['كل أرقام شغلك في شاشة واحدة', 'Every number in one screen'],
        ['تقارير بتتحدث لحظياً', 'Reports that update live']
      ]
    },
    {
      tag: 'مخزون وفواتير',
      tagEn: 'Inventory & invoices',
      bullets: [
        ['مخزون بيتخصم مع كل فاتورة', 'Stock deducted with every invoice'],
        ['فواتير بيع وشراء ومرتجعات', 'Sales, purchase and returns']
      ]
    },
    {
      tag: 'صلاحيات وأدوار',
      tagEn: 'Roles & permissions',
      bullets: [
        ['كل مستخدم بيشوف اللي يخصه', 'Each user sees only their part'],
        ['سجل كامل لكل حركة', 'A full log of every action']
      ]
    }
  ];

  var phones = card.querySelectorAll('.phone');
  var bulletList = card.querySelector('.card-bullets');
  var cardTag = card.querySelector('.card-tag');
  var current = 0;
  var locked = false;
  var touchStart = 0;

  function paintBullets(dir) {
    var s = slides[current];
    var ul = document.createElement('ul');
    ul.className = 'bullets';
    s.bullets.forEach(function (b, i) {
      var li = document.createElement('li');
      li.style.animationDelay = (i * 0.1) + 's';
      li.textContent = lang === 'ar' ? b[0] : b[1];
      ul.appendChild(li);
    });
    if (reduce) {
      bulletList.innerHTML = '';
      bulletList.appendChild(ul);
    } else {
      ul.style.animationName = 'bulletIn';
      var old = bulletList.firstElementChild;
      if (old && dir) {
        old.style.animationName = 'bulletOut';
        old.style.animationDirection = 'normal';
        old.addEventListener('animationend', function () { old.remove(); });
      } else if (old) {
        old.remove();
      }
      bulletList.appendChild(ul);
    }
    if (cardTag) cardTag.textContent = lang === 'ar' ? s.tag : s.tagEn;
  }

  function layout() {
    phones.forEach(function (ph, i) {
      var pos = i - current;
      if (pos < 0) pos = 0;
      if (pos > 2) pos = 2;
      ph.style.transform = 'translate3d(' + (-20 * pos) + 'px,' + (45 * pos) + 'px,0) scale(' + (1 - 0.15 * pos) + ')';
      ph.style.zIndex = String(10 - pos);
      ph.style.opacity = '1';
    });
  }

  function go(step) {
    var next = current + step;
    if (next < 0 || next >= slides.length || locked) return;
    current = next;
    layout();
    paintBullets(step);
    locked = true;
    setTimeout(function () { locked = false; }, 500);
  }

  layout();
  paintBullets(0);

  window.addEventListener('wheel', function (e) {
    if (reduce) return;
    var r = card.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) return;
    if (locked) { e.preventDefault(); return; }
    if (e.deltaY > 0 && current < slides.length - 1) { e.preventDefault(); go(1); }
    else if (e.deltaY < 0 && current > 0) { e.preventDefault(); go(-1); }
  }, { passive: false });

  card.addEventListener('touchstart', function (e) { touchStart = e.touches[0].clientY; }, { passive: true });
  card.addEventListener('touchend', function (e) {
    if (reduce) return;
    var r = card.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) return;
    var d = touchStart - e.changedTouches[0].clientY;
    if (d > 50) go(1); else if (d < -50) go(-1);
  }, { passive: true });
})();
