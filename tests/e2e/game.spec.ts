import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test as base, type Page } from '@playwright/test';

/** Plays the built dist/index.html, the same file that is published. */
const URL = pathToFileURL(resolve('dist/index.html')).href;
const ROOMS = ['w1-hal', 'w1-zuig', 'w1-siroop', 'w1-race', 'w1-deur', 'w1-baas',
  'w2-lelies', 'w2-koor', 'w2-bellen', 'w2-brouw', 'w2-lantaarn', 'w2-reiger', 'w2-baas'];
const CLUES = ['spoor', 'spiegel', 'peddel', 'letters'];
/** Game clock speed-up. Frames are capped at 0.1 s, so more than 6 gains nothing. */
const FAST = 6;

const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await use(page);
    expect(errors).toEqual([]);
  },
});

/** Opens the map as a player who has finished the first `done` rooms. */
async function openMap(page: Page, done: number, extra = {}): Promise<void> {
  await page.addInitScript(([profile, fast]) => {
    localStorage.snoepfabriek ??= JSON.stringify({ profiles: [profile] });
    const now = performance.now.bind(performance);
    performance.now = () => now() * fast;
    const frame = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => frame(() => f(performance.now()));
  }, [{
    id: 'test', name: 'Testje', clues: CLUES.slice(0, done),
    ...extra,
    stages: Object.fromEntries(ROOMS.slice(0, done).map((r) => [r, { stars: 1, accuracy: 0.8, plays: 1 }])),
  }, FAST] as const);
  await page.goto(URL);
  await page.locator('.player', { hasText: 'Testje' }).click();
}

/** Goes through story and practice, and types what the game asks, until the result shows. */
async function play(page: Page): Promise<void> {
  for (;;) {
    const now = await page.evaluate(() => {
      const main = document.querySelector('main')!;
      return { screen: main.className, key: main.dataset.expect, big: document.querySelector('.bigkey')?.textContent };
    });
    if (now.screen.includes('result')) return;
    if (now.screen.includes('story')) await page.keyboard.press('Space');
    else if (now.screen.includes('practise')) await page.keyboard.press(now.big!.toLowerCase());
    else if (now.key) await page.keyboard.press(now.key);
    await page.waitForTimeout(25);
  }
}

for (const [i, room] of ROOMS.entries()) {
  if (room === 'w1-deur' || room === 'w2-reiger') continue;
  test(`${room} can be won`, async ({ page }) => {
    await openMap(page, i);
    await page.locator('.node.here').click();
    await play(page);
    await expect(page.locator('.stars .on')).toHaveCount(3);
    await page.getByRole('button', { name: 'Naar de kaart' }).click();
    if (room === 'w1-baas') await page.getByRole('button', { name: 'De Donkere Fabriek' }).click();
    await expect(page.locator('.node').nth(i < 6 ? i : i - 6)).toHaveClass(/done/);
  });
}

test('the animal riddle is solved by sending away who does not fit', async ({ page }) => {
  await openMap(page, 11);
  await page.locator('.node.here').click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  await page.keyboard.type('eend');
  await expect(page.locator('.say')).toContainText('Ik heb wél veren!');
  await page.keyboard.type('sla');
  await expect(page.locator('.suspect.now')).toHaveCount(2);
  await page.keyboard.type('k');
  for (const animal of ['egel', 'slang', 'hagedis', 'kikker', 'eend', 'gans']) await page.keyboard.type(animal);
  await page.keyboard.type('reiger');
  await play(page);
  await expect(page.locator('.stars .on')).toHaveCount(3);
});

for (const [game, done] of [['splash', 6], ['hap', 6], ['kart', 6], ['boss', 13], ['bellen', 13]] as const) {
  test(`${game} can be played without a clock`, async ({ page }) => {
    await openMap(page, done, { timed: false });
    await page.getByRole('button', { name: 'Speelhal' }).click();
    await page.locator(`.cabinet.${game}`).click();
    // Nothing happens while the player thinks.
    await page.waitForTimeout(400);
    const before = await page.locator('.field').innerHTML();
    await page.waitForTimeout(1500);
    expect((await page.locator('.field').innerHTML()).length).toBe(before.length);
    await play(page);
    await expect(page.locator('.stars .on')).toHaveCount(3);
  });
}

for (const [game, done] of [['sprong', 6], ['koor', 6], ['lantaarn', 6], ['brouw', 13]] as const) {
  test(`${game} can be played freely`, async ({ page }) => {
    await openMap(page, done);
    await page.getByRole('button', { name: 'Speelhal' }).click();
    await page.locator(`.cabinet.${game}`).click();
    await play(page);
    await expect(page.locator('.stars .on')).toHaveCount(3);
  });
}

