/*
  Laadscherm: de zon van het logo komt op uit de golven. Daarna zakt de zee weg en staat de site er.
  Alleen bij het openen van de startpagina, nooit bij "minder beweging". Het scriptje in de <head> zet de klasse "laadt"
  en haalt ze na 6,5 seconden hoe dan ook weg.
*/
(function () {
  "use strict";
  var DUUR = 1650, WEG = 1150;
  var d = document.documentElement, box = document.querySelector("[data-laad]");
  if (!d.classList.contains("laadt") || !box) return;
  function $(s) { return box.querySelector(s); }
  function deel(v, a, b) { return Math.max(0, Math.min(1, (v - a) / (b - a))); }

  /* wat er echt geladen moet zijn: letters, de beelden bovenaan en de rest van de pagina */
  var taken = [], t0 = 0, vorig = 0, vol = 0;
  function taak(p) { var n = taken.push(0) - 1, ok = function () { taken[n] = 1; }; p.then(ok, ok); }
  if (document.fonts && document.fonts.ready) taak(document.fonts.ready);
  taak(new Promise(function (ok) { if (document.readyState === "complete") ok(); else window.addEventListener("load", ok); }));

  var zon = $("[data-zon]"), golven = [].slice.call(box.querySelectorAll("[data-golf]"));
  function zacht(v) { return v * (1.35 - .35 * v); }
  function teken(v, s) {
    zon.setAttribute("transform", "translate(0 " + (56 * (1 - zacht(v))) + ")");
    golven.forEach(function (g, i) { g.setAttribute("transform", "translate(" + (-((s * (i % 2 ? 34 : 24) + i * 17) % 60)) + " " + Math.sin(s * 2.4 + i) * 1.6 + ")"); });
  }
  function open() {}

  function beeld(nu) {
    if (!d.classList.contains("laadt")) return;
    if (!t0) t0 = vorig = nu;
    var echt = taken.reduce(function (a, b) { return a + b; }, 0) / taken.length, tijd = Math.min(1, (nu - t0) / DUUR);
    var doel = echt >= 1 ? tijd : Math.min(tijd, .2 + .6 * echt);
    vol = Math.max(vol, Math.min(doel, vol + (nu - vorig) / DUUR * 1.8)); vorig = nu;
    teken(vol, (nu - t0) / 1000);
    if (vol < 1) return requestAnimationFrame(beeld);
    d.classList.add("opent"); d.classList.remove("laadt");
    document.dispatchEvent(new Event("site-open"));
    open();
    setTimeout(function () { d.classList.remove("opent"); box.remove(); }, WEG);
  }
  requestAnimationFrame(beeld);
})();
