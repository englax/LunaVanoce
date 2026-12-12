// Advent calendar screensaver for Luna's kitchen kiosk.
// The plugin passes the weather in the URL fragment; everything else comes from the kiosk's clock.
(function () {
  'use strict';

  var volby = {};
  try { volby = JSON.parse(decodeURIComponent(location.hash.slice(1) || '%7B%7D')) || {}; } catch (e) { volby = {}; }

  var $ = function (id) { return document.getElementById(id); };
  var scena = $('scena');
  var SIRKA = 780, VYSKA = 360;
  var meritko = 1;

  // ---- fit the 780 x 360 scene to whatever the kiosk gives the screensaver ----
  function prizpusob() {
    var w = window.innerWidth || SIRKA, h = window.innerHeight || VYSKA;
    meritko = Math.min(w / SIRKA, h / VYSKA);
    scena.style.transform = 'translate(' + ((w - SIRKA * meritko) / 2) + 'px,' + ((h - VYSKA * meritko) / 2) + 'px) scale(' + meritko + ')';
  }
  prizpusob();

  function nahoda(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---- the season: which doors are open, how many candles burn, what the countdown says ----
  function den(y, m, d) { return new Date(y, m - 1, d); }
  function rozdil(a, b) {
    return Math.round((den(b.getFullYear(), b.getMonth() + 1, b.getDate()) - den(a.getFullYear(), a.getMonth() + 1, a.getDate())) / 86400000);
  }
  function stav(now) {
    var y = now.getFullYear(), m = now.getMonth() + 1, d = now.getDate();
    var dnes = den(y, m, d);
    var rokVanoc = m === 1 ? y - 1 : y;
    var stedry = den(rokVanoc, 12, 24);
    var ctvrta = den(rokVanoc, 12, 24 - stedry.getDay());
    var nedele = [3, 2, 1, 0].map(function (k) { return den(rokVanoc, 12, ctvrta.getDate() - 7 * k); });
    var faze;
    if ((m === 1 && d >= 7) || (m >= 2 && m <= 10)) faze = 'zima';
    else if (dnes < den(rokVanoc, 12, 1)) faze = 'pred';
    else if (m === 12 && d <= 23) faze = 'advent';
    else if (m === 12 && d === 24) faze = 'stedry';
    else if (m === 12 && d <= 30) faze = 'vanoce';
    else if (m === 12 && d === 31) faze = 'silvestr';
    else if (m === 1 && d === 1) faze = 'novyrok';
    else faze = 'trikrale';
    var dvere = [];
    for (var n = 1; n <= 24; n++) {
      var s = 'zavrene';
      if (faze === 'advent') s = n < d ? 'otevrene' : (n === d ? 'dnes' : 'zavrene');
      else if (faze === 'stedry') s = n === 24 ? 'dnes' : 'otevrene';
      else if (faze === 'vanoce' || faze === 'silvestr' || faze === 'novyrok' || faze === 'trikrale') s = 'otevrene';
      dvere[n] = s;
    }
    // How long each candle has been burning, in days (or -1 while it is still new).
    var hori = nedele.map(function (x) { return faze !== 'zima' && x <= dnes ? rozdil(x, dnes) : -1; });
    var svicky = hori.filter(function (x) { return x >= 0; }).length;
    var prvni = nedele[0];
    var dnesNedele = 0, zitraNedele = 0;
    nedele.forEach(function (x, i) {
      var r = rozdil(dnes, x);
      if (r === 0) dnesNedele = i + 1;
      if (r === 1) zitraNedele = i + 1;
    });
    return {
      faze: faze, dvere: dvere, svicky: svicky, hori: hori, d: d,
      doStedreho: rozdil(dnes, stedry),
      doNovehoRoku: rozdil(dnes, den(rokVanoc + 1, 1, 1)),
      prvniAdvent: prvni.getDate() + '. ' + (prvni.getMonth() + 1) + '.',
      dnesNedele: dnesNedele,
      zitraNedele: zitraNedele,
      rokNovy: rokVanoc + 1
    };
  }
  function dny(n) {
    if (n === 1) return 'den';
    if (n >= 2 && n <= 4) return 'dny';
    return 'dní';
  }

  function ted() {
    var now = new Date();
    if (typeof volby.datum === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(volby.datum)) {
      var p = volby.datum.split('-').map(Number);
      var c = typeof volby.cas === 'string' ? volby.cas.split(':').map(Number) : [now.getHours(), now.getMinutes()];
      now = new Date(p[0], p[1] - 1, p[2], c[0] || 0, c[1] || 0);
    }
    return now;
  }

  // ---- weather: the line under the clock and what falls over the scene ----
  var NAZVY = { 'sunny': 'Jasno', 'clear-night': 'Jasná noc', 'partlycloudy': 'Polojasno', 'cloudy': 'Zataženo', 'rainy': 'Déšť', 'pouring': 'Liják', 'lightning-rainy': 'Bouřka', 'lightning': 'Bouřka', 'snowy': 'Sněží', 'snowy-rainy': 'Déšť se sněhem', 'fog': 'Mlha', 'hail': 'Kroupy', 'windy': 'Větrno', 'windy-variant': 'Větrno', 'exceptional': 'Nevlídno' };
  var MRAK = '<path d="M7 14h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 7.5 3.3 3.3 0 0 0 7 14z"/>';
  function svg(obsah, barva) {
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="' + (barva || '#E3EAF0') + '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + obsah + '</svg>';
  }
  var IKONY = {
    slunce: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2 M12 19.5v2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M2.5 12h2 M19.5 12h2 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4"/>'),
    mesic: svg('<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z"/>'),
    polojasno: svg('<path d="M8 3.5v1.5 M3.5 8h1.5 M4.8 4.8l1 1 M11.2 4.8l-1 1"/><path d="M6 10.5a3 3 0 0 1 5-2.2"/><path d="M9 20h8a3.5 3.5 0 0 0 .5-7 5 5 0 0 0-9.4 1.6A2.8 2.8 0 0 0 9 20z"/>'),
    mrak: svg('<path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 11.5 3.3 3.3 0 0 0 7 18z"/>'),
    dest: svg(MRAK + '<path d="M8.5 17.5l-1 2.5 M12.5 17.5l-1 2.5 M16.5 17.5l-1 2.5" stroke="#BFE0FF"/>'),
    snih: svg(MRAK + '<path d="M8.5 18v.01 M12 20v.01 M15.5 18v.01 M10 22v.01 M14 22v.01" stroke-width="2.6"/>'),
    mlha: svg('<path d="M4 8h16 M3 12h18 M5 16h14 M8 20h8"/>'),
    bourka: svg(MRAK + '<path d="M12.5 15l-2.2 3.8h3.2l-2 3.7" stroke="#FFD27A"/>')
  };
  var IKONA_PRO = { 'sunny': 'slunce', 'clear-night': 'mesic', 'partlycloudy': 'polojasno', 'cloudy': 'mrak', 'windy': 'mrak', 'windy-variant': 'mrak', 'exceptional': 'mrak', 'rainy': 'dest', 'pouring': 'dest', 'hail': 'dest', 'snowy': 'snih', 'snowy-rainy': 'snih', 'fog': 'mlha', 'lightning': 'bourka', 'lightning-rainy': 'bourka' };
  var PRSI = { 'rainy': 1, 'pouring': 1, 'lightning-rainy': 1, 'hail': 1, 'snowy-rainy': 1 };

  function vlocky(r, pocet, jemne) {
    var html = '';
    for (var i = 0; i < pocet; i++) {
      var dur = jemne ? 13 + r() * 10 : 7 + r() * 7;
      var v = jemne ? 1.4 + r() * 2 : 2 + r() * 3.5;
      var a = jemne ? 0.35 + r() * 0.45 : 0.55 + r() * 0.4;
      html += '<span class="vlocka" style="left:' + (r() * 100).toFixed(1) + '%;animation-duration:' + dur.toFixed(1) + 's;animation-delay:' + (-r() * dur).toFixed(1) + 's"><span style="width:' + v.toFixed(1) + 'px;height:' + v.toFixed(1) + 'px;background:rgba(255,255,255,' + a.toFixed(2) + ');animation-duration:' + (2.5 + r() * 2.5).toFixed(1) + 's"></span></span>';
    }
    return html;
  }

  function pocasi(sezona) {
    var p = volby.maPocasi ? volby.pocasi : null;
    if (!p) {
      $('pocasi').classList.add('skryt');
    } else {
      $('ikona').innerHTML = IKONY[IKONA_PRO[p] || 'mrak'];
      var t = volby.teplota;
      $('teplota').textContent = typeof t === 'number' && isFinite(t)
        ? (t < 0 ? '−' + Math.abs(Math.round(t)) : String(Math.round(t))) + '°'
        : (NAZVY[p] || p);
    }

    var r = nahoda((p || 'klid').split('').reduce(function (a, ch) { return (a * 31 + ch.charCodeAt(0)) >>> 0; }, 7));
    var html = '';
    var dest = { 'rainy': 30, 'pouring': 54, 'lightning-rainy': 38, 'snowy-rainy': 16, 'hail': 26 }[p] || 0;
    var i, dur;
    for (i = 0; i < dest; i++) {
      dur = (p === 'pouring' ? 0.5 : 0.65) + r() * 0.25;
      html += '<span class="kapka" style="left:' + (-5 + r() * 125).toFixed(1) + '%;height:' + Math.round(10 + r() * 9) + 'px;animation-duration:' + dur.toFixed(2) + 's;animation-delay:' + (-r() * dur).toFixed(2) + 's"></span>';
    }
    var sklo = { 'rainy': 14, 'pouring': 22, 'lightning-rainy': 16, 'snowy-rainy': 8, 'hail': 10 }[p] || 0;
    for (i = 0; i < sklo; i++) {
      dur = 6 + r() * 6;
      var s = 3 + r() * 4.5;
      html += '<span class="sklo" style="left:' + (2 + r() * 95).toFixed(1) + '%;top:' + (8 + r() * 80).toFixed(1) + '%;width:' + s.toFixed(1) + 'px;height:' + (s * 1.15).toFixed(1) + 'px;animation-duration:' + dur.toFixed(1) + 's;animation-delay:' + (-r() * dur).toFixed(1) + 's"></span>';
    }
    if (p === 'snowy') html += vlocky(r, 48, false);
    else if (p === 'snowy-rainy') html += vlocky(r, 20, false);
    // In the Christmas season a few soft flakes always drift, unless it is really raining or snowing.
    else if (sezona && !PRSI[p]) html += vlocky(r, 26, true);
    if (p === 'fog') {
      html += '<div class="mlha"></div><div class="pruh" style="top:6%;animation-duration:46s;animation-delay:-10s"></div><div class="pruh" style="top:36%;animation-duration:58s;animation-delay:-30s"></div><div class="pruh" style="top:64%;animation-duration:40s;animation-delay:-5s"></div>';
    }
    if (p === 'lightning-rainy' || p === 'lightning') html += '<div class="blesk"></div>';
    $('castice').innerHTML = html;
  }

  // ---- fairy lights along the top ----
  (function () {
    var barvy = [['#FF5A66', '#C81E30', 'rgba(255,90,102,0.6)'], ['#FFD868', '#D9A21E', 'rgba(255,216,104,0.6)'], ['#6EE59A', '#1E9C52', 'rgba(110,229,154,0.5)'], ['#7EC1FF', '#2F7AD6', 'rgba(126,193,255,0.55)'], ['#FF96DD', '#C9449E', 'rgba(255,150,221,0.55)']];
    var r = nahoda(99), pocet = 13, html = '', drat = 'M0 3';
    for (var i = 0; i < pocet; i++) {
      var x = (i + 0.5) / pocet * SIRKA, y = i % 2 ? 9 : 5, b = barvy[i % barvy.length], dur = 2 + r() * 1.6;
      html += '<div class="zarovka" style="left:' + x.toFixed(1) + 'px;top:' + y + 'px;background:radial-gradient(circle at 42% 36%,#FFFFFF 0%,' + b[0] + ' 38%,' + b[1] + ' 100%);box-shadow:0 0 9px 2px ' + b[2] + ';animation-duration:' + dur.toFixed(2) + 's;animation-delay:' + (-r() * dur).toFixed(2) + 's"></div>';
      drat += ' Q ' + (x - SIRKA / pocet / 2).toFixed(1) + ' ' + (y + 3) + ' ' + x.toFixed(1) + ' ' + (y - 3);
    }
    drat += ' Q ' + (SIRKA - 15) + ' 8 ' + SIRKA + ' 3';
    $('svetla').innerHTML = '<svg width="780" height="20" viewBox="0 0 780 20"><path d="' + drat + '" stroke="rgba(160,182,200,0.16)" stroke-width="1" fill="none"/></svg>' + html;
  })();

  // ---- the wreath, painted once a day onto a canvas ----
  var VS = 270, VC = 135, RI = 80, RO = 116, RM = 98;
  var UHLY = [225, 315, 45, 135];   // candles clockwise from top left, lit in this order

  function svickaMisto(i, s) {
    var u = UHLY[i] * Math.PI / 180;
    var x = VC + Math.cos(u) * RM, y = VC + Math.sin(u) * RM;
    var dni = s.hori[i];
    // A burning candle gets a little shorter every day.
    var h = 37 - (dni >= 0 ? Math.min(10, dni * 0.34) : 0);
    var spodek = y + 17;
    return { x: x, spodek: spodek, vrch: spodek - h, hori: dni >= 0 };
  }

  function nakresliVenec(s) {
    var platno = $('platno');
    var px = Math.max(1, Math.min(4, (window.devicePixelRatio || 1) * meritko));
    var strana = Math.round(VS * px);
    if (platno.width !== strana) { platno.width = strana; platno.height = strana; }
    var c = platno.getContext('2d');
    c.setTransform(strana / VS, 0, 0, strana / VS, 0, 0);
    c.clearRect(0, 0, VS, VS);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    var r = nahoda(1224);
    var PI2 = Math.PI * 2;

    function cara(x1, y1, x2, y2) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }

    // one fir sprig: a stem with needles on both sides, the outer part frosted
    var BILE = ['#F6FAF8', '#E6F0EB', '#FFFFFF', '#D6E7DE'];
    function vetev(x, y, a, delka, jehly, jehla, mraz) {
      var bila = mraz && r() < mraz;
      c.lineWidth = 1.3;
      c.strokeStyle = bila ? '#9CC3AE' : jehly[0];
      cara(x, y, x + Math.cos(a) * delka, y + Math.sin(a) * delka);
      c.lineWidth = 1.15;
      var barvy = bila ? BILE : jehly;
      for (var t = 1.5; t < delka; t += 2.25) {
        var f = t / delka;
        var bx = x + Math.cos(a) * t, by = y + Math.sin(a) * t;
        var nl = (jehla + r() * 2.2) * (1 - 0.5 * f * f);
        for (var strana = -1; strana <= 1; strana += 2) {
          var na = a + strana * (0.92 + r() * 0.3);
          var ex = bx + Math.cos(na) * nl, ey = by + Math.sin(na) * nl;
          c.strokeStyle = barvy[(r() * barvy.length) | 0];
          cara(bx, by, ex, ey);
        }
      }
    }

    // a ring of sprigs; smer: 0 along the ring, 1 outwards, -1 inwards
    function sada(pocet, rmin, rmax, delka, smer, jehly, jehla, mraz, posun) {
      for (var i = 0; i < pocet; i++) {
        var th = (i + r() * 0.85) / pocet * PI2 + posun;
        var rr = rmin + r() * (rmax - rmin);
        var a;
        if (smer === 1) a = th + (r() - 0.5) * 0.9;
        else if (smer === -1) a = th + Math.PI + (r() - 0.5) * 0.9;
        else a = th + Math.PI / 2 + (r() - 0.5) * 1.1;
        vetev(VC + Math.cos(th) * rr, VC + Math.sin(th) * rr, a, delka * (0.8 + r() * 0.4), jehly, jehla, mraz);
      }
    }

    // darker opening behind the clock
    var g = c.createRadialGradient(VC, VC, 0, VC, VC, RI + 8);
    g.addColorStop(0, 'rgba(3,7,10,0.55)');
    g.addColorStop(0.8, 'rgba(3,7,10,0.35)');
    g.addColorStop(1, 'rgba(3,7,10,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(VC, VC, RI + 8, 0, PI2); c.fill();

    // soft shadow body of the wreath
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.55)';
    c.shadowBlur = 16;
    c.shadowOffsetY = 4;
    c.strokeStyle = '#0F241A';
    c.lineWidth = RO - RI - 4;
    c.beginPath(); c.arc(VC, VC, RM, 0, PI2); c.stroke();
    c.restore();

    var TMAVE = ['#123526', '#173F2D', '#1B4734', '#20513B'];
    var STREDNI = ['#25603F', '#2B6C47', '#317850', '#388358'];
    var SVETLE = ['#347D53', '#3D895C', '#469466', '#509F70'];

    sada(50, RM - 9, RM + 9, 34, 0, TMAVE, 9, 0, 0);
    sada(32, RM, RM + 6, 18, 1, TMAVE, 8.5, 0, 0.1);
    sada(22, RM - 2, RM + 4, 11, -1, TMAVE, 7.5, 0, 0.2);
    sada(56, RM - 9, RM + 9, 31, 0, STREDNI, 8.5, 0.32, 0.05);
    sada(34, RM, RM + 6, 18, 1, STREDNI, 8, 0.4, 0.15);
    sada(20, RM - 2, RM + 4, 11, -1, STREDNI, 7.5, 0.35, 0.25);

    // the top layer, half of it frosted white
    sada(52, RM - 9, RM + 9, 27, 0, SVETLE, 8, 0.55, 0.33);
    sada(34, RM + 1, RM + 7, 17, 1, SVETLE, 7.5, 0.6, 0.42);
    sada(16, RM - 2, RM + 3, 10, -1, SVETLE, 7, 0.5, 0.5);

    // pine cones
    [248, 282, 338, 12, 64, 112, 184, 205].forEach(function (u, i) {
      var t = u * Math.PI / 180, rr = RM + (i % 2 ? 7 : -6);
      var x = VC + Math.cos(t) * rr, y = VC + Math.sin(t) * rr;
      c.save();
      c.translate(x, y);
      c.rotate(t + Math.PI / 2 + (r() - 0.5));
      var gs = c.createRadialGradient(-1.5, -2, 0.5, 0, 0, 8);
      gs.addColorStop(0, '#A06A3C');
      gs.addColorStop(0.6, '#6B4223');
      gs.addColorStop(1, '#3B2211');
      c.fillStyle = gs;
      c.beginPath(); c.ellipse(0, 0, 4.6, 7.6, 0, 0, PI2); c.fill();
      c.strokeStyle = 'rgba(38,20,8,0.75)';
      c.lineWidth = 0.8;
      for (var k = -5; k <= 5; k += 2.5) {
        c.beginPath(); c.moveTo(-3.6, k - 1); c.quadraticCurveTo(0, k + 1.6, 3.6, k - 1); c.stroke();
      }
      c.fillStyle = 'rgba(240,248,255,0.55)';
      c.beginPath(); c.ellipse(-1, -5.2, 2.4, 1.2, 0, 0, PI2); c.fill();
      c.restore();
    });

    // golden baubles
    [262, 350, 22, 96, 160, 196, 296].forEach(function (u, i) {
      var t = u * Math.PI / 180, rr = RM + (i % 3 === 0 ? 9 : (i % 3 === 1 ? -8 : 2));
      var x = VC + Math.cos(t) * rr, y = VC + Math.sin(t) * rr;
      var gk = c.createRadialGradient(x - 2, y - 2.2, 0.4, x, y, 6);
      gk.addColorStop(0, '#FFF6CC');
      gk.addColorStop(0.35, '#F0C75A');
      gk.addColorStop(0.8, '#A9781E');
      gk.addColorStop(1, '#6E4A10');
      c.fillStyle = gk;
      c.beginPath(); c.arc(x, y, 5.8, 0, PI2); c.fill();
      c.fillStyle = '#B48A3A';
      c.fillRect(x - 1.6, y - 7.4, 3.2, 2.2);
    });

    // red berries in threes
    [236, 270, 305, 328, 2, 36, 58, 84, 124, 146, 172, 214].forEach(function (u, i) {
      var t = u * Math.PI / 180, rr = RM + (i % 2 ? 9 : -9) + (r() - 0.5) * 4;
      var x = VC + Math.cos(t) * rr, y = VC + Math.sin(t) * rr, rot = r() * PI2;
      [[0, 0], [4.4, 1.2], [1.8, 4.1]].forEach(function (o) {
        var bx = x + o[0] * Math.cos(rot) - o[1] * Math.sin(rot), by = y + o[0] * Math.sin(rot) + o[1] * Math.cos(rot);
        var gb = c.createRadialGradient(bx - 0.9, by - 0.9, 0.2, bx, by, 2.8);
        gb.addColorStop(0, '#FF8A84');
        gb.addColorStop(0.45, '#D91F26');
        gb.addColorStop(1, '#7A0A0E');
        c.fillStyle = gb;
        c.beginPath(); c.arc(bx, by, 2.7, 0, PI2); c.fill();
      });
    });


    // candles
    var mista = [0, 1, 2, 3].map(function (i) { return svickaMisto(i, s); });
    mista.forEach(function (m) {
      var w = 17, x0 = m.x - w / 2;
      var gt = c.createLinearGradient(x0, 0, x0 + w, 0);
      gt.addColorStop(0, '#6E1016');
      gt.addColorStop(0.16, '#B83138');
      gt.addColorStop(0.32, '#E0585A');
      gt.addColorStop(0.5, '#C2343A');
      gt.addColorStop(0.82, '#8C1A20');
      gt.addColorStop(1, '#5C0C11');
      c.fillStyle = gt;
      c.beginPath();
      c.moveTo(x0, m.vrch);
      c.lineTo(x0 + w, m.vrch);
      c.lineTo(x0 + w, m.spodek - 2);
      c.quadraticCurveTo(x0 + w, m.spodek, x0 + w - 2, m.spodek);
      c.lineTo(x0 + 2, m.spodek);
      c.quadraticCurveTo(x0, m.spodek, x0, m.spodek - 2);
      c.closePath();
      c.fill();
      // top of the candle
      c.fillStyle = m.hori ? '#8E1C22' : '#A4262C';
      c.beginPath(); c.ellipse(m.x, m.vrch, w / 2, 2.6, 0, 0, PI2); c.fill();
      c.strokeStyle = 'rgba(255,150,150,0.75)';
      c.lineWidth = 0.9;
      c.beginPath(); c.ellipse(m.x, m.vrch, w / 2 - 0.4, 2.3, 0, Math.PI * 0.95, Math.PI * 2.05); c.stroke();
      // wick
      c.strokeStyle = '#24160F';
      c.lineWidth = 1.3;
      cara(m.x, m.vrch, m.x + 0.4, m.vrch - 3.6);
      if (m.hori) {
        c.fillStyle = '#FFB347';
        c.beginPath(); c.arc(m.x + 0.4, m.vrch - 3.6, 0.9, 0, PI2); c.fill();
      }
      // a few sprigs over the foot, so the candle stands in the wreath
      for (var k = 0; k < 4; k++) {
        var a = (k % 2 ? Math.PI : 0) + (r() - 0.5) * 0.7;
        vetev(m.x + (k % 2 ? 7 : -7) + (r() - 0.5) * 4, m.spodek - 1 + r() * 4, a, 14 + r() * 6, SVETLE, 7, 0.6);
      }
    });

    // warm light from the burning candles on the frosted needles
    c.save();
    c.globalCompositeOperation = 'lighter';
    mista.forEach(function (m) {
      if (!m.hori) return;
      var gl = c.createRadialGradient(m.x, m.vrch - 8, 0, m.x, m.vrch - 8, 40);
      gl.addColorStop(0, 'rgba(255,170,80,0.28)');
      gl.addColorStop(1, 'rgba(255,170,80,0)');
      c.fillStyle = gl;
      c.beginPath(); c.arc(m.x, m.vrch - 8, 40, 0, PI2); c.fill();
    });
    c.restore();

    // flames live in the page, so they can flicker
    var html = '';
    mista.forEach(function (m, i) {
      if (!m.hori) return;
      var plamenY = m.vrch - 3.4 - 15;
      html += '<div class="zar" style="left:' + m.x.toFixed(1) + 'px;top:' + (plamenY + 8).toFixed(1) + 'px;animation-delay:' + (-i * 0.6).toFixed(1) + 's"></div>';
      html += '<div class="plamen" style="left:' + (m.x + 0.4).toFixed(1) + 'px;top:' + plamenY.toFixed(1) + 'px;animation-delay:' + (-i * 0.37).toFixed(2) + 's"></div>';
    });
    $('plameny').innerHTML = html;
  }

  // ---- the calendar doors ----
  var PORADI = [13, 4, 19, 8, 22, 1, 10, 16, 2, 24, 11, 6, 21, 7, 14, 3, 18, 9, 5, 23, 12, 20, 15, 17];
  var BARVY = [['#C42D3B', '#7C1421'], ['#CBA24E', '#84601F'], ['#2F7C48', '#164427'], ['#A97A32', '#5B3B12'], ['#E6CA84', '#B08A3C']];
  var HVEZDA = '<path d="M12 2.5l2.6 6.1 6.6.5-5 4.3 1.6 6.4L12 16.4l-5.8 3.4 1.6-6.4-5-4.3 6.6-.5z"/>';
  // little pictures behind the opened doors
  var OBRAZKY = [
    '<path d="M12 3.2l2.5 5.4 5.9.6-4.4 4 1.2 5.8L12 16.1 6.8 19l1.2-5.8-4.4-4 5.9-.6z"/>',
    '<circle cx="12" cy="14" r="6.2"/><path d="M10.4 7.9h3.2V6.2h-3.2z M12 6.2V4.6 M6.4 12.6c3.6 1.6 7.6 1.6 11.2 0"/>',
    '<path d="M6.5 16.5c1.1-1.2 1.4-2.6 1.4-4.6a4.1 4.1 0 0 1 8.2 0c0 2 .3 3.4 1.4 4.6z M10.3 19a1.8 1.8 0 0 0 3.4 0 M12 5.4V4"/>',
    '<path d="M12 3.5l4.2 5.5h-2.4l3.7 5h-2.6l3.6 5H5.5l3.6-5H6.5l3.7-5H7.8z M12 19v2.2"/>',
    '<rect x="5" y="10.5" width="14" height="9" rx="1.2"/><path d="M4.2 7.6h15.6v2.9H4.2z M12 7.6v11.9 M12 7.6c-1.4-2.6-4.6-3-4.6-1 0 1.2 2.4 1 4.6 1z M12 7.6c1.4-2.6 4.6-3 4.6-1 0 1.2-2.4 1-4.6 1z"/>',
    '<path d="M12 3.5v17 M4.6 7.75l14.8 8.5 M4.6 16.25l14.8-8.5 M10 4.9l2 1.8 2-1.8 M10 19.1l2-1.8 2 1.8"/>',
    '<path d="M9.6 10.5h4.8v9.5H9.6z M12 10.5V8.8 M12 3.6c1.5 1.7 1.9 2.9 1 4.1-.5.6-1.5.6-2 0-.9-1.2-.5-2.4 1-4.1z"/>',
    '<path d="M12 19.2s-7-4.3-7-9.2a3.7 3.7 0 0 1 7-1.7 3.7 3.7 0 0 1 7 1.7c0 4.9-7 9.2-7 9.2z M8.6 11c.8.6 1.6.6 2.4 0 M13 11c.8.6 1.6.6 2.4 0"/>'
  ];

  function kalendar(s) {
    var html = '';
    PORADI.forEach(function (n, misto) {
      var st = s.dvere[n], ctyri = n === 24;
      var b = ctyri ? ['#D23A3F', '#86141F'] : BARVY[(Math.floor(misto / 6) * 2 + misto % 6) % BARVY.length];
      var barva = '--a:' + b[0] + ';--b:' + b[1];
      if (st === 'otevrene') {
        var obrazek = ctyri
          ? '<svg width="26" height="26" viewBox="0 0 24 24" fill="#F2C766">' + HVEZDA + '</svg>'
          : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#E9C46A" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.92">' + OBRAZKY[(Math.floor(misto / 6) * 3 + misto % 6) % OBRAZKY.length] + '</svg>';
        html += '<div class="dvere otevrene' + (ctyri ? ' zlate' : '') + '"><div class="vnitrek"><div class="namraza slaba"></div>' + obrazek + '<span class="maleN">' + n + '</span></div><div class="kridlo" style="' + barva + '"></div></div>';
      } else {
        var dnes = st === 'dnes';
        html += '<div class="dvere' + (dnes ? ' dnes' : '') + '">';
        if (dnes) html += '<div class="svit"></div><div class="vnitrek"></div><div class="paprsek"></div>';
        html += '<div class="lic" style="' + barva + '"><div class="namraza" style="background-position:' + (-(n * 7) % 16) + 'px 0"></div>';
        if (ctyri) html += '<svg class="hvezdicka" width="14" height="14" viewBox="0 0 24 24" fill="#FFDB8A">' + HVEZDA + '</svg>';
        html += '<span class="n">' + n + '</span></div></div>';
      }
    });
    $('kalendar').innerHTML = html;
  }

  // ---- the countdown under the wreath ----
  function nastav(id, text) {
    var el = $(id);
    el.textContent = text;
    el.classList.toggle('skryt', !text);
  }

  function odpocet(s, now) {
    var velke = '', slovo = false, r1 = '', r2 = '';
    if (s.faze === 'pred' || s.faze === 'advent') {
      velke = String(s.doStedreho);
      r1 = dny(s.doStedreho) + ' do Štědrého dne';
      if (s.dnesNedele) r2 = 'Dnes je ' + s.dnesNedele + '. adventní neděle';
      else if (s.zitraNedele) r2 = 'Zítra ' + s.zitraNedele + '. adventní neděle';
      else if (s.svicky === 0) r2 = 'Advent začíná v neděli ' + s.prvniAdvent;
      else if (s.doStedreho === 1) r2 = 'Zítra se otevře poslední okénko';
      else r2 = 'Na věnci hoří ' + s.svicky + (s.svicky === 1 ? ' svíčka' : ' svíčky');
    } else if (s.faze === 'stedry') {
      velke = 'Štědrý den'; slovo = true;
      r1 = 'Veselé Vánoce'; r2 = 'Dnes poslední okénko';
    } else if (s.faze === 'vanoce') {
      velke = String(s.doNovehoRoku);
      r1 = dny(s.doNovehoRoku) + ' do Nového roku';
      r2 = s.d === 25 ? 'Boží hod vánoční' : (s.d === 26 ? 'Svatý Štěpán' : 'Krásné svátky');
    } else if (s.faze === 'silvestr') {
      var zbyva = 24 * 60 - (now.getHours() * 60 + now.getMinutes());
      velke = 'Silvestr'; slovo = true;
      r1 = 'Do půlnoci zbývá'; r2 = Math.floor(zbyva / 60) + ' h ' + (zbyva % 60) + ' min';
    } else if (s.faze === 'novyrok') {
      velke = String(s.rokNovy);
      r1 = 'Šťastný nový rok'; r2 = 'PF ' + s.rokNovy;
    } else if (s.faze === 'trikrale') {
      velke = String(s.rokNovy);
      r1 = 'Šťastný nový rok';
      r2 = s.d === 6 ? 'Dnes jsou Tři králové, Vánoce končí' : 'Vánoce končí na Tři krále, 6. 1.';
    }
    nastav('velke', velke);
    $('velke').classList.toggle('slovo', slovo);
    nastav('radek1', r1);
    nastav('radek2', r2);
  }

  // ---- the clock and the daily refresh ----
  var DNY = ['Neděle', 'Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota'];
  var MESICE = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
  var posledniDen = '', posledniStav = null;

  function tik() {
    var now = ted();
    $('hodiny').textContent = now.getHours() + ':' + String(now.getMinutes()).padStart(2, '0');
    $('denTydne').textContent = DNY[now.getDay()];
    $('datum').textContent = now.getDate() + '. ' + MESICE[now.getMonth()];
    var klic = now.getFullYear() + '-' + now.getMonth() + '-' + now.getDate();
    var s = stav(now);
    if (klic !== posledniDen) {
      var bylaZima = posledniStav ? posledniStav.faze === 'zima' : null;
      posledniDen = klic;
      posledniStav = s;
      scena.classList.toggle('zima', s.faze === 'zima');
      if (s.faze !== 'zima') {
        nakresliVenec(s);
        kalendar(s);
      }
      if (bylaZima !== (s.faze === 'zima')) pocasi(s.faze !== 'zima');
    }
    if (s.faze !== 'zima') odpocet(s, now);
  }

  var cekani = 0;
  window.addEventListener('resize', function () {
    prizpusob();
    clearTimeout(cekani);
    cekani = setTimeout(function () { if (posledniStav && posledniStav.faze !== 'zima') nakresliVenec(posledniStav); }, 250);
  });

  tik();
  // Cheap enough to check every few seconds, so the clock never lags.
  setInterval(tik, 5000);
})();
