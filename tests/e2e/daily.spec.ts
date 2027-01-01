import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

/** The Bezorgronde: a day of parcels, from the map to the evening. */
// From a web address, as it is published: after a reload, a file sometimes finds its storage empty in this browser.
const URL = 'http://snoepfabriek.test/';
const ROOMS = ['w1-hal', 'w1-zuig', 'w1-siroop', 'w1-race', 'w1-deur', 'w1-baas', 'w2-lelies', 'w2-koor', 'w2-bellen', 'w2-brouw', 'w2-lantaarn', 'w2-reiger', 'w2-baas'];
const STEADY = Object.fromEntries([...'asdfghjklenir'].map((c) => [c, '1'.repeat(20)]));

/** `later` in the browser's storage moves the calendar that many days ahead. */
async function open(page: Page, extra = {}, rooms = ROOMS): Promise<void> {
  page.on('pageerror', (e) => { throw e; });
  await page.route(URL, (route) => route.fulfill({ contentType: 'text/html', body: readFileSync('dist/index.html', 'utf8') }));
  await page.addInitScript((profile) => {
    localStorage.snoepfabriek ??= JSON.stringify({ profiles: [profile] });
    const now = performance.now.bind(performance), frame = window.requestAnimationFrame.bind(window);
    performance.now = () => now() * 6;
    window.requestAnimationFrame = (f) => frame(() => f(performance.now()));
    const Real = Date;
    window.Date = class extends Real {
      constructor(...args: unknown[]) { if (args.length) super(...args as [number]); else super(Real.now() + Number(localStorage.later ?? 0) * 864e5); }
    } as DateConstructor;
  }, { id: 'test', name: 'Testje', stages: Object.fromEntries(rooms.map((r) => [r, { stars: 1, accuracy: 0.8, plays: 1 }])), ...extra });
  await start(page);
}
async function start(page: Page): Promise<void> {
  if (page.url() === URL) await page.reload(); else await page.goto(URL);
  await page.locator('.player', { hasText: 'Testje' }).click();
}
const village = (page: Page) => page.getByRole('button', { name: 'Bezorgronde' });
const daily = (page: Page) => page.evaluate(() => JSON.parse(localStorage.snoepfabriek).profiles[0].daily);
/** Plays one order with the keyboard, until the day is back. */
async function order(page: Page, button: string): Promise<void> {
  await page.getByRole('button', { name: button }).click({ timeout: 15_000 });
  await page.locator('.play').waitFor();
  while (await page.locator('.play').count()) {
    const key = await page.locator('main').getAttribute('data-expect');
    if (key) await page.keyboard.press(key);
    await page.waitForTimeout(25);
  }
}

test('opens after world 2', async ({ page }) => {
  await open(page, {}, ROOMS.slice(0, -1));
  await expect(page.locator('.map')).toBeVisible();
  await expect(village(page)).toHaveCount(0);
});

test('a full day, with a reload halfway, and a new round tomorrow', async ({ page }) => {
  test.setTimeout(150_000);
  await open(page, { attempts: STEADY });
  await expect(village(page)).toHaveClass(/calls/);
  await village(page).click();
  await expect(page.locator('.offer')).toHaveCount(2);
  const name = (await page.locator('.offer strong').first().textContent())!;
  await page.locator('.offer').first().click();
  await order(page, 'Begin maar!');
  await expect(page.locator('.parcels .done')).toHaveCount(1);
  // Hands off the keys first.
  await expect(page.getByRole('button', { name: 'Volgende pakje' })).toBeDisabled();

  await start(page);
  await village(page).click();
  await expect(page.locator('.parcels .done')).toHaveCount(1);
  await expect(page.locator('.says strong')).toHaveText(name);
  await order(page, 'Volgende pakje');
  await expect(page.locator('.parcels .done')).toHaveCount(2);
  await order(page, 'Volgende pakje');

  await expect(page.locator('.idea')).toHaveCount(3);
  await page.locator('.idea').nth(1).click();
  await expect(page.getByRole('heading', { name: 'De lichtjes gaan aan' })).toBeVisible();
  const saved = await daily(page);
  expect(saved.today.stars).toEqual([3, 3, 3]);
  expect(saved.races).toHaveLength(1);
  expect(Object.values(saved.village)).toHaveLength(1);
  // How fast somebody is stays in the save; the play data only has what every game has.
  const records = await page.evaluate(() => JSON.parse(localStorage['snoepfabriek-speeldata']));
  expect(records.map((r: { stage: string }) => r.stage).slice(1)).toEqual(['ronde-rit', 'ronde-race']);
  await page.getByRole('button', { name: 'Klaar voor vandaag' }).click();
  await expect(page.locator('.home')).toBeVisible();

  await start(page);
  await expect(village(page)).not.toHaveClass(/calls/);
  await village(page).click();
  await expect(page.getByRole('heading', { name: 'De lichtjes gaan aan' })).toBeVisible();

  await page.evaluate(() => { localStorage.later = 1; });
  await start(page);
  await expect(village(page)).toHaveClass(/calls/);
  await village(page).click();
  await expect(page.locator('.offer')).toHaveCount(2);
  await page.getByRole('button', { name: 'Het dorp' }).click();
  await expect(page.locator('.village li', { hasText: name })).toBeVisible();
});

test('without a clock there is nobody to race against, and a wrong key does not move the kart', async ({ page }) => {
  const day = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; });
  const races = [1, 2, 3].map((n) => ({ day: `2026-7-${n}`, speed: 80, right: 97 }));
  await open(page, { attempts: STEADY, timed: false, daily: { today: { day, offers: [{ customer: 'mol', game: 'koor' }], customer: 'mol', stars: [3, 3] }, races } });
  await village(page).click();
  await expect(page.locator('.ghosts')).toHaveCount(0);
  await page.getByRole('button', { name: 'Volgende pakje' }).click();
  await expect(page.locator('.ride .ghost')).toHaveCount(0);
  const key = (await page.locator('main').getAttribute('data-expect'))!;
  await page.keyboard.press(key === 'g' ? 'h' : 'g');
  await page.keyboard.press('Space');
  await expect(page.locator('main')).toHaveAttribute('data-expect', key);
  await expect(page.locator('.ride .typed')).toHaveText('');
  await page.keyboard.press(key);
  await expect(page.locator('.ride .typed')).toHaveText(key);
});

test('with a clock the earlier self drives along, unless the player rides alone', async ({ page }) => {
  const day = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; });
  const races = [1, 2, 3].map((n) => ({ day: `2026-7-${n}`, speed: 80, right: 97 }));
  await open(page, { attempts: STEADY, daily: { today: { day, offers: [{ customer: 'mol', game: 'koor' }], customer: 'mol', stars: [3, 3] }, races } });
  await village(page).click();
  await page.getByText('Rustige ik').click();
  await page.getByRole('button', { name: 'Volgende pakje' }).click();
  await expect(page.locator('.ride .ghost-name')).toHaveText('Rustige ik');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Naar de kaart' }).click();
  await village(page).click();
  await page.getByText('Alleen').click();
  await page.getByRole('button', { name: 'Volgende pakje' }).click();
  await expect(page.locator('.ride')).toBeVisible();
  await expect(page.locator('.ride .ghost')).toHaveCount(0);
});
