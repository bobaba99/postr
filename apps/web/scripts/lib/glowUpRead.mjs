/**
 * What scripts/glow-up-check.mjs and scripts/glow-up-random-check.mjs read
 * from a sheet that wears a look: whether its words and figures are drawn as
 * on the plain poster (`inkOf`), whether the look's lines under the headings
 * stand in the place of the poster's own (`misplacedLines`), and how well its
 * words stand out from what the look puts behind them (`contrastOf`). Contrast is worked out here from
 * the pixels a browser painted, apart from the app's own sums
 * (src/glowup/drawing/colors.ts).
 */
import { decodePNG } from './png.mjs';

/** Patience in ms for a page on a busy computer. */
export const SLOW = 90_000;
/** Supabase's sign-in library throws one of these when a request holds its lock for 5 s. Every answer comes at once here, so only a very busy computer gets there. */
export const TOO_BUSY = /Lock broken by another request|another request stole it|stolen by another request/;
/** How many pages to work on at once. One in Firefox: two pages that Playwright drags in at the same moment hear each other's mouse there. */
export const pagesAtOnce = (most) => (process.env.POSTR_BROWSER === 'firefox' ? 1 : most);

/** What the person at work sees and the poster does not carry. */
const EDITOR_ONLY = '[data-postr-editor-ui], [data-postr-look-editing], [data-postr-selection-ui], [data-postr-overlay], [data-postr-resize-handle]';

/** Waits until pictures, fonts and charts are there and the sheet has stayed the same for a moment, colors faded over. */
export async function settled(page) {
  try {
    await page.waitForFunction(() => {
      const sheet = document.querySelector('#poster-canvas');
      const missing = [
        document.fonts.status !== 'loaded' && 'fonts',
        [...sheet.querySelectorAll('img')].some((image) => !image.complete) && 'pictures',
        [...sheet.querySelectorAll('[data-block-type="chart"]')].some((block) => !block.querySelector('svg[viewBox]') || block.querySelector('[data-postr-chart-drawing]')) && 'charts',
      ].filter(Boolean);
      const now = sheet.outerHTML;
      window.zqStays = !missing.length && now === window.zqLast ? (window.zqStays ?? 0) + 1 : 0;
      window.zqWaits = missing.join(', ') || 'the sheet keeps changing';
      window.zqLast = now;
      return window.zqStays >= 4;
    }, null, { timeout: SLOW, polling: 120 });
  } catch {
    throw new Error(`the sheet did not settle: ${await page.evaluate(() => window.zqWaits)}`);
  }
}

const sheetClip = (page) => page.evaluate(() => {
  const { x, y, width, height } = document.querySelector('#poster-canvas').getBoundingClientRect();
  return { x, y, width, height };
});

/** Takes a picture of the sheet while `css` applies. */
async function pictureWith(page, css) {
  const style = await page.addStyleTag({ content: `${EDITOR_ONLY}{visibility:hidden!important}*{transition:none!important;animation:none!important}${css}` });
  const picture = await page.screenshot({ clip: await sheetClip(page) });
  await style.evaluate((element) => element.remove());
  return picture;
}

/**
 * The words, lines and figures alone, all in one color: a look may change a
 * color, and nothing else about them. What has no color, such as the frame of
 * a block that is not selected, stays without one. The line under a heading is
 * left out: a look draws one of its own there (`misplacedLines`).
 */
export async function inkOf(page) {
  await markWhatIsDrawn(page);
  const blocks = '#poster-canvas > [data-block-id]';
  const picture = await pictureWith(page, `
    [data-postr-look]{display:none!important}
    #poster-canvas{background:#fff!important}
    ${blocks}, ${blocks} *{color:#000!important;background-color:transparent!important;outline-color:transparent!important}
    ${blocks} [data-zq-ink~="line"]{border-color:#000!important}
    ${blocks} [data-zq-ink~="underline"]{border-color:transparent!important}
    ${blocks} [data-zq-ink~="fill"]{fill:#000!important}
    ${blocks} [data-zq-ink~="stroke"]{stroke:#000!important}`);
  await page.evaluate(() => document.querySelectorAll('[data-zq-ink]').forEach((element) => element.removeAttribute('data-zq-ink')));
  return picture;
}

/** Notes on every element of a block which of its line, its fill and its stroke has a color. */
const markWhatIsDrawn = (page) => page.evaluate(() => {
  const isDrawn = (color) => color !== 'none' && !/^rgba\(.*, 0\)$/.test(color);
  for (const element of document.querySelectorAll('#poster-canvas > [data-block-id] *')) {
    const style = getComputedStyle(element);
    const isShape = element instanceof SVGElement && element.closest('[data-block-type="chart"]');
    const sides = ['Top', 'Right', 'Bottom', 'Left'].filter((side) => parseFloat(style[`border${side}Width`]) > 0 && isDrawn(style[`border${side}Color`]));
    const isUnderline = sides.join() === 'Bottom' && element.closest('[data-block-type="heading"]');
    const drawn = [
      sides.length > 0 && (isUnderline ? 'underline' : 'line'),
      isShape && isDrawn(style.fill) && 'fill',
      isShape && isDrawn(style.stroke) && 'stroke',
    ].filter(Boolean);
    if (drawn.length) element.dataset.zqInk = drawn.join(' ');
  }
});

