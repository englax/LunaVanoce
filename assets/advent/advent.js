// Advent calendar screensaver for Luna's kitchen kiosk.
// The plugin passes the weather in the URL fragment; everything else comes from the kiosk's clock.
// The holiday pictures (24 December to 6 January) are painted in svatky.js.
(function () {
  'use strict';

  // ---- when things happen on 24 December. Change the times here if the evening runs differently. ----
  var CASY = {
    hvezda: '16:38',    // the first star rises and the calendar turns into the village
    ticho: '18:45',     // the dark room, Ježíšek is on his way
    jezisek: '19:00',   // the bell rings, the tree lights up and the presents appear
    lodicky: '21:30'    // the walnut boats
  };

  var volby = window.NAHLED || {};
  if (!window.NAHLED) try { volby = JSON.parse(decodeURIComponent(location.hash.slice(1) || '%7B%7D')) || {}; } catch (e) { volby = {}; }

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

  // A preview can start at another moment (datum, cas); from there the time runs on as usual.
  var posun = 0;
  if (typeof volby.datum === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(volby.datum)) {
    var od = new Date(), dil = volby.datum.split('-').map(Number);
    var hod = typeof volby.cas === 'string' ? volby.cas.split(':').map(Number) : [od.getHours(), od.getMinutes()];
    posun = new Date(dil[0], dil[1] - 1, dil[2], hod[0] || 0, hod[1] || 0, hod[2] || 0).getTime() - od.getTime();
  }
  function ted() { return new Date(Date.now() + posun); }
  function sekundy(text) { var c = text.split(':').map(Number); return c[0] * 3600 + c[1] * 60 + (c[2] || 0); }
  function sekDne(now) { return now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds() + now.getMilliseconds() / 1000; }
  var CAS = { hvezda: sekundy(CASY.hvezda), ticho: sekundy(CASY.ticho), jezisek: sekundy(CASY.jezisek), lodicky: sekundy(CASY.lodicky) };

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

  // ---- what is on the screen at this moment ----
  var PREMENA = 23;             // seconds the first star needs to turn the calendar into the village
  var PRASE_KAZDYCH = 180, PRASE_BEZI = 17;

  function program(now, s) {
    var t = sekDne(now);
    if (s.faze === 'zima') return { scena: 'zima', t: 0 };
    if (s.faze === 'pred' || s.faze === 'advent') return { scena: 'kalendar', t: 0 };
    if (s.faze === 'stedry') {
      if (t < CAS.hvezda) {
        var p = t % PRASE_KAZDYCH;
        return { scena: 'kalendar', t: 0, doHvezdy: CAS.hvezda - t, prase: p < PRASE_BEZI && CAS.hvezda - t > 60 ? p : -1, beh: Math.floor(t / PRASE_KAZDYCH) };
      }
      if (t < CAS.hvezda + PREMENA) return { scena: 'premena', t: t - CAS.hvezda };
      if (t < CAS.ticho) return { scena: 'vesnice', t: t - CAS.hvezda };
      if (t < CAS.lodicky) return { scena: 'pokoj', t: t - CAS.jezisek };
      return { scena: 'miska', t: t - CAS.lodicky };
    }
    return { scena: 'vesnice', t: t };
  }

  // ---- the countdown under the wreath ----
  function nastav(id, text) {
    var el = $(id);
    if (el.textContent !== text) el.textContent = text;
    el.classList.toggle('skryt', !text);
  }
  function zbyvaText(sek, sVterinami) {
    var c = Math.ceil(sek);
    if (sVterinami) return c >= 60 ? Math.floor(c / 60) + ' min ' + String(c % 60).padStart(2, '0') + ' s' : c + ' s';
    var m = Math.ceil(sek / 60);
    return m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : m + ' min';
  }

  function odpocet(s, now, pr) {
    var velke = '', slovo = false, r1 = '', r2 = '', t = sekDne(now);
    if (s.faze === 'pred' || s.faze === 'advent') {
      velke = String(s.doStedreho);
      r1 = dny(s.doStedreho) + ' do Štědrého dne';
      if (s.dnesNedele) r2 = 'Dnes je ' + s.dnesNedele + '. adventní neděle';
      else if (s.zitraNedele) r2 = 'Zítra ' + s.zitraNedele + '. adventní neděle';
      else if (s.svicky === 0) r2 = 'Advent začíná v neděli ' + s.prvniAdvent;
      else if (s.doStedreho === 1) r2 = 'Zítra se otevře poslední okénko';
      else r2 = 'Na věnci hoří ' + s.svicky + (s.svicky === 1 ? ' svíčka' : ' svíčky');
    } else if (s.faze === 'stedry') {
      slovo = true;
      if (pr.scena === 'kalendar') {
        velke = 'Štědrý den';
        if (pr.prase >= 0) { r1 = 'Zlaté prasátko!'; r2 = 'Vidí ho, kdo se postí'; }
        else { r1 = 'První hvězda vyjde'; r2 = 'za ' + zbyvaText(pr.doHvezdy, pr.doHvezdy <= 600); }
      } else if (pr.scena === 'premena' || pr.scena === 'vesnice') {
        velke = 'Štědrý večer'; r1 = 'Vyšla první hvězda'; r2 = 'Může se večeřet';
      } else if (pr.scena === 'pokoj') {
        if (pr.t < 0) { velke = 'Pššt…'; r1 = 'Ježíšek je na cestě'; r2 = 'Nikdo se nekouká!'; }
        else if (pr.t < 24) { velke = 'Cink cink!'; r1 = 'Ježíšek je tady'; r2 = 'Zvoní zvoneček'; }
        else { velke = 'Veselé Vánoce'; r1 = 'Ježíšek tu byl'; r2 = 'Koukněte pod stromek'; }
      } else {
        velke = 'Veselé Vánoce'; r1 = 'Lodičky plují spolu'; r2 = 'I příští rok budeme spolu';
      }
    } else if (s.faze === 'vanoce') {
      velke = String(s.doNovehoRoku);
      r1 = dny(s.doNovehoRoku) + ' do Nového roku';
      r2 = { 25: 'Boží hod vánoční', 26: 'Svatý Štěpán, začíná sněhulák', 27: 'Sněhulák roste', 28: 'Sněhulák už má hlavu', 29: 'Sněhulák dostal klobouk', 30: 'A ještě koště' }[s.d] || 'Krásné svátky';
    } else if (s.faze === 'silvestr') {
      var zb = 86400 - t;
      velke = 'Silvestr'; slovo = true;
      r1 = 'Do půlnoci zbývá'; r2 = zbyvaText(zb, zb <= 3600);
    } else if (s.faze === 'novyrok') {
      velke = String(s.rokNovy);
      r1 = 'Šťastný nový rok'; r2 = 'PF ' + s.rokNovy;
    } else if (s.faze === 'trikrale') {
      velke = String(s.rokNovy);
      r1 = 'Šťastný nový rok';
      r2 = 'Tři králové jsou na cestě';
      if (s.d === 6) { velke = 'Tři králové'; slovo = true; r1 = 'Dnes Vánoce končí'; r2 = 'K + M + B ' + s.rokNovy; }
    }
    nastav('velke', velke);
    $('velke').classList.toggle('slovo', slovo);
    $('velke').classList.toggle('dlouhe', slovo && velke.length > 12);
    nastav('radek1', r1);
    nastav('radek2', r2);
  }

  // ---- the holiday pictures ----
  var S = window.Svatky(nahoda);
  var ohne = S.Ohnostroj();
  var PI2 = Math.PI * 2;
  function rozliseni(strop) { return Math.max(1, Math.min(strop, (window.devicePixelRatio || 1) * meritko)); }

  // Daylight for the end of December around Prague: l is the light, w the warm strip at dawn and dusk.
  function svetlo(now) {
    var m = sekDne(now) / 60;
    return {
      l: 0.86 * S.plynule(425, 500, m) * (1 - S.plynule(940, 1010, m)),
      w: Math.max(S.plynule(410, 450, m) * (1 - S.plynule(475, 530, m)), S.plynule(935, 970, m) * (1 - S.plynule(995, 1035, m)))
    };
  }
  // The moon with its real age, and only while it is above the horizon.
  function mesicTed(now) {
    var stari = ((now.getTime() - Date.UTC(2026, 11, 9, 0, 52)) / 86400000) % 29.5306;
    if (stari < 0) stari += 29.5306;
    var vrchol = 12 + stari * 24 / 29.5306, h = sekDne(now) / 3600;
    var rozdilH = Math.abs(((h - vrchol) % 24 + 36) % 24 - 12);
    return rozdilH < 5.6 + 2 * Math.cos((stari - 14.77) / 29.53 * PI2) && stari > 2.5 && stari < 27 ? stari : null;
  }
  var MRAKY = { 'cloudy': 1, 'rainy': 1, 'pouring': 1, 'lightning-rainy': 1, 'lightning': 0.9, 'snowy': 0.8, 'snowy-rainy': 1, 'fog': 0.9, 'hail': 1, 'partlycloudy': 0.45, 'exceptional': 0.7 };

  function volbyVsi(now, s) {
    var sv = svetlo(now), leden = now.getMonth() === 0;
    return {
      l: sv.l, w: sv.w,
      oblacno: volby.maPocasi ? (MRAKY[volby.pocasi] || 0) : 0.15,
      stariMesice: mesicTed(now),
      snehulak: s.faze === 'stedry' ? 0 : (leden ? (s.d === 1 ? 6 : 5) : Math.max(0, s.d - 25)),
      kralove: leden && s.d >= 2 && s.d <= 6 ? s.d - 1 : 0
    };
  }

  // Two layers for the still pictures, so one can fade into the other.
  var vrstvy = [$('obrazA'), $('obrazB')], nahore = -1, klicObrazu = '', uklid = 0, sprHvezda = null;
  function ukazObraz(klic, kresli, hned) {
    if (klic === klicObrazu) return;
    klicObrazu = klic;
    var stary = nahore; nahore = nahore === 0 ? 1 : 0;
    var el = vrstvy[nahore], px = rozliseni(3);
    el.width = Math.round(SIRKA * px); el.height = Math.round(VYSKA * px);
    var c = el.getContext('2d');
    c.setTransform(px, 0, 0, px, 0, 0);
    kresli(c);
    el.style.transition = 'none';
    el.style.zIndex = 1; el.style.opacity = hned ? 1 : 0;
    if (stary >= 0) vrstvy[stary].style.zIndex = 0;
    void el.offsetWidth;
    if (!hned) { el.style.transition = 'opacity 2.4s ease'; el.style.opacity = 1; }
    clearTimeout(uklid);
    uklid = setTimeout(function () { if (stary >= 0) vrstvy[stary].style.opacity = 0; }, hned ? 60 : 2600);
  }
  function schovejObraz() {
    klicObrazu = ''; nahore = -1;
    vrstvy.forEach(function (v) { v.style.opacity = 0; });
  }

  function hvezdaSprite() { if (!sprHvezda) sprHvezda = S.hvezdaSprite(rozliseni(3)); return sprHvezda; }

  function nakresliScenu(pr, now, s, hned) {
    var v = volbyVsi(now, s);
    if (pr.scena === 'vesnice' || pr.scena === 'premena') {
      var klic = ['ves', Math.round(v.l * 26), Math.round(v.w * 12), v.stariMesice === null ? '' : Math.round(v.stariMesice), v.snehulak, v.kralove].join('|');
      ukazObraz(klic, function (c) { S.vesnice(c, v); }, hned);
    } else if (pr.scena === 'pokoj') {
      var sviti = pr.t >= 7 ? 1 : 0, darky = pr.t >= 21;
      ukazObraz('pokoj|' + sviti + darky, function (c) { S.pokoj(c, { sviti: sviti, darky: darky, ves: v, hvezdaSprite: hvezdaSprite() }); }, hned);
    } else if (pr.scena === 'miska') {
      ukazObraz('miska', function (c) { S.miska(c); }, hned);
    }
  }

  // ---- everything that moves ----
  var zive = $('zive'), zc = zive.getContext('2d'), zpx = 0;
  function pripravZive() {
    var px = rozliseni(2);
    if (zpx !== px) { zpx = px; zive.width = Math.round(SIRKA * px); zive.height = Math.round(VYSKA * px); }
    zc.setTransform(zpx, 0, 0, zpx, 0, 0);
    zc.clearRect(0, 0, SIRKA, VYSKA);
    zc.globalAlpha = 1;
  }

  var skvrny = {};
  // A soft dot of light, painted once per colour.
  function skvrna(barva) {
    if (!skvrny[barva]) {
      var k = S.platno(32, 32, 2);
      k.c.fillStyle = (function () { var g = k.c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, S.ruda(barva, 1)); g.addColorStop(0.22, S.ruda(barva, 0.55)); g.addColorStop(1, S.ruda(barva, 0)); return g; })();
      k.c.fillRect(0, 0, 32, 32);
      skvrny[barva] = k.p;
    }
    return skvrny[barva];
  }
  function bod(barva, x, y, r, a) {
    if (a <= 0.01) return;
    zc.globalAlpha = Math.min(1, a);
    zc.drawImage(skvrna(barva), x - r, y - r, r * 2, r * 2);
  }
  function svetylka(seznam, t, sila, vyska) {
    zc.save(); zc.globalCompositeOperation = 'lighter';
    seznam.forEach(function (z) {
      var a = sila * (0.55 + 0.45 * Math.sin(t * z.v + z.f));
      if (vyska !== undefined) a *= S.mez((z.y - vyska) / 20);
      if (a <= 0.02) return;
      bod(z.b, z.x, z.y, 8.5, a * 0.75);
      bod('#FFFFFF', z.x, z.y, 2.3, a);
    });
    zc.restore();
  }
  function plamen(x, y, v, t, faze, a) {
    var kmit = Math.sin(t * 9 + faze) * 0.06 + Math.sin(t * 5.3 + faze * 2) * 0.05, h = v * (1 + kmit), sklon = Math.sin(t * 3.1 + faze) * v * 0.09;
    zc.save(); zc.globalCompositeOperation = 'lighter';
    bod('#FFB04A', x, y - h * 0.4, v * 3.1, a * (0.5 + kmit));
    zc.restore();
    zc.globalAlpha = a;
    var g = zc.createRadialGradient(x, y - h * 0.25, 0, x, y - h * 0.4, h * 0.66);
    g.addColorStop(0, '#FFFBE4'); g.addColorStop(0.45, '#FFD35E'); g.addColorStop(1, '#FF7A1A');
    zc.fillStyle = g;
    zc.beginPath(); zc.moveTo(x + sklon, y - h);
    zc.bezierCurveTo(x + v * 0.34, y - h * 0.5, x + v * 0.3, y, x, y);
    zc.bezierCurveTo(x - v * 0.3, y, x - v * 0.34, y - h * 0.5, x + sklon, y - h);
    zc.fill(); zc.globalAlpha = 1;
  }

  var TRPYT = (function () { var r = nahoda(303), v = []; for (var i = 0; i < 20; i++) v.push({ x: 350 + r() * 425, y: 12 + r() * 130, f: r() * PI2, v: 0.5 + r() * 1.3 }); for (i = 0; i < 7; i++) v.push({ x: r() * 340, y: 20 + r() * 60, f: r() * PI2, v: 0.5 + r() }); return v; })();

  function ziveVesnice(now, t, a) {
    var sv = svetlo(now), noc = 1 - sv.l, jasno = 1 - (volby.maPocasi ? (MRAKY[volby.pocasi] || 0) : 0.15) * 0.85;
    zc.save(); zc.globalCompositeOperation = 'lighter';
    TRPYT.forEach(function (h) { bod('#E8F0FF', h.x, h.y, 3.4, a * noc * noc * jasno * Math.max(0, Math.sin(t * h.v + h.f))); });
    zc.restore();
    // smoke from the chimneys
    S.DOMY.forEach(function (d, i) {
      var k = S.komin(d);
      for (var j = 0; j < 7; j++) {
        var f = ((t * 0.085 + j / 7 + i * 0.37) % 1 + 1) % 1;
        bod(sv.l > 0.5 ? '#FFFFFF' : '#B9CBE4', k.x + (f * f * 26 + Math.sin(t * 0.5 + j * 2 + i) * 3 * f) * d.s, k.y - f * 46 * d.s, (4 + f * 13) * d.s, a * 0.36 * Math.sin(Math.PI * Math.min(1, f * 1.15)) * (0.5 + 0.5 * noc));
      }
    });
    zc.globalAlpha = 1;
    svetylka(S.SVETLA_VES, t, a * (0.55 + 0.45 * noc));
  }

  // ---- the first star ----
  var hvezda = $('hvezda');
  function polohaHvezdy(x, y, m, a) {
    hvezda.style.opacity = a;
    hvezda.style.transform = 'translate(' + (x - 100).toFixed(2) + 'px,' + (y - 100).toFixed(2) + 'px) scale(' + m.toFixed(3) + ')';
  }
  function pripravHvezdu() {
    if (hvezda.firstChild) return;
    var k = hvezdaSprite();
    var kopie = document.createElement('canvas'); kopie.width = k.width; kopie.height = k.height;
    kopie.getContext('2d').drawImage(k, 0, 0);
    hvezda.appendChild(kopie);
  }
  var DVERE24 = { x: 601, y: 154 }, dlazdice = null;
  function draha(f) {
    var o = 1 - f, b = [[DVERE24.x, DVERE24.y], [742, 150], [738, 6], [S.HVEZDA.x, S.HVEZDA.y]];
    var k = [o * o * o, 3 * o * o * f, 3 * o * f * f, f * f * f];
    return { x: k[0] * b[0][0] + k[1] * b[1][0] + k[2] * b[2][0] + k[3] * b[3][0], y: k[0] * b[0][1] + k[1] * b[1][1] + k[2] * b[2][1] + k[3] * b[3][1] };
  }

  // Every door turns around and shows its piece of the village.
  function pripravDlazdice(now, s) {
    var px = rozliseni(3), k = S.platno(SIRKA, VYSKA, px);
    S.vesnice(k.c, volbyVsi(now, s));
    dlazdice = [].map.call($('kalendar').children, function (el, i) {
      var sl = i % 6, ra = Math.floor(i / 6), sirka = (392 - 45) / 6, vyska = (306 - 27) / 4;
      var x = 372 + sl * (sirka + 9), y = 40 + ra * (vyska + 9);
      var p = document.createElement('canvas');
      p.className = 'dlazdice';
      p.width = Math.round(sirka * px); p.height = Math.round(vyska * px);
      p.getContext('2d').drawImage(k.p, x * px, y * px, sirka * px, vyska * px, 0, 0, p.width, p.height);
      el.appendChild(p);
      var dx = x + sirka / 2 - S.HVEZDA.x, dy = y + vyska / 2 - S.HVEZDA.y;
      return { el: el, od: 9 + Math.sqrt(dx * dx + dy * dy) / 330 * 6.5, z: '' };
    });
  }

  function premena(t, now, s) {
    pripravHvezdu();
    if (!dlazdice) pripravDlazdice(now, s);
    var i, f;
    // the last door swings open
    var lic = document.querySelector('.dnes .lic');
    if (lic) lic.style.transform = 'perspective(520px) rotateY(' + (-36 - 74 * S.plynule(0, 2.6, t)) + 'deg)';
    // the star flies out and leaves a golden trail
    f = S.plynule(1.6, 8.6, t);
    var p = draha(f), m = 0.12 + 1.35 * Math.sin(Math.min(1, f * 1.02) * Math.PI * 0.62) - 0.27 * S.plynule(0.7, 1, f);
    polohaHvezdy(p.x, p.y, Math.max(0.1, m), S.mez((t - 1.2) / 0.8));
    zc.save(); zc.globalCompositeOperation = 'lighter';
    bod('#FFC46A', DVERE24.x, DVERE24.y, 46 + 30 * Math.sin(Math.min(1, t / 6) * Math.PI), 0.9 * S.mez(t / 1.5) * (1 - S.plynule(6, 10, t)));
    for (i = 0; i < 130; i++) {
      var ts = 1.7 + i / 130 * 6.9;                                     // when this spark was dropped
      var st = t - ts; if (st < 0 || st > 3.4) continue;
      var q = draha(S.plynule(1.6, 8.6, ts)), a = i * 2.4;
      var qx = q.x + Math.cos(a) * (3 + st * 7), qy = q.y + Math.sin(a) * (3 + st * 4) + st * st * 5, qa = (1 - st / 3.4) * (0.65 + 0.35 * Math.sin(t * 11 + i));
      bod(i % 3 ? '#FFD36A' : '#FFF6DC', qx, qy, i % 4 ? 7 : 11, qa);
      bod('#FFFFFF', qx, qy, 2.1, qa);
    }
    zc.restore();
    // the doors turn over, nearest to the star first
    dlazdice.forEach(function (d) {
      var g = S.plynule(d.od, d.od + 1.15, t), u = g * 180, z = u >= 90 ? 'rub' : '';
      if (z !== d.z) { d.z = z; d.el.classList.toggle('rub', !!z); }
      d.el.style.transform = g > 0 && g < 1 ? 'perspective(420px) rotateY(' + (z ? u - 180 : u) + 'deg) scale(' + (1 + 0.1 * Math.sin(g * Math.PI)) + ')' : '';
    });
    // the picture grows over the whole screen
    if (t >= 17.2) nakresliScenu({ scena: 'premena', t: t }, now, s, false);
    $('kalendar').style.opacity = 1 - S.plynule(19.6, 21.4, t);
    if (t > 17.2) ziveVesnice(now, sekDne(now), S.plynule(18.4, 21.5, t));
  }
  function konecPremeny() {
    if (!dlazdice) return;
    dlazdice = null;
    $('kalendar').style.opacity = '';
  }

  // ---- the room: the bell, the golden dust and the presents ----
  var balicky = null;
  function zivePokoj(t, abs) {
    var O = S.OKNO, i;
    var kyv = t >= 0 && t < 8 ? Math.sin(t * 11) * 0.42 * (1 - t / 8) : 0;
    S.zvonecek(zc, kyv);
    if (kyv) { zc.save(); zc.globalCompositeOperation = 'lighter'; bod('#FFD36A', O.x + 27, O.y + O.h - 8, 26, 0.55 * (1 - t / 8)); zc.restore(); }
    plamen(O.x + 92.5, O.y + O.h - 20.5, 9, abs, 1, 1);
    if (t < 0) return;
    // dust from the window, round and round the tree
    if (t < 13) {
      zc.save(); zc.globalCompositeOperation = 'lighter';
      for (i = 0; i < 230; i++) {
        var od = 0.4 + i / 230 * 8.4, st = t - od; if (st < 0 || st > 3) continue;
        var f = (od - 0.4) / 8.4, x, y;
        if (f < 0.22) { var q = f / 0.22; x = O.x + 60 + (S.STROMEK.x + 92 - O.x - 60) * q; y = O.y + 60 + 210 * q * q - 70 * Math.sin(q * Math.PI); }
        else { var w = (f - 0.22) / 0.78, u = w * PI2 * 3.2, pol = 104 * (1 - w) + 6; x = S.STROMEK.x + Math.cos(u) * pol; y = 312 - w * 272 + Math.sin(u) * pol * 0.16; }
        var h = i * 2.4;
        var xx = x + Math.cos(h) * (2 + st * 7), yy = y + Math.sin(h) * (2 + st * 5) + st * st * 6, aa = (1 - st / 3) * (0.62 + 0.38 * Math.sin(t * 13 + i));
        bod(i % 3 ? '#FFD36A' : '#FFF6DC', xx, yy, i % 5 ? 7 : 11, aa);
        bod('#FFFFFF', xx, yy, 2.2, aa);
        if (st < 0.06) bod('#FFE7A8', x, y, 34, 1);
      }
      zc.restore();
    }
    // the lights go on from the bottom up
    if (t >= 6.4) svetylka(S.SVETLA_POKOJ, abs, S.mez((t - 6.4) / 1.5), t < 11 ? 330 - (t - 6.4) / 4 * 320 : undefined);
    if (t >= 9) { zc.save(); zc.globalCompositeOperation = 'lighter'; bod('#FFE08A', S.STROMEK.x, S.STROMEK.y - S.STROMEK.v - 5, 30, S.mez((t - 9) / 2) * (0.5 + 0.18 * Math.sin(abs * 1.7))); zc.restore(); }
    // presents pop up one after another
    if (t >= 11 && t < 25) {
      if (!balicky) balicky = S.DARKY.map(function (d) { var k = S.platno(d[2] + 40, d[3] + 40, rozliseni(3)); k.c.translate(d[2] / 2 + 20, d[3] + 24); S.darek(k.c, d); return k; });
      S.DARKY.forEach(function (d, j) {
        var st = (t - 11 - j * 0.95) / 0.62; if (st <= 0) return;
        var z = st >= 1 ? 1 : 1 + Math.pow(2, -9 * st) * Math.sin((st * 9 - 0.75) * PI2 / 3) * -1 - Math.pow(2, -9 * st) * 0.2;
        z = Math.max(0.02, st >= 1 ? 1 : Math.min(1.25, z));
        var k = balicky[j];
        zc.save(); zc.translate(d[0], d[1]); zc.scale(2 - z > 0 ? (0.6 + 0.4 * z) : 1, z);
        zc.drawImage(k.p, -d[2] / 2 - 20, -d[3] - 24, k.w, k.h); zc.restore();
        var jis = t - 11 - j * 0.95;
        if (jis < 1.1) { zc.save(); zc.globalCompositeOperation = 'lighter'; for (var q2 = 0; q2 < 10; q2++) { var an = q2 / 10 * PI2; bod('#FFE08A', d[0] + Math.cos(an) * (d[2] * 0.4 + jis * 34), d[1] - d[3] / 2 + Math.sin(an) * (d[3] * 0.4 + jis * 26), 3.6, 1 - jis / 1.1); } zc.restore(); }
      });
    }
  }

  // ---- the walnut boats ----
  var lodky = null, VLNKY = (function () { var r = nahoda(19), v = []; for (var i = 0; i < 12; i++) v.push([r() * PI2, r() * 0.85, r() * PI2, 14 + r() * 30]); return v; })();
  function ziveMiska(t) {
    var M = S.MISKA;
    if (!lodky) lodky = [0, 1, 2, 3].map(function (i) { return S.lodickaSprite(i, rozliseni(3)); });
    var L = S.lodicky(t);
    zc.save();
    zc.beginPath(); zc.ellipse(M.x, M.y + 6, M.a - 4, M.b - 5, 0, 0, PI2); zc.clip();
    // light and rings on the water
    zc.globalCompositeOperation = 'lighter';
    L.forEach(function (l) {
      var bl = 1 + Math.sin(t * 7 + l.i * 2) * 0.05;
      zc.save(); zc.translate(l.x, l.y + 6); zc.scale(1, 0.55); bod('#FF9A3C', 0, 0, 84 * bl, 0.5); zc.restore();
      zc.save(); zc.translate(l.x, l.y + 30); zc.scale(0.2, 1); bod('#FFD08A', 0, 0, 24 * bl, 0.62); zc.restore();
      for (var k = 0; k < 3; k++) {
        var f = ((t * 0.16 + k / 3 + l.i * 0.21) % 1);
        zc.globalAlpha = 0.24 * (1 - f) * Math.min(1, f * 5); zc.strokeStyle = '#BFE0F2'; zc.lineWidth = 0.9;
        zc.beginPath(); zc.ellipse(l.x, l.y + 5, 22 + f * 38, 9 + f * 17, 0, 0, PI2); zc.stroke();
      }
    });
    VLNKY.forEach(function (v) {
      var x = M.x + Math.cos(v[0]) * M.a * v[1], y = M.y + Math.sin(v[0]) * M.b * v[1];
      zc.globalAlpha = 0.13 * Math.max(0, Math.sin(t * 0.55 + v[2])); zc.strokeStyle = '#D6EEFA'; zc.lineWidth = 1;
      zc.beginPath(); zc.moveTo(x - v[3] / 2, y); zc.quadraticCurveTo(x, y - 2.4, x + v[3] / 2, y); zc.stroke();
    });
    zc.restore();
    L.forEach(function (l) {
      zc.save(); zc.translate(l.x, l.y); zc.rotate(l.k);
      zc.globalAlpha = 0.35; zc.fillStyle = '#04101A'; zc.beginPath(); zc.ellipse(0, 10, 23, 7, 0, 0, PI2); zc.fill(); zc.globalAlpha = 1;
      zc.drawImage(lodky[l.i], -32, -44, 64, 64);
      plamen(0.2, -24, 13, t, l.i * 1.7, 1);
      zc.restore();
    });
  }

  // ---- New Year ----
  var dalsiOhen = 0, salva = -1, rokPripraven = '';
  // How often a rocket goes up and how big it is; pauza 0 means none.
  function ohnePlan(s, t) {
    if (s.faze === 'silvestr') {
      if (t < 18 * 3600) return null;
      if (t < 22 * 3600) return { pauza: 15, od: 0.32, do: 0.5 };
      if (t < 23.5 * 3600) return { pauza: 9, od: 0.36, do: 0.6 };
      if (t < 86400 - 60) return { pauza: 5, od: 0.4, do: 0.7 };
      return null;
    }
    if (s.faze === 'novyrok') {
      if (t < 25) return { pauza: 0.3, od: 0.7, do: 1.2 };
      if (t < 300) return { pauza: 0.5, od: 0.62, do: 1.15 };
      if (t < 900) return { pauza: 1.4, od: 0.55, do: 1.05 };
      if (t < 1800) return { pauza: 4, od: 0.45, do: 0.9 };
      if (t < 3600) return { pauza: 14, od: 0.36, do: 0.62 };
      if (t < 5400) return { pauza: 45, od: 0.32, do: 0.5 };
    }
    return null;
  }
  function ziveOhne(s, t, dt, abs) {
    var plan = ohnePlan(s, t);
    // The first volley leaves a second early, so it opens exactly at midnight.
    var doPulnoci = s.faze === 'silvestr' ? 86400 - t : -t;
    if (doPulnoci < 1 && doPulnoci > -4 && salva !== s.rokNovy) {
      salva = s.rokNovy;
      [[418, 92], [500, 60], [574, 112], [652, 62], [732, 94], [150, 60]].forEach(function (m, i) { ohne.odpal(1.12, ['vrba', 'dvojita', 'praskavka', 'dvojita', 'vrba', 'kytice'][i], m[0], m[1], Math.max(0.5, doPulnoci) + i * 0.09); });
      dalsiOhen = abs + Math.max(0, doPulnoci) + 0.9;
    }
    if (plan && abs >= dalsiOhen) {
      if (dalsiOhen > 0) ohne.odpal(plan.od + Math.random() * (plan.do - plan.od));
      dalsiOhen = abs + plan.pauza * (0.45 + Math.random() * 1.1) * (dalsiOhen ? 1 : 0.2);
    }
    if (s.faze === 'novyrok' && t < 90) [430, 604, 742].forEach(function (x, i) { ohne.fontana(x, [322, 318, 344][i], dt); });
    ohne.krok(dt);
    ohne.kresli(zc);
    if (s.faze === 'novyrok' && t < 600) {
      if (rokPripraven !== String(s.rokNovy)) { rokPripraven = String(s.rokNovy); ohne.pripravRok(rokPripraven); }
      ohne.kresliRok(zc, (t % 60) - 3);
    }
  }

  // The last minute of the year in big numbers.
  var cislo = $('cislo'), posledniCislo = '';
  function velkyOdpocet(s, t) {
    var zb = s.faze === 'silvestr' ? Math.ceil(86400 - t) : 0, text = zb > 0 && zb <= 60 ? String(zb) : '';
    if (text === posledniCislo) return;
    posledniCislo = text;
    cislo.textContent = text;
    cislo.className = 'cislo' + (text ? '' : ' skryt') + (zb <= 10 ? ' finale' : '');
    cislo.style.animation = 'none'; void cislo.offsetWidth; cislo.style.animation = '';
  }

  // ---- the golden piglet ----
  var prase = $('prasatko');
  prase.innerHTML = S.PRASATKO;
  function zivePrase(t, beh) {
    if (t < 0) { prase.classList.add('skryt'); return; }
    prase.classList.remove('skryt');
    var r = nahoda(beh * 7919 + 3), rada = 1 + Math.floor(r() * 3), zprava = beh % 2 === 0, stop = 0.3 + r() * 0.16;
    // it runs, stops to look around, and runs on
    var f = t < 6 ? stop * (t / 6) : (t < 9 ? stop : stop + (1 - stop) * (t - 9) / (PRASE_BEZI - 9));
    var stoji = t >= 6 && t < 9;
    var x = zprava ? 800 - f * 880 : -80 + f * 880;
    var y = 40 + rada * 78.75 - 41 - (stoji ? 0 : Math.abs(Math.sin(t * 8.5)) * 3.4);
    var smer = zprava ? -1 : 1;
    if (stoji && t > 7 && t < 8.2) smer = -smer;
    prase.classList.toggle('stoji', stoji);
    prase.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scaleX(' + smer + ')';
    zc.save(); zc.globalCompositeOperation = 'lighter';
    bod('#FFC44A', x + 29, y + 24, 46, 0.42);
    for (var i = 0; i < 26; i++) {
      var st = (t * 1.5 + i / 26 * 2) % 2, tz = t - st / 1.5; if (tz < 0) continue;
      var fz = tz < 6 ? stop * (tz / 6) : (tz < 9 ? stop : stop + (1 - stop) * (tz - 9) / (PRASE_BEZI - 9));
      var xz = (zprava ? 800 - fz * 880 : -80 + fz * 880) + 29;
      bod(i % 3 ? '#FFD36A' : '#FFF6DC', xz + Math.sin(i * 5) * 12, y + 18 + Math.cos(i * 3) * 14 + st * 7, 3.4, (1 - st / 2) * 0.9);
    }
    zc.restore();
  }

  // ---- the loop. It only runs while something on the screen needs it. ----
  var bezi = false, minule = 0;
  function snimek(ts) {
    var now = ted(), s = stav(now), pr = program(now, s), t = sekDne(now);
    var ohen = pr.scena === 'vesnice' && !!(ohnePlan(s, t) || !ohne.klid() || s.faze === 'silvestr' && t > 86398);
    var hybeSe = pr.scena !== 'zima' && (pr.scena !== 'kalendar' || pr.prase >= 0);
    if (!hybeSe) { bezi = false; pripravZive(); prase.classList.add('skryt'); return; }
    requestAnimationFrame(snimek);
    var pauza = pr.scena === 'vesnice' && !ohen ? 48 : (pr.scena === 'miska' ? 30 : (ohen || pr.scena === 'pokoj' && (pr.t < 0 || pr.t > 26) ? 30 : 14));
    if (ts - minule < pauza) return;
    var dt = Math.min(0.08, (ts - minule) / 1000);
    minule = ts;
    pripravZive();
    if (pr.scena === 'kalendar') zivePrase(pr.prase, pr.beh);
    else prase.classList.add('skryt');
    if (pr.scena === 'premena') premena(pr.t, now, s);
    else if (pr.scena === 'vesnice') {
      konecPremeny();
      ziveVesnice(now, t, 1);
      if (ohen) ziveOhne(s, t, dt, ts / 1000);
      // the star shines every night until the Three Kings arrive
      pripravHvezdu();
      polohaHvezdy(S.HVEZDA.x, S.HVEZDA.y, 1 + 0.035 * Math.sin(ts / 900), S.plynule(0.3, 0.09, svetlo(now).l) * (0.9 + 0.1 * Math.sin(ts / 520)) * (s.faze === 'novyrok' && t < 900 || s.faze === 'silvestr' && t > 86338 ? 0 : 1));
    }
    else if (pr.scena === 'pokoj') zivePokoj(pr.t, t);
    else if (pr.scena === 'miska') ziveMiska(t);
    if (pr.scena !== 'premena' && pr.scena !== 'vesnice') hvezda.style.opacity = 0;
    zc.globalAlpha = 1;
  }
  function rozbeh() { if (!bezi) { bezi = true; requestAnimationFrame(snimek); } }

  // ---- the clock and the daily refresh ----
  var DNY = ['Neděle', 'Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota'];
  var MESICE = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
  var posledniDen = '', posledniStav = null, posledniScena = '';

  function tik() {
    var now = ted();
    nastav('hodiny', now.getHours() + ':' + String(now.getMinutes()).padStart(2, '0'));
    nastav('denTydne', DNY[now.getDay()]);
    nastav('datum', now.getDate() + '. ' + MESICE[now.getMonth()]);
    var klic = now.getFullYear() + '-' + now.getMonth() + '-' + now.getDate();
    var s = stav(now), pr = program(now, s);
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
    var prvni = posledniScena === '';
    if (pr.scena !== posledniScena) {
      posledniScena = pr.scena;
      scena.setAttribute('data-scena', pr.scena);
      if (pr.scena === 'kalendar' || pr.scena === 'zima') schovejObraz();
    }
    if (pr.scena === 'vesnice' || pr.scena === 'pokoj' || pr.scena === 'miska') nakresliScenu(pr, now, s, prvni);
    if (s.faze !== 'zima') odpocet(s, now, pr);
    velkyOdpocet(s, sekDne(now));
    // paint the hidden village before the star starts, so the first second runs smoothly
    if (pr.doHvezdy <= 12 && !dlazdice) { pripravHvezdu(); pripravDlazdice(now, s); }
    if (pr.scena !== 'zima' && (pr.scena !== 'kalendar' || pr.prase >= 0)) rozbeh();
  }

  var cekani = 0;
  window.addEventListener('resize', function () {
    prizpusob();
    clearTimeout(cekani);
    cekani = setTimeout(function () {
      if (posledniStav && posledniStav.faze !== 'zima') nakresliVenec(posledniStav);
      klicObrazu = '';
      tik();
    }, 250);
  });

  // Once a second, right after the second changes, so the countdowns are exact.
  function hodinky() {
    tik();
    setTimeout(hodinky, 1000 - (Date.now() + posun) % 1000 + 5);
  }
  hodinky();
})();
