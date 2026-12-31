(function () {
  'use strict';

  var cfg = window.SITE_CONFIG || {};
  var wcfg = cfg.wheel || {};
  if (!wcfg.enabled) return;

  var prizes = wcfg.prizes && wcfg.prizes.length ? wcfg.prizes : [{ label: '10%', value: 10 }];
  var colors = wcfg.colors || ['#ff7a1a', '#22334f'];
  var labelColor = wcfg.labelColor || '#ffffff';
  var n = prizes.length;
  var seg = 360 / n;
  var ns = (cfg.niche || 'site') + '_' + (cfg.variant || 'v');
  var seenKey = 'wheel_seen_' + ns;
  var couponKey = 'wheel_coupon_' + ns;
  var cooldownMs = (wcfg.cooldownDays || 7) * 86400000;
  var ttlMin = wcfg.couponTtlMinutes || 5;
  var ttlMs = ttlMin * 60000;

  function readSeen() {
    try {
      var t = localStorage.getItem(seenKey);
      if (t && Date.now() - Number(t) < cooldownMs) return true;
    } catch (e) {}
    return document.cookie.indexOf(seenKey + '=1') !== -1;
  }

  function markSeen() {
    try { localStorage.setItem(seenKey, String(Date.now())); } catch (e) {}
    document.cookie = seenKey + '=1; max-age=' + Math.round(cooldownMs / 1000) + '; path=/; SameSite=Lax';
  }

  function saveCoupon(code, value) {
    var expiresAt = Date.now() + ttlMs;
    try { localStorage.setItem(couponKey, JSON.stringify({ code: code, value: value, expiresAt: expiresAt })); } catch (e) {}
    var input = document.querySelector('#lead-form input[name="coupon"]');
    if (input) {
      input.value = code + ' (-' + value + '%)';
      var note = document.getElementById('couponNote');
      if (note) {
        note.textContent = 'Ваша скидка ' + value + '% учтена в заявке (купон ' + code + '). Действует ' + ttlMin + ' минут с момента выигрыша';
        note.hidden = false;
      }
    }
    return expiresAt;
  }

  function clearCoupon() {
    try { localStorage.removeItem(couponKey); } catch (e) {}
    var input = document.querySelector('#lead-form input[name="coupon"]');
    if (input) input.value = '';
    var note = document.getElementById('couponNote');
    if (note) note.hidden = true;
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function startCouponTimer(expiresAt) {
    var el = overlay.querySelector('.wheel-timer b');
    var box = overlay.querySelector('.wheel-timer');
    var cta = overlay.querySelector('.wheel-cta');
    if (!el || !box) return;
    var timer = setInterval(function () {
      var left = expiresAt - Date.now();
      if (left <= 0) {
        clearInterval(timer);
        box.textContent = 'Срок действия скидки истёк — прокрутите сайт и оставьте заявку ещё раз.';
        box.classList.add('is-expired');
        if (cta) cta.hidden = true;
        clearCoupon();
        return;
      }
      var s = Math.floor(left / 1000);
      el.textContent = pad2(Math.floor(s / 60)) + ':' + pad2(s % 60);
    }, 500);
  }

  function polar(cx, cy, r, deg) {
    var a = (deg - 90) * Math.PI / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  }

  function sector(cx, cy, r, from, to) {
    var p1 = polar(cx, cy, r, from);
    var p2 = polar(cx, cy, r, to);
    var large = (to - from) > 180 ? 1 : 0;
    return 'M' + cx + ' ' + cy +
      ' L' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2) +
      ' A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + p2[0].toFixed(2) + ' ' + p2[1].toFixed(2) + ' Z';
  }

  function buildSvg() {
    var cx = 160, cy = 160, r = 150;
    var parts = ['<svg class="wheel-svg" viewBox="0 0 320 320" role="img" aria-label="Колесо призов">'];
    parts.push('<circle cx="160" cy="160" r="156" fill="' + (wcfg.ringColor || colors[1]) + '"/>');
    for (var i = 0; i < n; i++) {
      var fill = colors[i % colors.length];
      parts.push('<path d="' + sector(cx, cy, r, i * seg, (i + 1) * seg) + '" fill="' + fill + '"/>');
    }
    parts.push('<circle cx="160" cy="160" r="34" fill="' + (wcfg.hubColor || '#ffffff') + '"/>');
    parts.push('<text x="160" y="160" text-anchor="middle" dominant-baseline="central" font-size="13" font-weight="700" fill="' + (wcfg.hubTextColor || colors[1]) + '">ПРИЗ</text>');
    for (var j = 0; j < n; j++) {
      var mid = (j + 0.5) * seg;
      var p = polar(cx, cy, r * 0.66, mid);
      parts.push('<text x="' + p[0].toFixed(1) + '" y="' + p[1].toFixed(1) + '" text-anchor="middle" dominant-baseline="central" font-size="20" font-weight="800" fill="' + labelColor + '" transform="rotate(' + mid.toFixed(1) + ' ' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')">' + prizes[j].label + '</text>');
    }
    parts.push('</svg>');
    return parts.join('');
  }

  var overlay = null;
  var spinning = false;
  var shown = false;

  function build() {
    overlay = document.createElement('div');
    overlay.className = 'wheel-overlay';
    overlay.id = 'wheelOverlay';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.innerHTML =
      '<div class="wheel-card" role="dialog" aria-modal="true" aria-labelledby="wheelTitle">' +
        '<button class="wheel-close" type="button" aria-label="Закрыть окно">&#10005;</button>' +
        '<div class="wheel-badge">Подарок</div>' +
        '<h2 class="wheel-title" id="wheelTitle">' + (wcfg.title || 'Крутите колесо и заберите скидку') + '</h2>' +
        '<p class="wheel-sub">' + (wcfg.subtitle || 'Крутите и узнайте свою скидку.') + '</p>' +
        '<div class="wheel-stage">' +
          '<div class="wheel-pointer" aria-hidden="true"></div>' +
          buildSvg() +
        '</div>' +
        '<button class="wheel-btn" type="button">Крутить колесо</button>' +
        '<div class="wheel-result" hidden>' +
          '<div class="wheel-result-title">Ваша скидка — <span class="wheel-value"></span></div>' +
          '<div class="wheel-coupon">Купон: <b></b></div>' +
          '<div class="wheel-timer">Скидка действует ещё <b>05:00</b> — успейте оставить заявку</div>' +
          '<button class="wheel-cta" type="button">Получить скидку</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);

    overlay.querySelector('.wheel-close').addEventListener('click', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    overlay.querySelector('.wheel-btn').addEventListener('click', spin);
    overlay.querySelector('.wheel-cta').addEventListener('click', function () {
      close();
      var form = document.getElementById('lead-form');
      if (form) {
        form.scrollIntoView({ behavior: 'smooth', block: 'center' });
        var phone = form.querySelector('input[name="contact"]');
        if (phone) setTimeout(function () { phone.focus({ preventScroll: true }); }, 600);
      }
    });
  }

  function open() {
    if (shown || readSeen()) return;
    if (!overlay) build();
    shown = true;
    markSeen();
    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('wheel-locked');
    if (window.reachGoal) window.reachGoal('wheel_open');
  }

  function close() {
    if (!overlay) return;
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('wheel-locked');
  }

  function spin() {
    if (spinning) return;
    spinning = true;
    var btn = overlay.querySelector('.wheel-btn');
    btn.disabled = true;
    btn.textContent = 'Крутим…';

    var idx = Math.floor(Math.random() * n);
    var jitter = (Math.random() - 0.5) * (seg * 0.5);
    var total = 360 * 6 + (360 - (idx + 0.5) * seg + jitter);
    var svg = overlay.querySelector('.wheel-svg');
    svg.style.transition = 'transform 4.6s cubic-bezier(.16,.84,.24,1)';
    svg.style.transform = 'rotate(' + total.toFixed(1) + 'deg)';

    setTimeout(function () {
      var prize = prizes[idx];
      var code = (wcfg.couponPrefix || 'SKIDKA') + '-' + String(Math.floor(1000 + Math.random() * 9000));
      overlay.querySelector('.wheel-value').textContent = prize.label;
      overlay.querySelector('.wheel-coupon b').textContent = code;
      overlay.querySelector('.wheel-result').hidden = false;
      btn.hidden = true;
      var expiresAt = saveCoupon(code, prize.value);
      startCouponTimer(expiresAt);
      if (window.reachGoal) window.reachGoal('wheel_win');
      spinning = false;
    }, 4800);
  }

  function onScroll() {
    var doc = document.documentElement;
    var max = (doc.scrollHeight - window.innerHeight);
    if (max <= 0) return;
    var pct = (window.scrollY || doc.scrollTop) / max * 100;
    if (pct >= (wcfg.scrollPercent || 50)) {
      window.removeEventListener('scroll', onScroll);
      open();
    }
  }

  function onExit(e) {
    if (e.clientY <= 0 && !e.relatedTarget) {
      document.removeEventListener('mouseout', onExit);
      open();
    }
  }

  function start() {
    if (readSeen()) return;
    setTimeout(open, wcfg.showAfterMs || 10000);
    window.addEventListener('scroll', onScroll, { passive: true });
    if (wcfg.exitIntent) document.addEventListener('mouseout', onExit);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