/**
 * What is wrong with the lines under the headings, in words; empty is what we
 * want. A look's line begins where the poster's own does, stays as wide or
 * shorter, and reaches no word that the poster's own line does not touch. The
 * poster's own is clear then, and there again as soon as the look draws none.
 */
export const misplacedLines = (page) => page.evaluate(() => {
  const sheet = document.querySelector('#poster-canvas');
  const unit = sheet.getBoundingClientRect().width / parseFloat(getComputedStyle(sheet).width);
  const near = unit * 0.3;
  const drawn = [...sheet.querySelectorAll('[data-postr-look] [data-piece="headingLines"]')].map((line) => line.getBoundingClientRect());
  const words = [];
  const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const range = document.createRange();
    range.selectNodeContents(walker.currentNode);
    if (walker.currentNode.data.trim() && walker.currentNode.parentElement.closest('[data-block-id]')) words.push(...range.getClientRects());
  }
  const touches = (line) => words.filter((word) => Math.min(line.right, word.right) - Math.max(line.left, word.left) > near && Math.min(line.bottom, word.bottom) - Math.max(line.top, word.top) > near).length;
  const wrong = [];
  for (const heading of sheet.querySelectorAll(':scope > [data-block-type="heading"]')) {
    if (heading.style.transform.includes('rotate')) continue;
    const lined = [...heading.querySelectorAll('*')].find((element) => {
      const style = getComputedStyle(element);
      return parseFloat(style.borderBottomWidth) > 0 && !parseFloat(style.borderTopWidth);
    });
    if (!lined) continue;
    const box = lined.getBoundingClientRect();
    const own = { left: box.left, right: box.right, top: box.bottom - parseFloat(getComputedStyle(lined).borderBottomWidth) * unit, bottom: box.bottom };
    const isClear = /, 0\)$/.test(getComputedStyle(lined).borderBottomColor);
    const line = drawn.find((each) => Math.abs(each.top - own.top) < near && each.left < own.right && each.right > own.left);
    const says = (what) => wrong.push(`${heading.innerText.trim().slice(0, 24)}: ${what}`);
    if (!drawn.length) { if (isClear) says('no line at all'); continue; }
    if (!line) says('the look draws none in the place of its own');
    else if (line.left < own.left - near || line.right > own.right + near) says('the look’s line is wider than its own');
    else if (touches(line) > touches(own)) says('the look’s line touches words');
    if (!isClear) says('its own line shows too');
  }
  return wrong;
});

/**
 * Steps of 255 that a pixel may differ by. The browser draws the soft edge of
 * a shape a little lighter or darker from one picture of a sheet to the next:
 * by 1 step along a figure of an untouched sheet (study-side-title), by 4 in a
 * corner of the editor's dashed warning line (user-figures). Moving a word by
 * a tenth of a pixel already changes its edges by about 25.
 */
const ROUNDING = 8;
/**
 * The corner of a heading's box can be 20 steps apart in one pixel between two
 * pictures of the untouched poster too (study-boxed-headings). The smallest
 * real change, one letter of the smallest words moved by a tenth of a pixel or
 * swapped, alters 64 pixels or more, by up to 64 steps.
 */
const CORNER = { pixels: 3, steps: 24 };

/** How many pixels differ between two pictures and between which corners, and how many of the first carry ink. */
export function compareInk(before, after) {
  const a = decodePNG(before);
  const inked = countInk(a);
  if (before.equals(after)) return { differ: 0, inked, corners: null };
  const b = decodePNG(after);
  if (a.w !== b.w || a.h !== b.h) return { differ: Infinity, inked, corners: null };
  let differ = 0;
  let largest = 0;
  const corners = [Infinity, Infinity, -1, -1];
  for (let y = 0; y < a.h; y += 1) {
    for (let x = 0; x < a.w; x += 1) {
      const [p, q] = [a.rgb(x, y), b.rgb(x, y)];
      const step = Math.max(...[0, 1, 2].map((channel) => Math.abs(p[channel] - q[channel])));
      if (step <= ROUNDING) continue;
      differ += 1;
      largest = Math.max(largest, step);
      corners[0] = Math.min(corners[0], x);
      corners[1] = Math.min(corners[1], y);
      corners[2] = Math.max(corners[2], x);
      corners[3] = Math.max(corners[3], y);
    }
  }
  const isTheBrowsers = differ <= CORNER.pixels && largest <= CORNER.steps;
  return { differ: isTheBrowsers ? 0 : differ, inked, corners };
}

