import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test as base, type Page } from '@playwright/test';

/** Plays the built dist/index.html, the same file that is published. */
const URL = pathToFileURL(resolve('dist/index.html')).href;
const ROOMS = ['w1-hal', 'w1-zuig', 'w1-siroop', 'w1-race', 'w1-deur', 'w1-baas',
  'w2-lelies', 'w2-koor', 'w2-bellen', 'w2-brouw', 'w2-lantaarn', 'w2-reiger', 'w2-baas',
  'w3-trein', 'w3-regen', 'w3-bonbon', 'w3-mijn', 'w3-theater', 'w3-deur', 'w3-baas',
  'w4-sterren', 'w4-regen', 'w4-pluis', 'w4-bord', 'w4-toren', 'w4-deur', 'w4-baas',
  'w5-doolhof', 'w5-race', 'w5-brouw', 'w5-sluip', 'w5-potjes', 'w5-deur', 'w5-baas',
  'w6-trein', 'w6-bellen', 'w6-trap', 'w6-theater', 'w6-deur', 'w6-baas', 'w6-recept'];
/** Riddles need thinking, so they have their own tests. */
const RIDDLES = ['w1-deur', 'w2-reiger', 'w3-deur', 'w4-deur', 'w5-potjes', 'w5-deur', 'w6-deur'];
const WORLD_NAMES = ['De Donkere Fabriek', 'Het Limonademoeras', 'De Chocoladevulkaan', 'De Suikerspinwolken', 'Het Droplabyrint', 'De Toren van Smaken'];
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
      return { screen: main.className, key: main.dataset.expect, big: document.querySelector<HTMLElement>('.bigkey')?.dataset.key, idea: document.querySelector('.idea .word')?.textContent };
    });
    if (now.screen.includes('result')) return;
    if (now.screen.includes('story')) await page.keyboard.press('Space');
    else if (now.screen.includes('practise')) await page.keyboard.press(now.big!);
    else if (now.key) await page.keyboard.press(now.key);
    // Nothing is asked when you make something up, but there are ideas.
    else if (now.idea) await page.keyboard.press(now.idea[0]!);
    await page.waitForTimeout(25);
  }
}

