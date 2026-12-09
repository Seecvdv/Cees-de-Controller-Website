# Cees de Controller: website v2 (2027)

Nieuwe versie van de site, naast de huidige. De live site in de hoofdmap is niet aangepast.

## Wat is er anders

- Licht palet (gebroken wit, donkergroen, oker) in plaats van dark mode.
- Koppen in Fraunces (serif), lopende tekst in Inter. JetBrains Mono is eruit.
- Geen labels met streepje, pillen, bolletjes, pijltjes of kaarten meer.
- Eén gedeelde stylesheet: `assets/site.css`. Geen `<style>`-blok per pagina meer.
- Teksten van home, diensten, over, odoo en contact zijn herschreven. Blogs en de vergelijking zijn overgezet met dezelfde tekst, zonder gedachtestreepjes.
- Formulieren (checklist, contact, AI-zelfcheck) gebruiken één gedeeld script via `data-web3`.

## Bekijken

Open `index.html` in deze map met een dubbelklik. De interne navigatie gebruikt relatieve links en werkt lokaal en onder `/v2/`. De 404-pagina gebruikt absolute paden naar de hoofdmap. De checklist verwijst naar de uiteindelijke live URL van de Grip-scan.

## Livegang (checklist)

Voer deze stappen uit na akkoord op livegang.

1. In alle `.html`-bestanden de regel `<meta name="robots" content="noindex, nofollow" />` en het commentaar erboven weghalen.
2. Inhoud van `v2/` naar de hoofdmap verplaatsen en de oude bestanden overschrijven.
3. Bestanden in de hoofdmap die niet in v2 zitten, laten staan: `CNAME`, `robots.txt`, `sitemap.xml`, `site.webmanifest`, de doorverwijzingen (`contact/`, `gratis-intake/`, `cookiebeleid-eu/`, `privacy-statement-privacyverklaring/`, `blog/controller-vs-boekhouder-vs-accountant.html`) en `lead-magnet/`.
4. `site.webmanifest`: `background_color` en `theme_color` op `#f3efe6` zetten.
5. Links naar `index.html` en `blog/index.html` werken ook op Netlify. Wil je mooie URL's (`/` en `/blog/`), vervang ze dan na de verhuizing.
6. `og-image.png` is nog de donkere versie. Maak een nieuwe in de lichte stijl.
7. `proef-homepage.html` in de hoofdmap kan weg.

## Implementatieoverzicht commerciële dienstenstructuur

- `index.html` en `diensten.html` zetten financiële opdrachten op maat voorop. De klant kan direct een project bespreken in een gratis kennismaking van 30 minuten. Resultaat, oplevering, looptijd en kosten staan centraal. Afhankelijk van de opdracht kunnen uren per project of per maand worden afgesproken. Structurele maandelijkse inzet als Fractional CFO blijft mogelijk.
- `quickscan.html` biedt de zelfstandige Grip-scan voor € 499 excl. btw. Een korte vragenlijst, een gesprek van 90 minuten, drie verbeterpunten op één A4 en een nabespreking van 30 minuten helpen de klant bepalen wat voorrang heeft. Het gesprek kan online of op locatie. Een locatie wordt per aanvraag beoordeeld. Een vervolgproject dat Cees uitvoert geeft recht op volledige verrekening met de projectfactuur.
- De Grip-scan leidt naar `contact.html?onderwerp=quickscan#contactformulier`. Het projectformulier gebruikt `contact.html?onderwerp=project#contactformulier`. Beide links kiezen het onderwerp vooraf. Bij de scan vraagt het formulier naar de afspraakvoorkeur en de plaats bij een afspraak op locatie. De bevestiging vermeldt dat Cees zo snel mogelijk contact opneemt.
- De FAQ op de diensten- en scanpagina, de werkwijze op `over-cees.html` en de CTA's in navigatie, Odoo en relevante blogs volgen dezelfde twee routes. De bestaande Fractional CFO-positionering, projectresultaten op de homepage, huisstijl en vermelding van het bevestigde Odoo Accounting Partnership zijn behouden.
- Bepaal bij het plannen van de Grip-scan wat praktisch haalbaar is. Reken reistijd, voorbereiding, uitwerking, nabespreking en administratie mee.
- De relatieve links en nieuwe ankers, HTML-scripts, JSON-LD en de onderwerpselectie van het contactformulier zijn gecontroleerd. De fout- en succesafhandeling van het formulier zijn lokaal gesimuleerd. Browserweergave en live gedrag van Calendly en Web3Forms staan open voor de acceptatiecontrole.
- De checklist-pdf (`assets/checklist-7-signalen.pdf`) is afgeleid van `lead-magnet/checklist.html`. Werk de pdf bij als de HTML-checklist wijzigt.

## Fase 3 — SEO en vindbaarheid

1. **Nulmeting.** Leg in Google Search Console vertoningen, klikken, CTR en gemiddelde positie per zoekopdracht en pagina vast. Gebruik 90 dagen voor richting en de meest recente 28 dagen als vergelijkingsperiode. Neem de homepage, dienstenpagina, Odoo, belangrijke blogs en alle huidige URL-varianten mee.
2. **Zoekintentie en pagina's.** Toets welke zoektermen passen bij de homepage (Fractional CFO voor mkb en scale-ups), de dienstenpagina (financiële opdrachten op maat en controller inhuren), de Grip-scan (financiële verbeterpunten vinden) en Odoo (financiële inrichting en ondersteuning bij implementatie). Gebruik de nulmeting voor de keuze van zoektermen, paginatitels, beschrijvingen en interne links.
3. **URL's en indexering.** Bepaal de definitieve URL voor de Grip-scan. Als `quickscan.html` verandert, werk dan links en canonicals bij en regel waar nodig een permanente omleiding. De huidige sitemap bevat nog geen Grip-scan. Controleer bij livegang of de publiceerbare pagina's de juiste canonical, sitemapvermelding, indexeringsstatus en sociale metadata hebben. Controleer ook de definitieve scanlink vanuit de checklist en pdf.
4. **Technische acceptatie en meting.** Controleer de aanbodpagina's en mobiele CTA's in een browser en test het hele pad naar Calendly en Web3Forms in een afgesproken testomgeving. Controleer na akkoord op livegang de omleidingen, sitemap en URL-inspectie in Search Console. Volg kennismakingen, projectvragen en Grip-scan-aanvragen per route en vergelijk de eerste 28 dagen met de nulmeting.

## Nog te checken of aan te vullen

- **Voorbeelden in blogs** (zoals €40.000, €75 naar €95 per uur, €100.000 omzet in "Drie signalen"). Zijn dit echte klantsituaties? Zo niet, weghalen of vervangen.
- **Tijdlijn op Over**: de volgorde (webshop, VU, PwC, KPMG, controller, nu) en de omschrijvingen per stap.
- **Testimonials en een klantcase** ontbreken nog. Die helpen het meest om de site menselijk te maken.
- **Foto's**: er zijn er nu drie, allemaal in zwart-wit via CSS. Nieuwe foto's (aan het werk, bij een klant, Utrecht) maken het sterker.
