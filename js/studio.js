/* Kapselstudio: kapsel, slag, kleur en techniek kiezen op een 3D-hoofd, en meenemen naar de afspraak. */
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
    cut: S.cuts, tech: S.techs, base: S.colors, light: S.colors,
    flip: [{ id: "0", name: "Nee" }, { id: "1", name: "Ja" }],
    root: [{ id: "0", name: "Geen" }, { id: "1", name: "Zacht" }, { id: "2", name: "Sterk" }]
  };
  var ZONES = [["v", "Voor", -.35], ["z", "Zij", -1.45], ["a", "Achter", 3.14159]];
  var START = { cut: "half-lagen", slag: 30, flip: "0", base: "chocolade", tech: "balayage", light: "karamel", root: "0", start: 42, strength: 80, zone: "vza", skin: 1 };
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
  /* soorten kapsels: de lijst blijft even groot, alleen de inhoud wisselt */
  var pickBox = $('[data-opt="cut"]', root), group = "";
  $("[data-filter]", root).innerHTML = S.groups.map(function (g) { return '<button type="button" data-g="' + g[0] + '" aria-pressed="' + (g[0] === "") + '">' + g[1] + "</button>"; }).join("");
  function inGroup(c) { return !group || (group === "pony" ? !!c.pony : c.g === group); }
  function showPick(soft) {
    var i = $('input[value="' + st.cut + '"]', pickBox), t = i && i.parentNode; if (!t || t.hidden) return;
    pickBox.scrollTo({ left: t.offsetLeft - pickBox.clientWidth / 2 + t.offsetWidth / 2, top: t.offsetTop - pickBox.clientHeight / 2 + t.offsetHeight / 2, behavior: soft && !reduce ? "smooth" : "auto" });
  }
  function filter(g) {
    if (g === group) return; group = g;
    $$("[data-g]", root).forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-g") === g); });
    pickBox.classList.add("swap");
    setTimeout(function () {
      $$(".thumb", pickBox).forEach(function (t, i) { t.hidden = !inGroup(S.cuts[i]); });
      pickBox.scrollTo(0, 0); showPick(); pickBox.classList.remove("swap");
    }, reduce ? 0 : 150);
  }
  $("[data-filter]", root).addEventListener("click", function (e) {
    var b = e.target.closest("[data-g]"); if (!b) return; filter(b.getAttribute("data-g"));
    var f = b.parentNode; f.scrollTo({ left: b.offsetLeft - f.clientWidth / 2 + b.offsetWidth / 2, behavior: reduce ? "auto" : "smooth" });
  });
  /* ---------- kleur: een staal kiezen of zelf mengen ---------- */
  /* eigen mix staat in de keuze als x + kleurcode, bijvoorbeeld x7a3b2f */
  function isMix(v) { return /^x[0-9a-f]{6}$/.test(v); }
  function hex(v) { return isMix(v) ? "#" + v.slice(1) : find(S.colors, v).hex; }
  function toHsl(h) {
    var r = parseInt(h.slice(1, 3), 16) / 255, g = parseInt(h.slice(3, 5), 16) / 255, b = parseInt(h.slice(5, 7), 16) / 255, a = Math.max(r, g, b), i = Math.min(r, g, b), l = (a + i) / 2, d = a - i, u = 0;
    if (d) u = a === r ? ((g - b) / d + 6) % 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [Math.round(u * 60), Math.round(d ? d / (1 - Math.abs(2 * l - 1)) * 100 : 0), Math.round(l * 100)];
  }
  function toHex(h, s, l) {
    s /= 100; l /= 100; var c = (1 - Math.abs(2 * l - 1)) * s;
    return [0, 8, 4].map(function (n) { var k = (n + h / 30) % 12; return ("0" + Math.round((l - c / 2 * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255).toString(16)).slice(-2); }).join("");
  }
  /* bij een eigen mix ook zeggen op welk staal hij lijkt: dat zegt een kapper meer dan een kleurcode */
  function near(h) {
    function rgb(x) { return [1, 3, 5].map(function (i) { return parseInt(x.slice(i, i + 2), 16); }); }
    var a = rgb(h), best = null, bd = 1e9; S.colors.forEach(function (c) { var b = rgb(c.hex), d = 3 * Math.pow(a[0] - b[0], 2) + 4 * Math.pow(a[1] - b[1], 2) + 2 * Math.pow(a[2] - b[2], 2); if (d < bd) { bd = d; best = c; } });
    return best.name.toLowerCase();
  }
  function colorName(v) { return isMix(v) ? "Eigen mix, dicht bij " + near(hex(v)) : find(S.colors, v).name; }
  var MIX = {};
  $$("[data-mix]", root).forEach(function (box) {
    var k = box.getAttribute("data-mix"), R = [["h", "Tint", 0, 360], ["l", "Donker naar licht", 4, 92], ["s", "Zacht naar fel", 0, 100]];
    box.innerHTML = R.map(function (r) { return '<label class="mx"><span>' + r[1] + '</span><input type="range" min="' + r[2] + '" max="' + r[3] + '" data-m="' + r[0] + '"></label>'; }).join("");
    MIX[k] = { h: 0, s: 0, l: 0, key: "" };
    box.addEventListener("input", function (e) {
      var m = MIX[k]; m[e.target.getAttribute("data-m")] = +e.target.value;
      st[k] = m.key = "x" + toHex(m.h, m.s, m.l); touched.color = 1; apply();
    });
  });
  function paintMix(k) {
    var m = MIX[k], box = $('[data-mix="' + k + '"]', root);
    /* na een staal springen de schuiven naar die kleur, tijdens het mengen blijven ze staan */
    if (m.key !== st[k]) { var c = toHsl(hex(st[k])); m.h = c[0]; m.s = c[1]; m.l = c[2]; m.key = st[k]; }
    ["h", "s", "l"].forEach(function (x) { $('[data-m="' + x + '"]', box).value = m[x]; });
    box.style.setProperty("--h", m.h); box.style.setProperty("--s", m.s + "%"); box.style.setProperty("--l", m.l + "%"); box.style.setProperty("--mix", hex(st[k]));
    box.classList.toggle("own", isMix(st[k]));
  }
  var more = $("[data-mix-toggle]", root);
  if (more) more.addEventListener("click", function () { var on = more.getAttribute("aria-expanded") !== "true"; more.setAttribute("aria-expanded", on); $("#mix-light").classList.toggle("open", on); more.textContent = on ? "Menger sluiten" : "Zelf mengen"; fit(on ? 1 : -1); });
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
    r.addEventListener("input", function () { var k = r.getAttribute("data-range"); st[k] = +r.value; touched[k === "slag" ? "cut" : "color"] = 1; apply(); });
  });
  function pick(k, v) {
    st[k] = v;
    touched[k === "base" || k === "light" || k === "tech" || k === "root" ? "color" : "cut"] = 1;
    if (k === "cut") {
      /* elk kapsel begint met zijn eigen slag en vanuit de kant waar je het best ziet */
      var c = find(S.cuts, v); st.slag = c.slag || 0;
      turn(st.flip === "1" ? -c.y : c.y);
    }
    if (k === "tech") turn(v === "gezicht" ? -.25 : v === "effen" ? -.5 : 2.7);
    apply();
  }

  /* ---------- beschrijving ---------- */
  function slagWord() { var c = find(S.cuts, st.cut); return c.slag === undefined ? "vast bij dit kapsel" : st.slag < 6 ? "steil" : st.slag < 36 ? "lichte slag" : st.slag < 60 ? "golvend" : st.slag < 80 ? "grote golven" : "diepe golven"; }
  function startWord() { return st.start < 28 ? "hoog" : st.start < 56 ? "halverwege" : "in de punten"; }
  function strengthWord() { return st.strength < 45 ? "subtiel" : st.strength < 80 ? "natuurlijk" : "uitgesproken"; }
  function hairText() {
    var c = find(S.cuts, st.cut), t = c.name;
    if (c.slag !== undefined) t += ", " + (st.slag >= 6 && st.slag < 36 ? "met lichte slag" : st.slag >= 60 ? "met " + slagWord() : slagWord());
    if (st.flip === "1") t += ", gespiegeld";
    return t + ".";
  }
  function colorText() {
    var t = colorName(st.base), l = colorName(st.light); l = l.charAt(0).toLowerCase() + l.slice(1); if (isMix(st.light)) l = "een " + l;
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
  var KEYS = ["cut", "slag", "flip", "base", "tech", "light", "start", "strength", "zone", "root", "skin"];
  function code() { return KEYS.map(function (k) { return st[k]; }).join("."); }
  function decode(c) {
    var v = (c || "").split("."), n = {}; if (v.length !== KEYS.length) return null;
    for (var i = 0; i < KEYS.length; i++) {
      var k = KEYS[i], x = v[i];
      if (typeof START[k] === "number") { x = Math.round(+x); if (!(x >= 0 && x <= 100)) return null; if (k === "skin") x = Math.min(S.skins.length - 1, x); }
      else if (k === "zone") { if (!/^v?z?a?$/.test(x) || !x) return null; }
      else if ((k === "base" || k === "light") && isMix(x)) { /* eigen mix */ }
      else if (!OPT[k].some(function (o) { return o.id === x; })) return null;
      n[k] = x;
    }
    return n;
  }

  /* ---------- toestand naar scherm en 3D ---------- */
  function dim(el, off) { el.classList.toggle("off", off); $$("input", el).forEach(function (i) { i.disabled = off; }); }
  function paint() {
    ["cut", "flip", "base", "tech", "light", "root"].forEach(function (k) { $$('input[name="st-' + k + '"]', root).forEach(function (i) { i.checked = i.value === st[k]; }); });
    $$('input[name="st-skin"]', root).forEach(function (i) { i.checked = +i.value === st.skin; });
    $$("[data-zone] input", root).forEach(function (i) { i.checked = st.zone.indexOf(i.value) >= 0; });
    $$("[data-range]", root).forEach(function (r) { var v = st[r.getAttribute("data-range")]; r.value = v; r.style.setProperty("--p", (v - r.min) / (r.max - r.min) * 100 + "%"); });
    $('[data-out="slag"]').textContent = slagWord(); $('[data-out="start"]').textContent = startWord(); $('[data-out="strength"]').textContent = strengthWord();
    $('[data-out="base"]').textContent = isMix(st.base) ? "Eigen mix" : colorName(st.base); $('[data-out="light"]').textContent = st.tech === "effen" ? "" : isMix(st.light) ? "Eigen mix" : colorName(st.light);
    paintMix("base"); paintMix("light");
    var solid = st.tech === "effen", face = st.tech === "gezicht";
    dim($("[data-tint]", root), solid);
    dim($('[data-dim="zone"]', root), solid || face);
    dim($('[data-dim="strength"]', root), solid);
    dim($('[data-dim="start"]', root), solid || st.tech === "highlights" || face);
    dim($('[data-dim="slag"]', root), find(S.cuts, st.cut).slag === undefined);
    $("[data-look-label]").textContent = hairText() + " " + colorText();
  }
  function to3d() {
    return {
      cut: st.cut, slag: find(S.cuts, st.cut).slag === undefined ? 0 : st.slag / 100, flip: +st.flip, a: hex(st.base), b: hex(st.light),
      tech: st.tech, start: .04 + st.start / 100 * .8, strength: st.strength / 100, zone: ["v", "z", "a"].map(function (z) { return st.zone.indexOf(z) >= 0 ? 1 : 0; }),
      root: +st.root * .36, skin: S.skins[st.skin]
    };
  }
  var ready = Promise.resolve();
  function apply() { paint(); if (K) ready = K.set(to3d(), reduce); else flat(); markAdded(false); }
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
  function fit(anim) {
    /* tijdens het open- of dichtklappen van de menger de hoogte laten volgen */
    if (anim) { var t0 = performance.now(); box.style.transition = "none"; (function f() { fit(); if (performance.now() - t0 < 380) requestAnimationFrame(f); else box.style.transition = ""; })(); return; }
    var on = $(".st-panel.on", root); box.style.height = on && getComputedStyle(tabs[0].parentNode).display !== "none" ? on.offsetHeight + "px" : ""; }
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
    ready = K.set(to3d(), true);
    ready.then(function () { requestAnimationFrame(function () { requestAnimationFrame(function () { view.classList.add("live"); }); }); });
    if ("ResizeObserver" in window) new ResizeObserver(function () { if (K) K.resize(); }).observe(cv);
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { if (K) K.pause(!e[e.length - 1].isIntersecting); }).observe(cv);
    document.addEventListener("visibilitychange", function () { if (K) K.pause(document.hidden); });
    run();
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (e) { if (e.some(function (x) { return x.isIntersecting; })) { io.disconnect(); load(); } }, { rootMargin: "900px 0px" });
    io.observe(root);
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
    if (K) ready.then(go); else if (view.classList.contains("flat")) go(); else { waiting.push(go); load(); }
  });
  document.addEventListener("cote:look-removed", function () { markAdded(false); });

  var m = /^#look=(.+)$/.exec(location.hash), d = m && decode(decodeURIComponent(m[1]));
  if (d) { st = d; touched = { cut: 1, color: 1 }; load(); setTimeout(function () { document.getElementById("studio").scrollIntoView(); }, 60); }
  paint(); mark(null); showPick();
})();
