(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};

  function reachGoal(name) {
    if (cfg.metrikaId && typeof window.ym === 'function') {
      try { window.ym(cfg.metrikaId, 'reachGoal', name); } catch (e) {}
    }
  }
  window.reachGoal = reachGoal;

  if (cfg.metrikaId) {
    (function (m, e, t, r, i, k, a) {
      m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
      m[i].l = 1 * new Date();
      k = e.createElement(t); a = e.getElementsByTagName(t)[0];
      k.async = 1; k.src = r; a.parentNode.insertBefore(k, a);
    })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
    window.ym(cfg.metrikaId, 'init', {
      clickmap: true,
      trackLinks: true,
      accurateTrackBounce: true,
      webvisor: true
    });
  }

  document.querySelectorAll('.dev-link').forEach(function (link) {
    link.addEventListener('click', function () { reachGoal('dev_link_click'); });
  });

  document.querySelectorAll('input[type="tel"]').forEach(function (input) {
    input.addEventListener('input', function () {
      var d = input.value.replace(/\D/g, '');
      if (!d) { input.value = ''; return; }
      if (d[0] === '8') d = '7' + d.slice(1);
      if (d[0] !== '7') d = '7' + d;
      d = d.slice(0, 11);
      var out = '+7';
      if (d.length > 1) out += ' (' + d.slice(1, 4);
      if (d.length >= 4) out += ') ' + d.slice(4, 7);
      if (d.length >= 7) out += '-' + d.slice(7, 9);
      if (d.length >= 9) out += '-' + d.slice(9, 11);
      input.value = out;
    });
  });

  var couponKey = 'wheel_coupon_' + (cfg.niche || 'site') + '_' + (cfg.variant || 'v');

  function readActiveCoupon() {
    try {
      var raw = localStorage.getItem(couponKey);
      if (!raw) return null;
      var c = JSON.parse(raw);
      if (!c || !c.code) return null;
      if (c.expiresAt && c.expiresAt < Date.now()) {
        localStorage.removeItem(couponKey);
        return null;
      }
      return c;
    } catch (e) { return null; }
  }

  function couponLabel(c) { return c.code + ' (-' + c.value + '%)'; }

  var storedCoupon = readActiveCoupon();
  if (storedCoupon && storedCoupon.code) {
    var couponInput = document.querySelector('#lead-form input[name="coupon"]');
    if (couponInput) couponInput.value = couponLabel(storedCoupon);
    var couponNote = document.getElementById('couponNote');
    if (couponNote) {
      couponNote.textContent = 'Ваша скидка ' + storedCoupon.value + '% учтена в заявке (купон ' + storedCoupon.code + ')';
      couponNote.hidden = false;
    }
  }
  window.__refreshCoupon = function () {
    var c = readActiveCoupon();
    var inp = document.querySelector('#lead-form input[name="coupon"]');
    var note = document.getElementById('couponNote');
    if (c) {
      if (inp) inp.value = couponLabel(c);
      if (note) {
        note.textContent = 'Ваша скидка ' + c.value + '% учтена в заявке (купон ' + c.code + ')';
        note.hidden = false;
      }
    } else {
      if (inp) inp.value = '';
      if (note) note.hidden = true;
    }
  };
  document.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('.wheel-cta')) setTimeout(window.__refreshCoupon, 50);
  });

  /* ---------- Шапка: фон при скролле ---------- */
  var header = document.getElementById('header');
  var onScroll = function () {
    if (window.scrollY > 20) header.classList.add('scrolled');
    else header.classList.remove('scrolled');
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Мобильная анимация: плашка в hero уезжает в сторону при скролле ---------- */
  var fc2 = document.querySelector('.hero .fc-2');
  var heroTick = false;
  function heroScrollFx() {
    heroTick = false;
    if (!fc2) return;
    var isMobile = window.innerWidth <= 920 || (window.matchMedia && window.matchMedia('(max-width: 920px)').matches);
    if (!isMobile) {
      fc2.style.transform = '';
      fc2.style.opacity = '';
      return;
    }
    var y = window.pageYOffset || document.documentElement.scrollTop || window.scrollY || 0;
    var heroSec = document.querySelector('.hero');
    var hh = (heroSec && heroSec.offsetHeight) || 700;
    var p = Math.max(0, Math.min(1, (y - hh * 0.45) / (hh * 0.55)));
    var e = p * p * (3 - 2 * p);
    fc2.style.transform = 'translate3d(' + (e * 280).toFixed(1) + 'px,' + (e * -42).toFixed(1) + 'px,0) rotate(' + (e * 14).toFixed(2) + 'deg) scale(' + (1 - e * 0.14).toFixed(3) + ')';
    fc2.style.opacity = (1 - e * 0.99).toFixed(3);
  }
  function onHeroScroll() {
    if (!fc2) return;
    if (window.requestAnimationFrame) {
      if (!heroTick) { heroTick = true; window.requestAnimationFrame(heroScrollFx); }
    } else {
      heroScrollFx();
    }
  }
  if (fc2) {
    window.addEventListener('scroll', onHeroScroll, { passive: true });
    window.addEventListener('resize', onHeroScroll);
    window.addEventListener('touchmove', onHeroScroll, { passive: true });
    document.addEventListener('scroll', onHeroScroll, { passive: true });
    heroScrollFx();
  }

  /* ---------- Мобильное меню ---------- */
  var burger = document.getElementById('burger');
  var nav = document.getElementById('nav');
  if (burger && nav) {
    burger.addEventListener('click', function () {
      nav.classList.toggle('open');
      burger.classList.toggle('open');
      burger.setAttribute('aria-expanded', nav.classList.contains('open') ? 'true' : 'false');
    });
    nav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        nav.classList.remove('open');
        burger.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- Появление блоков при скролле ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- FAQ ---------- */
  document.querySelectorAll('.faq-item').forEach(function (item) {
    var btn = item.querySelector('.faq-q');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var isOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach(function (o) {
        o.classList.remove('open');
        var b = o.querySelector('.faq-q');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* ---------- Контакты из конфига ---------- */
  function setLink(selector, url, text) {
    document.querySelectorAll(selector).forEach(function (el) {
      if (url) {
        el.href = url;
        el.style.display = '';
        if (text) {
          if (el.querySelector('span')) el.querySelector('span').textContent = text;
          else if (!el.querySelector('small')) el.textContent = text;
        }
      } else {
        el.style.display = 'none';
      }
    });
  }
  setLink('[data-contact="phone"]', cfg.phone ? 'tel:' + String(cfg.phone).replace(/[^\d+]/g, '') : '', cfg.phone || '');

  /* ---------- Лайтбокс для галереи ---------- */
  var shots = Array.prototype.slice.call(document.querySelectorAll('.shot'));
  var lb = document.getElementById('lightbox');
  var lbImg = document.getElementById('lb-img');
  var lbCap = document.getElementById('lb-cap');
  var current = 0;

  function openLb(i) {
    if (!lb || !shots.length) return;
    current = (i + shots.length) % shots.length;
    var w = shots[current];
    var img = w.querySelector('img');
    lbImg.src = img.getAttribute('data-full') || img.getAttribute('src');
    lbImg.alt = img.alt;
    lbCap.textContent = w.getAttribute('data-title') || img.alt;
    lb.classList.add('open');
    lb.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeLb() {
    if (!lb) return;
    lb.classList.remove('open');
    lb.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  shots.forEach(function (w, i) {
    w.addEventListener('click', function () { openLb(i); });
  });
  if (lb) {
    lb.querySelector('.lightbox-close').addEventListener('click', closeLb);
    lb.querySelector('.lightbox-prev').addEventListener('click', function (e) { e.stopPropagation(); openLb(current - 1); });
    lb.querySelector('.lightbox-next').addEventListener('click', function (e) { e.stopPropagation(); openLb(current + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowLeft') openLb(current - 1);
      if (e.key === 'ArrowRight') openLb(current + 1);
    });
  }

  /* ---------- Форма заявки ---------- */
  var form = document.getElementById('lead-form');
  var msgBox = document.getElementById('form-msg');
  if (!form) return;

  function showMsg(type, text) {
    if (!msgBox) return;
    msgBox.className = 'form-msg ' + type;
    msgBox.textContent = text;
    msgBox.style.display = 'block';
  }

  function isValidPhone(v) {
    if (!/^\+?[\d\s\-().]+$/.test(v)) return false;
    var digits = v.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) return false;
    var seen = {}, distinct = 0;
    for (var i = 0; i < digits.length; i++) {
      if (!seen[digits.charAt(i)]) { seen[digits.charAt(i)] = true; distinct++; }
    }
    return distinct >= 3;
  }
  function markInvalid(input, invalid) {
    if (!input) return;
    if (invalid) {
      input.classList.add('is-invalid');
      input.setAttribute('aria-invalid', 'true');
    } else {
      input.classList.remove('is-invalid');
      input.removeAttribute('aria-invalid');
    }
  }
  var nameInput = document.getElementById('f-name');
  var contactInput = document.getElementById('f-contact');
  [nameInput, contactInput].forEach(function (inp) {
    if (inp) inp.addEventListener('input', function () { markInvalid(inp, false); });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var fd = new FormData(form);
    var data = {
      name: (fd.get('name') || '').toString().trim(),
      phone: (fd.get('contact') || '').toString().trim(),
      channel: (fd.get('channel') || '').toString().trim() || 'Позвонить',
      service: (fd.get('service') || '').toString().trim(),
      message: (fd.get('message') || '').toString().trim()
    };
    if (!data.name) {
      markInvalid(nameInput, true);
      markInvalid(contactInput, false);
      showMsg('err', 'Пожалуйста, укажите имя — как к вам обращаться.');
      if (nameInput) nameInput.focus();
      return;
    }
    if (!data.phone) {
      markInvalid(contactInput, true);
      showMsg('err', 'Укажите телефон для связи — без него мы не сможем подтвердить заявку.');
      if (contactInput) contactInput.focus();
      return;
    }
    if (!isValidPhone(data.phone)) {
      markInvalid(contactInput, true);
      showMsg('err', 'Проверьте телефон: нужен номер в формате +7 XXX XXX-XX-XX.');
      if (contactInput) contactInput.focus();
      return;
    }
    markInvalid(contactInput, false);

    var active = readActiveCoupon();
    if (!active) {
      var stale = form.querySelector('input[name="coupon"]');
      if (stale) stale.value = '';
    }
    var coupon = active ? couponLabel(active) : '';
    var nicheTitle = 'Заборы и ворота';
    var siteLabel = [nicheTitle, cfg.brand, cfg.city, cfg.variant].filter(Boolean).join(' · ');

    var btn = form.querySelector('button[type="submit"]');
    var oldLabel = btn ? btn.textContent : '';
    var w3key = (cfg.web3formsKey || (cfg.forms && cfg.forms.accessKey) || '').replace(/\s+/g, '');
    if (!w3key) {
      showMsg('err', 'Не удалось отправить заявку. Попробуйте ещё раз чуть позже.');
      return;
    }
    if (btn) { btn.disabled = true; btn.textContent = 'Отправляю…'; }

    var payload = {
      access_key: w3key,
      subject: siteLabel + ' — заявка с сайта',
      from_name: [cfg.brand, cfg.city].filter(Boolean).join(' · ') || 'Сайт',
      botcheck: '',
      name: data.name,
      phone: data.phone,
      channel: data.channel,
      service: data.service,
      message: data.message,
      coupon: coupon,
      city: cfg.city || '',
      brand: cfg.brand || '',
      niche: cfg.niche || '',
      variant: cfg.variant || '',
      site: cfg.siteUrl || '',
      page: location.href,
      sentAt: new Date().toLocaleString('ru-RU')
    };

    fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok || j.success === false || j.success === 'false' || j.ok === false) throw new Error('send failed');
      });
    }).then(function () {
      reachGoal('send_form');
      window.location.href = 'spasibo.html';
    }).catch(function () {
      if (btn) { btn.disabled = false; btn.textContent = oldLabel; }
      showMsg('err', 'Не удалось отправить заявку. Попробуйте ещё раз чуть позже.');
    });
  });
})();
