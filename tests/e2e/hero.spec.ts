import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test, type Page } from '@playwright/test';

const URL = pathToFileURL(resolve('dist/index.html')).href;
const ROOMS = ['w1-hal', 'w1-zuig', 'w1-siroop', 'w1-race'];
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.snoepfabriek).profiles[0]);

/** Opens the map as a player from before the editor kept track of new parts. */
async function openMap(page: Page, extra = {}): Promise<void> {
  await page.addInitScript((profile) => {
    localStorage.snoepfabriek ??= JSON.stringify({ profiles: [profile] });
    const now = performance.now.bind(performance), frame = window.requestAnimationFrame.bind(window);
    performance.now = () => now() * 6;
    window.requestAnimationFrame = (f) => frame(() => f(performance.now()));
  }, { id: 'test', name: 'Testje', stages: Object.fromEntries(ROOMS.map((r) => [r, { stars: 1, accuracy: 0.8, plays: 1 }])), ...extra });
  await page.goto(URL);
  await page.locator('.player', { hasText: 'Testje' }).click();
}

test('the base character can be changed from the map with the keyboard only', async ({ page }) => {
  await openMap(page);
  await expect(page.locator('.who .new-mark')).toBeVisible();
  await page.getByRole('button', { name: 'Mijn held' }).focus();
  await page.keyboard.press('Enter');
  const option = (id: string) => page.locator(`[data-id="${id}"]`);
  await expect(option('shape-winegum')).toBeFocused();
  await expect(page.locator('.option .new-mark')).toHaveCount(2);
  await expect(page.getByRole('status')).toContainText('cupcake, bril');
  await expect(page.getByRole('button', { name: 'Klaar' })).toBeInViewport({ ratio: 1 });

  // Down to the second row, and along to a locked one, which says how to earn it.
  await page.keyboard.press('ArrowDown');
  await expect(option('shape-panda')).toBeFocused();
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
  await expect(option('shape-octopus')).toBeFocused();
  await expect(page.getByRole('status')).toContainText('snoepniveau 3');
  await page.keyboard.press('Enter');
  await expect(option('shape-winegum')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await expect(option('shape-cupcake')).toHaveAttribute('aria-pressed', 'true');
  await expect(option('shape-cupcake')).toBeFocused();

  // Every group is one stop for the Tab key.
  for (let i = 0; i < 5; i++) await page.keyboard.press('Tab');
  await expect(option('extra-geen')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await page.getByRole('button', { name: 'Klaar' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.who .new-mark')).toHaveCount(0);
  expect((await saved(page)).character).toMatchObject({ shape: 'cupcake', extra: 'bril' });

  await page.getByRole('button', { name: 'Mijn held' }).click();
  await expect(page.locator('.option .new-mark')).toHaveCount(0);
});

test('looking without saving clears the marks but keeps the hero', async ({ page }) => {
  await openMap(page, { sweets: 1000, achievements: ['kart'] });
  await page.getByRole('button', { name: 'Mijn held' }).click();
  await expect(page.locator('.option .new-mark')).toHaveCount(6);
  await page.locator('[data-id="hat-ijsje"]').hover();
  await expect(page.getByRole('status')).toContainText('IJsje: krijg je bij de prijs');
  await page.locator('[data-id="shape-eenhoorn"]').click();
  await page.getByRole('button', { name: 'Terug' }).click();
  await expect(page.locator('.who .new-mark')).toHaveCount(0);
  // No reload here: Chrome writes the storage of a file page late, so a quick reload can lose it.
  const player = await saved(page);
  expect(player.seen).toContain('shape-eenhoorn');
  expect(player.character?.shape).toBe('winegum');
});

test('a new level announces a new character, and the result leads to it', async ({ page }) => {
  await openMap(page, { sweets: 290 });
  await page.locator('.node').first().click();
  while (!await page.locator('.result').count()) {
    const key = await page.evaluate(() => document.querySelector('main')!.dataset.expect);
    if (key) await page.keyboard.press(key);
    await page.waitForTimeout(25);
  }
  await expect(page.locator('.finds')).toContainText('octopus');
  await expect(page.locator('.finds')).toContainText('snoepniveau 3');
  await page.getByRole('button', { name: 'Mijn held' }).click();
  await page.locator('[data-id="shape-octopus"]').click();
  await page.getByRole('button', { name: 'Klaar' }).click();
  await expect(page.locator('.map')).toBeVisible();
  expect((await saved(page)).character.shape).toBe('octopus');
});
