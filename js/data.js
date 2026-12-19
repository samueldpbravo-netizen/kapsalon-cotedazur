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
    { id: "balayage", name: "Balayage", kind: "Kleur", text: "Kleur die met de hand op het haar wordt geschilderd. Donkerder aan de wortel, lichter naar de punten. Groeit zacht uit, zonder harde lijn.", colors: ["#3b2519", "#d9a35a"] },
    { id: "dames", name: "Dameskapsel", kind: "Knippen", text: "Wassen, knippen en brushen. Kom met een idee of een foto, dan bekijken we samen wat bij je past.", colors: ["#1b1512", "#7a5134"] },
    { id: "extensions", name: "Haarextensies", kind: "Lengte en volume", text: "Meer lengte of meer volume met extensions, afgestemd op de kleur van je eigen haar.", colors: ["#5a3321", "#c9a56b"] },
    { id: "weave", name: "Haarweefsels", kind: "Weave", text: "Extra haar dat op vlechtjes wordt vastgenaaid. Voor lengte, volume of een volledig nieuwe look.", colors: ["#1b1512", "#3b2519"] },
    { id: "keratine", name: "Keratinebehandeling", kind: "Verzorging", text: "Een behandeling tegen pluis. Je haar wordt gladder, glanzender en makkelijker om te brushen.", colors: ["#7a5134", "#e8d3a8"] },
    { id: "kinderen", name: "Kinderkapsel", kind: "Knippen", text: "Knippen voor kinderen, rustig en zonder gedoe.", colors: ["#9a7448", "#e3c48f"] }
  ],

  studio: {
    bases: [
      { id: "zwart", name: "Zwart", hex: "#17110e" },
      { id: "donkerbruin", name: "Donkerbruin", hex: "#33201a" },
      { id: "kastanje", name: "Kastanje", hex: "#5a2f1f" },
      { id: "lichtbruin", name: "Lichtbruin", hex: "#6e4a32" },
      { id: "donkerblond", name: "Donkerblond", hex: "#8e6c46" },
      { id: "blond", name: "Blond", hex: "#b8935e" }
    ],
    lights: [
      { id: "honing", name: "Honing", hex: "#d8a24f" },
      { id: "karamel", name: "Karamel", hex: "#b8743d" },
      { id: "asblond", name: "Asblond", hex: "#cfc3a6" },
      { id: "platina", name: "Platina", hex: "#ece6d8" },
      { id: "koper", name: "Koper", hex: "#c8622e" },
      { id: "rose", name: "Rosé", hex: "#d99a94" }
    ]
  }
};
