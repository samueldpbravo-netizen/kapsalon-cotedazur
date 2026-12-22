/*
  Kapsel in 3D. Zonder bibliotheek: WebGL2, een hoofd (js/hoofd.js, MakeHuman, CC0) en per kapsel één volledig haarmodel
  met echte haartextuur (map haar3d). Lengte, volume, kleur en techniek gebeuren op de videokaart.
  Herkomst en licenties van de modellen: README.md en juridische-info.html.
  Eenheid: 1 = 10 cm. Neus wijst naar +z.
*/
(function () {
  "use strict";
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

  /* ---------- shaders ---------- */
  var HEAD = "#version 300 es\nprecision highp float;precision highp sampler3D;precision highp sampler2D;\n";
  var HAIRV = HEAD + [
    "in vec3 aP;in vec4 aN;in vec4 aD;in vec2 aU;in vec2 aX;",
    "uniform sampler3D uF;uniform mat4 uVP;uniform vec3 uEye;uniform float uOrtho,uLag,uFlip,uUv,uIn;uniform vec4 uG,uW;",
    /* uG: verlengen, draaipunt, volume, gladde vorm | uW: slag, slagen per dm, - , onderkant */
    "out vec3 vP,vN,vT,vO;out vec2 vU;out vec4 vX;",
    "const vec3 M=vec3(-2.8,2.5,-2.3),S=vec3(5.6,6.2,5.0);",
    "vec4 fld(vec3 p){vec4 f=texture(uF,(p-M)/S);vec3 q=clamp(p,M+.05,M+S-.05);float o=length(p-q);return vec4(normalize(f.xyz*2.-1.),f.w-.5+o);}",
    "void main(){",
    "  vec3 p=aP*vec3(6.)+vec3(0.,4.,0.),N=normalize(aN.xyz),T=normalize(aD.xyz);float g=aD.w*5.,ao=aN.w;vO=p;",
    "  vec4 f=fld(p);float d0=max(0.,f.w);",
    /* volume: verder van of dichter bij de hoofdhuid */
    "  p+=f.xyz*uG.z*(uG.z>0.?smoothstep(.0,.5,g)*(.35+.65*smoothstep(5.,7.2,p.y)):d0*.8*smoothstep(4.9,6.2,p.y));",
    /* langer: onder het draaipunt uitrekken */
    "  p.y=min(p.y,uG.y+(p.y-uG.y)*mix(1.,uG.x,smoothstep(0.,.35,uG.y-p.y)));",
    /* slag */
    "  if(uW.x>.0){vec3 B=normalize(cross(N,T));float ph=p.y*uW.y*6.283+p.x*2.2+p.z*1.6+aX.x*2.5;float e=smoothstep(.25,1.25,g);p+=(B*sin(ph)+N*cos(ph)*.55)*uW.x*e;T=normalize(T-B*cos(ph)*uW.x*uW.y*4.5*e*sign(T.y+.0001)*-1.);}",
    /* niet door hoofd of schouders */
    "  float mn=mix(.012,.02+.09*ao,smoothstep(5.6,5.1,p.y));f=fld(p);if(f.w<mn)p+=f.xyz*(mn-f.w);f=fld(p);if(f.w<mn)p+=f.xyz*(mn-f.w);",
    "  float an=uLag*smoothstep(6.6,3.6,p.y)*.5;float cs=cos(an),sn=sin(an);p.xz=vec2(cs*p.x+sn*p.z,cs*p.z-sn*p.x);",
    "  p.x*=uFlip;N.x*=uFlip;T.x*=uFlip;",
    "  vP=p;vN=N;vT=T;vU=vec2(aU.x,1.-aU.y/1.)*1.;vU=aU*uUv;vU.y=1.-vU.y;vX=vec4(aX.x,aX.y,ao,g);gl_Position=uVP*vec4(p,1.);}"
  ].join("\n");
  var SHADE = [
    "uniform mat4 uLVP;uniform sampler2D uSh;uniform vec3 uL,uEye;uniform float uLR;",
    "float shd(vec3 p,float k,float bias){vec4 q=uLVP*vec4(p,1.);vec3 c=q.xyz*.5+.5;float a=6.283*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);float r=0.;",
    " for(int i=0;i<6;i++){float g=a+float(i)*2.4;vec2 o=vec2(cos(g),sin(g))*sqrt((float(i)+.5)/6.)*.0065;float d=texture(uSh,c.xy+o).r;r+=exp(-k*max(0.,(c.z-d)*uLR-bias));}return r/6.;}",
    "vec3 cv(vec3 c){return c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);}",
    "vec3 tone(vec3 c){float m=max(c.r,max(c.g,c.b))+1e-4;float t=cv(vec3(m)).x;vec3 a=c*(t/m),b=cv(c);return pow(clamp(mix(b,a,.4),0.,1.),vec3(1./2.2));}"
  ].join("\n");
  var CUT = [
    "in vec3 vP,vN,vT,vO;in vec2 vU;in vec4 vX;uniform sampler2D uTx;uniform vec4 uC;uniform float uIn;",
    /* uC: snijlijn, rafel, aan */
    "float h1(float n){return fract(sin(n*91.7)*47453.5453);}",
    "float tri(float x){return 1.-abs(fract(x)*2.-1.);}",
    "float alpha(vec4 t,float j){float a=t.a;if(uC.z>.5){float d=vO.y-uC.x-(j-.25)*uC.y;a*=smoothstep(-.02,uC.y*.55+.02,d+ (t.r-.5)*uC.y*.5);}",
    "  if(uIn<1.){float n=t.r*.45+.55*h1(floor(vU.x*70.)+floor(vU.y*9.)*13.);a*=smoothstep(n-.18,n+.02,uIn*1.2);}return a;}"
  ].join("\n");
  var HAIRF = HEAD + SHADE + "\n" + CUT + "\n" + [
    "out vec4 o;uniform vec3 uA,uB;uniform vec4 uTk,uZn,uSt;uniform vec2 uRt,uY;uniform float uPass;",
    /* uTk: techniek, begin, sterkte, kaartrand | uZn: voor, zij, achter, spiegel | uRt: donkere wortel, lengte | uY: onder- en bovenkant | uSt: contrast, glans, langs lok, - */
    "void main(){",
    "  vec4 tx=texture(uTx,vU);float D=tx.r,cid=floor(vX.x*255.+.5),r0=h1(cid*.37+1.),j=tri(tx.b+h1(cid*.53)),fo=tri(tx.g+r0);float a=alpha(tx,j);",
    "  vec3 V=normalize(uEye-vP),N=normalize(vN),T=normalize(vT),L=uL;",
    "  vec3 gn=normalize(cross(dFdx(vP),dFdy(vP)));a*=mix(1.,smoothstep(.02,.3,abs(dot(gn,V))),uTk.w);",
    "  if(uPass<.5){float w=max(fwidth(a),.02);a=clamp((a-.5)/w+.5,0.,1.);if(a<.3)discard;}else{a=smoothstep(.16,.62,a);if(a<.02)discard;}",
    "  float r=j,r2=r0;",
    /* plaats langs de lok: 0 = wortel, 1 = punt */
    "  float th=clamp((uY.y-vO.y)/(uY.y-uY.x),0.,1.),t=mix(th,vX.y,uSt.z);",
    "  float az=abs(atan(vP.x,vP.z-.3));float zf=smoothstep(1.35,.95,az),zb=smoothstep(1.75,2.15,az),zs=clamp(1.-zf-zb,0.,1.);",
    "  float z=clamp(zf*uZn.x+zs*uZn.y+zb*uZn.z,0.,1.);",
    "  float s1r=fo;",
    "  float k=0.,st=uTk.y;",
    "  if(uTk.x<.5)k=0.;",
    "  else if(uTk.x<1.5){float jj=(s1r-.5)*.36+(r-.5)*.16+(D-.5)*.08;k=smoothstep(st+jj-.12,st+jj+.42,t)*(.55+.45*smoothstep(.15,.6,s1r*.8+r*.3+.3*smoothstep(.5,1.,t)));}",
    "  else if(uTk.x<2.5){float jj=(r-.5)*.1+(D-.5)*.08;k=smoothstep(st+jj-.12,st+jj+.16,t);}",
    "  else if(uTk.x<3.5){float foil=smoothstep(.60,.84,fo+(r-.5)*.34),fijn=smoothstep(.74,.95,r)*.5;k=max(foil*(.75+.25*r),fijn)*smoothstep(.0,.16,vX.w)*(.75+.25*smoothstep(.0,.6,t));}",
    "  else {float m=smoothstep(.74,.5,az+(r-.5)*.12)*smoothstep(-.1,.25,vP.z);k=m*smoothstep(.02,.14,vX.w);}",
    "  k*=uTk.z*(uTk.x>3.5?1.:z);",
    "  vec3 base=mix(sqrt(uA),sqrt(uB),clamp(k,0.,1.));base*=base;",
    "  base=mix(base,uA*.12+vec3(.004,.002,.001),uRt.x*(1.-smoothstep(.25*uRt.y,uRt.y*(.9+.3*r),vX.w)));",
    "  float dt=clamp(.5+(D-.5)*uSt.x,0.,1.),lt=smoothstep(.04,.42,dot(base,vec3(.3,.6,.1)));base*=mix(mix(.26,.60,lt),mix(1.62,1.24,lt),dt*dt*(3.-2.*dt))*(.88+.24*r2);",
    "  float ndl=dot(N,L),tl=dot(T,L),sl=sqrt(max(0.,1.-tl*tl));float wr=clamp(ndl*.6+.4,0.,1.);",
    "  float sh=shd(vP,3.6,.05);float ao=mix(.2,1.,vX.z)*mix(.6,1.,smoothstep(-.05,.25,vX.w+vX.z*.25));",
    "  vec3 H=normalize(L+V);float jt=(dt-.5)*.34+(r-.5)*.1;vec3 T1=normalize(T+N*(-.10+jt)),T2=normalize(T+N*(.12+jt));",
    "  float a1=dot(T1,H),a2=dot(T2,H);float s1=pow(max(0.,1.-a1*a1),110.),s2=pow(max(0.,1.-a2*a2),16.);",
    "  float lum=dot(base,vec3(.3,.6,.1));base=mix(vec3(lum),base,mix(.94,.80,smoothstep(.10,.42,lum)))*mix(.80,.50,smoothstep(.012,.16,lum));",
    "  vec3 key=vec3(3.1,2.9,2.6),c=base*sl*wr*key*sh*mix(.6,1.,ao)*.56;",
    "  float lit=smoothstep(.0,.55,ndl)*sh*ao*uSt.y*(.2+1.6*dt);c+=((vec3(.017,.014,.011)+base*.62)*s1*2.9+(base*1.1+.0015)*s2*1.25)*lit;",
    "  vec3 L2=normalize(cross(vec3(0.,1.,0.),V)*-.75+vec3(0.,.45,0.)-V*.55);vec3 H2=normalize(L2+V);float b2=dot(T1,H2);",
    "  c+=(base*.95+.003)*pow(max(0.,1.-b2*b2),18.)*clamp(dot(N,L2)*.7+.3,0.,1.)*.85*ao*uSt.y;",
    "  c+=base*mix(vec3(.31,.27,.235),vec3(.64,.61,.57),N.y*.5+.5)*ao*mix(.82,1.2,smoothstep(.05,.3,lum));",
    "  o=vec4(tone(c),a);}"
  ].join("\n");
  var HAIRD = HEAD + CUT + "\nvoid main(){vec4 t=texture(uTx,vU);if(alpha(t,t.b)<.45)discard;}";
  var SKINV = HEAD + "in vec4 aP;in vec3 aN;in vec2 aM;uniform mat4 uVP;uniform float uEar;out vec3 vP,vN;out vec2 vM;out float vLip;void main(){vP=aP.xyz;float el=mix(.695,.74,smoothstep(6.,6.4,vP.y));if(aM.x<.5&&abs(vP.x)>el&&vP.y<6.98&&vP.y>5.98)vP.x=sign(vP.x)*(el+(abs(vP.x)-el)*uEar);vN=aN;vM=aM;vLip=aP.w;gl_Position=uVP*vec4(vP,1.);}";
  var SKINF = HEAD + SHADE + [
    "in vec3 vP,vN;in vec2 vM;in float vLip;out vec4 o;uniform vec3 uSkin,uA,uCape;uniform float uBald,uFlip;uniform sampler2D uCov;",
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
    "    vec3 cd=normalize(vec3(vP.x*uFlip,vP.y,vP.z)-vec3(0.,6.72,.38));float cv=texture(uCov,vec2(atan(cd.x,cd.z)/6.2832+.5,asin(cd.y)/3.1416+.5)).r;",
    "    float sc=smoothstep(-.5,6.,hl+(g-.5)*1.2)*smoothstep(.2,.75,cv)*smoothstep(5.85,6.1,vP.y)*uBald;b=mix(b,uA*(.34+.2*n3(vP*vec3(70.,18.,70.)))+vec3(.003,.002,.0015),sc*.97);",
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

  /* ---------- kapselbestand uitpakken ---------- */
  function unpack(ab) {
    var d = new DataView(ab); if (d.getUint32(0, true) !== 0x3150414b) throw new Error("kapsel");
    var n = d.getUint32(4, true), ni = d.getUint32(8, true), o = 24, V = new Uint8Array(ab, o, n * 20);
    var cov = new Uint8Array(ab, o + n * 20, 64 * 48), io = o + n * 20 + 3072, I = n > 65535 ? new Uint32Array(ab.slice(io, io + ni * 4)) : new Uint32Array(new Uint16Array(ab.slice(io, io + ni * 2)));
    var P = new Float32Array(n * 3); for (var i = 0; i < n; i++) { var q = o + i * 20; P[i * 3] = d.getInt16(q, true) / 32767 * 6; P[i * 3 + 1] = d.getInt16(q + 2, true) / 32767 * 6 + 4; P[i * 3 + 2] = d.getInt16(q + 4, true) / 32767 * 6; }
    return { n: n, uv: d.getFloat32(12, true), lo: d.getFloat32(16, true), hi: d.getFloat32(20, true), V: V, cov: cov, I: I, P: P };
  }

  /* één keer verfijnen (Loop), zodat de omtrek rond is in plaats van hoekig */
  function finer(h) {
    var n = h.n, I = h.I, P = h.P, V = h.V, nt = I.length / 3, i, j, k, wm = new Map(), w = new Uint32Array(n), nw = 0, first = [];
    for (i = 0; i < n; i++) { k = Math.round(P[i * 3] * 3000) + "," + Math.round(P[i * 3 + 1] * 3000) + "," + Math.round(P[i * 3 + 2] * 3000); j = wm.get(k); if (j === undefined) { j = nw++; wm.set(k, j); first.push(i); } w[i] = j; }
    var E = new Map(), ea = [], eb = [], o1 = [], o2 = [], cnt = [], M = new Map(), ma = [], mb = [], me = [], m1 = [], m2 = [], mc = [], T = new Uint32Array(nt * 12);
    function wed(a, b, c) { var x = Math.min(a, b), y = Math.max(a, b), q = x * nw + y, e = E.get(q); if (e === undefined) { e = ea.length; E.set(q, e); ea.push(x); eb.push(y); o1.push(c); o2.push(c); cnt.push(1); } else { o2[e] = c; cnt[e]++; } return e; }
    function mid(a, b, c) { var e = wed(w[a], w[b], w[c]), x = Math.min(a, b), y = Math.max(a, b), q = x * n + y, m = M.get(q); if (m === undefined) { m = ma.length; M.set(q, m); ma.push(x); mb.push(y); me.push(e); m1.push(c); m2.push(c); mc.push(1); } else { m2[m] = c; mc[m]++; } return n + m; }
    for (i = 0; i < nt; i++) { var a = I[i * 3], b = I[i * 3 + 1], c = I[i * 3 + 2], ab = mid(a, b, c), bc = mid(b, c, a), ca = mid(c, a, b); T.set([a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca], i * 12); }
    var WP = new Float32Array(nw * 3), sum = new Float32Array(nw * 3), bs = new Float32Array(nw * 3), val = new Uint16Array(nw), bn = new Uint8Array(nw), ne = ea.length, EP = new Float32Array(ne * 3);
    for (i = 0; i < nw; i++) for (k = 0; k < 3; k++) WP[i * 3 + k] = P[first[i] * 3 + k];
    for (i = 0; i < ne; i++) {
      a = ea[i]; b = eb[i]; var bd = cnt[i] !== 2; val[a]++; val[b]++; if (bd) { if (bn[a] < 9) bn[a]++; if (bn[b] < 9) bn[b]++; }
      for (k = 0; k < 3; k++) { var A = WP[a * 3 + k], B = WP[b * 3 + k]; sum[a * 3 + k] += B; sum[b * 3 + k] += A; if (bd) { bs[a * 3 + k] += B; bs[b * 3 + k] += A; } EP[i * 3 + k] = bd ? (A + B) / 2 : (A + B) * .375 + (WP[o1[i] * 3 + k] + WP[o2[i] * 3 + k]) * .125; }
    }
    var NP = new Float32Array(nw * 3);
    for (i = 0; i < nw; i++) for (k = 0; k < 3; k++) { var p = WP[i * 3 + k], v = val[i], be = v === 3 ? 3 / 16 : 3 / (8 * v); NP[i * 3 + k] = bn[i] ? (bn[i] === 2 ? p * .75 + bs[i * 3 + k] / 8 : p) : p * (1 - v * be) + sum[i * 3 + k] * be; }
    var N = n + ma.length, V2 = new Uint8Array(N * 20), d = new DataView(V.buffer, V.byteOffset), D = new DataView(V2.buffer), P2 = new Float32Array(N * 3);
    V2.set(V);
    for (i = 0; i < ma.length; i++) {
      a = ma[i] * 20; b = mb[i] * 20; c = (n + i) * 20; V2[c + 6] = V[a + 6]; V2[c + 7] = (V[a + 7] + V[b + 7]) >> 1;
      for (k = 8; k < 16; k++) D.setInt8(c + k, (d.getInt8(a + k) + d.getInt8(b + k)) >> 1);
      for (k = 16; k < 20; k += 2) { p = d.getUint16(a + k, true) + d.getUint16(b + k, true); D.setUint16(c + k, mc[i] === 2 ? Math.round(p * .375 + (d.getUint16(m1[i] * 20 + k, true) + d.getUint16(m2[i] * 20 + k, true)) * .125) : p >> 1, true); }
    }
    /* ook de textuur vloeiend laten meebuigen */
    var us = new Float32Array(n * 2), uc = new Uint16Array(n), ub = new Uint8Array(n);
    for (i = 0; i < ma.length; i++) { a = ma[i]; b = mb[i]; if (mc[i] !== 2) ub[a] = ub[b] = 1; uc[a]++; uc[b]++; for (k = 0; k < 2; k++) { us[a * 2 + k] += d.getUint16(b * 20 + 16 + k * 2, true); us[b * 2 + k] += d.getUint16(a * 20 + 16 + k * 2, true); } }
    for (i = 0; i < n; i++) if (!ub[i] && uc[i]) { be = uc[i] === 3 ? 3 / 16 : 3 / (8 * uc[i]); for (k = 0; k < 2; k++) D.setUint16(i * 20 + 16 + k * 2, Math.round(d.getUint16(i * 20 + 16 + k * 2, true) * (1 - uc[i] * be) + us[i * 2 + k] * be), true); }
    for (i = 0; i < N; i++) for (k = 0; k < 3; k++) { p = i < n ? NP[w[i] * 3 + k] : EP[me[i - n] * 3 + k]; P2[i * 3 + k] = p; D.setInt16(i * 20 + k * 2, clamp(Math.round((p - (k === 1 ? 4 : 0)) / 6 * 32767), -32767, 32767), true); }
    h.n = N; h.V = V2; h.P = P2; h.I = T;
  }

  window.Kapsel3D = function (cv, opt) {
    opt = opt || {};
    var gl = cv.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
    if (!gl) return null;
    var small = opt.small, i, k, base = opt.base || "haar3d/";

    function prog(v, f, attrs) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (s) { var x = gl.createShader(s[0]); gl.shaderSource(x, s[1]); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); });
      attrs.forEach(function (a, i) { gl.bindAttribLocation(p, i, a); });
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
      return { p: p, u: u };
    }
    var HA = ["aP", "aN", "aD", "aU", "aX"], pHair, pHairD, pSkin, pSkinD, pLash, pBg;
    try {
      pHair = prog(HAIRV, HAIRF, HA); pHairD = prog(HAIRV, HAIRD, HA); pSkin = prog(SKINV, SKINF, ["aP", "aN", "aM"]); pSkinD = prog(SKINV, DEPF, ["aP", "aN", "aM"]); pLash = prog(LASHV, LASHF, ["aP"]); pBg = prog(BGV, BGF, []);
    } catch (e) { if (window.console) console.error(e); return null; }

    function buf(data, type) { var b = gl.createBuffer(); gl.bindBuffer(type || gl.ARRAY_BUFFER, b); gl.bufferData(type || gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }
    function attr(i, n, b) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); }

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

    var R = rng(11);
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

    /* schaduwkaart */
    var SR = small ? 768 : 1280, tS = gl.createTexture(), fS = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, tS); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SR, SR);
    [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (a) { gl.texParameteri(gl.TEXTURE_2D, a[0], a[1]); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, fS); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tS, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    var tNo = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tNo); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);

    /* ---------- kapsels laden ---------- */
    var aniso = gl.getExtension("EXT_texture_filter_anisotropic"), cache = {}, TX = small ? 768 : 1024;
    function fetchHair(id) {
      if (cache[id]) return cache[id];
      return cache[id] = Promise.all([
        fetch(base + id + ".bin").then(function (r) { if (!r.ok) throw new Error(id); return r.arrayBuffer(); }),
        new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = base + id + ".webp"; })
      ]).then(function (r) {
        var h = unpack(r[0]), im = r[1]; if (h.I.length < 21000) finer(h);
        h.id = id; h.tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, h.tx);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
        h.cv = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, h.cv); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 64, 48, 0, gl.RED, gl.UNSIGNED_BYTE, h.cov);
        [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (a) { gl.texParameteri(gl.TEXTURE_2D, a[0], a[1]); });
        h.vao = gl.createVertexArray(); gl.bindVertexArray(h.vao); h.bufs = [buf(h.V)];
        [[0, 3, gl.SHORT, true, 0], [1, 4, gl.BYTE, true, 8], [2, 4, gl.BYTE, true, 12], [3, 2, gl.UNSIGNED_SHORT, true, 16], [4, 2, gl.UNSIGNED_BYTE, true, 6]].forEach(function (a) { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], a[2], a[3], 20, a[4]); });
        h.ib = buf(h.I, gl.ELEMENT_ARRAY_BUFFER); h.bufs.push(h.ib); gl.bindVertexArray(null);
        h.nt = h.I.length / 3; h.cen = new Float32Array(h.nt * 3); h.S = new Uint32Array(h.I.length); h.key = new Uint16Array(h.nt); h.cnt = new Uint32Array(1025); h.yaw = 99; h.flip = 0;
        for (var t = 0; t < h.nt; t++) for (var c = 0; c < 3; c++) h.cen[t * 3 + c] = (h.P[h.I[t * 3] * 3 + c] + h.P[h.I[t * 3 + 1] * 3 + c] + h.P[h.I[t * 3 + 2] * 3 + c]) / 3;
        h.V = h.P = null; order.push(id); tidy(); return h;
      }).catch(function (e) { delete cache[id]; throw e; });
    }
    /* niet meer dan negen kapsels tegelijk in het geheugen van het toestel */
    var order = [];
    function tidy() {
      for (var i = 0; order.length > 9 && i < order.length; i++) {
        var id = order[i]; if (cur && cur.id === id || next && next.id === id || id === S.cut) continue;
        order.splice(i--, 1); (function (p) { p && p.then(function (h) { gl.deleteTexture(h.tx); gl.deleteTexture(h.cv); gl.deleteVertexArray(h.vao); h.bufs.forEach(function (b) { gl.deleteBuffer(b); }); }); })(cache[id]); delete cache[id];
      }
    }
    /* driehoeken van achter naar voor, zodat zachte randen kloppen */
    function sortHair(h, dx, dy, dz, flip, yaw) {
      if (Math.abs(yaw - h.yaw) < .06 && h.flip === flip) return; h.yaw = yaw; h.flip = flip;
      var n = h.nt, C = h.cen, K = h.key, cnt = h.cnt, S = h.S, I = h.I, t, a = 1e9, b = -1e9, v; dx *= flip;
      for (t = 0; t < n; t++) { v = C[t * 3] * dx + C[t * 3 + 1] * dy + C[t * 3 + 2] * dz; if (v < a) a = v; if (v > b) b = v; }
      var sc = 1023 / (b - a || 1); cnt.fill(0);
      for (t = 0; t < n; t++) { v = ((C[t * 3] * dx + C[t * 3 + 1] * dy + C[t * 3 + 2] * dz - a) * sc) | 0; K[t] = v; cnt[v + 1]++; }
      for (t = 0; t < 1024; t++) cnt[t + 1] += cnt[t];
      for (t = 0; t < n; t++) { v = cnt[K[t]]++ * 3; S[v] = I[t * 3]; S[v + 1] = I[t * 3 + 1]; S[v + 2] = I[t * 3 + 2]; }
      gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, h.ib); gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, S);
    }

    /* ---------- toestand ---------- */
    var META = opt.styles || {}, DEF = { mode: "fall", ear: 1, card: 0, con: 1, shine: 1 };
    var S = { cut: "", len: .5, vol: .5, flip: 0, tex: 0, a: "#3a241b", b: "#c98f4e", tech: "effen", start: .45, strength: .7, zone: [1, 1, 1], root: 0, skin: "#cfa58d" };
    var view = { yaw: -.5, pitch: .06, tYaw: -.5, vel: 0, lag: 0 };
    var A = { a: lin(S.a), b: lin(S.b), skin: lin(S.skin), start: .45, strength: 0, zone: [1, 1, 1], root: 0, cam: [6.3, 3.6], ear: 1, str: 1, cut: 0, vol: 0, wave: 0 }, T = JSON.parse(JSON.stringify(A));
    var cur = null, next = null, inK = 1, token = 0, flip = 1, techId = 0;
    function meta(id) { return Object.assign({}, DEF, META[id] || {}); }

    /* lengte 0..1: onder het midden wordt er geknipt, erboven wordt het haar langer */
    function shape(h) {
      var m = meta(h.id), l = S.len, nat = m.nat === undefined ? .65 : m.nat, piv = m.piv || 6.35, lo = h.lo;
      T.vol = (S.vol - .5) * (S.vol > .5 ? .34 : .9); T.wave = S.tex; T.ear = m.ear;
      if (m.mode === "fall") {
        var top = m.short || Math.min(6, Math.max(h.lo + .45, 5.3));
        T.cut = l < nat ? mix(top, h.lo - .05, l / nat) : h.lo - .3; T.str = l > nat ? mix(1, m.max || 1.35, (l - nat) / (1 - nat)) : 1;
        lo = l < nat ? T.cut : piv + (h.lo - piv) * T.str;
      } else if (m.mode === "tail") { T.cut = -9; T.str = mix(m.min || .6, m.max || 1.25, l); lo = piv + (h.lo - piv) * T.str; }
      else { T.cut = -9; T.str = 1; T.vol = (l - .5) * (l > .5 ? .4 : 1.1); }
      var top2 = h.hi + Math.max(0, T.vol) + .06; lo = Math.min(lo - .12, 5.5); lo = Math.max(lo, 2.75); lo = Math.max(lo, 3.55); T.cam = [(top2 + lo) / 2, Math.max(2.75, top2 - lo)];
      h.low = lo + .12;
    }
    var TECH = { effen: 0, balayage: 1, ombre: 2, highlights: 3, gezicht: 4 };
    function set(p, now) {
      Object.keys(p).forEach(function (k) { S[k] = p[k]; });
      T.a = lin(S.a); T.b = lin(S.b); T.skin = lin(S.skin); T.start = S.start; T.strength = S.tech === "effen" ? 0 : S.strength; T.zone = S.zone.slice(); T.root = S.root;
      if (S.tech !== "effen") techId = TECH[S.tech];
      var done = Promise.resolve();
      if (!cur || cur.id !== S.cut) {
        var id = S.cut, tk = ++token; if (opt.onWait) opt.onWait(true);
        done = fetchHair(id).then(function (h) { if (tk !== token) return; if (opt.onWait) opt.onWait(false); if (now || !cur) { cur = h; next = null; inK = 1; flip = S.flip ? -1 : 1; shape(h); jump(); } else { next = h; } ask(); }, function () { if (tk === token && opt.onWait) opt.onWait(false, true); });
      } else { next = null; shape(cur); if ((S.flip ? -1 : 1) !== flip) next = cur; if (now) { flip = S.flip ? -1 : 1; next = null; jump(); } }
      ask(); return done;
    }
    var KEYS = ["a", "b", "skin", "zone", "cam", "start", "strength", "root", "ear", "str", "cut", "vol", "wave"];
    function jump() { KEYS.forEach(function (k) { A[k] = T[k].slice ? T[k].slice() : T[k]; }); }

    /* ---------- tekenen ---------- */
    var idleT = 0, DM = 2, slow = 0, seen = 0, W = 0, H = 0, raf = 0, last = 0, visible = true, drag = false, idle = opt.idle !== false, dirty = 0;
    function size() { var d = Math.min(window.devicePixelRatio || 1, DM), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (!w || !h) return false; if (w !== cv.width || h !== cv.height) { cv.width = w; cv.height = h; } W = w; H = h; return true; }

    function draw(yaw, pitch, w, h) {
      var as = w / h, fov = .36, cy = A.cam[0], hh = A.cam[1] * 1.1, need = Math.max(hh, 2.55 / as);
      var dist = need / 2 / Math.tan(fov / 2), cp = Math.cos(pitch), tz = .28;
      var eye = [Math.sin(-yaw) * cp * dist, cy + Math.sin(pitch) * dist, tz + Math.cos(-yaw) * cp * dist];
      var VP = mul(persp(fov, as, dist - 4, dist + 5), look(eye, [0, cy, tz]));
      var ly = -yaw - .72, L = norm([Math.sin(ly) * .8, .74, Math.cos(ly) * .8]), lr = 9;
      var LVP = mul(ortho(3.1, 0, lr), look([L[0] * 4.5, 5.9 + L[1] * 4.5, .2 + L[2] * 4.5], [0, 5.9, .2]));
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      var m = cur ? meta(cur.id) : DEF, bare = opt.bald || !cur;
      if (!bare) sortHair(cur, eye[0], eye[1] - cy, eye[2] - tz, flip, yaw);

      function hair(P, vp, e, or) {
        gl.useProgram(P.p); var u = P.u;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, cur.tx); gl.uniform1i(u.uTx, 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, tF); gl.uniform1i(u.uF, 1);
        gl.uniformMatrix4fv(u.uVP, false, vp); if (u.uEye) gl.uniform3fv(u.uEye, e); gl.uniform1f(u.uLag, view.lag); gl.uniform1f(u.uFlip, flip); gl.uniform1f(u.uUv, cur.uv); gl.uniform1f(u.uIn, inK);
        gl.uniform4f(u.uG, A.str, m.piv || 6.35, A.vol, 0); gl.uniform4f(u.uW, [0, .075, .1][0] + A.wave * .05, 1.1 + A.wave * .35, 0, 0);
        gl.uniform4f(u.uC, A.cut, m.rough || .3, m.mode === "fall" && A.cut > cur.lo - .2 ? 1 : 0, 0);
      }
      /* schaduw */
      gl.bindFramebuffer(gl.FRAMEBUFFER, fS); gl.viewport(0, 0, SR, SR); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(pSkinD.p); gl.uniformMatrix4fv(pSkinD.u.uVP, false, LVP); gl.uniform1f(pSkinD.u.uEar, A.ear); gl.bindVertexArray(vaoS); gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_INT, 0);
      if (!bare) { hair(pHairD, LVP, L, 1); gl.bindVertexArray(cur.vao); gl.drawElements(gl.TRIANGLES, cur.nt * 3, gl.UNSIGNED_INT, 0); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
      gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
      /* achtergrond */
      gl.depthMask(false); gl.useProgram(pBg.p); gl.uniform3fv(pBg.u.uTop, opt.top || [.965, .925, .862]); gl.uniform3fv(pBg.u.uBot, opt.bottom || [.80, .715, .60]); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);

      function light(P) { var u = P.u; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tS); gl.uniform1i(u.uSh, 2); gl.uniformMatrix4fv(u.uLVP, false, LVP); gl.uniform3fv(u.uL, L); gl.uniform1f(u.uLR, lr); gl.uniform3fv(u.uEye, eye); }
      gl.useProgram(pSkin.p); light(pSkin); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, bare ? tNo : cur.cv); gl.uniform1i(pSkin.u.uCov, 3); gl.uniform1f(pSkin.u.uFlip, flip);
      gl.uniformMatrix4fv(pSkin.u.uVP, false, VP); gl.uniform3fv(pSkin.u.uSkin, A.skin); gl.uniform1f(pSkin.u.uEar, A.ear); gl.uniform3fv(pSkin.u.uA, A.a); gl.uniform3fv(pSkin.u.uCape, opt.cape || [.007, .019, .037]); gl.uniform1f(pSkin.u.uBald, bare ? 0 : m.scalp === undefined ? 1 : m.scalp);
      gl.bindVertexArray(vaoS); gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_INT, 0);
      /* wenkbrauwen en wimpers */
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.useProgram(pLash.p); gl.uniformMatrix4fv(pLash.u.uVP, false, VP); gl.bindVertexArray(vaoL);
      gl.uniform4f(pLash.u.uC, .1 + Math.sqrt(A.a[0]) * .42, .07 + Math.sqrt(A.a[1]) * .42, .055 + Math.sqrt(A.a[2]) * .42, .74); gl.drawArrays(gl.TRIANGLES, 0, nBrow); gl.uniform4f(pLash.u.uC, .05, .035, .03, .95); gl.drawArrays(gl.TRIANGLES, nBrow, nLash); gl.disable(gl.BLEND);
      if (!bare) {
        hair(pHair, VP, eye, 0); light(pHair); var u = pHair.u;
        gl.uniform3fv(u.uA, A.a); gl.uniform3fv(u.uB, A.b); gl.uniform4f(u.uTk, techId, A.start, A.strength, m.card); gl.uniform4f(u.uZn, A.zone[0], A.zone[1], A.zone[2], 0); gl.uniform2f(u.uRt, A.root ? Math.min(1, A.root * 2) : 0, .25 + A.root * 1.1);
        gl.uniform2f(u.uY, Math.max(cur.lo, A.cut), cur.hi); gl.uniform4f(u.uSt, m.con, m.shine, m.mode === "fall" ? 0 : m.along === undefined ? .75 : m.along, 0);
        gl.bindVertexArray(cur.vao);
        gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.uniform1f(u.uPass, 0); gl.drawElements(gl.TRIANGLES, cur.nt * 3, gl.UNSIGNED_INT, 0); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
        gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.depthFunc(gl.LESS); gl.uniform1f(u.uPass, 1); gl.drawElements(gl.TRIANGLES, cur.nt * 3, gl.UNSIGNED_INT, 0);
        gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
      }
      gl.bindVertexArray(null);
    }

    function toward(k, f) { var a = A[k], b = T[k], d = 0, i; if (typeof b === "number") { d = Math.abs(b - a); A[k] = d < 1e-4 ? b : a + (b - a) * f; return d; } for (i = 0; i < b.length; i++) { d += Math.abs(b[i] - a[i]); a[i] = Math.abs(b[i] - a[i]) < 1e-4 ? b[i] : a[i] + (b[i] - a[i]) * f; } return d; }
    function frame(now) {
      raf = 0; var gap = now - last, dt = Math.min(.05, gap / 1000 || .016);
      if (last && gap < 400 && ++seen > 4) { slow += (gap - slow) * .12; if (seen > 22 && slow > 34 && DM > 1) { DM = Math.max(1, DM * .75); seen = 0; slow = 0; } }
      last = now;
      var f = 1 - Math.exp(-dt * 9), mv = 0;
      KEYS.forEach(function (k) { mv += toward(k, k === "cam" ? 1 - Math.exp(-dt * 5) : f); });
      /* ander kapsel: het oude lost op, het nieuwe komt erin */
      if (next) { inK = Math.max(0, inK - dt * 5.5); mv += 1; if (inK === 0) { cur = next; next = null; flip = S.flip ? -1 : 1; var cam = A.cam.slice(); shape(cur); ["str", "cut", "vol", "wave", "ear"].forEach(function (k) { A[k] = T[k]; }); A.cam = cam; } }
      else if (inK < 1) { inK = Math.min(1, inK + dt * 3.2); mv += 1; }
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
      warm: function (id) { fetchHair(id).catch(function () {}); },
      resize: ask,
      pause: function (p) { visible = !p; if (!p) ask(); else if (raf) { cancelAnimationFrame(raf); raf = 0; last = 0; } },
      turn: function (a) { idle = false; var c = view.yaw, d = (a - c) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; view.tYaw = c + d; ask(); },
      yaw: function () { return view.yaw; },
      settle: function () { if (next) { cur = next; next = null; } if (cur) { flip = S.flip ? -1 : 1; shape(cur); } inK = 1; jump(); view.lag = 0; },
      /* foto van het kapsel voor bij de afspraak */
      shot: function (w, h, yaw, type, pitch) { var ow = cv.width, oh = cv.height; cv.width = w; cv.height = h; draw(yaw, pitch === undefined ? .05 : pitch, w, h); var u = cv.toDataURL(type || "image/jpeg", .86); cv.width = ow; cv.height = oh; ask(); return u; }
    };
  };
})();
