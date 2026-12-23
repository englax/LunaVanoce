// The holiday pictures behind the wreath: the snowy village, the room with the tree,
// the bowl with the walnut boats, and the New Year fireworks. Everything is drawn here, no image files.
// advent.js decides what is shown and when.
window.Svatky = function (nahoda) {
  'use strict';
  var W = 780, H = 360, PI2 = Math.PI * 2;

  // ---- small helpers ----
  function rgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function mix(a, b, t) {
    var x = rgb(a), y = rgb(b);
    t = Math.max(0, Math.min(1, t));
    return '#' + [0, 1, 2].map(function (i) { return ('0' + Math.round(x[i] + (y[i] - x[i]) * t).toString(16)).slice(-2); }).join('');
  }
  function ruda(h, a) { var x = rgb(h); return 'rgba(' + x[0] + ',' + x[1] + ',' + x[2] + ',' + a + ')'; }
  function mez(x) { return x < 0 ? 0 : (x > 1 ? 1 : x); }
  function plynule(a, b, x) { var t = mez((x - a) / (b - a)); return t * t * (3 - 2 * t); }
  function linie(c, x0, y0, x1, y1, stops) {
    var g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    return g;
  }
  function kruh(c, x, y, r, stops, fx, fy) {
    var g = c.createRadialGradient(fx === undefined ? x : fx, fy === undefined ? y : fy, 0, x, y, r);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    return g;
  }
  function zare(c, x, y, r, barva, a) {
    c.fillStyle = kruh(c, x, y, r, [[0, ruda(barva, a)], [0.35, ruda(barva, a * 0.45)], [1, ruda(barva, 0)]]);
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function platno(w, h, px) {
    var p = document.createElement('canvas');
    p.width = Math.ceil(w * px);
    p.height = Math.ceil(h * px);
    var c = p.getContext('2d');
    c.setTransform(px, 0, 0, px, 0, 0);
    return { p: p, c: c, w: w, h: h };
  }

  // ---- the village ----
  // Chimneys and lamps, shared by the still picture and the live layer above it.
  var DOMY = [
    { x: -14, y: 268, s: 0.78, zed: '#C9A77C', dvere: '#5E3420' },
    { x: 336, y: 263, s: 0.7, zed: '#B98C78', dvere: '#3F4A35' },
    { x: 404, y: 249, s: 0.5, zed: '#CDBB98', dvere: '#5E3420' },
    { x: 600, y: 251, s: 0.55, zed: '#C2A27E', dvere: '#3F4A35' },
    { x: 646, y: 266, s: 0.78, zed: '#D3C09A', dvere: '#6B2E26' },
    { x: 712, y: 288, s: 1, zed: '#BE8F70', dvere: '#374A58' }
  ];
  function komin(d) { return { x: d.x + 62 * d.s, y: d.y - 61 * d.s }; }
  var STROM = { x: 482, y: 322, v: 132 };
  var HVEZDA = { x: 612, y: 66 };

  function svetlaStromu(strom, pocet, seed, sirka) {
    var r = nahoda(seed), barvy = ['#FFD868', '#FF6B6B', '#7EE0A2', '#8CC8FF', '#FFD868', '#FF9BDD'], s = [];
    for (var i = 0; i < pocet; i++) {
      var f = 0.1 + 0.84 * Math.sqrt((i + r() * 0.8) / pocet);
      var pul = strom.v * sirka * f * 0.86;
      s.push({ x: strom.x + (r() * 2 - 1) * pul, y: strom.y - strom.v * (1 - f) - 6 * f, b: barvy[i % barvy.length], f: r() * PI2, v: 0.8 + r() * 1.4 });
    }
    return s;
  }
  var SVETLA_VES = svetlaStromu(STROM, 34, 41, 0.36);

  function hreben(c, zaklad, vyska, seed, vlna) {
    var r = nahoda(seed), a = r() * 9, b = r() * 9, d = r() * 9;
    c.beginPath();
    c.moveTo(-5, H + 5);
    var body = [];
    for (var x = -5; x <= W + 5; x += 6) {
      var y = zaklad - vyska * (0.5 + 0.28 * Math.sin(x / vlna + a) + 0.16 * Math.sin(x / (vlna * 0.41) + b) + 0.06 * Math.sin(x / (vlna * 0.17) + d));
      body.push([x, y]);
      c.lineTo(x, y);
    }
    c.lineTo(W + 5, H + 5);
    c.closePath();
    return function (x) {
      var i = Math.max(0, Math.min(body.length - 2, Math.floor((x + 5) / 6)));
      var t = (x - body[i][0]) / 6;
      return body[i][1] + (body[i + 1][1] - body[i][1]) * t;
    };
  }

  function smrcek(c, x, y, v, tmava, snih) {
    var w = v * 0.36;
    for (var i = 0; i < 4; i++) {
      var f0 = i * 0.2, f1 = 0.42 + i * 0.195, pul = w * (0.42 + i * 0.2);
      c.fillStyle = tmava;
      c.beginPath();
      c.moveTo(x, y - v * (1 - f0));
      c.lineTo(x + pul, y - v * (1 - f1));
      c.lineTo(x - pul, y - v * (1 - f1));
      c.fill();
      c.fillStyle = snih;
      c.beginPath();
      c.moveTo(x, y - v * (1 - f0));
      c.lineTo(x + pul * 0.62, y - v * (1 - f0 - (f1 - f0) * 0.62));
      c.quadraticCurveTo(x + pul * 0.1, y - v * (1 - f0 - (f1 - f0) * 0.42), x - pul * 0.3, y - v * (1 - f0 - (f1 - f0) * 0.3));
      c.fill();
    }
  }

  function okno(c, x, y, w, h, sviti, obloukem) {
    c.save();
    c.beginPath();
    if (obloukem) { c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); }
    else c.rect(x, y, w, h);
    c.fillStyle = mix('#2A3644', '#FFC45E', sviti);
    c.fill();
    c.clip();
    if (sviti > 0.05) {
      c.fillStyle = kruh(c, x + w / 2, y + h * 0.62, Math.max(w, h) * 0.75, [[0, 'rgba(255,246,205,' + 0.95 * sviti + ')'], [1, 'rgba(255,186,80,0)']]);
      c.fillRect(x, y, w, h);
    }
    c.restore();
    c.strokeStyle = 'rgba(66,40,24,0.85)';
    c.lineWidth = Math.max(0.5, w * 0.1);
    c.beginPath();
    c.moveTo(x + w / 2, y + (obloukem ? 1 : 0)); c.lineTo(x + w / 2, y + h);
    c.moveTo(x, y + h * 0.48); c.lineTo(x + w, y + h * 0.48);
    c.stroke();
  }

  // One cottage seen from the corner. Drawn in its own 100 x 80 box standing on y = 0.
  function chalupa(c, d, p, sviti) {
    c.save();
    c.translate(d.x, d.y);
    c.scale(d.s, d.s);
    var tma = 1 - p.l;
    var zed = mix(mix(d.zed, '#26324C', tma * 0.62), '#FFFFFF', 0.04 + p.l * 0.1);
    var zedS = mix(zed, '#1A2338', 0.34);
    var snih = p.strecha, snihS = mix(p.strecha, '#2A3D61', 0.3);
    // side wall
    c.fillStyle = linie(c, 0, -30, 0, 2, [[0, mix(zedS, '#101828', 0.35)], [1, zedS]]);
    c.fillRect(38, -30, 58, 32);
    // chimney
    c.fillStyle = mix('#8C5742', '#26304A', tma * 0.55);
    c.fillRect(57, -62, 9, 20);
    c.fillStyle = snih;
    c.beginPath(); c.moveTo(55.5, -61); c.quadraticCurveTo(61.5, -68, 67.5, -61); c.fill();
    // roof with a thick snow cover
    c.fillStyle = linie(c, 0, -62, 0, -24, [[0, snih], [1, snihS]]);
    c.beginPath();
    c.moveTo(19, -62);
    c.quadraticCurveTo(50, -65, 79, -61);
    c.lineTo(102, -29);
    c.quadraticCurveTo(99, -22, 93, -26);
    c.quadraticCurveTo(86, -21, 78, -26);
    c.quadraticCurveTo(68, -21, 60, -26);
    c.quadraticCurveTo(52, -21, 43, -26);
    c.closePath();
    c.fill();
    // gable
    c.fillStyle = linie(c, 0, -55, 0, 2, [[0, mix(zed, '#101828', 0.2)], [1, zed]]);
    c.beginPath(); c.moveTo(0, 2); c.lineTo(0, -29); c.lineTo(19.5, -57); c.lineTo(39, -29); c.lineTo(39, 2); c.closePath(); c.fill();
    c.strokeStyle = mix('#6B4630', '#1B2338', tma * 0.5);
    c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(1, -29); c.lineTo(38, -29); c.stroke();
    // snow along the gable edges
    c.strokeStyle = snih;
    c.lineWidth = 5.4;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-3.5, -27); c.lineTo(19.5, -60); c.lineTo(42.5, -27); c.stroke();
    // windows and the door
    okno(c, 5.5, -22, 10, 12, sviti);
    okno(c, 15.5, -45, 8, 9, sviti * 0.85);
    okno(c, 47, -20, 9, 11, sviti);
    okno(c, 77, -20, 9, 11, sviti * 0.92);
    c.fillStyle = mix(d.dvere, '#141B2C', tma * 0.45);
    c.fillRect(23, -21, 11, 23);
    c.fillStyle = ruda('#FFD27A', 0.25 + 0.6 * sviti);
    c.fillRect(26, -18, 5, 5);
    // a little wreath on the door
    c.strokeStyle = '#2F7C48'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(28.5, -8, 2.7, 0, PI2); c.stroke();
    c.fillStyle = '#D9363C'; c.fillRect(27.7, -5.8, 1.8, 1.8);
    // snow drift along the walls
    c.fillStyle = p.navej;
    c.beginPath();
    c.moveTo(-8, 5);
    c.quadraticCurveTo(-2, -2.5, 8, -1); c.quadraticCurveTo(18, 0, 23, 2.5); c.lineTo(35, 2.5);
    c.quadraticCurveTo(44, -3, 58, -1.5); c.quadraticCurveTo(80, 1, 92, -2.5); c.quadraticCurveTo(101, -1, 106, 5);
    c.closePath(); c.fill();
    c.restore();
    // light on the snow
    if (sviti > 0.05) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      [[10, 1], [52, 0.8], [82, 0.8]].forEach(function (o) {
        c.save();
        c.translate(d.x + o[0] * d.s, d.y + 7 * d.s);
        c.scale(1, 0.36);
        zare(c, 0, 0, 25 * d.s, '#FFB45A', 0.34 * sviti * o[1]);
        c.restore();
        zare(c, d.x + o[0] * d.s, d.y - 15 * d.s, 20 * d.s, '#FFB45A', 0.3 * sviti * o[1]);
      });
      c.restore();
    }
  }

  function kostel(c, x, y, p, sviti) {
    c.save();
    c.translate(x, y);
    var tma = 1 - p.l;
    var zed = mix('#EFE4CC', '#33425F', tma * 0.6), stin = mix(zed, '#1A2338', 0.3);
    // nave
    c.fillStyle = stin;
    c.fillRect(10, -34, 56, 36);
    c.fillStyle = linie(c, 0, -66, 0, -30, [[0, p.strecha], [1, mix(p.strecha, '#2A3D61', 0.32)]]);
    c.beginPath(); c.moveTo(8, -62); c.lineTo(58, -62); c.lineTo(71, -33); c.quadraticCurveTo(64, -28, 56, -32); c.quadraticCurveTo(44, -28, 34, -32); c.quadraticCurveTo(22, -28, 8, -32); c.closePath(); c.fill();
    okno(c, 22, -25, 7, 17, sviti, true);
    okno(c, 36, -25, 7, 17, sviti, true);
    okno(c, 50, -25, 7, 17, sviti, true);
    // tower
    c.fillStyle = linie(c, -14, 0, 14, 0, [[0, zed], [0.7, mix(zed, '#1A2338', 0.12)], [1, stin]]);
    c.fillRect(-13, -78, 26, 80);
    c.fillStyle = mix('#C9A25E', '#2A3650', tma * 0.45);
    c.fillRect(-14.5, -79, 29, 3);
    c.fillRect(-14, -50, 28, 1.6);
    okno(c, -4, -72, 8, 15, sviti * 0.9, true);
    okno(c, -4, -30, 8, 13, sviti * 0.75, true);
    // tower clock
    c.fillStyle = mix('#F6EED8', '#8FA0B8', tma * 0.35);
    c.beginPath(); c.arc(0, -43, 5, 0, PI2); c.fill();
    c.strokeStyle = '#3A2A1C'; c.lineWidth = 0.9;
    c.stroke();
    c.beginPath(); c.moveTo(0, -43); c.lineTo(0, -46.6); c.moveTo(0, -43); c.lineTo(2.6, -42); c.stroke();
    // onion dome
    var med = mix('#4E8C7B', '#1E3148', tma * 0.6);
    c.fillStyle = linie(c, -16, 0, 16, 0, [[0, mix(med, '#FFFFFF', 0.24)], [0.45, med], [1, mix(med, '#0B1424', 0.45)]]);
    c.beginPath();
    c.moveTo(-15, -79);
    c.bezierCurveTo(-13, -85, -19, -90, -14, -97);
    c.bezierCurveTo(-10, -103, -4, -103, -3.6, -109);
    c.lineTo(3.6, -109);
    c.bezierCurveTo(4, -103, 10, -103, 14, -97);
    c.bezierCurveTo(19, -90, 13, -85, 15, -79);
    c.closePath(); c.fill();
    c.fillRect(-3, -115, 6, 7);
    c.beginPath(); c.moveTo(-4.6, -115); c.quadraticCurveTo(0, -124, 4.6, -115); c.fill();
    c.fillStyle = p.strecha;
    c.beginPath(); c.moveTo(-14.5, -96); c.bezierCurveTo(-10, -103, -4, -103, -3.6, -109); c.lineTo(1, -109); c.bezierCurveTo(0, -101, -7, -100, -14.5, -96); c.fill();
    c.strokeStyle = '#E9C46A'; c.lineWidth = 1.1;
    c.beginPath(); c.moveTo(0, -119); c.lineTo(0, -128); c.moveTo(-2.6, -125); c.lineTo(2.6, -125); c.stroke();
    c.fillStyle = p.navej;
    c.beginPath(); c.moveTo(-20, 5); c.quadraticCurveTo(-8, -4, 6, 0); c.quadraticCurveTo(38, -4, 72, 5); c.closePath(); c.fill();
    c.restore();
    if (sviti > 0.05) {
      c.save(); c.globalCompositeOperation = 'lighter';
      zare(c, x + 38, y - 16, 34, '#FFB45A', 0.3 * sviti);
      zare(c, x, y - 65, 20, '#FFB45A', 0.26 * sviti);
      c.restore();
    }
  }

  // A full fir: droopy branches from the top down. snih 0 to 1 loads it with snow.
  function jedle(c, x, y, v, sirka, seed, svetla, snih, barvaSnehu) {
    var r = nahoda(seed);
    c.lineCap = 'round';
    c.fillStyle = mix('#3A2616', '#120B0A', 1 - svetla);
    c.fillRect(x - v * 0.025, y - v * 0.08, v * 0.05, v * 0.1);
    var tm = mix('#0A1F1A', '#1C4A33', svetla), st = mix('#123629', '#2F7349', svetla), sv = mix('#1C4C39', '#4C9A66', svetla);
    // a dark body, so nothing shines through
    c.fillStyle = tm;
    c.beginPath(); c.moveTo(x, y - v);
    c.quadraticCurveTo(x + v * sirka * 0.28, y - v * 0.5, x + v * sirka * 0.86, y - v * 0.07);
    c.quadraticCurveTo(x, y - v * 0.0, x - v * sirka * 0.86, y - v * 0.07);
    c.quadraticCurveTo(x - v * sirka * 0.28, y - v * 0.5, x, y - v); c.fill();
    var velka = v > 200, patra = velka ? 25 : 15, jem = velka ? 0.42 : 1;
    for (var i = patra; i >= 0; i--) {
      var f = (i + 0.4) / (patra + 0.4), yy = y - v * (1 - f) - v * 0.045;
      var pul = v * sirka * (0.1 + 0.9 * f) * (i % 2 ? 1 : 0.9);
      var n = Math.round((9 + 26 * f) * (velka ? 2.5 : 1));
      for (var k = 0; k < n; k++) {
        var u = (k + r() * 0.8) / n * 2 - 1;
        var bx = x + u * pul * 0.55, by = yy - v * 0.02 * r();
        var ex = x + u * pul * (0.92 + r() * 0.16), ey = yy + v * (0.034 + 0.03 * Math.abs(u) + r() * 0.012);
        var hl = r();
        c.strokeStyle = hl < 0.3 ? tm : (hl < 0.72 ? st : sv);
        c.lineWidth = v * (0.011 + r() * 0.009) * jem;
        c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo((bx + ex) / 2, by - v * 0.006, ex, ey); c.stroke();
        if (velka) {
          // needles along the branch
          c.lineWidth = v * 0.0034;
          for (var q = 0.35; q < 1; q += 0.16) {
            var nx = bx + (ex - bx) * q, ny = by + (ey - by) * q * q;
            c.beginPath(); c.moveTo(nx, ny); c.lineTo(nx + u * 5 - 3.4, ny + 4.6); c.moveTo(nx, ny); c.lineTo(nx + u * 5 + 3.4, ny + 4.6); c.stroke();
          }
        }
        if (snih && r() < snih) {
          c.strokeStyle = ruda(barvaSnehu, 0.65 + r() * 0.35);
          c.lineWidth = v * (0.012 + r() * 0.01);
          c.beginPath(); c.moveTo(bx + (ex - bx) * 0.45, by + (ey - by) * 0.3 - v * 0.007); c.lineTo(bx + (ex - bx) * 0.92, by + (ey - by) * 0.78 - v * 0.007); c.stroke();
        }
      }
    }
  }

  function malaHvezda(c, x, y, r1, barva, hrotu) {
    var n = hrotu || 5;
    c.fillStyle = barva;
    c.beginPath();
    for (var i = 0; i < n * 2; i++) {
      var a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r1 * 0.45 : r1;
      c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath(); c.fill();
  }

  // The snowman grows a little every day: 1 one ball, 2 two, 3 with a head, 4 hat and scarf, 5 broom, 6 party hat.
  function snehulak(c, x, y, s, kroky, p) {
    if (!kroky) return;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    var bila = mix('#A9BEDC', '#FFFFFF', 0.35 + p.l * 0.6), stin = mix('#4F6C9C', '#B9CCDC', p.l);
    c.save(); c.scale(1, 0.22); c.fillStyle = kruh(c, 3, 0, 27, [[0, 'rgba(12,24,48,0.5)'], [1, 'rgba(12,24,48,0)']]); c.fillRect(-26, -28, 60, 56); c.restore();
    function koule(cy, r) {
      c.fillStyle = kruh(c, 0, cy, r, [[0, bila], [0.55, mix(bila, stin, 0.25)], [1, stin]], -r * 0.35, cy - r * 0.4);
      c.beginPath(); c.arc(0, cy, r, 0, PI2); c.fill();
    }
    koule(-13, 15);
    if (kroky >= 2) koule(-34, 11);
    if (kroky >= 5) {
      c.strokeStyle = '#6B4630'; c.lineWidth = 1.8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(20, 0); c.lineTo(23, -48); c.stroke();
      c.strokeStyle = '#C9A25E'; c.lineWidth = 1.1;
      for (var k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(23, -46); c.lineTo(23 + k * 1.9, -61 + Math.abs(k)); c.stroke(); }
    }
    if (kroky >= 3) {
      c.strokeStyle = '#4A2F1E'; c.lineWidth = 1.6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-9, -37); c.lineTo(-23, -45); c.moveTo(-19, -43); c.lineTo(-23, -40); c.moveTo(9, -37); c.lineTo(22, -33); c.stroke();
      koule(-51, 8.4);
      c.fillStyle = '#1B2230';
      [[-3, -53], [3, -53], [0, -39], [0, -34], [0, -29]].forEach(function (o) { c.beginPath(); c.arc(o[0], o[1], 1.15, 0, PI2); c.fill(); });
      c.fillStyle = '#F08A30';
      c.beginPath(); c.moveTo(-0.6, -52); c.lineTo(-9, -49.4); c.lineTo(-0.4, -49.2); c.fill();
      c.strokeStyle = '#1B2230'; c.lineWidth = 0.9;
      c.beginPath(); c.arc(0, -49.5, 3.8, 0.35, 2.4); c.stroke();
    }
    if (kroky >= 4) {
      c.strokeStyle = '#D9363C'; c.lineWidth = 4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-7, -44); c.quadraticCurveTo(0, -40.6, 7, -44); c.stroke();
      c.beginPath(); c.moveTo(4.5, -42.5); c.lineTo(8, -31); c.stroke();
      if (kroky < 6) {
        c.fillStyle = '#28324A';
        c.beginPath(); c.ellipse(0, -57.5, 9.6, 2.3, 0, 0, PI2); c.fill();
        c.fillRect(-6, -69, 12, 11.5);
        c.fillStyle = '#D9363C'; c.fillRect(-6, -61, 12, 2.4);
      } else {
        c.fillStyle = linie(c, -7, 0, 7, 0, [[0, '#FF6B9A'], [0.5, '#FFD868'], [1, '#6FB7FF']]);
        c.beginPath(); c.moveTo(-7, -57); c.lineTo(1.5, -77); c.lineTo(7, -57); c.closePath(); c.fill();
        malaHvezda(c, 1.5, -78, 3.4, '#FFE9A8');
      }
    }
    c.restore();
  }

  // Three kings. s is their size, stin 0 to 1 turns them into silhouettes in the distance.
  function kralove(c, x, y, s, stin, p) {
    var lide = [['#B3313C', '#F2C766', '#F0C9A8'], ['#2F7C48', '#F2C766', '#E8BE98'], ['#3F5FC0', '#F2C766', '#6B4630']];
    var tma = mix('#0F1A30', '#4A6282', p.l);
    lide.forEach(function (b, i) {
      c.save();
      c.translate(x + i * 17 * s, y + (i === 1 ? 2 : 0) * s);
      c.scale(s, s);
      var plast = mix(b[0], tma, stin), kor = mix(b[1], tma, stin * 0.75), plet = mix(b[2], tma, stin);
      if (stin < 0.6) { c.save(); c.scale(1, 0.25); c.fillStyle = kruh(c, 0, 4, 12, [[0, 'rgba(12,24,48,0.5)'], [1, 'rgba(12,24,48,0)']]); c.fillRect(-12, -8, 24, 24); c.restore(); }
      c.fillStyle = linie(c, -7, 0, 7, 0, [[0, mix(plast, '#FFFFFF', 0.16 * (1 - stin))], [1, mix(plast, '#0B1220', 0.3)]]);
      c.beginPath(); c.moveTo(-3.6, -25); c.quadraticCurveTo(-7, -10, -7.6, 0); c.quadraticCurveTo(0, 2.4, 7.6, 0); c.quadraticCurveTo(7, -10, 3.6, -25); c.closePath(); c.fill();
      c.fillStyle = mix('#F6F2E8', tma, stin);
      c.beginPath(); c.moveTo(-4.4, -25); c.quadraticCurveTo(0, -20.6, 4.4, -25); c.quadraticCurveTo(0, -28, -4.4, -25); c.fill();
      c.fillStyle = plet;
      c.beginPath(); c.arc(0, -29.4, 4, 0, PI2); c.fill();
      c.fillStyle = kor;
      c.beginPath(); c.moveTo(-4.4, -31.4); c.lineTo(-5, -37); c.lineTo(-2.3, -34.4); c.lineTo(0, -38.4); c.lineTo(2.3, -34.4); c.lineTo(5, -37); c.lineTo(4.4, -31.4); c.closePath(); c.fill();
      if (i === 0) {
        c.strokeStyle = mix('#6B4630', tma, stin); c.lineWidth = 1.2;
        c.beginPath(); c.moveTo(-9, 0); c.lineTo(-9, -44); c.stroke();
        malaHvezda(c, -9, -47, 6, mix('#FFE08A', '#FFD27A', stin), 6);
      } else {
        c.fillStyle = kor; c.fillRect(-7, -17, 6, 4.4);
      }
      c.restore();
      if (i === 0) { c.save(); c.globalCompositeOperation = 'lighter'; zare(c, x - 9 * s, y - 47 * s, 15 * s + 3, '#FFD27A', 0.4); c.restore(); }
    });
  }

  function mesic(c, x, y, r, stari, sila) {
    // stari: days since the new moon
    var f = (stari / 29.53) % 1;
    c.save();
    c.globalAlpha = sila;
    c.globalCompositeOperation = 'lighter';
    zare(c, x, y, r * 6.5, '#CFE0F5', 0.3);
    c.globalCompositeOperation = 'source-over';
    c.save();
    c.beginPath();
    var k = Math.cos(f * PI2);
    var pravy = f < 0.5;                       // waxing: the right side shines
    c.arc(x, y, r, -Math.PI / 2, Math.PI / 2, !pravy);
    c.ellipse(x, y, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, pravy ? k > 0 : k < 0);
    c.closePath();
    c.fillStyle = kruh(c, x, y, r, [[0, '#FFFDF2'], [0.75, '#F1EAD2'], [1, '#D9D3C2']], x - r * 0.3, y - r * 0.3);
    c.fill();
    c.clip();
    c.fillStyle = 'rgba(150,150,160,0.28)';
    [[-0.3, -0.2, 0.26], [0.2, 0.1, 0.2], [-0.05, 0.45, 0.16], [0.42, -0.36, 0.14]].forEach(function (o) { c.beginPath(); c.arc(x + o[0] * r, y + o[1] * r, o[2] * r, 0, PI2); c.fill(); });
    c.restore();
    c.restore();
  }

  function barvyVsi(o) {
    var l = o.l, w = o.w, ob = o.oblacno;
    var seda = mix('#1B2536', '#9DB0C0', l);
    function nebe(noc, den, teplo, kolik) { return mix(mix(mix(noc, den, l), teplo, kolik * w * (1 - ob * 0.6)), seda, ob * 0.55); }
    return {
      l: l, w: w,
      nebe1: nebe('#070F22', '#47739C', '#3A3E6C', 0.35),
      nebe2: nebe('#132646', '#7FA6C4', '#8C6088', 0.6),
      nebe3: nebe('#37557F', '#C5D6E2', '#F2A172', 0.85),
      kopec1: mix(mix('#2A4268', '#9FB8CC', l), '#C98A7C', w * 0.25),
      kopec2: mix(mix('#3C5A88', '#C4D6E2', l), '#C9908A', w * 0.18),
      kopec2b: mix('#22375A', '#9DB6C9', l),
      zem1: mix(mix('#54739F', '#E9F1F6', l), '#E8B9A4', w * 0.22),
      zem2: mix('#2A426A', '#B4C8D7', l),
      strecha: mix(mix('#8FA9CC', '#F7FAFC', l), '#F0C4AE', w * 0.25),
      navej: mix(mix('#6886B2', '#F2F7FA', l), '#EBC2AF', w * 0.2),
      les: mix('#0E1E30', '#2F4B49', l),
      lesSnih: mix('#4F6C94', '#DCE8EE', l)
    };
  }

  /**
   * The village. o: l light 0 to 1, w warm horizon 0 to 1, oblacno 0 to 1, stariMesice or null,
   * snehulak 0 to 6, kralove 0 to 5, hvezda (the star of Christmas Eve is up)
   */
  function vesnice(c, o) {
    var p = barvyVsi(o), r = nahoda(2412), i, x, y;
    var noc = 1 - o.l;
    c.fillStyle = linie(c, 0, 0, 0, 228, [[0, p.nebe1], [0.52, p.nebe2], [1, p.nebe3]]);
    c.fillRect(0, 0, W, H);
    // stars
    var hv = Math.pow(noc, 1.6) * (1 - o.oblacno * 0.85);
    if (hv > 0.04) {
      for (i = 0; i < 150; i++) {
        x = r() * W; y = Math.pow(r(), 1.35) * 200;
        c.fillStyle = 'rgba(255,255,255,' + (hv * (0.25 + r() * 0.65) * (1 - y / 260)).toFixed(3) + ')';
        c.beginPath(); c.arc(x, y, 0.35 + r() * 0.65, 0, PI2); c.fill();
      }
    }
    if (o.stariMesice !== null && o.stariMesice !== undefined) mesic(c, 404, 64, 13, o.stariMesice, (0.35 + 0.65 * noc) * mez(1 - o.oblacno * 1.35));
    // clouds
    if (o.oblacno > 0.05) {
      r = nahoda(77);
      for (i = 0; i < 15; i++) {
        x = r() * W; y = 20 + r() * 120;
        var sir = 70 + r() * 120;
        c.save(); c.translate(x, y); c.scale(1, 0.24);
        c.fillStyle = kruh(c, 0, 0, sir, [[0, ruda(mix('#3A4A66', '#E4ECF2', o.l), 0.32 * o.oblacno)], [1, ruda(mix('#3A4A66', '#E4ECF2', o.l), 0)]]);
        c.fillRect(-sir, -sir, sir * 2, sir * 2); c.restore();
      }
    }
    // hills
    c.fillStyle = p.kopec1; hreben(c, 214, 52, 11, 118); c.fill();
    var les = hreben(c, 236, 46, 23, 92);
    c.fillStyle = linie(c, 0, 190, 0, 250, [[0, p.kopec2], [1, p.kopec2b]]); c.fill();
    if (o.kralove === 1) kralove(c, 738, les(738) + 1, 0.34, 0.9, p);
    if (o.kralove === 2) kralove(c, 690, les(690) + 1, 0.36, 0.9, p);
    r = nahoda(5);
    for (i = 0; i < 74; i++) {
      x = i / 74 * W + r() * 8;
      if (o.kralove && o.kralove < 3 && x > 672 && x < 770) continue;
      smrcek(c, x, les(x) + 5 + r() * 9, 13 + r() * 12, p.les, p.lesSnih);
    }
    // the snowfield
    var pole = hreben(c, 262, 22, 31, 150);
    c.fillStyle = linie(c, 0, 240, 0, H, [[0, p.zem1], [0.35, mix(p.zem1, p.zem2, 0.35)], [1, p.zem2]]); c.fill();
    // light over the village at night
    if (noc > 0.2) { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(570, 238); c.scale(1, 0.32); zare(c, 0, 0, 260, '#FFA860', 0.16 * noc); c.restore(); }
    r = nahoda(8);
    [[318, 252, 34], [392, 246, 30], [470, 246, 38], [494, 250, 28], [585, 246, 36], [634, 250, 30], [700, 256, 44], [766, 262, 50], [60, 256, 34], [84, 262, 26]].forEach(function (s) { smrcek(c, s[0], s[1] + 3, s[2], p.les, p.lesSnih); });

    var sviti = plynule(0.75, 0.15, o.l);
    kostel(c, 540, 252, p, Math.max(sviti, 0));
    DOMY.slice(0, 5).forEach(function (d) { chalupa(c, d, p, sviti); });
    if (o.kralove === 3) kralove(c, 610, 279, 0.56, 0.4, p);

    // the road to the church
    c.save();
    c.fillStyle = linie(c, 0, 250, 0, H, [[0, ruda(mix('#3B5580', '#CBDAE5', o.l), 0.0)], [0.25, ruda(mix('#3B5580', '#CBDAE5', o.l), 0.75)], [1, ruda(mix('#2C456E', '#B9CCDA', o.l), 0.9)]]);
    c.beginPath(); c.moveTo(548, 254); c.bezierCurveTo(590, 276, 520, 292, 566, 318); c.bezierCurveTo(584, 330, 580, 348, 560, H); c.lineTo(640, H); c.bezierCurveTo(650, 344, 640, 322, 604, 306); c.bezierCurveTo(574, 290, 620, 272, 560, 254); c.closePath(); c.fill();
    c.restore();
    chalupa(c, DOMY[5], p, sviti);
    if (o.kralove === 4) kralove(c, 594, 308, 0.82, 0.12, p);

    // street lamps
    [[566, 274, 0.62], [648, 318, 1]].forEach(function (s) {
      c.save(); c.translate(s[0], s[1]); c.scale(s[2], s[2]);
      c.strokeStyle = '#18202E'; c.lineWidth = 2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -44); c.stroke();
      c.fillStyle = mix('#8D99A8', '#FFE3A0', sviti); c.fillRect(-3.4, -54, 6.8, 9);
      c.fillStyle = '#18202E'; c.beginPath(); c.moveTo(-5, -54); c.lineTo(0, -59); c.lineTo(5, -54); c.fill();
      c.fillStyle = p.strecha; c.beginPath(); c.moveTo(-5, -55); c.quadraticCurveTo(0, -63, 5, -55); c.fill();
      c.restore();
      if (sviti > 0.05) {
        c.save(); c.globalCompositeOperation = 'lighter';
        zare(c, s[0], s[1] - 49 * s[2], 34 * s[2], '#FFC46A', 0.5 * sviti);
        c.translate(s[0], s[1] + 2); c.scale(1, 0.3); zare(c, 0, 0, 52 * s[2], '#FFB45A', 0.36 * sviti); c.restore();
      }
    });

    // the tree on the green
    c.save(); c.translate(STROM.x, STROM.y); c.scale(1, 0.2); c.fillStyle = kruh(c, 0, 0, 58, [[0, 'rgba(10,20,42,0.5)'], [1, 'rgba(10,20,42,0)']]); c.fillRect(-58, -58, 116, 116); c.restore();
    jedle(c, STROM.x, STROM.y, STROM.v, 0.36, 90, 0.3 + o.l * 0.6, 0.34, p.strecha);
    malaHvezda(c, STROM.x, STROM.y - STROM.v - 3, 7.5, '#FFE08A');
    c.save(); c.globalCompositeOperation = 'lighter'; zare(c, STROM.x, STROM.y - STROM.v - 3, 22, '#FFD27A', 0.55); c.restore();
    c.fillStyle = p.navej;
    c.beginPath(); c.moveTo(STROM.x - 30, STROM.y + 6); c.quadraticCurveTo(STROM.x, STROM.y - 8, STROM.x + 30, STROM.y + 6); c.fill();

    snehulak(c, 694, 338, 0.86, o.snehulak, p);
    if (o.kralove === 5) kralove(c, 578, 338, 1.12, 0, p);

    // foreground drift and a fence on the right
    c.fillStyle = linie(c, 0, 322, 0, H, [[0, mix(p.navej, p.zem1, 0.4)], [1, p.zem2]]);
    c.beginPath(); c.moveTo(-5, H + 5); c.lineTo(-5, 326); c.bezierCurveTo(120, 306, 250, 338, 380, 342); c.bezierCurveTo(470, 344, 560, 352, 640, 351); c.bezierCurveTo(700, 350, 740, 336, 785, 334); c.lineTo(785, H + 5); c.closePath(); c.fill();
    [742, 756, 770, 784].forEach(function (fx, k) {
      c.fillStyle = mix('#5B4130', '#1A2134', noc * 0.55);
      c.fillRect(fx - 2, 322 - k * 0.8, 4.4, 24);
      c.fillStyle = p.navej; c.beginPath(); c.moveTo(fx - 3.4, 323 - k * 0.8); c.quadraticCurveTo(fx, 317 - k * 0.8, fx + 3.8, 323 - k * 0.8); c.fill();
    });
    c.strokeStyle = mix('#5B4130', '#1A2134', noc * 0.55); c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(738, 331); c.lineTo(785, 328); c.moveTo(738, 339); c.lineTo(785, 336); c.stroke();
    c.strokeStyle = p.navej; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(738, 329.4); c.lineTo(785, 326.4); c.stroke();
    // sparkles in the snow
    r = nahoda(66);
    for (i = 0; i < 90; i++) {
      x = r() * W; y = 268 + r() * 88;
      c.fillStyle = 'rgba(255,255,255,' + (0.12 + r() * 0.4).toFixed(2) + ')';
      c.fillRect(x, y, 0.9, 0.9);
    }
    // quiet corner for the wreath and the words
    c.save(); c.translate(150, 350); c.scale(1, 0.42);
    c.fillStyle = kruh(c, 0, 0, 330, [[0, ruda('#0A1526', 0.62 + 0.14 * o.l)], [0.3, ruda('#0A1526', 0.56 + 0.14 * o.l)], [0.65, ruda('#0A1526', 0.24 + 0.08 * o.l)], [1, ruda('#0A1526', 0)]]);
    c.fillRect(-200, -340, 560, 420); c.restore();
    c.fillStyle = linie(c, 0, 0, 0, 46, [[0, ruda('#050B16', 0.4)], [1, ruda('#050B16', 0)]]);
    c.fillRect(0, 0, W, 46);
  }

  // ---- the star of Christmas Eve ----
  function hvezdaSprite(px) {
    var k = platno(200, 200, px), c = k.c;
    c.globalCompositeOperation = 'lighter';
    // the tail
    c.save(); c.translate(100, 100); c.rotate(-0.62);
    for (var i = -3; i <= 3; i++) {
      c.save(); c.rotate(i * 0.055);
      c.fillStyle = linie(c, 0, 0, 96, 0, [[0, 'rgba(255,226,150,0.34)'], [0.5, 'rgba(255,214,130,0.12)'], [1, 'rgba(255,214,130,0)']]);
      c.beginPath(); c.moveTo(0, -4); c.quadraticCurveTo(50, -7, 96, 0); c.quadraticCurveTo(50, 7, 0, 4); c.fill();
      c.restore();
    }
    c.restore();
    zare(c, 100, 100, 62, '#FFD98A', 0.55);
    zare(c, 100, 100, 26, '#FFF6D8', 0.9);
    // rays
    [[0, 46, 2.2], [Math.PI / 2, 58, 2.4], [Math.PI / 4, 24, 1.5], [-Math.PI / 4, 24, 1.5]].forEach(function (p) {
      c.save(); c.translate(100, 100); c.rotate(p[0]);
      c.fillStyle = linie(c, -p[1], 0, p[1], 0, [[0, 'rgba(255,240,200,0)'], [0.5, 'rgba(255,252,236,0.95)'], [1, 'rgba(255,240,200,0)']]);
      c.beginPath(); c.moveTo(-p[1], 0); c.quadraticCurveTo(0, -p[2] * 1.2, p[1], 0); c.quadraticCurveTo(0, p[2] * 1.2, -p[1], 0); c.fill();
      c.restore();
    });
    c.globalCompositeOperation = 'source-over';
    malaHvezda(c, 100, 100, 9, '#FFFDF0', 8);
    return k.p;
  }

  // ---- the room ----
  var STROMEK = { x: 640, y: 322, v: 274 };
  var SVETLA_POKOJ = svetlaStromu(STROMEK, 62, 17, 0.38);
  var OKNO = { x: 382, y: 56, w: 118, h: 150 };
  // x, y (bottom), width, height, paper, ribbon
  var DARKY = [
    [520, 318, 46, 36, '#B3313C', '#F2C766'], [742, 320, 44, 50, '#2F7C48', '#F6F2E8'], [570, 306, 38, 30, '#3F5FC0', '#E9EEF8'],
    [706, 308, 40, 28, '#C98A2E', '#B3313C'], [596, 332, 58, 30, '#7A3FA0', '#F2C766'], [668, 334, 46, 38, '#F0E6D2', '#B3313C'],
    [716, 340, 52, 24, '#B3313C', '#F6F2E8'], [548, 340, 34, 22, '#2F7C48', '#F2C766'], [636, 344, 30, 18, '#5FA8D8', '#F6F2E8']
  ];

  function darek(c, d) {
    var w = d[2], h = d[3];
    c.save(); c.scale(1, 0.24); c.fillStyle = kruh(c, 2, 0, w * 0.72, [[0, 'rgba(0,0,0,0.55)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(-w, -w, w * 2, w * 2); c.restore();
    c.fillStyle = linie(c, -w / 2, -h, w / 2, 0, [[0, mix(d[4], '#FFFFFF', 0.18)], [0.5, d[4]], [1, mix(d[4], '#12060A', 0.42)]]);
    c.fillRect(-w / 2, -h, w, h);
    // paper pattern
    c.fillStyle = 'rgba(255,255,255,0.13)';
    for (var a = -w / 2 + 5; a < w / 2 - 2; a += 8) for (var b = -h + 6; b < -2; b += 8) { c.beginPath(); c.arc(a + ((b / 8 | 0) % 2 ? 4 : 0), b, 1.1, 0, PI2); c.fill(); }
    // lid
    c.fillStyle = mix(d[4], '#FFFFFF', 0.12);
    c.fillRect(-w / 2 - 1.5, -h - 1, w + 3, Math.min(7, h * 0.24));
    c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(-w / 2, -h - 1 + Math.min(7, h * 0.24), w, 1.4);
    // ribbon
    c.fillStyle = linie(c, -3, 0, 3, 0, [[0, mix(d[5], '#FFFFFF', 0.25)], [1, mix(d[5], '#1A0A0A', 0.28)]]);
    c.fillRect(-3, -h - 1, 6, h + 1);
    c.fillRect(-w / 2, -h * 0.5, w, 4.4);
    c.fillStyle = d[5];
    [-1, 1].forEach(function (z) {
      c.beginPath(); c.moveTo(0, -h - 1); c.bezierCurveTo(z * 4, -h - 13, z * 15, -h - 12, z * 12, -h - 5); c.bezierCurveTo(z * 10, -h - 1, z * 4, -h - 1, 0, -h - 1); c.fill();
    });
    c.fillStyle = mix(d[5], '#1A0A0A', 0.3);
    c.beginPath(); c.arc(0, -h - 2.4, 2.6, 0, PI2); c.fill();
  }

  /** The room. o: sviti 0 to 1 (tree lights), darky (the presents are there), plus the village options for the window. */
  function pokoj(c, o) {
    var r = nahoda(7), i, x, y, s = o.sviti;
    // wall
    c.fillStyle = linie(c, 0, 0, 0, 286, [[0, mix('#160F14', '#3A1E1C', s)], [1, mix('#221519', '#5A2C22', s)]]);
    c.fillRect(0, 0, W, 290);
    // quiet stripes on the wallpaper
    for (i = 0; i < 40; i++) {
      c.fillStyle = 'rgba(255,214,160,' + (i % 2 ? 0.018 : 0.035 + s * 0.012) + ')';
      c.fillRect(i * 20, 0, 10, 248);
    }
    r = nahoda(12);
    for (i = 0; i < 20; i++) for (var j = 0; j < 7; j++) {
      malaHvezda(c, i * 40 + (j % 2 ? 25 : 5), 22 + j * 34, 1.9, 'rgba(255,214,160,' + (0.05 + s * 0.06) + ')', 4);
    }
    // wooden panel along the bottom of the wall
    c.fillStyle = linie(c, 0, 246, 0, 290, [[0, mix('#2A1A14', '#6B4028', s)], [1, mix('#1A100D', '#40241A', s)]]);
    c.fillRect(0, 248, W, 42);
    c.fillStyle = mix('#3A261C', '#8A5636', s); c.fillRect(0, 246, W, 3.4);
    for (i = 0; i < 27; i++) { c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(i * 30 + 6, 252, 1.4, 36); }
    // floor
    c.fillStyle = linie(c, 0, 288, 0, H, [[0, mix('#20130E', '#5A3320', s)], [1, mix('#120A08', '#2E1810', s)]]);
    c.fillRect(0, 288, W, H - 288);
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1;
    [297, 309, 325, 344].forEach(function (yy) { c.beginPath(); c.moveTo(0, yy); c.lineTo(W, yy); c.stroke(); });
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, 287, W, 2);
    // rug
    c.save(); c.translate(636, 330); c.scale(1, 0.2);
    [[176, '#6E1A22'], [164, '#C9A25E'], [158, '#7E2028'], [128, '#C9A25E'], [124, '#5E1219']].forEach(function (k) { c.fillStyle = mix(mix(k[1], '#0C0608', 0.7), k[1], 0.25 + s * 0.6); c.beginPath(); c.arc(0, 0, k[0], 0, PI2); c.fill(); });
    c.restore();

    // the window with the village behind it
    c.save();
    c.beginPath(); c.rect(OKNO.x, OKNO.y, OKNO.w, OKNO.h); c.clip();
    c.translate(OKNO.x - 196, OKNO.y - 42);
    c.scale(0.56, 0.56);
    vesnice(c, o.ves);
    c.drawImage(o.hvezdaSprite, 505 - 100, 128 - 100, 200, 200);
    c.restore();
    var ram = linie(c, OKNO.x, 0, OKNO.x + OKNO.w, 0, [[0, mix('#5B4636', '#D8C3A2', s)], [1, mix('#46352A', '#A88B68', s)]]);
    c.strokeStyle = ram; c.lineWidth = 6; c.lineJoin = 'miter';
    c.strokeRect(OKNO.x - 1, OKNO.y - 1, OKNO.w + 2, OKNO.h + 2);
    c.lineWidth = 3;
    c.beginPath(); c.moveTo(OKNO.x + OKNO.w / 2, OKNO.y); c.lineTo(OKNO.x + OKNO.w / 2, OKNO.y + OKNO.h); c.moveTo(OKNO.x, OKNO.y + 52); c.lineTo(OKNO.x + OKNO.w, OKNO.y + 52); c.stroke();
    // frost in the panes
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (k) {
      var px = OKNO.x + k[0] * OKNO.w, py = k[1] ? OKNO.y + OKNO.h - 3 : OKNO.y + 3;
      c.fillStyle = kruh(c, px, py, 34, [[0, 'rgba(230,242,255,0.5)'], [1, 'rgba(230,242,255,0)']]);
      c.save(); c.beginPath(); c.rect(OKNO.x + 2, OKNO.y + 2, OKNO.w - 4, OKNO.h - 4); c.clip(); c.fillRect(px - 34, py - 34, 68, 68); c.restore();
    });
    // sill with the little bell and a candle
    c.fillStyle = mix('#5B4636', '#C9B08C', s); c.fillRect(OKNO.x - 11, OKNO.y + OKNO.h + 2, OKNO.w + 22, 8);
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(OKNO.x - 8, OKNO.y + OKNO.h + 10, OKNO.w + 16, 3);
    c.fillStyle = linie(c, OKNO.x + 88, 0, OKNO.x + 98, 0, [[0, '#F6EEDC'], [1, '#B9A98A']]);
    c.fillRect(OKNO.x + 88, OKNO.y + OKNO.h - 20, 9, 22);
    // curtains
    [[OKNO.x - 25, 1], [OKNO.x + OKNO.w + 25, -1]].forEach(function (z) {
      c.save(); c.translate(z[0], OKNO.y - 13); c.scale(z[1], 1);
      c.fillStyle = linie(c, 0, 0, 34, 0, [[0, mix('#2C1013', '#8E2A2E', s)], [0.3, mix('#3A1519', '#B3393C', s)], [0.55, mix('#280E11', '#7E2226', s)], [0.8, mix('#3A1519', '#A83438', s)], [1, mix('#240C0F', '#6E1C20', s)]]);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(40, 0); c.bezierCurveTo(38, 60, 22, 92, 14, 112); c.bezierCurveTo(24, 136, 22, 160, 24, 182); c.lineTo(0, 182); c.closePath(); c.fill();
      c.fillStyle = '#C9A25E'; c.fillRect(0, 108, 17, 4);
      c.restore();
    });
    c.fillStyle = mix('#4A3420', '#A87C40', s); c.fillRect(OKNO.x - 34, OKNO.y - 17, OKNO.w + 68, 4.4);

    // warm light of the tree on the wall
    if (s > 0) { c.save(); c.globalCompositeOperation = 'lighter'; zare(c, STROMEK.x, 190, 250, '#FF9A4A', 0.42 * s); c.restore(); }
    else { c.save(); c.globalCompositeOperation = 'lighter'; zare(c, OKNO.x + 60, 130, 130, '#7FA0D0', 0.2); c.restore(); }

    // the tree
    jedle(c, STROMEK.x, STROMEK.y, STROMEK.v, 0.38, 133, 0.12 + 0.62 * s, 0, '#FFFFFF');
    // straw garlands
    c.lineWidth = 1.7;
    [[0.24, 0.3], [0.42, 0.3], [0.6, 0.31], [0.79, 0.31]].forEach(function (g, k) {
      var f = g[0], pul = STROMEK.v * 0.38 * f * 0.95, yy = STROMEK.y - STROMEK.v * (1 - f);
      for (var b = 0; b < 16; b++) {
        var t = b / 15 * 2 - 1;
        var bx = STROMEK.x + t * pul, by = yy + 13 * (1 - t * t) * (0.7 + f) + (k % 2 ? 1 : -1) * t * 6;
        c.fillStyle = kruh(c, bx, by, 2.2, [[0, mix('#6B5A3A', '#FFF2C4', 0.25 + 0.75 * s)], [1, mix('#3A2E1C', '#C99A3E', 0.25 + 0.75 * s)]]);
        c.beginPath(); c.arc(bx, by, 1.9, 0, PI2); c.fill();
      }
    });
    // baubles
    r = nahoda(51);
    var barvy = ['#C42D3B', '#E0B24A', '#C42D3B', '#4E7FD0', '#E8E2D4', '#8E4FC0'];
    for (i = 0; i < 40; i++) {
      var ff = 0.16 + 0.8 * Math.sqrt((i + r()) / 40), pl = STROMEK.v * 0.38 * ff * 0.86;
      x = STROMEK.x + (r() * 2 - 1) * pl; y = STROMEK.y - STROMEK.v * (1 - ff) - 4;
      var rr = 4 + r() * 2.8, b2 = mix(barvy[i % barvy.length], '#0E0A10', 0.62 * (1 - s));
      c.fillStyle = '#B48A3A'; c.fillRect(x - 1.1, y - rr - 2, 2.2, 2.4);
      c.fillStyle = kruh(c, x, y, rr, [[0, mix(b2, '#FFFFFF', 0.75 * (0.35 + 0.65 * s))], [0.35, b2], [1, mix(b2, '#08040A', 0.55)]], x - rr * 0.35, y - rr * 0.4);
      c.beginPath(); c.arc(x, y, rr, 0, PI2); c.fill();
    }
    // star on top
    malaHvezda(c, STROMEK.x, STROMEK.y - STROMEK.v - 5, 13, mix('#5A4A28', '#FFE08A', s));
    malaHvezda(c, STROMEK.x, STROMEK.y - STROMEK.v - 5, 7, mix('#6A5830', '#FFF6D4', s));
    if (s > 0) { c.save(); c.globalCompositeOperation = 'lighter'; zare(c, STROMEK.x, STROMEK.y - STROMEK.v - 5, 40, '#FFD27A', 0.55 * s); c.restore(); }
    // stand
    c.fillStyle = mix('#1C120C', '#5B3A22', s); c.fillRect(STROMEK.x - 9, STROMEK.y - 5, 18, 9);
    if (o.darky) DARKY.forEach(function (d) { c.save(); c.translate(d[0], d[1]); darek(c, d); c.restore(); });
    // warm floor
    if (s > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(STROMEK.x, 328); c.scale(1, 0.24); zare(c, 0, 0, 220, '#FFA050', 0.32 * s); c.restore(); }
    // quiet corner for the wreath and the words
    c.fillStyle = kruh(c, 180, 190, 330, [[0, 'rgba(10,5,8,0.5)'], [0.6, 'rgba(10,5,8,0.34)'], [1, 'rgba(10,5,8,0)']]);
    c.fillRect(0, 0, 520, H);
    c.fillStyle = linie(c, 0, 0, 0, 40, [[0, 'rgba(8,4,8,0.5)'], [1, 'rgba(8,4,8,0)']]); c.fillRect(0, 0, W, 40);
  }

  // The little bell on the window sill. uhel swings it.
  function zvonecek(c, uhel) {
    c.save(); c.translate(OKNO.x + 27, OKNO.y + OKNO.h + 2 - 20); c.rotate(uhel); c.translate(0, 20);
    c.fillStyle = '#5E3E0E'; c.beginPath(); c.arc(-uhel * 14, 0.4, 2, 0, PI2); c.fill();
    c.fillStyle = linie(c, -8, 0, 8, 0, [[0, '#FFE9A8'], [0.5, '#D9A63E'], [1, '#7A5214']]);
    c.beginPath(); c.moveTo(-9, 0); c.quadraticCurveTo(-6, -3, -5.6, -9); c.quadraticCurveTo(-5, -15, 0, -15); c.quadraticCurveTo(5, -15, 5.6, -9); c.quadraticCurveTo(6, -3, 9, 0); c.closePath(); c.fill();
    c.fillStyle = '#7A5214'; c.fillRect(-1.6, -23, 3.2, 9);
    c.fillStyle = '#D9363C'; c.beginPath(); c.arc(0, -15, 2.4, 0, PI2); c.fill();
    c.restore();
  }

  // ---- the bowl with the walnut boats ----
  var MISKA = { x: 574, y: 190, a: 182, b: 106 };

  function miska(c) {
    var r = nahoda(31), i, x, y;
    // table
    c.fillStyle = linie(c, 0, 0, 0, H, [[0, '#1A0F0C'], [0.5, '#2E1A12'], [1, '#22130D']]);
    c.fillRect(0, 0, W, H);
    for (i = 0; i < 9; i++) {
      y = i * 44 - 8;
      c.fillStyle = 'rgba(' + (i % 2 ? '255,190,120,0.025' : '0,0,0,0.14') + ')'; c.fillRect(0, y, W, 44);
      c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(0, y, W, 1.3);
      c.strokeStyle = 'rgba(255,196,130,0.04)'; c.lineWidth = 0.9;
      for (var k = 0; k < 6; k++) { var yy = y + 4 + r() * 36; c.beginPath(); c.moveTo(0, yy); c.bezierCurveTo(W * 0.3, yy + r() * 8 - 4, W * 0.6, yy + r() * 8 - 4, W, yy + r() * 6 - 3); c.stroke(); }
    }
    c.save(); c.globalCompositeOperation = 'lighter'; c.translate(MISKA.x, MISKA.y); c.scale(1, 0.7); zare(c, 0, 0, 330, '#FF9A48', 0.32); c.restore();

    // fir sprigs under the bowl
    function vetvicka(x0, y0, uhel, delka) {
      for (var t = 0; t < delka; t += 2) {
        var f = t / delka, bx = x0 + Math.cos(uhel) * t, by = y0 + Math.sin(uhel) * t;
        for (var z = -1; z <= 1; z += 2) {
          var na = uhel + z * (0.8 + r() * 0.3), nl = (13 + r() * 5) * (1 - 0.6 * f);
          c.strokeStyle = ['#1C4A33', '#2A6342', '#3A7D54', '#173B29'][(r() * 4) | 0];
          c.lineWidth = 1.5;
          c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + Math.cos(na) * nl, by + Math.sin(na) * nl); c.stroke();
        }
      }
    }
    c.lineCap = 'round';
    [[720, 268, 0.45, 78], [742, 262, 1.1, 64], [706, 292, 0.05, 82], [410, 286, 2.5, 60], [430, 300, 2.0, 50], [398, 90, -2.6, 54], [742, 96, -0.7, 60]].forEach(function (v) { vetvicka(v[0], v[1], v[2], v[3]); });

    // the bowl
    c.save();
    c.translate(MISKA.x, MISKA.y);
    c.save(); c.translate(0, 26); c.scale(1, 0.62); c.fillStyle = kruh(c, 0, 0, 226, [[0.6, 'rgba(0,0,0,0.75)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(-230, -230, 460, 460); c.restore();
    c.fillStyle = linie(c, -MISKA.a, 0, MISKA.a, 0, [[0, '#1C3350'], [0.3, '#35608C'], [0.6, '#24466C'], [1, '#101F34']]);
    c.beginPath(); c.ellipse(0, 11, MISKA.a + 11, MISKA.b + 12, 0, 0, PI2); c.fill();
    c.fillStyle = linie(c, 0, -MISKA.b - 9, 0, MISKA.b + 9, [[0, '#4F80AE'], [0.5, '#2B527E'], [1, '#6B9CC8']]);
    c.beginPath(); c.ellipse(0, 0, MISKA.a + 10, MISKA.b + 8, 0, 0, PI2); c.fill();
    // white dots around the rim
    for (i = 0; i < 46; i++) { var u = i / 46 * PI2; c.fillStyle = 'rgba(238,246,255,0.72)'; c.beginPath(); c.arc(Math.cos(u) * (MISKA.a + 5), Math.sin(u) * (MISKA.b + 4), 1.7, 0, PI2); c.fill(); }
    c.fillStyle = '#0B1B2C';
    c.beginPath(); c.ellipse(0, 2, MISKA.a, MISKA.b, 0, 0, PI2); c.fill();
    // water
    c.beginPath(); c.ellipse(0, 6, MISKA.a - 4, MISKA.b - 5, 0, 0, PI2);
    c.fillStyle = kruh(c, 0, 10, MISKA.a, [[0, '#2A5F78'], [0.5, '#1A455F'], [1, '#0C2438']]);
    c.fill();
    c.restore();

    // nuts, anise, an orange slice
    [[420, 330, 0.4], [446, 342, 1.9], [752, 330, 2.6]].forEach(function (o) { orech(c, o[0], o[1], o[2]); });
    [[700, 336], [396, 44]].forEach(function (o) {
      for (i = 0; i < 8; i++) { var a = i / 8 * PI2; c.fillStyle = '#6E3B1E'; c.save(); c.translate(o[0], o[1]); c.rotate(a); c.beginPath(); c.ellipse(7, 0, 6, 2.5, 0, 0, PI2); c.fill(); c.fillStyle = '#C98A4A'; c.beginPath(); c.ellipse(7, 0, 2, 1.1, 0, 0, PI2); c.fill(); c.restore(); }
    });
    c.save(); c.translate(752, 66); c.scale(1, 0.72);
    c.fillStyle = '#C8701E'; c.beginPath(); c.arc(0, 0, 21, 0, PI2); c.fill();
    c.fillStyle = '#F0C080'; c.beginPath(); c.arc(0, 0, 18.4, 0, PI2); c.fill();
    for (i = 0; i < 9; i++) { c.save(); c.rotate(i / 9 * PI2); c.fillStyle = '#E58A2A'; c.beginPath(); c.moveTo(2.6, 0); c.lineTo(15.6, -4.5); c.quadraticCurveTo(17.4, 0, 15.6, 4.5); c.closePath(); c.fill(); c.restore(); }
    c.restore();
    // quiet corner for the wreath and the words
    c.fillStyle = kruh(c, 180, 190, 300, [[0, 'rgba(8,5,6,0.62)'], [0.6, 'rgba(8,5,6,0.4)'], [1, 'rgba(8,5,6,0)']]);
    c.fillRect(0, 0, 500, H);
    c.fillStyle = linie(c, 0, 0, 0, 40, [[0, 'rgba(6,4,6,0.5)'], [1, 'rgba(6,4,6,0)']]); c.fillRect(0, 0, W, 40);
  }
  function orech(c, x, y, a) {
    c.save(); c.translate(x, y); c.rotate(a);
    c.fillStyle = kruh(c, 0, 0, 13, [[0, '#D9A66C'], [0.6, '#A06C3A'], [1, '#5E3A1C']], -4, -5);
    c.beginPath(); c.ellipse(0, 0, 13, 10.4, 0, 0, PI2); c.fill();
    c.strokeStyle = 'rgba(70,40,16,0.7)'; c.lineWidth = 0.9;
    c.beginPath(); c.moveTo(-13, 0); c.quadraticCurveTo(0, 3, 13, 0); c.stroke();
    for (var k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(-9 + Math.abs(k) * 2, k * 3.6); c.quadraticCurveTo(0, k * 3.6 + 2.6, 9 - Math.abs(k) * 2, k * 3.6); c.stroke(); }
    c.restore();
  }

  var VOSK = [['#E0484E', '#8C1A20'], ['#F2C766', '#A8761E'], ['#5DB47C', '#1F6A3C'], ['#7EB4EE', '#2F62AC']];
  function lodickaSprite(i, px) {
    var k = platno(64, 64, px), c = k.c, v = VOSK[i];
    c.translate(32, 44);
    // shell from outside
    c.fillStyle = linie(c, 0, -4, 0, 14, [[0, '#B9854E'], [0.5, '#8A5A2E'], [1, '#4A2C14']]);
    c.beginPath(); c.moveTo(-23, -3); c.bezierCurveTo(-21, 11, -9, 15, 0, 15); c.bezierCurveTo(9, 15, 21, 11, 23, -3); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(60,32,12,0.6)'; c.lineWidth = 1;
    [-15, -8, 0, 8, 15].forEach(function (z) { c.beginPath(); c.moveTo(z, 0); c.quadraticCurveTo(z * 0.86, 8, z * 0.5, 14 - Math.abs(z) * 0.12); c.stroke(); });
    c.strokeStyle = 'rgba(255,214,160,0.28)';
    [-11, -4, 5, 12].forEach(function (z) { c.beginPath(); c.moveTo(z, 1); c.quadraticCurveTo(z * 0.86, 7, z * 0.55, 11); c.stroke(); });
    // rim and the inside
    c.fillStyle = '#D9AC74'; c.beginPath(); c.ellipse(0, -3, 23.4, 9, 0, 0, PI2); c.fill();
    c.fillStyle = kruh(c, 0, -3, 21, [[0, '#8A5A30'], [0.6, '#6B4220'], [1, '#4A2C14']]); c.beginPath(); c.ellipse(0, -2.6, 20.4, 7, 0, 0, PI2); c.fill();
    // wax holding the candle
    c.fillStyle = v[0]; c.beginPath(); c.ellipse(0, -1.6, 7, 2.8, 0, 0, PI2); c.fill();
    c.fillStyle = linie(c, -3.4, 0, 3.4, 0, [[0, v[1]], [0.35, v[0]], [0.55, mix(v[0], '#FFFFFF', 0.35)], [1, v[1]]]);
    c.fillRect(-3.4, -22, 6.8, 21);
    c.beginPath(); c.ellipse(0, -1.2, 3.4, 1.4, 0, 0, PI2); c.fill();
    c.fillStyle = mix(v[0], '#FFFFFF', 0.4); c.beginPath(); c.ellipse(0, -22, 3.4, 1.4, 0, 0, PI2); c.fill();
    c.strokeStyle = '#24160F'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -22); c.lineTo(0.3, -25.4); c.stroke();
    return k.p;
  }

  // Where the four boats are at time t (seconds). They wander, but always stay together.
  function lodicky(t) {
    var sx = MISKA.x + Math.sin(t / 47) * 46 + Math.sin(t / 21 + 1) * 14, sy = MISKA.y + 8 + Math.sin(t / 38 + 2) * 19;
    var ot = t / 34;
    return [0, 1, 2, 3].map(function (i) {
      var u = ot + i * Math.PI / 2 + Math.sin(t / 13 + i * 2) * 0.22, d = 1 + 0.12 * Math.sin(t / 9 + i * 1.7);
      return { i: i, x: sx + Math.cos(u) * 52 * d, y: sy + Math.sin(u) * 27 * d + Math.sin(t * 1.3 + i) * 0.7, k: Math.sin(t * 0.9 + i * 1.9) * 0.035 };
    }).sort(function (a, b) { return a.y - b.y; });
  }

  // ---- fireworks ----
  function Ohnostroj() {
    var rakety = [], jiskry = [], zablesky = [], cile = [], g = 26, STROP = 1300;
    // glowing heads of the sparks, painted once per colour
    var zar = {};
    function hlava(b) {
      if (!zar[b]) {
        var k = platno(16, 16, 2);
        k.c.fillStyle = kruh(k.c, 8, 8, 8, [[0, '#FFFFFF'], [0.16, ruda(mix(b, '#FFFFFF', 0.4), 0.95)], [0.4, ruda(b, 0.42)], [1, ruda(b, 0)]]);
        k.c.fillRect(0, 0, 16, 16);
        zar[b] = k.p;
      }
      return zar[b];
    }
    var PALETY = [['#FFD868', '#FFF2C4'], ['#FF5A66', '#FFC2B0'], ['#6EE59A', '#D8FFE4'], ['#7EC1FF', '#E4F2FF'], ['#FF96DD', '#FFE0F4'], ['#C79BFF', '#F0E4FF'], ['#FFA24A', '#FFE2B0']];
    var DRUHY = ['kytice', 'kytice', 'kruh', 'vrba', 'palma', 'dvojita', 'praskavka'];
    function nah(a, b) { return a + Math.random() * (b - a); }
    function vyber(p) { return p[(Math.random() * p.length) | 0]; }

    function odpal(velikost, druh, x, y, let_) {
      var cil = { x: x === undefined ? nah(velikost > 0.8 && Math.random() < 0.14 ? 30 : 372, 756) : x, y: y === undefined ? nah(44, 40 + 100 * Math.min(1, velikost + 0.2)) : y };
      var t = let_ || nah(0.8, 1.15), sx = cil.x + nah(-26, 26);
      rakety.push({ x: sx, y: 262, x0: sx, cil: cil, t: 0, T: t, s: velikost, druh: druh || vyber(DRUHY), p: vyber(PALETY) });
    }
    function jiskra(x, y, vx, vy, b, z, r, o) {
      jiskry.push({ x: x, y: y, vx: vx, vy: vy, b: b, z: z, Z: z, r: r, odpor: (o && o.odpor) || 1.5, tiha: o && o.tiha !== undefined ? o.tiha : 1, stopa: (o && o.stopa) || 0.07, blika: !!(o && o.blika), h: o && o.historie ? [] : null });
    }
    function vybuch(R) {
      var s = R.s, x = R.cil.x, y = R.cil.y, b = R.p, i, a, v, n;
      zablesky.push({ x: x, y: y, z: 0.5, Z: 0.5, b: b[0], s: s });
      if (R.druh === 'kruh') {
        n = Math.round(34 + 22 * s); var nk = nah(0.35, 0.95), ot = nah(0, 3);
        for (i = 0; i < n; i++) { a = i / n * PI2; var cx = Math.cos(a) * 138 * s, cy = Math.sin(a) * 138 * s * nk; jiskra(x, y, cx * Math.cos(ot) - cy * Math.sin(ot), cx * Math.sin(ot) + cy * Math.cos(ot), b[0], nah(1.1, 1.5), 1.3, { tiha: 0.7 }); }
        for (i = 0; i < 16; i++) { a = nah(0, PI2); v = nah(8, 52) * s; jiskra(x, y, Math.cos(a) * v, Math.sin(a) * v, b[1], nah(0.7, 1.2), 1.2); }
      } else if (R.druh === 'vrba') {
        n = Math.round(40 + 38 * s);
        for (i = 0; i < n; i++) { a = nah(0, PI2); v = Math.sqrt(Math.random()) * 132 * s; jiskra(x, y, Math.cos(a) * v, Math.sin(a) * v - 12, '#FFCF6A', nah(1.9, 2.9), 1.05, { odpor: 1.55, tiha: 0.95, historie: true }); }
      } else if (R.druh === 'palma') {
        n = Math.round(9 + 4 * s);
        for (i = 0; i < n; i++) { a = i / n * PI2 + nah(-0.1, 0.1); v = nah(108, 142) * s; jiskra(x, y, Math.cos(a) * v, Math.sin(a) * v - 16, b[0], nah(1.5, 2), 1.9, { odpor: 1.35, tiha: 1.15, historie: true }); }
      } else if (R.druh === 'praskavka') {
        n = Math.round(54 + 52 * s);
        for (i = 0; i < n; i++) { a = nah(0, PI2); v = Math.sqrt(Math.random()) * 146 * s; jiskra(x, y, Math.cos(a) * v, Math.sin(a) * v, i % 3 ? '#FFF6DC' : b[0], nah(1, 2), 1.15, { blika: true, tiha: 0.6 }); }
      } else {
        n = Math.round(56 + 66 * s);
        for (i = 0; i < n; i++) { a = nah(0, PI2); v = Math.pow(Math.random(), 0.32) * 148 * s; jiskra(x, y, Math.cos(a) * v, Math.sin(a) * v, Math.random() < 0.18 ? b[1] : b[0], nah(1.1, 1.8), 1.35); }
        if (R.druh === 'dvojita') { var b3 = vyber(PALETY); for (i = 0; i < 26; i++) { a = i / 26 * PI2; v = nah(56, 66) * s; jiskra(x, y, Math.cos(a) * v, Math.sin(a) * v, b3[0], nah(0.9, 1.4), 1.4); } }
      }
      if (jiskry.length > STROP) jiskry.splice(0, jiskry.length - STROP);
    }

    // The year written in golden sparks. t runs from 0 to 16 seconds.
    function pripravRok(text) {
      var k = platno(330, 110, 1), c = k.c, r = nahoda(2027);
      c.font = '900 104px Nunito, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#fff'; c.fillText(text, 165, 60);
      var d = c.getImageData(0, 0, 330, 110).data;
      cile = [];
      for (var y = 0; y < 110; y += 3.6) for (var x = 0; x < 330; x += 3.6) {
        var xi = x | 0, yi = y | 0;
        if (d[(yi * 330 + xi) * 4 + 3] > 128) cile.push({ x: 572 - 165 + x + (r() - 0.5) * 1.6, y: 36 + y + (r() - 0.5) * 1.6, f: r() * PI2, z: r() * 0.7, b: r() < 0.25 ? '#FFF6DC' : (r() < 0.5 ? '#FFCF6A' : '#FFE08A') });
      }
    }
    function kresliRok(c, t) {
      if (t < 0 || t > 16 || !cile.length) return;
      c.save(); c.globalCompositeOperation = 'lighter';
      cile.forEach(function (p) {
        var pr = mez((t - p.z) / 1.6); pr = 1 - Math.pow(1 - pr, 3);
        var pad = Math.max(0, t - 12.5 - p.z * 1.6);
        var a = mez((t - p.z) * 4) * (1 - mez(pad / 1.7)) * (0.8 + 0.2 * Math.sin(t * 5 + p.f));
        if (a <= 0.01) return;
        var x = 572 + (p.x - 572) * pr + Math.sin(p.f) * pad * 9, y = 90 + (p.y - 90) * pr + pad * pad * 13;
        c.globalAlpha = a; c.fillStyle = p.b;
        c.beginPath(); c.arc(x, y, 1.45, 0, PI2); c.fill();
      });
      c.globalAlpha = 1;
      var ga = mez((t - 1) / 1.5) * (1 - mez((t - 12.5) / 2));
      if (ga > 0) { c.translate(572, 90); c.scale(1, 0.42); zare(c, 0, 0, 200, '#FFB84A', 0.22 * ga); }
      c.restore();
    }

    // a golden fountain from the ground
    function fontana(x, y, dt) {
      for (var n = 62 * dt + Math.random(); n >= 1; n--) jiskra(x + nah(-1.5, 1.5), y, nah(-24, 24), nah(-150, -84), Math.random() < 0.3 ? '#FFF6DC' : '#FFC85A', nah(0.8, 1.35), 1.1, { odpor: 0.7, tiha: 4, stopa: 0.06 });
    }

    function krok(dt) {
      rakety = rakety.filter(function (R) {
        R.t += dt;
        var f = R.t / R.T;
        if (f >= 1) { vybuch(R); return false; }
        var e = 1 - Math.pow(1 - f, 2);
        R.x = R.x0 + (R.cil.x - R.x0) * e; R.y = 262 + (R.cil.y - 262) * e;
        if (Math.random() < 0.5) jiskra(R.x, R.y, nah(-7, 7), nah(8, 26), '#FFC46A', nah(0.2, 0.45), 0.8, { tiha: 0.4 });
        return true;
      });
      jiskry = jiskry.filter(function (j) {
        j.z -= dt;
        if (j.z <= 0) return false;
        if (j.h) { j.h.push(j.x, j.y); if (j.h.length > 22) j.h.splice(0, 2); }
        var o = Math.exp(-j.odpor * dt);
        j.vx *= o; j.vy = j.vy * o + g * j.tiha * dt;
        j.x += j.vx * dt; j.y += j.vy * dt;
        return true;
      });
      zablesky = zablesky.filter(function (z) { z.z -= dt; return z.z > 0; });
    }
    function kresli(c) {
      if (!rakety.length && !jiskry.length && !zablesky.length) return;
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.lineCap = 'round';
      zablesky.forEach(function (z) {
        var a = z.z / z.Z;
        zare(c, z.x, z.y, 170 * z.s, z.b, 0.5 * a);
        // colour on the snow and the roofs
        c.save(); c.translate(z.x, 306); c.scale(1, 0.26); zare(c, 0, 0, 230, z.b, 0.3 * a * z.s); c.restore();
      });
      rakety.forEach(function (R) { c.fillStyle = '#FFF2C4'; c.beginPath(); c.arc(R.x, R.y, 1.5, 0, PI2); c.fill(); });
      jiskry.forEach(function (j) {
        var f = j.z / j.Z, a = f > 0.6 ? 1 : f / 0.6;
        if (j.blika) { if (Math.random() < 0.42) return; if (f < 0.5) a = 0.9; }
        c.globalAlpha = a; c.strokeStyle = j.b; c.lineWidth = j.r * (0.55 + 0.6 * f);
        c.beginPath();
        if (j.h && j.h.length > 3) {
          c.globalAlpha = a * 0.55;
          c.moveTo(j.h[0], j.h[1]);
          for (var i = 2; i < j.h.length; i += 2) c.lineTo(j.h[i], j.h[i + 1]);
          c.lineTo(j.x, j.y); c.stroke();
          c.globalAlpha = a; c.beginPath();
        }
        c.moveTo(j.x, j.y); c.lineTo(j.x - j.vx * j.stopa, j.y - j.vy * j.stopa); c.stroke();
        var hr = j.r * (2.2 + 1.9 * f);
        c.drawImage(hlava(j.b), j.x - hr, j.y - hr, hr * 2, hr * 2);
      });
      c.restore();
    }
    return { odpal: odpal, fontana: fontana, krok: krok, kresli: kresli, pripravRok: pripravRok, kresliRok: kresliRok, klid: function () { return !rakety.length && !jiskry.length && !zablesky.length; }, pocet: function () { return jiskry.length; } };
  }

  // ---- the golden piglet, as a small moving picture ----
  var PRASATKO = '<svg width="58" height="44" viewBox="0 0 58 44">' +
    '<defs><radialGradient id="zl" cx="0.4" cy="0.25" r="0.9"><stop offset="0" stop-color="#FFF7D0"/><stop offset="0.4" stop-color="#FFD35E"/><stop offset="0.8" stop-color="#D9952A"/><stop offset="1" stop-color="#9A5F14"/></radialGradient></defs>' +
    '<g class="nohy n1"><rect x="15" y="29" width="5.4" height="12" rx="2.4" fill="#B87A1E"/></g><g class="nohy n2"><rect x="34" y="29" width="5.4" height="12" rx="2.4" fill="#B87A1E"/></g>' +
    '<path class="ocasek" d="M9 20c-4-1-6-4-4-6s5 1 3 3-6 0-6-3" fill="none" stroke="#E2A53A" stroke-width="2" stroke-linecap="round"/>' +
    '<ellipse cx="25" cy="23" rx="17.5" ry="12" fill="url(#zl)"/>' +
    '<g class="nohy n2"><rect x="19" y="30" width="5.8" height="12" rx="2.6" fill="#E2A53A"/></g><g class="nohy n1"><rect x="31" y="30" width="5.8" height="12" rx="2.6" fill="#E2A53A"/></g>' +
    '<g class="hlavicka"><path d="M36 9l-1-7 7 4z" fill="#D9952A"/><circle cx="42" cy="17" r="10.4" fill="url(#zl)"/><path d="M42 8l4.6-7 3.6 8.4z" fill="#F2B84A"/>' +
    '<ellipse cx="51" cy="19.6" rx="4.6" ry="4.9" fill="#F0B04A"/><ellipse cx="50.2" cy="19.6" rx="0.9" ry="1.6" fill="#8A5210"/><ellipse cx="53" cy="19.6" rx="0.8" ry="1.5" fill="#8A5210"/>' +
    '<circle class="ocko" cx="44.4" cy="14.2" r="1.5" fill="#3A2008"/><circle cx="44.9" cy="13.7" r="0.45" fill="#fff"/><path d="M43 24c1.6 1.5 3.6 1.6 5.2.6" fill="none" stroke="#8A5210" stroke-width="1" stroke-linecap="round"/><ellipse cx="40.4" cy="20" rx="2.2" ry="1.4" fill="#FF9A5A" opacity="0.5"/></g></svg>';

  return {
    W: W, H: H, vesnice: vesnice, pokoj: pokoj, miska: miska, platno: platno, zare: zare, mez: mez, plynule: plynule, mix: mix, ruda: ruda,
    DOMY: DOMY, komin: komin, SVETLA_VES: SVETLA_VES, SVETLA_POKOJ: SVETLA_POKOJ, STROMEK: STROMEK, OKNO: OKNO, DARKY: DARKY, darek: darek, zvonecek: zvonecek,
    HVEZDA: HVEZDA, hvezdaSprite: hvezdaSprite, lodickaSprite: lodickaSprite, lodicky: lodicky, MISKA: MISKA, Ohnostroj: Ohnostroj, PRASATKO: PRASATKO
  };
};
