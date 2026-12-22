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
    cuts: [
      { id: "lang", name: "Eén lengte" },
      { id: "lagen", name: "Lagen" },
      { id: "bob", name: "Bob" },
      { id: "shag", name: "Shag" },
      { id: "pixie", name: "Pixie" },
      { id: "rond", name: "Rond" }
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
