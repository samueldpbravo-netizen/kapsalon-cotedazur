/*
  Kapsel in 3D. Zonder bibliotheek: WebGL2, een hoofd (js/hoofd.js, MakeHuman, CC0) en haar dat uit de hoofdhuid groeit.
  Een paar honderd gidslokken volgen de scheiding, de zwaartekracht en de vorm van hoofd en schouders.
  De andere lokken volgen de dichtstbijzijnde gidsen op de videokaart, met golf, krul, kleur en schaduw.
  Eenheid: 1 = 10 cm. Neus wijst naar +z.
*/
(function () {
  "use strict";
  var PT = 26, G = 440, SEG = 36;
  var C = [0, 6.72, 0.38];

  /* ---------- klein rekenwerk ---------- */
  function mul(a, b) { var o = new Float32Array(16), i, j; for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) o[i * 4 + j] = a[j] * b[i * 4] + a[4 + j] * b[i * 4 + 1] + a[8 + j] * b[i * 4 + 2] + a[12 + j] * b[i * 4 + 3]; return o; }
  function persp(f, as, n, r) { var t = 1 / Math.tan(f / 2); return new Float32Array([t / as, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]); }
  function ortho(s, n, r) { return new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (r - n), 0, 0, 0, -(r + n) / (r - n), 1]); }
  function norm(v) { var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function look(e, c) { var z = norm([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = norm(cross([0, 1, 0], z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ss(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function mix(a, b, k) { return a + (b - a) * k; }
  function tab(t, x) { if (x <= t[0][0]) return t[0][1]; for (var i = 1; i < t.length; i++) if (x <= t[i][0]) return mix(t[i - 1][1], t[i][1], (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0])); return t[t.length - 1][1]; }
  function lin(h) { var o = [], i; for (i = 0; i < 3; i++) { var c = parseInt(h.substr(1 + i * 2, 2), 16) / 255; o.push(c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4)); } return o; }
  function rng(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

  /* ---------- hoofd: uitpakken en één keer verfijnen (Catmull-Clark) ---------- */
  function decode() {
    var b = atob(window.COTE_HOOFD), n = b.length, u = new Uint8Array(n), i;
    for (i = 0; i < n; i++) u[i] = b.charCodeAt(i);
    var d = new DataView(u.buffer), nv = d.getUint16(0, true), nq = d.getUint16(2, true), o = 4;
    var P = new Float32Array(nv * 4), Q = new Array(nq);
    for (i = 0; i < nv; i++) {
      P[i * 4] = d.getInt16(o, true) / 32767 * 2; P[i * 4 + 1] = d.getInt16(o + 2, true) / 32767 * 2 + 6.4; P[i * 4 + 2] = d.getInt16(o + 4, true) / 32767 * 2 + .4; o += 6;
    }
    for (i = 0; i < nq; i++) { var q = [d.getUint16(o, true), d.getUint16(o + 2, true), d.getUint16(o + 4, true), d.getUint16(o + 6, true)]; if (q[3] === q[2]) q.pop(); Q[i] = q; o += 8; }
    for (i = 0; i < nv; i++) P[i * 4 + 3] = u[o + i] / 255;
    return subdiv(P, Q);
  }
  function subdiv(P, Q) {
    var nv = P.length / 4, map = new Map(), E = [], i, j, k, q, FP = [];
    function edge(a, b, f) { var key = a < b ? a * 65536 + b : b * 65536 + a, e = map.get(key); if (e === undefined) { e = E.length; map.set(key, e); E.push([a, b, f, -1]); } else E[e][3] = f; return e; }
    var QE = Q.map(function (q, f) { return q.map(function (a, i) { return edge(a, q[(i + 1) % q.length], f); }); });
    for (i = 0; i < Q.length; i++) { q = Q[i]; var c = [0, 0, 0, 0]; for (j = 0; j < q.length; j++) for (k = 0; k < 4; k++) c[k] += P[q[j] * 4 + k] / q.length; FP.push(c); }
    var fs = new Float32Array(nv * 4), es = new Float32Array(nv * 4), bs = new Float32Array(nv * 4), fn = new Uint8Array(nv), en = new Uint8Array(nv), bn = new Uint8Array(nv);
    for (i = 0; i < Q.length; i++) for (j = 0; j < Q[i].length; j++) { var v = Q[i][j]; fn[v]++; for (k = 0; k < 4; k++) fs[v * 4 + k] += FP[i][k]; }
    var out = new Float32Array((nv + E.length + Q.length) * 4);
    for (i = 0; i < E.length; i++) {
      var e = E[i], a = e[0], b = e[1], bd = e[3] < 0;
      en[a]++; en[b]++; if (bd) { bn[a]++; bn[b]++; }
      for (k = 0; k < 4; k++) {
        var m = (P[a * 4 + k] + P[b * 4 + k]) / 2;
        es[a * 4 + k] += m; es[b * 4 + k] += m;
        if (bd) { bs[a * 4 + k] += P[b * 4 + k]; bs[b * 4 + k] += P[a * 4 + k]; }
        out[(nv + i) * 4 + k] = bd ? m : m / 2 + (FP[e[2]][k] + FP[e[3]][k]) / 4;
      }
    }
    for (i = 0; i < nv; i++) for (k = 0; k < 4; k++) {
      var p = P[i * 4 + k], n = en[i];
      out[i * 4 + k] = bn[i] ? (bn[i] === 2 ? p * .75 + bs[i * 4 + k] / 8 : p) : n ? (fs[i * 4 + k] / fn[i] + 2 * es[i * 4 + k] / n + (n - 3) * p) / n : p;
    }
    var I = [];
    for (i = 0; i < Q.length; i++) {
      q = Q[i]; var fp = nv + E.length + i; for (k = 0; k < 4; k++) out[fp * 4 + k] = FP[i][k];
      for (j = 0; j < q.length; j++) { var e0 = nv + QE[i][j], e1 = nv + QE[i][(j + q.length - 1) % q.length]; I.push(q[j], e0, fp, q[j], fp, e1); }
    }
    return { P: out, I: I };
  }
  function normals(P, I, st) {
    var n = P.length / st, N = new Float32Array(n * 3), i, k;
    for (i = 0; i < I.length; i += 3) {
      var a = I[i] * st, b = I[i + 1] * st, c = I[i + 2] * st;
      var u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], x = cross(u, v);
      for (k = 0; k < 3; k++) { N[I[i] * 3 + k] += x[k]; N[I[i + 1] * 3 + k] += x[k]; N[I[i + 2] * 3 + k] += x[k]; }
    }
    for (i = 0; i < n; i++) { var w = norm([N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]); N[i * 3] = w[0]; N[i * 3 + 1] = w[1]; N[i * 3 + 2] = w[2]; }
    return N;
  }

  /* ---------- kapmantel ---------- */
  var CY = [5.34, 5.3, 5.2, 5.08, 4.96, 4.82, 4.62, 4.3, 3.8, 3.2, 2.5];
  var CA = [.565, .6, .66, .86, 1.2, 1.5, 1.72, 1.87, 2.0, 2.1, 2.16];
  var CB = [.545, .57, .61, .68, .78, .88, 1.0, 1.13, 1.27, 1.38, 1.44];
  var CZ = [.2, .2, .19, .17, .14, .12, .1, .1, .1, .1, .1];
  function flip(t) { return CY.map(function (y, i) { return [y, t[i]]; }).reverse(); }
  var CAPA = flip(CA), CAPB = flip(CB), CAPZ = flip(CZ);
  function cape() {
    var cols = 96, rows = 44, P = [], I = [], r, c;
    var ya = CY.map(function (y, i) { return [i, y]; }), A = CA.map(function (y, i) { return [i, y]; }), B = CB.map(function (y, i) { return [i, y]; }), Z = CZ.map(function (y, i) { return [i, y]; });
    function sm(t, x) { return (tab(t, x - .35) + tab(t, x) * 2 + tab(t, x + .35)) / 4; }
    for (r = 0; r <= rows; r++) for (c = 0; c <= cols; c++) {
      var u = Math.pow(r / rows, 1.15) * (CY.length - 1), f = c / cols * Math.PI * 2, dn = ss(3.5, 9, u);
      var fold = 1 + dn * (.03 * Math.sin(f * 9 + .6) + .022 * Math.sin(f * 14 + 2.1 + u * .2));
      P.push(Math.sin(f) * sm(A, u) * fold, sm(ya, u) + (r === 0 ? -.02 : 0) + .15 * (1 - Math.cos(f)) / 2 * ss(3.2, 0, u), sm(Z, u) + Math.cos(f) * sm(B, u) * fold, 0);
    }
    for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) { var a = r * (cols + 1) + c, b = a + cols + 1; I.push(a, b, b + 1, a, b + 1, a + 1); }
    return { P: P, I: I };
  }

  /* ---------- afstandsveld rond hoofd en mantel ---------- */
  var GX = 56, GY = 62, GZ = 50, GM = [-2.8, 2.5, -2.3], GS = [5.6, 6.2, 5.0];
  function field(P, N) {
    var n = GX * GY * GZ, near = new Int32Array(n).fill(-1), best = new Float32Array(n).fill(1e9), i, x, y, z, nv = P.length / 3;
    var h = [GS[0] / GX, GS[1] / GY, GS[2] / GZ];
    function at(x, y, z) { return x + GX * (y + GY * z); }
    function tryv(id, v, X, Y, Z) { var a = X - P[v * 3], b = Y - P[v * 3 + 1], c = Z - P[v * 3 + 2], d = a * a + b * b + c * c; if (d < best[id]) { best[id] = d; near[id] = v; } }
    function pos(k, i) { return GM[k] + (i + .5) * h[k]; }
    for (i = 0; i < nv; i++) {
      x = Math.floor((P[i * 3] - GM[0]) / h[0]); y = Math.floor((P[i * 3 + 1] - GM[1]) / h[1]); z = Math.floor((P[i * 3 + 2] - GM[2]) / h[2]);
      if (x >= 0 && y >= 0 && z >= 0 && x < GX && y < GY && z < GZ) tryv(at(x, y, z), i, pos(0, x), pos(1, y), pos(2, z));
    }
    for (var pass = 0; pass < 4; pass++) {
      var f = pass % 2 === 0, s = f ? -1 : 1;
      for (var zz = 0; zz < GZ; zz++) for (var yy = 0; yy < GY; yy++) for (var xx = 0; xx < GX; xx++) {
        x = f ? xx : GX - 1 - xx; y = f ? yy : GY - 1 - yy; z = f ? zz : GZ - 1 - zz;
        var id = at(x, y, z), X = pos(0, x), Y = pos(1, y), Z = pos(2, z), m;
        if (x + s >= 0 && x + s < GX && (m = near[at(x + s, y, z)]) >= 0) tryv(id, m, X, Y, Z);
        if (y + s >= 0 && y + s < GY && (m = near[at(x, y + s, z)]) >= 0) tryv(id, m, X, Y, Z);
        if (z + s >= 0 && z + s < GZ && (m = near[at(x, y, z + s)]) >= 0) tryv(id, m, X, Y, Z);
        if (x - s >= 0 && x - s < GX && (m = near[at(x - s, y, z)]) >= 0) tryv(id, m, X, Y, Z);
      }
    }
    var D = new Float32Array(n);
    for (z = 0; z < GZ; z++) for (y = 0; y < GY; y++) for (x = 0; x < GX; x++) {
      i = at(x, y, z); var v = near[i], a = pos(0, x) - P[v * 3], b = pos(1, y) - P[v * 3 + 1], c = pos(2, z) - P[v * 3 + 2];
      var dp = a * N[v * 3] + b * N[v * 3 + 1] + c * N[v * 3 + 2], l = Math.sqrt(best[i]);
      D[i] = l < .14 ? dp : dp < -.5 * l ? -l : l;
    }
    /* verzachten, zodat het haar niet over neus en oren hobbelt */
    for (pass = 0; pass < 2; pass++) {
      var S = new Float32Array(D);
      for (z = 1; z < GZ - 1; z++) for (y = 1; y < GY - 1; y++) for (x = 1; x < GX - 1; x++) { i = at(x, y, z); D[i] = (S[i] * 2 + S[i - 1] + S[i + 1] + S[i - GX] + S[i + GX] + S[i - GX * GY] + S[i + GX * GY]) / 8; }
    }
    var tex = new Uint8Array(n * 4), NG = new Float32Array(n * 3);
    for (z = 0; z < GZ; z++) for (y = 0; y < GY; y++) for (x = 0; x < GX; x++) {
      i = at(x, y, z);
      var g = norm([(D[at(Math.min(GX - 1, x + 1), y, z)] - D[at(Math.max(0, x - 1), y, z)]) / h[0], (D[at(x, Math.min(GY - 1, y + 1), z)] - D[at(x, Math.max(0, y - 1), z)]) / h[1], (D[at(x, y, Math.min(GZ - 1, z + 1))] - D[at(x, y, Math.max(0, z - 1))]) / h[2]]);
      for (var k = 0; k < 3; k++) { NG[i * 3 + k] = g[k]; tex[i * 4 + k] = Math.round((g[k] * .5 + .5) * 255); }
      tex[i * 4 + 3] = Math.round(clamp((D[i] + .5), 0, 1) * 255);
    }
    var o = [0, 0, 0, 0];
    function sample(p) {
      var fx = clamp((p[0] - GM[0]) / h[0] - .5, 0, GX - 1.001), fy = clamp((p[1] - GM[1]) / h[1] - .5, 0, GY - 1.001), fz = clamp((p[2] - GM[2]) / h[2] - .5, 0, GZ - 1.001);
      var x = fx | 0, y = fy | 0, z = fz | 0; fx -= x; fy -= y; fz -= z;
      o[0] = o[1] = o[2] = o[3] = 0;
      for (var c = 0; c < 8; c++) {
        var a = c & 1, b = c >> 1 & 1, d = c >> 2, w = (a ? fx : 1 - fx) * (b ? fy : 1 - fy) * (d ? fz : 1 - fz), i = at(x + a, y + b, z + d);
        o[0] += NG[i * 3] * w; o[1] += NG[i * 3 + 1] * w; o[2] += NG[i * 3 + 2] * w; o[3] += D[i] * w;
      }
      return o;
    }
    return { tex: tex, sample: sample };
  }

  /* ---------- haarlijn: hoogte (graden) per richting (0 = voorhoofd, 180 = nek) ---------- */
  var LINE = [[0, 35], [14, 36], [30, 35], [45, 29], [58, 19], [68, 6], [76, -7], [82, -6], [88, 6], [96, 15], [108, 13], [120, 0], [134, -19], [155, -33], [180, -36]];
  function hairline(x, y, z) {
    var a = x - C[0], b = y - C[1], c = z - C[2], l = Math.sqrt(a * a + b * b + c * c), az = Math.abs(Math.atan2(a, c)) * 57.2958, el = Math.asin(b / l) * 57.2958;
    return el - tab(LINE, az);
  }

  /* ---------- kapsels ---------- */
  /* cut: laagste punt bij lengte 0 en 1. layer: hoeveel hoger de bovenste lagen eindigen. shell: dikte. tip: + naar binnen, - naar buiten. */
  var CUTS = {
    lang: { cut: [5.35, 3.35], layer: .12, face: .1, shell: [.04, .1], tip: .05, part: "mid" },
    lagen: { cut: [5.2, 3.35], layer: 1.3, face: 1.1, shell: [.06, .2], tip: -.13, part: "side" },
    bob: { cut: [6.02, 5.28], layer: .06, face: -.14, shell: [.06, .19], tip: .13, part: "side", tilt: .16 },
    shag: { cut: [5.62, 4.15], layer: 1.7, face: .9, shell: [.07, .25], tip: -.1, part: "mid", rough: 1 },
    pixie: { short: [.3, .75], shell: [.02, .1], tip: 0, part: "side", rough: 1.6 },
    rond: { ball: [.4, 1.1], shell: [.3, .55], tip: 0, part: "none", rough: .5 }
  };

  function grow(g, st, F, out, o) {
    var p = [g.p[0], g.p[1], g.p[2]], n = g.n, h = g.h, side = g.side, dir, pts = [[p[0], p[1], p[2]]], hang = false, s = 0, ds = .085, i, k, f;
    var frontTop = ss(.35, .95, p[2]) * ss(.25, .6, n[1] + n[2] * .3);
    var shell = mix(st.shell[0], st.shell[1], h) * (1 + (st.vol || 0));
    /* kamrichting op de hoofdhuid */
    var px = st.partX * ss(-.2, .5, p[2]), cr = norm([mix(p[0], side * (Math.abs(p[0] - px) + .16), ss(-.25, .25, p[2])), 0, p[2] - .22]);
    var low = ss(.75, .3, h), comb = [mix(cr[0], side, frontTop * .85) * (1 - .75 * low), -.15 - low, mix(cr[2], -.18, frontTop * .85) * (1 - .75 * low)];
    if (st.part === "none") comb = [n[0], n[1] * .6, n[2]];
    var fr = g.fringe;
    if (fr === 1) comb = [p[0] * .25, -.1, 1];
    if (fr === 2) comb = [side * .75, -.1, .75];
    if (st.short) comb = [mix(cr[0], side * 1.1, frontTop), -.35, mix(cr[2], .4, frontTop)];
    comb = norm(comb);
    k = fr === 1 ? .8 : .42 * (1 - .8 * low); dir = norm([n[0] * k + comb[0], n[1] * k + comb[1], n[2] * k + comb[2]]);
    var endY, max = 9;
    if (fr === 1) { endY = 6.9 + Math.abs(p[0]) * .02 - Math.abs(g.p[0]) * .16; }
    else if (fr === 2) { endY = mix(6.62, 6.1, ss(.0, .42, Math.abs(p[0]))); }
    else if (st.short) { endY = -9; max = mix(.3, 1, ss(.38, .9, h)) * mix(st.short[0], st.short[1], st.len) * mix(1, .95, frontTop) * (.7 + .6 * g.r); }
    else if (st.ball) { endY = -9; max = mix(st.ball[0], st.ball[1], st.len) * mix(.5, 1, ss(-.75, .55, n[1])) * mix(.4, 1, ss(0, 26, hairline(p[0], p[1], p[2]))); }
    else {
      var cut = mix(st.cut[0], st.cut[1], st.len);
      endY = cut + st.layer * Math.pow(h, 1.4) * (.55 + .45 * st.len) + st.face * ss(.2, 1.1, p[2]) * (.5 + .5 * st.len) + (st.tilt || 0) * -(p[2] - .3);
    }
    endY += (g.r - .5) * (.05 + .16 * (st.rough || 0) + .05 * st.layer);
    for (i = 0; i < 90; i++) {
      k = ss(.0, .5 + (fr || st.ball ? 0 : 1.3 * Math.max(0, .34 - g.p[0] * side) * frontTop), s);
      var gx = mix(comb[0], 0, k), gy = mix(comb[1], -1, k), gz = mix(comb[2], 0, k), m = .42;
      if (st.ball) { gx = n[0]; gy = n[1] - .1 * s + .45 * ss(.4, 1, n[2]); gz = n[2]; }
      dir = norm([mix(dir[0], gx, m), mix(dir[1], gy, m), mix(dir[2], gz, m)]);
      var q = [p[0] + dir[0] * ds, p[1] + dir[1] * ds, p[2] + dir[2] * ds];
      if (!st.ball) {
        var want = .012 + (fr ? .06 + (st.vol || 0) * .03 : shell) * ss(0, fr ? .4 : .85, s);
        f = F.sample(q); if (!fr) want *= 1 - .5 * ss(.6, .97, f[1]);
        if (f[3] < want) { var push = want - f[3]; q[0] += f[0] * push; q[1] += f[1] * push; q[2] += f[2] * push; }
        /* haar ligt tegen het hoofd aan tot onder het oor en valt dan vrij */
        else if (q[1] > 5.8 && f[3] < .6) { push = (f[3] - want) * .5 * (st.short ? ss(5.8, 6.05, q[1]) : ss(6.3, 6.85, q[1])) * (1 - .55 * Math.min(1, st.vol || 0)); q[0] -= f[0] * push; q[1] -= f[1] * push; q[2] -= f[2] * push; }
        /* het gezicht vrij houden */
        if (fr !== 1 && !st.short) {
          var open = fr === 2 ? tab([[6.0, .72], [6.45, .66], [6.8, .42], [7.05, .16], [7.3, 0]], q[1]) : tab([[5.3, .46], [5.7, .5], [6.1, .56], [6.6, .61], [6.95, .53], [7.2, .33], [7.42, .1], [7.6, 0]], q[1]);
          var zf = ss(.45, .8, q[2]);
          if (q[0] * side < open) q[0] = mix(q[0], side * open, zf * .55);
          if (q[1] < 7.2 && q[2] > .66 && !fr) q[2] = mix(q[2], .66, .4 * ss(7.2, 6.7, q[1]));
        }
      }
      dir = norm([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
      p = [p[0] + dir[0] * ds, p[1] + dir[1] * ds, p[2] + dir[2] * ds];
      s += ds; pts.push([p[0], p[1], p[2]]);
      if (p[1] < endY || s > max) break;
      /* onder de kin hangt lang haar recht naar beneden: vooraan over de borst, achteraan over de rug */
      if (st.down && !fr && p[1] < 6.12) {
        var y0 = p[1], hx = p[0], hz = p[2], fw = g.fw, off = .03 + shell * .5 + h * .05, xl = fw > 0 ? .4 + .56 * ss(1.15, .3, g.p[2]) : .98, sg = hx < 0 ? -1 : 1;
        var xt = fw > 0 ? sg * mix(xl, Math.abs(hx), .25) : clamp(hx * 1.12, -xl, xl), zt = fw > 0 ? .86 + off : -.66 - off;
        for (var y = y0 - ds; y > endY - ds; y -= ds) {
          var e = ss(y0, 4.95, y), x = mix(hx, xt, e), z = mix(hz, zt, ss(y0, 5.05, y)), A = tab(CAPA, y), B = tab(CAPB, y), Z = tab(CAPZ, y), ra = x / A;
          if (Math.abs(ra) < 1) { var su = B * Math.sqrt(1 - ra * ra); z = fw > 0 ? Math.max(z, Z + su + off) : Math.min(z, Z - su - off); }
          pts.push([x, y, z]); s += ds;
        }
        hang = true; break;
      }
    }
    /* punten naar binnen of naar buiten */
    if (st.tip) {
      for (i = 0; i < pts.length; i++) {
        var a = s - i * ds, w = Math.pow(ss(.75, 0, a), 1.4) * st.tip * (fr ? .3 : 1);
        f = F.sample(pts[i]); pts[i] = [pts[i][0] - f[0] * w, pts[i][1] + Math.abs(w) * .25, pts[i][2] - f[2] * w];
      }
    }
    /* gladstrijken en gelijk verdelen */
    var c, rounds = st.ball || fr ? 2 : 9;
    for (k = 0; k < rounds; k++) for (i = 1; i < pts.length - 1; i++) {
      for (c = 0; c < 3; c++) pts[i][c] = (pts[i - 1][c] + pts[i][c] * 2 + pts[i + 1][c]) / 4;
      if (k > 1 && k < 8 && !st.ball && !(hang && pts[i][1] < 6.1)) { var wn = .012 + shell * ss(0, .85, i * ds); f = F.sample(pts[i]); if (f[3] < wn) for (c = 0; c < 3; c++) pts[i][c] += f[c] * (wn - f[3]); }
    }
    for (i = 0; i < PT; i++) {
      var t = i / (PT - 1) * (pts.length - 1), a0 = Math.min(pts.length - 2, t | 0), u = t - a0; if (pts.length < 2) { a0 = 0; u = 0; }
      for (c = 0; c < 3; c++) out[o + i * 4 + c] = mix(pts[a0][c], pts[Math.min(pts.length - 1, a0 + 1)][c], u);
      out[o + i * 4 + 3] = s;
    }
  }

  /* ---------- shaders ---------- */
  var HEAD = "#version 300 es\nprecision highp float;precision highp sampler3D;precision highp sampler2D;\n";
  var HAIRV = HEAD + [
    "in vec2 aV;in vec3 iP;in vec3 iN;in vec3 iG;in vec3 iW;in vec4 iR;",
    "uniform sampler2D uGd;uniform sampler3D uF;uniform mat4 uVP;uniform vec3 uEye;uniform float uOrtho,uWd,uGrow,uLag,uTime;",
    "uniform vec4 uWave;", /* amp, slagen per dm, krul (0 = golf, 1 = spiraal), pluis */
    "uniform vec3 uCl;uniform float uBall;", /* klit, dikte, lengtevariatie */
    "out vec3 vP,vT,vN;out vec4 vR;out vec3 vC;out vec2 vU;out float vL;flat out float vCl;",
    "const vec3 M=vec3(-2.8,2.5,-2.3),S=vec3(5.6,6.2,5.0);",
    "vec4 gd(float g,float t){float x=t*" + (PT - 1) + ".0;float a=min(floor(x)," + (PT - 2) + ".0);return mix(texelFetch(uGd,ivec2(int(a),int(g)),0),texelFetch(uGd,ivec2(int(a)+1,int(g)),0),x-a);}",
    "float h1(float n){return fract(sin(n*127.1)*43758.5453);}",
    "vec3 bx,by;float len;",
    "vec3 at(float t){",
    "  vec4 a=gd(iG.x,t),b=gd(iG.y,t),c=gd(iG.z,t);len=dot(iW,vec3(a.w,b.w,c.w));",
    "  vec3 a0=gd(iG.x,0.).xyz,d=iW.x*(a.xyz-a0)+iW.y*(b.xyz-gd(iG.y,0.).xyz)+iW.z*(c.xyz-gd(iG.z,0.).xyz);",
    "  vec3 p=iP+d;float s=t*len;",
    "  vec3 cp=a.xyz+(iP-a0)*mix(.35,.12,uWave.z)+(iR.xyz-.5)*.05;",
    "  p=mix(p,cp,uCl.x*smoothstep(mix(.05,.3,uWave.z*uBall),mix(1.8,mix(.7,1.4,uBall),uWave.z),s)*(.55+.45*iR.w));",
    "  p+=iN*(iR.z*uCl.y*smoothstep(0.,.35,s));",
    "  float ph=mix(iP.x*2.2+iP.z*1.4+(h1(iG.x)-.5)*.5,h1(iG.x)*6.283,uWave.z)+(iR.x-.5)*.45;float fr=uWave.y*mix(1.,.8+.4*h1(iG.x+9.),uWave.z);",
    "  float env=smoothstep(mix(.12,.45,uWave.z*uBall),mix(1.1,1.5,uWave.z*uBall),s);float w=s*fr*6.283+ph;",
    "  float am=uWave.x*env*(.75+.5*iR.y);",
    "  p+=am*(bx*cos(w)+by*sin(w)*mix(.35,1.,uWave.z));",
    "  p+=(bx*sin(s*7.+iR.x*40.)+by*cos(s*6.+iR.y*40.))*(.006+.045*uWave.w)*smoothstep(0.,.8,s)*(.4+1.6*iR.w*iR.w*iR.w);",
    "  float an=uLag*t*t*min(len,3.)*.35;float cs=cos(an),sn=sin(an);p.xz=vec2(cs*p.x+sn*p.z,cs*p.z-sn*p.x);",
    "  vec4 f=texture(uF,(p-M)/S);float mn=.02+.07*iR.z*smoothstep(0.,.3,s);float sd=f.w-.5;if(sd<mn)p+=normalize(f.xyz*2.-1.)*(mn-sd);f=texture(uF,(p-M)/S);sd=f.w-.5;if(sd<mn)p+=normalize(f.xyz*2.-1.)*(mn-sd);",
    "  return p;}",
    "void main(){",
    "  vec3 gn=normalize(gd(iG.x,0.).xyz-vec3(0.,6.72,.38));bx=normalize(cross(gn,vec3(.13,1.,.21)));by=normalize(cross(bx,vec3(0.,-1.,0.)+gn*.35));",
    "  float lv=1.-uCl.z*iR.x*iR.x;float t=aV.y*uGrow*lv;",
    "  vec3 p=at(t),q=at(min(t+.02,1.02));if(aV.y>.985)q=p+(p-at(t-.02));",
    "  vec3 T=normalize(q-p+vec3(0.,-1e-5,0.));vec3 V=uOrtho>.5?uEye:normalize(uEye-p);",
    "  float w=uWd*(.7+.6*iR.y)*mix(1.,.62,smoothstep(.75,1.,aV.y))*smoothstep(-.012,.07,aV.y);",
    "  vec3 X=normalize(cross(T,V));vec3 e=p+X*aV.x*w;",
    "  vec4 f=texture(uF,(p-M)/S);vN=normalize(normalize(f.xyz*2.-1.)+iN*.2+X*aV.x*.12);",
    "  vP=e;vT=T;vR=iR;vU=aV;vC=iP;vL=t*len;vCl=iG.x;gl_Position=uVP*vec4(e,1.);}"
  ].join("\n");
  var SHADE = [
    "uniform mat4 uLVP;uniform sampler2D uSh;uniform vec3 uL,uEye;uniform float uLR;",
    "float shd(vec3 p,float k,float bias){vec4 q=uLVP*vec4(p,1.);vec3 c=q.xyz*.5+.5;float a=6.283*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);float r=0.;",
    " for(int i=0;i<6;i++){float g=a+float(i)*2.4;vec2 o=vec2(cos(g),sin(g))*sqrt((float(i)+.5)/6.)*.0065;float d=texture(uSh,c.xy+o).r;r+=exp(-k*max(0.,(c.z-d)*uLR-bias));}return r/6.;}",
    "vec3 cv(vec3 c){return c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);}",
    "vec3 tone(vec3 c){float m=max(c.r,max(c.g,c.b))+1e-4;float t=cv(vec3(m)).x;vec3 a=c*(t/m),b=cv(c);return pow(clamp(mix(b,a,.4),0.,1.),vec3(1./2.2));}"
  ].join("\n");
  var HAIRF = HEAD + SHADE + [
    "in vec3 vP,vT,vN;in vec4 vR;in vec3 vC;in vec2 vU;in float vL;flat in float vCl;out vec4 o;",
    "uniform vec3 uA,uB;uniform vec4 uTk;uniform vec4 uZn;uniform vec2 uRt;uniform float uGrow;",
    /* uTk: techniek, begin, sterkte, - | uZn: voor, zij, achter | uRt: donkere wortel, lengte */
    "float h1(float n){return fract(sin(n*91.7)*47453.5453);}",
    "void main(){",
    "  float K=5.,x=(vU.x*.5+.5)*K,id=floor(x);float f=abs(fract(x)-.5)*2.;float fw=fwidth(x);",
    "  float al=mix(smoothstep(1.02,.62-.0*vU.y,f),.9,smoothstep(.35,.9,fw));float en=1.-.34*h1(id*1.7+vR.x*77.)*(.3+.7*h1(id+vR.y*31.));al*=1.-smoothstep(en-.07,en,vU.y);",
    "  if(al<.12)discard;",
    "  float r=h1(id*3.1+vR.x*311.),r2=h1(vCl*1.7+floor(vR.y*3.));",
    "  float t=vU.y*uGrow;float ta=min(t,vL/uTk.w);",
    /* zones */
    "  float az=abs(atan(vC.x,vC.z-.3));float zf=smoothstep(1.35,.95,az),zb=smoothstep(1.75,2.15,az),zs=clamp(1.-zf-zb,0.,1.);",
    "  float z=clamp(zf*uZn.x+zs*uZn.y+zb*uZn.z,0.,1.);",
    "  float k=0.,st=uTk.y;",
    "  if(uTk.x<.5)k=0.;",
    "  else if(uTk.x<1.5){float j=(r2-.5)*.42+(vR.w-.5)*.12+(r-.5)*.16;k=smoothstep(st+j-.14,st+j+.46,ta)*(.35+.65*smoothstep(.25,.6,h1(vCl*5.3+floor(vR.w*4.))+.35*smoothstep(.5,1.,ta)));}", /* balayage */
    "  else if(uTk.x<2.5){k=smoothstep(st+(r-.5)*.06-.1,st+(r-.5)*.06+.14,ta);}", /* ombré */
    "  else if(uTk.x<3.5){float sa=atan(vC.x,vC.z-.3)*7.5+vC.y*1.3,sf=abs(fract(sa)-.5)*2.;float sel=h1(floor(sa)*3.7+floor(vC.y*2.6)*1.9);k=max(smoothstep(.95,.55,sf+(r-.5)*.5)*step(.34,sel),step(.9,h1(vR.w*9.+vCl)))*smoothstep(.0,.08,t)*.85;}", /* highlights */
    "  else {float m=smoothstep(.62,.5,az)*smoothstep(6.75,6.95,vC.y);k=m*smoothstep(0.,.08,t);}", /* rond het gezicht */
    "  k*=uTk.z*(uTk.x>3.5?1.:z);",
    "  vec3 base=mix(sqrt(uA),sqrt(uB),clamp(k,0.,1.));base*=base;",
    "  base=mix(base,uA*.1+vec3(.004,.002,.001),uRt.x*(1.-smoothstep(.3*uRt.y,uRt.y*(.85+.3*r),vL)));",
    "  base*=(.72+.56*r)*(.86+.28*r2);",
    "  vec3 V=normalize(uEye-vP),T=normalize(vT),N=normalize(vN),L=uL;",
    "  float tl=dot(T,L),sl=sqrt(max(0.,1.-tl*tl));float wr=clamp(dot(N,L)*.62+.38,0.,1.);",
    "  float sh=shd(vP,3.4,.035);float ao=mix(.5,1.,vR.z)*mix(.55,1.,smoothstep(0.,.5,vL));",
    "  float dif=sl*wr;",
    "  vec3 H=normalize(L+V);float j=(r-.5)*.3;vec3 T1=normalize(T+N*(-.09+j)),T2=normalize(T+N*(.11+j));",
    "  float a1=dot(T1,H),a2=dot(T2,H);float s1=pow(max(0.,1.-a1*a1),70.),s2=pow(max(0.,1.-a2*a2),11.);",
    "  float lum=dot(base,vec3(.3,.6,.1));base=mix(vec3(lum),base,mix(.7,.84,smoothstep(.05,.25,lum)))*mix(.78,.42,smoothstep(.012,.14,lum));",
    "  vec3 key=vec3(3.1,2.95,2.75),c=base*dif*key*sh*.56;",
    "  c+=(vec3(.034,.027,.021)+base*.35)*s1*wr*sh*2.6+(base*.8+.003)*s2*wr*sh*1.2;",
    /* tegenlicht en omgeving */
    "  vec3 L2=normalize(cross(vec3(0.,1.,0.),V)*-.75+vec3(0.,.45,0.)-V*.55);vec3 H2=normalize(L2+V);float b2=dot(T1,H2);",
    "  c+=(base*.9+.012)*pow(max(0.,1.-b2*b2),16.)*clamp(dot(N,L2)*.7+.3,0.,1.)*.9*ao;",
    "  c+=base*mix(vec3(.30,.27,.25),vec3(.62,.66,.74),N.y*.5+.5)*ao*.95;",
    "  o=vec4(tone(c),al);}"
  ].join("\n");
  var SKINV = HEAD + "in vec4 aP;in vec3 aN;in vec2 aM;uniform mat4 uVP;uniform float uEar;out vec3 vP,vN;out vec2 vM;out float vLip;void main(){vP=aP.xyz;float el=mix(.695,.74,smoothstep(6.,6.4,vP.y));if(aM.x<.5&&abs(vP.x)>el&&vP.y<6.98&&vP.y>5.98)vP.x=sign(vP.x)*(el+(abs(vP.x)-el)*uEar);vN=aN;vM=aM;vLip=aP.w;gl_Position=uVP*vec4(vP,1.);}";
  var SKINF = HEAD + SHADE + [
    "in vec3 vP,vN;in vec2 vM;in float vLip;out vec4 o;uniform vec3 uSkin,uA,uCape;uniform float uBald;",
    "float n3(vec3 p){return fract(sin(dot(floor(p),vec3(12.98,78.23,37.71)))*43758.5453);}",
    "void main(){if(vM.x<.5&&vP.y<5.4-.14*vP.z)discard;vec3 N=normalize(vN),V=normalize(uEye-vP),L=uL;if(dot(N,V)<0.)N=-N;",
    "  float sh=shd(vP,vM.x>.5?4.5:3.,.05);float nl=dot(N,L);vec3 key=vec3(2.5,2.36,2.2),c;",
    "  vec3 H=normalize(L+V);float nh=max(0.,dot(N,H)),nv=max(0.,dot(N,V));",
    "  vec3 amb=mix(vec3(.30,.27,.25),vec3(.62,.66,.74),N.y*.5+.5);",
    "  if(vM.x>.5){",
    "    vec3 b=uCape*(.92+.08*sin(vP.y*160.)*sin((vP.x+vP.z)*160.));c=b*max(0.,nl*.85+.15)*key*sh*.6+b*amb*.9+vec3(.03,.04,.05)*pow(1.-nv,3.)+.02*pow(nh,14.)*sh;",
    "  }else{",
    "    float hl=vM.y;float g=n3(vP*90.);",
    "    vec3 b=uSkin*(1.+.03*(n3(vP*140.)-.5));",
    "    float ck=exp(-14.*(pow(abs(vP.x)-.44,2.)+pow(vP.y-6.28,2.)))*smoothstep(.7,1.,vP.z);b=mix(b,b*vec3(1.08,.78,.74),ck*.42);", /* wangen */
    "    float lid=exp(-60.*(pow((abs(vP.x)-.31)*.62,2.)+pow(vP.y-6.69,2.)))*step(1.,vP.z);b=mix(b,b*vec3(.78,.62,.6),lid*.5);",
    "    b=mix(b,b*vec3(.86,.47,.47)+vec3(.03,.0,.0),smoothstep(.12,.42,vLip)*.85);",
    "    float sc=smoothstep(-1.5,5.,hl+(g-.5)*4.)*uBald;b=mix(b,b*.5+uA*.12,sc);",
    "    vec3 wr=clamp((vec3(nl)+vec3(.40,.29,.24))/(1.+vec3(.40,.29,.24)),0.,1.);",
    "    vec3 st=mix(vec3(sh),vec3(sqrt(sh),sh,sh),.3);",
    "    c=b*wr*key*st*.6+b*amb*.88;",
    "    float gl=mix(26.,60.,smoothstep(.1,.4,vLip));c+=(.028+.05*pow(1.-nv,4.))*pow(nh,gl)*sh*key*(1.-sc)*(1.+2.*smoothstep(.1,.4,vLip));",
    "    c+=b*vec3(1.1,.8,.7)*pow(1.-nv,3.)*.12;",
    "  }",
    "  o=vec4(tone(c),1.);}"
  ].join("\n");
  var LASHV = HEAD + "in vec3 aP;uniform mat4 uVP;void main(){gl_Position=uVP*vec4(aP,1.);gl_Position.z-=.0006*gl_Position.w;}";
  var LASHF = HEAD + "uniform vec4 uC;out vec4 o;void main(){o=uC;}";
  var BGV = HEAD + "out vec2 u;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);u=p*.5+.5;gl_Position=vec4(p,1.,1.);}";
  var BGF = HEAD + "in vec2 u;out vec4 o;uniform vec3 uTop,uBot;void main(){float d=length((u-vec2(.5,.62))*vec2(1.,.9));vec3 c=mix(uTop,uBot,smoothstep(.1,.85,d));o=vec4(c+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)-.5)/255.,1.);}";
  var DEPF = HEAD + "void main(){}";

  window.Kapsel3D = function (cv, opt) {
    opt = opt || {};
    var gl = cv.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
    if (!gl) return null;
    var small = opt.small, NS = opt.strands || (small ? 9000 : 15000), i, k;

    function prog(v, f, attrs) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (s) { var x = gl.createShader(s[0]); gl.shaderSource(x, s[1]); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); });
      attrs.forEach(function (a, i) { gl.bindAttribLocation(p, i, a); });
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
      return { p: p, u: u };
    }
    var HA = ["aV", "iP", "iN", "iG", "iW", "iR"];
    var pHair, pHairD, pSkin, pSkinD, pLash, pBg;
    try {
      pHair = prog(HAIRV, HAIRF, HA); pHairD = prog(HAIRV, DEPF, HA); pSkin = prog(SKINV, SKINF, ["aP", "aN", "aM"]); pSkinD = prog(SKINV, DEPF, ["aP", "aN", "aM"]); pLash = prog(LASHV, LASHF, ["aP"]); pBg = prog(BGV, BGF, []);
    } catch (e) { if (window.console) console.error(e); return null; }

    function buf(data, type) { var b = gl.createBuffer(); gl.bindBuffer(type || gl.ARRAY_BUFFER, b); gl.bufferData(type || gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }
    function attr(i, n, b, div) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); if (div) gl.vertexAttribDivisor(i, 1); }

    /* hoofd + mantel in één net */
    var M = decode(), HN = normals(M.P, M.I, 4), nh = M.P.length / 4, K = cape(), nk = K.P.length / 4;
    var KN = normals(K.P, K.I, 4), c0 = 97;
    for (i = 0; i < nk; i += c0) for (k = 0; k < 3; k++) { var av = KN[i * 3 + k] + KN[(i + c0 - 1) * 3 + k]; KN[i * 3 + k] = KN[(i + c0 - 1) * 3 + k] = av / 2; }
    var AP = new Float32Array((nh + nk) * 4), AN = new Float32Array((nh + nk) * 3), AM = new Float32Array((nh + nk) * 2), AI = new Uint32Array(M.I.length + K.I.length);
    AP.set(M.P); AP.set(K.P, nh * 4); AN.set(HN); AN.set(KN, nh * 3); AI.set(M.I);
    for (i = 0; i < K.I.length; i++) AI[M.I.length + i] = K.I[i] + nh;
    var HL = new Float32Array(nh);
    for (i = 0; i < nh; i++) { HL[i] = hairline(M.P[i * 4], M.P[i * 4 + 1], M.P[i * 4 + 2]); AM[i * 2 + 1] = HL[i]; }
    for (i = nh; i < nh + nk; i++) AM[i * 2] = 1;
    var vaoS = gl.createVertexArray(); gl.bindVertexArray(vaoS);
    attr(0, 4, buf(AP)); attr(1, 3, buf(AN)); attr(2, 2, buf(AM)); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf(AI, gl.ELEMENT_ARRAY_BUFFER)); var nIdx = AI.length;
    gl.bindVertexArray(null);

    /* afstandsveld: hoofd zonder de onderkant van de hals, plus mantel */
    var FP = [], FN = [];
    /* oren tellen als vlak, anders blijft het haar eraan haken */
    for (i = 0; i < nh; i++) if (M.P[i * 4 + 1] > (Math.abs(M.P[i * 4]) > .56 ? 5.75 : 5.25)) {
      var ex = M.P[i * 4], ey = M.P[i * 4 + 1], el = mix(.69, .735, ss(6, 6.4, ey)), ear = ey < 6.98 && ey > 5.98 && Math.abs(ex) > el;
      FP.push(ear ? (ex < 0 ? -el : el) : ex, ey, M.P[i * 4 + 2]);
      if (ear) FN.push(ex < 0 ? -1 : 1, 0, 0); else FN.push(HN[i * 3], HN[i * 3 + 1], HN[i * 3 + 2]);
    }
    for (i = c0; i < nk; i++) { FP.push(K.P[i * 4], K.P[i * 4 + 1], K.P[i * 4 + 2]); FN.push(KN[i * 3], KN[i * 3 + 1], KN[i * 3 + 2]); }
    var F = field(new Float32Array(FP), new Float32Array(FN));
    var tF = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, tF);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, GX, GY, GZ, 0, gl.RGBA, gl.UNSIGNED_BYTE, F.tex);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]].forEach(function (a) { gl.texParameteri(gl.TEXTURE_3D, a[0], a[1]); });

    /* wortels op de hoofdhuid */
    var R = rng(11), tri = [], cum = [], tot = 0;
    for (i = 0; i < M.I.length; i += 3) {
      var a = M.I[i], b = M.I[i + 1], c = M.I[i + 2]; if (HL[a] < -2 && HL[b] < -2 && HL[c] < -2) continue;
      var x = cross([M.P[b * 4] - M.P[a * 4], M.P[b * 4 + 1] - M.P[a * 4 + 1], M.P[b * 4 + 2] - M.P[a * 4 + 2]], [M.P[c * 4] - M.P[a * 4], M.P[c * 4 + 1] - M.P[a * 4 + 1], M.P[c * 4 + 2] - M.P[a * 4 + 2]]);
      tot += Math.sqrt(dot(x, x)) / 2; tri.push(i); cum.push(tot);
    }
    function pick() {
      for (;;) {
        var r = R() * tot, lo = 0, hi = cum.length - 1; while (lo < hi) { var m = lo + hi >> 1; if (cum[m] < r) lo = m + 1; else hi = m; }
        var t = tri[lo], u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
        var a = M.I[t], b = M.I[t + 1], c = M.I[t + 2], w = 1 - u - v, hl = HL[a] * w + HL[b] * u + HL[c] * v;
        if (hl < 0 || (hl < 4 && R() > hl / 4 + .25)) continue;
        var p = [0, 1, 2].map(function (k) { return M.P[a * 4 + k] * w + M.P[b * 4 + k] * u + M.P[c * 4 + k] * v; });
        var n = norm([0, 1, 2].map(function (k) { return HN[a * 3 + k] * w + HN[b * 3 + k] * u + HN[c * 3 + k] * v; }));
        return { p: p, n: n };
      }
    }
    var cand = []; for (i = 0; i < 3200; i++) cand.push(pick());
    var guides = [], far = new Float32Array(cand.length).fill(1e9), nx = 0;
    for (i = 0; i < G; i++) {
      var g = cand[nx]; g.r = R(); g.h = clamp((g.p[1] - 5.95) / 1.75, 0, 1); guides.push(g); var bd = -1;
      for (k = 0; k < cand.length; k++) { var q = cand[k].p, d = (q[0] - g.p[0]) * (q[0] - g.p[0]) + (q[1] - g.p[1]) * (q[1] - g.p[1]) + (q[2] - g.p[2]) * (q[2] - g.p[2]); if (d < far[k]) far[k] = d; if (far[k] > bd) { bd = far[k]; nx = k; } }
    }
    var iP = new Float32Array(NS * 3), iN = new Float32Array(NS * 3), iG = new Float32Array(NS * 3), iW = new Float32Array(NS * 3), iR = new Float32Array(NS * 4), near = new Uint16Array(NS * 14);
    for (i = 0; i < NS; i++) {
      var s = pick(), dd = [];
      for (k = 0; k < 3; k++) { iP[i * 3 + k] = s.p[k]; iN[i * 3 + k] = s.n[k]; } for (k = 0; k < 4; k++) iR[i * 4 + k] = R();
      for (k = 0; k < G; k++) { var gp = guides[k].p, e = (gp[0] - s.p[0]) * (gp[0] - s.p[0]) + (gp[1] - s.p[1]) * (gp[1] - s.p[1]) + (gp[2] - s.p[2]) * (gp[2] - s.p[2]); if (dd.length < 14 || e < dd[13][0]) { var j = dd.length; while (j > 0 && dd[j - 1][0] > e) j--; dd.splice(j, 0, [e, k]); if (dd.length > 14) dd.pop(); } }
      for (k = 0; k < 14; k++) near[i * 14 + k] = dd[k][1];
    }
    var strip = []; for (i = 0; i <= SEG; i++) strip.push(-1, i / SEG, 1, i / SEG);
    var vaoH = gl.createVertexArray(); gl.bindVertexArray(vaoH);
    attr(0, 2, buf(new Float32Array(strip))); attr(1, 3, buf(iP), 1); attr(2, 3, buf(iN), 1); var bG = buf(iG); attr(3, 3, bG, 1); var bW = buf(iW); attr(4, 3, bW, 1); attr(5, 4, buf(iR), 1); gl.bindVertexArray(null);

    /* wenkbrauwen en wimpers, als fijne haartjes op het gezicht */
    function faceZ(x, y) {
      var best = -9;
      for (var i = 0; i < M.I.length; i += 3) {
        var a = M.I[i] * 4, b = M.I[i + 1] * 4, c = M.I[i + 2] * 4, P = M.P;
        if (P[a + 2] < .55 || Math.abs(P[a] - x) > .25 || Math.abs(P[a + 1] - y) > .25) continue;
        var dt = (P[b + 1] - P[c + 1]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 1] - P[c + 1]); if (Math.abs(dt) < 1e-9) continue;
        var u = ((P[b + 1] - P[c + 1]) * (x - P[c]) + (P[c] - P[b]) * (y - P[c + 1])) / dt, v = ((P[c + 1] - P[a + 1]) * (x - P[c]) + (P[a] - P[c]) * (y - P[c + 1])) / dt;
        if (u >= -.001 && v >= -.001 && u + v <= 1.001) best = Math.max(best, u * P[a + 2] + v * P[b + 2] + (1 - u - v) * P[c + 2]);
      }
      return best;
    }
    var brow = [], lash = [];
    function hairTri(arr, a, b, w) { var d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), x = norm(cross(d, [0, 0, 1])); arr.push(a[0] - x[0] * w, a[1] - x[1] * w, a[2], a[0] + x[0] * w, a[1] + x[1] * w, a[2], b[0], b[1], b[2]); }
    [-1, 1].forEach(function (sd) {
      for (var i = 0; i < 260; i++) {
        var t = R(), x = mix(.1, .53, t), mid = tab([[0, 6.865], [.35, 6.915], [.62, 6.935], [.82, 6.905], [1, 6.845]], t), th = tab([[0, .032], [.3, .036], [.7, .024], [1, .006]], t), y = mid + (R() - .5) * 2 * th;
        var an = mix(1.15, -.25, Math.pow(t, .6)) + (R() - .5) * .3 - (y - mid) * 9, l = .065 + R() * .035, x2 = x + Math.cos(an) * l, y2 = y + Math.sin(an) * l * .75;
        hairTri(brow, [x * sd, y, faceZ(x, y) + .004], [x2 * sd, y2, faceZ(x2, y2) + .006], .0021);
      }
      for (i = 0; i < 64; i++) {
        t = i / 63; x = mix(.165, .452, t); y = tab([[0, 6.618], [.2, 6.597], [.5, 6.585], [.8, 6.597], [1, 6.622]], t);
        var out = mix(-.25, .55, t), ln = (.045 + .05 * t) * (.8 + .4 * R()), z = faceZ(x, y);
        var m = [x + out * ln * .5, y - ln * .5, z + ln * .42], e = [x + out * ln, y - ln * .62, z + ln * .95];
        hairTri(lash, [x * sd, y, z + .002], [m[0] * sd, m[1], m[2]], .0026); hairTri(lash, [mix(x, m[0], .8) * sd, mix(y, m[1], .8), mix(z, m[2], .8)], [e[0] * sd, e[1], e[2]], .0018);
      }
    });
    var vaoL = gl.createVertexArray(); gl.bindVertexArray(vaoL); attr(0, 3, buf(new Float32Array(brow.concat(lash)))); gl.bindVertexArray(null); var nBrow = brow.length / 3, nLash = lash.length / 3;

    /* gidstextuur */
    var cur = new Float32Array(PT * G * 4), from = null, to = null, tG = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tG); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, PT, G);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    function upG() { gl.bindTexture(gl.TEXTURE_2D, tG); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, PT, G, gl.RGBA, gl.FLOAT, cur); }

    /* schaduwkaart */
    var SR = small ? 768 : 1280, tS = gl.createTexture(), fS = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, tS); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SR, SR);
    [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (a) { gl.texParameteri(gl.TEXTURE_2D, a[0], a[1]); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, fS); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tS, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    /* ---------- toestand ---------- */
    var S = { cut: "lagen", len: .5, tex: 0, fringe: 0, part: "", a: "#3a241b", b: "#c98f4e", tech: 0, start: .45, strength: .7, zone: [1, 1, 1], root: 0, skin: "#cfa58d" };
    var view = { yaw: -.5, pitch: .06, tYaw: -.5, vel: 0, lag: 0, zoom: 1 };
    var A = { a: lin(S.a), b: lin(S.b), skin: lin(S.skin), tech: 0, start: .45, strength: 0, zone: [1, 1, 1], root: 0, wave: [0, 1.4, 0, 0], cl: [.3, .06, .1], cam: [6.3, 3.6], ear: 1 };
    var T = JSON.parse(JSON.stringify(A)), growK = 1, growT = 1, morph = 1, pending = null;

    function shape(key) {
      var st = Object.assign({}, CUTS[S.cut]); st.len = S.len;
      st.part = st.part === "none" ? "none" : (S.part || st.part); st.partX = st.part === "side" && S.fringe !== 2 ? .26 : .0;
      st.vol = [0, .55, 1.2][S.tex]; st.down = !st.ball && !st.short && mix(st.cut[0], st.cut[1], st.len) < 5.2;
      for (var i = 0; i < G; i++) {
        var g = guides[i], px = st.partX * ss(-.2, .5, g.p[2]); g.side = g.p[0] >= px ? 1 : -1; g.fw = st.down ? (g.p[2] > .32 ? 1 : -1) : 0;
        var ax = Math.abs(g.p[0]); g.fringe = 0;
        if (S.fringe === 1 && !st.ball && g.p[2] > .74 + ax * .22 && ax < .64) g.fringe = 1;
        if (S.fringe === 2 && !st.ball && g.p[2] > .98 + ax * .12 && ax < .42) g.fringe = 2;
      }
      var out = new Float32Array(cur.length);
      for (i = 0; i < G; i++) grow(guides[i], st, F, out, i * PT * 4);
      var tx = S.tex; T.ear = st.short || st.ball ? 1 : .2;
      var W = st.ball ? [[.03, 1.6, 0, .45], [.05, 2.6, 1, .6], [.06, 3.4, 1, .85]][tx] : st.short ? [[.012, 1.2, 0, .35], [.04, 2.2, .3, .35], [.05, 3.4, 1, .4]][tx] : [[.01, .5, 0, .05], [.085, .58, .12, .08], [.085, 1.25, 1, .1]][tx];
      T.wave = W.slice(); if (st.rough) T.wave[3] += .12 * st.rough;
      T.cl = [tx === 0 ? .28 : tx === 1 ? .5 : st.ball ? .55 : .97, st.ball ? .1 : .05 + .05 * tx, st.ball ? .22 : .06 + .25 * (st.rough || 0) + .05 * st.layer || .1];
      var low = st.ball ? 5.9 : st.short ? 6.1 : mix(st.cut[0], st.cut[1], S.len), top = 7.95 + (st.ball ? S.len * .9 : 0) + .12 * tx;
      low = Math.min(low - .12, 5.55); T.cam = [(top + low) / 2, Math.max(2.75, top - low)];
      return out;
    }
    /* gidsen die een andere kant op vallen, niet mengen: anders hangt een lok halverwege door het gezicht */
    function apart(a, b) { var A = (a * PT + PT - 1) * 4, B = (b * PT + PT - 1) * 4, m = (PT >> 1) * 4 - (PT - 1) * 4, d = 0, e = 0, k; for (k = 0; k < 3; k++) { d += Math.pow(cur[A + k] - cur[B + k], 2); e += Math.pow(cur[A + m + k] - cur[B + m + k], 2); } return d > .3 || e > .16; }
    function assign() {
      for (var i = 0; i < NS; i++) {
        var sx = iP[i * 3], sy = iP[i * 3 + 1], sz = iP[i * 3 + 2], st = CUTS[S.cut], none = st.part === "none", px = (none || S.fringe === 2 ? 0 : (S.part || st.part) === "side" ? .26 : 0) * ss(-.2, .5, sz), sd = sx >= px ? 1 : -1;
        var f0 = guides[near[i * 14]].fringe, w0 = guides[near[i * 14]].fw, c = 0, w = [0, 0, 0], id = [near[i * 14], near[i * 14], near[i * 14]], sum = 0;
        /* pony alleen met pony, links van de scheiding alleen met links */
        function ok(g) { return none || ((g.side === sd || sz < -.05) && g.fringe === f0 && g.fw === w0); }
        function dist(g) { return (g.p[0] - sx) * (g.p[0] - sx) + (g.p[1] - sy) * (g.p[1] - sy) + (g.p[2] - sz) * (g.p[2] - sz); }
        for (var k = 0; k < 14 && c < 3; k++) { var g = guides[near[i * 14 + k]]; if (!ok(g) || (c && apart(id[0], near[i * 14 + k]))) continue; id[c] = near[i * 14 + k]; w[c] = 1 / (.004 + dist(g)); sum += w[c]; c++; }
        if (!c) { var bb = 1e9; for (k = 0; k < G; k++) if (ok(guides[k])) { var dq = dist(guides[k]); if (dq < bb) { bb = dq; id = [k, k, k]; } } w[0] = sum = 1; }
        for (k = 0; k < 3; k++) { iG[i * 3 + k] = id[k]; iW[i * 3 + k] = w[k] / sum; }
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, bG); gl.bufferSubData(gl.ARRAY_BUFFER, 0, iG); gl.bindBuffer(gl.ARRAY_BUFFER, bW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, iW);
    }

    var TECH = { effen: 0, balayage: 1, ombre: 2, highlights: 3, gezicht: 4 };
    function set(p, now) {
      var geo = false, re = false;
      Object.keys(p).forEach(function (k) {
        if (JSON.stringify(S[k]) === JSON.stringify(p[k])) return;
        if (k === "cut" || k === "fringe" || k === "part") re = geo = true;
        if (k === "len" || k === "tex") geo = true;
        S[k] = p[k];
      });
      T.a = lin(S.a); T.b = lin(S.b); T.skin = lin(S.skin); T.start = S.start; T.strength = S.tech === "effen" ? 0 : S.strength; T.zone = S.zone.slice(); T.root = S.root;
      T.tech = TECH[S.tech] || 0; if (T.tech) A.tech = T.tech;
      if (now || geo && !to && !from) { to = shape(); cur.set(to); from = null; assign(); upG(); morph = 1; growK = growT = 1; jump(); }
      else if (re) { pending = true; growT = .16; }
      else if (geo) { if (pending) { ask(); return; } from = new Float32Array(cur); to = shape(); morph = 0; }
      ask();
    }
    function jump() { ["a", "b", "skin", "zone", "wave", "cl", "cam"].forEach(function (k) { A[k] = T[k].slice(); }); A.start = T.start; A.strength = T.strength; A.root = T.root; A.ear = T.ear; A.tech = T.tech || A.tech; }

    /* ---------- tekenen ---------- */
    var idleT = 0, NB = NS, DM = 2, slow = 0, seen = 0, W = 0, H = 0, raf = 0, last = 0, busy = false, visible = true, drag = false, idle = opt.idle !== false, dirty = 0;
    function size() { var d = Math.min(window.devicePixelRatio || 1, DM), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (!w || !h) return false; if (w !== cv.width || h !== cv.height) { cv.width = w; cv.height = h; } W = w; H = h; return true; }

    function draw(yaw, pitch, w, h) {
      var as = w / h, fov = .36, cy = A.cam[0], hh = A.cam[1] * 1.1, need = Math.max(hh, 2.55 / as);
      var dist = need / 2 / Math.tan(fov / 2) / view.zoom, cp = Math.cos(pitch), tz = .28;
      var eye = [Math.sin(-yaw) * cp * dist, cy + Math.sin(pitch) * dist, tz + Math.cos(-yaw) * cp * dist];
      var VP = mul(persp(fov, as, dist - 4, dist + 5), look(eye, [0, cy, tz]));
      var ly = -yaw - .72, L = norm([Math.sin(ly) * .8, .74, Math.cos(ly) * .8]), lr = 9;
      var LVP = mul(ortho(3.1, 0, lr), look([L[0] * 4.5, 5.9 + L[1] * 4.5, .2 + L[2] * 4.5], [0, 5.9, .2]));
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);

      function hair(P, vp, e, or, wd) {
        gl.useProgram(P.p); var u = P.u;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tG); gl.uniform1i(u.uGd, 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, tF); gl.uniform1i(u.uF, 1);
        gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, e); gl.uniform1f(u.uOrtho, or); gl.uniform1f(u.uWd, wd); gl.uniform1f(u.uGrow, growK); gl.uniform1f(u.uLag, view.lag);
        gl.uniform4fv(u.uWave, A.wave); gl.uniform1f(u.uBall, S.cut === "rond" ? 0 : 1); gl.uniform3fv(u.uCl, A.cl);
      }
      /* schaduw */
      gl.bindFramebuffer(gl.FRAMEBUFFER, fS); gl.viewport(0, 0, SR, SR); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(pSkinD.p); gl.uniformMatrix4fv(pSkinD.u.uVP, false, LVP); gl.uniform1f(pSkinD.u.uEar, A.ear); gl.bindVertexArray(vaoS); gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_INT, 0);
      hair(pHairD, LVP, L, 1, .02); gl.bindVertexArray(vaoH); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2 * (SEG + 1), NB);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
      gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
      /* achtergrond */
      gl.depthMask(false); gl.useProgram(pBg.p); gl.uniform3fv(pBg.u.uTop, opt.top || [.965, .925, .862]); gl.uniform3fv(pBg.u.uBot, opt.bottom || [.80, .715, .60]); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);

      function light(P) { var u = P.u; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tS); gl.uniform1i(u.uSh, 2); gl.uniformMatrix4fv(u.uLVP, false, LVP); gl.uniform3fv(u.uL, L); gl.uniform1f(u.uLR, lr); gl.uniform3fv(u.uEye, eye); }
      gl.useProgram(pSkin.p); light(pSkin); gl.uniformMatrix4fv(pSkin.u.uVP, false, VP); gl.uniform3fv(pSkin.u.uSkin, A.skin); gl.uniform1f(pSkin.u.uEar, A.ear); gl.uniform3fv(pSkin.u.uA, A.a); gl.uniform3fv(pSkin.u.uCape, opt.cape || [.007, .019, .037]); gl.uniform1f(pSkin.u.uBald, opt.bald ? 0 : 1);
      gl.bindVertexArray(vaoS); gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_INT, 0);
      /* wenkbrauwen en wimpers */
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.useProgram(pLash.p); gl.uniformMatrix4fv(pLash.u.uVP, false, VP); gl.bindVertexArray(vaoL);
      gl.uniform4f(pLash.u.uC, .1 + Math.sqrt(A.a[0]) * .42, .07 + Math.sqrt(A.a[1]) * .42, .055 + Math.sqrt(A.a[2]) * .42, .74); gl.drawArrays(gl.TRIANGLES, 0, nBrow); gl.uniform4f(pLash.u.uC, .05, .035, .03, .95); gl.drawArrays(gl.TRIANGLES, nBrow, nLash); gl.disable(gl.BLEND);
      /* haar */
      if (!opt.bald) {
        gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
        hair(pHair, VP, eye, 0, .0145 * Math.sqrt(14000 / NB)); light(pHair); var u = pHair.u;
        gl.uniform3fv(u.uA, A.a); gl.uniform3fv(u.uB, A.b); gl.uniform4f(u.uTk, A.tech, A.start, A.strength, S.cut === "pixie" || S.cut === "rond" ? .7 : S.cut === "bob" ? 1.15 : 1.6); gl.uniform4f(u.uZn, A.zone[0], A.zone[1], A.zone[2], 0); gl.uniform2f(u.uRt, A.root ? Math.min(1, A.root * 2) : 0, .2 + A.root * .9);
        gl.bindVertexArray(vaoH); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2 * (SEG + 1), NB); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      }
      gl.bindVertexArray(null);
    }

    function toward(k, f) { var a = A[k], b = T[k], d = 0, i; if (typeof b === "number") { d = Math.abs(b - a); A[k] = d < 1e-4 ? b : a + (b - a) * f; return d; } for (i = 0; i < b.length; i++) { d += Math.abs(b[i] - a[i]); a[i] = Math.abs(b[i] - a[i]) < 1e-4 ? b[i] : a[i] + (b[i] - a[i]) * f; } return d; }
    function frame(now) {
      raf = 0; var gap = now - last, dt = Math.min(.05, gap / 1000 || .016);
      if (last && gap < 400 && ++seen > 4) { slow += (gap - slow) * .12; if (seen > 22 && slow > 34 && NB > NS * .45) { NB = Math.round(NB * .7); DM = Math.max(1, DM * .8); seen = 0; slow = 0; } }
      last = now;
      var f = 1 - Math.exp(-dt * 9), mv = 0;
      ["a", "b", "skin", "zone", "wave", "cl", "cam", "start", "strength", "root", "ear"].forEach(function (k) { mv += toward(k, k === "cam" ? 1 - Math.exp(-dt * 5) : f); });
      if (growK !== growT) { var stp = dt * (growT < growK ? 4.2 : 1.7); growK = Math.abs(growT - growK) < stp ? growT : growK + (growT > growK ? stp : -stp); mv += 1; if (growK === growT && pending) { pending = null; to = shape(); cur.set(to); assign(); upG(); morph = 1; growT = 1; } }
      if (morph < 1) { morph = Math.min(1, morph + dt * 2.6); var e = 1 - Math.pow(1 - morph, 3); for (var i = 0; i < cur.length; i++) cur[i] = from[i] + (to[i] - from[i]) * e; upG(); mv += 1; }
      if (idle && !drag && opt.motion !== false && (idleT += dt) < 16) { view.tYaw = -.45 + Math.sin(now / 3600) * .38; mv += 1; }
      var old = view.yaw; view.yaw += (view.tYaw - view.yaw) * (1 - Math.exp(-dt * (drag ? 22 : 5)));
      var v = clamp((view.yaw - old) / dt, -5, 5); view.vel += (v - view.vel) * .3; view.lag += (view.vel * .16 - view.lag) * (1 - Math.exp(-dt * 7)); mv += Math.abs(view.tYaw - view.yaw) + Math.abs(view.lag) * .5;
      if (size()) draw(view.yaw, view.pitch, W, H);
      if ((mv > .002 || drag || dirty-- > 0) && visible) raf = requestAnimationFrame(frame); else last = 0;
    }
    function ask() { dirty = 2; if (!raf && visible) raf = requestAnimationFrame(frame); }

    /* draaien: horizontaal vegen draait, verticaal scrollt gewoon de pagina */
    var x0 = 0, y0 = 0;
    cv.style.touchAction = "pan-y"; cv.style.cursor = "grab";
    cv.addEventListener("pointerdown", function (e) { drag = true; idle = false; x0 = e.clientX; y0 = e.clientY; view.tYaw = view.yaw; cv.style.cursor = "grabbing"; try { cv.setPointerCapture(e.pointerId); } catch (z) {} ask(); if (opt.onGrab) opt.onGrab(); });
    cv.addEventListener("pointermove", function (e) { if (!drag) return; view.tYaw += (e.clientX - x0) * .011; if (e.pointerType === "mouse") view.pitch = clamp(view.pitch + (e.clientY - y0) * .004, -.2, .5); x0 = e.clientX; y0 = e.clientY; });
    ["pointerup", "pointercancel"].forEach(function (n) { cv.addEventListener(n, function () { drag = false; cv.style.cursor = "grab"; ask(); }); });
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); visible = false; if (opt.onLost) opt.onLost(); });

    return {
      set: set,
      state: S,
      resize: ask,
      pause: function (p) { visible = !p; if (!p) ask(); else if (raf) { cancelAnimationFrame(raf); raf = 0; last = 0; } },
      turn: function (a) { idle = false; var c = view.yaw, d = (a - c) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; view.tYaw = c + d; ask(); },
      yaw: function () { return view.yaw; },
      settle: function () { if (pending) { pending = null; to = shape(); assign(); } if (to) { cur.set(to); upG(); } morph = 1; growK = growT = 1; jump(); view.lag = 0; },
      /* foto van het kapsel voor bij de afspraak */
      shot: function (w, h, yaw, type) { var ow = cv.width, oh = cv.height; cv.width = w; cv.height = h; draw(yaw, .05, w, h); var u = cv.toDataURL(type || "image/jpeg", .86); cv.width = ow; cv.height = oh; ask(); return u; }
    };
  };
})();
