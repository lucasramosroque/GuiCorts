/* Gui Cort's Barber Shop — JS mínimo, sem dependências.
   1) menu mobile  2) "Aberto agora / Fechado agora" (America/Sao_Paulo)
   3) oculta avaliações de reserva quando o widget Trustindex renderiza. */
(function () {
  'use strict';

  /* ---------- 1. Menu mobile ---------- */
  var toggle = document.querySelector('.menu-toggle');
  var nav = document.getElementById('menu-principal');
  if (toggle && nav) {
    var setOpen = function (open, returnFocus) {
      toggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
      if (!open && returnFocus) toggle.focus();
    };
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') !== 'true';
      setOpen(open);
      if (open) {
        var first = nav.querySelector('a');
        if (first) first.focus();
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') setOpen(false, true);
    });
    var isOpen = function () { return toggle.getAttribute('aria-expanded') === 'true'; };
    var inMenu = function (el) { return !!el && (nav.contains(el) || toggle.contains(el)); };
    // Clique/toque fora do menu fecha.
    document.addEventListener('click', function (e) {
      if (isOpen() && !inMenu(e.target)) setOpen(false);
    });
    // Foco saiu do menu. relatedTarget é null quando o foco vai para um iframe de outro domínio
    // ou para fora da janela; por isso conferimos document.activeElement no próximo tick.
    var checkFocus = function () {
      setTimeout(function () {
        if (isOpen() && !inMenu(document.activeElement)) setOpen(false);
      }, 0);
    };
    nav.addEventListener('focusout', checkFocus);
    toggle.addEventListener('focusout', checkFocus);
    // Foco foi para um iframe (ex.: mapa do Google) ou outra janela.
    window.addEventListener('blur', function () { if (isOpen()) setOpen(false); });
    // Ao redimensionar para desktop, o menu volta ao estado fechado.
    var mq = window.matchMedia('(min-width: 861px)');
    var onMq = function (m) { if (m.matches && isOpen()) setOpen(false); };
    if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq);
  }

  /* ---------- 2. Aberto / fechado ---------- */
  // Minutos desde 00:00. Índice = dia da semana (0 = domingo).
  var SCHEDULE = {
    2: [540, 1170], // ter 09:00–19:30
    3: [540, 1140], // qua 09:00–19:00
    4: [540, 1170], // qui
    5: [540, 1170], // sex
    6: [510, 960]   // sáb 08:30–16:00
  };
  var DAY_NAMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  var WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  function fmt(min) {
    var h = Math.floor(min / 60), m = min % 60;
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }

  function nowInSaoPaulo() {
    var parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Sao_Paulo', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date());
    var o = {};
    parts.forEach(function (p) { o[p.type] = p.value; });
    return { day: WD[o.weekday], min: (parseInt(o.hour, 10) % 24) * 60 + parseInt(o.minute, 10) };
  }

  function computeStatus() {
    var n = nowInSaoPaulo();
    var today = SCHEDULE[n.day];
    if (today && n.min >= today[0] && n.min < today[1]) {
      return { open: true, day: n.day, text: 'Aberto agora · até ' + fmt(today[1]) };
    }
    if (today && n.min < today[0]) {
      return { open: false, day: n.day, text: 'Fechado agora · abre hoje às ' + fmt(today[0]) };
    }
    for (var i = 1; i <= 7; i++) {
      var d = (n.day + i) % 7;
      if (SCHEDULE[d]) {
        var when = i === 1 ? 'amanhã' : DAY_NAMES[d];
        return { open: false, day: n.day, text: 'Fechado agora · abre ' + when + ' às ' + fmt(SCHEDULE[d][0]) };
      }
    }
    return { open: false, day: n.day, text: 'Fechado agora' };
  }

  function renderStatus() {
    var s;
    try { s = computeStatus(); } catch (err) { return; } // mantém texto estático
    document.querySelectorAll('[data-status]').forEach(function (el) {
      el.classList.toggle('is-open', s.open);
      el.classList.toggle('is-closed', !s.open);
      var t = el.querySelector('.status-text');
      if (t) t.textContent = s.text;
    });
    document.querySelectorAll('.hours tr[data-day]').forEach(function (tr) {
      var isToday = Number(tr.getAttribute('data-day')) === s.day;
      tr.classList.toggle('is-today', isToday);
      var tag = tr.querySelector('.today-tag');
      if (tag) tag.hidden = !isToday;
    });
  }
  renderStatus();
  setInterval(renderStatus, 60000);

  /* ---------- 3. Widget de avaliações (Trustindex) ---------- */
  var widget = document.getElementById('reviews-widget');
  var fallback = document.getElementById('reviews-fallback');
  if (widget && fallback) {
    // "Renderizou" = existe algum elemento visível além do <script> colado.
    var hasContent = function () {
      var kids = widget.querySelectorAll('*');
      for (var i = 0; i < kids.length; i++) {
        var tag = kids[i].tagName;
        if (tag !== 'SCRIPT' && tag !== 'NOSCRIPT' && tag !== 'STYLE' && kids[i].getClientRects().length) return true;
      }
      return false;
    };
    var check = function () {
      if (hasContent()) {
        fallback.hidden = true;
        widget.classList.add('is-loaded');
        if (observer) observer.disconnect();
        return true;
      }
      return false;
    };
    var observer = null;
    if (!check() && 'MutationObserver' in window) {
      // Desconecta assim que o widget for detectado (dentro de check()).
      observer = new MutationObserver(function () { check(); });
      observer.observe(widget, { childList: true, subtree: true });
    }
  }
})();
