# Google Ads-conversiemeting

## Conversiedoel

Gebruik `generate_lead` als enige primaire websiteconversie. Het Nederlandse en Engelse contactformulier versturen deze gebeurtenis na bevestiging door Web3Forms. Een Grip-scan-aanvraag gebruikt dezelfde gebeurtenis met `service_interest=quickscan`.

| Gebeurtenis | Gebruik |
|---|---|
| `generate_lead` | Primaire conversie |
| `contact_click` | Contactpagina of Calendly geopend, te onderscheiden met `contact_route` |
| `phone_click` en `email_click` | Ondersteunende klikken op telefoon en e-mail |
| `grip_scan_click` | Ondersteunende klik om de Grip-scan te bekijken of aan te vragen |
| `checklist_request` | Ondersteunende, geslaagde checklistaanvraag |
| `page_view` | Paginaweergave |

Een Calendly-klik toont interesse. Voor een conversie op een geboekte afspraak is een geverifieerde terugmelding van de boeking nodig.

## Toestemming en landingspagina's

Bij een nieuw bezoek zonder keuze of met een eerdere volledige weigering blijft de Google-tag geblokkeerd. ‘Alleen Analytics’ geeft uitsluitend `analytics_storage` vrij. ‘Analytics en advertentiemeting’ geeft daarnaast `ad_storage` en `ad_user_data` vrij. `ad_personalization` blijft geweigerd. Eerdere Analytics-toestemming geldt tot de oorspronkelijke vervaldatum en geeft alleen Analytics vrij. Wie advertentiemeting wil toestaan, kan dat via ‘Cookie-instellingen’ onderaan de pagina.

Bij intrekken werkt de site de signalen van een geladen tag bij, stopt de ingetrokken meting en verwijdert de bijbehorende first-party cookies. De bezoeker kan formulieren blijven gebruiken.

Gebruik de definitieve HTTPS-URL op `ceesdecontroller.nl` als advertentielandingspagina. `/gratis-intake/`, `/contact/` en `/v2/contact.html` leveren op GitHub Pages rechtstreeks de contactpagina. De browser vervangt het adres door `/contact.html` met dezelfde query en hetzelfde anker zonder een tweede navigatie. Daardoor blijft de oorspronkelijke browserverwijzer beschikbaar. Na Analytics-toestemming gaat alleen de origin van een beschikbare HTTP(S)-verwijzer naar GA4. De overige oude routes gebruiken nog een HTML- of JavaScript-doorverwijzing die de oorspronkelijke verwijzer kan vervangen. Gebruik daarvoor rechtstreekse links naar de huidige pagina’s.

Gebruik voor UTM-waarden korte campagnecodes met letters, cijfers, punt, liggend streepje of underscore. Neem geen klantgegevens, namen, e-mailadressen of vrije zoektekst op. De meetcode geeft Google-klik-ID's alleen door bij toestemming voor advertentiemeting. Wie op een volgende pagina toestemming geeft, kan de oorspronkelijke campagne missen. De site draagt campagnegegevens bij normale interne navigatie vóór toestemming niet over.

## GA4 en Google Ads instellen

1. Controleer in GA4 de webstream `G-J5SE521M9F`. Koppel het juiste Google Ads-account onder **Beheerder → Productkoppelingen → Google Ads-koppelingen**. Laat gepersonaliseerd adverteren in de koppeling uitgeschakeld. [Google Ads koppelen aan GA4](https://support.google.com/analytics/answer/9379420)
2. Markeer `generate_lead` als kerngebeurtenis. Controleer of een bestaande regel uit `form_submit`, een paginaweergave of een kopie van `generate_lead` dezelfde aanvraag opnieuw telt. Controleer **Verbeterde meting → Formulierinteracties** en **Uitgaande klikken** als rapporten dezelfde handelingen dubbel tonen. [Verbeterde meting](https://support.google.com/analytics/answer/9216061)
3. Maak of hergebruik in Google Ads één conversieactie op basis van `generate_lead` uit deze GA4-property. Stel de categorie in op **Leadformulier verzenden**, de actieoptimalisatie op **Primair** en het aantal op **Eén**. Controleer bij de campagne-inrichting of het doel deze actie gebruikt. Houd contactklikken en checklistaanvragen in GA4 of zet eventuele Ads-acties op **Secundair** buiten aangepaste doelen die voor bieden worden gebruikt. [GA4-conversies gebruiken](https://support.google.com/analytics/answer/10632359) · [Primaire en secundaire acties](https://support.google.com/google-ads/answer/11461796) · [Conversies tellen](https://support.google.com/google-ads/answer/3438531)
4. Controleer dat automatische tagging aanstaat. Controleer vóór de start ook dat er geen tweede primaire actie vanuit een rechtstreekse Ads-tag of een andere GA4-property is voor hetzelfde formulier. [Automatische tagging](https://support.google.com/google-ads/answer/3095550)
5. Maak waar gewenst gebeurtenisdimensies voor `service_interest`, `contact_route`, `cta_position` en `cta_action`. Controleer dat gegevensbewaring en Google Signals overeenkomen met de privacyverklaring.

## Verificatie

De browsertest gebruikt de met Jekyll gebouwde uitvoer, Chrome en `playwright-core`. Installeer die JavaScript-dependency in een aparte testmap of zorg dat Node die via `NODE_PATH` kan vinden. Bouw eerst met Jekyll (de standaardbouwer van GitHub Pages) en voer daarna vanuit de repository uit:

```sh
jekyll build
node tests/analytics-consent.cjs
node tests/analytics-consent.cjs --real-tag
```

Gebruik `ANALYTICS_SITE_ROOT` als de Jekyll-uitvoer op een andere plek staat dan `_site`. In beide runs worden formulierverzoeken lokaal afgehandeld en meetverzoeken onderschept. In de tweede run laadt Chrome de openbare Google-tag en controleert de test ook de uitgaande GA4-parameters en cookies in de browser.

Controleer na publicatie in [Tag Assistant](https://developers.google.com/tag-platform/security/guides/consent-debugging) de vier toestemmingssignalen en in [GA4 DebugView](https://support.google.com/analytics/answer/7201382) één geautoriseerde testaanvraag. Controleer vervolgens in de gekoppelde Ads-account of precies één primaire actie voor de aanvraag zichtbaar is. De browsertest gebruikt een fictieve klik-ID. Google Ads-attributie voor een echte advertentieklik kan pas met een geldige advertentieklik worden geverifieerd.
