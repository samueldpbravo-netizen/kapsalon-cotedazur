/* Kapselstudio: kapsel, lengte, kleur en techniek kiezen op een 3D-hoofd, en meenemen naar de afspraak. */
(function () {
  "use strict";
  var D = window.COTE, S = D.studio, root = document.querySelector("[data-st]");
  if (!root) return;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var phone = window.matchMedia && window.matchMedia("(max-width: 900px)").matches;
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function find(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return list[0]; }

  var OPT = {
    cut: S.cuts, tech: S.techs, base: S.bases, light: S.lights,
    fringe: [{ id: "0", name: "Geen" }, { id: "1", name: "Recht" }, { id: "2", name: "Gordijn" }],
    part: [{ id: "mid", name: "Midden" }, { id: "side", name: "Opzij" }],
    tex: [{ id: "0", name: "Steil" }, { id: "1", name: "Slag" }, { id: "2", name: "Krul" }],
    root: [{ id: "0", name: "Geen" }, { id: "1", name: "Zacht" }, { id: "2", name: "Sterk" }]
  };
  var ZONES = [["v", "Voor", -.35], ["z", "Zij", -1.45], ["a", "Achter", 3.14159]];
  var START = { cut: "lagen", fringe: "0", part: "side", tex: "1", base: "donkerbruin", tech: "balayage", light: "karamel", root: "0", len: 62, start: 42, strength: 70, zone: "vza", skin: 1 };
  var st = Object.assign({}, START), touched = {}, K = null, added = false;

  /* ---------- keuzes tekenen ---------- */
  function radio(name, o, cls, html) { return '<label class="' + cls + '"><input type="radio" name="st-' + name + '" value="' + o.id + '">' + html + "</label>"; }
  $$("[data-opt]", root).forEach(function (box) {
    var k = box.getAttribute("data-opt"), pics = k === "cut" || k === "tech", sw = k === "base" || k === "light";
    box.innerHTML = OPT[k].map(function (o) {
      if (pics) return radio(k, o, "thumb", '<span><img src="img/kapsel/' + (k === "tech" ? "t-" : "") + o.id + '.webp" alt="" width="220" height="260" loading="lazy">' + o.name + "</span>");
      if (sw) return radio(k, o, "sw", '<span title="' + o.name + '"><i style="--c:' + o.hex + '"></i><em>' + o.name + "</em></span>");
      return radio(k, o, "sg", "<span>" + o.name + "</span>");
    }).join("");
    box.addEventListener("change", function (e) { pick(k, e.target.value); });
  });
  $("[data-skin]", root).innerHTML = S.skins.map(function (c, i) { return '<label><input type="radio" name="st-skin" value="' + i + '" aria-label="Huidtint ' + (i + 1) + '"><i style="--c:' + c + '"></i></label>'; }).join("");
  $("[data-skin]", root).addEventListener("change", function (e) { st.skin = +e.target.value; apply(); });
  $("[data-zone]", root).innerHTML = ZONES.map(function (z) { return '<label class="sg"><input type="checkbox" value="' + z[0] + '"><span>' + z[1] + "</span></label>"; }).join("");
  $("[data-zone]", root).addEventListener("change", function (e) {
    var z = $$("[data-zone] input", root).filter(function (i) { return i.checked; }).map(function (i) { return i.value; }).join("");
    if (!z) { e.target.checked = true; return; }
    st.zone = z; touched.color = 1;
    /* draai naar de plek die net aan of uit ging */
    var show = e.target.checked ? e.target.value : z.charAt(0);
    ZONES.forEach(function (d) { if (d[0] === show) turn(d[2]); });
    apply();
  });
  $$("[data-range]", root).forEach(function (r) {
    r.addEventListener("input", function () { var k = r.getAttribute("data-range"); st[k] = +r.value; touched[k === "len" ? "cut" : "color"] = 1; apply(); });
  });
  function pick(k, v) {
    st[k] = v;
    touched[k === "base" || k === "light" || k === "tech" || k === "root" ? "color" : "cut"] = 1;
    if (k === "cut") {
      /* elk kapsel start op een lengte en structuur die erbij past */
      var d = { lang: [72, "0", "mid"], lagen: [62, "1", "side"], bob: [35, "0", "side"], shag: [45, "1", "mid"], pixie: [50, "0", "side"], rond: [35, "2", "mid"] }[v];
      st.len = d[0]; st.tex = d[1]; st.part = d[2];
      if (v === "rond" || v === "pixie") st.fringe = "0";
    }
    if (k === "tech") turn(v === "gezicht" ? -.25 : v === "effen" ? -.5 : 2.7);
    if (k === "fringe" || k === "cut") turn(-.4);
    apply();
  }

  /* ---------- beschrijving ---------- */
  function lenWord() {
    var c = st.cut, y;
    if (c === "pixie" || c === "rond") return st.len < 34 ? "kort" : st.len < 67 ? "halfkort" : "iets langer";
    y = { lang: [5.35, 3.35], lagen: [5.2, 3.35], bob: [6.02, 5.28], shag: [5.62, 4.15] }[c]; y = y[0] + (y[1] - y[0]) * st.len / 100;
    return y > 5.85 ? "tot aan de kaak" : y > 5.45 ? "tot aan de kin" : y > 5.05 ? "tot op de schouders" : y > 4.45 ? "tot onder de schouders" : y > 3.85 ? "tot op de borst" : "tot over de borst";
  }
  function startWord() { return st.start < 28 ? "hoog" : st.start < 56 ? "halverwege" : "in de punten"; }
  function strengthWord() { return st.strength < 45 ? "subtiel" : st.strength < 80 ? "natuurlijk" : "uitgesproken"; }
  function hairText() {
    var t = find(S.cuts, st.cut).name + ", " + lenWord() + ", " + { 0: "steil", 1: "met slag", 2: "met krul" }[st.tex];
    if (st.fringe === "1") t += ", rechte pony"; if (st.fringe === "2") t += ", gordijnpony";
    return t + ".";
  }
  function colorText() {
    var t = find(S.bases, st.base).name, l = find(S.lights, st.light).name.toLowerCase();
    if (st.tech === "effen") t += ", effen";
    else {
      t += " met " + (st.tech === "gezicht" ? "lokken rond het gezicht" : find(S.techs, st.tech).name.toLowerCase()) + " in " + l;
      if (st.tech === "balayage" || st.tech === "ombre") t += ", " + (st.start < 28 ? "hoog beginnend" : st.start < 56 ? "vanaf halverwege" : "vooral in de punten");
      t += ", " + strengthWord();
      if (st.tech !== "gezicht" && st.zone.length < 3) t += ", alleen " + { v: "vooraan", z: "aan de zijkanten", a: "achteraan", vz: "vooraan en aan de zijkanten", va: "vooraan en achteraan", za: "aan de zijkanten en achteraan" }[st.zone];
    }
    if (st.root !== "0") t += ", " + (st.root === "1" ? "licht" : "duidelijk") + " donkere wortel";
    return t + ".";
  }

  /* ---------- link waarmee het kapsel opnieuw opent ---------- */
  var KEYS = ["cut", "len", "tex", "fringe", "part", "base", "tech", "light", "start", "strength", "zone", "root", "skin"];
  function code() { return KEYS.map(function (k) { return st[k]; }).join("."); }
  function decode(c) {
    var v = (c || "").split("."), n = {}; if (v.length !== KEYS.length) return null;
    for (var i = 0; i < KEYS.length; i++) {
      var k = KEYS[i], x = v[i];
      if (typeof START[k] === "number") { x = Math.round(+x); if (!(x >= 0 && x <= 100)) return null; if (k === "skin") x = Math.min(S.skins.length - 1, x); }
      else if (k === "zone") { if (!/^v?z?a?$/.test(x) || !x) return null; }
      else if (!OPT[k].some(function (o) { return o.id === x; })) return null;
      n[k] = x;
    }
    return n;
  }

  /* ---------- toestand naar scherm en 3D ---------- */
  function dim(el, off) { el.classList.toggle("off", off); $$("input", el).forEach(function (i) { i.disabled = off; }); }
  function paint() {
    ["cut", "fringe", "part", "tex", "base", "tech", "light", "root"].forEach(function (k) { $$('input[name="st-' + k + '"]', root).forEach(function (i) { i.checked = i.value === st[k]; }); });
    $$('input[name="st-skin"]', root).forEach(function (i) { i.checked = +i.value === st.skin; });
    $$("[data-zone] input", root).forEach(function (i) { i.checked = st.zone.indexOf(i.value) >= 0; });
    $$("[data-range]", root).forEach(function (r) { var v = st[r.getAttribute("data-range")]; r.value = v; r.style.setProperty("--p", (v - r.min) / (r.max - r.min) * 100 + "%"); });
    $('[data-out="len"]').textContent = lenWord(); $('[data-out="start"]').textContent = startWord(); $('[data-out="strength"]').textContent = strengthWord();
    $('[data-out="base"]').textContent = find(S.bases, st.base).name; $('[data-out="light"]').textContent = st.tech === "effen" ? "" : find(S.lights, st.light).name;
    var solid = st.tech === "effen", face = st.tech === "gezicht";
    dim($("[data-tint]", root), solid);
    dim($('[data-dim="zone"]', root), solid || face);
    dim($('[data-dim="strength"]', root), solid);
    dim($('[data-dim="start"]', root), solid || st.tech === "highlights" || face);
    dim($('[data-opt="fringe"]', root).parentNode, st.cut === "rond" || st.cut === "pixie");
    dim($('[data-opt="part"]', root).parentNode, st.cut === "rond" || st.fringe === "2");
    $("[data-look-label]").textContent = hairText() + " " + colorText();
  }
  function to3d() {
    return {
      cut: st.cut, len: st.len / 100, tex: +st.tex, fringe: +st.fringe, part: st.part, a: find(S.bases, st.base).hex, b: find(S.lights, st.light).hex,
      tech: st.tech, start: .04 + st.start / 100 * .8, strength: st.strength / 100, zone: ["v", "z", "a"].map(function (z) { return st.zone.indexOf(z) >= 0 ? 1 : 0; }),
      root: +st.root * .3, skin: S.skins[st.skin]
    };
  }
  function apply() { paint(); if (K) K.set(to3d(), reduce); else flat(); markAdded(false); }
  function mark(a) { $$("[data-turn]", root).forEach(function (b) { b.classList.toggle("on", a !== null && Math.abs(+b.getAttribute("data-turn") - a) < .6); }); }
  function turn(a) { if (K) K.turn(a); mark(a); }
  $$("[data-turn]", root).forEach(function (b) { b.addEventListener("click", function () { turn(+b.getAttribute("data-turn")); }); });

  /* ---------- stappen op gsm ---------- */
  var tabs = $$("[data-tab]", root), panels = $$("[data-panel]", root);
  function tab(id, focus) {
    tabs.forEach(function (t) { var on = t.getAttribute("data-tab") === id; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
    panels.forEach(function (p) { p.classList.toggle("on", p.getAttribute("data-panel") === id); });
    fit();
  }
  /* op gsm groeit of krimpt het vak vloeiend mee met de gekozen stap */
  var box = $(".st-panels", root);
  function fit() { var on = $(".st-panel.on", root); box.style.height = on && getComputedStyle(tabs[0].parentNode).display !== "none" ? on.offsetHeight + "px" : ""; }
  window.addEventListener("resize", function () { fit(); });
  window.addEventListener("load", function () { fit(); });
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () {
      tab(t.getAttribute("data-tab"));
      /* begin van de stap niet achter de vaste balk laten zitten */
      var d = box.getBoundingClientRect().top - tabs[0].parentNode.getBoundingClientRect().bottom;
      if (d < -2) window.scrollBy({ top: d, behavior: reduce ? "auto" : "smooth" });
    });
    t.addEventListener("keydown", function (e) { var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); tab(tabs[(i + d + tabs.length) % tabs.length].getAttribute("data-tab"), true); } });
  });
  tab("kapsel");

  /* ---------- 3D laden zodra de studio in de buurt komt ---------- */
  var cv = $("#hoofd"), view = $("[data-view]"), loading = false, waiting = [];
  function script(src, cb) { var s = document.createElement("script"); s.src = src; s.onload = cb; s.onerror = fail; document.head.appendChild(s); }
  function run() { waiting.splice(0).forEach(function (f) { f(); }); }
  /* zonder 3D blijft alles kiesbaar, met een vaste foto van het kapsel */
  function flat() { if (view.classList.contains("flat")) $("[data-poster]").src = "img/kapsel/" + st.cut + ".webp"; }
  function fail() { view.classList.add("flat"); $("[data-turnhint]").textContent = "3D werkt niet op dit toestel. Kiezen kan wel."; flat(); run(); }
  function load() {
    if (loading) return; loading = true;
    script("js/hoofd.js", function () { script("js/kapsel3d.js", function () { setTimeout(boot, 30); }); });
  }
  function boot() {
    try { K = window.Kapsel3D(cv, { small: phone, motion: !reduce, onGrab: function () { $("[data-turnhint]").classList.add("gone"); mark(null); }, onLost: function () { K = null; fail(); } }); } catch (e) { K = null; }
    if (!K) { fail(); return; }
    K.set(to3d(), true);
    requestAnimationFrame(function () { requestAnimationFrame(function () { view.classList.add("live"); }); });
    if ("ResizeObserver" in window) new ResizeObserver(function () { if (K) K.resize(); }).observe(cv);
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { if (K) K.pause(!e[e.length - 1].isIntersecting); }).observe(cv);
    document.addEventListener("visibilitychange", function () { if (K) K.pause(document.hidden); });
    run();
  }
  if ("IntersectionObserver" in window) {
    var near = new IntersectionObserver(function (e) { if (e.some(function (x) { return x.isIntersecting; })) { near.disconnect(); load(); } }, { rootMargin: "900px 0px" });
    near.observe(root);
  } else load();

  /* ---------- naar de afspraak ---------- */
  var btn = $("[data-use-look]");
  function markAdded(on) { if (added === on) return; added = on; btn.textContent = on ? "Toegevoegd aan je afspraak" : "Voeg toe aan je afspraak"; btn.classList.toggle("done", on); }
  function detail() {
    var pics = [];
    if (K) { K.settle(); pics = [[-.5, "Voor"], [-1.45, "Zij"], [2.75, "Achter"]].map(function (p) { return { src: K.shot(330, 390, p[0]), alt: p[1] }; }); }
    else pics = [{ src: "img/kapsel/" + st.cut + ".webp", alt: find(S.cuts, st.cut).name }];
    var color = st.tech !== "effen";
    return { hair: hairText(), color: colorText(), pics: pics, link: location.href.split("#")[0] + "#look=" + code(), services: color ? (touched.cut ? ["dames", "balayage"] : ["balayage"]) : ["dames"] };
  }
  btn.addEventListener("click", function () {
    function go() { document.dispatchEvent(new CustomEvent("cote:look", { detail: detail() })); markAdded(true); }
    if (K || view.classList.contains("flat")) go(); else { waiting.push(go); load(); }
  });
  document.addEventListener("cote:look-removed", function () { markAdded(false); });

  var m = /^#look=(.+)$/.exec(location.hash), d = m && decode(decodeURIComponent(m[1]));
  if (d) { st = d; touched = { cut: 1, color: 1 }; load(); setTimeout(function () { document.getElementById("studio").scrollIntoView(); }, 60); }
  paint(); mark(null);
})();
