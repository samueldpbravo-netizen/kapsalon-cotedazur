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

  /* Kapselstudio. Foto's van de keuzes staan in img/kapsel, de kapsels zelf in js/kapsel3d.js. */
  studio: {
    /* g = soort, y = kijkhoek waarin je het kapsel het best ziet, slag = beginstand van de schuif (zonder slag: de schuif doet hier niets) */
    groups: [["", "Alles"], ["kort", "Kort"], ["bob", "Bob"], ["half", "Halflang"], ["lang", "Lang"], ["krul", "Krullen"], ["vlecht", "Vlechten"], ["op", "Opgestoken"], ["pony", "Met pony"]],
    cuts: [
      { id: "pixie", name: "Pixie", g: "kort", pony: 1, y: -0.5 },
      { id: "pixie-lang", name: "Pixie met lange lok", g: "kort", pony: 1, y: -0.5 },
      { id: "bixie", name: "Bixie", g: "kort", pony: 1, slag: 15, y: -0.5 },
      { id: "kort-textuur", name: "Kort met laagjes", g: "kort", pony: 1, y: -0.5 },
      { id: "kort-zijscheiding", name: "Kort met zijscheiding", g: "kort", y: -0.5 },
      { id: "kort-achterover", name: "Kort naar achter", g: "kort", y: -0.6 },
      { id: "undercut", name: "Undercut", g: "kort", y: -0.5 },
      { id: "bob-recht", name: "Rechte bob", g: "bob", slag: 0, y: -0.5 },
      { id: "bob-zij", name: "Bob met zijscheiding", g: "bob", slag: 0, y: -0.5 },
      { id: "bob-pony", name: "Bob met rechte pony", g: "bob", pony: 1, slag: 0, y: -0.5 },
      { id: "bob-frans", name: "Franse bob", g: "bob", pony: 1, slag: 20, y: -0.5 },
      { id: "bob-lagen", name: "Bob in lagen", g: "bob", slag: 30, y: -0.5 },
      { id: "bob-schuin", name: "Aflopende bob", g: "bob", slag: 0, y: -0.7 },
      { id: "bob-a-lijn", name: "A-lijn", g: "bob", slag: 0, y: -0.5 },
      { id: "bob-kort", name: "Korte bob", g: "bob", slag: 0, y: -0.5 },
      { id: "bob-lang", name: "Lange bob", g: "bob", slag: 18, y: -0.5 },
      { id: "bob-uit", name: "Bob naar buiten", g: "bob", slag: 0, y: -0.5 },
      { id: "half-lagen", name: "Halflang in lagen", g: "half", slag: 30, y: -0.5 },
      { id: "half-steil", name: "Halflang", g: "half", slag: 0, y: -0.5 },
      { id: "half-gordijn", name: "Halflang met gordijnpony", g: "half", pony: 1, slag: 28, y: -0.5 },
      { id: "half-pony", name: "Halflang met rechte pony", g: "half", pony: 1, slag: 0, y: -0.5 },
      { id: "half-shag", name: "Shag", g: "half", pony: 1, slag: 24, y: -0.5 },
      { id: "half-wolf", name: "Wolfcut", g: "half", pony: 1, slag: 18, y: -0.5 },
      { id: "half-in", name: "Punten naar binnen", g: "half", slag: 0, y: -0.5 },
      { id: "half-uit", name: "Punten naar buiten", g: "half", slag: 0, y: -0.5 },
      { id: "lang-steil", name: "Lang met middenscheiding", g: "lang", slag: 0, y: -0.5 },
      { id: "lang-zijscheiding", name: "Lang met zijscheiding", g: "lang", slag: 42, y: -0.5 },
      { id: "lang-lagen", name: "Lang in lagen", g: "lang", pony: 1, slag: 28, y: -0.5 },
      { id: "lang-gordijn", name: "Lang met gordijnpony", g: "lang", pony: 1, slag: 20, y: -0.5 },
      { id: "lang-pony", name: "Lang met rechte pony", g: "lang", pony: 1, slag: 0, y: -0.5 },
      { id: "lang-lok-voor", name: "Lang met schuine pony", g: "lang", pony: 1, slag: 34, y: -0.5 },
      { id: "lang-vol", name: "Lang en vol", g: "lang", slag: 50, y: -0.5 },
      { id: "lang-achterover", name: "Lang naar achter", g: "lang", slag: 14, y: -0.7 },
      { id: "lang-half-los", name: "Half opgestoken", g: "lang", slag: 24, y: 2.6 },
      { id: "lang-knotje-los", name: "Half op met knotje", g: "lang", slag: 0, y: -0.6 },
      { id: "krul-lang", name: "Lange krullen", g: "krul", y: -0.5 },
      { id: "krul-half", name: "Halflange krullen", g: "krul", y: -0.5 },
      { id: "krul-bob", name: "Krullen in bob", g: "krul", y: -0.5 },
      { id: "krul-pony", name: "Krullen met pony", g: "krul", pony: 1, y: -0.5 },
      { id: "krul-kort", name: "Korte krullen", g: "krul", y: -0.5 },
      { id: "krul-staart", name: "Krullen in staart", g: "krul", y: -1.1 },
      { id: "afro", name: "Afro", g: "krul", y: -0.5 },
      { id: "afro-kort", name: "Korte afro", g: "krul", y: -0.5 },
      { id: "puffs", name: "Twee puffs", g: "krul", y: -0.5 },
      { id: "puff-hoog", name: "Hoge puff", g: "krul", y: -0.5 },
      { id: "vlecht-twee", name: "Twee vlechten", g: "vlecht", y: -0.5 },
      { id: "vlecht-zij", name: "Vlecht opzij", g: "vlecht", y: 0.45 },
      { id: "vlecht-dik", name: "Dikke losse vlecht", g: "vlecht", y: 0.45 },
      { id: "vlecht-frans", name: "Franse vlecht", g: "vlecht", y: 2.6 },
      { id: "vlecht-boxer", name: "Boxer braids", g: "vlecht", y: 2.6 },
      { id: "vlecht-laag", name: "Lage vlecht", g: "vlecht", y: 2.6 },
      { id: "vlecht-staart", name: "Hoge vlecht", g: "vlecht", y: -2.1 },
      { id: "vlecht-kroon", name: "Vlecht als kroon", g: "vlecht", slag: 22, y: -0.4 },
      { id: "box-braids", name: "Box braids", g: "vlecht", slag: 0, y: -0.5 },
      { id: "box-half", name: "Box braids half op", g: "vlecht", slag: 0, y: -0.5 },
      { id: "cornrows", name: "Cornrows", g: "vlecht", y: -0.9 },
      { id: "cornrows-staart", name: "Cornrows in staart", g: "vlecht", y: -1.1 },
      { id: "locs", name: "Locs", g: "vlecht", slag: 0, y: -0.5 },
      { id: "staart-hoog", name: "Hoge staart", g: "op", slag: 16, y: -1.1 },
      { id: "staart-midden", name: "Staart", g: "op", slag: 14, y: -1.6 },
      { id: "staart-laag", name: "Lage staart", g: "op", slag: 18, y: 2.6 },
      { id: "staart-zij", name: "Staart opzij", g: "op", slag: 22, y: 0.45 },
      { id: "knot-hoog", name: "Hoge knot", g: "op", y: -0.5 },
      { id: "knot-los", name: "Losse knot", g: "op", y: -0.5 },
      { id: "knot-laag", name: "Lage knot", g: "op", y: 2.5 },
      { id: "knot-dubbel", name: "Twee knotjes", g: "op", y: -0.5 }
    ],
    techs: [
      { id: "effen", name: "Effen" },
      { id: "balayage", name: "Balayage" },
      { id: "highlights", name: "Highlights" },
      { id: "ombre", name: "Ombré" },
      { id: "gezicht", name: "Rond gezicht" }
    ],
    colors: [
      { id: "zwart", name: "Zwart", hex: "#17110e" },
      { id: "blauwzwart", name: "Blauwzwart", hex: "#141a2a" },
      { id: "donkerbruin", name: "Donkerbruin", hex: "#33201a" },
      { id: "chocolade", name: "Chocolade", hex: "#4a2c1f" },
      { id: "kastanje", name: "Kastanje", hex: "#5b3423" },
      { id: "mahonie", name: "Mahonie", hex: "#56211a" },
      { id: "lichtbruin", name: "Lichtbruin", hex: "#74503a" },
      { id: "asbruin", name: "Asbruin", hex: "#65574b" },
      { id: "karamel", name: "Karamel", hex: "#a5673a" },
      { id: "donkerblond", name: "Donkerblond", hex: "#936a42" },
      { id: "honing", name: "Honing", hex: "#c98f45" },
      { id: "blond", name: "Blond", hex: "#c9a067" },
      { id: "asblond", name: "Asblond", hex: "#c4b697" },
      { id: "lichtblond", name: "Lichtblond", hex: "#e0c795" },
      { id: "platina", name: "Platina", hex: "#ece6d8" },
      { id: "zilver", name: "Zilver", hex: "#b4b4b6" },
      { id: "koper", name: "Koper", hex: "#bd5a2b" },
      { id: "rood", name: "Rood", hex: "#8f2a18" },
      { id: "bordeaux", name: "Bordeaux", hex: "#5e1a26" },
      { id: "rose", name: "Rosé", hex: "#d99a94" },
      { id: "roze", name: "Roze", hex: "#d3608f" },
      { id: "paars", name: "Paars", hex: "#6a4596" },
      { id: "blauw", name: "Blauw", hex: "#2f64a8" },
      { id: "mint", name: "Mint", hex: "#6fb59c" }
    ],
    skins: ["#e3c0aa", "#cfa58d", "#a9785a", "#6f4a38"]
  }
};