function countInk(picture) {
  let inked = 0;
  for (let y = 0; y < picture.h; y += 1) for (let x = 0; x < picture.w; x += 1) if (picture.rgb(x, y)[0] < 250) inked += 1;
  return inked;
}

/** Every line of words in the title, the names and the headings: where it is on the sheet and in which color it is drawn. */
const headerWords = (page) => page.evaluate((editorOnly) => {
  const sheet = document.querySelector('#poster-canvas').getBoundingClientRect();
  const words = [];
  for (const block of document.querySelectorAll('#poster-canvas > [data-block-id]')) {
    const type = block.dataset.blockType;
    if (!['title', 'authors', 'heading'].includes(type)) continue;
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = walker.currentNode;
      if (!text.textContent.trim() || text.parentElement.closest(editorOnly)) continue;
      const range = document.createRange();
      range.selectNodeContents(text);
      for (const { left, top, width, height } of range.getClientRects()) {
        words.push({ type, text: text.textContent.trim().slice(0, 40), color: getComputedStyle(text.parentElement).color, left: left - sheet.left, top: top - sheet.top, width, height });
      }
    }
  }
  return words;
}, EDITOR_ONLY);

const linear = (value) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4);
const luminance = ([r, g, b]) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/** A line's box is taller than its letters: this share above and below them is left out. */
const AIR = 0.14;

/** For each kind of words the pixel behind them that they stand out from the least. */
export async function contrastOf(page, scale = 1) {
  const words = await headerWords(page);
  const picture = decodePNG(await pictureWith(page, '#poster-canvas > [data-block-id] *{color:transparent!important;-webkit-text-fill-color:transparent!important;background-color:transparent}'));
  const worst = {};
  for (const word of words) {
    const color = luminance(word.color.match(/[\d.]+/g).slice(0, 3).map(Number));
    const [from, to] = [word.top + word.height * AIR, word.top + word.height * (1 - AIR)].map((y) => Math.round(y * scale));
    for (let y = Math.max(0, from); y < Math.min(picture.h, to); y += 1) {
      for (let x = Math.max(0, Math.round(word.left * scale)); x < Math.min(picture.w, (word.left + word.width) * scale); x += 1) {
        const found = ratio(color, luminance(picture.rgb(x, y)));
        if (!worst[word.type] || found < worst[word.type].ratio) worst[word.type] = { ratio: Math.round(found * 100) / 100, text: word.text, color: word.color };
      }
    }
  }
  return worst;
}

/**
 * The sheet's own HTML with attributes and styles in the order of their names
 * (a color that was changed and changed back moves to the end of the list),
 * and without the random names inside charts.
 */
export const markupOf = (page, selector) => page.evaluate((sheetSelector) => {
  const canon = (node) => {
    if (node.nodeType === 3) return node.textContent;
    if (node.nodeType !== 1) return '';
    const inOrder = (name, value) => (name === 'style' ? value.split(/;\s*/).filter(Boolean).sort().join('; ') : value);
    const attributes = [...node.attributes].map(({ name, value }) => `${name}="${inOrder(name, value)}"`).sort().join(' ');
    return `<${node.tagName.toLowerCase()} ${attributes}>${[...node.childNodes].map(canon).join('')}</${node.tagName.toLowerCase()}>`;
  };
  return canon(document.querySelector(sheetSelector)).replace(/plot-[\w-]+/g, 'plot');
}, selector);

/** The drawing of a look alone, without the marks that fading in and dragging leave on it. Null on a plain poster. */
export const layerOf = (page, selector) => page.evaluate((sheetSelector) => {
  const layer = document.querySelector(`${sheetSelector} [data-postr-look]`)?.cloneNode(true);
  if (!layer) return null;
  for (const element of layer.querySelectorAll('*')) {
    element.removeAttribute('class');
    for (const name of ['opacity', 'transition', 'animation', 'transform-origin']) element.style.removeProperty(name);
    if (!element.getAttribute('style')) element.removeAttribute('style');
  }
  return layer.innerHTML;
}, selector);

/** What of Postr's own a printed sheet carries, and whether the look is on it. */
export const marksOn = (popup) => popup.evaluate(() => {
  const root = document.querySelector('#poster-print-root');
  return {
    look: root.querySelectorAll('[data-postr-look] [data-piece]').length > 0,
    logo: root.querySelector('[data-block-id="__postr_ack_mark__"]') !== null,
    reference: root.querySelector('[data-postr-ack-reference]') !== null,
    cornerLine: root.querySelector('[class^="postr-attribution"]') !== null,
  };
});
