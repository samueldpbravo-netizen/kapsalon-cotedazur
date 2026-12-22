# Kapsalon Cotedazur: website (voorstel)

Open `index.html` in een browser. Alles werkt zonder internet, behalve de knoppen naar Google Maps.

## Wat zit erin

- **Hero**: een zee bij zonsondergang op een canvas. De lijnen van het water bewegen als haarlokken en reageren op de muis. Live status: open of gesloten, en wanneer de zaak weer opent.
- **Kapselstudio** (de reden om te betalen): een 3D-hoofd dat je met je vinger of muis ronddraait. In vier stappen kiest de klant een kapsel (54 volledige kapsels: kort, bob, halflang, lang, krullen, vlechten, opgestoken), de lengte, het volume en de slag, de eigen kleur, en een techniek (balayage, highlights, ombré, rond het gezicht) met een tweede kleur, beginpunt, sterkte, plaats en donkere wortel. Het resultaat gaat met drie beelden mee naar de afspraak.
- **Afspraak aanvragen**: behandeling, dag, moment, naam en telefoon. Gesloten dagen worden tegengehouden met de eerstvolgende open dag erbij. Op het einde staat een overzicht klaar om te versturen of te bellen.
- **Behandelingen**: zes naast elkaar, drie per rij, ook op gsm. Tikken vult de aanvraag meteen in.
- **Uren en route**, juridische info, privacy, cookies. Geen cookies, de site bewaart niets in de browser.
- Logo (`img/logo.svg`, `img/logo-wit.svg`, `img/logo-staand.svg`, `img/favicon.svg`): dikke donkerblauwe letters, met een zon boven drie golvende lokken.

### Hoe de kapselstudio werkt

- `js/kapsel3d.js` tekent het hoofd en het kapsel met WebGL2, zonder bibliotheek. Elk kapsel is één volledig model in `haar3d/` (een `.bin` met de vorm en een `.webp` met de haartextuur, samen 100 tot 700 kB) en wordt pas geladen als je het kiest. Het aantal beeldpunten zakt vanzelf als het toestel het niet volgt.
- `js/hoofd.js` is het hoofdmodel uit MakeHuman, vrij te gebruiken (CC0).
- Alles laadt pas wanneer de studio in de buurt van het scherm komt. Zonder WebGL2 blijven alle keuzes werken met een vast beeld.
- Kapsels, technieken en kleuren staan in `js/data.js` onder `studio`. De kleine beelden in `img/kapsel` zijn schermafdrukken van hetzelfde hoofd.

Alle gegevens staan in **`js/data.js`**. Daar pas je uren, sluitingsdagen, teksten en kleuren aan.

## Waarom dit verkoopt

De Planity-pagina van de zaak is niet geclaimd ("Vous êtes responsable de Kapsalon Cotedazur ? Découvrez la prise de rendez-vous en ligne"), en ook de Fresha-pagina is een gewone vermelding. De zaak heeft dus geen eigen manier om 's avonds of op zondag een afspraak te krijgen. Planity zegt zelf dat 40% van de online afspraken buiten de openingsuren wordt gemaakt. Met deze site komt die aanvraag toch binnen, zonder commissie per klant.

## Bevestigen bij de zaak (bij het bezoek)

