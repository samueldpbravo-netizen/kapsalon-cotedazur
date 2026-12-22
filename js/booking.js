/* Afspraak aanvragen: kiezen, nakijken, versturen. Bewaart niets in de browser. */
(function () {
  "use strict";
  var D = window.COTE, H = window.COTE_H, B = D.booking;
  var form = document.getElementById("booking");
  if (!form) return;
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  var checks = $("[data-svc-checks]");
  checks.innerHTML = D.services.map(function (s) {
    return '<label class="check"><input type="checkbox" name="svc" value="' + s.id + '" aria-label="' + esc(s.name) + '"><span>' + esc(s.short || s.name) + "</span></label>";
  }).join("");

  var look = null;
  var lookBox = $("[data-look]");
  function pics(l) { return l.pics.map(function (p) { return '<figure><img src="' + esc(p.src) + '" alt="' + esc(p.alt) + '" width="165" height="195"></figure>'; }).join(""); }
  function showLook(l) {
    look = l;
    if (!l) { lookBox.classList.remove("show"); $("button", lookBox).tabIndex = -1; document.dispatchEvent(new CustomEvent("cote:look-removed")); return; }
    $("[data-look-text]").textContent = l.hair + " " + l.color;
    $("[data-look-pics]").innerHTML = pics(l);
    $("button", lookBox).tabIndex = 0;
    lookBox.classList.add("show");
  }
  $("[data-look-remove]").addEventListener("click", function () { showLook(null); });

  function goForm() {
    var target = document.getElementById("afspraak");
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (target) target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }
  function pick(id) {
    var box = $('input[name=svc][value="' + id + '"]', form);
    if (box) box.checked = true;
    if (!$("[data-summary]").classList.contains("show")) return;
    edit();
  }
  document.addEventListener("cote:look", function (e) { showLook(e.detail); e.detail.services.forEach(pick); goForm(); });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ask]");
    if (!b) return;
    pick(b.getAttribute("data-ask")); goForm();
  });

  /* Datum: vanaf morgen */
  var date = $("#bdate"), hint = $("[data-bhint]");
  var tomorrow = new Date(); tomorrow.setHours(12, 0, 0, 0); tomorrow.setDate(tomorrow.getDate() + 1);
  date.min = H.iso(tomorrow);
  var max = new Date(tomorrow); max.setMonth(max.getMonth() + 4);
  date.max = H.iso(max);
  function parseDate(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ""); return m ? new Date(+m[1], m[2] - 1, +m[3], 12) : null; }
  function nextOpen(d) {
    var x = new Date(d);
    for (var i = 0; i < 21; i++) { x.setDate(x.getDate() + 1); if (H.hoursOn(x)) return x; }
    return null;
  }
  function longDate(d) { return d.toLocaleDateString("nl-BE", { weekday: "long", day: "numeric", month: "long" }); }
  var open = [1, 2, 3, 4, 5, 6, 0].filter(function (d) { return D.hours[d]; });
  var openDays = "De kapsalon is open van " + H.DAYS[open[0]].toLowerCase() + " tot " + H.DAYS[open[open.length - 1]].toLowerCase() + ".";
  function checkDate() {
    var d = parseDate(date.value);
    hint.classList.remove("warn"); hint.textContent = openDays;
    if (!d) return false;
    if (d < parseDate(date.min)) { hint.classList.add("warn"); hint.textContent = "Kies een dag vanaf morgen."; return false; }
    if (d > parseDate(date.max)) { hint.classList.add("warn"); hint.textContent = "Kies een dag in de komende vier maanden."; return false; }
    var c = H.closure(d);
    if (c || !H.hoursOn(d)) {
      var n = nextOpen(d);
      hint.classList.add("warn");
      hint.textContent = (c ? "Dan is de kapsalon gesloten (" + c.label.toLowerCase() + ")." : "Op " + H.DAYS[d.getDay()].toLowerCase() + " is de kapsalon gesloten.") + (n ? " De eerstvolgende open dag is " + longDate(n) + "." : "");
      return false;
    }
    var h = H.hoursOn(d);
    hint.textContent = longDate(d).replace(/^./, function (c) { return c.toUpperCase(); }) + ", open van " + h[0] + " tot " + h[1] + ".";
    return true;
  }
  checkDate();
  date.addEventListener("change", checkDate);
  date.addEventListener("input", checkDate);

  /* Nakijken */
  function digits(v) { return (v || "").replace(/\D/g, ""); }
  function validate() {
    var miss = [];
    $$("fieldset", form).forEach(function (f) { f.classList.remove("missing"); });
    $$(".invalid", form).forEach(function (el) { el.classList.remove("invalid"); });
    var svc = $$("input[name=svc]:checked", form);
    if (!svc.length) { miss.push("wat je wil laten doen"); $('[data-f="svc"]').classList.add("missing"); }
    if (!checkDate()) { miss.push("een dag waarop de kapsalon open is"); $('[data-f="when"]').classList.add("missing"); date.classList.add("invalid"); }
    var name = $("#bname"), phone = $("#bphone");
    if (name.value.trim().length < 2) { miss.push("je naam"); name.classList.add("invalid"); $('[data-f="who"]').classList.add("missing"); }
    if (digits(phone.value).length < 9) { miss.push("een telefoonnummer"); phone.classList.add("invalid"); $('[data-f="who"]').classList.add("missing"); }
    return miss;
  }
  function list(a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " en " + a[a.length - 1]; }

  var current = null;
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var miss = validate(), err = $("[data-berr]");
    if (miss.length) {
      err.textContent = "Nog nodig: " + list(miss) + ".";
      var first = $("fieldset.missing", form);
      if (first) first.scrollIntoView({ block: "center" });
      return;
    }
    err.textContent = "";
    var svc = $$("input[name=svc]:checked", form).map(function (i) {
      for (var k = 0; k < D.services.length; k++) if (D.services[k].id === i.value) return D.services[k].name;
      return i.value;
    });
    current = {
      services: svc,
      look: look,
      date: longDate(parseDate(date.value)),
      part: $("#bpart").value,
      name: $("#bname").value.trim(),
      phone: $("#bphone").value.trim(),
      note: $("#bnote").value.trim()
    };
    var rows = [["Wat", current.services.join(", ")]];
    if (current.look) rows.push(["Kapsel", current.look.hair], ["Kleur", current.look.color]);
    rows.push(["Wanneer", current.date + ", " + current.part.toLowerCase()], ["Naam", current.name], ["Telefoon", current.phone]);
    if (current.note) rows.push(["Opmerking", current.note]);
    $("[data-sum]").innerHTML = rows.map(function (r) { return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("");
    var sp = $("[data-sum-pics]"); sp.hidden = !current.look; sp.innerHTML = current.look ? pics(current.look) : "";
    form.style.display = "none";
    var sum = $("[data-summary]");
    sum.classList.add("show");
    sum.scrollIntoView({ block: "center" });
  });

  function edit() {
    $("[data-summary]").classList.remove("show");
    form.style.display = "";
  }
  $("[data-bedit]").addEventListener("click", function () { edit(); form.scrollIntoView({ block: "start" }); });

  /* Versturen */
  function body(c) {
    var t = "Nieuwe aanvraag via de website\n\n";
    t += "Wat: " + c.services.join(", ") + "\n";
    if (c.look) t += "Kapsel: " + c.look.hair + "\nKleur: " + c.look.color + "\nBekijk het kapsel in 3D: " + c.look.link + "\n";
    t += "Voorkeur: " + c.date + ", " + c.part.toLowerCase() + "\n";
    t += "Naam: " + c.name + "\nTelefoon: " + c.phone + "\n";
    if (c.note) t += "Opmerking: " + c.note + "\n";
    return t;
  }
  var modal = document.getElementById("modal");
  function openModal(title, text) {
    if (title) $("#modal-title").textContent = title;
    if (text) $("p", modal).textContent = text;
    modal.hidden = false;
    var close = $("[data-close-modal]", modal); if (close) close.focus();
  }
  function closeModal() { modal.hidden = true; }
  $$("[data-close-modal]").forEach(function (b) { b.addEventListener("click", closeModal); });
  modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden) closeModal(); });

  var sendBtn = $("[data-bsend]");
  sendBtn.addEventListener("click", function () {
    if (!current) return;
    if (B.demo) { openModal("Dit is een demo", "Na de lancering komt je aanvraag hier rechtstreeks bij de kapsalon terecht. Voor nu kan je bellen."); return; }
    if (B.web3formsKey && window.fetch) {
      sendBtn.disabled = true;
      fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ access_key: B.web3formsKey, subject: "Afspraak: " + current.name, from_name: "Website " + D.name, message: body(current) })
      }).then(function (r) { return r.json(); }).then(function (j) {
        sendBtn.disabled = false;
        if (j && j.success) openModal("Verstuurd", "Bedankt " + current.name + ". De kapsalon belt of mailt je terug met een vast uur.");
        else throw new Error("fail");
      }).catch(function () {
        sendBtn.disabled = false;
        openModal("Niet gelukt", "Je aanvraag is niet verstuurd. Bel de kapsalon op " + D.phone + ".");
      });
      return;
    }
    location.href = "mailto:" + B.email + "?subject=" + encodeURIComponent("Afspraak: " + current.name) + "&body=" + encodeURIComponent(body(current));
  });
})();
