// Plays one room of dist/index.html like a slow beginner and takes screenshots:
//   npm run look -- w2-baas            a beginner: 0.7 letters per second, 10% mistakes
//   npm run look -- w2-baas 2.5 0.02   a quick player
//   npm run look -- w2-baas 0.7 0.1 beurt   without a clock ("Op jouw beurt")
// Riddle rooms (door, wie) stop after the first picture, because they need thinking.
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const [room = 'w1-hal', rate = '0.7', mistakes = '0.1', mode] = process.argv.slice(2);
const files = readdirSync('src/content').filter((f) => /^world\d\.ts$/.test(f)).sort();
const rooms = files.flatMap((f) => [...readFileSync(join('src/content', f), 'utf8').matchAll(/id: '(w\d-[a-z]+)'/g)].map((m) => m[1]));
if (!rooms.includes(room)) throw new Error(`Unknown room. Choose from: ${rooms.join(', ')}`);
/** Game clock speed-up. More than this drops frames, and then the player is quicker than intended. */
const FAST = 3, LIMIT = 100_000;
const out = join(tmpdir(), 'snoepfabriek-look');
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('ERROR', e.message));
const shot = async (name) => { const path = join(out, `${room}-${name}.png`); await page.screenshot({ path }); console.log(path); };
await page.addInitScript(([profile, fast]) => {
  localStorage.snoepfabriek ??= JSON.stringify({ profiles: [profile] });
  const now = performance.now.bind(performance), frame = window.requestAnimationFrame.bind(window);
  performance.now = () => now() * fast;
  window.requestAnimationFrame = (f) => frame(() => f(performance.now()));
}, [{ id: 'look', name: 'Testje', timed: mode !== 'beurt', stages: Object.fromEntries(rooms.slice(0, rooms.indexOf(room)).map((r) => [r, { stars: 1, accuracy: 0.8, plays: 1 }])) }, FAST]);
await page.goto(pathToFileURL(resolve('dist/index.html')).href);
await page.locator('.player').first().click();
await page.waitForTimeout(400);
await shot('map');
await page.locator('.node.here').click();
await page.waitForTimeout(2500);
await shot('story');
const skip = page.getByRole('button', { name: 'Overslaan' });
for (let i = 0; i < 2 && await skip.count(); i++) { await skip.click(); await page.waitForTimeout(200); }
await shot('start');

const start = Date.now();
let typed = 0;
for (;;) {
  const now = await page.evaluate(() => ({ screen: document.querySelector('main').className, key: document.querySelector('main').dataset.expect }));
  if (/result|story/.test(now.screen) || Date.now() - start > LIMIT || (!now.key && Date.now() - start > 8000 && !typed)) break;
  if (now.key) { await page.keyboard.press(Math.random() < Number(mistakes) ? 'x' : now.key); typed++; }
  if (now.key && (typed === 12 || typed === 40)) await shot(`after-${typed}`);
  await page.waitForTimeout(1000 / Number(rate) / FAST);
}
await shot('end');
const games = await page.evaluate(() => JSON.parse(localStorage['snoepfabriek-speeldata'] ?? '[]').filter((r) => r.kind === 'game'));
console.log(games.length ? games.map((g) => ({ outcome: g.outcome, seconds: g.seconds, typed, pace: g.pace, ...g.detail })) : `Not finished after ${typed} keys`);
await browser.close();
