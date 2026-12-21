const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

for (const theme of ['light', 'dark']) {
  test(`index has no axe violations and no console errors (${theme})`, async ({ page }) => {
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
    await page.emulateMedia({ reducedMotion: 'reduce' });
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

test('projects: four shown, show all, one open at a time, deep link', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.project:visible')).toHaveCount(4);
  await expect(page.locator('#p1 .project-panel')).toBeHidden();
  await page.locator('#p1 .project-head').click({ position: { x: 10, y: 10 } });
  await expect(page.locator('#p1 .project-toggle')).toHaveAttribute('aria-expanded', 'true');
  await page.locator('#p2 .project-toggle').click();
  await expect(page.locator('#p1 .project-toggle')).toHaveAttribute('aria-expanded', 'false');
  await page.locator('#show-all').click();
  await expect(page.locator('.project:visible')).toHaveCount(10);
  await page.goto('/#p7');
  await page.reload();
  await expect(page.locator('#p7 .project-panel')).toBeVisible();
});

test('every project opens its architecture diagram', async ({ page }) => {
  await page.goto('/');
  await page.locator('#show-all').click();
  for (let i = 1; i <= 10; i++) {
    await page.locator(`#p${i} .project-toggle`).click();
    await page.locator(`#p${i} [data-diagram]`).click();
    await expect(page.locator('#diagram-stage svg')).toBeVisible();
    await page.locator('#diagram-close').click();
  }
});

test('open panels have no axe violations (both themes)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const theme of ['light', 'dark']) {
    await page.goto('/');
    await page.evaluate((t) => localStorage.setItem('theme', t), theme);
    await page.reload();
    await page.locator('#show-all').click();
    await page.locator('#p1 .project-toggle').click();
    await page.locator('.defects-more summary').click();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => v.id + ': ' + v.nodes.map((n) => n.target.join(' ')).join(', '))).toEqual([]);
  }
});

test('mobile: no sideways scroll and no axe violations', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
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

// The product management page and the switch.
for (const path of ['/pm/']) {
  for (const theme of ['light', 'dark']) {
    test(`${path} has no axe violations and no console errors (${theme})`, async ({ page }) => {
      const errors = [];
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      if (path === '/pm/') {
        await page.locator('#p2 .project-toggle').click();
        await page.locator('.defects-more summary').click();
      }
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => v.id + ': ' + v.nodes.map((n) => n.target.join(' ')).join(', '))).toEqual([]);
      expect(errors).toEqual([]);
    });
  }
}

test('the switch moves between the two portfolios from both pages', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.switch a[aria-current="page"]')).toHaveText('Cloud');
  await page.locator('.switch').getByRole('link', { name: 'PM' }).click();
  await expect(page).toHaveURL(/\/pm\/$/);
  await expect(page.locator('h1')).toContainText('Product management');
  await expect(page.locator('.switch a[aria-current="page"]')).toHaveText('PM');
  await page.locator('.switch').getByRole('link', { name: 'Cloud' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('h1')).toContainText('Cloud, DevOps and SRE');
});

// /PM/ cannot be tested here: this Mac's disk ignores letter case, GitHub Pages does not.
test('/cloud/ forwards to the cloud page', async ({ page }) => {
  await page.goto('/cloud/');
  await expect(page).toHaveURL(/\/$/);
});

test('PM page: three projects open one at a time and the mobile layout holds', async ({ page }) => {
  await page.goto('/pm/');
  await expect(page.locator('.project')).toHaveCount(3);
  await page.locator('#p1 .project-toggle').click();
  await page.locator('#p3 .project-toggle').click();
  await expect(page.locator('#p1 .project-toggle')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#p3 .project-panel')).toBeVisible();
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test('the cloud page opens its diagrams', async ({ page }) => {
  await page.goto('/');
  await page.locator('#p2 .project-toggle').click();
  await page.locator('#p2 [data-diagram]').click();
  await expect(page.locator('#diagram-stage svg')).toBeVisible();
});
