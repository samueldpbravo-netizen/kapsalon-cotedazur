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
    flip: [{ id: "0", name: "Nee" }, { id: "1", name: "Ja" }],
    tex: [{ id: "0", name: "Geen" }, { id: "1", name: "Licht" }, { id: "2", name: "Golvend" }],
    root: [{ id: "0", name: "Geen" }, { id: "1", name: "Zacht" }, { id: "2", name: "Sterk" }]
  };
  var ZONES = [["v", "Voor", -.35], ["z", "Zij", -1.45], ["a", "Achter", 3.14159]];
  var START = { cut: "brushing", len: 65, vol: 50, tex: "0", flip: "0", base: "donkerbruin", tech: "balayage", light: "karamel", root: "0", start: 42, strength: 70, zone: "vza", skin: 1 };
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
  pickBox.addEventListener("pointerover", function (e) { var t = e.pointerType === "mouse" && e.target.closest(".thumb"); if (t && K) K.warm($("input", t).value); });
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
    r.addEventListener("input", function () { var k = r.getAttribute("data-range"); st[k] = +r.value; touched[k === "len" || k === "vol" ? "cut" : "color"] = 1; apply(); });
  });
  function pick(k, v) {
    st[k] = v;
    touched[k === "base" || k === "light" || k === "tech" || k === "root" ? "color" : "cut"] = 1;
    if (k === "cut") {
      /* elk kapsel start op zijn gewone lengte en vanuit de kant waar je het best ziet */
      var c = find(S.cuts, v); st.len = c.n; st.vol = 50; st.tex = "0";
      turn(c.y);
    }
    if (k === "tech") turn(v === "gezicht" ? -.25 : v === "effen" ? -.5 : 2.7);
    apply();
  }

  /* ---------- beschrijving ---------- */
  /* zelfde rekenregel als in kapsel3d.js: tot waar komt het haar */
  function low(c) {
    var o = c.o, l = st.len / 100, n = o.nat || .65, piv = 6.35, top = Math.min(6, Math.max(c.lo + .45, 5.3));
    return l < n ? top + (c.lo - top) * l / n : piv + (c.lo - piv) * (1 + ((o.max || 1.35) - 1) * (l - n) / (1 - n));
  }
  function lenWord() {
    var c = find(S.cuts, st.cut), m = c.o.mode, y;
    if (m) return m === "puff" ? (st.len < 34 ? "strak" : st.len < 67 ? "gewoon volume" : "veel volume") : st.len < 30 ? "kort" : st.len < 75 ? "halflang" : "lang";
    y = low(c);
    return y > 5.75 ? "tot aan de kaak" : y > 5.4 ? "tot aan de kin" : y > 4.95 ? "tot op de schouders" : y > 4.4 ? "tot onder de schouders" : y > 3.75 ? "tot op de borst" : "tot over de borst";
  }
  function volWord() { return st.vol < 34 ? "weinig" : st.vol < 67 ? "gewoon" : "veel"; }
  function startWord() { return st.start < 28 ? "hoog" : st.start < 56 ? "halverwege" : "in de punten"; }
  function strengthWord() { return st.strength < 45 ? "subtiel" : st.strength < 80 ? "natuurlijk" : "uitgesproken"; }
  function hairText() {
    var c = find(S.cuts, st.cut), t = c.name + ", " + lenWord();
    if (c.wave && st.tex !== "0") t += st.tex === "1" ? ", met lichte slag" : ", golvend";
    if (c.o.mode !== "puff" && volWord() !== "gewoon") t += ", " + volWord() + " volume";
    if (st.flip === "1") t += ", gespiegeld";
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
  var KEYS = ["cut", "len", "vol", "tex", "flip", "base", "tech", "light", "start", "strength", "zone", "root", "skin"];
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
    ["cut", "tex", "flip", "base", "tech", "light", "root"].forEach(function (k) { $$('input[name="st-' + k + '"]', root).forEach(function (i) { i.checked = i.value === st[k]; }); });
    $$('input[name="st-skin"]', root).forEach(function (i) { i.checked = +i.value === st.skin; });
    $$("[data-zone] input", root).forEach(function (i) { i.checked = st.zone.indexOf(i.value) >= 0; });
    $$("[data-range]", root).forEach(function (r) { var v = st[r.getAttribute("data-range")]; r.value = v; r.style.setProperty("--p", (v - r.min) / (r.max - r.min) * 100 + "%"); });
    $('[data-out="len"]').textContent = lenWord(); $('[data-out="vol"]').textContent = volWord(); $('[data-out="start"]').textContent = startWord(); $('[data-out="strength"]').textContent = strengthWord();
    $('[data-out="base"]').textContent = find(S.bases, st.base).name; $('[data-out="light"]').textContent = st.tech === "effen" ? "" : find(S.lights, st.light).name;
    var solid = st.tech === "effen", face = st.tech === "gezicht";
    dim($("[data-tint]", root), solid);
    dim($('[data-dim="zone"]', root), solid || face);
    dim($('[data-dim="strength"]', root), solid);
    dim($('[data-dim="start"]', root), solid || st.tech === "highlights" || face);
    var c = find(S.cuts, st.cut), puff = c.o.mode === "puff";
    $("[data-len-label]", root).textContent = puff ? "Volume" : c.o.mode === "tail" ? (c.g === "vlecht" ? "Lengte van de vlecht" : "Lengte") : "Lengte";
    dim($('[data-dim="vol"]', root), puff); dim($('[data-dim="tex"]', root), !c.wave);
    $("[data-look-label]").textContent = hairText() + " " + colorText();
  }
  function to3d() {
    return {
      cut: st.cut, len: st.len / 100, vol: st.vol / 100, tex: +st.tex, flip: +st.flip, a: find(S.bases, st.base).hex, b: find(S.lights, st.light).hex,
      tech: st.tech, start: .04 + st.start / 100 * .8, strength: st.strength / 100, zone: ["v", "z", "a"].map(function (z) { return st.zone.indexOf(z) >= 0 ? 1 : 0; }),
      root: +st.root * .3, skin: S.skins[st.skin]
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
  var META = {}, late = 0; S.cuts.forEach(function (c) { META[c.id] = c.o; });
  /* alleen iets tonen als het laden echt even duurt */
  function wait(on, bad) {
    var w = $("[data-wait]"); clearTimeout(late);
    if (on) late = setTimeout(function () { w.textContent = "Kapsel laden"; w.classList.add("on"); }, 250);
    else if (bad) { w.textContent = "Dit kapsel laadt niet. Kies een ander of probeer opnieuw."; w.classList.add("on"); }
    else w.classList.remove("on");
  }
  function boot() {
    try { K = window.Kapsel3D(cv, { small: phone, motion: !reduce, styles: META, base: "haar3d/", onWait: wait, onGrab: function () { $("[data-turnhint]").classList.add("gone"); mark(null); }, onLost: function () { K = null; fail(); } }); } catch (e) { K = null; }
    if (!K) { fail(); return; }
    ready = K.set(to3d(), true);
    ready.then(function () { requestAnimationFrame(function () { requestAnimationFrame(function () { view.classList.add("live"); }); }); });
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
    if (K) ready.then(go); else if (view.classList.contains("flat")) go(); else { waiting.push(go); load(); }
  });
  document.addEventListener("cote:look-removed", function () { markAdded(false); });

  var m = /^#look=(.+)$/.exec(location.hash), d = m && decode(decodeURIComponent(m[1]));
  if (d) { st = d; touched = { cut: 1, color: 1 }; load(); setTimeout(function () { document.getElementById("studio").scrollIntoView(); }, 60); }
  paint(); mark(null); showPick();
})();
