import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test as base, type Page } from '@playwright/test';

/** Playing on a phone, with taps on the on-screen keyboard only. */
const URL = pathToFileURL(resolve('dist/index.html')).href;
const FAST = 6;
const ROOMS = ['w1-hal', 'w1-zuig', 'w1-siroop', 'w1-race', 'w1-deur', 'w1-baas',
  'w2-lelies', 'w2-koor', 'w2-bellen', 'w2-brouw', 'w2-lantaarn', 'w2-reiger', 'w2-baas',
  'w3-trein', 'w3-regen', 'w3-bonbon', 'w3-mijn', 'w3-theater', 'w3-deur', 'w3-baas',
  'w4-sterren', 'w4-regen', 'w4-pluis', 'w4-bord', 'w4-toren', 'w4-deur', 'w4-baas',
  'w5-doolhof', 'w5-race', 'w5-brouw', 'w5-sluip', 'w5-potjes', 'w5-deur', 'w5-baas',
  'w6-trein', 'w6-bellen', 'w6-trap', 'w6-theater', 'w6-deur', 'w6-baas', 'w6-recept'];
const SIZES = [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 360, height: 640 }, { width: 640, height: 360 }, { width: 390, height: 664 }];

const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await use(page);
    expect(errors).toEqual([]);
  },
});
test.use({ viewport: SIZES[0], hasTouch: true, isMobile: true });

/** Opens the demo; `done`: with a player who finished that many rooms. */
async function open(page: Page, { done = -1, fast = FAST, extra = {} } = {}): Promise<void> {
  await page.addInitScript(([profile, speed]) => {
    if (profile) localStorage.snoepfabriek ??= JSON.stringify({ profiles: [profile] });
    const now = performance.now.bind(performance), frame = window.requestAnimationFrame.bind(window);
    performance.now = () => now() * speed;
    window.requestAnimationFrame = (f) => frame(() => f(performance.now()));
  }, [done < 0 ? undefined : { id: 'test', name: 'Testje', ...extra, stages: Object.fromEntries(ROOMS.slice(0, done).map((r) => [r, { stars: 1, accuracy: 0.8, plays: 1 }])) }, fast] as const);
  await page.goto(URL);
}
async function openRoom(page: Page, done: number, extra = {}): Promise<void> {
  await open(page, { done, extra });
  await page.locator('.player', { hasText: 'Testje' }).tap();
  await page.locator('.node.here').tap();
}
const skip = async (page: Page) => { for (const button of await page.getByRole('button', { name: 'Overslaan' }).all()) await button.tap(); };

