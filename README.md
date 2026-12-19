# Kapsalon Cotedazur: website (voorstel)

Open `index.html` in een browser. Alles werkt zonder internet, behalve de knoppen naar Google Maps.

## Wat zit erin

- **Hero**: een zee bij zonsondergang op een canvas. De lijnen van het water bewegen als haarlokken en reageren op de muis. De naam verschijnt letter per letter. Live status: open of gesloten, en wanneer de zaak weer opent.
- **Balayage-studio** (de reden om te betalen): de klant kiest haar eigen haarkleur, een lichte tint, waar het licht begint en hoe sterk. Ze ziet het meteen op een tekening van haar van achteren in een spiegel. Met één knop gaat die keuze mee in de afspraakaanvraag. De kapper weet dan al wat de klant wil voor ze binnenkomt.
- **Afspraak aanvragen**: behandeling kiezen, voorkeursdag, voormiddag of namiddag, naam en telefoon. Gesloten dagen worden tegengehouden met de eerstvolgende open dag erbij. Op het einde staat een overzicht klaar om te versturen of te bellen.
- **Behandelingen**: zes kaarten met een getekend kunstwerkje van haar in de kleuren van de behandeling. "Vraag aan" vult het formulier meteen in.
- **Uren en route**, juridische info, privacy, cookies. Geen cookies, de site bewaart niets in de browser.
- Nieuw logo (`img/logo.svg`, `img/logo-wit.svg`, `img/logo-staand.svg`, `img/favicon.svg`): een zon boven drie golvende lokken, volledig vector.

Alle gegevens staan in **`js/data.js`**. Daar pas je uren, sluitingsdagen, teksten en kleuren aan.

## Waarom dit verkoopt

De Planity-pagina van de zaak is niet geclaimd ("Vous êtes responsable de Kapsalon Cotedazur ? Découvrez la prise de rendez-vous en ligne"), en ook de Fresha-pagina is een gewone vermelding. De zaak heeft dus geen eigen manier om 's avonds of op zondag een afspraak te krijgen. Planity zegt zelf dat 40% van de online afspraken buiten de openingsuren wordt gemaakt. Met deze site komt die aanvraag toch binnen, zonder commissie per klant.

## Bevestigen bij de zaak (bij het bezoek)

| Wat | Nu op de site | Waarom bevestigen |
|---|---|---|
| Openingsuren | wo tot za 09:00 tot 18:00, zo tot di gesloten | Van de Fresha-pagina. Een andere samenvatting zei di tot za. Vraag het. |
| E-mail | cotedazur85@hotmail.com | Gevonden in een gids, niet op een eigen site. Vraag of ze die nog lezen. |
| Behandelingen | balayage, dameskapsel, extensions, weaves, keratine, kinderkapsel | Komt van Fresha. De korte uitleg bij elke behandeling is door ons geschreven: laat ze die nalezen. |
| Prijzen | niet op de site | Niet gevonden. Als ze prijzen willen tonen, voegen we ze toe. |
| "Sinds 2008" | 2008 | Oprichtingsdatum van het bedrijf in de Gouden Gids (21 juli 2008). |
| Score | 4,9 uit 139 reviews | Checken op Google vlak voor het bezoek. |
| Foto's | geen | Vraag 6 tot 10 foto's: balayage-resultaten, de zaak, de gevel. |

## Lanceren

1. Verwijder in alle 4 de html-bestanden de regel met `class="demo"`.
2. Verwijder `<meta name="robots" content="noindex, nofollow">` in alle 4.
3. In `js/data.js` onder `booking`: `demo: false`. Vul een gratis `web3formsKey` in (web3forms.com), dan komt elke aanvraag rechtstreeks in de mailbox. Zonder sleutel opent de knop een mail naar het adres in `email`.
4. Hosten: Cloudflare Pages (gratis, commercieel gebruik toegestaan). Niet Vercel Hobby.

## Prijsvoorstel

- **€950 eenmalig**: site, nieuw logo, balayage-studio, afspraakformulier, lancering.
- **€29 per maand**: hosting, uren en vakantiedagen bijwerken, teksten en foto's aanpassen, 1 kleine wijziging per maand.
- Argument: een balayage is een van de duurste behandelingen in een kapsalon. Eén extra kleurklant per maand betaalt het abonnement.
- Ter vergelijking: een webbureau vraagt voor een site op maat al snel €1.500 tot €3.000. Boekplatformen rekenen per maand of per nieuwe klant, en de klant boekt dan op hun platform, niet bij jou.

## Timing (plan 43)

Niet in de week voor Kerstmis en Nieuwjaar (drukste weken van een kapper). Bezoek in januari op woensdag of donderdag, rond 14 uur, als het rustig is. Toon de balayage-studio op je gsm: laat de kapper zelf een kleur kiezen.

Lettertypes: Bodoni Moda en Jost, SIL Open Font License (zie `fonts/`).
