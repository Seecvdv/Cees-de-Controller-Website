(() => {
  const googleTagId = 'GT-MKRZDG8S';
  const measurementId = 'G-J5SE521M9F';
  const preferenceKey = 'cees.analytics-consent.v1';
  const pendingClickKey = 'cees.analytics-pending-click.v1';
  const preferenceDays = 180;
  const productionOrigin = 'https://ceesdecontroller.nl';
  const analyticsDisabled = 'ga-disable-' + measurementId;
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
    title: 'Analytics cookies',
    description: 'With your permission, I use Google Analytics to measure how people find the site and which pages lead to enquiries. You can change your choice at any time.',
    settings: 'Cookie settings',
    decline: 'Decline analytics',
    accept: 'Allow analytics',
    privacy: 'Privacy policy',
    privacyPath: '/en/privacy-policy.html',
  } : {
    title: 'Analytische cookies',
    description: 'Met je toestemming gebruik ik Google Analytics om te meten hoe bezoekers de site vinden en welke pagina’s tot aanvragen leiden. Je kunt je keuze altijd wijzigen.',
    settings: 'Cookie-instellingen',
    decline: 'Analytics weigeren',
    accept: 'Analytics toestaan',
    privacy: 'Privacyverklaring',
    privacyPath: '/privacy-statement.html',
  };

  function readPreference() {
    try {
      const saved = JSON.parse(localStorage.getItem(preferenceKey));
      if (saved?.expires > Date.now() && ['granted', 'denied'].includes(saved.choice)) return saved;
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
  let openedFromSettings = false;
  let pageLocation = '';
  const canonical = document.querySelector('link[rel="canonical"]');
  if (location.origin === productionOrigin && canonical) {
    const page = new URL(canonical.href);
    if (page.origin === productionOrigin) pageLocation = page.origin + page.pathname;
  }
  const pageContext = { page_location: pageLocation, page_referrer: safeReferrer() };
  window[analyticsDisabled] = true;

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
        <button type="button" data-choice="granted">${copy.accept}</button>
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

  function removeAnalyticsCookies() {
    // The production host is the only one on which this tag can set cookies.
    if (!pageLocation) return;
    const streamCookie = '_ga_' + measurementId.slice(2);
    for (const name of ['_ga', streamCookie]) {
      const expired = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax';
      document.cookie = expired;
      document.cookie = expired + '; Domain=ceesdecontroller.nl';
    }
  }

  function applyPreference() {
    const granted = preference?.expires > Date.now() && preference.choice === 'granted';
    enabled = Boolean(granted && pageLocation);
    window[analyticsDisabled] = !enabled;
    if (!enabled) {
      removeAnalyticsCookies();
      takePendingClick();
      return;
    }
    if (started) return;

    started = true;
    window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    gtag('consent', 'update', { analytics_storage: 'granted' });
    gtag('set', 'ads_data_redaction', true);
    gtag('js', new Date());
    gtag('set', pageContext);
    gtag('config', googleTagId, {
      ...pageContext,
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: preferenceDays * 86400,
      cookie_update: false,
    });
    gtag('event', 'page_view', { ...pageContext, send_to: measurementId });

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
    if (!choice) return;
    preference = { choice, expires: Date.now() + preferenceDays * 86400000 };
    try {
      localStorage.setItem(preferenceKey, JSON.stringify(preference));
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
    if (event.key === preferenceKey || event.key === null) syncPreference();
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) syncPreference();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && preference?.expires <= Date.now()) syncPreference();
  });

  function measure(name, parameters) {
    if (preference?.expires <= Date.now()) syncPreference();
    if (enabled) gtag('event', name, { ...pageContext, ...parameters, send_to: measurementId });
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
      !pageContext.page_referrer.startsWith(productionOrigin + '/')) return;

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