for (const [i, room] of ROOMS.entries()) {
  if (RIDDLES.includes(room)) continue;
  test(`${room} can be won`, async ({ page }) => {
    await openMap(page, i);
    await page.locator('.node.here').click();
    await play(page);
    await expect(page.locator('.stars .on')).toHaveCount(3);
    await page.getByRole('button', { name: 'Naar de kaart' }).click();
    // After a boss the map shows the next world.
    if (room.endsWith('-baas')) await page.getByRole('button', { name: WORLD_NAMES[Number(room[1]) - 1] }).click();
    await expect(page.locator('.node').nth(i - ROOMS.findIndex((r) => r.startsWith(room.slice(0, 2))))).toHaveClass(/done/);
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

test('the answer of an animal stays, above the animal, when the screen gets another size', async ({ page }) => {
  await openMap(page, 11);
  await page.locator('.node.here').click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  await page.keyboard.type('eend');
  for (const [width, height, small] of [[390, 844, true], [1280, 720, false]] as const) {
    await page.setViewportSize({ width, height });
    await expect(page.locator('.field.small')).toHaveCount(small ? 1 : 0);
    await expect(page.locator('.say')).toContainText('Ik heb wél veren!');
    const [bubble, duck] = await page.evaluate(async () => {
      const both = [document.querySelector('.say')!, [...document.querySelectorAll('.hopper')].find((x) => x.textContent!.includes('eend'))!];
      // The animals glide to their new places first.
      await Promise.all(both.flatMap((x) => x.getAnimations()).map((x) => x.finished));
      return both.map((x) => { const r = x.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; });
    });
    expect(bubble!.left).toBeLessThan(duck!.right);
    expect(bubble!.right).toBeGreaterThan(duck!.left);
    expect(bubble!.top).toBeLessThan(duck!.bottom);
    expect(bubble!.bottom).toBeGreaterThan(duck!.top - 40);
  }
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

for (const room of ['w2-bellen', 'w3-regen', 'w4-regen']) {
  test(`${room} without a clock goes on after the space bar has emptied the screen`, async ({ page }) => {
    const i = ROOMS.indexOf(room);
    await openMap(page, i + 1, { timed: false });
    await page.locator('.node').nth(i - ROOMS.findIndex((r) => r.startsWith(room.slice(0, 2)))).click();
    const ready = page.locator('.ready.show'), screen = page.locator('main.play');
    await expect(screen).toBeVisible();
    while (!(await ready.count())) await page.keyboard.press((await screen.getAttribute('data-expect'))!);
    await page.keyboard.press('Space');
    await expect(screen).toHaveAttribute('data-expect', /./);
    await expect(page.locator('.candy:not(.sucked):not(.freed)')).toHaveCount(3);
    await play(page);
    await expect(page.locator('.stars .on')).toHaveCount(3);
  });
}

test('without a clock, new sweets come when mistakes made the others disappear', async ({ page }) => {
  await openMap(page, 6, { timed: false });
  await page.getByRole('button', { name: 'Speelhal' }).click();
  await page.locator('.cabinet.hap').click();
  // Sixteen mistakes for each of the three sweets, with two hearts to spare.
  for (let i = 0; i < 48; i++) await page.keyboard.press('1');
  await expect(page.locator('.heart.empty')).toHaveCount(3);
  await expect(page.locator('.candy')).toHaveCount(3);
  await play(page);
  await expect(page.locator('.result')).toBeVisible();
});

for (const [game, done] of [['sprong', 6], ['koor', 6], ['lantaarn', 6], ['brouw', 13], ['trein', 20], ['bonbon', 20], ['theater', 20]] as const) {
  test(`${game} can be played freely`, async ({ page }) => {
    await openMap(page, done);
    await page.getByRole('button', { name: 'Speelhal' }).click();
    await page.locator(`.cabinet.${game}`).click();
    await play(page);
    await expect(page.locator('.stars .on')).toHaveCount(3);
  });
}

/** The word on the first closed card with (or without) this picture, or on any closed card. */
const cardWord = (page: Page, face?: string, same = true) => page.evaluate(([f, equal]) => {
  const card = [...document.querySelectorAll('.card:not(.open):not(.found)')].find((c) => f === undefined || (c.querySelector('.card-face')!.innerHTML === f) === equal)!;
  return { word: card.querySelector('.word')!.textContent!, face: card.querySelector('.card-face')!.innerHTML };
}, [face, same] as const);

test('twins are found by typing the words on the cards', async ({ page }) => {
  await openMap(page, 6);
  await page.getByRole('button', { name: 'Speelhal' }).click();
  await page.locator('.cabinet.tweeling').click();
  await expect(page.locator('.card')).toHaveCount(12);
  // Two different pictures stay open until the player has seen enough, and then get new words.
  const first = await cardWord(page);
  await page.keyboard.type(first.word);
  await expect(page.locator('.card.open')).toHaveCount(1);
  const other = await cardWord(page, first.face, false);
  await page.keyboard.type(other.word);
  await expect(page.locator('.card.open')).toHaveCount(2);
  await page.waitForTimeout(500);
  await expect(page.locator('.card.open')).toHaveCount(2);
  await page.keyboard.press('Space');
  await expect(page.locator('.card.open')).toHaveCount(0);
  expect((await cardWord(page, first.face)).word).not.toBe(first.word);
  // A word that was started by accident can be dropped.
  await page.keyboard.press((await cardWord(page)).word[0]!);
  await expect(page.locator('.twins.started')).toHaveCount(1);
  await page.keyboard.press('Backspace');
  await expect(page.locator('.twins.started')).toHaveCount(0);
  for (let pair = 1; pair <= 6; pair++) {
    const one = await cardWord(page);
    await page.keyboard.type(one.word);
    await page.keyboard.type((await cardWord(page, one.face)).word);
    await expect(page.locator('.card.found')).toHaveCount(pair * 2);
  }
  await expect(page.locator('.stars .on')).toHaveCount(3);
});

test('the dragon can be beaten without a clock, sentences and all', async ({ page }) => {
  await openMap(page, 19, { timed: false });
  await page.locator('.node.here').click();
  await play(page);
  await expect(page.locator('.stars .on')).toHaveCount(3);
});

test('the tasting room opens with what the clues have in common', async ({ page }) => {
  await openMap(page, 18, { clues: ['kaartje', 'gezoem', 'bon'] });
  await page.locator('.node.here').click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  await expect(page.locator('.door .clue')).toHaveCount(3);
  await page.keyboard.type('wortel');
  await expect(page.locator('.hint')).toContainText('goudgeel');
  await expect(page.locator('.slots.shake')).toHaveCount(0);
  await page.keyboard.type('honing');
  await play(page);
  await expect(page.locator('.stars .on')).toHaveCount(3);
});

test('the castle opens with the golden letters in the order of the pages', async ({ page }) => {
  await openMap(page, 25, { clues: ['dagboek', 'blad3', 'blad1', 'blad4', 'blad2', 'blad5'] });
  await page.locator('.node.here').click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  await expect(page.locator('.door .clue')).toHaveCount(6);
  await expect(page.locator('.door .clue-icon.golden')).toHaveText(['R', 'L', 'U', 'O', 'S']);
  await page.keyboard.type('florus');
  await play(page);
  await expect(page.locator('.stars .on')).toHaveCount(3);
});

test('the thundercloud can be made to laugh without a clock', async ({ page }) => {
  await openMap(page, 26, { timed: false });
  await page.locator('.node.here').click();
  await play(page);
  await expect(page.locator('.stars .on')).toHaveCount(3);
});

/** Types a sentence like a child who reads it: waits while the game does not listen. */
async function typeWhenAsked(page: Page, until: () => Promise<boolean>): Promise<void> {
  while (!(await until())) {
    const key = await page.locator('main').getAttribute('data-expect');
    if (key) await page.keyboard.press(key);
    await page.waitForTimeout(20);
  }
}

test('the jars get their label back once the twins are found', async ({ page }) => {
  await openMap(page, 31);
  await page.locator('.node.here').click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  await expect(page.locator('.card.empty-jar')).toHaveCount(6);
  for (let pair = 1; pair <= 3; pair++) {
    const one = await cardWord(page);
    await page.keyboard.type(one.word);
    await page.keyboard.type((await cardWord(page, one.face)).word);
    await expect(page.locator('.plate.gold')).toHaveCount(1);
    await typeWhenAsked(page, async () => (await page.locator('.card.empty-jar').count()) === 6 - pair * 2);
    if (pair < 3) await expect(page.locator('.plate.gold')).toHaveCount(0);
  }
  await play(page);
  await expect(page.locator('.stars .on')).toHaveCount(3);
});

test('the door of the Blob opens with what he is made of', async ({ page }) => {
  await openMap(page, 32, { clues: ['etiket', 'druppel', 'potjes'] });
  await page.locator('.node.here').click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  await expect(page.locator('.door .clue')).toHaveCount(3);
  // Commas and full stops are known by now, but they are no letters for a password.
  await expect(page.locator('.lettercap')).toHaveCount(26);
  await page.keyboard.type('smaken');
  await play(page);
  await expect(page.locator('.stars .on')).toHaveCount(3);
});

test('the Blob can be comforted without a clock', async ({ page }) => {
  await openMap(page, 33, { timed: false });
  await page.locator('.node.here').click();
  await play(page);
  await expect(page.locator('.stars .on')).toHaveCount(3);
});

test('the tower opens with the word that Florus never heard', async ({ page }) => {
  await openMap(page, 38, { clues: ['bordje', 'brieven', 'tekening'] });
  await page.locator('.node.here').click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  await expect(page.locator('.door .clue')).toHaveCount(3);
  await expect(page.locator('.lettercap')).toHaveCount(26);
  await page.keyboard.type('sorry');
  await play(page);
  await expect(page.locator('.stars .on')).toHaveCount(3);
});

test('the Slurper can be beaten without a clock', async ({ page }) => {
  await openMap(page, 39, { timed: false });
  await page.locator('.node.here').click();
  await play(page);
  await expect(page.locator('.stars .on')).toHaveCount(3);
});

test('a capital needs Shift: forgetting it is no mistake, but it is remembered', async ({ page }) => {
  await openMap(page, 34);
  await page.locator('.node.here').click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  // The practice: press and let go, then a capital with the real Shift key.
  for (let i = 0; i < 3; i++) await page.keyboard.press('ShiftLeft');
  await expect(page.locator('.bigkey')).toHaveAttribute('data-key', 'M');
  await page.keyboard.press('m');
  await expect(page.locator('.bigkey')).toHaveAttribute('data-key', 'M');
  await page.keyboard.down('ShiftLeft');
  await expect(page.locator('.shift-key.held').first()).toBeVisible();
  await page.keyboard.press('KeyM');
  await page.keyboard.up('ShiftLeft');
  await expect(page.locator('.bigkey')).toHaveAttribute('data-key', 'K');
  await page.getByRole('button', { name: 'Overslaan' }).click();
  const key = () => page.locator('main').getAttribute('data-expect');
  await typeWhenAsked(page, async () => /^[A-Z]$/.test((await key()) ?? ''));
  const capital = (await key())!;
  await page.keyboard.press(capital.toLowerCase());
  await page.keyboard.press(capital.toLowerCase());
  await expect(page.locator('.shift-tip')).toHaveText('Druk Shift even zacht in.');
  expect(await key()).toBe(capital);
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.press(`Key${capital}`);
  await page.keyboard.up('ShiftLeft');
  await expect(page.locator('.shift-tip')).toBeEmpty();
  await play(page);
  await expect(page.locator('.stars .on')).toHaveCount(3);
  const saved = await page.evaluate(() => JSON.parse(localStorage.snoepfabriek).profiles[0]);
  expect(saved.attempts['‹']).toContain('0');
  expect(Object.values<{ misses: number }>(saved.keys).reduce((n, x) => n + x.misses, 0)).toBe(0);
});

test('a taste of your own is kept in the book and nowhere else, and only as text', async ({ page }) => {
  await openMap(page, 40);
  await page.locator('.node.here').click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  for (const own of ['<b>Oeps</b>!', 'sneeuw', 'zeep', 'zondag']) {
    await typeWhenAsked(page, async () => (await page.locator('.field .caret').count()) > 0);
    await page.keyboard.type(own);
    await page.keyboard.press('x');
    await page.keyboard.press('Backspace');
    await page.keyboard.press('.');
    await expect(page.locator('.field .caret')).toHaveCount(0);
  }
  await play(page);
  await expect(page.getByRole('heading', { name: 'Het avontuur is uit!' })).toBeVisible();
  await expect(page.locator('.recipe-card')).toContainText('Ik meng sneeuw.');
  await page.getByRole('button', { name: 'Naar de kaart' }).click();
  await page.getByRole('button', { name: 'Speurdersboek' }).click();
  await expect(page.locator('.tastes')).toContainText('Smaak 1000: bOepsb!');
  const saved = await page.evaluate(() => [localStorage.snoepfabriek, localStorage['snoepfabriek-speeldata']]);
  expect(saved[0]).toContain('sneeuw');
  expect(saved[1]).not.toContain('sneeuw');
  expect(saved[1]).not.toContain('Oeps');
});

test('a full stop with Shift still down is no mistake', async ({ page }) => {
  await openMap(page, 37);
  await page.locator('.node.here').click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  await typeWhenAsked(page, async () => (await page.locator('main').getAttribute('data-expect')) === '.');
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.press('Period');
  await page.keyboard.up('ShiftLeft');
  await expect(page.locator('.shift-tip')).toHaveText('Laat Shift maar los.');
  await expect(page.locator('main')).not.toHaveAttribute('data-expect', '.');
  await play(page);
  const saved = await page.evaluate(() => JSON.parse(localStorage.snoepfabriek).profiles[0]);
  expect(Object.values<{ misses: number }>(saved.keys).reduce((n, x) => n + x.misses, 0)).toBe(0);
});

test('looking into a side corridor of the maze costs nothing', async ({ page }) => {
  await openMap(page, 27);
  await page.locator('.node.here').click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  await page.keyboard.type((await page.locator('.field .word').nth(1).textContent())!);
  await expect(page.locator('.field .big.left')).toContainText('1/4');
  await play(page);
  await expect(page.locator('.stars .on')).toHaveCount(3);
});

test('a space instead of a comma is no mistake, and the cat stays asleep', async ({ page }) => {
  await openMap(page, 30);
  await page.locator('.node.here').click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  await typeWhenAsked(page, async () => (await page.locator('main').getAttribute('data-expect')) === ',');
  await page.keyboard.press('Space');
  await page.keyboard.press('Space');
  await play(page);
  await expect(page.locator('.stars .on')).toHaveCount(3);
  await expect(page.locator('.finds')).toContainText('Muisstil');
  const saved = await page.evaluate(() => JSON.parse(localStorage.snoepfabriek).profiles[0]);
  expect(saved.attempts[',']).toMatch(/^01+$/);
  expect(saved.keys[',']?.misses ?? 0).toBe(0);
});

test('typing on while the cat looks, or correcting yourself, is no mistake', async ({ page }) => {
  await openMap(page, 30);
  await page.locator('.node.here').click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  await typeWhenAsked(page, async () => (await page.locator('main').getAttribute('data-expect')) === ' ' && /,$/.test((await page.locator('.field .word .typed').textContent()) ?? ''));
  await page.keyboard.press('Space');
  await expect(page.locator('.hiding')).toHaveCount(1);
  await page.keyboard.press('n');
  await page.keyboard.press('Backspace');
  await expect(page.locator('.hiding')).toHaveCount(0);
  await page.keyboard.press('q');
  await page.keyboard.press('Backspace');
  await play(page);
  const saved = await page.evaluate(() => JSON.parse(localStorage.snoepfabriek).profiles[0]);
  expect(Object.values<{ misses: number }>(saved.keys).reduce((n, x) => n + x.misses, 0)).toBe(0);
});

test('a boss says goodbye too when you take the secret passage', async ({ page }) => {
  await openMap(page, 33, { tempo: 'turbo', paces: {} });
  await page.locator('.node.here').click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  for (let round = 1; round <= 2; round++) {
    // Only tickling has no clock, so that is all this player types.
    while (!(await page.getByRole('heading', { name: 'Bijna!' }).count())) {
      const key = await page.evaluate(() => document.querySelector('.field .dizzy') && document.querySelector('main')!.dataset.expect);
      if (key) await page.keyboard.press(key);
      await page.waitForTimeout(25);
    }
    if (round < 2) await page.getByRole('button', { name: 'Nog een keer' }).click();
  }
  await page.getByRole('button', { name: 'Geheime gang' }).click();
  if (await page.getByRole('button', { name: 'Nu even niet' }).count()) await page.getByRole('button', { name: 'Nu even niet' }).click();
  await expect(page.locator('.speech strong')).toHaveText('De Vlek');
});

test('on the rainbow path you may change your mind after one letter', async ({ page }) => {
  await openMap(page, 23);
  await page.locator('.node.here').click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  const words = await page.locator('.field .word').allTextContents();
  await page.keyboard.press(words[0]![0]!);
  // A key next to the right one would be a slip of the finger.
  const rows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  const near = (a: string, b: string) => rows.some((r) => r.includes(a) && r.includes(b) && Math.abs(r.indexOf(a) - r.indexOf(b)) <= 1);
  const other = words.find((w) => w[0] !== words[0]![0] && !near(w[0]!, words[0]![1]!));
  if (other) {
    await page.keyboard.press(other[0]!);
    await expect(page.locator('.jar.now .typed')).toHaveText(other[0]!);
  }
  await play(page);
  await expect(page.locator('.stars .on')).toHaveCount(3);
});

test('a wrong tin in the bonbon bar costs nothing and is not a typing mistake', async ({ page }) => {
  await openMap(page, 15);
  await page.locator('.node.here').click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  // After a while the right tin gives itself away; then take another one.
  await expect(page.locator('.nudge')).toHaveCount(1, { timeout: 10_000 });
  const wrong = await page.evaluate(() => [...document.querySelectorAll('.field g > .jar:not(.now) .word')].map((x) => x.textContent!)[0]!);
  await page.keyboard.type(wrong);
  await expect(page.locator('.turned')).toHaveCount(1);
  await play(page);
  await expect(page.locator('.stars .on')).toHaveCount(3);
  await expect(page.locator('.finds')).not.toContainText('Topkelner');
});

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

test('the code door has another word when it is played again, also in the Speelhal', async ({ page }) => {
  await openMap(page, 5);
  await page.locator('.node').nth(4).click();
  for (const where of ['room', 'Speelhal']) {
    await expect(page.locator('.door .clue')).toHaveCount(1);
    await expect(page.locator('.door .clue')).toContainText('Raadsel');
    // Every wrong guess helps; once all letters are given, they spell the word.
    const length = await page.locator('.slot').count();
    while (await page.locator('.slot.ghost').count() < length) {
      await page.keyboard.type('f'.repeat(length));
      await expect(page.locator('.slots.shake')).toHaveCount(1);
      await expect(page.locator('.slots.shake')).toHaveCount(0);
    }
    const word = (await page.locator('.slots').textContent())!.toLowerCase();
    expect(word).not.toBe('kajak');
    await page.keyboard.type(word);
    await expect(page.locator('.stars .on')).toHaveCount(3);
    if (where !== 'room') break;
    await page.getByRole('button', { name: 'Naar de kaart' }).click();
    await page.getByRole('button', { name: 'Speelhal' }).click();
    await page.locator('.cabinet.door').click();
  }
});

test('losing opens a secret passage, and later a movement break', async ({ page }) => {
  await openMap(page, 0);
  await page.locator('.node.here').click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  await expect(page.locator('.practise')).toBeVisible();
  // A little over a minute of practice, so that a big break is due after four games and not after three.
  await page.evaluate(() => { const now = performance.now.bind(performance); performance.now = () => now() + 70_000; });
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
  await expect(page.locator('.cabinet:disabled')).toHaveCount(20);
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
  // The game opens with the demo; loading a player is on the home screen.
  await other.getByRole('button', { name: 'Beginscherm' }).click();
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
  await page.getByRole('button', { name: 'Speelgegevens bekijken' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Speelgegevens downloaden' }).click();
  const text = await readFile(await (await download).path(), 'utf8');
  expect(text).not.toContain('Testje');
  expect(JSON.parse(text).records).toMatchObject([
    { player: 'speler-1', kind: 'game', stage: 'w1-hal', outcome: 'won', fun: 3 },
  ]);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Instellingen' }).click();
  await page.getByRole('button', { name: 'Speler verwijderen' }).click();
  await page.getByRole('button', { name: 'Speler verwijderen' }).click();
  expect(await page.evaluate(() => localStorage['snoepfabriek-speeldata'])).toBe('[]');
});

test('the home screen has credits and a link to the source, which opens apart', async ({ page }) => {
  const outside: string[] = [];
  page.on('request', (r) => { if (r.url().startsWith('http')) outside.push(r.url()); });
  await page.goto(URL);
  await page.keyboard.press('Escape');
  await expect(page.locator('.credits')).toContainText('Gemaakt door papa');
  const link = page.getByRole('link', { name: 'GitHub' });
  await expect(link).toHaveAttribute('href', 'https://github.com/Stapta-nl/snoepfabriek');
  await expect(link).toHaveAttribute('target', '_blank');
  expect(outside).toEqual([]);
});

/** Wins the room with the lily pads, slowly enough for a small break: two minutes of practice and then some of the game. */
async function winSlowly(page: Page, extra = {}): Promise<void> {
  await openMap(page, 6, extra);
  await page.locator('.node.here').click();
  await page.getByRole('button', { name: 'Overslaan' }).click();
  await expect(page.locator('.practise')).toBeVisible();
  await page.evaluate(() => {
    const now = performance.now.bind(performance), every = window.setInterval.bind(window);
    performance.now = () => now() + 120_000;
    // The exercise itself goes faster too.
    window.setInterval = ((run: () => void, ms: number) => every(run, ms / 6)) as typeof window.setInterval;
  });
  await page.getByRole('button', { name: 'Overslaan' }).click();
  await expect(page.locator('main.play')).toBeVisible();
  await page.waitForTimeout(8000);
  await play(page);
}

test('a small exercise comes between two games, ignores stray keys and can win a prize', async ({ page }) => {
  await winSlowly(page, { gym: ['fan', 'bunny', 'wave', 'bloom', 'swap', 'count', 'claws', 'croc', 'hide'] });
  await page.getByRole('button', { name: 'Verder' }).click();
  await expect(page.getByRole('heading', { name: 'Vingergym' })).toBeVisible();
  await expect(page.locator('.hands')).toBeVisible();
  for (const key of ['Space', 'Enter', 'f']) await page.keyboard.press(key);
  await expect(page.locator('.gym[data-move]')).toBeVisible();
  await expect(page.locator('.break-prize')).toContainText('Vingeracrobaat', { timeout: 20_000 });
  const saved = await page.evaluate(() => JSON.parse(localStorage.snoepfabriek).profiles[0]);
  expect(saved.gym).toHaveLength(10);
  expect(saved.breaks).toBe(0);
  // The end stays long enough to read it, also when somebody keeps pressing keys.
  await expect(page.getByRole('button', { name: 'Verder' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.story')).toBeVisible();
});

test('no small exercise on the way to the map, and it can be skipped later', async ({ page }) => {
  await winSlowly(page);
  await page.getByRole('button', { name: 'Naar de kaart' }).click();
  await expect(page.locator('.node.here')).toBeVisible();
  await page.locator('.node').first().click();
  await play(page);
  await page.getByRole('button', { name: 'Nog een keer' }).click();
  await page.getByRole('button', { name: 'Nu even niet' }).click();
  await expect(page.locator('main.play')).toBeVisible();
});