test('a home-made lemonade is kept in the book', async ({ page }) => {
  await openMap(page, 13, { brews: [{ name: 'gekke kikker', parts: ['kaas', 'ijs'] }] });
  await page.getByRole('button', { name: 'Speurdersboek' }).click();
  await expect(page.locator('.bottles')).toContainText('gekke kikker');
});

test('the riddle door helps after every guess until it opens', async ({ page }) => {
  await openMap(page, 4);
  await page.locator('.node.here').click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  await page.keyboard.type('klaas');
  await expect(page.locator('.guess .right')).toHaveCount(2);
  await expect(page.locator('.guess .moved')).toHaveCount(1);
  const hints = new Set([await page.locator('.hint').textContent()]);
  for (let i = 0; i < 4; i++) {
    await expect(page.locator('.slot').last()).not.toHaveText('S');
    await page.keyboard.type('fffff');
    await expect(page.locator('.slots.shake')).toHaveCount(0);
    hints.add(await page.locator('.hint').textContent());
  }
  expect(hints.size).toBeGreaterThanOrEqual(3);
  await expect(page.locator('.slot.ghost').first()).toHaveText('K');
  await page.keyboard.type('kajak');
  await play(page);
  await expect(page.locator('.stars')).toBeVisible();
});

test('losing opens a secret passage, and later a movement break', async ({ page }) => {
  await openMap(page, 0);
  await page.locator('.node.here').click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  for (let round = 1; round <= 4; round++) {
    await expect(page.getByRole('heading', { name: 'Bijna!' })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('button', { name: 'Geheime gang' })).toHaveCount(round < 2 ? 0 : 1);
    if (round < 4) await page.getByRole('button', { name: 'Nog een keer' }).click();
  }
  await page.getByRole('button', { name: 'Geheime gang' }).click();
  await page.getByRole('button', { name: 'Doe mee' }).click();
  await expect(page.locator('[data-move]')).toBeVisible();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  await expect(page.locator('.scene')).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.snoepfabriek).profiles[0]);
  expect(saved.stages['w1-hal'].stars).toBe(0);
  expect(saved.clues).toEqual(['spoor']);
});

test('free play works for a game that was found, and keeps the streak', async ({ page }) => {
  await openMap(page, 2);
  await page.getByRole('button', { name: 'Speelhal' }).click();
  await expect(page.locator('.cabinet:disabled')).toHaveCount(8);
  await page.locator('.cabinet.hap').click();
  await play(page);
  await expect(page.locator('.stars .on')).toHaveCount(3);
  await expect(page.locator('.streak-line').first()).toContainText('Dag 1');
  await page.getByRole('button', { name: 'Speelhal' }).click();
  await page.getByRole('button', { name: 'Terug' }).click();
  await page.locator('.streak').click();
  await expect(page.locator('dialog .days .on')).toHaveCount(1);
});

test('a new hero is saved and can move to another computer', async ({ page, browser }) => {
  await page.goto(URL);
  await page.getByRole('button', { name: 'Nieuwe speler' }).click();
  await page.getByRole('button', { name: 'Verras me' }).click();
  await page.getByRole('button', { name: 'Start het avontuur' }).click();
  await expect(page.getByRole('alert')).not.toBeEmpty();
  await page.getByLabel('Naam').fill('Testje');
  await page.getByRole('button', { name: 'Start het avontuur' }).click();
  await page.getByRole('button', { name: 'Instellingen' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Speler opslaan als bestand' }).click();
  const file = await (await download).path();
  await page.reload();
  await expect(page.locator('.player', { hasText: 'Testje' })).toBeVisible();

  const other = await (await browser.newContext()).newPage();
  await other.goto(URL);
  await other.locator('input[type=file]').setInputFiles(file);
  await expect(other.locator('.player', { hasText: 'Testje' })).toBeVisible();
});

test('play data can be downloaded without names, and goes with the player', async ({ page }) => {
  await openMap(page, 1);
  await page.locator('.node').first().click();
  await play(page);
  await page.getByRole('button', { name: 'Geweldig' }).click();
  await page.getByRole('button', { name: 'Naar de kaart' }).click();
  await page.getByRole('button', { name: 'Instellingen' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Speelgegevens downloaden' }).click();
  const text = await readFile(await (await download).path(), 'utf8');
  expect(text).not.toContain('Testje');
  expect(JSON.parse(text).records).toMatchObject([
    { player: 'speler-1', kind: 'game', stage: 'w1-hal', outcome: 'won', fun: 3 },
  ]);
  await page.getByRole('button', { name: 'Speler verwijderen' }).click();
  await page.getByRole('button', { name: 'Speler verwijderen' }).click();
  expect(await page.evaluate(() => localStorage['snoepfabriek-speeldata'])).toBe('[]');
});
