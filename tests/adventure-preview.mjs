import fs from 'node:fs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createDeck, newGame, playCard } from '../src/briscola.js';
import { LEGENDS } from '../src/personality.js';

const base = process.env.BRISCOLA_URL || 'http://127.0.0.1:4198';
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({ ...(fs.existsSync(chrome) ? { executablePath: chrome } : {}), headless: true });
fs.mkdirSync('test-results', { recursive: true });
const seed = newGame(['Pavel', 'Sid Computer'], 0);
const deck = createDeck();
seed.hands[0] = ['K-spades', 'K-clubs', '3-hearts'].map(id => deck.find(c => c.id === id));
const rest = deck.filter(c => !seed.hands[0].some(h => h.id === c.id));
seed.hands[1] = rest.splice(0, 3);
seed.deck = rest; seed.trumpCard = rest.at(-1); seed.trumpSuit = seed.trumpCard.suit;
const errors = [];
for (const [name, width, height] of [['desktop',1440,1000], ['phone',390,844], ['small',320,568], ['landscape',844,390]]) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(({ seed, ids }) => {
    localStorage.setItem('briscolaSavedGame', JSON.stringify(seed));
    localStorage.setItem('briscolaClubLegends', JSON.stringify(ids));
    localStorage.setItem('briscolaSoundEnabled', 'false');
  }, { seed, ids: LEGENDS.map(l => l.id) });
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: lobby fits width`);
  await page.screenshot({ path: `test-results/adventure-${name}-lobby.png`, fullPage: true });
  // Existing discovery storage survives the redesign; original photo/audio URLs still load.
  await page.getByRole('button', { name: /Club legends/ }).click();
  assert.equal(await page.locator('.legend-tile.found').count(), LEGENDS.length);
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: /Return to your unfinished/ }).click();
  await page.locator('.felt.scene-ready').waitFor();
  await page.waitForTimeout(500);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight), `${name}: game fits viewport`);
  const cards = await page.locator('.your-hand button').all();
  for (const card of cards) {
    assert(await card.evaluate(el => {
      const r = el.getBoundingClientRect();
      return r.x >= 0 && r.y >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    }), `${name}: card center is visible and unobstructed`);
  }
  await page.screenshot({ path: `test-results/adventure-${name}-cards.png` });
  await page.close();
}

// A point pickup announces the actual trick, not a fictional score or a new rule.
const pending = playCard(playCard(seed, 0, seed.hands[0][0].id), 1, seed.hands[1][0].id);
const rewardPage = await browser.newPage({ viewport: { width:390,height:844 }, reducedMotion:'reduce' });
rewardPage.on('pageerror', e => errors.push(e.message));
await rewardPage.addInitScript(g => {
  localStorage.setItem('briscolaSavedGame', JSON.stringify(g));
  localStorage.setItem('briscolaSoundEnabled', 'false');
}, pending);
await rewardPage.goto(base, { waitUntil:'networkidle' });
await rewardPage.getByRole('button', { name:/Return to your unfinished/ }).click();
assert((await rewardPage.locator('.trick-reward').innerText()).includes(`+${pending.pendingTrick.points}`));
await rewardPage.waitForFunction(() => !JSON.parse(localStorage.getItem('briscolaSavedGame')).pendingTrick);
const finished = await rewardPage.evaluate(() => JSON.parse(localStorage.getItem('briscolaSavedGame')));
assert.equal(finished.scores[pending.pendingTrick.wonBy], pending.pendingTrick.points);
await rewardPage.close();
await browser.close();
assert.deepEqual(errors, []);
console.log('PASS adventure: 4 layouts, unobstructed card inputs, preserved discoveries, real trick-point pickups and collection.');
