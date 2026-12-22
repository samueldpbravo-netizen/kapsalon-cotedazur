/*
  Kapsel in 3D. Zonder bibliotheek: WebGL2. Elk kapsel is een vast model uit dikke, geboetseerde lokken die hier uit een
  beschrijving worden opgebouwd (geen losse haren, geen gedownloade modellen). De slag buigt het hele model op de videokaart.
  Hoofd: js/hoofd.js (basismodel van MakeHuman, CC0). Eenheid: 1 = 10 cm. Neus wijst naar +z.
*/
(function () {
  "use strict";
  var C = [0, 6.72, .38];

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
    var b = atob(window.COTE_HOOFD), n = b.length, u = new Uint8Array(n), i, j;
    for (i = 0; i < n; i++) u[i] = b.charCodeAt(i);
    var d = new DataView(u.buffer), nv = d.getUint16(0, true), nq = d.getUint16(2, true), o = 4;
    function pts(m, st) { var P = new Float32Array(m * st); for (var i = 0; i < m; i++) { P[i * st] = d.getInt16(o, true) / 32767 * 2; P[i * st + 1] = d.getInt16(o + 2, true) / 32767 * 2 + 6.4; P[i * st + 2] = d.getInt16(o + 4, true) / 32767 * 2 + .4; o += 6; } return P; }
    var P = pts(nv, 4), Q = new Array(nq);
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

  /* ---------- haarmodel: elk kapsel is een vaste vorm uit dikke, geboetseerde lokken ---------- */
  var PT = 30, RAD = Math.PI / 180, SC = null, BD = null, F = null;
  function dir(az, el) { return [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)]; }
  function add(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
  function lerp3(a, b, k) { return [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]; }
  function dist(a, b) { var x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return Math.sqrt(x * x + y * y + z * z); }
  /* tabel: straal van de schedel per richting (oren en gezicht gladgestreken) */
  var SA = 72, SE = 40, BA = 72, BY = 48, Y0 = 2.6, Y1 = 6.9, ZC = .22;
  function tables(field) {
    F = field; var i, j, r, f, p, d;
    SC = new Float32Array(SA * SE);
    for (j = 0; j < SE; j++) for (i = 0; i < SA; i++) {
      d = dir(i / SA * 2 * Math.PI, (-60 + 150 * j / (SE - 1)) * RAD); r = 1.7;
      for (var k = 0; k < 26; k++) { f = F.sample(add(C, d, r)); if (f[3] < .002) break; r -= Math.max(.006, f[3] * .8); }
      SC[j * SA + i] = r;
    }
    /* oren weg: kleinste waarde uit de buurt */
    var S = new Float32Array(SC);
    for (j = 0; j < SE; j++) for (i = 0; i < SA; i++) {
      var az = i / SA * 360; az = az > 180 ? 360 - az : az; var el = -60 + 150 * j / (SE - 1);
      if (az > 66 && az < 128 && el < 14) { r = 9; for (k = -6; k <= 6; k++) r = Math.min(r, S[j * SA + (i + k + SA) % SA]); SC[j * SA + i] = Math.max(r, .69); }
    }
    for (var q = 0; q < 3; q++) { S = new Float32Array(SC); for (j = 0; j < SE; j++) for (i = 0; i < SA; i++) { var u = Math.min(SE - 1, j + 1), v = Math.max(0, j - 1); SC[j * SA + i] = (S[j * SA + i] * 2 + S[j * SA + (i + 1) % SA] + S[j * SA + (i + SA - 1) % SA] + S[u * SA + i] + S[v * SA + i]) / 6; } }
    BD = new Float32Array(BA * BY);
    for (j = 0; j < BY; j++) for (i = 0; i < BA; i++) {
      var y = mix(Y0, Y1, j / (BY - 1)), a = i / BA * 2 * Math.PI; r = 2.5;
      for (k = 0; k < 40; k++) { p = [Math.sin(a) * r, y, ZC + Math.cos(a) * r]; f = F.sample(p); if (f[3] < .004 || r < .1) break; r -= Math.max(.012, f[3] * .7); }
      BD[j * BA + i] = r;
    }
  }
  function bil(T, n, m, x, y) { x = ((x % n) + n) % n; y = clamp(y, 0, m - 1.001); var a = x | 0, b = y | 0, u = x - a, v = y - b, c = (a + 1) % n; return (T[b * n + a] * (1 - u) + T[b * n + c] * u) * (1 - v) + (T[(b + 1) * n + a] * (1 - u) + T[(b + 1) * n + c] * u) * v; }
  function skull(d) { return bil(SC, SA, SE, Math.atan2(d[0], d[2]) / 2 / Math.PI * SA, (Math.asin(clamp(d[1], -1, 1)) / RAD + 60) / 150 * (SE - 1)); }
  function on(d, off) { return add(C, d, skull(d) + off); }
  function body(a, y) { return bil(BD, BA, BY, a / 2 / Math.PI * BA, (y - Y0) / (Y1 - Y0) * (BY - 1)); }
  function hl(d) { var az = Math.abs(Math.atan2(d[0], d[2])) / RAD; return Math.asin(clamp(d[1], -1, 1)) / RAD - tab(LINE, az); }
  function outward(p) { var y = Math.min(p[1], C[1]), k = ss(C[1] - .5, C[1] + .1, p[1]); return norm([p[0], p[1] - mix(p[1], C[1], k), p[2] - mix(ZC, C[2], k)]); }
  /* haarlijn: hoogte (graden) per richting, 0 = voorhoofd, 180 = nek */
  var LINE = [[0, 35], [14, 36], [30, 35], [45, 29], [58, 19], [68, 6], [76, -7], [83, -7], [89, 1], [95, 6], [102, 3], [109, -8], [120, -19], [134, -27], [155, -34], [180, -37]];

  /* gladde lijn door punten, gelijk verdeeld */
  function resample(P, n) {
    var L = [0], i, k, o = []; for (i = 1; i < P.length; i++) L.push(L[i - 1] + dist(P[i], P[i - 1]));
    var len = L[L.length - 1] || 1e-3, j = 0;
    for (i = 0; i < n; i++) { var s = len * i / (n - 1); while (j < P.length - 2 && L[j + 1] < s) j++; k = clamp((s - L[j]) / Math.max(1e-6, L[j + 1] - L[j]), 0, 1); o.push(lerp3(P[j], P[j + 1], k)); }
    o.len = len; return o;
  }
  function smooth(P, n, keep) { for (; n > 0; n--) { var Q = P.map(function (p) { return p; }); for (var i = keep || 1; i < P.length - 1; i++) P[i] = lerp3(Q[i], lerp3(Q[i - 1], Q[i + 1], .5), .5); } return P; }
  function cat(P, n) { /* Catmull-Rom door stuurpunten */
    var o = [], m = P.length - 1, i; for (i = 0; i <= n; i++) { var x = i / n * m, a = Math.min(m - 1, x | 0), t = x - a, p0 = P[Math.max(0, a - 1)], p1 = P[a], p2 = P[a + 1], p3 = P[Math.min(m, a + 2)], q = [0, 0, 0]; for (var c = 0; c < 3; c++) q[c] = .5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t * t * t); o.push(q); } return o;
  }
  /* bocht over de schedel van a via m naar b */
  function arc(a, m, b, off, n) { var o = []; for (var i = 0; i <= n; i++) { var t = i / n, d = norm(add(add([a[0] * (1 - t) * (1 - t), a[1] * (1 - t) * (1 - t), a[2] * (1 - t) * (1 - t)], m, 2 * t * (1 - t)), b, t * t)); o.push(on(d, typeof off === "function" ? off(t, d) : off)); } return o; }
  function midway(a, b) { return norm(add(a, b, 1)); }

  /*
    Een lok: p = punten, w = halve breedte, h = dikte, x = eigenschappen
    x: wave (hoeveel slag), ws (vanaf waar), tip (waar de punt begint), tp (vorm punt), rt (smalle wortel), sq (vlak), kind (0 lok, 1 vlechtje, 2 lock), zone (richting), face (rond gezicht), dark
  */
  function Bouw(seed) { this.L = []; this.R = rng(seed || 7); }
  Bouw.prototype.lok = function (P, w, h, x) {
    var q = resample(P, PT), i, W = [], H = [], N = []; x = x || {};
    for (i = 0; i < PT; i++) { var t = i / (PT - 1); W.push(typeof w === "function" ? w(t, i) : w); H.push(typeof h === "function" ? h(t, i) : h); N.push(x.nrm ? x.nrm(q[i], t) : outward(q[i])); }
    var r = this.R;
    this.L.push({ p: q, w: W, h: H, n: N, len: q.len, wave: x.wave === undefined ? 1 : x.wave, ws: x.ws || 0, tip: x.tip === undefined ? .6 : x.tip, tp: x.tp || 1.6, rt: x.rt || 0, sq: x.sq || 2.6, kind: x.kind || 0, ph: x.ph === undefined ? r() * 6.28 : x.ph, zone: x.zone === undefined ? Math.atan2(q[PT >> 1][0], q[PT >> 1][2] - ZC) : x.zone, face: x.face || 0, r1: r(), r2: r(), dark: x.dark || 0 });
    return this.L[this.L.length - 1];
  };
  /* een rij lokken die samen één gesloten vlak vormen: breedte volgt uit de buren */
  Bouw.prototype.rij = function (G, o) {
    var me = this, n = G.length, Q = G.map(function (g) { return resample(g.p, PT); }), ov = o.ov || 1.3;
    G.forEach(function (g, i) {
      var W = [], j, a = Q[i ? i - 1 : o.ring ? n - 1 : 0], b = Q[i < n - 1 ? i + 1 : o.ring ? 0 : n - 1], k = (i && i < n - 1) || o.ring ? .5 : 1;
      if (g.los) k = .5;
      for (j = 0; j < PT; j++) {
        var q = Q[i][j], m = Math.max(dist(a[j], q), 1e-3), l = Math.max(dist(b[j], q), 1e-3), v = i === 0 && !o.ring ? l : i === n - 1 && !o.ring ? m : Math.min((m + l) / 2, Math.min(m, l) * 1.6);
        W.push(clamp(v * .5 * ov, o.min || .03, o.max || .2));
      }
      for (var s = 0; s < 3; s++) for (j = 1; j < PT - 1; j++) W[j] = (W[j - 1] + 2 * W[j] + W[j + 1]) / 4;
      var x = Object.assign({}, o.x, g.x), th = (o.h || .07) * (.85 + .3 * me.R());
      me.lok(G[i].p, function (t, j) { return W[j]; }, function (t) { return th * mix(o.h0 === undefined ? .45 : o.h0, 1, ss(0, .3, t)); }, x);
    });
  };

  /* ---------- los haar vanaf een scheiding ---------- */
  function los(B, o) {
    var R = B.R, face = (o.face || 60) * RAD, px = o.part || 0, bk = o.pb || 108, bf = o.pf || 50, layers = o.lagen || [[18, .035, .1], [18, .085, .09]];
    var V = Object.assign({ top: .1, side: .1, end: .05 }, o.vol), split = (o.split || 98) * RAD, tip = o.tip || {};
    function P(t, s) { var b = mix(bf, bk, t) * RAD; return norm([px * (1 - .8 * t) + s * .012, Math.sin(b), Math.cos(b)]); }
    function endY(a) { var d = a / RAD; return tab([[0, o.f], [50, o.f], [92, o.s === undefined ? (o.f + o.b) / 2 : o.s], [180, o.b]], d); }
    var zw = [R() * 6.28, R() * 6.28], swy = o.zwaai === undefined ? .055 : o.zwaai;
    function golf(a, k) { return Math.sin(a * 3.1 + zw[0] + k) * .6 + Math.sin(a * 6.7 + zw[1] - k * 2) * .4; }
    function guide(sa, off, dl, e) {
      var s = sa < 0 ? -1 : 1, a = Math.abs(sa), t = Math.pow(clamp((a - face) / (112 * RAD - face), 0, 1), .85), rt = P(t, s), eqEl = -8 * RAD, eq = dir(s * a, eqEl), m = midway(rt, eq);
      var op = (o.open === undefined ? .35 : o.open) * (1 - t); m = norm([m[0] + s * op * .25, m[1] + op * .42, m[2] - op * .18]);
      var pts = arc(rt, m, eq, function (t) { return mix(.012, off, ss(0, .22, t)) + V.top * Math.sin(Math.PI * Math.min(1, t * .9 + .05)) * (.6 + .4 * ss(.1, .4, t)) + V.side * ss(.35, 1, t); }, 14);
      var q = pts[14], y0 = q[1], yE = endY(a) + dl, r0 = Math.sqrt(q[0] * q[0] + (q[2] - ZC) * (q[2] - ZC)), a0 = Math.atan2(Math.abs(q[0]), q[2] - ZC), n = Math.max(3, Math.ceil((y0 - yE) / .09)), i;
      for (i = 1; i <= n; i++) {
        var y = mix(y0, yE, i / n), k = i / n, down = y0 - y, sh = ss(6.0, 5.0, y) * (yE < 5.1 ? 1 : .0) , ta = a0 < split ? mix(o.fa === undefined ? 26 : o.fa, 60, clamp((a0 - face) / (split - face), 0, 1)) * RAD : mix(118, 187, clamp((a0 - split) / (Math.PI - split), 0, 1)) * RAD;
        var az = mix(a0, ta, sh) + swy * ss(0, .9, down) * Math.sin(down * 1.9 + a0 * 2.3 + zw[0] + (e || 0)) * (a0 < 1.35 ? .6 : 1), tail = Math.max(0, k - (1 - Math.min(.5, .45 / Math.max(.2, y0 - yE)))), kt = clamp(tail / Math.min(.5, .45 / Math.max(.2, y0 - yE)), 0, 1);
        var r = r0 + V.end * ss(0, 1.1, down) - (o.nek === undefined ? .0 : o.nek) * ss(.6, 1.5, down) - (tip.in || 0) * kt * kt + (tip.uit || 0) * kt * kt;
        var min = body(s * az, y) + off * .75 + .02; r = Math.max(r, min) + Math.max(0, .06 - Math.abs(r - min)) * .25;
        pts.push([Math.sin(s * az) * r, y + (tip.uit || tip.op ? ((tip.uit || 0) * .5 + (tip.op || 0)) * kt * kt * kt : 0), ZC + Math.cos(s * az) * r]);
      }
      smooth(pts, 5, 2);
      return pts;
    }
    layers.forEach(function (L, li) {
      [-1, 1].forEach(function (s) {
        var G = [], n = Math.round(L[0] / 2), i, spread = L[3] === undefined ? (o.laag || 0) : L[3];
        for (i = 0; i < n; i++) {
          var u = (i + (li % 2 ? .5 : .02) + (i && i < n - 1 ? (R() - .5) * .62 : 0)) / (n - .3), a = mix(face, Math.PI + s * .1, Math.min(1, u)), j = (R() - .5);
          var dl = (li ? spread * (.72 + .34 * golf(s * a, li)) : 0) + (golf(s * a * 1.7, li + 2) * .6 + (R() - .5) * .4) * (o.rand === undefined ? .08 : o.rand);
          G.push({ p: guide(s * a, L[1] + (R() - .5) * .022, dl, li * .4), x: { zone: s * a, face: i < 2 ? 1 : 0, tip: Math.max(.62, (tip.t === undefined ? .72 : tip.t)) + j * .1, ph: s * a * 1.1 + j * .1 } });
        }
        B.rij(G, { h: L[2], ov: li ? 1.42 : 1.55, max: o.max || .26, x: { tp: Math.max(2.1, tip.p || 2.1), sq: tip.sq || 2.6, ws: 99 } });
      });
    });
    /* losse accenten bovenop: smallere lokken die de vorm levend maken */
    var nd = Math.round((o.accent === undefined ? 18 : o.accent) * .6);
    for (var i = 0; i < nd; i++) {
      var s = i % 2 ? 1 : -1, a = mix(face + .03, Math.PI, Math.pow((i + R() * .8) / nd, .9)), off = layers[layers.length - 1][1] + .05, g = resample(guide(s * a, off, (o.laag || 0) * (.5 + R()) + R() * .1, 2), 40), st = Math.round(mix(3, 15, R()));
      B.lok(g.slice(st), mix(.045, .085, R()), .045, { zone: s * a, rt: 1, tip: .5, tp: 1.4, ph: s * a * 1.1 + R() * .12, ws: 99, face: a < face + .25 ? 1 : 0 });
    }
    return guide;
  }

  /* ---------- pony ---------- */
  function pony(B, o) {
    var R = B.R, i, n, G = [], off = o.off || .1;
    if (o.soort === "recht" || o.soort === "kort" || o.soort === "luchtig") {
      n = o.n || 9; var w = (o.breed || 50) * RAD, low = o.tot === undefined ? 13 : o.tot;
      [0, 1].forEach(function (li) {
        G = [];
        for (i = 0; i < n; i++) {
          var u = (i + li * .5 + (i && i < n - 1 ? (R() - .5) * .5 : 0)) / (n - 1) * 2 - 1; if (u > 1.02) break;
          var a = u * w, r = dir(a * .75, (72 - 6 * Math.abs(u)) * RAD), e = dir(a * 1.04, (low - (o.boog || 0) * u * u * 10 + (R() - .5) * (o.rand || 1.5)) * RAD), m = midway(r, e); m = norm(add(m, dir(a, 30 * RAD), .12));
          G.push({ p: smooth(arc(r, m, e, function (t) { return mix(.02, off + li * .035, ss(0, .35, t)) + .05 * Math.sin(t * Math.PI) - .02 * ss(.7, 1, t); }, 16), 2), x: { zone: a, face: Math.abs(u) > .7 ? 1 : 0, ph: a * 2 } });
        }
        if (o.soort === "luchtig" && li === 0) G = G.filter(function (g, i) { return i % 2 === 0; });
        B.rij(G, { h: .055, ov: o.soort === "luchtig" ? 1.15 : 1.6, max: .17, x: { tip: o.soort === "luchtig" ? .6 : .93, tp: o.soort === "luchtig" ? 1.9 : 3.4, sq: 2.8, wave: .45 } });
      });
    }
    if (o.soort === "schuin") {
      var s = o.zij || 1; n = o.n || 8;
      [0, 1].forEach(function (li) {
        G = [];
        for (i = 0; i < n; i++) {
          var k = (i + li * .4) / (n - 1), r = norm([s * mix(.42, .3, k) , Math.sin(mix(50, 74, k) * RAD), Math.cos(mix(50, 74, k) * RAD)]), e = dir(-s * mix(o.van || 30, o.naar || 74, k) * RAD, mix(o.tot === undefined ? 14 : o.tot, (o.tot === undefined ? 14 : o.tot) - 16, k) * RAD), m = dir(-s * mix(2, 34, k) * RAD, mix(30, 46, k) * RAD);
          G.push({ p: smooth(arc(r, m, e, function (t) { return mix(.02, off + li * .035, ss(0, .3, t)) + .07 * Math.sin(t * Math.PI); }, 18), 2), x: { zone: -s * .6, face: 1, ph: k * 2 } });
        }
        B.rij(G, { h: .06, ov: 1.4, max: .14, x: { tip: .55, tp: 1.6, wave: .5 } });
      });
    }
    if (o.soort === "gordijn") {
      [-1, 1].forEach(function (s) {
        [0, 1].forEach(function (li) {
          G = []; n = 5;
          for (i = 0; i < n; i++) {
            var k = (i + li * .5) / (n - 1), r = norm([s * .03 + (o.part || 0), Math.sin(mix(50, 68, k) * RAD), Math.cos(mix(50, 68, k) * RAD)]), m = dir(s * mix(24, 40, k) * RAD, mix(36, 46, k) * RAD), e = dir(s * mix(47, 66, k) * RAD, mix(o.tot === undefined ? 2 : o.tot, (o.tot === undefined ? 2 : o.tot) - 14, k) * RAD);
            var P = arc(r, m, e, function (t) { return mix(.02, off + li * .035, ss(0, .3, t)) + .1 * Math.sin(t * Math.PI) + .05 * ss(.75, 1, t); }, 16), q = P[16], d = norm(add(q, P[15], -1));
            P.push(add(add(q, d, .1), [s * .05, .01, -.03], 1)); P.push(add(add(q, d, .17), [s * .13, .05, -.06], 1));
            G.push({ p: smooth(P, 3), x: { zone: s * .7, face: 1, ph: s * k } });
          }
          B.rij(G, { h: .055, ov: 1.4, max: .12, x: { tip: .5, tp: 1.5, wave: .5 } });
        });
      });
    }
  }

  /* ---------- strak naar een punt gekamd (staart, knot, vlecht) ---------- */
  function strak(B, T, o) {
    o = o || {}; var R = B.R, n = o.n || 34, lay = o.lagen || 2, top = o.top || .03;
    for (var li = 0; li < lay; li++) {
      var G = [];
      for (var i = 0; i < n; i++) {
        var az = ((i + li * .5) / n * 2 - 1) * Math.PI, el = tab(LINE, Math.abs(az) / RAD) - 1;
        if (o.van !== undefined && Math.abs(az) / RAD > o.van) el = Math.max(el, o.hoog || 0);
        var r = dir(az, el * RAD), m = midway(r, T); 
        var P = arc(r, m, T, function (t) { return mix(-.03, .03 + li * .03, ss(0, .3, t)) + (o.vol || .04) * Math.sin(t * Math.PI) + top * ss(.55, 1, t); }, 18);
        G.push({ p: P, x: { zone: az, face: Math.abs(az) < .5 ? 1 : 0 } });
      }
      B.rij(G, { ring: 1, h: .055, ov: 1.45, max: .16, min: .045, h0: .12, x: { tip: .97, tp: 3, rt: .3, sq: 3, wave: 0 } });
    }
  }
  /* bundel lokken langs een lijn: c = stuurpunten, r(t) = straal */
  function bundel(B, c, r, o) {
    o = o || {}; var P = resample(cat(c, 50), 40), n = o.n || 12, lay = o.lagen || 2, R = B.R;
    function fr(i) { var d = norm(add(P[Math.min(39, i + 1)], P[Math.max(0, i - 1)], -1)), u = norm(cross(d, Math.abs(d[1]) > .95 ? [0, 0, 1] : [0, 1, 0])); return [u, cross(d, u)]; }
    var FR = []; for (var i = 0; i < 40; i++) { FR.push(fr(i)); if (i) { var a = FR[i - 1][0], d = norm(add(P[Math.min(39, i + 1)], P[Math.max(0, i - 1)], -1)), u = norm(add(a, d, -dot(a, d))); FR[i] = [u, cross(d, u)]; } }
    for (var li = 0; li < lay; li++) {
      var m = li === 0 ? n : Math.round(n * 1.15), G = [];
      for (var k = 0; k < m; k++) {
        var an = (k + li * .5) / m * 6.283, sh = 1 - (o.rand === undefined ? .16 : o.rand) * R(), Q = [];
        for (i = 0; i < 40; i++) { var t = i / 39 * sh, x = t * 39, j = Math.min(38, x | 0), c0 = lerp3(P[j], P[j + 1], x - j), f = FR[j], tw = (o.draai || 0) * t, rr = r(t) * (li ? 1 : .72), ca = Math.cos(an + tw) * rr, sa = Math.sin(an + tw) * rr; Q.push([c0[0] + f[0][0] * ca + f[1][0] * sa, c0[1] + f[0][1] * ca + f[1][1] * sa, c0[2] + f[0][2] * ca + f[1][2] * sa]); }
        G.push({ p: Q, x: { zone: 3, ph: an * .35 + li, nrm: (function (Pc) { return function (q, t) { var c1 = Pc[Math.round(t * sh * 39)]; return norm(add(q, c1, -1)); }; })(P) } });
      }
      B.rij(G, { ring: 1, h: o.h || .06, ov: 1.4, max: o.max || .15, x: Object.assign({ tip: .55, tp: 1.6, wave: 1, ws: .15, rt: 0 }, o.x) });
    }
    return P;
  }
  /* vlecht: drie strengen die om en om over elkaar gaan */
  function vlecht(B, c, w, o) {
    o = o || {}; var n = 150, P = resample(cat(c, 60), n), per = o.stap || w * 4.4, k, i, U = [], V = [], N = [];
    for (i = 0; i < n; i++) { var d = norm(add(P[Math.min(n - 1, i + 2)], P[Math.max(0, i - 2)], -1)), u = norm(o.uit ? o.uit(P[i], i / (n - 1)) : outward(P[i])); u = norm(add(u, d, -dot(u, d))); N.push(u); U.push(cross(u, d)); V.push(d); }
    for (k = 0; k < 3; k++) {
      var O = [], A = []; for (i = 0; i < n; i++) { var t = i / (n - 1), W = w * (o.taper ? mix(1, o.taper, t) : 1) * mix(.75, 1, ss(0, .08, t)), th = t * P.len / per * 6.2832 + k * 2.0944; O.push(add(add(P[i], U[i], Math.sin(th) * W * .62), N[i], Math.sin(2 * th) * W * .3)); A.push(norm(add(N[i], U[i], Math.sin(th) * .75))); }
      var st = Math.max(1, Math.round(P.len / per * 1.1)), s;
      for (s = 0; s < st; s++) { var i0 = Math.max(0, Math.floor(s * n / st) - 3), i1 = Math.min(n, Math.floor((s + 1) * n / st) + 3), T0 = i0 / n, T1 = i1 / n; (function (i0, i1, T0, T1) { B.lok(O.slice(i0, i1), function (t) { return w * .6 * (o.taper ? mix(1, o.taper, mix(T0, T1, t)) : 1); }, w * .4, { zone: 3, rt: s ? 0 : .4, tip: .995, tp: 8, sq: 2.1, wave: 0, nrm: function (q, t) { return A[Math.min(n - 1, Math.round(mix(i0, i1 - 1, t)))]; } }); })(i0, i1, T0, T1); }
    }
    return P;
  }
  function band(B, p, d, r, dark) { /* elastiek */
    var u = norm(cross(d, Math.abs(d[1]) > .9 ? [0, 0, 1] : [0, 1, 0])), v = cross(d, u), Q = []; for (var i = 0; i <= 24; i++) { var a = i / 24 * 6.35; Q.push(add(add(p, u, Math.cos(a) * r), v, Math.sin(a) * r)); }
    B.lok(Q, .045, .045, { wave: 0, tip: 1, rt: 0, sq: 2, dark: dark === undefined ? 1 : dark, nrm: function (q) { return norm(add(q, p, -1)); } });
  }
  function knot(B, c, ax, r, o) { /* gedraaide knot */
    o = o || {}; var n = o.n || 11, u = norm(cross(ax, Math.abs(ax[1]) > .9 ? [0, 0, 1] : [0, 1, 0])), v = cross(ax, u), fl = o.plat || .8;
    [0, 1].forEach(function (li) {
      var G = []; for (var k = 0; k < n; k++) {
        var a0 = (k + li * .5) / n * 6.283, Q = [];
        for (var i = 0; i <= 20; i++) { var t = i / 20, th = mix(2.45, .06, t), a = a0 + t * (o.draai || 2.3), rr = r * (1 + li * .06), s = Math.sin(th) * rr, h = Math.cos(th) * rr * fl; Q.push(add(add(add(c, ax, h), u, Math.cos(a) * s), v, Math.sin(a) * s)); }
        G.push({ p: Q, x: { zone: 3, nrm: function (q) { return norm(add(q, c, -1)); } } });
      }
      B.rij(G, { ring: 1, h: r * .2, ov: 1.42, max: r * .5, min: .02, h0: 1, x: { wave: 0, tip: .8, tp: 2, sq: 2.3 } });
    });
  }
  /* bol krullen: veel korte krullokken op een vorm */
  function bol(B, vorm, n, r, o) {
    o = o || {}; var g = 2.39996, R = B.R, i;
    for (i = 0; i < n; i++) {
      var y = 1 - (i + .5) / n * (o.tot || 2), q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * g, d = [Math.sin(a) * q, y, Math.cos(a) * q], v = vorm(d); if (!v) continue;
      var c = v[0], nn = v[1], k = v[2] || 1, u = norm(cross(nn, [.3, 1, .2])), w = cross(nn, u), a1 = R() * 6.28, rr = r * k * (.8 + .45 * R()), Q = [];
      for (var j = 0; j <= 16; j++) { var t = j / 16, an = a1 + t * 7.2, s = rr * mix(.95, .28, t), h = mix(-.5, .75, t) * rr; Q.push(add(add(add(c, u, Math.cos(an) * s), w, Math.sin(an) * s), nn, h)); }
      B.lok(Q, rr * .5, rr * .46, { wave: 0, rt: .4, tip: .75, tp: 2, sq: 2, zone: Math.atan2(c[0], c[2] - ZC), nrm: (function (c, nn, rr) { return function (p) { return norm(add(add(p, c, -1), nn, .15 * rr)); }; })(c, nn, rr) });
    }
  }
  /* kort haar: lokken lopen vanaf de kruin over het hoofd naar de haarlijn */
  function kruin(B, o) {
    var R = B.R, T = o.T || dir(Math.PI, 70 * RAD), wv = R() * 6;
    o.lagen.forEach(function (L, li) {
      var n = L[0], G = [];
      for (var i = 0; i < n; i++) {
        var az = ((i + (li % 2) * .5 + (R() - .5) * .5) / n * 2 - 1) * Math.PI, g = Math.abs(az) / RAD; if (o.zonder && g < o.zonder) continue;
        var e = dir(az, (tab(LINE, g) - (o.lager ? tab(o.lager, g) : 2)) * RAD), a = az + .5, r = norm([T[0] - Math.sin(a) * .05, T[1], T[2] - Math.cos(a) * .05]), len = L[3] * (1 + (R() - .5) * (o.rand || .16) + .06 * Math.sin(az * 5 + wv));
        var P = resample(arc(r, midway(r, e), e, function (t) { return mix(.01, L[1], ss(0, .3, t)); }, 24), 40).slice(0, Math.max(8, Math.round(40 * Math.min(1, len)))), q = P[P.length - 1], N = norm(add(q, C, -1));
        if (o.op) P = P.map(function (p, i) { var t = i / (P.length - 1); return add(p, N, o.op * t * t * t * (li / o.lagen.length + .3)); });
        G.push({ p: P, x: { zone: az, face: g < 50 ? 1 : 0, tip: (o.tip || .62) + (R() - .5) * .1 } });
      }
      if (G.length > 2) B.rij(G, { ring: o.zonder ? 0 : 1, h: L[2], ov: o.ov || 1.5, max: o.max || .2, min: .045, x: { tp: o.tp || 2.1, rt: .2, sq: 2.6, wave: .8 } });
    });
  }
  /* ---------- kapsels ---------- */
  var STIJL = {};
  function K(id, maak, o) { STIJL[id] = Object.assign({ maak: maak }, o); }
  function H(d, az, el) { return dir(az * RAD, el * RAD); }

  /* lang */
  K("lang-steil", function (B) { los(B, { part: 0, f: 4.0, s: 4.1, b: 3.7, vol: { top: .07, side: .06, end: .02 }, tip: { t: .84, p: 2.4 } }); });
  K("lang-zijscheiding", function (B) { los(B, { part: .34, f: 4.05, s: 4.1, b: 3.75, vol: { top: .1, side: .08, end: .03 }, tip: { t: .78, p: 2 } }); });
  K("lang-lagen", function (B) { los(B, { part: .06, f: 4.1, s: 4.1, b: 3.75, laag: .75, lagen: [[18, .035, .1, 0], [20, .085, .085, .6], [16, .13, .08, 1.15]], vol: { top: .11, side: .1, end: .05 }, tip: { t: .62, p: 1.8, in: .07 }, accent: 22 }); pony(B, { soort: "gordijn", tot: -14, part: .06 }); });
  K("lang-gordijn", function (B) { los(B, { part: 0, f: 4.0, s: 4.05, b: 3.7, vol: { top: .09, side: .08, end: .03 }, tip: { t: .75, p: 2 } }); pony(B, { soort: "gordijn", tot: 2 }); });
  K("lang-pony", function (B) { los(B, { part: 0, face: 58, f: 4.0, s: 4.05, b: 3.7, vol: { top: .08, side: .07, end: .02 }, tip: { t: .84, p: 2.4 } }); pony(B, { soort: "recht", tot: 10.5 }); });
  K("lang-vol", function (B) { los(B, { part: .28, f: 4.0, s: 4.0, b: 3.75, laag: .45, lagen: [[18, .04, .1, 0], [18, .11, .1, .45], [16, .17, .09, .8]], vol: { top: .2, side: .2, end: .14 }, tip: { t: .55, p: 1.6, uit: .06 }, accent: 20 }); });
  K("lang-half-los", function (B) { los(B, { part: 0, face: 62, f: 4.0, s: 4.05, b: 3.7, vol: { top: .05, side: .06, end: .03 }, tip: { t: .75, p: 2 } }); half(B); });
  K("lang-knotje-los", function (B) { los(B, { part: 0, face: 62, f: 4.0, s: 4.05, b: 3.7, vol: { top: .05, side: .06, end: .03 }, tip: { t: .75, p: 2 } }); half(B, 1); });
  K("lang-achterover", function (B) { los(B, { part: .0, face: 74, pf: 74, pb: 120, f: 3.95, s: 3.9, b: 3.7, fa: 88, vol: { top: .05, side: .02, end: .03 }, tip: { t: .75, p: 2 } }); voor(B, { n: 13, breed: 78 }); });
  K("lang-lok-voor", function (B) { los(B, { part: .2, f: 4.0, s: 4.1, b: 3.75, fa: 14, vol: { top: .12, side: .1, end: .08 }, laag: .3, tip: { t: .55, p: 1.6, in: .05 } }); pony(B, { soort: "schuin", zij: 1, tot: 6, van: 40, naar: 76 }); });

  /* halflang */
  K("half-steil", function (B) { los(B, { part: 0, f: 4.95, s: 5.0, b: 4.85, vol: { top: .08, side: .08, end: .03 }, tip: { t: .86, p: 2.6 } }); });
  K("half-lagen", function (B) { los(B, { part: .22, f: 4.9, s: 4.95, b: 4.75, laag: .45, lagen: [[18, .035, .1, 0], [20, .09, .085, .4], [16, .135, .08, .75]], vol: { top: .12, side: .12, end: .05 }, tip: { t: .66, p: 1.9, uit: .015 }, accent: 22 }); });
  K("half-gordijn", function (B) { los(B, { part: 0, f: 4.95, s: 4.95, b: 4.8, laag: .3, vol: { top: .11, side: .11, end: .06 }, tip: { t: .6, p: 1.7, in: .06 } }); pony(B, { soort: "gordijn", tot: 4 }); });
  K("half-pony", function (B) { los(B, { part: 0, face: 58, f: 4.95, s: 5.0, b: 4.85, vol: { top: .09, side: .09, end: .04 }, tip: { t: .82, p: 2.4 } }); pony(B, { soort: "recht", tot: 10 }); });
  K("half-shag", function (B) { los(B, { part: 0, f: 5.0, s: 4.95, b: 4.75, laag: .8, lagen: [[18, .04, .1, .1], [20, .1, .085, .7], [18, .155, .08, 1.2]], rand: .2, vol: { top: .15, side: .13, end: .06 }, tip: { t: .5, p: 1.6, uit: .04 }, accent: 30 }); pony(B, { soort: "luchtig", tot: 8, rand: 3 }); });
  K("half-uit", function (B) { los(B, { part: .26, f: 5.0, s: 5.02, b: 4.95, vol: { top: .12, side: .1, end: .0 }, tip: { t: .75, p: 2, uit: .24 } }); });
  K("half-in", function (B) { los(B, { part: .18, f: 5.05, s: 5.08, b: 4.95, vol: { top: .13, side: .14, end: .1 }, tip: { t: .82, p: 2.4, in: .24 } }); });
  K("half-wolf", function (B) { los(B, { part: 0, f: 5.35, s: 5.2, b: 4.6, laag: 1.0, lagen: [[18, .04, .1, 0], [20, .1, .09, .9], [18, .16, .085, 1.5]], rand: .26, vol: { top: .19, side: .1, end: -.04 }, tip: { t: .45, p: 1.5, uit: .06 }, accent: 30 }); pony(B, { soort: "gordijn", tot: 8 }); });

  /* bob */
  K("bob-recht", function (B) { los(B, { part: 0, f: 5.6, s: 5.62, b: 5.7, open: .3, vol: { top: .08, side: .11, end: .05 }, tip: { in: .1, t: .92, p: 3 }, rand: .03, accent: 10 }); });
  K("bob-zij", function (B) { los(B, { part: .36, f: 5.55, s: 5.58, b: 5.72, vol: { top: .13, side: .14, end: .06 }, tip: { in: .16, t: .86, p: 2.6 }, rand: .05, accent: 14 }); });
  K("bob-lang", function (B) { los(B, { part: .16, f: 5.2, s: 5.28, b: 5.45, vol: { top: .09, side: .1, end: .05 }, tip: { in: .08, t: .9, p: 3 }, rand: .04, accent: 12 }); });
  K("bob-schuin", function (B) { los(B, { part: .3, f: 5.22, s: 5.5, b: 6.0, vol: { top: .14, side: .13, end: .03 }, tip: { in: .14, t: .84, p: 2.4 }, rand: .04, lagen: [[18, .035, .1, 0], [20, .09, .085, .12]], accent: 14 }); });
  K("bob-pony", function (B) { los(B, { part: 0, face: 56, f: 5.58, s: 5.6, b: 5.72, vol: { top: .1, side: .12, end: .06 }, tip: { in: .15, t: .92, p: 3 }, rand: .03, accent: 8 }); pony(B, { soort: "recht", tot: 10.5 }); });
  K("bob-kort", function (B) { los(B, { part: .12, f: 5.86, s: 5.88, b: 5.95, vol: { top: .11, side: .13, end: .05 }, tip: { in: .16, t: .9, p: 3 }, rand: .03, accent: 10 }); });
  K("bob-frans", function (B) { los(B, { part: 0, face: 56, f: 5.9, s: 5.9, b: 5.92, vol: { top: .1, side: .15, end: .07 }, tip: { in: .1, t: .74, p: 2 }, rand: .08, accent: 14 }); pony(B, { soort: "luchtig", tot: 10, rand: 2.5, n: 11 }); });
  K("bob-lagen", function (B) { los(B, { part: .28, f: 5.55, s: 5.55, b: 5.62, laag: .4, lagen: [[18, .035, .1, 0], [20, .095, .085, .4], [18, .15, .08, .7]], rand: .1, vol: { top: .17, side: .14, end: .05 }, tip: { t: .62, p: 1.8, uit: .03 }, accent: 24 }); });
  K("bob-uit", function (B) { los(B, { part: .3, f: 5.6, s: 5.62, b: 5.62, vol: { top: .13, side: .12, end: -.02 }, tip: { t: .78, p: 2, uit: .22 }, rand: .05, accent: 14 }); });
  K("bob-a-lijn", function (B) { los(B, { part: 0, f: 5.42, s: 5.55, b: 5.9, open: .28, vol: { top: .08, side: .16, end: .12 }, tip: { in: .05, t: .92, p: 3 }, rand: .03, accent: 10 }); });

  /* halve opsteek: bovenste deel naar achter */
  function half(B, bol) {
    var T = bol ? H(0, 180, 78) : H(0, 180, 40), G = [], n = 17, i;
    for (i = 0; i < n; i++) { var u = i / (n - 1) * 2 - 1, az = u * 74, r = H(0, az, tab(LINE, Math.abs(az)) + 1), m = norm(add(midway(r, T), [u * .55, .25 - (bol ? 0 : .1), 0], .8)); G.push({ p: arc(r, m, T, function (t) { return mix(.02, .15, ss(0, .25, t)) + .07 * Math.sin(t * Math.PI) - .03 * ss(.7, 1, t); }, 18), x: { zone: az * RAD, face: Math.abs(u) > .6 || Math.abs(u) < .2 ? 1 : 0 } }); }
    B.rij(G, { h: .07, ov: 1.45, max: .16, min: .05, x: { tip: .97, tp: 3, rt: .3, sq: 2.8, wave: 0 } });
    if (bol) { var c = on(T, .38); band(B, on(T, .17), T, .13); knot(B, c, T, .29); return; }
    var q = on(T, .17); band(B, q, norm([0, -.9, -.5]), .1);
    bundel(B, [q, add(q, [0, -.12, -.16], 1), [0, 6.35, -1.02], [0, 5.5, -.98], [0, 4.6, -.98]], function (t) { return mix(.08, .22, ss(0, .4, t)) * mix(1, .5, ss(.6, 1, t)); }, { n: 9 });
  }
  /* strak van het voorhoofd naar achter, achteraan los */
  function voor(B, o) {
    [0, 1].forEach(function (li) { var G = []; for (var i = 0; i < o.n; i++) { var u = (i + li * .5) / (o.n - 1) * 2 - 1; if (u > 1) break; var az = u * o.breed, r = H(0, az, tab(LINE, Math.abs(az)) + .5), e = H(0, 180 - u * 78, 20 - 26 * Math.abs(u)), m = norm(add(midway(r, e), [u * .35, .5, .1], .9)); G.push({ p: arc(r, m, e, function (t) { return mix(.0, .12 + li * .04, ss(0, .3, t)) + (o.top || .06) * Math.sin(t * Math.PI); }, 18), x: { zone: az * RAD, face: 1, tip: .7, tp: 2 } }); } B.rij(G, { h: .07, ov: 1.45, max: .17, min: .05, x: { rt: .3, wave: .4 } }); });
  }

  /* opgestoken */
  function staart(B, el, c, r, o) { o = o || {}; var T = H(0, 180, el); if (o.midden) strak2(B, T); else strak(B, T, Object.assign({ vol: .03 }, o.strak)); var a = on(T, .04), b = on(T, .22); band(B, on(T, .12), norm(add(b, a, -1)), o.dik || .12); return bundel(B, [a, on(T, .24)].concat(c), r, Object.assign({ n: 12 }, o.b)); }
  K("staart-hoog", function (B) { staart(B, 58, [[0, 7.95, -.95], [0, 7.2, -1.3], [0, 6.2, -1.22], [0, 5.2, -1.05], [0, 4.55, -1.0]], function (t) { return mix(.09, .31, ss(0, .3, t)) * mix(1, .5, ss(.6, 1, t)); }); });
  K("staart-laag", function (B) { staart(B, -18, [[0, 5.95, -.62], [0, 5.3, -.82], [0, 4.6, -.92], [0, 4.0, -.94]], function (t) { return mix(.09, .25, ss(0, .35, t)) * mix(1, .5, ss(.6, 1, t)); }, { midden: 1 }); });
  K("staart-midden", function (B) { staart(B, 22, [[0, 6.95, -1.0], [0, 6.2, -1.08], [0, 5.4, -.98], [0, 4.6, -.96]], function (t) { return mix(.09, .28, ss(0, .32, t)) * mix(1, .5, ss(.6, 1, t)); }); });
  K("staart-zij", function (B) { var T = H(0, 128, -14); strakOm(B, T); var a = on(T, .06), q = on(T, .22); band(B, on(T, .13), norm(add(q, a, -1)), .11); bundel(B, [a, q, [.98, 5.95, .1], [.86, 5.3, .72], [.72, 4.6, .98], [.68, 4.05, 1.02]], function (t) { return mix(.08, .23, ss(0, .35, t)) * mix(1, .5, ss(.6, 1, t)); }, { n: 11 }); }, { cam: [6.05, 1.06] });
  K("knot-hoog", function (B) { var T = H(0, 180, 72); strak(B, T, { vol: .03 }); band(B, on(T, .07), T, .17); knot(B, on(T, .33), T, .37); }, { cam: [6.75, .98] });
  K("knot-laag", function (B) { var T = H(0, 180, -14); strak2(B, T); knot(B, on(T, .16), norm([0, -.1, -1]), .37, { plat: .72 }); });
  K("knot-los", function (B) { var T = H(0, 180, 60); strak(B, T, { vol: .12, top: .02, n: 30 }); knot(B, on(T, .3), T, .4, { n: 8, draai: 1.6 }); slierten(B, 1); }, { cam: [6.7, .98] });
  K("knot-dubbel", function (B) { [-1, 1].forEach(function (s) { var T = H(0, s * 128, 58), G = B; strakZij(G, s, T); band(B, on(T, .07), T, .13); knot(B, on(T, .27), T, .29); }); }, { cam: [6.75, .98] });
  function slierten(B, n) { [-1, 1].forEach(function (s) { for (var i = 0; i < (n || 1) + 1; i++) { var r = H(0, s * (54 + i * 9), 24 - i * 14), q = on(r, .05), P = [on(r, .0), q, [q[0] + s * .1, q[1] - .3, q[2] + .03 - i * .05], [q[0] + s * (.08 + i * .03), q[1] - .7, q[2] + .02], [q[0] + s * .02, q[1] - 1.05 + i * .2, q[2] + .08]]; B.lok(cat(P, 20), .055 - i * .012, .04, { tip: .4, tp: 1.4, rt: .8, face: 1, zone: s * .8, wave: 1 }); } }); }
  function strak2(B, T) { strakZij(B, 1, T); strakZij(B, -1, T); }
  function strakOm(B, T) { B.om = 1; strakZij(B, 1, T); strakZij(B, -1, T, 1); }
  function oor(p) { var v = add(p, C, -1), l = Math.sqrt(dot(v, v)), a = Math.atan2(Math.abs(v[0]), v[2]) / RAD, e = Math.asin(clamp(v[1] / l, -1, 1)) / RAD, g = 64 * Math.exp(-Math.pow((a - 95) / 13, 2)) - 46; if (e >= g) return p; return add(C, dir((v[0] < 0 ? -a : a) * RAD, mix(g, e, .12) * RAD), l); }
  function strakZij(B, s, T, om) { var mv = !om && !B.om && T[1] < .3 && Math.abs(T[0]) > .5; /* één helft van het hoofd naar punt T */
    [0, 1].forEach(function (li) { var G = [], n = 24; for (var i = 0; i < n; i++) { var k = (i + li * .5) / (n - 1), az, el, r; if (k > 1) break; if (k < .7) { az = k / .7 * 180; r = H(0, s * (T[1] < .3 ? az - 4 * ss(9, 0, az) : Math.max(.4, az)), Math.max(tab(LINE, az) + .4 + li * 2 + (2.5 + (Math.abs(T[0]) < .5 ? 4 : 1.5) * ss(.75, -.05, T[1])) * ss(112, 92, az) * (mv ? ss(-4, 12, az) : 1) - (mv ? 3 : 0) * ss(12, 0, az), az < 94 ? 13 * Math.exp(-Math.pow((az - 94) / 13, 2)) : 53 * Math.exp(-Math.pow((az - 94) / 13, 2)) - 40)); } else { el = mix(-35, 142, (k - .7) / .3); var e2 = el > 90 ? 180 - el : el; r = norm([s * .004, Math.sin(e2 * RAD), (el > 90 ? 1 : -1) * Math.cos(e2 * RAD)]); } var mm = om ? norm([s * mix(.75, .1, ss(.7, 1, k)), Math.sin(Math.max(-24, mix(-22, 34, k < .7 ? Math.pow(1 - k / .7, .8) : (k - .7) / .3 * .9)) * RAD), -1]) : midway(r, T); G.push({ p: arc(r, mm, T, function (t) { return mix(k > .68 || k < .05 ? -.004 : -.03, .035 + li * .03, ss(0, k > .68 || k < .05 ? .16 : .3, t)) + .035 * Math.sin(t * Math.PI) + .03 * ss(.6, 1, t); }, 26).map(Math.abs(T[0]) < .5 ? oor : function (p) { return p; }), x: { zone: s * Math.min(3, k * 4), face: k < .1 ? 1 : 0, rt: k > .68 || k < .03 ? .02 : .3 } }); } B.rij(G, { ring: 1, h: .055, h0: .12, ov: 1.5, max: .16, min: .06, x: { tip: .97, tp: 3, wave: 0 } }); });
  }

  /* vlechten */
  K("vlecht-laag", function (B) { var T = H(0, 180, -22); strak2(B, T); var P = vlecht(B, [on(T, .06), [0, 5.75, -.62], [0, 5.2, -.8], [0, 4.5, -.9], [0, 3.9, -.92]], .2, { taper: .55 }); eind(B, P, .11); });
  K("vlecht-zij", function (B) { var T = H(0, 122, -22); strakOm(B, T); var P = vlecht(B, [on(T, .05), [.86, 5.85, .34], [.78, 5.35, .78], [.66, 4.7, 1.02], [.62, 4.1, 1.08]], .18, { taper: .55, uit: function (p) { return norm([p[0] * .5, .05, 1]); } }); eind(B, P, .1); });
  K("vlecht-twee", function (B) { [-1, 1].forEach(function (s) { var T = H(0, s * 118, -26); strakZij(B, s, T); var P = vlecht(B, [on(T, .05), [s * .82, 5.75, .35], [s * .78, 5.25, .72], [s * .7, 4.6, .98], [s * .68, 4.1, 1.02]], .16, { taper: .6, uit: function (p) { return norm([p[0] * .7, .05, 1]); } }); eind(B, P, .09); }); });
  K("vlecht-staart", function (B) { var T = H(0, 180, 56); strak(B, T, { vol: .03 }); band(B, on(T, .1), T, .13); var P = vlecht(B, [on(T, .1), [0, 7.75, -.92], [0, 7.1, -1.16], [0, 6.2, -1.14], [0, 5.2, -1.0], [0, 4.4, -1.0]], .2, { taper: .5 }); eind(B, P, .1); });
  K("vlecht-frans", function (B) { frans(B, 0, 1); });
  K("vlecht-boxer", function (B) { [-1, 1].forEach(function (s) { boks(B, s); }); });
  K("vlecht-kroon", function (B) { los(B, { part: 0, face: 62, f: 4.05, s: 4.1, b: 3.75, vol: { top: .05, side: .05, end: .03 }, tip: { t: .72, p: 1.9 } }); var c = []; for (var i = 0; i <= 14; i++) { var a = mix(-100, 100, i / 14); c.push(on(H(0, a, mix(46, 14, Math.pow(Math.abs(a) / 100, 1.6))), .13)); } vlecht(B, c, .115, { uit: function (p) { return norm(add(p, C, -1)); } }); });
  K("vlecht-dik", function (B) { var T = H(0, 122, -20); strakOm(B, T); var P = vlecht(B, [on(T, .06), [.9, 5.8, .36], [.82, 5.3, .84], [.7, 4.65, 1.06], [.64, 3.9, 1.1]], .235, { taper: .55, uit: function (p) { return norm([p[0] * .5, .05, 1]); } }); eind(B, P, .13); slierten(B, 1); });
  K("box-braids", function (B) { losVlecht(B, { n: 66, f: 4.05, b: 3.75, w: .062 }); });
  K("box-half", function (B) { losVlecht(B, { n: 54, f: 4.05, b: 3.75, w: .062, face: 74 }); half(B, 1); });
  K("cornrows", function (B) { corn(B, 25, 1); }, { kaal: .6 });
  K("cornrows-staart", function (B) { corn(B, 25, 0); }, { kaal: .6 });
  K("locs", function (B) { losVlecht(B, { n: 46, f: 4.55, b: 4.35, w: .085, kind: 2 }); });
  function eind(B, P, r) { var a = P[P.length - 1], b = P[P.length - 6], d = norm(add(a, b, -1)); band(B, a, d, r * .62); for (var i = 0; i < 7; i++) { var an = i / 7 * 6.28, o = [Math.cos(an) * r * .5, 0, Math.sin(an) * r * .5]; B.lok(cat([add(a, o, .5), add(add(a, d, .12), o, 1.2), add(add(a, d, .3), o, .5)], 10), .05, .045, { rt: .5, tip: .3, tp: 1.4, wave: 0, zone: 3, nrm: (function (o) { return function () { return norm(o); }; })(o) }); } }
  function frans(B) {
    /* middenvlecht over het achterhoofd, haar van opzij loopt erin */
    var c = [], i; for (i = 0; i <= 12; i++) { var b = mix(62, 205, i / 12); c.push(on(norm([0, Math.sin(b * RAD), Math.cos(b * RAD)]), .11)); } c.push([0, 5.55, -.74], [0, 4.9, -.88], [0, 4.2, -.92]);
    [-1, 1].forEach(function (s) { [0, 1].forEach(function (li) { var G = [], n = 21; for (i = 0; i < n; i++) { var k = (i + li * .5) / (n - 1); if (k > 1) break; var az = k * 172, r = H(0, s * Math.max(2, az), tab(LINE, az) - 1), b2 = mix(70, 208, Math.pow(k, .8)) * RAD, e = norm([s * .07, Math.sin(b2), Math.cos(b2)]); G.push({ p: arc(r, midway(r, e), e, function (t) { return mix(0, .04 + li * .03, ss(0, .2, t)) + .05 * Math.sin(t * Math.PI); }, 16), x: { zone: s * az * RAD, face: k < .15 ? 1 : 0 } }); } B.rij(G, { h: .055, ov: 1.5, max: .15, min: .05, x: { tip: .95, tp: 3, rt: .35, wave: 0 } }); }); });
    var P = vlecht(B, c, .22, { taper: .5, uit: function (p) { return p[1] > 5.7 ? norm(add(p, C, -1)) : [0, .1, -1]; } }); eind(B, P, .1);
  }
  function boks(B, s) {
    var c = [], i; for (i = 0; i <= 12; i++) { var b = mix(54, 200, i / 12) * RAD, d = norm([s * .46, Math.sin(b), Math.cos(b)]); c.push(on(d, .09)); } c.push([s * .5, 5.5, -.5], [s * .55, 4.9, -.72], [s * .55, 4.2, -.85]);
    [0, 1].forEach(function (li) {
      var G = [], n = 21, k; for (i = 0; i < n; i++) { k = (i + li * .5) / (n - 1); if (k > 1) break; var az = k * 150, r = H(0, s * Math.max(18, az), tab(LINE, Math.max(18, az)) - 1), b = mix(56, 196, Math.pow(k, .85)) * RAD, e = norm([s * .52, Math.sin(b), Math.cos(b)]); G.push({ p: arc(r, midway(r, e), e, function (t) { return mix(0, .035 + li * .03, ss(0, .2, t)) + .03 * Math.sin(t * Math.PI); }, 12), x: { zone: s * az * RAD, face: k < .15 ? 1 : 0 } }); } B.rij(G, { h: .05, ov: 1.5, max: .14, min: .05, x: { tip: .95, tp: 3, rt: .35, wave: 0 } });
      G = []; for (i = 0; i < n; i++) { k = i / (n - 1); var b1 = mix(36, 214, k) * RAD, r1 = norm([s * .012, Math.sin(b1), Math.cos(b1)]), b3 = mix(50, 202, k) * RAD, e1 = norm([s * .4, Math.sin(b3), Math.cos(b3)]); G.push({ p: arc(r1, midway(r1, e1), e1, function (t) { return mix(0, .035 + li * .025, ss(0, .25, t)) + .02 * Math.sin(t * Math.PI); }, 10), x: { zone: s * k * 3 } }); } B.rij(G, { h: .05, ov: 1.5, max: .14, min: .05, x: { tip: .95, tp: 3, rt: .35, wave: 0 } });
    });
    var P = vlecht(B, c, .17, { taper: .5, uit: function (p) { return p[1] > 5.7 ? norm(add(p, C, -1)) : norm([s * .5, .1, -1]); } }); eind(B, P, .08);
  }
  function losVlecht(B, o) {
    var G = { L: [], R: B.R, rij: Bouw.prototype.rij, lok: Bouw.prototype.lok }, g = los(G, { part: o.part || 0, face: o.face || 60, f: o.f, b: o.b, s: (o.f + o.b) / 2, vol: { top: .05, side: .06, end: .04 }, lagen: [[2, .03, .05]], accent: 0 }), n = o.n, li, i;
    /* onderlaag dekt de hoofdhuid */
    los(B, { part: o.part || 0, face: o.face || 60, f: 5.9, s: 5.9, b: 5.9, vol: { top: .02, side: .02, end: 0 }, lagen: [[26, .02, .05]], accent: 0 });
    for (li = 0; li < 2; li++) for (i = 0; i < n / 2; i++) {
      var s = i % 2 ? 1 : -1, k = ((i >> 1) + li * .5) / (n / 4 - .5), a = mix((o.face || 60) * RAD, Math.PI + .02, Math.min(1, k)), P = g(s * a, .05 + li * .075 + (B.R() - .5) * .03, (B.R() - .5) * .22, 0), w = o.w * (.9 + .2 * B.R());
      B.lok(P, w, w * .92, { kind: o.kind === undefined ? 1 : o.kind, rt: .3, tip: .97, tp: 3, sq: 2, zone: s * a, wave: .35, face: a < 1.3 ? 1 : 0, ph: s * a * 1.3 + li });
    }
  }
  function corn(B, n, los_) {
    var i, j, T = H(0, 180, los_ ? -8 : 34);
    for (i = 0; i < n; i++) {
      var u = i / (n - 1) * 2 - 1, az = u * 102, r = H(0, az, tab(LINE, Math.abs(az)) - .5), e = los_ ? H(0, 180 - u * 74, -22 + 14 * Math.abs(u)) : norm(add(T, [u * .12, 0, 0], 1)), m = norm(add(midway(r, e), [u * .62, .3, -.05], 1)); if (los_) { var cr = [Math.sin(u * 1.2), Math.cos(u * 1.2), -.12]; m = add(add([cr[0] * 2.3, cr[1] * 2.3, cr[2] * 2.3], r, -.5), e, -.5); } var P = arc(r, m, e, .03, 30);
      if (los_) { var q = P[30], a = Math.atan2(q[0], q[2] - ZC); for (j = 1; j <= 12; j++) { var y = q[1] - j * .17, rr = Math.max(Math.sqrt(q[0] * q[0] + (q[2] - ZC) * (q[2] - ZC)), body(a, y) + .07); P.push([Math.sin(a) * rr, y, ZC + Math.cos(a) * rr]); } smooth(P, 3, 24); }
      B.lok(P, los_ ? function (t) { return mix(.056, .068, ss(.2, .8, t)); } : .056, .054, { kind: 1, rt: .5, tip: .97, tp: 3, sq: 2, wave: 0, zone: az * RAD, face: Math.abs(u) < .25 ? 1 : 0 });
    }
    if (los_) for (i = 0; i < 9; i++) { var z = (i / 8 * 2 - 1) * 52, q2 = on(H(0, 180 + z, -30 + 6 * Math.abs(z) / 52), .02), a2 = Math.atan2(q2[0], q2[2] - ZC), P2 = [q2]; for (j = 1; j <= 10; j++) { var y2 = q2[1] - j * .17, r3 = Math.max(Math.sqrt(q2[0] * q2[0] + (q2[2] - ZC) * (q2[2] - ZC)) + .03, body(a2, y2) + .05); P2.push([Math.sin(a2) * r3, y2, ZC + Math.cos(a2) * r3]); } B.lok(smooth(P2, 3), .066, .062, { kind: 1, rt: .4, tip: .97, tp: 3, sq: 2, wave: 0, zone: 3 }); }
    if (!los_) { /* onderkant omhoog */ for (i = 0; i < 13; i++) { var w = (i / 12 * 2 - 1) * 74, r2 = H(0, 180 + w, tab(LINE, 180 - Math.abs(w)) - 1); B.lok(arc(r2, midway(r2, T), T, .035, 20), .06, .06, { kind: 1, rt: .4, tip: .97, tp: 3, sq: 2, wave: 0, zone: 3 }); } band(B, on(T, .1), T, .15); for (i = 0; i < 20; i++) { var an = i / 20 * 6.28, o = [Math.cos(an) * .16 * (i % 2 ? 1 : .5), 0, Math.sin(an) * .16 * (i % 2 ? 1 : .5)], c = on(T, .2); B.lok(cat([on(T, .05), c, add([0, 6.9, -1.12], o, 1), add([0, 5.9, -1.12], o, 1.2), add([0, 4.7 + .3 * B.R(), -1.02], o, 1.2)], 40), .055, .052, { kind: 1, tip: .97, tp: 3, sq: 2, wave: .3, zone: 3, ph: an }); } }
  }

  /* kort */
  function kam(side) { return function (d, az, el) { return side; }; }
  K("pixie", function (B) { kapje(B, { px: .4, face: 42, vol: .06, lang: [[0, 0], [60, 8], [90, 5], [130, 3], [180, 3]], op: .03, lagen: [[17, .04, .055, 1], [16, .075, .055, .97], [13, .11, .055, .74], [11, .13, .055, .5]] }); lijn(B, 1, { van: 40 }); pony(B, { soort: "schuin", zij: 1, tot: 21, van: 26, naar: 64, off: .12 }); });
  K("pixie-lang", function (B) { kapje(B, { px: .4, face: 40, vol: .1, lang: [[0, 0], [60, 24], [90, 17], [130, 10], [180, 8]], op: .04, tip: .66, lagen: [[17, .05, .06, 1], [16, .09, .065, .97], [13, .13, .06, .78], [11, .15, .06, .54]] }); lijn(B, 1, { van: 40 }); pony(B, { soort: "schuin", zij: 1, tot: 1, van: 34, naar: 84, off: .17, n: 10 }); });
  K("kort-textuur", function (B) { kapje(B, { px: 0, face: 40, vol: .05, top: .07, op: .07, tip: .6, lagen: [[17, .04, .055, 1], [16, .07, .055, .97], [15, .1, .055, .84], [14, .13, .055, .66], [12, .15, .055, .46]] }); pony(B, { soort: "luchtig", tot: 22, rand: 5, off: .15, n: 10 }); });
  K("kort-achterover", function (B) { kortZij(B); [0, 1].forEach(function (li) { var G = []; for (var i = 0; i < 12; i++) { var u = (i + li * .5) / 11 * 2 - 1; if (u > 1) break; var az = u * 52, r = H(0, az, tab(LINE, Math.abs(az)) + .5), e = H(0, 180 - u * 55, 22), m = norm(add(midway(r, e), [u * .4, 1.1, .35], 1)); G.push({ p: arc(r, m, e, function (t) { return mix(0, .1 + li * .05, ss(0, .3, t)) * (1 - .75 * ss(.55, 1, t)) + .16 * Math.sin(Math.pow(t, .75) * Math.PI); }, 18), x: { zone: az * RAD, face: 1 } }); } B.rij(G, { h: .08, ov: 1.4, max: .16, min: .05, x: { tip: .5, tp: 1.5, rt: .35, wave: .8 } }); }); });
  K("kort-zijscheiding", function (B) { kortZij(B, .5); var s = 1; lijn(B, 1, { van: 34 }); [0, 1].forEach(function (li) { var G = []; for (var i = 0; i < 13; i++) { var k = (i + li * .5) / 12; if (k > 1) break; var b = mix(41, 150, k), r = norm([s * mix(.52, .36, k), Math.sin(b * RAD), Math.cos(b * RAD)]), e = H(0, -s * mix(50, 128, k), mix(26, 24, k)), m = norm([-s * .1, Math.sin(b * RAD) + .35 * ss(0, .4, k) - .12 * (1 - ss(0, .3, k)), Math.cos(b * RAD) + .22]); G.push({ p: arc(r, m, e, function (t) { return mix(0, .1 + li * .045, ss(0, .3, t)) * (1 - .6 * ss(.55, 1, t)) + .13 * Math.sin(Math.pow(t, .7) * Math.PI); }, 18), x: { zone: -s * k * 2, face: k < .3 ? 1 : 0 } }); } B.rij(G, { h: .075, ov: 1.45, max: .16, min: .05, x: { tip: .6, tp: 1.7, rt: .35, wave: .7 } }); }); });
  /* kort haar: een glad vlak van de scheiding naar de haarlijn, met erbovenop een paar plukken */
  function kapje(B, o) {
    o = o || {}; var px = o.px || 0, fc = o.face || 46, L = o.lagen || [[16, .035, .05, 1], [15, .06, .05, 1]];
    [-1, 1].forEach(function (s) {
      L.forEach(function (Y, li) {
        var G = [], n = Y[0];
        for (var i = 0; i < n; i++) {
          var k = (i + (li % 2) * .5 + (li > 1 ? (B.R() - .5) * .5 : 0)) / (n - 1); if (k > 1.001) break; k = clamp(k, 0, 1);
          var g = mix(fc, 179, k), b = mix(o.bf || 48, 162, Math.pow(k, .8)), r = norm([px * (1 - .6 * k) + s * .012, Math.sin(b * RAD), Math.cos(b * RAD)]), e = H(0, s * g, tab(LINE, g) + 1.5 - (o.lang ? tab(o.lang, g) : 0)), m = norm(add(midway(r, e), [s * .1, .12, .05], 1)), ln = Y[3] * (1 + (li > 1 ? (B.R() - .5) * .22 : 0));
          var P = arc(r, m, e, function (t) { return mix(o.top || .008, Y[1] + (o.top || 0) * .3, ss(0, .28, t)) + (o.vol || .03) * Math.sin(Math.PI * Math.min(1, t * 1.05)) - .012 * ss(.75, 1, t); }, 26);
          if (ln < 1) { P = resample(P, 40).slice(0, Math.max(10, Math.round(40 * ln))); if (o.op) P = opwaarts(P, o.op); }
          G.push({ p: P, x: { zone: s * g * RAD, face: g < 60 ? 1 : 0, tip: (li > 1 ? .45 : o.tip || .78) + (B.R() - .5) * .08, tp: li > 1 ? 1.5 : 2.2 } });
        }
        B.rij(G, { h: Y[2], ov: li > 1 ? 1.25 : 1.75, max: li > 1 ? .13 : .2, min: .045, h0: .3, x: { rt: .35, sq: 2.6, wave: .5 } });
      });
    });
  }
  function opwaarts(P, h) { var N = norm(add(P[P.length - 1], C, -1)); return P.map(function (p, j) { var t = j / (P.length - 1); return add(p, N, h * t * t * t); }); }
  function kortZij(B, px) { kapje(B, { px: px || 0, face: 48 }); }
  /* haarlijn: korte onderlaag die uit het voorhoofd groeit en met de lok meegaat, zodat er geen kier is */
  function lijn(B, s, o) {
    o = o || {};
    [0, 1].forEach(function (li) {
      var G = [], n = 17;
      for (var i = 0; i < n; i++) {
        var k = (i + li * .5) / (n - 1); if (k > 1) break;
        var az = mix(s * (o.van || 50), -s * (o.tot || 62), k), r = H(0, az, tab(LINE, Math.abs(az)) + .4 + li * 5), a2 = az - s * (o.zwaai || 34), e = H(0, a2, Math.max(tab(LINE, Math.min(180, Math.abs(a2))), 8) + (o.op || 20));
        G.push({ p: arc(r, norm(add(midway(r, e), [0, .3, .1], .5)), e, function (t) { return mix(-.004, (o.off || .07) + li * .02, ss(0, .45, t)); }, 14), x: { zone: az * RAD, face: 1 } });
      }
      B.rij(G, { h: .045, ov: 2.3, max: .13, min: .05, h0: .2, x: { tip: .7, tp: 2, rt: .75, wave: .3 } });
    });
  }
  K("undercut", function (B) { var s = 1; lijn(B, 1, { van: 34 }); [0, 1].forEach(function (li) { var G = []; for (var i = 0; i < 15; i++) { var k = (i + li * .5) / 14; if (k > 1) break; var b = mix(40, 168, k), r = norm([s * mix(.55, .3, k), Math.sin(b * RAD), Math.cos(b * RAD)]), e = H(0, -s * mix(56, 150, k), mix(4, -18, k)), m = norm([-s * .3, Math.sin(b * RAD) + .3 * ss(0, .4, k) - .14 * (1 - ss(0, .3, k)), Math.cos(b * RAD) + .12]); G.push({ p: arc(r, m, e, function (t) { return mix(0, .12 + li * .05, ss(0, .25, t)) + .13 * Math.sin(Math.pow(t, .6) * Math.PI); }, 18), x: { zone: -s * k * 2.6, face: k < .3 ? 1 : 0 } }); } B.rij(G, { h: .08, ov: 1.6, max: .19, min: .07, x: { tip: .74, tp: 2.3, rt: .2, wave: .8 } }); }); }, { kaal: .85 });
  K("bixie", function (B) { los(B, { part: .28, f: 6.12, s: 6.1, b: 5.95, laag: .3, lagen: [[24, .035, .08, 0], [26, .09, .08, .25], [22, .14, .07, .45]], rand: .12, vol: { top: .16, side: .12, end: -.03 }, tip: { t: .4, p: 1.4, in: .08 }, accent: 22 }); pony(B, { soort: "schuin", zij: 1, tot: 14, van: 28, naar: 72, off: .14 }); });

  /* krullen */
  function krul(B, o) { /* pijpenkrullen rond een kern */
    los(B, { part: o.part || 0, face: (o.face || 60) + 9, f: 6.6, s: 6.2, b: 5.75, vol: { top: o.top * .5, side: .02, end: 0 }, lagen: [[24, .03, .07]], accent: 0 });
    var G = { L: [], R: B.R, rij: Bouw.prototype.rij, lok: Bouw.prototype.lok }, g = los(G, { part: o.part || 0, face: o.face || 60, f: o.f, b: o.b, s: (o.f + o.b) / 2, vol: { top: o.top, side: o.zij, end: o.end }, lagen: [[2, .03, .05]], accent: 0 }), n = o.n, li, i;
    for (li = 0; li < 3; li++) for (i = 0; i < n / 3; i++) { var s = i % 2 ? 1 : -1, k = ((i >> 1) + li * .33) / (n / 6 - .4), a = mix((o.face || 60) * RAD, Math.PI + .02, Math.min(1, k)) - (k < .12 ? .06 : 0), P = resample(g(s * a, .05 + li * .11, li * o.laag * (.6 + .5 * B.R()), 0), 46), cut = Math.round(mix(0, li * 6, B.R())); P = P.slice(cut);
      spiraal(B, P, o.r * (.85 + .35 * B.R()), o.sp, { zone: s * a, face: a < 1.4 ? 1 : 0, start: li ? .0 : .12 }); }
    kruin2(B, .12); if (!o.pony) randje(B, .105);
  }
  function kruin2(B, r) { bol(B, function (d) { var h = hl(d); if (h < 6 || Math.asin(d[1]) / RAD < 40) return null; return [on(d, .13), d, 1]; }, 190, r); }
  function spiraal(B, P, r, pitch, o) {
    var Q = resample(P, 90), n = 90, len = Q.len, O = [], a0 = B.R() * 6.28, sg = B.R() < .5 ? -1 : 1, i, u0 = null; for (i = 0; i < n; i++) { var d = norm(add(Q[Math.min(n - 1, i + 1)], Q[Math.max(0, i - 1)], -1)), u = u0 ? norm(add(u0, d, -dot(u0, d))) : norm(cross(d, [.2, .1, 1])), v = cross(d, u), t = i / (n - 1), rr = r * ss(o.start || 0, (o.start || 0) + .28, t) * mix(1, .75, ss(.8, 1, t)), a = a0 + sg * len * t / pitch * 6.283; u0 = u; O.push(add(add(Q[i], u, Math.cos(a) * rr), v, Math.sin(a) * rr)); }
    /* in stukken, zodat elke winding genoeg punten krijgt */
    var turns = len / pitch, st = Math.max(1, Math.round(turns / 3.4)), k; for (k = 0; k < st; k++) { var A = O.slice(Math.max(0, Math.floor(k * n / st) - 3), Math.min(n, Math.floor((k + 1) * n / st) + 3)), first = k === 0, last = k === st - 1; B.lok(A, r * .92, r * .62, { wave: 0, rt: first ? .5 : 0, tip: last ? .72 : .995, tp: last ? 1.8 : 8, sq: 2.1, zone: o.zone, face: o.face, nrm: (function (Q) { return function (p) { var b = 9, c = p; for (var i = 0; i < n; i += 3) { var d = dist(p, Q[i]); if (d < b) { b = d; c = Q[i]; } } return norm(add(p, c, -1)); }; })(Q) }); }
  }
  K("krul-lang", function (B) { krul(B, { part: .1, f: 4.3, b: 4.0, top: .12, zij: .14, end: .12, n: 54, r: .1, sp: .44, laag: .5 }); }, { slag: 0 });
  K("krul-half", function (B) { krul(B, { part: .16, f: 5.05, b: 4.95, top: .16, zij: .2, end: .18, n: 58, r: .1, sp: .42, laag: .32 }); }, { slag: 0 });
  K("krul-bob", function (B) { krul(B, { part: .2, f: 5.65, b: 5.65, top: .18, zij: .22, end: .16, n: 62, r: .1, sp: .4, laag: .2 }); }, { slag: 0 });
  K("krul-pony", function (B) { krul(B, { pony: 1, part: 0, f: 5.1, b: 4.9, top: .15, zij: .18, end: .16, n: 56, r: .1, sp: .42, laag: .32 }); for (var i = 0; i < 13; i++) { var u = i / 12 * 2 - 1, r = H(0, u * 38, 66), e = H(0, u * 52, 16 + 4 * B.R()), P = arc(r, H(0, u * 46, 44), e, function (t) { return .05 + .13 * ss(0, .5, t); }, 16); spiraal(B, P, .075, .22, { zone: u, face: 1 }); } }, { slag: 0 });
  K("krul-kort", function (B) { var f = function (d) { var h = hl(d); if (h < 2) return null; var top = ss(20, 70, Math.asin(d[1]) / RAD); return [on(d, mix(.07, .24, top)), d, mix(.85, 1.1, top)]; }; cap(B); bol(B, f, 250, .125); randje(B, .1); }, { slag: 0 });
  function cap(B) { kruin(B, { lagen: [[28, .03, .05, 1]] }); }
  function wolk(rx, ry, rz, cy, lo) { return function (d) { var p = [d[0] * rx, cy + d[1] * ry, C[2] - .05 + d[2] * rz], q = norm(add(p, C, -1)), h = hl(q), fr = d[2] > 0; if (p[1] < lo) return null; if (h < 6 && fr && Math.abs(Math.atan2(q[0], q[2])) / RAD < 72) return null; if (h < -30) return null; return [p, d, 1]; }; }
  K("afro", function (B) { cap(B); bol(B, wolk(1.22, 1.12, 1.14, 7.02, 5.85), 330, .15); bol(B, wolk(1.0, .95, .95, 7.02, 6.0), 130, .17); randje(B, .135); }, { slag: 0, cam: [6.5, 1.06] });
  K("afro-kort", function (B) { cap(B); bol(B, wolk(.96, .97, .98, 6.92, 6.05), 300, .115); randje(B, .11); }, { slag: 0 });
  function randje(B, r) { bol(B, function (d) { return null; }, 0, r); for (var i = 0; i < 68; i++) { var az = mix(-106, 106, (i >> 1) / 33 + (i % 2) * .015), d = H(0, az, tab(LINE, Math.abs(az)) + (i % 2 ? 13 : 3)), c = on(d, i % 2 ? .13 : .06); (function (d, c) { var t = 0; bol(B, function () { return t++ ? null : [c, norm(add(d, [0, .3, 0], 1)), 1]; }, 1, r); })(d, c); } }
  K("puffs", function (B) { [-1, 1].forEach(function (s) { var T = H(0, s * 112, 42); strakZij(B, s, T); var c = on(T, .4); band(B, on(T, .08), T, .17); bol(B, function (d) { return [add(c, d, .42), d, 1]; }, 85, .13); }); }, { slag: 0, cam: [6.6, 1.05] });
  K("puff-hoog", function (B) { var T = H(0, 180, 74); strak(B, T, { vol: .02 }); var c = on(T, .42); band(B, on(T, .07), T, .22); bol(B, function (d) { return [[c[0] + d[0] * .62, c[1] + d[1] * .48, c[2] + d[2] * .58], d, 1]; }, 130, .14); }, { slag: 0, cam: [6.8, 1.06] });
  K("krul-staart", function (B) { var T = H(0, 180, 56); strak(B, T, { vol: .03 }); band(B, on(T, .1), T, .14); var c = on(T, .2); for (var i = 0; i < 26; i++) { var an = i * 2.4, q = Math.sqrt((i + .5) / 26) * .36, o = [Math.cos(an) * q, 0, Math.sin(an) * q]; spiraal(B, cat([on(T, .05), c, add([0, 7.55, -1.08], o, .9), add([0, 6.7, -1.2], o, 1.25), add([0, 5.6 + .8 * B.R(), -1.12], o, 1.3)], 60), .085, .27, { zone: 3 }); } }, { slag: 0 });
  /* ---------- shaders ---------- */
  var HEAD = "#version 300 es\nprecision highp float;precision highp int;precision highp sampler3D;precision highp sampler2D;\n";
  var HAIRV = HEAD + [
    "in vec2 aV;in vec4 iA;in vec4 iB;in vec4 iC;in vec4 iD;",
    "uniform sampler2D uPos,uNor;uniform mat4 uVP;uniform vec4 uW;", /* uW: slag, groei, zwier, spiegel */
    "out vec3 vP,vN,vT,vH;out vec4 vU;out float vW;flat out vec4 vC;flat out vec4 vD;",
    "const float M=" + (PT - 1) + ".;",
    "vec4 F(sampler2D s,int i){return texelFetch(s,ivec2(clamp(i,0," + (PT - 1) + "),int(iD.z)),0);}",
    "vec4 cr(sampler2D s,float t){float x=clamp(t,0.,1.)*M,a=min(floor(x),M-1.),f=x-a;int i=int(a);vec4 p0=F(s,i-1),p1=F(s,i),p2=F(s,i+1),p3=F(s,i+2);return .5*(2.*p1+(p2-p0)*f+(2.*p0-5.*p1+4.*p2-p3)*f*f+(3.*p1-p0-3.*p2+p3)*f*f*f);}",
    "float hx;",
    "vec4 cen(float t,out vec3 n){",
    "  float wv=iA.y,u=t*uW.y*(1.-.17*hx*wv);vec4 p=cr(uPos,u);vec4 q=cr(uNor,u);n=normalize(q.xyz);",
    "  vec3 d=cr(uPos,min(u+.03,1.)).xyz-cr(uPos,max(u-.03,0.)).xyz;d/=max(length(d),1e-4);vec3 b=normalize(cross(n,d));",
    "  bool hy=iA.z>50.;float s=hy?max(0.,7.75-p.y):t*iA.x-iA.z,W=uW.x,fr=mix(.62,1.02,W);",
    "  float ph=iA.w*mix(.42,.62,W)+(iD.x-.5)*mix(.06,.22,W),a=6.2832*fr*s+ph;",
    "  float A=mix(0.,.118,pow(W,.75))*wv*smoothstep(.3,mix(1.3,1.35,W),s);",
    "  p.xyz+=A*(b*sin(a)+n*(.46+.42*cos(a+mix(.9,.6,W))));",
    "  float sw=uW.z*smoothstep(0.,2.4,s)*smoothstep(.0,2.2,s);p.x+=sw*cos(iA.w)*.0+sw*.5;",
    "  p.w*=mix(1.,.94,W*wv);return p;}",
    "float prof(float t){float k=clamp((t-iB.x)/max(1e-3,1.-iB.x),0.,1.);float a=pow(max(0.,1.-pow(k,iB.y)),.72);float r=pow(smoothstep(-.004,iB.z>.9?.5:.2,t),.7);return max(1e-3,a*mix(1.,r,iB.z));}",
    "void main(){",
    "  hx=0.;float t=aV.y,e=.012;vec3 n,n1,n2;vec4 c=cen(t,n);vec4 c1=cen(min(t+e,1.),n1),c0=cen(max(t-e,0.),n2);",
    "  vec3 T=c1.xyz-c0.xyz;float ds=max(length(T),1e-4);T/=ds;vec3 N=normalize(n-T*dot(n,T)),B=cross(N,T);",
    "  float h=cr(uNor,t*uW.y).w*mix(1.,1.35,hx*iA.y);",
    "  float q=mix(iB.w,2.,smoothstep(.35,1.,t));q=mix(q,2.,hx*iA.y);",
    "  float th=aV.x*6.28318,cx=cos(th),sx=sin(th);float x=sign(cx)*pow(abs(cx),2./q),y=sign(sx)*pow(abs(sx),2./q);",
    "  float pr=prof(t),dp=(prof(min(t+e,1.))-prof(max(t-e,0.)));float w=c.w*pr,hh=h*pr*(y<0.?.6:1.);",
    "  float lobe=1.;if(iC.x>1.5){float a1=t*iA.x*17.+iD.x*40.;lobe=.86+.14*sin(a1)*sin(a1*.37+iD.y*9.)+.08*sin(a1*2.3);w*=lobe;hh*=lobe;}else if(iC.x>.5){float bp=t*iA.x/.17+(cx>0.?0.:.5)+abs(cx)*.32;lobe=pow(abs(sin(3.14159*bp)),.55);w*=.74+.34*lobe;hh*=.74+.34*lobe;}",
    "  vec3 p=c.xyz+B*x*w+N*y*hh;",
    "  vec2 g=vec2(sign(x)*pow(abs(x),q-1.)/max(w,1e-3),sign(y)*pow(abs(y),q-1.)/max(hh,1e-3));float gl2=length(g);",
    "  vec3 nn=normalize(B*g.x+N*g.y-T*(dp/pr/ds)*1.);",
    "  vH=n;vH.x*=uW.w;p.x*=uW.w;nn.x*=uW.w;T.x*=uW.w;",
    "  vP=p;vN=nn;vT=T;vU=vec4(x*sign(1.),t,t*iA.x,mix(1.,lobe,step(.5,iC.x)));vW=w;vC=iC;vD=vec4(iD.xy,y,iB.z);gl_Position=uVP*vec4(p,1.);}"
  ].join("\n");
  var SHADE = [
    "uniform mat4 uLVP;uniform sampler2D uSh;uniform sampler3D uAO;uniform vec3 uL,uEye;uniform float uLR;",
    "const vec3 AM=vec3(-2.6,2.2,-2.2),AS=vec3(5.2,6.4,4.6);",
    "float occ(vec3 p){return texture(uAO,(p-AM)/AS).r;}",
    "float ig(){return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));}",
    "float shd(vec3 p,float k,float bias){vec4 q=uLVP*vec4(p,1.);vec3 c=q.xyz*.5+.5;float a=6.283*ig();float r=0.;",
    " for(int i=0;i<10;i++){float g=a+float(i)*2.4;vec2 o=vec2(cos(g),sin(g))*sqrt((float(i)+.5)/10.)*.011;float d=texture(uSh,c.xy+o).r;r+=exp(-k*max(0.,(c.z-d)*uLR-bias));}return r/10.;}",
    "vec3 cv(vec3 c){return c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);}",
    "vec3 toneS(vec3 c){float m=max(c.r,max(c.g,c.b))+1e-4;float t=cv(vec3(m)).x;vec3 a=c*(t/m),b=cv(c);return pow(clamp(mix(b,a,.2),0.,1.),vec3(1./2.2));}vec3 tone(vec3 c){float m=max(c.r,max(c.g,c.b))+1e-4;float t=cv(vec3(m)).x;vec3 a=c*(t/m),b=cv(c);return pow(clamp(mix(b,a,.55),0.,1.),vec3(1./2.2));}"
  ].join("\n");
  var HAIRF = HEAD + SHADE + [
    "in vec3 vP,vN,vT,vH;in vec4 vU;in float vW;flat in vec4 vC;flat in vec4 vD;out vec4 o;",
    "uniform vec3 uA,uB;uniform vec4 uTk;uniform vec3 uZn;uniform float uRt;",
    "float h1(float n){return fract(sin(n*91.7)*47453.5453);}",
    "float n1(float x){float i=floor(x),f=x-i;f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}",
    "void main(){",
    "  vec3 V=normalize(uEye-vP),T=normalize(vT),N=normalize(vN);float bk=dot(N,V);if(bk<0.)N=normalize(N-V*bk*1.05);vec3 B=normalize(cross(N,T));",
    "  N=normalize(N+normalize(vH)*.55*(1.-step(.5,vC.x)));bk=dot(N,V);if(bk<.02)N=normalize(N-V*(bk-.02));float x=vU.x,t=vU.y,s=vU.z,id=vD.x*97.+vD.y*13.;",
    /* zachte groeven die met de lok meelopen: vorm, geen haren */
    "  float g1=n1(x*3.1+id)+.5*n1(x*6.3+id*2.+s*.25),gd=(n1((x+.06)*3.1+id)+.5*n1((x+.06)*6.3+id*2.+s*.25)-g1);",
    "  N=normalize(N-B*gd*.42*(1.-smoothstep(.75,1.,abs(x))));",
    /* kleur */
    "  float az=abs(vC.y);float zf=smoothstep(1.5,1.1,az),zb=smoothstep(1.75,2.2,az),zs=clamp(1.-zf-zb,0.,1.);if(vC.y>2.95&&vC.y<3.05){zb=1.;zf=zs=0.;}",
    "  float z=clamp(zf*uZn.x+zs*uZn.y+zb*uZn.z,0.,1.),k=0.,st=uTk.y,hT=clamp((7.95-vP.y)/(7.95-uTk.w),0.,1.),tt=vC.y>2.95&&vC.y<3.05?max(hT,.34+.5*t):mix(t,hT,.82),sk=n1(x*2.4+id*3.);",
    "  if(uTk.x>.5){",
    "    if(uTk.x<1.5)k=smoothstep(st+(vD.x-.5)*.3-.06,st+(vD.x-.5)*.3+.4,tt+(sk-.5)*.2)*mix(.45,1.,smoothstep(.25,.55,vD.y+.3*tt));",
    "    else if(uTk.x<2.5)k=smoothstep(st-.1,st+.26,tt+(sk-.5)*.08);",
    "    else if(uTk.x<3.5)k=smoothstep(.43,.88,n1(x*clamp(vW,.04,.3)*36.+id*5.+s*.15)*.82+vD.y*.24)*smoothstep(.0,.1,t)*.9;",
    "    else {k=vC.z*smoothstep(0.,.14,t)*smoothstep(.45,-.25,x*sign(vC.y)*1.-.35*step(vW,.12)+(sk-.5)*.5);}",
    "    k*=uTk.z*(uTk.x>3.5?1.:z);",
    "  }",
    "  vec3 base=mix(sqrt(uA),sqrt(uB),clamp(k,0.,1.));base*=base;",
    "  base=mix(base,uA*.16+vec3(.004,.002,.001),uRt*(1.-smoothstep(.12,.75+.3*vD.x,s))*(1.-step(2.95,vC.y)*step(vC.y,3.05)));",
    "  if(vC.w>.5)base=vec3(.012,.007,.006);",
    "  base*=.88+.24*vD.y;",
    /* getekende strepen: een paar donkere en lichte lijnen per lok, met een spitse kop en staart */
    "  float dk=0.,lt=0.;if(vC.x<.5&&vC.w<.5&&vD.z>-.2){float ln=s/max(t,1e-3),fw=fwidth(x)*vW;",
    "    for(int i=0;i<4;i++){float j=float(i),cl=min(i<2?.95:.7,max(.3,ln*.9)),cs=s/cl+h1(id+j*7.31),ci=floor(cs),q1=h1(id+j*3.3+ci*1.93),q2=h1(id*1.7+j*3.17+ci*2.71),q3=h1(id*2.3+j*5.71+ci*.77);",
    "      float L=mix(.45,.92,q2),u=clamp(fract(cs)/L,0.,1.),c0=(q1*2.-1.)*.7+(q2-.5)*.5*(u-.5);",
    "      float w=(i<2?mix(.0065,.014,q3):mix(.0035,.0065,q3))*pow(max(0.,sin(3.1416*pow(u,.75))),.7)*smoothstep(ln,ln-.12,s)*mix(.4,1.,smoothstep(.05,.16,vW)),m=w<.0008?0.:1.-smoothstep(w-fw*.4,w+fw*.8,abs(x-c0)*vW);",
    "      if(i<2)dk=max(dk,m*step(.38,h1(q1*31.+j)));else lt=max(lt,m*step(.45,h1(q1*17.+j)));}}",
    /* licht */
    "  float lum=dot(base,vec3(.3,.6,.1));",
    "  float sh=shd(vP,2.6,.06);float oc=occ(vP+N*.09)*.5+occ(vP+N*.2)*.45+occ(vP+N*.42)*.45;float ao=exp(-1.55*max(0.,oc-.22));",
    "  float edge=mix(.76,1.,smoothstep(1.02,.62,abs(x)))*mix(.8,1.,smoothstep(-.9,.2,vD.z*1.));edge=mix(edge,1.,.35*smoothstep(.75,1.,t));ao*=edge*mix(.62,1.,vU.w);ao*=mix(.72,1.,smoothstep(0.,.3,s));",
    "  float nl=dot(N,uL),wr=clamp((nl+.38)/1.38,0.,1.);wr*=wr*.35+.65;",
    "  vec3 H=normalize(uL+V);float sj=(vD.x-.5)*.16+(sk-.5)*.1;vec3 T1=normalize(T+N*(-.06+sj)),T2=normalize(T+N*(.12+sj));",
    "  float a1=dot(T1,H),a2=dot(T2,H);float s1=pow(max(0.,1.-a1*a1),46.),s2=pow(max(0.,1.-a2*a2),9.);float nv=max(0.,dot(N,V));float gate=smoothstep(-.15,.5,nl)*smoothstep(.0,.45,nv);",
    "  vec3 key=vec3(3.0,2.86,2.68),c=base*wr*key*sh*.235;",
    "  c+=(vec3(.03,.026,.022)*(.4+lum*.9)+base*.2)*s1*gate*sh*ao;c+=(base*.42+.002)*s2*gate*sh*ao;",
    "  c+=base*mix(vec3(.33,.29,.27),vec3(.66,.70,.78),N.y*.5+.5)*ao*.34;",
    "  vec3 L2=normalize(cross(vec3(0.,1.,0.),V)*-.8+vec3(0.,.35,0.)-V*.5);c+=(base*.8+.012)*pow(1.-nv,2.6)*clamp(dot(N,L2)*.8+.2,0.,1.)*1.25*ao;",
    "  c*=mix(1.,.36,dk);c+=(base*.42+vec3(.012,.011,.01))*lt*(1.-dk)*mix(.35,1.,sh)*ao;",
    "  o=vec4(tone(c),1.);}"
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
    "    float sc=smoothstep(-3.,1.6,hl)*smoothstep(5.7,5.95,vP.y)*uBald;b=mix(b,uA*.42+vec3(.003,.002,.0015),sc*.97);",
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
    var small = opt.small, i, k;
    function prog(v, f, attrs) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (s) { var x = gl.createShader(s[0]); gl.shaderSource(x, s[1]); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); });
      attrs.forEach(function (a, i) { gl.bindAttribLocation(p, i, a); });
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
      return { p: p, u: u };
    }
    var HA = ["aV", "iA", "iB", "iC", "iD"], pHair, pHairD, pSkin, pSkinD, pBg, pLash;
    try {
      pHair = prog(HAIRV, HAIRF, HA); pHairD = prog(HAIRV, DEPF, HA); pSkin = prog(SKINV, SKINF, ["aP", "aN", "aM"]); pSkinD = prog(SKINV, DEPF, ["aP", "aN", "aM"]);
      pBg = prog(BGV, BGF, []); pLash = prog(LASHV, LASHF, ["aP"]);
    } catch (e) { if (window.console) console.error(e); return null; }
    function buf(data, type) { var b = gl.createBuffer(); gl.bindBuffer(type || gl.ARRAY_BUFFER, b); gl.bufferData(type || gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }
    function attr(i, n, b, st, of, dv) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, st || 0, of || 0); if (dv) gl.vertexAttribDivisor(i, 1); }

    /* hoofd + mantel in één net */
    var H0 = decode(), HN = normals(H0.P, H0.I, 4), nh = H0.P.length / 4, K = cape(), nk = K.P.length / 4, KN = normals(K.P, K.I, 4), c0 = 97;
    for (i = 0; i < nk; i += c0) for (k = 0; k < 3; k++) { var m0 = (KN[i * 3 + k] + KN[(i + c0 - 1) * 3 + k]) / 2; KN[i * 3 + k] = KN[(i + c0 - 1) * 3 + k] = m0; }
    var P = new Float32Array((nh + nk) * 4), N = new Float32Array((nh + nk) * 3), AM = new Float32Array((nh + nk) * 2), I = new Uint32Array(H0.I.length + K.I.length);
    P.set(H0.P); P.set(K.P, nh * 4); N.set(HN); N.set(KN, nh * 3); I.set(H0.I); for (i = 0; i < K.I.length; i++) I[H0.I.length + i] = K.I[i] + nh;
    for (i = 0; i < nh; i++) { var dv = norm([P[i * 4] - C[0], P[i * 4 + 1] - C[1], P[i * 4 + 2] - C[2]]); AM[i * 2 + 1] = P[i * 4 + 1] < 5.7 ? -30 : hl(dv); }
    for (i = nh; i < nh + nk; i++) AM[i * 2] = 1;
    var PP = [], PN = [];
    /* oren tellen als vlak, anders blijft het haar eraan haken */
    for (i = 0; i < nh + nk; i++) if (i >= nh || P[i * 4 + 1] > (Math.abs(P[i * 4]) > .56 ? 5.75 : 5.25)) {
      var ex = P[i * 4], ey = P[i * 4 + 1], el = mix(.69, .735, ss(6, 6.4, ey)), er = i < nh && ey < 6.98 && ey > 5.98 && Math.abs(ex) > el;
      PP.push(er ? (ex < 0 ? -el : el) : ex, ey, P[i * 4 + 2]); if (er) PN.push(ex < 0 ? -1 : 1, 0, 0); else PN.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]);
    }
    var FLD = field(PP, PN); tables(FLD);
    var vaoS = gl.createVertexArray(); gl.bindVertexArray(vaoS); attr(0, 4, buf(P)); attr(1, 3, buf(N)); attr(2, 2, buf(AM)); buf(I, gl.ELEMENT_ARRAY_BUFFER);

    var R = rng(11), vaoB = gl.createVertexArray();
    /* wenkbrauwen en wimpers, als fijne haartjes op het gezicht */
    function faceZ(x, y) {
      var best = -9;
      for (var i = 0; i < H0.I.length; i += 3) {
        var a = H0.I[i] * 4, b = H0.I[i + 1] * 4, c = H0.I[i + 2] * 4, P = H0.P;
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

    /* lok: basisnet, daarna per lok een exemplaar */
    function net(rows, cols) {
      var V = [], X = [], r, c; for (r = 0; r <= rows; r++) for (c = 0; c <= cols; c++) V.push(c / cols, r / rows);
      for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) { var a = r * (cols + 1) + c, b = a + cols + 1; X.push(a, b, b + 1, a, b + 1, a + 1); }
      return { v: buf(new Float32Array(V)), i: buf(new Uint16Array(X), gl.ELEMENT_ARRAY_BUFFER), n: X.length };
    }
    gl.bindVertexArray(null);
    var NL = net(small ? 34 : 48, small ? 12 : 16), NS = net(small ? 14 : 20, small ? 8 : 10);
    var cache = {}, order = [];
    function tex2(data, w, h) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, data); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (f) { gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST); }); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (f) { gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE); }); return t; }
    /* ruimtelijke dichtheid: geeft zachte schaduw waar haar dicht op elkaar zit */
    var OX = 48, OY = 58, OZ = 42, OM = [-2.6, 2.2, -2.2], OS = [5.2, 6.4, 4.6], solid = new Float32Array(OX * OY * OZ);
    for (var z = 0; z < OZ; z++) for (var y = 0; y < OY; y++) for (var x = 0; x < OX; x++) { var fp = FLD.sample([OM[0] + (x + .5) / OX * OS[0], OM[1] + (y + .5) / OY * OS[1], OM[2] + (z + .5) / OZ * OS[2]]); solid[x + OX * (y + OY * z)] = clamp(.5 - fp[3] / .12, 0, 1); }
    function blur(D) { for (var ax = 0; ax < 3; ax++) { var st = [1, OX, OX * OY][ax], S = new Float32Array(D), n = D.length; for (var i = st; i < n - st; i++) D[i] = (S[i - st] + S[i] * 2 + S[i + st]) / 4; } }
    function density(L) {
      var D = new Float32Array(solid), i, j, c = [OX / OS[0], OY / OS[1], OZ / OS[2]], cell = 1 / (c[0] * c[1] * c[2]);
      L.forEach(function (l) { var ds = l.len / (PT - 1); for (j = 0; j < PT; j++) { var t = j / (PT - 1), pf = t > l.tip ? Math.pow(Math.max(0, 1 - Math.pow((t - l.tip) / (1 - l.tip + 1e-3), l.tp)), 1.4) : 1, v = 3.0 * l.w[j] * l.h[j] * ds * pf / cell, nw = Math.max(1, Math.round(l.w[j] * 2 / .11)), p = l.p[j], a = l.p[Math.min(PT - 1, j + 1)], b = l.p[Math.max(0, j - 1)], T = norm(add(a, b, -1)), B = cross(l.n[j], T);
        for (i = 0; i < nw; i++) { var q = add(p, B, nw > 1 ? (i / (nw - 1) * 2 - 1) * l.w[j] * .8 : 0), x = Math.floor((q[0] - OM[0]) * c[0]), y = Math.floor((q[1] - OM[1]) * c[1]), z = Math.floor((q[2] - OM[2]) * c[2]); if (x >= 0 && y >= 0 && z >= 0 && x < OX && y < OY && z < OZ) D[x + OX * (y + OY * z)] += v / nw; } } });
      for (i = 0; i < D.length; i++) D[i] = Math.min(1, D[i]); blur(D); blur(D);
      var U = new Uint8Array(D.length); for (i = 0; i < D.length; i++) U[i] = Math.round(clamp(D[i], 0, 1) * 255);
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, OX, OY, OZ, 0, gl.RED, gl.UNSIGNED_BYTE, U);
      [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (f) { gl.texParameteri(gl.TEXTURE_3D, f, gl.LINEAR); }); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R].forEach(function (f) { gl.texParameteri(gl.TEXTURE_3D, f, gl.CLAMP_TO_EDGE); }); return t;
    }
    function pack(L) {
      var long = L.filter(function (l) { return l.len > .62; }), kort = L.filter(function (l) { return l.len <= .62; }), A = long.concat(kort), n = A.length, a = new Float32Array(PT * n * 4), b = new Float32Array(PT * n * 4), ins = new Float32Array(n * 16), lo = 9;
      A.forEach(function (l, i) {
        for (var j = 0; j < PT; j++) { var o = (i * PT + j) * 4; a[o] = l.p[j][0]; a[o + 1] = l.p[j][1]; a[o + 2] = l.p[j][2]; a[o + 3] = l.w[j]; b[o] = l.n[j][0]; b[o + 1] = l.n[j][1]; b[o + 2] = l.n[j][2]; b[o + 3] = l.h[j]; lo = Math.min(lo, l.p[j][1]); }
        ins.set([l.len, l.wave, l.ws, l.ph, l.tip, l.tp, l.rt, l.sq, l.kind, l.zone, l.face, l.dark, l.r1, l.r2, i, 0], i * 16);
      });
      var ib = buf(ins), G = [[NL, 0, long.length], [NS, long.length, kort.length]].filter(function (g) { return g[2]; }).map(function (g) {
        var va = gl.createVertexArray(); gl.bindVertexArray(va); attr(0, 2, g[0].v); for (var j = 0; j < 4; j++) attr(j + 1, 4, ib, 64, g[1] * 64 + j * 16, true); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g[0].i); gl.bindVertexArray(null); return { va: va, n: g[2], e: g[0].n };
      });
      return { pos: tex2(a, PT, n), nor: tex2(b, PT, n), g: G, ib: ib, lo: lo, n: n };
    }
    function free(m) { gl.deleteTexture(m.pos); gl.deleteTexture(m.nor); if (m.ao) gl.deleteTexture(m.ao); gl.deleteBuffer(m.ib); m.g.forEach(function (g) { gl.deleteVertexArray(g.va); }); }
    function model(id) {
      if (cache[id]) { order.splice(order.indexOf(id), 1); order.push(id); return cache[id]; }
      var s = STIJL[id] || STIJL[Object.keys(STIJL)[0]], B = new Bouw(s.seed || 11), t0 = performance.now(); s.maak(B);
      var m = pack(B.L); m.ao = density(B.L); m.s = s; m.ms = performance.now() - t0; cache[id] = m; order.push(id);
      while (order.length > 10) { var o = order.shift(); if (o === cur) { order.push(o); continue; } free(cache[o]); delete cache[o]; }
      return m;
    }
    var cur = null, M0 = null;

    /* schaduwkaart */
    var SS = small ? 1024 : 2048, shT = gl.createTexture(), shF = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, shT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SS, SS, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (f) { gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST); }); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (f) { gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shT, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    /* toestand */
    var S = null, now = null, yaw = -.5, yawT = -.5, pit = .04, grow = 1, growT = 1, sway = 0, swv = 0, dist0 = 0, camY = 6.2, camD = 1, raf = 0, paused = false, last = 0, drag = null, lost = false, W = 0, H = 0, dirty = true;
    var TECH = { effen: 0, balayage: 1, ombre: 2, highlights: 3, gezicht: 4 };
    function view(s) { return { a: lin(s.a), b: lin(s.b), skin: lin(s.skin), slag: s.slag, strength: s.strength, start: s.start, zone: s.zone.slice(), root: s.root, tech: TECH[s.tech] || 0 }; }
    function ease(o, t, k) { ["slag", "strength", "start", "root"].forEach(function (n) { o[n] = mix(o[n], t[n], k); }); ["a", "b", "skin", "zone"].forEach(function (n) { for (var i = 0; i < 3; i++) o[n][i] = mix(o[n][i], t[n][i], k); }); o.tech = t.tech; }
    function off(o, t) { var d = 0; ["slag", "strength", "start", "root"].forEach(function (n) { d += Math.abs(o[n] - t[n]); }); ["a", "b", "skin", "zone"].forEach(function (n) { for (var i = 0; i < 3; i++) d += Math.abs(o[n][i] - t[n][i]); }); return d; }

    function hair(pr, m, c, vp, dep) {
      gl.useProgram(pr.p); var u = pr.u; gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform4f(u.uW, c.slag * .84, grow, sway, S.flip ? -1 : 1);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, m.pos); gl.uniform1i(u.uPos, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, m.nor); gl.uniform1i(u.uNor, 1);
      m.g.forEach(function (g) { gl.bindVertexArray(g.va); gl.drawElementsInstanced(gl.TRIANGLES, g.e, gl.UNSIGNED_SHORT, 0, g.n); });
    }
    function light(u, eye, L, lvp) { gl.uniform3fv(u.uEye, eye); gl.uniform3fv(u.uL, L); gl.uniformMatrix4fv(u.uLVP, false, lvp); gl.uniform1f(u.uLR, 8); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, shT); gl.uniform1i(u.uSh, 2); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_3D, M0.ao); gl.uniform1i(u.uAO, 3); }
    function draw(w, h, ya, c, clean) {
      var fov = .42, as = w / h, need = Math.max(1, .86 / as), D = 8.6 * camD * need, cy = camY, sp = Math.sin(pit), cp = Math.cos(pit), eye = [Math.sin(ya) * cp * D, cy + sp * D + .15, .3 + Math.cos(ya) * cp * D], vp = mul(persp(fov, as, 2, 40), look(eye, [0, cy, .3]));
      var L = norm([Math.sin(ya - .72) * .8, .74, Math.cos(ya - .72) * .8]), lc = [0, 5.7, .2], lvp = mul(ortho(2.9, .5, 8.5), look([lc[0] + L[0] * 4.4, lc[1] + L[1] * 4.4, lc[2] + L[2] * 4.4], lc));
      var ear = M0.s.oor === undefined ? 1 : M0.s.oor;
      gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.viewport(0, 0, SS, SS); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
      hair(pHairD, M0, c, lvp, true); gl.useProgram(pSkinD.p); gl.uniformMatrix4fv(pSkinD.u.uVP, false, lvp); gl.uniform1f(pSkinD.u.uEar, ear); gl.bindVertexArray(vaoS); gl.drawElements(gl.TRIANGLES, I.length, gl.UNSIGNED_INT, 0);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, clean || null); gl.viewport(0, 0, w, h); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
      gl.depthMask(false); gl.disable(gl.DEPTH_TEST); gl.useProgram(pBg.p); gl.uniform3f(pBg.u.uTop, .965, .925, .862); gl.uniform3f(pBg.u.uBot, .80, .715, .60); gl.bindVertexArray(vaoB); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
      var u = pSkin.u; gl.useProgram(pSkin.p); light(u, eye, L, lvp); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform1f(u.uEar, ear); gl.uniform3fv(u.uSkin, c.skin); gl.uniform3fv(u.uA, c.a); gl.uniform3f(u.uCape, .007, .019, .037); gl.uniform1f(u.uBald, M0.s.kaal === undefined ? 1 : M0.s.kaal);
      gl.bindVertexArray(vaoS); gl.drawElements(gl.TRIANGLES, I.length, gl.UNSIGNED_INT, 0);
      /* wenkbrauwen en wimpers */
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.useProgram(pLash.p); u = pLash.u; gl.uniformMatrix4fv(u.uVP, false, vp); gl.bindVertexArray(vaoL);
      gl.uniform4f(u.uC, .1 + Math.sqrt(c.a[0]) * .42, .07 + Math.sqrt(c.a[1]) * .42, .055 + Math.sqrt(c.a[2]) * .42, .74); gl.drawArrays(gl.TRIANGLES, 0, nBrow); gl.uniform4f(u.uC, .05, .035, .03, .95); gl.drawArrays(gl.TRIANGLES, nBrow, nLash); gl.disable(gl.BLEND);
      u = pHair.u; gl.useProgram(pHair.p); light(u, eye, L, lvp);
      gl.uniform3fv(u.uA, c.a); gl.uniform3fv(u.uB, c.b); gl.uniform4f(u.uTk, c.tech, c.start, c.strength, Math.min(6.2, M0.lo)); gl.uniform3fv(u.uZn, c.zone); gl.uniform1f(u.uRt, c.root); hair(pHair, M0, c, vp);
      gl.bindVertexArray(null);
    }
    function size() { var r = Math.min(window.devicePixelRatio || 1, small ? 2 : 2), w = Math.max(2, Math.round(cv.clientWidth * r)), h = Math.max(2, Math.round(cv.clientHeight * r)); if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h; dirty = true; } }
    /* camera past zich aan de lengte van het kapsel aan */
    function cam() { var lo = clamp(M0.lo, 3.1, 5.4), k = (5.4 - lo) / 2.3; return M0.s.cam || [mix(6.5, 5.95, k), mix(.93, 1.13, k)]; }
    function tick(t) {
      raf = 0; if (paused || lost || !S) return; var dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
      var g = view(S), k = 1 - Math.exp(-dt * 11), c = cam(), y0 = yaw;
      if (off(now, g) > .002) { ease(now, g, k); dirty = true; } else ease(now, g, 1);
      if (Math.abs(yawT - yaw) > .0008) { yaw += (yawT - yaw) * (1 - Math.exp(-dt * (drag ? 22 : 6.5))); dirty = true; }
      if (grow < 1) { grow = Math.min(1, grow + dt / .5); dirty = true; }
      if (Math.abs(c[0] - camY) + Math.abs(c[1] - camD) > .001) { camY = mix(camY, c[0], 1 - Math.exp(-dt * 6)); camD = mix(camD, c[1], 1 - Math.exp(-dt * 6)); dirty = true; }
      /* haar zwiert na bij het draaien */
      if (opt.motion) { var f = -(yaw - y0) / dt * .035; swv += ((f - sway) * 60 - swv * 7) * dt; sway = clamp(sway + swv * dt, -.18, .18); if (Math.abs(sway) + Math.abs(swv) > .0015) dirty = true; else sway = swv = 0; }
      size(); if (dirty) { dirty = false; var gg = grow; grow = 1 - Math.pow(1 - gg, 3); grow = mix(.25, 1, grow); draw(W, H, yaw, now); grow = gg; }
      raf = requestAnimationFrame(tick);
    }
    function wake() { if (!raf && !paused && !lost) { last = performance.now(); raf = requestAnimationFrame(tick); } }

    cv.addEventListener("pointerdown", function (e) { drag = { x: e.clientX, y: yawT }; cv.setPointerCapture(e.pointerId); if (opt.onGrab) opt.onGrab(); wake(); });
    cv.addEventListener("pointermove", function (e) { if (drag) { yawT = drag.y - (e.clientX - drag.x) * .0085; wake(); } });
    ["pointerup", "pointercancel"].forEach(function (n) { cv.addEventListener(n, function () { drag = null; }); });
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); lost = true; if (opt.onLost) opt.onLost(); });
    var api = {
      set: function (s, instant) {
        var nieuw = !S || s.cut !== S.cut || s.flip !== S.flip; S = Object.assign({}, s);
        if (nieuw || cur !== s.cut) { cur = s.cut; M0 = model(cur); if (!instant && opt.motion) grow = 0; }
        if (!now || instant) { now = view(S); grow = 1; var c = cam(); camY = c[0]; camD = c[1]; }
        dirty = true; wake(); return Promise.resolve();
      },
      turn: function (a) { var d = a - yawT; d = Math.atan2(Math.sin(d), Math.cos(d)); yawT += d; if (!opt.motion) yaw = yawT; wake(); },
      settle: function () { now = view(S); grow = 1; sway = swv = 0; var c = cam(); camY = c[0]; camD = c[1]; dirty = true; },
      warm: function () { },
      resize: function () { dirty = true; wake(); },
      pause: function (p) { paused = p; if (p && raf) { cancelAnimationFrame(raf); raf = 0; } else if (!p) { dirty = true; wake(); } },
      info: function () { return { lokken: M0.n, ms: M0.ms, lo: M0.lo }; },
      shot: function (w, h, a, type) {
        var ss2 = 2, fw = w * ss2, fh = h * ss2, rb = gl.createRenderbuffer(), db = gl.createRenderbuffer(), fb = gl.createFramebuffer(), t = document.createElement("canvas"), g2, im, x, y;
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, fw, fh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb);
        gl.bindRenderbuffer(gl.RENDERBUFFER, db); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, fw, fh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, db);
        draw(fw, fh, a, now, fb); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); var px = new Uint8Array(fw * fh * 4); gl.readPixels(0, 0, fw, fh, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(rb); gl.deleteRenderbuffer(db);
        t.width = w; t.height = h; g2 = t.getContext("2d"); im = g2.createImageData(w, h);
        for (y = 0; y < h; y++) for (x = 0; x < w; x++) for (var c = 0; c < 3; c++) { var s = 0; for (var j = 0; j < ss2; j++) for (var i = 0; i < ss2; i++) s += px[((fh - 1 - (y * ss2 + j)) * fw + x * ss2 + i) * 4 + c]; im.data[(y * w + x) * 4 + c] = s / ss2 / ss2; im.data[(y * w + x) * 4 + 3] = 255; }
        g2.putImageData(im, 0, 0); dirty = true; return t.toDataURL(type || "image/jpeg", .86);
      }
    };
    return api;
  };
})();
