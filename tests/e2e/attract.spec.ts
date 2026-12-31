import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test as base, type Page } from '@playwright/test';

/** The opening screen: a demo that plays by itself until somebody types. */
const URL = pathToFileURL(resolve('dist/index.html')).href;
const GAMES = ['splash', 'kart', 'sprong', 'hap', 'boss'];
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

const names = (n: number) => Array.from({ length: n }, (_, i) => `Testje ${i + 1}`);

/** Opens the game; `players` were saved before, the last one most recently. */
async function open(page: Page, players: string[] = [], fast = FAST): Promise<void> {
  await page.addInitScript(([list, speed]) => {
    if (list.length) localStorage.snoepfabriek ??= JSON.stringify({ sound: true, profiles: list.map((name, i) => ({ id: name, name, updatedAt: new Date(1e12 + i * 1e6).toISOString() })) });
    const now = performance.now.bind(performance), frame = window.requestAnimationFrame.bind(window);
    performance.now = () => now() * speed;
    window.requestAnimationFrame = (f) => frame(() => f(performance.now()));
    // Counts how often sound was asked for.
    const Real = window.AudioContext;
    Object.assign(window, { sounds: 0 });
    window.AudioContext = class extends Real { constructor() { super(); (window as unknown as { sounds: number }).sounds++; } };
  }, [players, fast] as const);
  await page.goto(URL);
}

const shell = (page: Page) => page.locator('.attract');
const showing = (page: Page, game: string, by: string) => expect(shell(page).and(page.locator(`[data-demo="${game}"][data-by="${by}"]`))).toBeVisible({ timeout: 40_000 });
const sounds = (page: Page) => page.evaluate(() => (window as unknown as { sounds: number }).sounds);
const saved = (page: Page) => page.evaluate(() => JSON.stringify({ ...localStorage }));

/** Joins in with the key the game waits for, pressed in the page itself because the robot is quick. */
const join = (page: Page) => page.evaluate(() => new Promise<void>((done) => {
  const look = () => {
    const key = document.querySelector<HTMLElement>('.play')?.dataset.expect;
    if (!key) return void setTimeout(look, 5);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    done();
  };
  look();
}));

async function playToEnd(page: Page): Promise<void> {
  for (;;) {
    const now = await page.evaluate(() => ({ end: !!document.querySelector('.demo-end'), key: document.querySelector<HTMLElement>('.play')?.dataset.expect }));
    if (now.end) return;
    if (now.key) await page.keyboard.press(now.key);
    await page.waitForTimeout(25);
  }
}

test('the demo plays at once, silently, goes through all games and starts again', async ({ page }) => {
  await open(page);
  for (const game of [...GAMES, 'splash']) {
    await showing(page, game, 'robot');
    await expect(page.locator('.demo-invite')).toHaveText('Druk op een letter en speel mee!');
    await expect(page.locator('.keyboard')).toBeVisible();
    await expect(page.locator('.demo-say p')).not.toBeEmpty();
    const text = await page.locator('.demo-say p').textContent();
    expect(text!.length).toBeLessThanOrEqual(70);
    // The next caption comes too.
    await expect(page.locator('.demo-say p')).not.toHaveText(text!, { timeout: 15_000 });
  }
  expect(await sounds(page)).toBe(0);
  expect(await saved(page)).toBe('{}');
});

for (const game of GAMES) {
  test(`somebody takes over ${game}, plays on in the same game and leaves no trace`, async ({ page }) => {
    await open(page, ['Testje']);
    const before = await saved(page);
    await showing(page, game, 'robot');
    await page.waitForTimeout(700);
    await join(page);
    await showing(page, game, 'you');
    await expect(page.locator('.demo-say p')).toHaveText('Nu ben jij!');
    await expect(page.locator('.play')).toBeVisible();
    await expect(page.locator('.player', { hasText: 'Testje' })).toBeVisible();
    expect(await sounds(page)).toBe(1);
    // The robot has stopped: nothing is typed any more.
    const typed = () => page.locator('.field .typed:not(.sucked *)').allTextContents();
    const now = await typed();
    await page.waitForTimeout(400);
    expect((await typed()).slice(0, now.length)).toEqual(now);
    await playToEnd(page);
    await expect(page.getByRole('heading', { name: 'Goed gedaan!' })).toBeVisible();
    expect(await saved(page)).toBe(before);

    await page.getByRole('button', { name: 'Nog een spel' }).click();
    await showing(page, GAMES[(GAMES.indexOf(game) + 1) % GAMES.length]!, 'you');
    await page.getByRole('button', { name: 'Beginscherm' }).click();
    await expect(page.locator('.home')).toBeVisible();
    // Leaving the page must not write anything either.
    await page.reload();
    expect(await saved(page)).toBe(before);
  });
}

