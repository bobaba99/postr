/**
 * What scripts/glow-up-check.mjs asks of the pieces of a look, which people
 * can click on the poster: whether words, figures and logos still get their
 * own clicks (`takenFromBlocks`), how easily each piece is hit (`targetsOf`)
 * and each of the drawings (`drawingsOf`, `wearDrawing`),
 * what lies under the name of a picked one (`wordsUnderName`), and whether
 * the drawing stays under the pointer (`dragDrawing`). Everything is read
 * from what the browser finds at a point of the screen.
 */

/** Leaves `linesOf(block)` in the page: the boxes of a block's lines of words, without the free paper beside them. */
const bringLinesOf = (page) => page.evaluate(() => {
  window.zqLinesOf = (block) => {
    const texts = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const lines = [];
    while (texts.nextNode()) {
      range.selectNodeContents(texts.currentNode);
      lines.push(...[...range.getClientRects()].filter(({ width, height }) => width > 1 && height > 1));
    }
    return lines;
  };
});

/**
 * Points of words, figures, tables and logos where a click reaches something
 * else than on the same sheet without the pieces, and how many were asked.
 */
export const takenFromBlocks = async (page) => {
  await bringLinesOf(page);
  return page.evaluate(() => {
    const sheet = document.querySelector('#poster-canvas');
    const pieces = sheet.querySelector('[data-postr-look-editing]');
    const across = ({ left, top, width, height }, columns, rows) => Array.from({ length: columns * rows }, (_, index) => ({
      x: left + (width * ((index % columns) + 0.5)) / columns,
      y: top + (height * (Math.floor(index / columns) + 0.5)) / rows,
    }));
    const pointsOf = (block) => {
      const words = window.zqLinesOf(block).flatMap((line) => across(line, 12, 1));
      const isWhole = ['chart', 'image', 'table', 'logo'].includes(block.dataset.blockType);
      return (isWhole ? [...words, ...across(block.getBoundingClientRect(), 9, 9)] : words).map((point) => ({ ...point, type: block.dataset.blockType }));
    };
    const points = [...sheet.querySelectorAll(':scope > [data-block-id]')].flatMap(pointsOf);
    const reached = () => points.map(({ x, y }) => document.elementFromPoint(x, y)?.closest('[data-block-id]') ?? null);
    const now = reached();
    pieces.style.display = 'none';
    const before = reached();
    pieces.style.display = '';
    const taken = points.filter((_, index) => before[index] && before[index] !== now[index]);
    return { asked: before.filter(Boolean).length, taken: taken.map(({ x, y, type }) => `${type} at ${Math.round(x)}, ${Math.round(y)}`) };
  });
};

/** Pixels. A piece as thick as this is easy to hit, and nobody has to know by how much. */
const THICK = 24;

/**
 * For each piece: a point where it is easy to hit, and how many pixels it
 * measures there, both ways, up to THICK. Where a piece stands is asked of
 * the app: parts of a drawing can lie far outside of what is seen of them.
 * With `only`, that piece alone.
 */
export const targetsOf = (page, only = null) => page.evaluate(async ([thick, wanted]) => {
  const { useGlowUpStore } = await import('/src/glowup/glowUpStore.ts');
  const { pieces } = useGlowUpStore.getState().drawn;
  const sheet = document.querySelector('#poster-canvas');
  const place = sheet.getBoundingClientRect();
  const zoom = place.width / sheet.offsetWidth;
  const pieceAt = (x, y) => document.elementFromPoint(x, y)?.closest('.postr-glow-shape')?.dataset.piece ?? null;
  const thicknessAt = (piece, x, y) => {
    for (let reach = 0; reach < thick / 2; reach += 1) {
      if ([[-reach, 0], [reach, 0], [0, -reach], [0, reach]].some(([dx, dy]) => pieceAt(x + dx, y + dy) !== piece)) return Math.max(0, 2 * reach - 1);
    }
    return thick;
  };
  const [columns, rows] = [40, 15];
  const across = ([left, top, right, bottom]) => Array.from({ length: columns * rows }, (_, index) => [
    place.left + zoom * (left + ((right - left) * ((index % columns) + 0.5)) / columns),
    place.top + zoom * (top + ((bottom - top) * (Math.floor(index / columns) + 0.5)) / rows),
  ]);
  return Object.entries(pieces).filter(([piece, boxes]) => boxes.length && (!wanted || piece === wanted)).map(([piece, boxes]) => {
    let best = { piece, size: 0 };
    for (const [x, y] of boxes.flatMap(across)) {
      const size = thicknessAt(piece, x, y);
      if (size > best.size) best = { piece, size, x, y };
      if (size === thick) break;
    }
    return best;
  });
}, [THICK, only]);

