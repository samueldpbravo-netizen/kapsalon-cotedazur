/*
  Alle gegevens van de zaak. Pas dit bestand aan, de site volgt vanzelf.
  Te bevestigen met de zaak: zie README.md (uren, e-mailadres, teksten over de behandelingen).
*/
window.COTE = {
  name: "Kapsalon Cotedazur",
  street: "Burgstraat 85",
  city: "9000 Gent",
  phone: "09 324 55 55",
  phoneIntl: "+3293245555",
  email: "cotedazur85@hotmail.com",
  vat: "BE 0899.438.735",
  since: 2008,
  maps: "https://www.google.com/maps/search/?api=1&query=Kapsalon+Cotedazur+Burgstraat+85+9000+Gent",
  rating: { score: "4,9", count: 139 },

  /* 0 = zondag ... 6 = zaterdag. null = gesloten. */
  hours: {
    0: null,
    1: null,
    2: null,
    3: ["09:00", "18:00"],
    4: ["09:00", "18:00"],
    5: ["09:00", "18:00"],
    6: ["09:00", "18:00"]
  },
  /* Uitzonderlijke sluitingsdagen, bv. { from: "2027-08-01", to: "2027-08-15", label: "Vakantie" } */
  closures: [],

  booking: {
    /* Zolang demo true is, verstuurt de site niets en toont ze een demo-melding. */
    demo: true,
    email: "cotedazur85@hotmail.com",
    /* Optioneel: gratis sleutel van web3forms.com, dan komt de aanvraag rechtstreeks in de mailbox. */
    web3formsKey: ""
  },

  services: [
    { id: "balayage", name: "Balayage", alt: "Voor en na een kleurbehandeling in de kapsalon", kind: "Kleur", text: "Kleur die met de hand op het haar wordt geschilderd. Groeit zacht uit, zonder harde lijn. Op de foto zie je een klant voor en na." },
    { id: "dames", name: "Dameskapsel", kind: "Knippen", text: "Wassen, knippen en brushen. Kom met een idee of een foto, dan bekijken we samen wat bij je past." },
    { id: "extensions", name: "Haarextensies", short: "Extensions", kind: "Lengte en volume", text: "Meer lengte of meer volume met extensions, afgestemd op de kleur van je eigen haar." },
    { id: "weave", name: "Haarweefsels", short: "Weave", kind: "Weave", text: "Extra haar dat op vlechtjes wordt vastgenaaid. Voor lengte, volume of een volledig nieuwe look." },
    { id: "keratine", name: "Keratinebehandeling", short: "Keratine", kind: "Verzorging", text: "Een behandeling tegen pluis. Je haar wordt gladder, glanzender en makkelijker om te brushen." },
    { id: "kinderen", name: "Kinderkapsel", kind: "Knippen", text: "Knippen voor kinderen, rustig en zonder gedoe." }
  ],

  /* Kapselstudio. Foto's van de keuzes staan in img/kapsel. */
  studio: {
    /* g = soort, y = kijkhoek, n = gewone lengte op de schuif, lo = laagste punt van het haar, o = instellingen voor de 3D-weergave */
    groups: [["", "Alles"], ["kort", "Kort"], ["bob", "Bob"], ["half", "Halflang"], ["lang", "Lang"], ["krul", "Krullen"], ["vlecht", "Vlechten"], ["op", "Opgestoken"], ["pony", "Met pony"]],
    cuts: [
      { id: "kort-krul", name: "Kort met krul", g: "kort", y: -0.6, n: 50, o: { mode: "puff" } },
      { id: "pixie", name: "Pixie", g: "kort", y: -0.6, n: 50, o: { mode: "puff" } },
      { id: "pixie-lok", name: "Pixie met lange lok", g: "kort", pony: 1, y: -0.6, n: 50, o: { mode: "puff" } },
      { id: "naar-achter", name: "Strak naar achter", g: "kort", y: -0.6, n: 50, o: { mode: "puff" } },
      { id: "kort-gestileerd", name: "Kort gestileerd", g: "kort", y: -0.6, n: 50, o: { mode: "puff" } },
      { id: "stekels", name: "Korte stekels", g: "kort", y: -0.6, n: 50, o: { mode: "puff" } },
      { id: "zijscheiding", name: "Achter het oor", g: "kort", wave: 1, y: -0.6, n: 60, lo: 5.4, o: { mode: "fall", nat: 0.6, max: 1.25 } },
      { id: "bob-recht", name: "Rechte bob", g: "bob", wave: 1, y: -0.6, n: 50, lo: 5.2, o: { nat: 0.5, max: 1.45 } },
      { id: "bob-recht-pony", name: "Rechte bob met pony", g: "bob", pony: 1, wave: 1, y: -0.6, n: 50, lo: 5.32, o: { nat: 0.5, max: 1.45 } },
      { id: "bob-binnen", name: "Naar binnen gebrusht", g: "bob", wave: 1, y: -0.6, n: 50, lo: 5.41, o: { nat: 0.5, max: 1.45 } },
      { id: "bob-binnen-pony", name: "Gebrusht met pony", g: "bob", pony: 1, wave: 1, y: -0.6, n: 50, lo: 5.41, o: { nat: 0.5, max: 1.45 } },
      { id: "bob-aflopend", name: "Aflopende bob", g: "bob", wave: 1, y: -0.6, n: 55, lo: 5.05, o: { nat: 0.55, max: 1.3 } },
      { id: "bob-aflopend-pony", name: "Aflopend met pony", g: "bob", pony: 1, wave: 1, y: -0.6, n: 55, lo: 4.97, o: { nat: 0.55, max: 1.3 } },
      { id: "bob-asymmetrisch", name: "Asymmetrische bob", g: "bob", pony: 1, wave: 1, y: -0.6, n: 50, lo: 5.59, o: { nat: 0.5, max: 1.4 } },
      { id: "bob-lok", name: "Bob met lange lok", g: "bob", pony: 1, wave: 1, y: -0.6, n: 50, lo: 5.58, o: { nat: 0.5, max: 1.4 } },
      { id: "bob-volle-pony", name: "Volle pony", g: "bob", pony: 1, wave: 1, y: -0.6, n: 55, lo: 5.04, o: { nat: 0.55, max: 1.35 } },
      { id: "bob-golf", name: "Vintage golf", g: "bob", y: -0.6, n: 44, o: { mode: "tail", min: 0.8, max: 1.25, piv: 6.6 } },
      { id: "bob-rond", name: "Ronde bob", g: "bob", pony: 1, wave: 1, y: -0.6, n: 50, lo: 5.63, o: { nat: 0.5, max: 1.4 } },
      { id: "bob-luchtig", name: "Luchtige bob", g: "bob", pony: 1, wave: 1, y: -0.6, n: 55, lo: 5.37, o: { nat: 0.55, max: 1.35 } },
      { id: "lob-pony", name: "Lange bob met pony", g: "half", pony: 1, wave: 1, y: -0.6, n: 50, lo: 5.11, o: { nat: 0.5, max: 1.4 } },
      { id: "lob-lagen", name: "Lange bob in lagen", g: "half", wave: 1, y: -0.6, n: 60, lo: 4.9, o: { nat: 0.6, max: 1.3, card: 0.5 } },
      { id: "brushing", name: "Brushing met krul", g: "half", wave: 1, y: -0.6, n: 65, lo: 4.68, o: { nat: 0.65, max: 1.3, card: 0.5 } },
      { id: "lagen-pony", name: "Lagen met pony", g: "half", pony: 1, wave: 1, y: -0.6, n: 65, lo: 4.34, o: { nat: 0.65, max: 1.3 } },
      { id: "halflang-los", name: "Losse pony", g: "half", pony: 1, wave: 1, y: -0.6, n: 65, lo: 4.28, o: { nat: 0.65, max: 1.3 } },
      { id: "shag", name: "Shag", g: "half", wave: 1, y: -0.6, n: 65, lo: 4.48, o: { nat: 0.65, max: 1.3 } },
      { id: "zij-golf", name: "Over één schouder", g: "lang", wave: 1, y: -0.6, n: 65, lo: 3.61, o: { nat: 0.65, max: 1.2 } },
      { id: "lang-steil", name: "Lang en steil", g: "lang", wave: 1, y: -0.6, n: 65, lo: 3.4, o: { nat: 0.65, max: 1.3 } },
      { id: "lang-lagen", name: "Lang in lagen", g: "lang", wave: 1, y: -0.6, n: 75, lo: 1.91, o: { nat: 0.75, max: 1.15, card: 0.4 } },
      { id: "lang-vol", name: "Lang en vol", g: "lang", wave: 1, y: -0.6, n: 75, lo: 2.12, o: { nat: 0.75, max: 1.15, card: 0.4 } },
      { id: "lang-sluik", name: "Sluik en lang", g: "lang", wave: 1, y: -0.6, n: 80, lo: 0.89, o: { nat: 0.8, max: 1.05 } },
      { id: "lang-achter", name: "Achter de schouders", g: "lang", wave: 1, y: -0.6, n: 80, lo: 0.71, o: { nat: 0.8, max: 1.05 } },
      { id: "lang-golf", name: "Lange golven", g: "lang", wave: 1, y: -0.6, n: 70, lo: 2.81, o: { nat: 0.7, max: 1.15 } },
      { id: "half-op", name: "Half opgestoken", g: "lang", wave: 1, y: -2.1, n: 80, lo: 1.39, o: { nat: 0.8, max: 1.05, card: 0.4 } },
      { id: "half-op-strak", name: "Half op, strak", g: "lang", wave: 1, y: 2.3, n: 75, lo: 2.66, o: { nat: 0.75, max: 1.15, card: 0.4 } },
      { id: "krullen", name: "Krullen", g: "krul", y: -0.6, n: 65, lo: 3.67, o: { nat: 0.65, max: 1.25 } },
      { id: "losse-krullen", name: "Losse krullen", g: "krul", y: -0.6, n: 65, lo: 3.41, o: { nat: 0.65, max: 1.2 } },
      { id: "lang-krul", name: "Lang met slag", g: "krul", y: -0.6, n: 75, lo: 2.59, o: { nat: 0.75, max: 1.15, card: 0.4 } },
      { id: "afro", name: "Afro", g: "krul", y: -0.6, n: 50, o: { mode: "puff", shine: 0.55 } },
      { id: "afro-kort", name: "Korte afro", g: "krul", y: -0.6, n: 50, o: { mode: "puff", shine: 0.55 } },
      { id: "puffs", name: "Twee puffs", g: "krul", y: -0.6, n: 50, o: { mode: "puff", shine: 0.6 } },
      { id: "box-braids", name: "Box braids", g: "vlecht", y: -0.6, n: 70, lo: 3.32, o: { nat: 0.7, max: 1.15, rough: 0.12 } },
      { id: "box-braids-kort", name: "Korte box braids", g: "vlecht", y: -0.6, n: 55, lo: 5.1, o: { nat: 0.55, max: 1.35, rough: 0.12 } },
      { id: "locs", name: "Locs", g: "vlecht", y: -0.6, n: 65, lo: 4.06, o: { nat: 0.65, max: 1.25, rough: 0.2, shine: 0.55 } },
      { id: "cornrows", name: "Cornrows", g: "vlecht", y: -1.25, n: 35, o: { mode: "tail", min: 0.45, max: 2.0, piv: 5.75, rough: 0.12 } },
      { id: "vlecht", name: "Vlecht", g: "vlecht", y: 2.45, n: 69, o: { mode: "tail", min: 0.55, max: 1.2, piv: 5.9 } },
      { id: "twee-vlechten", name: "Twee vlechten", g: "vlecht", y: 2.45, n: 69, o: { mode: "tail", min: 0.55, max: 1.2, piv: 5.9 } },
      { id: "franse-vlecht", name: "Franse vlecht", g: "vlecht", y: 2.45, n: 69, o: { mode: "tail", min: 0.55, max: 1.2, piv: 5.9 } },
      { id: "losse-vlecht", name: "Losse Franse vlecht", g: "vlecht", y: 2.45, n: 69, o: { mode: "tail", min: 0.55, max: 1.2, piv: 5.9 } },
      { id: "lange-vlecht", name: "Extra lange vlecht", g: "vlecht", y: 2.45, n: 100, o: { mode: "tail", min: 0.4, max: 1.0, piv: 5.8 } },
      { id: "staart", name: "Paardenstaart", g: "op", y: -1.95, n: 40, o: { mode: "tail", min: 0.6, max: 1.6, piv: 6.6 } },
      { id: "wrong", name: "Bananenwrong", g: "op", y: -1.95, n: 50, o: { mode: "puff" } },
      { id: "donut", name: "Knot", g: "op", y: -1.95, n: 50, o: { mode: "puff" } },
      { id: "knot-vlechten", name: "Knot met cornrows", g: "op", y: -0.6, n: 50, o: { mode: "puff" } },
      { id: "vlecht-op", name: "Opgestoken vlecht", g: "op", y: 2.45, n: 50, o: { mode: "puff" } }
    ],
    techs: [
      { id: "effen", name: "Effen" },
      { id: "balayage", name: "Balayage" },
      { id: "highlights", name: "Highlights" },
      { id: "ombre", name: "Ombré" },
      { id: "gezicht", name: "Rond gezicht" }
    ],
    bases: [
      { id: "zwart", name: "Zwart", hex: "#17110e" },
      { id: "donkerbruin", name: "Donkerbruin", hex: "#33201a" },
      { id: "kastanje", name: "Kastanje", hex: "#5b3423" },
      { id: "rood", name: "Rood", hex: "#6e2616" },
      { id: "lichtbruin", name: "Lichtbruin", hex: "#6e4a32" },
      { id: "donkerblond", name: "Donkerblond", hex: "#936a42" },
      { id: "blond", name: "Blond", hex: "#c0955d" },
      { id: "grijs", name: "Grijs", hex: "#8f8a84" }
    ],
    lights: [
      { id: "honing", name: "Honing", hex: "#d8a24f" },
      { id: "karamel", name: "Karamel", hex: "#b8743d" },
      { id: "asblond", name: "Asblond", hex: "#cfc3a6" },
      { id: "platina", name: "Platina", hex: "#ece6d8" },
      { id: "koper", name: "Koper", hex: "#c8622e" },
      { id: "rose", name: "Rosé", hex: "#d99a94" },
      { id: "chocolade", name: "Chocolade", hex: "#4a2c1f" },
      { id: "bordeaux", name: "Bordeaux", hex: "#5e1a26" }
    ],
    skins: ["#e3c0aa", "#cfa58d", "#a9785a", "#6f4a38"]
  }
};