/** A tap at the place where the key is on the screen, like a finger. */
async function tapKey(page: Page, ch: string): Promise<void> {
  // On a phone one key with an arrow stands for both Shift keys; it waits for the letter.
  if (/^Shift/.test(ch)) return tapKey(page, '‹');
  if (/^[A-Z]$/.test(ch)) { await tapKey(page, '‹'); ch = ch.toLowerCase(); }
  const at = await page.evaluate((k) => {
    const key = [...document.querySelectorAll<HTMLElement>('.key')].find((x) => x.dataset.k === k && x.offsetWidth);
    const r = key?.getBoundingClientRect();
    return r && { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }, ch);
  if (at) await page.touchscreen.tap(at.x, at.y);
}

/** Goes through story, practice and game by taps, until `end` is there. */
async function play(page: Page, end = '.result'): Promise<void> {
  for (;;) {
    const now = await page.evaluate((x) => ({ end: !!document.querySelector(x), story: !!document.querySelector('.story'), key: document.querySelector<HTMLElement>('.bigkey')?.dataset.key ?? document.querySelector('main')?.dataset.expect }), end);
    if (now.end) return;
    if (now.story) await page.touchscreen.tap(page.viewportSize()!.width / 2, page.viewportSize()!.height / 2);
    else if (now.key) await tapKey(page, now.key);
    await page.waitForTimeout(20);
  }
}
const profile = (page: Page) => page.evaluate(() => JSON.parse(localStorage.snoepfabriek).profiles[0]);
const records = (page: Page) => page.evaluate(() => JSON.parse(localStorage['snoepfabriek-speeldata'] ?? '[]'));

test('a tap on a key takes over the demo, plays it to the end and leaves no trace', async ({ page }) => {
  await open(page);
  await expect(page.locator('.demo-invite')).toHaveText('Tik op een letter en speel mee!');
  // The game itself is no key.
  await page.locator('.field').tap();
  await expect(page.locator('.attract')).toHaveAttribute('data-by', 'robot');
  await tapKey(page, 'f');
  await expect(page.locator('.attract')).toHaveAttribute('data-by', 'you');
  await play(page, '.demo-end');
  // One honest tip, and not again after the next game.
  await expect(page.locator('.touch-tip')).toContainText('los toetsenbord');
  await page.getByRole('button', { name: 'Nog een spel' }).tap();
  await play(page, '.demo-end');
  await expect(page.locator('.touch-tip')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test('a room is won by taps only, from the story to the result', async ({ page }) => {
  await openRoom(page, 0);
  await expect(page.locator('.scene-tap')).toBeVisible();
  await play(page);
  await expect(page.locator('.stars .on')).toHaveCount(3);
  await expect(page.locator('.touch-tip')).toBeVisible();
  const [practice, game] = await records(page);
  expect([practice.kind, practice.touch, game.kind, game.touch]).toEqual(['practice', true, 'game', true]);
  // Stars, clues and sweets as usual; knowing a letter is about fingers.
  const p = await profile(page);
  expect(p).toMatchObject({ clues: ['spoor'], keys: {}, attempts: {}, mastered: [], stages: { 'w1-hal': { stars: 3 } } });
  expect(p.taps).toBeGreaterThan(20);
  expect(p.sweets).toBeGreaterThan(20);
  expect(p.paces.splash).toBeUndefined();
  await page.getByRole('button', { name: 'Naar de kaart' }).tap();
  await page.getByRole('button', { name: 'Instellingen' }).tap();
  await page.getByRole('button', { name: 'Speelgegevens bekijken' }).tap();
  await expect(page.locator('.parents')).toContainText('1 spel is op een scherm getikt');
});

test('the riddle door has keys, with one to erase', async ({ page }) => {
  await openRoom(page, 4);
  await skip(page);
  for (const ch of 'kaa') await tapKey(page, ch);
  await expect(page.locator('.slot').nth(2)).toHaveText('A');
  await tapKey(page, 'Backspace');
  await expect(page.locator('.slot').nth(2)).toHaveText('');
  for (const ch of 'jak') await tapKey(page, ch);
  await play(page);
  await expect(page.locator('.stars .on')).toHaveCount(3);
});

test('the space bar releases the super move', async ({ page }) => {
  await openRoom(page, 1, { timed: false });
  await skip(page);
  await skip(page);
  await expect(page.locator('.goal-line')).toContainText('Tik op spatie');
  while (!(await page.locator('.ready.show').count())) { await tapKey(page, (await page.locator('.play').getAttribute('data-expect'))!); }
  await tapKey(page, ' ');
  await expect(page.locator('.ready.show')).toHaveCount(0);
  await expect(page.locator('.float-text')).toHaveText('HAAAP!');
});

test('two thumbs at once are two letters, and a tap is nothing else than a letter', async ({ page }) => {
  await openRoom(page, 4);
  await skip(page);
  const spots = await page.evaluate(() => ['k', 'a'].map((k) => { const r = document.querySelector(`[data-k="${k}"]`)!.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }));
  const [k, a] = spots as [{ x: number; y: number }, { x: number; y: number }];
  const phone = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchEnd', touchPoints: { x: number; y: number; id: number }[]) => phone.send('Input.dispatchTouchEvent', { type, touchPoints });
  // The second thumb comes down before the first one goes up.
  await touch('touchStart', [{ ...k, id: 1 }]);
  await expect(page.locator('.slot').first()).toHaveText('K');
  await touch('touchStart', [{ ...k, id: 1 }, { ...a, id: 2 }]);
  await touch('touchEnd', []);
  await page.waitForTimeout(400);
  expect(await page.locator('.slot').allTextContents()).toEqual(['K', 'A', '', '', '']);
  // A long press does not repeat, select or scroll; the game is not paused.
  await touch('touchStart', [{ ...a, id: 1 }]);
  await page.waitForTimeout(700);
  await touch('touchEnd', []);
  expect(await page.locator('.slot').allTextContents()).toEqual(['K', 'A', 'A', '', '']);
  expect(await page.evaluate(() => [scrollY, getSelection()!.toString(), document.activeElement?.tagName, document.querySelectorAll('dialog').length])).toEqual([0, '', 'BODY', 0]);
});

test('with the keyboard off the keys stay, without the help; no prize for that', async ({ page }) => {
  await openRoom(page, 2, { showKeyboard: false });
  await skip(page);
  await skip(page);
  await expect(page.locator('.play .keyboard')).toBeVisible();
  await expect(page.locator('.key.active').first()).toHaveCSS('transform', 'none');
  await play(page);
  const p = await profile(page);
  expect(p.stages['w1-siroop'].stars).toBe(3);
  expect(p.achievements).not.toContain('nopeek');
});

test('a real keyboard works at any time, and then it is typing again', async ({ page }) => {
  await openRoom(page, 0);
  await skip(page);
  await tapKey(page, 'f');
  await expect(page.locator('.dots .on')).toHaveCount(1);
  await page.keyboard.press('f');
  await expect(page.locator('.dots .on')).toHaveCount(2);
  await expect(page.locator('html')).not.toHaveClass(/touch/);
  await tapKey(page, 'f');
  await expect(page.locator('html')).toHaveClass(/touch/);
});

test('the name field does not open the phone keyboard by itself, and saving stays possible', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Nieuwe speler' }).tap();
  await expect(page.getByLabel('Naam')).not.toBeFocused();
  expect(await page.getByLabel('Naam').evaluate((x) => parseFloat(getComputedStyle(x).fontSize))).toBeGreaterThanOrEqual(16);
  await page.getByLabel('Naam').tap();
  await page.keyboard.type('Testje');
  // Typing a name is not typing in the game.
  await expect(page.locator('html')).toHaveClass(/touch/);
  // What is left when a phone keyboard is open.
  await page.setViewportSize({ width: 390, height: 420 });
  await page.getByRole('button', { name: 'Start het avontuur' }).tap();
  await expect(page.locator('.node.here')).toBeVisible();
});

/** Nothing sticks out, and all of the keyboard is in view with keys that are large enough. */
async function check(page: Page, what: string): Promise<void> {
  const seen = await page.evaluate(() => {
    const keys = [...document.querySelectorAll<HTMLElement>('.key')].filter((x) => x.offsetWidth);
    const boxes = keys.map((x) => x.getBoundingClientRect());
    return {
      over: document.documentElement.scrollWidth - innerWidth,
      outside: boxes.filter((r) => r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight).length,
      // The lit key is drawn larger, so measure without that.
      low: innerWidth < innerHeight ? keys.filter((x) => x.offsetHeight < 44).length : 0,
      field: document.querySelector('.field')?.getBoundingClientRect().height ?? 999,
      missing: !!document.querySelector('.play, .practise') && !keys.length,
    };
  });
  expect({ what, ...seen, field: seen.field > 170 }).toEqual({ what, over: 0, outside: 0, low: 0, field: true, missing: false });
}

for (const size of SIZES) {
  test(`every screen fits ${size.width} x ${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await open(page, { done: ROOMS.length, fast: 1 });
    await check(page, 'demo');
    await expect(page.getByRole('button', { name: 'Nieuwe speler' })).toBeInViewport({ ratio: 1 });
    await page.getByRole('button', { name: 'Beginscherm' }).tap();
    await check(page, 'home');
    await page.locator('.player.new').tap();
    await check(page, 'create');
    await page.getByRole('button', { name: 'Terug' }).tap();
    await page.locator('.player', { hasText: 'Testje' }).tap();
    await check(page, 'map');
    for (const name of ['Speelhal', 'Speurdersboek', 'Prijzenkast']) {
      await page.getByRole('button', { name, exact: true }).tap();
      await check(page, name);
      await page.getByRole('button', { name: 'Terug' }).tap();
    }
    await page.locator('.who').tap();
    await check(page, 'hero');
    await page.getByRole('button', { name: 'Klaar' }).tap();
    await page.getByRole('button', { name: 'Instellingen' }).tap();
    await check(page, 'settings');
    await page.getByRole('button', { name: 'Speelgegevens bekijken' }).tap();
    await check(page, 'parents');
    await page.getByRole('button', { name: 'Terug' }).tap();
    await page.getByRole('button', { name: 'Speelhal' }).tap();
    const games = await page.locator('.cabinet').count();
    for (let i = 0; i < games; i++) {
      await page.locator('.cabinet').nth(i).tap();
      await tapKey(page, (await page.locator('.play').getAttribute('data-expect')) || 'a');
      await check(page, `game ${i}`);
      // Every word that can be typed now is inside the field and large enough to read.
      // Words that are still popping up or falling in get a moment.
      await expect(async () => {
        const wrong = await page.evaluate((least) => {
          const f = document.querySelector('.field')!.getBoundingClientRect();
          return [...document.querySelectorAll<SVGTextElement>('.field .now .word')].map((w) => {
            const r = w.getBoundingClientRect();
            return { word: w.textContent, inside: r.left >= f.left && r.right <= f.right && r.top >= f.top && r.bottom <= f.bottom, size: Math.round(parseFloat(getComputedStyle(w).fontSize) * w.getScreenCTM()!.a * 10) / 10 };
          }).filter((w) => !w.inside || w.size < least);
        }, size.height === 360 ? 13 : 15.5);
        expect(wrong, `game ${i}`).toEqual([]);
      }).toPass({ timeout: 6000 });
      // Turning the phone halfway is fine too.
      await page.setViewportSize({ width: size.height, height: size.width });
      await page.waitForTimeout(60);
      await check(page, `game ${i} turned`);
      await page.setViewportSize(size);
      await page.getByRole('button', { name: 'Pauze' }).tap();
      await check(page, 'pause');
      await page.getByRole('button', { name: 'Naar de kaart' }).tap();
      await page.getByRole('button', { name: 'Speelhal' }).tap();
    }
  });
}

/** The button can be tapped without scrolling. */
async function inSight(page: Page, name: string): Promise<void> {
  const { y, height } = (await page.getByRole('button', { name }).first().boundingBox())!;
  expect(y, name).toBeGreaterThanOrEqual(0);
  expect(y + height, name).toBeLessThanOrEqual(page.viewportSize()!.height);
}

for (const size of SIZES.slice(0, 2)) {
  test(`choosing, building and the evening are in sight on ${size.width} x ${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    const day = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; });
    const today = { day, offers: [{ customer: 'mol', game: 'koor' }, { customer: 'kikker', game: 'sprong' }], customer: '', stars: [] };
    await open(page, { done: ROOMS.length, extra: { daily: { today } } });
    await page.locator('.player', { hasText: 'Testje' }).tap();
    const village = page.getByRole('button', { name: 'Bezorgronde' });
    await village.tap();
    await inSight(page, 'Mol');
    await inSight(page, 'Kikker');
    await page.evaluate(() => { const all = JSON.parse(localStorage.snoepfabriek); Object.assign(all.profiles[0].daily.today, { customer: 'mol', stars: [3, 3, 3] }); sessionStorage.next = JSON.stringify(all); });
    await page.addInitScript(() => { if (sessionStorage.next) localStorage.snoepfabriek = sessionStorage.next; sessionStorage.removeItem('next'); });
    await page.reload();
    await page.locator('.player', { hasText: 'Testje' }).tap();
    await village.tap();
    await expect(page.locator('.idea')).toHaveCount(3);
    for (const name of await page.locator('.idea strong').allTextContents()) await inSight(page, name);
    await page.locator('.idea').first().tap();
    await expect(page.getByRole('heading', { name: 'De lichtjes gaan aan' })).toBeVisible();
    await inSight(page, 'Klaar voor vandaag');
  });
}

/** Remembers which buttons can be pressed at the places of the keys, at the moment that the day takes the place of the game. */
async function watchKeys(page: Page): Promise<void> {
  await page.evaluate(() => {
    const spots = [...document.querySelectorAll('.keys .key')].map((k) => k.getBoundingClientRect()).filter((r) => r.width)
      .flatMap((r) => [0.1, 0.5, 0.9].flatMap((x) => [0.1, 0.5, 0.9].map((y) => [r.x + r.width * x, r.y + r.height * y] as const)));
    const watcher = new MutationObserver(() => {
      if (!document.querySelector('.day')) return;
      watcher.disconnect();
      const found = spots.map(([x, y]) => document.elementFromPoint(x, y)?.closest('button:enabled, a, label')?.textContent).filter(Boolean);
      sessionStorage.underKeys = JSON.stringify([...new Set(found)]);
    });
    watcher.observe(document.getElementById('app')!, { childList: true });
  });
}

for (const size of SIZES) {
  test(`the Bezorgronde fits ${size.width} x ${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await open(page, { done: ROOMS.length });
    await page.locator('.player', { hasText: 'Testje' }).tap();
    await page.getByRole('button', { name: 'Bezorgronde' }).tap();
    await check(page, 'choosing');
    for (const [name, what] of [['Het dorp', 'village'], ['Jouw groei', 'growth']] as const) {
      await page.getByRole('button', { name }).tap();
      await check(page, what);
      await page.getByRole('button', { name: 'Terug' }).tap();
    }
    await page.locator('.offer').first().tap();
    await check(page, 'orders');
    await inSight(page, 'Begin maar!');
    await page.getByRole('button', { name: 'Begin maar!' }).tap();
    await watchKeys(page);
    await play(page, '.day');
    // Who is still tapping when the game ends chooses nothing by accident, and does not have to wait long to stop.
    expect(await page.evaluate(() => sessionStorage.underKeys)).toBe('[]');
    await expect(page.getByRole('button', { name: 'Klaar voor vandaag' })).toBeEnabled({ timeout: 3000 });
    await check(page, 'after the first order');
    await inSight(page, 'Volgende pakje');
    await page.getByRole('button', { name: 'Volgende pakje' }).tap({ timeout: 15_000 });
    // Every line of the ride is inside the field and large enough to read, also after turning the phone.
    const least = size.height === 360 ? 13 : 15.5;
    for (let i = 0; i < 45; i++) {
      const key = await page.locator('main').getAttribute('data-expect');
      const wrong = await page.evaluate((min) => {
        const f = document.querySelector('.field')!.getBoundingClientRect();
        return [...document.querySelectorAll<SVGTextElement>('.field .now .word')].map((w) => ({ word: w.textContent, r: w.getBoundingClientRect(), size: parseFloat(getComputedStyle(w).fontSize) * w.getScreenCTM()!.a }))
          .filter(({ r, size: px }) => r.left < f.left || r.right > f.right || r.top < f.top || r.bottom > f.bottom || px < min).map((x) => `${x.word} ${x.size}`);
      }, least);
      expect(wrong).toEqual([]);
      if (key) await tapKey(page, key); else await page.waitForTimeout(200);
    }
    await check(page, 'ride');
    await page.setViewportSize({ width: size.height, height: size.width });
    await page.waitForTimeout(60);
    await check(page, 'ride turned');
  });
}

for (const size of SIZES.slice(0, 2)) {
  test(`capitals can be tapped on ${size.width} x ${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await openRoom(page, 34);
    await skip(page);
    await check(page, 'practice with Shift');
    await play(page, '.play');
    await check(page, 'the train');
    await play(page);
    expect((await profile(page)).stages['w6-trein'].stars).toBe(3);
  });
}

/** Games where the words stay in their place, so that they can be measured at once. */
const WORD_GAMES = ['kart', 'boss', 'sprong', 'koor', 'lantaarn', 'tweeling', 'bord', 'stapel', 'brouw', 'pluis', 'doolhof'];

for (const size of [{ width: 640, height: 360 }, { width: 360, height: 640 }]) {
  test(`long words are large enough to read at ${size.width} x ${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    // The same dice every time. The Speelhal picks words by chance, and a long one is rare.
    await page.addInitScript(() => {
      let a = 1;
      Math.random = () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    });
    await open(page, { done: ROOMS.length, fast: 1 });
    await page.getByRole('button', { name: 'Beginscherm' }).tap();
    await page.locator('.player', { hasText: 'Testje' }).tap();
    await page.getByRole('button', { name: 'Speelhal' }).tap();
    const seen = await page.evaluate(async ({ games, least }) => {
      const press = (name: string) => [...document.querySelectorAll('button')].filter((b) => b.textContent === name || b.getAttribute('aria-label') === name).at(-1)!.click();
      const frame = () => new Promise((done) => requestAnimationFrame(done));
      const small = new Set<string>(), longest: Record<string, number> = {};
      for (const game of games) {
        // The lantern has hundreds of words and very few long ones, and sometimes it shows names.
        for (let turn = 0; turn < (game === 'lantaarn' ? 160 : 40); turn++) {
          document.querySelector<HTMLElement>(`.cabinet.${game}`)!.click();
          await frame(); await frame();
          // Words that pop up are measured at their full size.
          for (const a of document.getAnimations()) if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish();
          for (const w of document.querySelectorAll<SVGTextElement>('.field .word')) {
            if (!w.getBoundingClientRect().width) continue;
            const px = parseFloat(getComputedStyle(w).fontSize) * w.getScreenCTM()!.a;
            longest[game] = Math.max(longest[game] ?? 0, w.textContent!.length);
            if (px < least) small.add(`${game}: ${w.textContent} ${px.toFixed(1)}`);
          }
          press('Pauze'); press('Naar de kaart'); press('Speelhal');
        }
      }
      return { small: [...small], longest };
    }, { games: WORD_GAMES, least: size.height === 360 ? 13 : 15.5 });
    expect(seen.small).toEqual([]);
    // Otherwise this measured nothing that matters.
    for (const game of ['lantaarn', 'doolhof']) expect(seen.longest[game], game).toBeGreaterThanOrEqual(8);
    expect(seen.longest.bord).toBe(7);
  });
}

for (const size of SIZES.slice(0, 4)) {
  test(`story, riddle and result fit ${size.width} x ${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await openRoom(page, 4);
    await check(page, 'story');
    await skip(page);
    await check(page, 'door');
    for (const ch of 'kajak') await tapKey(page, ch);
    await play(page);
    await check(page, 'result');
  });

  // Its own page, not a reload: Chrome can lose the storage of a file page that reloads at once.
  test(`practice, losing and break fit ${size.width} x ${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await openRoom(page, 0);
    await skip(page);
    await check(page, 'practice');
    // A little over a minute of practice, so that a big break is due after four games and not after three.
    await page.evaluate(() => { const now = performance.now.bind(performance); performance.now = () => now() + 70_000; });
    await skip(page);
    for (let round = 1; round <= 4; round++) {
      await expect(page.getByRole('heading', { name: 'Bijna!' })).toBeVisible({ timeout: 20_000 });
      await check(page, 'lost');
      await page.getByRole('button', { name: round < 4 ? 'Nog een keer' : 'Geheime gang' }).tap();
    }
    await check(page, 'break');
    await page.getByRole('button', { name: 'Doe mee' }).tap();
    await check(page, 'moving');
  });

  test(`a small exercise fits ${size.width} x ${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await openRoom(page, 6);
    await skip(page);
    await expect(page.locator('.practise')).toBeVisible();
    await page.evaluate(() => { const now = performance.now.bind(performance); performance.now = () => now() + 120_000; });
    await skip(page);
    await expect(page.locator('main.play')).toBeVisible();
    await page.waitForTimeout(8000);
    await play(page);
    await page.getByRole('button', { name: 'Verder' }).tap();
    await expect(page.locator('.gym .hands')).toBeVisible();
    await check(page, 'exercise');
  });
}

test.describe('with a mouse', () => {
  test.use({ viewport: { width: 1280, height: 720 }, hasTouch: false, isMobile: false });
  test('keys can be clicked too', async ({ page }) => {
    await open(page);
    await expect(page.locator('.demo-invite')).toHaveText('Druk op een letter en speel mee!');
    await page.locator('.key[data-k="f"]').click();
    await expect(page.locator('.attract')).toHaveAttribute('data-by', 'you');
  });

  test('the riddle door stays without a keyboard', async ({ page }) => {
    await open(page, { done: 4 });
    await page.locator('.player', { hasText: 'Testje' }).click();
    await page.locator('.node.here').click();
    await page.getByRole('button', { name: 'Overslaan' }).click();
    await expect(page.locator('.field.door')).toBeVisible();
    await expect(page.locator('.keyboard')).toBeHidden();
  });
});
