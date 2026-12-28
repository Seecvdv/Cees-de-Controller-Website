const assert = require('node:assert/strict');
const path = require('node:path');
const { stat } = require('node:fs/promises');
const { chromium } = require('playwright-core');

const root = path.resolve(process.env.ANALYTICS_SITE_ROOT || path.join(__dirname, '../_site'));
const origin = 'https://ceesdecontroller.nl';
const preview = 'https://preview.example.test';
const realTag = process.argv.includes('--real-tag');
const calendly = 'https://calendly.com';
const bookingEvent = 'calendly_booking_completed';
const bookingKey = 'cees.calendly-bookings.v1';
const bookingId = 'private-booking-id';
const bookingCta = 'a[href^="https://calendly.com/cees-ceesdecontroller/30min"]';
const clickId = 'Cj0KCQjAieusBhCqARIsABCONSENTTEST1234567890';
const landing = '/contact.html?utm_source=google&utm_medium=cpc&gclid=' + clickId +
  '&email=private-marker%40example.test&utm_content=private-marker%40example.test';
const denied = {
  analytics_storage: 'denied', ad_storage: 'denied',
  ad_user_data: 'denied', ad_personalization: 'denied',
};
const analyticsOnly = { ...denied, analytics_storage: 'granted' };
const measurement = { ...analyticsOnly, ad_storage: 'granted', ad_user_data: 'granted' };

async function eventually(check, message) {
  for (let attempt = 0; attempt < 120; attempt++) {
    if (await check()) return;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.fail(message);
}

async function site(browser, options) {
  const context = await browser.newContext(options);
  const requests = [];
  const posts = [];
  const errors = [];
  const replies = [];
  const widgetRequests = [];
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === origin || url.origin === preview) {
      const file = path.resolve(root, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
      if (!file.startsWith(root + path.sep)) return route.abort();
      if (!(await stat(file).catch(() => null))?.isFile()) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file });
    }

    if (url.origin === 'https://api.web3forms.com') {
      posts.push(request.postData());
      const success = replies.shift() ?? true;
      return route.fulfill({ json: { success }, headers: { 'Access-Control-Allow-Origin': origin } });
    }

    if (url.href === 'https://assets.calendly.com/assets/external/widget.js') {
      widgetRequests.push(url);
      return route.fulfill({ contentType: 'application/javascript', body: `
        window.Calendly = { initInlineWidget({ url, parentElement }) {
          const target = new URL(url);
          const inherited = new URLSearchParams(location.search);
          for (const [key, value] of inherited) {
            if (/^(utm_(campaign|source|medium|content|term)|salesforce_uuid)$/.test(key) &&
                !target.searchParams.has(key)) target.searchParams.set(key, value);
          }
          const frame = document.createElement('iframe');
          frame.src = target.href;
          parentElement.append(frame);
        } };`,
      });
    }
    if (url.origin === calendly) {
      widgetRequests.push(url);
      return route.fulfill({ contentType: 'text/html', body: '<title>Calendly test fixture</title>' });
    }

    if (/(google-analytics|googletagmanager|doubleclick|googleadservices|googlesyndication)\.com$/.test(url.hostname) ||
        /(^|\.)google\.com$/.test(url.hostname)) {
      const script = url.hostname === 'www.googletagmanager.com' && /^\/gtag\/(js|destination)$/.test(url.pathname);
      requests.push({ url: url.href, body: request.postData() || '', script });
      if (realTag && script) return route.continue();
      return route.fulfill({
        status: script ? 200 : 204,
        contentType: script ? 'application/javascript' : 'text/plain',
        headers: { 'Access-Control-Allow-Origin': origin },
      });
    }
    return route.fulfill({ status: 204 });
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  const commands = () => page.evaluate(() => (window.dataLayer || []).map(command => Array.from(command)));
  const events = async name => (await commands()).filter(command => command[0] === 'event' && command[1] === name);
  const update = async () => (await commands()).filter(command => command[0] === 'consent' && command[1] === 'update').at(-1)?.[2];
  const accept = choice => page.locator(`[data-choice="${choice}"]`).click();
  const settings = () => page.locator('.analytics-settings').click();
  const cookieNames = async () => (await context.cookies(origin)).map(cookie => cookie.name);
  const networkEvents = name => requests.flatMap(({ url, body, script }) => {
    const requestUrl = new URL(url);
    if (script || requestUrl.pathname !== '/g/collect') return [];
    return (body ? body.split('\n') : ['']).map(line => {
      const event = new URLSearchParams(requestUrl.search);
      for (const [key, value] of new URLSearchParams(line)) event.set(key, value);
      return event;
    }).filter(event => event.get('en') === name);
  });
  const fillContact = async () => {
    await page.locator('[name="naam"]').fill('Private-marker');
    await page.locator('[name="email"]').fill('private-marker@example.test');
    await page.locator('[name="bericht"]').fill('private-marker message');
  };
  const submit = () => page.locator('form[data-analytics-form="contact"] button[type="submit"]').click();
  const close = async () => {
    assert.deepEqual(errors, []);
    await context.close();
  };
  return { context, page, requests, posts, replies, widgetRequests, commands, events, update, accept, settings, cookieNames, networkEvents, fillContact, submit, close };
}

