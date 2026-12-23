const assert = require('node:assert/strict');
const path = require('node:path');
const { stat } = require('node:fs/promises');
const { chromium } = require('playwright-core');

const root = path.resolve(__dirname, '..');
const origin = 'https://ceesdecontroller.nl';
const preview = 'https://preview.example.test';
const realTag = process.argv.includes('--real-tag');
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
  const networkEvents = name => requests.filter(({ url, body, script }) => !script &&
    [new URL(url).search.slice(1), ...body.split('\n')].some(data => new URLSearchParams(data).get('en') === name));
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
  return { context, page, requests, posts, replies, commands, events, update, accept, settings, cookieNames, networkEvents, fillContact, submit, close };
}

async function run(browser) {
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
    assert.match(accept.networkEvents('page_view')[0].url, new RegExp(clickId));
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

  for (const [selector, event] of [['a[href^="tel:"]', 'phone_click'], ['a[href^="mailto:"]', 'email_click'],
    ['a[href^="https://calendly.com/cees"]', 'contact_click']]) {
    await accept.page.locator(selector).first().evaluate(link => {
      // Remove the destination's default action after the analytics listener.
      document.addEventListener('click', event => event.preventDefault(), { once: true });
      link.click();
    });
    assert.equal((await accept.events(event)).length, 1);
  }
  assert.equal((await accept.events('generate_lead')).length, 1);
  console.log('Advertentiemeting: campagneparameters via redirect, één lead na succes, drie afzonderlijke contactklikken.');

  await accept.context.addCookies([
    { name: '_gcl_aw', value: 'test', domain: '.ceesdecontroller.nl', path: '/', secure: true },
    { name: '_gac_test', value: 'test', url: origin },
  ]);
  await accept.settings();
  await accept.accept('analytics');
  assert.deepEqual(await accept.update(), analyticsOnly);
  assert.equal((await accept.cookieNames()).some(name => /^_gcl|^_gac/.test(name)), false);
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
  await accept.page.reload();
  assert.deepEqual(await accept.commands(), []);
  assert.equal(accept.requests.filter(request => request.script && request.url.includes('/gtag/js')).length, 1);
  await accept.fillContact();
  await accept.submit();
  await accept.page.locator('.form-success.show').waitFor();
  assert.equal((await accept.events('generate_lead')).length, 0);
  await accept.close();
  console.log('Intrekken: expliciete consentupdates, cookieopruiming, geen lead na intrekking en geen tag na herladen.');

  const support = await site(browser);
  await support.page.goto(origin + '/');
  await support.accept('analytics');
  const checklist = support.page.locator('form[data-analytics-form="checklist"]');
  await checklist.locator('[name="email"]').fill('private-marker@example.test');
  await checklist.locator('button[type="submit"]').click();
  await checklist.locator('.form-success.show').waitFor();
  assert.equal((await support.events('checklist_request')).length, 1);
  assert.equal((await support.events('generate_lead')).length, 0);
  await support.page.goto(origin + '/grip-scan.html');
  await support.page.locator('[data-grip-scan-aanvraag]').first().click();
  await support.page.waitForURL(/\/contact\.html\?onderwerp=quickscan/);
  const scanClicks = await support.events('grip_scan_click');
  assert.equal(scanClicks.length, 1);
  assert.equal(scanClicks[0][2].cta_action, 'request_scan');
  assert.equal((await support.events('generate_lead')).length, 0);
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