test('the key that takes over is a hit or nothing, never a mistake', async ({ page }) => {
  // Normal speed, so that the wrong key can be compared with the one that is asked for.
  await open(page, [], 1);
  await page.waitForTimeout(3000);
  const before = await page.evaluate(() => {
    const wanted = document.querySelector<HTMLElement>('.play')!.dataset.expect!;
    const key = [...'asdfjkl'].find((c) => c !== wanted)!;
    const typed = document.querySelector('.field')!.textContent;
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    return { wanted, typed, key };
  });
  await showing(page, 'splash', 'you');
  await expect(page.locator('.play')).toHaveAttribute('data-expect', before.wanted);
  await expect(page.locator('.key.wrong')).toHaveCount(0);
  expect(await page.locator('.field').textContent()).toBe(before.typed);
});

test('the space bar takes over, other keys and the mouse do not', async ({ page }) => {
  await open(page);
  for (const key of ['Shift', 'ArrowRight', 'Enter', '5', 'Backspace']) await page.keyboard.press(key);
  await page.locator('.field').click();
  await expect(shell(page)).toHaveAttribute('data-by', 'robot');
  await page.keyboard.press('Space');
  await expect(shell(page)).toHaveAttribute('data-by', 'you');
});

test('who stops typing gets the demo back, also on the end screen', async ({ page }) => {
  await open(page);
  await join(page);
  await showing(page, 'splash', 'you');
  await showing(page, 'kart', 'robot');
  await join(page);
  await playToEnd(page);
  await showing(page, 'sprong', 'robot');
});

test('players are next to the demo, by mouse and by keyboard', async ({ page }) => {
  await open(page, names(8));
  await expect(page.locator('.attract-side .player')).toHaveCount(6);
  await expect(page.locator('.attract-side .player').first()).toContainText('Testje 8');
  await page.keyboard.press('Tab');
  await expect(page.locator('.player', { hasText: 'Testje 8' })).toBeFocused();
  // The focus survives the change to the next game, and space presses the button instead of taking over.
  await showing(page, 'kart', 'robot');
  await expect(page.locator('.player', { hasText: 'Testje 8' })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.locator('.node').first()).toBeVisible();
  await page.getByRole('button', { name: 'Andere speler' }).click();
  await expect(page.locator('.home .player')).toHaveCount(9);
  await page.getByRole('button', { name: 'Probeer de demo' }).click();
  await showing(page, 'splash', 'robot');
  await page.getByRole('button', { name: 'Alle spelers (8)' }).click();
  await expect(page.getByRole('button', { name: 'Speler inladen' })).toBeVisible();
  // The home screen stays calm.
  await page.waitForTimeout(1500);
  await expect(page.locator('.home')).toBeVisible();
});

test('a letter takes over even when a button has the focus, and then space plays', async ({ page }) => {
  await open(page, ['Testje']);
  await page.keyboard.press('Tab');
  await page.keyboard.press('f');
  await page.keyboard.press('Space');
  await expect(shell(page)).toHaveAttribute('data-by', 'you');
});

test('Escape goes to the home screen, before and after taking over and at the end', async ({ page }) => {
  await open(page);
  for (const stage of ['robot', 'you', 'end']) {
    if (stage !== 'robot') await join(page);
    if (stage === 'end') await playToEnd(page);
    await page.keyboard.press('Escape');
    await expect(page.locator('.home')).toBeVisible();
    await page.getByRole('button', { name: 'Probeer de demo' }).click();
    await showing(page, 'splash', 'robot');
  }
});

test('a new hero can be made from the demo and from its end screen', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Nieuwe speler' }).click();
  await expect(page.getByLabel('Naam')).toBeFocused();
  await page.getByRole('button', { name: 'Terug' }).click();
  await page.getByRole('button', { name: 'Probeer de demo' }).click();
  await join(page);
  await playToEnd(page);
  await page.getByRole('button', { name: 'Maak je eigen held' }).click();
  await expect(page.getByLabel('Naam')).toBeFocused();
});

test('the sound setting is respected after taking over', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { localStorage.snoepfabriek = JSON.stringify({ sound: false, profiles: [] }); });
  await page.reload();
  await join(page);
  await expect(shell(page)).toHaveAttribute('data-by', 'you');
  expect(await sounds(page)).toBe(0);
});

test('nothing sticks out sideways on a narrow window', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1000 });
  await open(page, names(8));
  await showing(page, 'splash', 'robot');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await expect(page.locator('.attract-side .player')).toHaveCount(6);
});
