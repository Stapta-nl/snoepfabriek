import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test as base, type Page } from '@playwright/test';

const URL = pathToFileURL(resolve('dist/index.html')).href;
const NAMES = { a: 'Testje', b: 'Proefje' };
/** Set SHOTS to a folder to keep pictures. */
const shot = async (page: Page, name: string) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true }); };

const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await use(page);
    expect(errors).toEqual([]);
  },
});

/** Invented rounds: `days` playing days, with more letters as time goes on. */
function rounds(player: string, days: number): object[] {
  const stages = ['w1-hal', 'arcade-kart', 'w1-zuig', 'w1-deur', 'w2-lelies', 'w2-koor', 'w2-bellen', 'w3-trein', 'arcade-kart'];
  return Array.from({ length: days }, (_, d) => Array.from({ length: 1 + (d % 4) }, (_, i) => ({
    player, at: new Date(Date.now() - (days - 1 - d) * 1.5 * 86_400_000).toISOString(), version: 'test', stage: stages[(d + i * 2) % stages.length], kind: 'game',
    outcome: i === 2 ? 'quit' : 'won', seconds: 100 + ((d * 47 + i * 31) % 160), tempo: 'auto', keyboardShown: true, reaction: { f: 700 }, bestCombo: 9, detail: {}, ...(i % 2 ? {} : { fun: 1 + ((d + 2) % 3) }),
    keys: Object.fromEntries([...'fjdkslaenirghtuowm'.slice(0, 4 + d)].map((ch, n) => [ch, { hits: 9 + ((n * 5 + d) % 7), misses: n % 5 === 4 ? 3 : (n + d + i) % 3 === 0 ? 1 : 0 }])),
    mixups: { 's>d': 2, 'l>k': 1, 'e>i': 1 },
  }))).flat();
}

async function open(page: Page, records: unknown, players: (keyof typeof NAMES)[] = ['a']): Promise<void> {
  await page.addInitScript(([profiles, data]) => {
    localStorage.snoepfabriek ??= JSON.stringify({ profiles });
    localStorage['snoepfabriek-speeldata'] ??= JSON.stringify(data);
  }, [players.map((id) => ({ id, name: NAMES[id] })), records] as const);
  await page.goto(URL);
  await page.locator('.player', { hasText: NAMES.a }).click();
  await page.getByRole('button', { name: 'Instellingen' }).click();
  await page.getByRole('button', { name: 'Speelgegevens bekijken' }).click();
  await expect(page.getByRole('heading', { name: 'Voor ouders' })).toBeVisible();
}

const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const downloadButton = (page: Page) => page.getByRole('button', { name: 'Speelgegevens downloaden' });
async function downloaded(page: Page): Promise<string> {
  const download = page.waitForEvent('download');
  await downloadButton(page).click();
  return readFile(await (await download).path(), 'utf8');
}

test('a parent sees the play data first, and the file is exactly what was shown', async ({ page }) => {
  await open(page, rounds('a', 13));
  await expect(page.locator('.facts')).toHaveCount(4);
  await expect(page.getByText('Voorbeeld', { exact: true })).toHaveCount(0);
  await expect(downloadButton(page)).toBeInViewport();
  await shot(page, 'rich');
  await page.locator('.facts summary').first().click();
  await expect(page.locator('.facts table').first().getByRole('row')).toHaveCount(15);
  await page.getByText('Bekijk het hele bestand').click();
  await expect(page.locator('pre')).toContainText('speler-1');
  const shown = await page.locator('pre').textContent();
  expect(await downloaded(page)).toBe(shown);
  expect(shown).not.toContain('Testje');
  await page.keyboard.press('Escape');
  await expect(page.locator('main.map')).toBeVisible();
});

test('with two players, one is shown at a time under the number in the file', async ({ page }) => {
  await open(page, [...rounds('b', 5), ...rounds('a', 9)], ['a', 'b']);
  await expect(page.locator('.file')).toContainText('Proefje heet in het bestand “speler-1”');
  await expect(page.locator('.file')).toContainText('Testje heet in het bestand “speler-2”');
  await expect(page.locator('.totals')).toContainText('9 dagen gespeeld');
  await page.getByRole('radio', { name: 'Testje' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Proefje' })).toBeChecked();
  await expect(page.locator('.totals')).toContainText('5 dagen gespeeld');
  await shot(page, 'two-players');
  const text = await downloaded(page);
  expect(text).not.toMatch(/Testje|Proefje/);
  expect(JSON.parse(text).records[0].player).toBe('speler-1');
});

test('one short round leads to no conclusions', async ({ page }) => {
  await open(page, [{ ...rounds('a', 1)[0], keys: { f: { hits: 4, misses: 1 } }, mixups: { 'f>d': 1 } }]);
  await expect(page.locator('.totals')).toContainText('1 dag gespeeld');
  await expect(page.locator('.facts').nth(1)).toContainText('Na een paar speeldagen');
  await expect(page.locator('.facts').nth(2)).toContainText('nog te weinig getypt');
  await expect(page.locator('.band0, .band1, .band2').filter({ hasText: /./ })).toHaveCount(0);
  await shot(page, 'little');
});

test('without play data there is a labelled example and nothing to download', async ({ page }) => {
  await open(page, []);
  await expect(page.getByText('Voorbeeld', { exact: true })).toHaveCount(5);
  await expect(page.locator('.example-note')).toContainText('verzonnen');
  await expect(downloadButton(page)).toBeDisabled();
  await shot(page, 'none');
  expect(await page.evaluate(() => localStorage['snoepfabriek-speeldata'])).toBe('[]');
});

test('damaged records and removed players do not break the screen', async ({ page }) => {
  await open(page, [null, 5, 'x', { player: 7 }, { player: 'a' }, { player: 'a', at: 'x', kind: 'game', keys: null }, { ...rounds('a', 1)[0], keys: { f: null }, mixups: 3, seconds: null }, ...rounds('gone', 3)]);
  await expect(page.locator('.totals')).toContainText('1 dag gespeeld');
  await page.getByText('Verwijderde speler (speler-2)').click();
  await expect(page.locator('.totals')).toContainText('3 dagen gespeeld');
  expect(JSON.parse(await downloaded(page)).records.at(-1).player).toBe('speler-2');
});

test('the overview fits a narrow window', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page, [...rounds('a', 13), ...rounds('b', 2)], ['a', 'b']);
  expect(await fits(page)).toBe(true);
  await shot(page, 'narrow');
});
