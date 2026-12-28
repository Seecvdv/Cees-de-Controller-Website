# Google Ads-conversiemeting

## Conversiedoel

Gebruik `calendly_booking_completed` als primaire conversie voor de campagne die op geboekte intakes stuurt. Het Nederlandse en Engelse contactformulier versturen `generate_lead` na bevestiging door Web3Forms. Een Grip-scan-aanvraag gebruikt dezelfde gebeurtenis met `service_interest=quickscan`. Aanvragen via de Odoo-pagina krijgen `service_interest=odoo` en aanvragen via het blok Fractional CFO `service_interest=cfo`, zodat je de twee advertentiegroepen uit elkaar houdt. Dienstknoppen die de agenda openen, geven dezelfde waarde mee aan `contact_click` en `calendly_booking_completed` via `data-service-interest`. Algemene knoppen melden `intro`. Finance & Data projecten hebben alleen een formulierknop. De waarde zegt welke knop is gebruikt, niet wat iemand in Calendly invult. Het antwoord op ‘Hoe heb je mij gevonden?’ staat alleen in de e-mail en gaat niet naar Google.

| Gebeurtenis | Gebruik |
|---|---|
| `calendly_booking_completed` | Bevestigd intakegesprek via de widget op de website |
| `generate_lead` | Afzonderlijke, succesvol verstuurde formulieraanvraag |
| `contact_click` | Contactpagina of Calendly geopend, te onderscheiden met `contact_route` |
| `phone_click` en `email_click` | Ondersteunende klikken op telefoon en e-mail |
| `grip_scan_click` | Ondersteunende klik om de Grip-scan te bekijken of aan te vragen |
| `checklist_request` | Ondersteunende, geslaagde checklistaanvraag |
| `page_view` | Paginaweergave |

