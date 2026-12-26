/**
 * Random steps of a person who dresses a poster: clicks, names and colors in
 * the Glow up panel, clicks and drags on the pieces, and keys. Used by
 * scripts/glow-up-random-check.mjs. The same seed takes the same steps.
 */
import { PANEL, openGlowUp } from './glowUpTab.mjs';

const NAMES = ['My look', 'x'.repeat(80), '<b>&"', '   ', '#12ab9f', 'zz'];
const KEYS = ['Escape', 'ControlOrMeta+z', 'ControlOrMeta+z', 'ControlOrMeta+Shift+z', 'Tab', 'Shift+Tab', 'Enter', 'Space', 'ArrowDown', 'ArrowRight', 'Home', 'End'];

/** Numbers from 0 to 1 that a seed always gives in the same order (mulberry32). */
function randomFrom(seed) {
  let state = seed * 7919 + 13;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

const oneOf = (list, random) => list[Math.floor(random() * list.length)];

/** What can be clicked in the panel now. Each gets a number, to be found again. */
const controlsIn = (page) => page.evaluate((selector) => {
  const isUsable = (element) => !element.disabled && element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden';
  return [...document.querySelectorAll(`${selector} button, ${selector} input`)].filter(isUsable).map((element, number) => {
    element.dataset.zqNumber = String(number);
    return { number, type: element.tagName === 'INPUT' ? element.type : 'button', words: (element.getAttribute('aria-label') || element.textContent || '').trim().slice(0, 40) };
  });
}, PANEL);

async function useThePanel(page, random) {
  const control = oneOf(await controlsIn(page), random);
  const target = page.locator(`${PANEL} [data-zq-number="${control.number}"]`).first();
  if (control.type === 'button') {
    await target.click({ force: true });
    return `clicks "${control.words}"`;
  }
  const value = control.type === 'color' ? `#${Math.floor(random() * 0xffffff).toString(16).padStart(6, '0')}` : oneOf(NAMES, random);
  await target.fill(value, { force: true });
  if (random() < 0.5) await page.keyboard.press('Enter');
  return `writes ${JSON.stringify(value.slice(0, 12))} into "${control.words || control.type}"`;
}

/** A random point of a random piece, where no word or figure lies over it. In whole pixels: Safari's engine rounds the rest off, and lands beside a piece at its edge. */
const pointOnPiece = (page, random) => page.evaluate(([which, across, down]) => {
  const shapes = [...document.querySelectorAll('.postr-glow-shape[data-piece]')];
  const pieces = [...new Set(shapes.map((shape) => shape.dataset.piece))];
  // A plain poster: the panel can be open before the first look, and after "Original".
  if (pieces.length === 0) return null;
  const piece = pieces[Math.floor(which * pieces.length)];
  const boxes = shapes.filter((shape) => shape.dataset.piece === piece).map((shape) => shape.getBoundingClientRect());
  for (let n = 0; n < 400; n += 1) {
    const { left, top, width, height } = boxes[n % boxes.length];
    const [x, y] = [left + width * ((across + n * 0.618) % 1), top + height * ((down + n * 0.367) % 1)].map(Math.round);
    if (document.elementFromPoint(x, y)?.closest('.postr-glow-shape')?.dataset.piece === piece) return { piece, x, y };
  }
  return null;
}, [random(), random(), random()]);

async function useAPiece(page, random) {
  const found = await pointOnPiece(page, random);
  if (!found) return 'finds no piece';
  const { piece, x, y } = found;
  if (piece !== 'drawing' || random() < 0.5) {
    await page.mouse.click(x, y);
    return `clicks the piece ${piece}`;
  }
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 1000 * random(), y + 40 * random(), { steps: 8 });
  await page.mouse.up();
  return 'drags the drawing';
}

async function removeThePiece(page) {
  const cross = page.locator('.postr-glow-remove').first();
  if (!(await cross.count())) return 'has no piece to remove';
  await cross.click({ force: true });
  return 'removes the picked piece';
}

async function pressAKey(page, random) {
  const key = oneOf(KEYS, random);
  // Outside of Glow up the other keys would edit the poster: Tab enters a text, and an arrow moves the selected block.
  const isForAll = key === 'Escape' || key.endsWith('+z');
  const isInGlowUp = await page.evaluate((selector) => Boolean(document.activeElement?.closest(`${selector}, [data-postr-look-editing]`)), PANEL);
  const pressed = isForAll || isInGlowUp ? key : 'Escape';
  await page.keyboard.press(pressed);
  return `presses ${pressed}`;
}

/** Of 100 steps, about 60 are in the panel, 20 on a piece, 4 on its cross and 16 are keys. A closed panel is opened first. */
async function oneStep(page, random) {
  if (!(await page.locator(PANEL).count())) {
    await openGlowUp(page);
    return 'opens the panel';
  }
  const share = random();
  if (share < 0.6) return useThePanel(page, random);
  if (share < 0.8) return useAPiece(page, random);
  if (share < 0.84) return removeThePiece(page);
  return pressAKey(page, random);
}

export async function clickAnything(page, { seed, stepCount, onStep }) {
  const random = randomFrom(seed);
  for (let step = 0; step < stepCount; step += 1) onStep(await oneStep(page, random));
  // Lets go of an open menu and a picked piece.
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
}
