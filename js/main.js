/* Algemeen: demobalk, menu, uren, behandelingen, zee-animatie in de hero. */
(function () {
  "use strict";
  var D = window.COTE;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DAYS = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"];
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }

  var demo = $("#demo");
  if (demo) {
    if (ss("cote-demo") === "x") demo.remove();
    $$("[data-close-demo]").forEach(function (b) { b.addEventListener("click", function () { demo.remove(); ss("cote-demo", "x"); }); });
  }
  $$("[data-maps]").forEach(function (a) { a.href = D.maps; });
  $$("[data-tel]").forEach(function (a) { a.href = "tel:" + D.phoneIntl; });
  $$("[data-mail]").forEach(function (a) { a.href = "mailto:" + D.email; });
  $$("[data-rating]").forEach(function (el) { el.textContent = D.rating.score; });
  $$("[data-rating-count]").forEach(function (el) { el.textContent = D.rating.count; });
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  var nav = $("#nav");
  if (nav && !nav.hasAttribute("data-static")) {
    var onScroll = function () { nav.classList.toggle("fixed", window.scrollY > 120); };
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  }

  /* Uren */
  function mins(h) { var p = h.split(":"); return +p[0] * 60 + +p[1]; }
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function closure(d) { var s = iso(d); for (var i = 0; i < (D.closures || []).length; i++) { var c = D.closures[i]; if (s >= c.from && s <= c.to) return c; } return null; }
  function hoursOn(d) { return closure(d) ? null : D.hours[d.getDay()]; }
  window.COTE_H = { hoursOn: hoursOn, closure: closure, iso: iso, mins: mins, DAYS: DAYS };
  function status(now) {
    var h = hoursOn(now), m = now.getHours() * 60 + now.getMinutes();
    if (h && m >= mins(h[0]) && m < mins(h[1])) return { open: true, text: "Nu open tot " + h[1] };
    for (var i = 0; i < 20; i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i), hh = hoursOn(d);
      if (!hh || (i === 0 && m >= mins(hh[0]))) continue;
      return { open: false, text: "Gesloten, open " + (i === 0 ? "vandaag" : i === 1 ? "morgen" : DAYS[d.getDay()]) + " om " + hh[0] };
    }
    return { open: false, text: "Gesloten" };
  }
  function paint() {
    var s = status(new Date());
    var pill = $("[data-status]");
    if (pill) { pill.classList.toggle("closed", !s.open); $("[data-status-text]", pill).textContent = s.text; }
    var st = $("[data-state]");
    if (st) { st.textContent = s.open ? "Nu open" : "Gesloten"; st.classList.toggle("closed", !s.open); }
  }
  var tb = $("[data-hours]");
  if (tb) {
    var td = new Date().getDay();
    tb.innerHTML = [1, 2, 3, 4, 5, 6, 0].map(function (d) {
      var h = D.hours[d];
      return '<tr class="' + (d === td ? "today" : "") + '"><td>' + DAYS[d].charAt(0).toUpperCase() + DAYS[d].slice(1) + "</td><td>" + (h ? h[0] + " tot " + h[1] : "gesloten") + "</td></tr>";
    }).join("");
  }
  paint(); setInterval(paint, 60000);

  /* Marquee */
  var mq = $("[data-marquee]");
  if (mq) {
    var one = D.services.map(function (s) { return "<span>" + esc(s.name) + '</span><svg aria-hidden="true"><use href="#i-sun"/></svg>'; }).join("");
    mq.innerHTML = one + one + one + one;
  }

  /* Behandelingen met een klein kunstwerkje van haarlokken */
  function art(c1, c2, seed) {
    var p = "", i;
    for (i = 0; i < 14; i++) {
      var x = 30 + i * 9 + (seed % 3), a = 14 + (i % 4) * 4;
      p += '<path d="M' + x + " 10 C " + (x - a) + " 60, " + (x + a) + " 110, " + (x - a / 2) + ' 180" stroke="url(#g' + seed + ')" stroke-width="' + (2.2 + (i % 3) * .8) + '" fill="none" stroke-linecap="round" opacity="' + (.55 + (i % 4) * .12) + '"/>';
    }
    return '<svg class="art" viewBox="0 0 190 190" aria-hidden="true"><defs><linearGradient id="g' + seed + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset=".45" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs><circle cx="120" cy="70" r="62" fill="' + c2 + '" opacity=".18"/>' + p + "</svg>";
  }
  var grid = $("[data-services]");
  if (grid) {
    grid.innerHTML = D.services.map(function (s, i) {
      return '<article class="svc reveal">' + art(s.colors[0], s.colors[1], i) + '<span class="kind">' + esc(s.kind) + "</span><h3>" + esc(s.name).replace(/(behandeling|kapsel|extensies|weefsels)$/, "&shy;$1") + "</h3><p>" + esc(s.text) + '</p><button type="button" data-ask="' + s.id + '">Vraag aan</button></article>';
    }).join("");
  }

  /* Verschijnen bij scrollen */
  if (!reduce && "IntersectionObserver" in window) {
    var ro = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); ro.unobserve(e.target); } }); }, { threshold: .12, rootMargin: "0px 0px -40px 0px" });
    $$(".reveal").forEach(function (el, i) { el.style.transitionDelay = (i % 3) * 100 + "ms"; ro.observe(el); });
  } else { $$(".reveal").forEach(function (el) { el.classList.add("in"); }); }

  /* ---------- Zee bij zonsondergang: lijnen als haarlokken ---------- */
  var cv = document.getElementById("sea");
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext("2d"), W = 0, H = 0, dpr = 1, t0 = performance.now(), mouse = { x: -9999, y: -9999, a: 0 }, running = true, raf = 0;
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function ease(x) { return 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3); }
  function frame(now) {
    var t = (now - t0) / 1000, intro = reduce ? 1 : ease(t / 2.4);
    var hz = H * 0.62, sx = W * 0.5;
    /* lucht */
    var sky = ctx.createLinearGradient(0, 0, 0, hz);
    sky.addColorStop(0, "#0a2c47"); sky.addColorStop(.45, "#1f5f99"); sky.addColorStop(.78, "#e9a27a"); sky.addColorStop(1, "#f6cf8f");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, hz + 1);
    /* zon */
    var R = Math.min(W, H) * 0.16, sy = hz + R * 0.55 - intro * R * 0.95;
    var glow = ctx.createRadialGradient(sx, sy, R * 0.2, sx, sy, R * 4.2);
    glow.addColorStop(0, "rgba(255, 214, 140, .85)"); glow.addColorStop(.35, "rgba(242, 160, 90, .28)"); glow.addColorStop(1, "rgba(242, 160, 90, 0)");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, hz);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, hz); ctx.clip();
    var disc = ctx.createLinearGradient(0, sy - R, 0, sy + R);
    disc.addColorStop(0, "#ffe7a8"); disc.addColorStop(1, "#f29a3d");
    ctx.fillStyle = disc; ctx.beginPath(); ctx.arc(sx, sy, R, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    /* zee */
    var sea = ctx.createLinearGradient(0, hz, 0, H);
    sea.addColorStop(0, "#1b5a8c"); sea.addColorStop(.5, "#0e3b5e"); sea.addColorStop(1, "#071f33");
    ctx.fillStyle = sea; ctx.fillRect(0, hz, W, H - hz);
    var N = W < 700 ? 46 : 74;
    for (var i = 0; i < N; i++) {
      var k = i / (N - 1), y0 = hz + Math.pow(k, 1.7) * (H - hz) + 2;
      var amp = 1.2 + k * 15, len = intro * 1.4 - k * 0.4;
      if (len <= 0) continue;
      var xEnd = W * Math.min(1, len);
      var refl = Math.max(40, R * (0.7 + k * 1.6));
      var g = ctx.createLinearGradient(sx - refl * 2.2, 0, sx + refl * 2.2, 0);
      var sea1 = "rgba(156, 201, 232," + (0.16 + k * 0.22) + ")";
      g.addColorStop(0, sea1); g.addColorStop(.32, sea1);
      g.addColorStop(.5, "rgba(255, 205, 120," + (0.95 - k * 0.35) + ")");
      g.addColorStop(.68, sea1); g.addColorStop(1, sea1);
      ctx.strokeStyle = g; ctx.lineWidth = 0.7 + k * 2.4;
      ctx.beginPath();
      for (var x = -10; x <= xEnd + 10; x += 12) {
        var dy = Math.sin(x * (0.012 - k * 0.006) + t * (0.9 + k * 0.4) + i * 0.55) * amp * 0.6 + Math.sin(x * 0.0041 - t * 0.6 + i * 1.3) * amp * 0.5;
        var mdx = x - mouse.x, mdy = y0 - mouse.y, md = Math.sqrt(mdx * mdx + mdy * mdy);
        if (md < 220) dy += Math.sin(md * 0.06 - t * 6) * (1 - md / 220) * 9 * mouse.a;
        if (x === -10) ctx.moveTo(x, y0 + dy); else ctx.lineTo(x, y0 + dy);
      }
      ctx.stroke();
    }
    mouse.a *= 0.985;
    if (running && !reduce) raf = requestAnimationFrame(frame);
  }
  size();
  window.addEventListener("resize", function () { size(); if (reduce) frame(performance.now()); });
  cv.parentElement.addEventListener("pointermove", function (e) { var r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.a = 1; });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      var vis = es[0].isIntersecting;
      if (vis && !running) { running = true; if (!reduce) raf = requestAnimationFrame(frame); }
      if (!vis) { running = false; cancelAnimationFrame(raf); }
    }).observe(cv);
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden) { running = false; cancelAnimationFrame(raf); } else if (!running) { running = true; if (!reduce) raf = requestAnimationFrame(frame); } });
  if (reduce) frame(performance.now() + 5000); else raf = requestAnimationFrame(frame);
})();