De website laadt de officiële Calendly-widget zodra iemand op een intakeknop klikt. Na `calendly.event_scheduled` uit het eigen Calendly-frame stuurt de website met Analytics-toestemming één `calendly_booking_completed`. Het boekingskenmerk wordt alleen in het tabblad gebruikt om dubbele bevestigingen te herkennen. Openen, een tijdstip kiezen en afbreken leveren nul boekingsgebeurtenissen op. De Calendly-link in het dialoogvenster blijft beschikbaar als uitwijkmogelijkheid. Rechtstreekse externe boekingen vallen buiten deze meting. [Calendly-boekingssignaal](https://developer.calendly.com/api-docs/overview/embedding/notifying-the-parent-window)

## Toestemming en landingspagina's

Bij een nieuw bezoek zonder keuze of met een eerdere volledige weigering blijft de Google-tag geblokkeerd. ‘Alleen Analytics’ geeft uitsluitend `analytics_storage` vrij. ‘Analytics en advertentiemeting’ geeft daarnaast `ad_storage` en `ad_user_data` vrij. `ad_personalization` blijft geweigerd. Eerdere Analytics-toestemming geldt tot de oorspronkelijke vervaldatum en geeft alleen Analytics vrij. Wie advertentiemeting wil toestaan, kan dat via ‘Cookie-instellingen’ onderaan de pagina.

De cookiebanner blijft onderaan het scherm staan tot de bezoeker kiest. De drie knoppen zijn gelijkwaardig en de pagina blijft bruikbaar. In zeer lage vensters staat de banner gewoon bovenaan de pagina.

Bij intrekken werkt de site de signalen van een geladen tag bij, stopt de ingetrokken meting en verwijdert de bijbehorende first-party cookies. Zonder toestemming voor advertentiemeting verwijdert de site ook de klik-ID’s die de Google-tag in `localStorage` bewaart (`_gcl_ls`), ook als die nog van een eerder bezoek zijn. Bij het intrekken van Analytics verwijdert het actieve tabblad ook de opgeslagen boekingskenmerken. De bezoeker kan blijven boeken en formulieren gebruiken. Calendly beheert de optionele cookies van de agenda via zijn eigen cookiebanner. [Calendly-cookie-instellingen](https://calendly.com/help/calendly-cookie-management-and-banner)

Gebruik de definitieve HTTPS-URL op `ceesdecontroller.nl` als advertentielandingspagina. `/gratis-intake/`, `/contact/` en `/v2/contact.html` leveren op GitHub Pages rechtstreeks de contactpagina. De browser vervangt het adres door `/contact.html` met dezelfde query en hetzelfde anker zonder een tweede navigatie. Daardoor blijft de oorspronkelijke browserverwijzer beschikbaar. Na Analytics-toestemming gaat alleen de origin van een beschikbare HTTP(S)-verwijzer naar GA4. De overige oude routes gebruiken nog een HTML- of JavaScript-doorverwijzing die de oorspronkelijke verwijzer kan vervangen. Gebruik daarvoor rechtstreekse links naar de huidige pagina’s.

Gebruik voor UTM-waarden korte campagnecodes met letters, cijfers, punt, liggend streepje of underscore. Neem geen klantgegevens, namen, e-mailadressen of vrije zoektekst op. De meetcode geeft Google-klik-ID's alleen door bij toestemming voor advertentiemeting. Bij ‘Alleen Analytics’ blijft de klik-ID in de browser. Heeft de landingslink dan geen `utm_source`, dan meldt de site het bezoek als `google / cpc` zonder campagnenaam, zodat GA4 het niet als organisch verkeer telt. Wie op een volgende pagina toestemming geeft, kan de oorspronkelijke campagne missen. De site draagt campagnegegevens bij normale interne navigatie vóór toestemming niet over.

De boekingsgebeurtenis gebruikt de GA4-sessie en de gefilterde paginacontext van de eigen site. De widget krijgt geen campagnewaarden of advertentieklik-ID’s uit die context mee. De aanvraaggegevens die de bezoeker in Calendly invoert en de identificatoren uit de bevestiging blijven buiten de GA4-gebeurtenis.

## Calendly instellen

Controleer in **Event types** of de 30-minutenlink bij het juiste intakegesprek hoort en of het afspraaktype de standaardbevestiging toont. De website stuurt de boekingsgebeurtenis via de bestaande Google-tag. Controleer bij een bestaande Google Analytics-integratie in Calendly of er een tweede boekingsactie naar hetzelfde Ads-doel gaat. Gebruik voor de nieuwe campagne één import op basis van `calendly_booking_completed`. [Calendly en GA4](https://calendly.com/help/calendly-google-analytics)

## GA4 en Google Ads instellen

1. Controleer in GA4 de webstream `G-J5SE521M9F`. Koppel het juiste Google Ads-account onder **Beheerder → Productkoppelingen → Google Ads-koppelingen**. Laat gepersonaliseerd adverteren in de koppeling uitgeschakeld. [Google Ads koppelen aan GA4](https://support.google.com/analytics/answer/9379420)
2. Markeer `calendly_booking_completed` als belangrijke gebeurtenis via **Beheer → Gegevensweergave → Gebeurtenissen**. Kies **Eenmaal per gebeurtenis**. `generate_lead` kan als afzonderlijke belangrijke gebeurtenis voor formulieraanvragen beschikbaar blijven. [Belangrijke gebeurtenissen instellen](https://support.google.com/analytics/answer/13128484) · [Telmethode in GA4](https://support.google.com/analytics/answer/13366706)
3. Importeer in Google Ads via **Doelen → Conversies** één actie op basis van `calendly_booking_completed`. Kies **Primair** en telmethode **Eén**. Selecteer in de intakecampagne een doel met uitsluitend deze actie. Controleer bij een aangepast campagnedoel de acties in dat doel. Een secundaire actie kan daar ook meetellen voor bieden. [GA4-conversies gebruiken](https://support.google.com/analytics/answer/10632359) · [Campagnespecifieke doelen](https://support.google.com/google-ads/answer/9143218)
4. Controleer onder **Beheerder → Accountinstellingen** dat autocodering aanstaat. Controleer vóór de start de conversieacties op een tweede bron voor dezelfde boeking, zoals de native Calendly-integratie of een losse Ads-tag. [Autocodering](https://support.google.com/google-ads/answer/3095550) · [Conversies tellen](https://support.google.com/google-ads/answer/3438531)
5. Maak waar gewenst gebeurtenisdimensies voor `service_interest`, `contact_route`, `cta_position` en `cta_action`. Controleer dat gegevensbewaring en Google Signals overeenkomen met de privacyverklaring.

## Verificatie

De browsertest gebruikt de met Jekyll gebouwde uitvoer, Chrome en `playwright-core`. Installeer die JavaScript-dependency in een aparte testmap of zorg dat Node die via `NODE_PATH` kan vinden. Bouw eerst met Jekyll (de standaardbouwer van GitHub Pages) en voer daarna vanuit de repository uit:

```sh
jekyll build
node tests/analytics-consent.cjs
node tests/analytics-consent.cjs --real-tag
```

Gebruik `ANALYTICS_SITE_ROOT` als de Jekyll-uitvoer op een andere plek staat dan `_site`. De tests simuleren formulier- en Calendly-bevestigingen en onderscheppen de meetverzoeken. In de tweede run laadt Chrome de openbare Google-tag en controleert de test ook de GA4-parameters, cookies en sessie-ID. De boekingstests gebruiken een desktopvenster en een mobiel Chrome-profiel.

Controleer na publicatie in [Tag Assistant](https://developers.google.com/tag-platform/security/guides/consent-debugging) de toestemmingssignalen. Open een getagde landingslink in een nieuw browserprofiel en geef daar toestemming. Controleer voor een geautoriseerde testboeking in [GA4 DebugView](https://support.google.com/analytics/answer/7201382) één `contact_click` bij openen en één `calendly_booking_completed` bij de bevestiging. Controleer de campagne vervolgens in **Verkeersacquisitie** met **Sessiebron/-medium** en **Sessiecampagne**. Advertentieattributie in Google Ads kan pas met een geldige advertentieklik worden bevestigd.
