(() => {
  const googleTagId = 'GT-MKRZDG8S';
  const measurementId = 'G-J5SE521M9F';
  const preferenceKey = 'cees.analytics-consent.v2';
  const legacyPreferenceKey = 'cees.analytics-consent.v1';
  const pendingClickKey = 'cees.analytics-pending-click.v1';
  const preferenceDays = 180;
  const productionOrigin = 'https://ceesdecontroller.nl';
  const analyticsDisabled = 'ga-disable-' + measurementId;
  const choices = new Set(['denied', 'analytics', 'measurement']);
  const campaignParameters = ['utm_id', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  const adClickParameters = ['gclid', 'gbraid', 'wbraid'];
  const deniedConsent = {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  };
  const serviceInterests = new Set(['intro', 'interim', 'cfo', 'project', 'quickscan', 'other']);
  const positions = new Set(['mobile_menu', 'header', 'footer', 'hero', 'closer', 'body']);
  const referrerHosts = new Set([
    'ceesdecontroller.nl', 'www.ceesdecontroller.nl',
    'bing.com', 'www.bing.com', 'search.yahoo.com', 'duckduckgo.com', 'www.duckduckgo.com',
    'ecosia.org', 'www.ecosia.org', 'search.brave.com', 'startpage.com', 'www.startpage.com',
    'chatgpt.com', 'www.chatgpt.com', 'chat.openai.com', 'gemini.google.com',
    'claude.ai', 'www.claude.ai', 'perplexity.ai', 'www.perplexity.ai', 'copilot.microsoft.com',
    'grok.com', 'www.grok.com', 'chat.deepseek.com', 'poe.com', 'www.meta.ai', 'meta.ai',
  ]);
  const english = document.documentElement.lang === 'en';
  const copy = english ? {
    title: 'Cookie settings',
    description: 'Google Analytics helps me understand how visitors use the site. With your permission for ad measurement, Google can also link enquiries to ad clicks. You can change your choice at any time.',
    settings: 'Cookie settings',
    decline: 'Decline all',
    analytics: 'Analytics only',
    measurement: 'Analytics and ad measurement',
    privacy: 'Privacy policy',
    privacyPath: '/en/privacy-policy.html',
  } : {
    title: 'Cookie-instellingen',
    description: 'Met Google Analytics meet ik hoe bezoekers de site gebruiken. Met jouw toestemming voor advertentiemeting kan Google aanvragen ook koppelen aan advertentieklikken. Je kunt je keuze altijd wijzigen.',
    settings: 'Cookie-instellingen',
    decline: 'Alles weigeren',
    analytics: 'Alleen Analytics',
    measurement: 'Analytics en advertentiemeting',
    privacy: 'Privacyverklaring',
    privacyPath: '/privacy-statement.html',
  };

  function readPreference() {
    try {
      const saved = JSON.parse(localStorage.getItem(preferenceKey));
      if (saved?.expires > Date.now() && choices.has(saved.choice)) return saved;
      if (saved) return null;

      const legacy = JSON.parse(localStorage.getItem(legacyPreferenceKey));
      if (legacy?.expires > Date.now() && ['granted', 'denied'].includes(legacy.choice)) {
        return { choice: legacy.choice === 'granted' ? 'analytics' : 'denied', expires: legacy.expires };
      }
    } catch {
      // Without storage, the visitor can still choose for the current page.
    }
    return null;
  }

  function safeReferrer() {
    if (!document.referrer) return '';
    const referrer = new URL(document.referrer);
    const googleSearchHost = /^(www\.)?google\.(com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})$/;
    return (['http:', 'https:'].includes(referrer.protocol) &&
      (referrerHosts.has(referrer.hostname) || googleSearchHost.test(referrer.hostname)))
      ? referrer.origin + '/'
      : '';
  }

  let preference = readPreference();
  let started = false;
  let enabled = false;
  let adsEnabled = false;
  let openedFromSettings = false;
  let pageLocation = '';
  const canonical = document.querySelector('link[rel="canonical"]');
  if (location.origin === productionOrigin && canonical) {
    const page = new URL(canonical.href);
    if (page.origin === productionOrigin) pageLocation = page.origin + page.pathname;
  }
  const pageReferrer = safeReferrer();
  window[analyticsDisabled] = true;

  function pageContext() {
    const query = new URLSearchParams(location.search);
    const campaign = new URLSearchParams();
    for (const key of campaignParameters) {
      const value = query.get(key);
      if (enabled && /^[a-z\d][a-z\d._-]{0,99}$/i.test(value ?? '')) campaign.set(key, value);
    }
    if (adsEnabled) {
      for (const key of adClickParameters) {
        const value = query.get(key);
        if (/^[a-z\d_-]{1,512}$/i.test(value ?? '')) campaign.set(key, value);
      }
    }
    return {
      page_location: campaign.size ? pageLocation + '?' + campaign : pageLocation,
      page_referrer: pageReferrer,
    };
  }

  const banner = document.createElement('section');
  banner.className = 'analytics-consent';
  banner.setAttribute('aria-labelledby', 'analytics-consent-title');
  // Only fixed translations are used in this markup.
  banner.innerHTML = `
    <div class="analytics-consent-inner">
      <div>
        <h2 id="analytics-consent-title" tabindex="-1">${copy.title}</h2>
        <p>${copy.description} <a href="${copy.privacyPath}">${copy.privacy}</a></p>
      </div>
      <div class="analytics-consent-actions">
        <button type="button" data-choice="denied">${copy.decline}</button>
        <button type="button" data-choice="analytics">${copy.analytics}</button>
        <button type="button" data-choice="measurement">${copy.measurement}</button>
      </div>
    </div>`;
  banner.hidden = Boolean(preference);
  const main = document.querySelector('main');
  if (main) main.before(banner);
  else document.body.prepend(banner);

  const settings = document.createElement('button');
  settings.type = 'button';
  settings.className = 'analytics-settings';
  settings.textContent = copy.settings;
  const footerLinks = document.querySelector('footer .wrap > ul:last-child');
  if (footerLinks) {
    const item = document.createElement('li');
    item.append(settings);
    footerLinks.append(item);
  } else {
    const footer = document.querySelector('footer') || document.body.appendChild(document.createElement('footer'));
    const settingsRow = document.createElement('div');
    settingsRow.className = 'analytics-settings-row';
    settingsRow.append(settings);
    footer.append(settingsRow);
  }

  function gtag() {
    window.dataLayer.push(arguments);
  }

  function removeMeasurementCookies() {
    if (location.origin !== productionOrigin) return;
    const names = document.cookie.split(';').map(cookie => cookie.trim().split('=')[0]);
    for (const name of names) {
      const analyticsCookie = name === '_ga' || name === '_ga_' + measurementId.slice(2);
      const adsCookie = /^(?:_gcl|_gac)_[a-z\d_-]+$/i.test(name);
      if (!((analyticsCookie && !enabled) || (adsCookie && !adsEnabled))) continue;
      const expired = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax';
      document.cookie = expired;
      document.cookie = expired + '; Domain=ceesdecontroller.nl';
    }
  }

  function applyPreference() {
    const previouslyEnabled = enabled;
    const adsPreviouslyEnabled = adsEnabled;
    const choice = preference?.expires > Date.now() ? preference.choice : 'denied';
    enabled = Boolean(pageLocation && choice !== 'denied');
    adsEnabled = enabled && choice === 'measurement';
    window[analyticsDisabled] = !enabled;
    const consent = {
      ...deniedConsent,
      analytics_storage: enabled ? 'granted' : 'denied',
      ad_storage: adsEnabled ? 'granted' : 'denied',
      ad_user_data: adsEnabled ? 'granted' : 'denied',
    };

    if (started) {
      if (previouslyEnabled !== enabled || adsPreviouslyEnabled !== adsEnabled) {
        gtag('set', pageContext());
        gtag('consent', 'update', consent);
      }
    } else if (enabled) {
      startMeasurement(consent);
    }

    if (!enabled || !adsEnabled) removeMeasurementCookies();
    if (!enabled) takePendingClick();
  }

  function startMeasurement(consent) {
    started = true;
    window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', deniedConsent);
    gtag('set', 'ads_data_redaction', true);
    gtag('consent', 'update', consent);
    gtag('js', new Date());
    gtag('set', pageContext());
    gtag('config', googleTagId, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: preferenceDays * 86400,
      cookie_update: false,
    });
    measure('page_view');

    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + googleTagId;
    document.head.append(script);
    measurePendingClick();
  }

  settings.addEventListener('click', () => {
    openedFromSettings = true;
    settings.closest('footer').before(banner);
    banner.hidden = false;
    banner.querySelector('h2').focus();
  });

  banner.addEventListener('click', (event) => {
    const choice = event.target.closest('button[data-choice]')?.dataset.choice;
    if (!choices.has(choice)) return;
    preference = { choice, expires: Date.now() + preferenceDays * 86400000 };
    try {
      localStorage.setItem(preferenceKey, JSON.stringify(preference));
      localStorage.removeItem(legacyPreferenceKey);
    } catch {
      // Keep the choice in memory if persistence is unavailable.
    }
    applyPreference();
    banner.hidden = true;
    if (openedFromSettings) settings.focus();
    else if (main) {
      main.setAttribute('tabindex', '-1');
      main.focus({ preventScroll: true });
    }
    openedFromSettings = false;
  });

  function syncPreference() {
    preference = readPreference();
    applyPreference();
    if (!openedFromSettings) banner.hidden = Boolean(preference);
  }

  window.addEventListener('storage', (event) => {
    if (event.key === preferenceKey || event.key === legacyPreferenceKey || event.key === null) syncPreference();
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) syncPreference();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && preference?.expires <= Date.now()) syncPreference();
  });

  function measure(name, parameters) {
    if (preference?.expires <= Date.now()) syncPreference();
    if (enabled) gtag('event', name, { ...pageContext(), ...parameters, send_to: measurementId });
  }

  function takePendingClick() {
    try {
      const saved = sessionStorage.getItem(pendingClickKey);
      sessionStorage.removeItem(pendingClickKey);
      return JSON.parse(saved);
    } catch {
      return null;
    }
  }

  function measurePendingClick() {
    const saved = takePendingClick();
    if (!saved || saved.destination !== pageLocation || saved.expires <= Date.now() ||
      !positions.has(saved.position) || !/^https:\/\/ceesdecontroller\.nl\/[a-z\d/.-]*$/i.test(saved.source) ||
      pageReferrer !== productionOrigin + '/') return;

    const parameters = { page_location: saved.source, cta_position: saved.position };
    if (saved.action === 'contact_page') {
      measure('contact_click', { ...parameters, contact_route: 'contact_page' });
    } else if (['view_scan', 'request_scan'].includes(saved.action)) {
      measure('grip_scan_click', { ...parameters, cta_action: saved.action });
    }
  }

  function measureInternalLink(event, link, target, action) {
    const position = placement(link);
    const sameTab = event.type === 'click' && event.button === 0 &&
      !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey &&
      (!link.target || link.target === '_self') && !link.hasAttribute('download');
    const opensNewDocument = target.pathname !== location.pathname || target.search !== location.search;
    if (sameTab && opensNewDocument && preference?.expires > Date.now()) {
      const destinationPath = {
        '/quickscan.html': '/grip-scan.html',
        '/contact/': '/contact.html',
        '/gratis-intake/': '/contact.html',
      }[target.pathname] || target.pathname;
      try {
        // Carry only the click classification across the navigation. The old
        // document can unload before Google sends its pending events.
        sessionStorage.setItem(pendingClickKey, JSON.stringify({
          action, position, source: pageLocation, destination: target.origin + destinationPath,
          expires: Date.now() + 15000,
        }));
        return;
      } catch {
        // If session storage is unavailable, submit the event on this page.
      }
    }

    if (action === 'contact_page') {
      measure('contact_click', { cta_position: position, contact_route: action });
    } else {
      measure('grip_scan_click', { cta_position: position, cta_action: action });
    }
  }

  function placement(link) {
    if (link.closest('#mobile-menu')) return 'mobile_menu';
    if (link.closest('header, .nav')) return 'header';
    if (link.closest('footer')) return 'footer';
    if (link.closest('.hero, .page-head')) return 'hero';
    if (link.closest('.closer')) return 'closer';
    return 'body';
  }

  function measureLink(event) {
    if (!enabled || event.defaultPrevented) return;
    const link = event.target.closest('a[href]');
    if (!link || link.hasAttribute('hreflang') || link.closest('.language-switch')) return;
    const target = new URL(link.href);
    const parameters = { cta_position: placement(link) };

    if (target.protocol === 'mailto:') measure('email_click', parameters);
    else if (target.protocol === 'tel:') measure('phone_click', parameters);
    else if (target.origin === 'https://calendly.com' && /^\/cees-ceesdecontroller\/30min\/?$/.test(target.pathname)) {
      measure('contact_click', { ...parameters, contact_route: 'calendly' });
    } else if (target.origin === location.origin) {
      if (/^(\/en)?\/grip-scan\.html$/.test(target.pathname) || target.pathname === '/quickscan.html') {
        if (target.pathname !== location.pathname) {
          measureInternalLink(event, link, target, 'view_scan');
        }
      } else if (/^(\/en)?\/contact\.html$|^\/(contact|gratis-intake)\/$/.test(target.pathname)) {
        const topic = target.searchParams.get('onderwerp') || target.searchParams.get('topic');
        if (topic === 'quickscan') {
          measureInternalLink(event, link, target, 'request_scan');
        } else if (target.pathname !== location.pathname) {
          measureInternalLink(event, link, target, 'contact_page');
        }
      }
    }
  }

  document.addEventListener('click', measureLink);
  document.addEventListener('auxclick', (event) => {
    if (event.button === 1) measureLink(event);
  });
  document.addEventListener('site:form-accepted', (event) => {
    const { kind, topic } = event.detail;
    if (kind === 'contact') {
      measure('generate_lead', { form_id: 'contact', service_interest: serviceInterests.has(topic) ? topic : 'other' });
    } else if (kind === 'checklist') {
      measure('checklist_request', { form_id: 'checklist' });
    }
  });
  applyPreference();
})();
