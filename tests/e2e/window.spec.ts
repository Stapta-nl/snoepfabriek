import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test, type Page } from '@playwright/test';

const URL = pathToFileURL(resolve('dist/index.html')).href;

/** A player at the start of room 2, so that no story comes first when room 1 is opened. */
async function open(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.snoepfabriek ??= JSON.stringify({ profiles: [{ id: 'test', name: 'Testje', stages: { 'w1-hal': { stars: 1, accuracy: 0.8, plays: 1 } } }] });
  });
  await page.goto(URL);
}

/** How far the page sticks out of the window, and how much of the height the screen fills. */
const room = (page: Page) => page.evaluate(() => {
  const { scrollWidth, scrollHeight } = document.documentElement;
  return { right: scrollWidth - innerWidth, below: scrollHeight - innerHeight, filled: Math.round(document.querySelector('.screen')!.getBoundingClientRect().height / innerHeight * 10) / 10 };
});
const FITS = { right: 0, below: 0, filled: 1 };

for (const [width, height] of [[1024, 600], [1280, 600], [1366, 650], [1280, 720], [1920, 970], [2560, 1300]] as const) {
  test(`every main screen fits ${width} x ${height} without scrolling`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page);
    expect(await room(page), 'demo').toEqual(FITS);
    await page.getByRole('button', { name: 'Beginscherm' }).click();
    expect(await room(page), 'home').toEqual(FITS);
    await page.getByRole('button', { name: 'Nieuwe speler' }).click();
    expect(await room(page), 'create').toEqual(FITS);
    await page.getByRole('button', { name: 'Terug' }).click();
    await page.locator('.player', { hasText: 'Testje' }).click();
    expect(await room(page), 'map').toEqual(FITS);
    await page.locator('.node').first().click();
    await expect(page.locator('.play')).toBeVisible();
    expect(await room(page), 'game').toEqual(FITS);
    await expect(page.locator('.play .key.space').first()).toBeInViewport({ ratio: 1 });
  });
}

test('the page follows when the window changes', async ({ page }) => {
  await open(page);
  const size = () => page.locator('.demo-invite').evaluate((x) => x.getBoundingClientRect().height);
  const before = await size();
  await page.setViewportSize({ width: 2560, height: 1440 });
  // The button bounces, so its height is the only thing that holds still.
  await expect.poll(size).toBeGreaterThan(before * 1.5);
});

test('full screen on and off; leaving it during a game pauses', async ({ page }) => {
  await open(page);
  const full = () => page.evaluate(() => !!document.fullscreenElement);
  await page.getByRole('button', { name: 'Volledig scherm', exact: true }).click();
  await expect.poll(full).toBe(true);
  await expect(page.getByRole('button', { name: 'Stop volledig scherm' })).toContainText('Stop volledig scherm');

  // It stays on from screen to screen, and the button knows.
  await page.locator('.player', { hasText: 'Testje' }).click();
  await page.getByRole('button', { name: 'Stop volledig scherm' }).click();
  await expect.poll(full).toBe(false);
  await page.locator('.node').first().click();
  const button = page.locator('.play .fullscreen');
  await button.click();
  await expect.poll(full).toBe(true);
  await expect(page.locator('dialog')).toHaveCount(0);

  // The space bar belongs to the game, not to the button that was just clicked.
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  expect(await full()).toBe(true);

  await page.evaluate(() => document.exitFullscreen());
  await expect(page.getByRole('dialog', { name: 'Pauze' })).toBeVisible();
  await expect(button).toHaveAttribute('aria-label', 'Volledig scherm');
});

test('no button where the browser has no full screen', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(document, 'fullscreenEnabled', { get: () => false }));
  await open(page);
  await expect(page.locator('.demo-bar')).toBeVisible();
  await expect(page.locator('.fullscreen')).toHaveCount(0);
});