async function attribution(browser) {
  const campaign = 'qa_attributie_20261223';
  const cases = [
    { path: '/', source: 'https://www.linkedin.com/feed/?private-marker#entry', referrer: 'https://www.linkedin.com/' },
    { path: '/', source: 'https://partner.example.test/review?private-marker#entry', referrer: 'https://partner.example.test/' },
    { path: '/', source: 'https://www.google.nl/search?q=private-marker', referrer: 'https://www.google.nl/' },
    { path: '/', referrer: '' },
    { path: '/contact.html', source: origin + '/diensten.html?private-marker', referrer: origin + '/' },
    { path: '/gratis-intake/', canonical: '/contact.html', source: 'https://www.google.nl/', referrer: 'https://www.google.nl/' },
    { path: '/gratis-intake/', canonical: '/contact.html', source: 'https://partner.example.test/', referrer: 'https://partner.example.test/' },
    { path: '/contact/', canonical: '/contact.html', source: 'https://www.linkedin.com/', referrer: 'https://www.linkedin.com/' },
    { path: '/v2/contact.html', canonical: '/contact.html', source: 'https://partner.example.test/', referrer: 'https://partner.example.test/' },
    { path: '/gratis-intake/', canonical: '/contact.html', tags: 'utm_source=google&utm_medium=cpc', referrer: '' },
    { path: '/', tags: 'utm_source=linkedin&utm_medium=social', referrer: '' },
    { path: '/', tags: 'utm_source=google&utm_medium=organic', referrer: '' },
    { path: '/', tags: 'utm_source=qa-partner&utm_medium=referral', referrer: '' },
  ];

  for (const test of cases) {
    const visit = await site(browser);
    const tags = test.tags && test.tags + '&utm_id=qa_01&utm_campaign=' + campaign +
      '&utm_content=bericht_1&utm_term=zoekterm-1';
    const suffix = tags ? '?' + tags + '&private=private-marker#contactformulier' : '';
    const canonical = test.canonical || test.path;
    await visit.page.goto(origin + test.path + suffix, { referer: test.source });
    await visit.page.locator('.analytics-consent').waitFor();
    assert.equal(visit.page.url(), origin + canonical + suffix);
    assert.deepEqual(await visit.commands(), []);
    assert.deepEqual(visit.requests, []);
    assert.deepEqual(await visit.cookieNames(), []);
    if (test.canonical) {
      assert.equal(await visit.page.evaluate(() => performance.getEntriesByType('navigation')[0].name),
        origin + test.path + suffix);
      assert.equal(await visit.page.locator('form[data-analytics-form="contact"]').isVisible(), true);
    }

    await visit.accept('analytics');
    const [pageView] = await visit.events('page_view');
    const payload = pageView[2];
    assert.equal(payload.page_referrer, test.referrer, test.path + ' ← ' + test.source);
    assert.equal(new URL(payload.page_location).pathname, canonical);
    assert.deepEqual([...new URL(payload.page_location).searchParams.entries()].sort(),
      [...new URLSearchParams(tags || '').entries()].sort());
    assert.doesNotMatch(JSON.stringify(payload), /private-marker|#contactformulier/);

    if (realTag) {
      await eventually(() => visit.networkEvents('page_view').length === 1, 'Attribution page_view missing');
      const [hit] = visit.networkEvents('page_view');
      assert.equal(hit.get('tid'), 'G-J5SE521M9F');
      assert.equal(hit.get('dl'), payload.page_location);
      assert.equal(hit.get('dr') || '', test.referrer);
      assert.doesNotMatch(JSON.stringify(visit.requests), /private-marker/);
    }
    await visit.close();
  }
  console.log('Herkomst: LinkedIn, partner en Google behouden hun origin. Drie contactaliassen, direct, intern en vier UTM-scenario’s geslaagd.');

  const late = await site(browser);
  await late.page.goto(origin + '/?utm_source=linkedin&utm_medium=social&utm_campaign=' + campaign);
  await late.page.locator('.analytics-consent').waitFor();
  await late.page.locator('footer a[href$="grip-scan.html"]').click();
  await late.page.waitForURL(origin + '/grip-scan.html');
  await late.page.locator('.analytics-consent').waitFor();
  assert.deepEqual(late.requests, []);
  assert.deepEqual(await late.cookieNames(), []);
  assert.deepEqual(await late.page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
  await late.accept('analytics');
  const [lateView] = await late.events('page_view');
  assert.equal(lateView[2].page_location, origin + '/grip-scan.html');
  assert.equal(lateView[2].page_referrer, origin + '/');
  await late.close();
  console.log('Late toestemming: geen bronopslag en geen meetverzoeken vóór de keuze.');

  // Auto-tagging without UTM values: the paid visit must not end up as organic Google traffic.
  for (const [choice, tags, expected] of [
    ['analytics', 'gclid=' + clickId, 'utm_source=google&utm_medium=cpc'],
    ['analytics', 'wbraid=test-1', 'utm_source=google&utm_medium=cpc'],
    ['analytics', 'utm_source=google&utm_medium=cpc&utm_campaign=cfo&gclid=' + clickId, 'utm_source=google&utm_medium=cpc&utm_campaign=cfo'],
    ['measurement', 'gclid=' + clickId, 'gclid=' + clickId],
  ]) {
    const ad = await site(browser);
    await ad.page.goto(origin + '/odoo.html?' + tags, { referer: 'https://www.google.com/' });
    await ad.accept(choice);
    assert.equal((await ad.events('page_view'))[0][2].page_location, origin + '/odoo.html?' + expected, choice + ' ' + tags);
    if (realTag) {
      await eventually(() => ad.networkEvents('page_view').length === 1, 'Ad click page_view missing');
      assert.equal(ad.networkEvents('page_view')[0].get('dl'), origin + '/odoo.html?' + expected);
      if (choice === 'analytics') assert.doesNotMatch(JSON.stringify(ad.requests), new RegExp(clickId));
    }
    await ad.close();
  }
  console.log('Autocodering: een advertentieklik blijft google / cpc bij alleen Analytics, zonder klik-ID.');

  const moved = await site(browser);
  await moved.page.goto(origin + '/blog/controller-vs-boekhouder-vs-accountant.html?utm_source=linkedin&utm_medium=social');
  await moved.page.waitForURL(origin + '/blog/controller-vs-boekhouder.html?utm_source=linkedin&utm_medium=social');
  await moved.close();
  console.log('Verplaatst artikel: campagneparameters blijven behouden.');
}

async function bannerPlacement(browser) {
  for (const [path, viewport] of [
    ['/', { width: 1280, height: 800 }], ['/en/contact.html', { width: 390, height: 844 }], ['/', { width: 320, height: 568 }],
  ]) {
    const mobile = viewport.width < 600;
    const visit = await site(browser, { viewport, isMobile: mobile, hasTouch: mobile });
    await visit.page.goto(origin + path);
    await visit.page.locator('.analytics-consent').waitFor();
    const measureLayout = () => visit.page.evaluate(() => {
      const banner = document.querySelector('.analytics-consent').getBoundingClientRect();
      const buttons = [...document.querySelectorAll('[data-choice]')].map(button => button.getBoundingClientRect());
      return {
        gap: Math.round(innerHeight - banner.bottom), top: banner.top, height: banner.height,
        buttonsVisible: buttons.every(({ top, bottom }) => top >= banner.top && bottom <= innerHeight),
        footerBottom: document.querySelector('footer').getBoundingClientRect().bottom,
        overflow: document.documentElement.scrollWidth - innerWidth,
      };
    });
    for (const end of [false, true]) {
      await visit.page.evaluate(toEnd => scrollTo({ top: toEnd ? document.body.scrollHeight : 1200, behavior: 'instant' }), end);
      const layout = await measureLayout();
      assert.equal(layout.gap, 0, JSON.stringify(layout));
      assert.equal(layout.buttonsVisible, true);
      assert.ok(layout.height <= viewport.height / 2, JSON.stringify(layout));
      assert.ok(layout.overflow <= 0);
      if (end) assert.ok(layout.footerBottom <= layout.top + 1, JSON.stringify(layout));
    }
    if (mobile) {
      await visit.page.locator('.hamburger').click();
      assert.equal(await visit.page.locator('#mobile-menu a').last().evaluate(link => {
        const { left, top, width, height } = link.getBoundingClientRect();
        const hit = document.elementFromPoint(left + width / 2, Math.min(top + height / 2, innerHeight - 1));
        return !hit?.closest('.analytics-consent');
      }), true, 'Banner covers the mobile menu');
    }
    await visit.accept('denied');
    assert.equal(await visit.page.evaluate(() => getComputedStyle(document.body).paddingBottom), '0px');
    await visit.close();
  }
  console.log('Cookiebanner: blijft in beeld bij scrollen, laat footer en mobiel menu vrij en verdwijnt na de keuze.');
}

async function postBooking(from, page, event = 'calendly.event_scheduled', id = bookingId) {
  const received = await page.evaluate(() => {
    if (window.testMessages === undefined) {
      window.testMessages = 0;
      window.addEventListener('message', ({ data }) => {
        if (data?.event?.startsWith('calendly.')) window.testMessages++;
      });
    }
    return window.testMessages;
  });
  await from.evaluate(({ event, id }) => parent.postMessage({
    event,
    payload: {
      event: { uri: 'https://api.calendly.com/scheduled_events/' + id },
      invitee: { uri: 'private-invitee-id', email: 'private-marker@example.test', name: 'Private-marker' },
    },
  }, 'https://ceesdecontroller.nl'), { event, id });
  await page.waitForFunction(received => window.testMessages > received, received);
}

async function calendlyBooking(browser, mobile) {
  const visit = await site(browser, mobile ? {
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
  } : { viewport: { width: 1440, height: 900 } });
  const { page } = visit;
  const path = mobile ? '/en/contact.html' : '/contact.html';
  const campaign = '?utm_source=google&utm_medium=cpc&utm_campaign=qa_intake';
  const url = origin + path + campaign + '&gclid=' + clickId +
    '&utm_content=private-marker%40example.test&salesforce_uuid=private-marker';
  await page.goto(url);
  assert.deepEqual(visit.widgetRequests, []);
  await visit.accept(mobile ? 'analytics' : 'measurement');
  const dialog = page.getByRole('dialog');
  const cta = mobile ? page.locator('#mobile-menu').locator(bookingCta) : page.locator(bookingCta).first();
  const open = async () => {
    if (mobile && !await cta.isVisible()) await page.locator('#hamburger').click();
    await cta.click();
    await dialog.waitFor();
    const iframe = await dialog.locator('iframe').elementHandle();
    const frame = await iframe.contentFrame();
    await frame.waitForURL(/calendly\.com/);
    return frame;
  };
  const close = async () => {
    await dialog.getByRole('button', { name: /sluiten|close/i }).click();
    await dialog.waitFor({ state: 'hidden' });
  };
  let frame = await open();
  assert.equal(page.url(), url, 'Widget changed the website location');
  const bounds = await dialog.boundingBox();
  assert.ok(bounds.width <= page.viewportSize().width && bounds.height <= page.viewportSize().height);
  assert.equal(new URL(frame.url()).searchParams.get('utm_source'), '');
  assert.doesNotMatch(frame.url(), /private-marker|qa_intake|gclid|hide_gdpr_banner/i);
  const clicks = await visit.events('contact_click');
  assert.equal(clicks.length, 1);
  assert.equal(clicks[0][2].contact_route, 'calendly');
  await postBooking(frame, page, 'calendly.date_and_time_selected');
  await close();
  await page.waitForFunction(() => document.activeElement?.href?.startsWith('https://calendly.com/'));
  assert.equal((await visit.events(bookingEvent)).length, 0);

  frame = await open();
  const otherFrame = await page.evaluateHandle(url => {
    const iframe = document.createElement('iframe');
    iframe.hidden = true;
    iframe.src = url;
    document.body.append(iframe);
    return iframe;
  }, frame.url());
  const unrelated = await otherFrame.asElement().contentFrame();
  await unrelated.waitForURL(/calendly\.com/);
  await postBooking(unrelated, page);
  await postBooking(page, page);
  await postBooking(frame, page, 'calendly.event_scheduled', 'invalid/path');
  assert.equal((await visit.events(bookingEvent)).length, 0);
  await postBooking(frame, page);
  await postBooking(frame, page);
  const [booked, ...duplicates] = await visit.events(bookingEvent);
  assert.deepEqual(duplicates, []);
  assert.deepEqual(booked[2], {
    page_location: origin + path + campaign + (mobile ? '' : '&gclid=' + clickId),
    page_referrer: '', service_interest: 'intro', send_to: 'G-J5SE521M9F',
  });
  assert.equal((await visit.events('generate_lead')).length, 0);
  if (realTag) {
    await eventually(() => visit.networkEvents(bookingEvent).length === 1, 'Expected one booking hit');
    const hit = visit.networkEvents(bookingEvent)[0];
    const landingView = visit.networkEvents('page_view')[0];
    assert.ok(landingView?.get('sid'));
    assert.equal(hit.get('sid'), landingView.get('sid'));
    assert.equal(hit.get('dl'), booked[2].page_location);
  }
  assert.doesNotMatch(JSON.stringify([await visit.commands(), visit.requests]), /private-marker|private-booking-id|private-invitee-id/i);

  await page.reload();
  frame = await open();
  await postBooking(frame, page);
  assert.equal((await visit.events(bookingEvent)).length, 0);
  await close();
  frame = await open();
  await postBooking(frame, page, 'calendly.event_scheduled', 'second-booking');
  assert.equal((await visit.events(bookingEvent)).length, 1);
  await close();
  await visit.settings();
  await visit.accept('denied');
  assert.equal(await page.evaluate(key => sessionStorage.getItem(key), bookingKey), null);
  frame = await open();
  await postBooking(frame, page, 'calendly.event_scheduled', 'third-booking');
  assert.equal((await visit.events(bookingEvent)).length, 1);
  assert.equal(await page.evaluate(key => sessionStorage.getItem(key), bookingKey), null);
  await visit.close();
  console.log(`Calendly ${mobile ? 'mobiel EN' : 'desktop NL'}: klik, afbreken, bevestiging, dubbele en ongeldige berichten, campagne en intrekken.`);
}

async function bookingInterest(browser) {
  for (const [path, buttons] of [
    ['/diensten.html', [['#interim-finance', 'interim'], ['#per-maand', 'cfo'], ['.page-head', 'intro']]],
    ['/en/services.html', [['#interim-finance', 'interim'], ['#fractional-cfo', 'cfo'], ['.page-head', 'intro']]],
    ['/odoo.html', [['.page-head', 'odoo'], ['.closer', 'odoo'], ['.nav', 'intro']]],
    ['/en/odoo.html', [['.page-head', 'odoo'], ['.closer', 'odoo']]],
    ['/jaarafsluiting.html', [['.page-head', 'jaarafsluiting'], ['.closer', 'jaarafsluiting']]],
    ['/grip-scan.html', [['.page-head', 'quickscan'], ['.closer', 'quickscan']]],
  ]) {
    const visit = await site(browser);
    await visit.page.goto(origin + path);
    await visit.accept('analytics');
    for (const [index, [area, interest]] of buttons.entries()) {
      await visit.page.locator(area).locator(bookingCta).first().click();
      const dialog = visit.page.getByRole('dialog');
      const frame = await dialog.locator('iframe').elementHandle().then(frame => frame.contentFrame());
      await frame.waitForURL(/calendly\.com/);
      await postBooking(frame, visit.page, 'calendly.event_scheduled', 'booking-' + index);
      for (const event of ['contact_click', bookingEvent]) {
        const sent = await visit.events(event);
        assert.equal(sent.length, index + 1, path + area + ' ' + event);
        assert.equal(sent[index][2].service_interest, interest, path + area + ' ' + event);
      }
      await dialog.getByRole('button', { name: /sluiten|close/i }).click();
      await dialog.waitFor({ state: 'hidden' });
    }
    await visit.close();
  }
  console.log('Boekingen: de dienst achter de knop gaat mee met de klik en de bevestigde boeking. Algemene knoppen melden intro.');
}

async function calendlyWithoutConsent(browser) {
  const visit = await site(browser);
  const { page } = visit;
  await page.goto(origin + '/contact.html');
  const cta = page.locator(bookingCta).first();
  await cta.click();
  const dialog = page.getByRole('dialog');
  const frame = await dialog.locator('iframe').elementHandle().then(frame => frame.contentFrame());
  await frame.waitForURL(/calendly\.com/);
  await postBooking(frame, page);
  assert.deepEqual(visit.requests, []);
  assert.deepEqual(await visit.commands(), []);
  assert.equal(await page.evaluate(key => sessionStorage.getItem(key), bookingKey), null);
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await visit.accept('denied');
  await page.reload();
  await visit.context.route('https://assets.calendly.com/assets/external/widget.js', route => route.abort());
  await cta.click();
  await dialog.getByText('De agenda kon hier niet geladen worden.').waitFor();
  const fallback = dialog.getByRole('link');
  assert.equal(await fallback.getAttribute('href'), calendly + '/cees-ceesdecontroller/30min');
  assert.equal(await fallback.getAttribute('target'), '_blank');
  assert.deepEqual(visit.requests, []);
  await visit.close();
  console.log('Calendly zonder keuze: boeken zonder Google-verkeer. Bij een geblokkeerde widget blijft de boekingslink bereikbaar.');
}

async function run(browser) {
  await attribution(browser);
  await bannerPlacement(browser);
  await calendlyBooking(browser, false);
  await calendlyBooking(browser, true);
  await bookingInterest(browser);
  await calendlyWithoutConsent(browser);
  const reject = await site(browser);
  await reject.page.goto(origin + landing);
  await reject.page.locator('.analytics-consent').waitFor();
  assert.deepEqual(await reject.commands(), []);
  await reject.accept('denied');
  await reject.page.reload();
  assert.equal(await reject.page.locator('.analytics-consent').isVisible(), false);
  await reject.fillContact();
  await reject.submit();
  await reject.page.locator('.form-success.show').waitFor();
  assert.equal(reject.posts.length, 1);
  assert.deepEqual(reject.requests, []);
  assert.deepEqual(await reject.cookieNames(), []);
  await reject.close();
  console.log('Geen keuze en weigeren: geen Google-verzoeken of cookies, formulier werkt.');

  const analytics = await site(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await analytics.page.goto(origin + landing.replace('/contact.html', '/en/contact.html'));
  await analytics.page.getByRole('button', { name: 'Analytics only' }).waitFor();
  await analytics.accept('analytics');
  assert.deepEqual((await analytics.commands())[0].slice(0, 3), ['consent', 'default', denied]);
  assert.deepEqual(await analytics.update(), analyticsOnly);
  assert.equal((await analytics.events('page_view'))[0][2].page_location,
    origin + '/en/contact.html?utm_source=google&utm_medium=cpc');
  if (realTag) {
    await eventually(() => analytics.networkEvents('page_view').length === 1, 'Analytics-only page_view missing');
    const traffic = JSON.stringify(analytics.requests);
    assert.doesNotMatch(traffic, new RegExp(clickId + '|private-marker', 'i'));
    assert.ok((await analytics.cookieNames()).includes('_ga'));
    assert.equal((await analytics.cookieNames()).some(name => /^_gcl|^_gac/.test(name)), false);
  }
  await analytics.fillContact();
  await analytics.submit();
  await analytics.page.locator('.form-success.show').waitFor();
  assert.equal((await analytics.events('generate_lead')).length, 1);
  await analytics.settings();
  await analytics.accept('measurement');
  assert.deepEqual(await analytics.update(), measurement);
  assert.equal((await analytics.events('page_view')).length, 1);
  await analytics.close();
  console.log('Alleen Analytics: correcte signalen, Engels mobiel en één formulierlead. Opwaarderen herhaalt geen page_view.');

  for (const [landingPage, contactLink, answer, interest] of [
    ['/odoo.html', '.page-head a[href*="onderwerp=odoo"]', 'LinkedIn', 'odoo'],
    ['/en/odoo.html', '.page-head a[href*="topic=odoo"]', 'LinkedIn', 'odoo'],
    ['/diensten.html#per-maand', '#per-maand a[href*="onderwerp=cfo"]', '', 'cfo'],
  ]) {
    const lead = await site(browser);
    await lead.page.goto(origin + landingPage);
    await lead.accept('analytics');
    await lead.page.locator(contactLink).click();
    await lead.page.waitForURL(/\/contact\.html\?/);
    await lead.fillContact();
    if (answer) await lead.page.locator('[name="gevonden_via"]').selectOption(answer);
    await lead.submit();
    await lead.page.locator('.form-success.show').waitFor();
    assert.equal(lead.posts.length, 1);
    assert.equal(lead.posts[0].includes('LinkedIn'), Boolean(answer));
    const [event] = await lead.events('generate_lead');
    assert.equal(event[2].service_interest, interest);
    assert.doesNotMatch(JSON.stringify(await lead.commands()), /LinkedIn|private-marker/i);
    await lead.close();
  }
  console.log('Landingspagina’s Odoo en Fractional CFO: eigen onderwerp per aanvraag. Het antwoord op de herkomstvraag gaat niet naar Google.');

  const switched = await site(browser);
  await switched.page.goto(origin + '/contact.html?onderwerp=jaarafsluiting#contactformulier');
  await switched.accept('analytics');
  await switched.page.locator('.nav .language-switch a').click();
  await switched.page.waitForURL(/\/en\/contact\.html\?topic=jaarafsluiting/);
  await switched.fillContact();
  await switched.submit();
  await switched.page.locator('.form-success.show').waitFor();
  assert.equal((await switched.events('generate_lead'))[0][2].service_interest, 'jaarafsluiting');
  await switched.close();
  console.log('Taalwissel: het onderwerp jaarafsluiting blijft behouden.');

  const accept = await site(browser);
  await accept.page.goto(origin + '/gratis-intake/' + landing.slice('/contact.html'.length) + '&onderwerp=quickscan#contactformulier');
  await accept.page.waitForURL(/\/contact\.html\?/);
  assert.equal(new URL(accept.page.url()).searchParams.get('gclid'), clickId);
  assert.equal(new URL(accept.page.url()).hash, '#contactformulier');
  await accept.accept('measurement');
  assert.deepEqual(await accept.update(), measurement);
  const [view] = await accept.events('page_view');
  assert.equal(view[2].page_location, origin + '/contact.html?utm_source=google&utm_medium=cpc&gclid=' + clickId);
  if (realTag) {
    await eventually(() => accept.networkEvents('page_view').length === 1, 'Ad measurement page_view missing');
    assert.equal(new URL(accept.networkEvents('page_view')[0].get('dl')).searchParams.get('gclid'), clickId);
    assert.ok((await accept.cookieNames()).includes('_ga'));
  }
  await accept.submit();
  assert.equal(accept.posts.length, 0);
  await accept.fillContact();
  accept.replies.push(false);
  await accept.submit();
  await accept.page.locator('.form-error.show').waitFor();
  assert.equal((await accept.events('generate_lead')).length, 0);
  await accept.page.locator('form[data-analytics-form="contact"]').evaluate(form => {
    form.requestSubmit();
    form.requestSubmit();
  });
  await accept.page.locator('.form-success.show').waitFor();
  assert.equal(accept.posts.length, 2);
  const leads = await accept.events('generate_lead');
  assert.equal(leads.length, 1);
  assert.equal(leads[0][2].service_interest, 'quickscan');
  assert.doesNotMatch(JSON.stringify(await accept.commands()), /private-marker/i);
  if (realTag) {
    await eventually(() => accept.networkEvents('generate_lead').length === 1, 'generate_lead missing or duplicated');
    assert.doesNotMatch(JSON.stringify(accept.requests), /private-marker/i);
  }

  for (const [selector, event] of [['a[href^="tel:"]', 'phone_click'], ['a[href^="mailto:"]', 'email_click']]) {
    await accept.page.locator(selector).first().evaluate(link => {
      // Remove the destination's default action after the analytics listener.
      document.addEventListener('click', event => event.preventDefault(), { once: true });
      link.click();
    });
    assert.equal((await accept.events(event)).length, 1);
  }
  assert.equal((await accept.events('generate_lead')).length, 1);
  console.log('Advertentiemeting: campagneparameters via redirect, één lead na succes en afzonderlijke telefoon- en e-mailklikken.');

  const clickStorage = page => page.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith('_gcl_')));
  if (realTag) await eventually(async () => (await clickStorage(accept.page)).includes('_gcl_ls'), '_gcl_ls missing');
  await accept.page.evaluate(() => {
    localStorage.setItem('_gcl_ls', 'test');
    localStorage.setItem('unrelated', 'test');
  });
  await accept.context.addCookies([
    { name: '_gcl_aw', value: 'test', domain: '.ceesdecontroller.nl', path: '/', secure: true },
    { name: '_gac_test', value: 'test', url: origin },
  ]);
  await accept.settings();
  await accept.accept('analytics');
  assert.deepEqual(await accept.update(), analyticsOnly);
  assert.equal((await accept.cookieNames()).some(name => /^_gcl|^_gac/.test(name)), false);
  assert.deepEqual(await clickStorage(accept.page), []);
  assert.equal(await accept.page.evaluate(() => localStorage.getItem('unrelated')), 'test');
  await accept.context.addCookies([{ name: '_ga_J5SE521M9F', value: 'test', url: origin }]);
  await accept.settings();
  await accept.accept('denied');
  assert.deepEqual(await accept.update(), denied);
  assert.equal((await accept.cookieNames()).some(name => /^_ga|^_gcl/.test(name)), false);
  assert.equal(await accept.page.evaluate(() => window['ga-disable-G-J5SE521M9F']), true);
  await accept.page.evaluate(() => document.dispatchEvent(new CustomEvent('site:form-accepted', {
    detail: { kind: 'contact', topic: 'quickscan' },
  })));
  assert.equal((await accept.events('generate_lead')).length, 1);
  // A click ID left behind by the earlier version disappears on the next visit.
  await accept.page.evaluate(() => localStorage.setItem('_gcl_ls', 'test'));
  await accept.page.reload();
  assert.deepEqual(await accept.commands(), []);
  assert.deepEqual(await clickStorage(accept.page), []);
  assert.equal(accept.requests.filter(request => request.script && request.url.includes('/gtag/js')).length, 1);
  await accept.fillContact();
  await accept.submit();
  await accept.page.locator('.form-success.show').waitFor();
  assert.equal((await accept.events('generate_lead')).length, 0);
  await accept.close();
  console.log('Intrekken: expliciete consentupdates, opruiming van cookies en klik-ID’s, geen lead na intrekking en geen tag na herladen.');

  const support = await site(browser);
  await support.page.goto(origin + '/?utm_source=linkedin&utm_medium=social');
  await support.accept('analytics');
  const checklist = support.page.locator('form[data-analytics-form="checklist"]');
  await checklist.locator('[name="email"]').fill('private-marker@example.test');
  await checklist.locator('button[type="submit"]').click();
  await checklist.locator('.form-success.show').waitFor();
  assert.equal((await support.events('checklist_request')).length, 1);
  assert.equal((await support.events('generate_lead')).length, 0);
  await support.page.locator('footer a[href$="grip-scan.html"]').click();
  await support.page.locator('[data-grip-scan-aanvraag]').first().click();
  await support.page.waitForURL(/\/contact\.html\?onderwerp=quickscan/);
  const scanClicks = await support.events('grip_scan_click');
  assert.equal(scanClicks.length, 1);
  assert.equal(scanClicks[0][2].cta_action, 'request_scan');
  assert.equal((await support.events('generate_lead')).length, 0);
  await support.fillContact();
  await support.submit();
  await support.page.locator('.form-success.show').waitFor();
  assert.equal((await support.events('generate_lead')).length, 1);
  if (realTag) {
    await eventually(() => support.networkEvents('generate_lead').length === 1,
      'Lead missing after Grip-scan');
    const views = support.networkEvents('page_view');
    const landingView = views.find(hit => hit.get('dl') === origin + '/?utm_source=linkedin&utm_medium=social');
    const contactView = views.find(hit => hit.get('dl') === origin + '/contact.html');
    assert.ok(landingView?.get('sid'));
    assert.equal(contactView?.get('sid'), landingView.get('sid'));
    assert.equal(support.networkEvents('generate_lead')[0].get('sid'), landingView.get('sid'));
  }
  const secondTab = await support.context.newPage();
  await secondTab.goto(origin + '/en/contact.html');
  await support.settings();
  await support.accept('denied');
  await secondTab.waitForFunction(() => window['ga-disable-G-J5SE521M9F']);
  const lastConsent = await secondTab.evaluate(() => (window.dataLayer || []).filter(entry =>
    entry[0] === 'consent' && entry[1] === 'update').at(-1)?.[2]);
  assert.deepEqual(lastConsent, denied);
  await support.close();
  console.log('Ondersteunend: checklist en Grip-scan-klik zijn geen lead. Intrekken werkt ook in een tweede tabblad.');

  const legacy = await site(browser);
  await legacy.context.addInitScript(() => {
    if (!localStorage.getItem('cees.analytics-consent.v2')) {
      localStorage.setItem('cees.analytics-consent.v1', JSON.stringify({ choice: 'granted', expires: Date.now() + 60000 }));
    }
  });
  await legacy.page.goto(origin + '/');
  assert.deepEqual(await legacy.update(), analyticsOnly);
  await legacy.page.goto(preview + '/');
  assert.deepEqual(await legacy.commands(), []);
  await legacy.close();
  console.log('Vorige toestemming blijft Analytics-only. Preview laadt geen tag.');
}

(async () => {
  assert.ok((await stat(path.join(root, 'gratis-intake/index.html')).catch(() => null))?.isFile(),
    'Bouw eerst de Jekyll-site in _site of geef de uitvoermap op met ANALYTICS_SITE_ROOT.');
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    await run(browser);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