| Wat | Nu op de site | Waarom bevestigen |
|---|---|---|
| Openingsuren | wo tot za 09:00 tot 18:00, zo tot di gesloten | Van de Fresha-pagina. Een andere samenvatting zei di tot za. Vraag het. |
| E-mail | cotedazur85@hotmail.com | Gevonden in een gids, niet op een eigen site. Vraag of ze die nog lezen. |
| Behandelingen | balayage, dameskapsel, extensions, weaves, keratine, kinderkapsel | Komt van Fresha. De korte uitleg bij elke behandeling is door ons geschreven: laat ze die nalezen. |
| Kapselstudio | 6 kapsels, 5 technieken, 16 kleuren | Vraag welke de kapper zelf doet en haal de rest weg. |
| Prijzen | niet op de site | Niet gevonden. Als ze prijzen willen tonen, voegen we ze toe. |
| "Sinds 2008" | 2008 | Oprichtingsdatum van het bedrijf in de Gouden Gids (21 juli 2008). |
| Score | 4,9 uit 139 reviews | Checken op Google vlak voor het bezoek. |
| Foto balayage | voor en na, van hun eigen Google-profiel (maart 2026) | Vraag of de foto op de site mag, ook aan de klant op de foto. |
| Andere foto's | gratis foto's van Unsplash en Pexels in `img/haar` (800 bij 600), elk nagekeken op de behandeling | Vervang door eigen werk. Vraag 6 tot 10 foto's: resultaten, de zaak, de gevel. |
| Logo | nieuw: dikke donkerblauwe letters met zon en golven | Op Google staat een ander logo: goud en grijs op zwart, met de naam "COTE D'AZUR". Vraag welk logo en welke schrijfwijze ze willen, en vergelijk met de gevel. |

## Lanceren

1. Verwijder in alle 4 de html-bestanden de regel met `class="demo"`.
2. Verwijder `<meta name="robots" content="noindex, nofollow">` in alle 4.
3. In `js/data.js` onder `booking`: `demo: false`. Vul een gratis `web3formsKey` in (web3forms.com), dan komt elke aanvraag rechtstreeks in de mailbox. Zonder sleutel opent de knop een mail naar het adres in `email`.
4. Hosten: Cloudflare Pages (gratis, commercieel gebruik toegestaan). Niet Vercel Hobby.

## Prijsvoorstel

- **€950 eenmalig**: site, nieuw logo, kapselstudio in 3D, afspraakformulier, lancering.
- **€29 per maand**: hosting, uren en vakantiedagen bijwerken, teksten en foto's aanpassen, 1 kleine wijziging per maand.
- Argument: een balayage is een van de duurste behandelingen in een kapsalon. Eén extra kleurklant per maand betaalt het abonnement.
- Ter vergelijking: een webbureau vraagt voor een site op maat al snel €1.500 tot €3.000. Boekplatformen rekenen per maand of per nieuwe klant, en de klant boekt dan op hun platform, niet bij jou.

## Timing (plan 43)

Niet in de week voor Kerstmis en Nieuwjaar (drukste weken van een kapper). Bezoek in januari op woensdag of donderdag, rond 14 uur, als het rustig is. Toon de kapselstudio op je gsm: laat de kapper zelf een kapsel en kleur kiezen.

Lettertype: Jost, SIL Open Font License (zie `fonts/`).

Foto's: balayage van het Google-profiel van de kapsalon. Dameskapsel van Unsplash (1580618672591, Unsplash-licentie). Extensions 14730867, weave 12275480, keratine 3738359 en kinderen 7697356 van Pexels (Pexels-licentie). Beide gratis voor commercieel gebruik.

Kapselmodellen uit de asset packs van de MakeHuman-community, omgezet voor deze site (vorm op het hoofd gepast, textuur naar grijswaarden, gladder gemaakt):

- **CC BY** (naam verplicht, staat ook in `juridische-info.html`): Elvaerwyn (stekels, zijscheiding, bob-volle-pony, bob-golf, lob-lagen, brushing, lagen-pony, zij-golf, lang-lagen, lang-vol, half-op, half-op-strak, lang-krul, puffs, lange-vlecht, wrong, knot-vlechten), culturalibre (bob-luchtig, lang-golf), punkduck (lang-sluik, krullen, losse-krullen).
- **CC0**: MakeHuman (kort-krul, pixie, pixie-lok, naar-achter, bob-asymmetrisch, bob-lok, lang-achter, vlecht, staart), MargaretToigo (zes rechte, gebrushte en aflopende bobs), Cortu (lob-pony, shag), culturalibre (kort-gestileerd, lang-steil), Elvaerwyn (twee-vlechten, franse-vlecht, losse-vlecht, vlecht-op), littleright (bob-rond), sonntag78 (halflang-los), RehmanPolanski (donut).
- **Zelf gemaakt voor deze site**: afro, afro-kort, box-braids, box-braids-kort, locs, cornrows.
