const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

for (const theme of ['light', 'dark']) {
  test(`index has no axe violations and no console errors (${theme})`, async ({ page }) => {
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => v.id + ': ' + v.nodes.length + ' node(s)')).toEqual([]);
    expect(errors).toEqual([]);
  });
}

for (const [name, size] of [['desktop', { width: 1280, height: 800 }], ['mobile', { width: 390, height: 844 }]]) {
  test(`screenshot ${name}`, async ({ page }, info) => {
    await page.setViewportSize(size);
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: info.outputPath(`${name}.png`), fullPage: true });
  });
}

test('terminal answers help and replays the lab', async ({ page }) => {
  await page.goto('/');
  await page.fill('#term-input', 'help');
  await page.press('#term-input', 'Enter');
  await expect(page.locator('#term-screen')).toContainText('replay wazuh');
});

test('mobile: no sideways scroll and no axe violations', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
});

test('cloud QR toggles between the cloud and the code', async ({ page }) => {
  await page.goto('/');
  await page.locator('#bloom').scrollIntoViewIfNeeded();
  await page.locator('#bloom').click();
  await expect(page.locator('#bloom')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#bloom').click();
  await expect(page.locator('#bloom')).toHaveAttribute('aria-pressed', 'false');
});

// The contact form posts to the screening Worker; its answers are mocked here.
const WORKER = 'https://portfolio-contact.sannidhi-sriram.workers.dev/';
async function fillAndSend(page, reply) {
  await page.route(WORKER, (route) => route.request().method() === 'OPTIONS'
    ? route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' } })
    : route.fulfill({ ...reply, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' } }));
  await page.goto('/');
  await page.fill('#cf-name', 'Asha');
  await page.fill('#cf-email', 'asha@example.com');
  await page.fill('#cf-message', 'Hello there');
  await page.click('#form-submit');
}

test('contact form: success', async ({ page }) => {
  await fillAndSend(page, { status: 200, body: JSON.stringify({ ok: true, message: 'Sent. I will reply by email.' }) });
  await expect(page.locator('#form-status')).toContainText('Sent. I will reply by email.');
  await expect(page.locator('#cf-name')).toHaveValue('');
});

test('contact form: a disposable email gets a specific message and keeps the text', async ({ page }) => {
  await fillAndSend(page, { status: 422, body: JSON.stringify({ ok: false, error: 'disposable_email', message: 'Please use a permanent email address so I can reply.' }) });
  await expect(page.locator('#form-status')).toContainText('permanent email');
  await expect(page.locator('#cf-message')).toHaveValue('Hello there');
  await expect(page.locator('#form-submit')).toBeEnabled();
});

test('contact form: a server failure is shown with a mailto link, never a fake success', async ({ page }) => {
  await fillAndSend(page, { status: 503, body: JSON.stringify({ ok: false, error: 'moderation_unavailable', message: 'I could not screen your message just now. Please try again in a minute, or email me at sannidhisriram8@gmail.com.' }) });
  await expect(page.locator('#form-status a[href="mailto:sannidhisriram8@gmail.com"]')).toBeVisible();
  await expect(page.locator('#form-status')).not.toContainText('Sent.');
});
