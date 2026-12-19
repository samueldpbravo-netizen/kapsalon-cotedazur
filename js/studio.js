/* Balayage-studio: wuivend haar op een canvas, kleur kiezen, doorsturen naar de afspraak. */
(function () {
  "use strict";
  var D = window.COTE, S = D.studio;
  var cv = document.getElementById("hair");
  if (!cv || !cv.getContext) return;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ctx = cv.getContext("2d"), W = 0, H = 0, raf = 0, running = false, t0 = performance.now();
  function $(s, el) { return (el || document).querySelector(s); }
  var state = { base: "donkerbruin", light: "karamel", start: 45, strength: 60 };

  function find(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return list[0]; }
  function hex(h) { h = h.replace("#", ""); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function rgb(c, al) { return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + (al === undefined ? 1 : al) + ")"; }
  function shade(c, k) { return mix(c, k < 0 ? [0, 0, 0] : [255, 255, 255], Math.abs(k)); }

  /* Vaste set lokken, zodat het beeld niet verspringt bij elke klik */
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  var strands = [];
  for (var i = 0; i < 230; i++) {
    var u = rnd();
    var edge = u < 0.13 || u > 0.87;
    strands.push({ u: u, w: 1 + rnd() * 2, ph: rnd() * 6.28, ph2: rnd() * 6.28, amp: 7 + rnd() * 10, weight: edge ? 1 : rnd() < 0.38 ? 0.85 + rnd() * 0.15 : 0.15 + rnd() * 0.45, len: 0.86 + rnd() * 0.16, shine: rnd() });
  }
  strands.sort(function (a, b) { return a.weight - b.weight; });

  function size() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw(now) {
    var t = (now - t0) / 1000;
    var base = hex(find(S.bases, state.base).hex), light = hex(find(S.lights, state.light).hex);
    var st = state.start / 100, k = state.strength / 100;
    ctx.clearRect(0, 0, W, H);
    /* Het hoofd van achteren: een koepel, lokken die van de kruin over het hoofd naar beneden vallen */
    var cx = W / 2, top = H * 0.08, rx = W * 0.33, ry = H * 0.25;
    var lightStart = top + (H - top) * st;
    function hairGrad(c0, tip) {
      var g = ctx.createLinearGradient(0, top, 0, H);
      var a = Math.max(0, Math.min(.9, (lightStart - top) / (H - top) - 0.06));
      g.addColorStop(0, rgb(c0)); g.addColorStop(a, rgb(c0));
      g.addColorStop(Math.min(.97, a + 0.24), rgb(mix(c0, tip, 0.72)));
      g.addColorStop(1, rgb(tip));
      return g;
    }
    function silhouette() {
      ctx.beginPath();
      ctx.moveTo(cx - rx * 1.36, H + 2);
      ctx.bezierCurveTo(cx - rx * 1.22, H * 0.72, cx - rx * 1.04, top + ry * 1.45, cx - rx, top + ry);
      ctx.ellipse(cx, top + ry, rx, ry, 0, Math.PI, 0);
      ctx.bezierCurveTo(cx + rx * 1.04, top + ry * 1.45, cx + rx * 1.22, H * 0.72, cx + rx * 1.36, H + 2);
      ctx.closePath();
    }
    var dark = shade(base, -0.32);
    ctx.fillStyle = hairGrad(dark, mix(dark, light, k * 0.5));
    silhouette(); ctx.fill();

    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (var i = 0; i < strands.length; i++) {
      var s = strands[i], side = (s.u - 0.5) * 2.04;
      if (side > 1) side = 1; if (side < -1) side = -1;
      var tip = mix(base, light, Math.min(1, k * s.weight * 1.15));
      var c0 = shade(base, -0.14 + s.shine * 0.16);
      ctx.strokeStyle = hairGrad(c0, shade(tip, s.shine * 0.08));
      ctx.lineWidth = s.w;
      ctx.beginPath();
      /* meridiaan over de koepel: x = cx + rx*side*sin(th), y = top + ry*(1 - cos(th)) */
      for (var th = 0.08; th <= Math.PI / 2 + 0.001; th += 0.09) {
        var dx = cx + rx * side * Math.sin(th), dy = top + ry * (1 - Math.cos(th));
        if (th === 0.08) ctx.moveTo(dx, dy); else ctx.lineTo(dx, dy);
      }
      /* daarna naar beneden, iets naar buiten, met een zachte golf */
      var ex = cx + rx * side, ey = top + ry, fall = H * (0.92 + s.len * 0.1);
      for (var y = ey + 12; y <= fall; y += 12) {
        var p = (y - ey) / (H - ey);
        var sway = reduce ? 0 : Math.sin(t * 0.7 + s.ph) * 3.5 * p * p;
        var x = ex + side * rx * 0.34 * Math.pow(p, 0.8) + Math.sin(y * 0.016 + s.ph) * s.amp * p + Math.sin(y * 0.041 + s.ph2) * 2 * p + sway;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    /* glans op de koepel en een lichte band, alleen op het haar */
    ctx.save();
    silhouette(); ctx.clip();
    ctx.globalCompositeOperation = "soft-light";
    var gl = ctx.createRadialGradient(cx - rx * 0.25, top + ry * 0.55, 4, cx - rx * 0.25, top + ry * 0.55, rx * 0.9);
    gl.addColorStop(0, "rgba(255,255,255,.75)"); gl.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
    var sh = ctx.createLinearGradient(0, 0, W, 0);
    sh.addColorStop(0, "rgba(0,0,0,.35)"); sh.addColorStop(.3, "rgba(255,255,255,.3)"); sh.addColorStop(.5, "rgba(255,255,255,0)"); sh.addColorStop(.72, "rgba(255,255,255,.18)"); sh.addColorStop(1, "rgba(0,0,0,.35)");
    ctx.fillStyle = sh; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    if (running && !reduce) raf = requestAnimationFrame(draw);
  }

  function label() {
    var b = find(S.bases, state.base), l = find(S.lights, state.light);
    var where = state.start < 35 ? "vanaf hoog" : state.start > 60 ? "in de punten" : "vanaf halverwege";
    var how = state.strength < 40 ? "subtiel" : state.strength > 75 ? "uitgesproken" : "natuurlijk";
    return { text: b.name + " met " + l.name.toLowerCase() + ", " + where + ", " + how, base: b.hex, light: l.hex };
  }
  function refresh() {
    $("[data-look-label]").textContent = label().text;
    ["start", "strength"].forEach(function (k) {
      var el = $("[data-" + k + "]"), p = (el.value - el.min) / (el.max - el.min) * 100;
      el.style.setProperty("--p", p + "%");
    });
    if (reduce || !running) draw(performance.now());
  }

  function swatches(sel, list, name) {
    $(sel).innerHTML = list.map(function (c) {
      return '<label class="sw"><input type="radio" name="' + name + '" value="' + c.id + '"' + (state[name] === c.id ? " checked" : "") + '><span><i style="--c:' + c.hex + '"></i>' + c.name + "</span></label>";
    }).join("");
    $(sel).addEventListener("change", function (e) { state[name] = e.target.value; refresh(); });
  }
  swatches("[data-bases]", S.bases, "base");
  swatches("[data-lights]", S.lights, "light");
  $("[data-start]").addEventListener("input", function (e) { state.start = +e.target.value; refresh(); });
  $("[data-strength]").addEventListener("input", function (e) { state.strength = +e.target.value; refresh(); });
  $("[data-use-look]").addEventListener("click", function () {
    document.dispatchEvent(new CustomEvent("cote:look", { detail: label() }));
  });

  size();
  window.addEventListener("resize", function () { size(); draw(performance.now()); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { if (!running) { running = true; raf = requestAnimationFrame(draw); } }
      else { running = false; cancelAnimationFrame(raf); }
    }).observe(cv);
  } else { running = true; raf = requestAnimationFrame(draw); }
  refresh();
})();