/** Every drawing of every topic, in the two looks that draw it in their own ways. */
export const drawingsOf = (page) => page.evaluate(async () => {
  const [{ TOPICS }, { versionsOf }] = await Promise.all([import('/src/glowup/topics/index.ts'), import('/src/glowup/drawing/versions.ts')]);
  return Object.entries(TOPICS).flatMap(([topic, drawn]) =>
    Array.from({ length: versionsOf(drawn, 'drawing') }, (_, version) => ['day', 'closeup'].map((id) => ({ id, topic, version }))).flat());
});

/** Puts one of them on the poster and waits until the sheet and its clickable shapes show it. */
export const wearDrawing = (page, { id, topic, version }) => page.evaluate(async (chosen) => {
  const { wear, wornLook } = await import('/src/glowup/wear.ts');
  wear({ ...wornLook(), id: chosen.id, topic: chosen.topic, topicFromTitle: false, versions: { drawing: chosen.version || undefined } });
  for (let frame = 0; frame < 2; frame += 1) await new Promise((done) => { requestAnimationFrame(done); });
}, { id, topic, version });

/** What the name above the sheet says, and the words it lies on. */
export const wordsUnderName = async (page) => {
  await bringLinesOf(page);
  return page.evaluate(() => {
    const name = document.querySelector('.postr-glow-name');
    if (!name) return { name: null, covered: [] };
    const place = name.getBoundingClientRect();
    const isUnder = (line) => line.left < place.right && line.right > place.left && line.top < place.bottom && line.bottom > place.top;
    const blocks = [...document.querySelectorAll('#poster-canvas > [data-block-id]')];
    return { name: name.textContent, covered: blocks.filter((block) => window.zqLinesOf(block).some(isUnder)).map((block) => block.dataset.blockType) };
  });
};

/**
 * Scrolls the drawing to the middle of the window. The frame around the sheet
 * is scrolled by hand: Firefox stays where it is when a part of an SVG is
 * asked to scroll into view.
 */
const bringDrawingToMiddle = (page) => page.evaluate(() => {
  const drawing = document.querySelector('[data-postr-look] [data-piece="drawing"]').getBoundingClientRect();
  let frame = document.querySelector('#poster-canvas').parentElement;
  while (frame.parentElement && !['auto', 'scroll'].includes(getComputedStyle(frame).overflowX)) frame = frame.parentElement;
  const place = frame.getBoundingClientRect();
  frame.scrollBy({
    left: (drawing.left + drawing.right - place.left - place.right) / 2,
    top: (drawing.top + drawing.bottom - place.top - place.bottom) / 2,
    behavior: 'instant',
  });
});

const STEPS = 12;

/**
 * Drags the drawing to this share of the sheet's width, or as far as the
 * window shows, and lets it go. Returns how far its frame moved away from the
 * pointer on the way, in pixels, and what shift is left on the drawing.
 */
export async function dragDrawing(page, toShare) {
  await bringDrawingToMiddle(page);
  // The first one: while the app takes its picture for the dashboard, a copy with the same id hides at the end of the page.
  const sheet = await page.locator('#poster-canvas').first().boundingBox();
  const { width } = page.viewportSize();
  const toX = Math.max(400, Math.min(width - 20, sheet.x + sheet.width * toShare));
  const [{ x, y }] = await targetsOf(page, 'drawing');
  const middle = () => page.evaluate(() => {
    const { left, right } = document.querySelector('[data-postr-look-editing] [data-frame]').getBoundingClientRect();
    return (left + right) / 2;
  });
  await page.mouse.click(x, y);
  const held = (await middle()) - x;
  await page.mouse.move(x, y);
  await page.mouse.down();
  const away = [];
  for (let step = 1; step <= STEPS; step += 1) {
    const now = x + ((toX - x) * step) / STEPS;
    await page.mouse.move(now, y);
    away.push(Math.abs((await middle()) - now - held));
  }
  await page.mouse.up();
  await page.waitForTimeout(500);
  const shift = await page.evaluate(() => getComputedStyle(document.querySelector('[data-postr-look] [data-piece="drawing"]')).translate);
  return { away: Math.max(...away), shift };
}
