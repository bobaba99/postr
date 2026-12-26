#!/usr/bin/env node
/**
 * glow-up-check.mjs — a look (Glow up, docs/features/2026-12-24-glow-up.md)
 * lies under a poster and changes a few colors. This opens posters in the
 * real editor, puts every look on them the way a person does, and measures
 * that nothing else happened, on the sheet and in the PDF's document.
 *
 * ENTRY POINTS: the Glow up tab, "Glow up my poster" and the looks in it, Undo,
 *   and Save PDF in the top bar. The person holds a term, so Save PDF prints a
 *   dressed poster with its look; for PLAIN the person has bought nothing.
 *
 * POSTERS: lib/printPathPosters.mjs (templates, long titles, figures, tables,
 *   charts, many authors, an upright sheet) and lib/glowUpPosters.mjs (a
 *   title in a side column, dark paper, boxed headings, words colored by
 *   hand, a grave title, text down to the margin).
 *
 * CLAIMS (each OBSERVED or not; any observed one fails the run)
 *   MOVE      a block, a line break or a line of words in another place than
 *             on the plain poster, in the editor or in the print document
 *             (readSheet and compareSheets of lib/printPathRead.mjs, compared
 *             at 0: both are read in one browser)
 *   INK       a word, a line or a figure drawn differently: with the look
 *             hidden and everything in one color, a pixel differs
 *   LINE      the look's line under a heading stands in another place than the
 *             poster's own, or both show, or neither does
 *   CONTRAST  words in the title, the names or a heading that stand out less
 *             than 4.5 to 1 from the worst pixel behind them, where the plain
 *             poster's did not
 *   FIRST     the first click chose another look or topic than the study's
 *   UNDO      undoing the clicks leaves something of the look behind
 *   MARKS     the PDF with the look lacks it or carries one of Postr's marks,
 *             or the plain poster's PDF lacks one
 *   PLAIN     the free PDF of a dressed poster is another document than the
 *             plain poster's
 *   LOAD      a plain poster loads the drawings before anybody points at the
 *             tab
 *   TAB       the Glow up tab stands elsewhere than right above Export, its
 *             words are wrapped or cut off, another tab glows too, its light
 *             is missing or moves, or a low window cuts off the last tab
 *   WORDS     with the pieces of the look clickable, a click on a word, a
 *             figure, a table or a logo reaches a piece and not the block
 *   PICK      a click on a piece picks another one or none, a piece offers
 *             less than 8 px to hit, or the name of a picked one lies on words
 *   DRAG      the drawing leaves the pointer while it is dragged, or stays
 *             between its two places afterwards, on a sheet of three sizes
 *   ERROR     the page threw
 * CONTROLS (a failed one ends the run with 2): the same sheet read twice is
 *   equal; a block moved by one unit shows in MOVE and in INK; white words on
 *   white show in CONTRAST; a look moved by one unit shows in LINE; every look
 *   really paints; the computer is fast
 *   enough for the sign-in library (see TOO_BUSY).
 *
 * WHAT IT CANNOT SEE: whether a drawing is beautiful; a printer. PLAIN and
 *   MARKS read the print window's document, and its layout is
 *   print-path-check.mjs's.
 *
 * Run:   cd apps/web && node scripts/glow-up-check.mjs [--only study-cats,user-tables] [--part pieces]
 *        --only takes posters; --part takes the jobs whose name holds that word
 *        POSTR_SERVE=preview looks at the production build (`npm run build` first), all but WORDS, PICK and DRAG
 * Exit:  0 clean, 1 a claim observed, 2 a control or the instrument failed.
 */
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { log, openEditor, REPO, sleep, startHarness, switchesOff, switchOffReason } from './lib/editorHarness.mjs';
import { POSTERS, prepAssets } from './lib/printPathPosters.mjs';
import { compareSheets, readSheet } from './lib/printPathRead.mjs';
import { prepareTiming } from './lib/pptxTiming.mjs';
import { STUDIES } from './lib/glowUpPosters.mjs';
import { dragDrawing, drawingsOf, takenFromBlocks, targetsOf, wearDrawing, wordsUnderName } from './lib/glowUpPieces.mjs';
import { PANEL, glowUp, openGlowUp } from './lib/glowUpTab.mjs';
import { compareInk, contrastOf, inkOf, marksOn, markupOf, misplacedLines, pagesAtOnce, settled, SLOW, TOO_BUSY } from './lib/glowUpRead.mjs';

const PORT = 5900;
/** The addresses of the drawings: the files of the dev server, and the one file of the production build. */
const DRAWINGS = /glowup\/(parts|topics|drawing)|assets\/parts-/;
/** As the panel names them, in the order a person might try them. Day is on after the first click. */
const LOOKS = ['Night', 'Close-up', 'Quiet', 'Day'];
/** The least that small words need (WCAG 2, AA). */
const READABLE = 4.5;
/** Pixels. The panel's switches and colors reach every piece too; this is for the hand on the poster. */
const EASY_TO_HIT = 8;
/** Pixels between two readings of a moving drawing that count as the same. */
const HELD = 1.5;
/** Editors open at once: more only makes a busy computer slower. */
const AT_ONCE = pagesAtOnce(4);
const SHEET = '#poster-canvas';
const PRINTED_SHEET = '#poster-print-root #poster-canvas';
/** Postr's small logo, a block of its own (export/ackBlock.ts). */
const LOGO = '__postr_ack_mark__';
const CLAIMS = ['MOVE', 'INK', 'LINE', 'CONTRAST', 'FIRST', 'UNDO', 'MARKS', 'PLAIN', 'LOAD', 'TAB', 'WORDS', 'PICK', 'DRAG', 'ERROR'];

const argument = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const only = argument('--only')?.split(',') ?? null;
const part = argument('--part');
const seen = Object.fromEntries(CLAIMS.map((claim) => [claim, []]));
const counts = { looks: 0, inked: 0, lines: 0, worst: {}, asked: 0, picked: 0, drawings: 0, smallest: Infinity };
const controlFails = [];
const see = (claim, what) => seen[claim].push(what);

const off = switchesOff(['GLOW_UP_ENABLED']);
if (off.length) {
  process.stdout.write(`[skipped] ${switchOffReason(off)}\n`);
  process.exit(0);
}

const read = (page, posterW, sheetSel = SHEET) => page.evaluate(readSheet, { sheetSel, posterW, hidePrompts: true });

async function open(h, poster, assets, prepare) {
  const requested = [];
  const editor = await openEditor(h, {
    viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, poster: poster.size, rowTitle: poster.id,
    editDoc: (doc) => ({ ...doc, ...poster.build(assets) }),
    prepare: async (context) => {
      context.setDefaultTimeout(SLOW);
      context.setDefaultNavigationTimeout(SLOW);
      context.on('request', (request) => requested.push(request.url()));
      await prepare?.(context);
    },
  });
  await settled(editor.page);
  return { ...editor, requested };
}

const panel = (page) => page.locator(PANEL);

async function pickLook(page, name) {
  await panel(page).getByRole('button', { name: new RegExp(`^${name}\\b`) }).first().click();
  await page.mouse.move(5, 895);
  await settled(page);
}

/** The document the print window was written. */
async function printed(page, posterW, press = () => page.locator('[data-postr-topbar-print]').click()) {
  const opening = page.waitForEvent('popup');
  await press();
  const popup = await opening;
  await popup.waitForSelector(PRINTED_SHEET, { state: 'attached' });
  const result = { sheet: await read(popup, posterW, PRINTED_SHEET), markup: await markupOf(popup, PRINTED_SHEET), marks: await marksOn(popup) };
  await popup.close();
  return result;
}

function checkSame(where, plain, now) {
  const { boxes, wraps, linePos, missing, worstBox, worstLine } = compareSheets(plain, now, 0);
  if (boxes.length || wraps.length || linePos.length || missing.length) {
    see('MOVE', `${where}: ${boxes.length} boxes (${worstBox} in), ${wraps.length} line breaks, ${linePos.length} lines (${worstLine} in), missing ${missing.length} ${JSON.stringify(boxes[0] ?? wraps[0] ?? linePos[0] ?? missing[0]).slice(0, 160)}`);
  }
}

function checkContrast(where, plain, now) {
  for (const [type, { ratio, text, color }] of Object.entries(now)) {
    if (ratio < READABLE && ratio < (plain[type]?.ratio ?? READABLE)) see('CONTRAST', `${where}: ${type} "${text}" ${color} at ${ratio}`);
    if (ratio < (counts.worst[type]?.ratio ?? Infinity)) counts.worst[type] = { ratio, where };
  }
}

/** Two pictures that differ stay on the disk, to look at. */
function keepPictures(where, ...pictures) {
  const folder = mkdtempSync(join(tmpdir(), 'postr-glow-up-ink-'));
  pictures.forEach((picture, index) => writeFileSync(join(folder, `${where.replace(/\W+/g, '-')}-${index ? 'look' : 'plain'}.png`), picture));
  return folder;
}

async function checkLook(page, poster, name, plain) {
  const where = `${poster.id} ${name}`;
  const now = await read(page, poster.size.w);
  checkSame(where, plain.sheet, now);
  const ink = await inkOf(page);
  const { differ, inked, corners } = compareInk(plain.ink, ink);
  if (differ) see('INK', `${where}: ${differ} of ${inked} inked pixels, between ${corners}; pictures: ${keepPictures(where, plain.ink, ink)}`);
  for (const line of await misplacedLines(page)) see('LINE', `${where}: ${line}`);
  checkContrast(where, plain.contrast, await contrastOf(page));
  if (!(await page.locator('#poster-canvas [data-postr-look] [data-piece]').count())) controlFails.push(`${where}: the look painted nothing`);
  counts.looks += 1;
  counts.inked += inked;
  counts.lines += now.blocks.reduce((sum, block) => sum + block.lines.length, 0);
}

async function checkFirstClick(page, poster) {
  await glowUp(page);
  await page.mouse.move(5, 895);
  await settled(page);
  if (!poster.first) return;
  const wordsOn = async (label, chosen) => (await panel(page).getByRole('group', { name: label, exact: true }).locator(chosen).first().innerText()).trim();
  const look = await wordsOn('LOOK', '[aria-pressed="true"]');
  const topic = await wordsOn('TOPIC', 'button');
  if (look !== poster.first.look || !topic.startsWith(poster.first.topic)) see('FIRST', `${poster.id}: ${look}, ${topic}, expected ${poster.first.look}, ${poster.first.topic}`);
}

async function checkPoster(h, assets, poster) {
  const { context, page, state, requested } = await open(h, poster, assets);
  try {
    const plain = { sheet: await read(page, poster.size.w), ink: await inkOf(page), contrast: await contrastOf(page), markup: await markupOf(page, SHEET) };
    const again = compareSheets(plain.sheet, await read(page, poster.size.w), 0);
    const { differ } = compareInk(plain.ink, await inkOf(page));
    if (again.boxes.length || again.linePos.length || differ) controlFails.push(`${poster.id}: two readings of one sheet differ (${differ} pixels)`);
    if (requested.some((url) => DRAWINGS.test(url))) see('LOAD', poster.id);
    const plainPrint = await printed(page, poster.size.w);
    checkFreeMarks(`${poster.id} plain`, plainPrint.marks, plain.sheet);

    await checkFirstClick(page, poster);
    await checkLook(page, poster, 'first', plain);
    const paid = await printed(page, poster.size.w);
    checkSame(`${poster.id} printed`, plainPrint.sheet, withoutLogo(paid.sheet, plainPrint.sheet));
    if (!paid.marks.look || paid.marks.logo || paid.marks.reference || paid.marks.cornerLine) see('MARKS', `${poster.id} dressed: ${JSON.stringify(paid.marks)}`);

    for (const name of LOOKS) {
      await pickLook(page, name);
      await checkLook(page, poster, name, plain);
    }
    await checkUndo(page, poster, plain);
    checkErrors(poster.id, state.errors);
  } finally {
    await context.close().catch(() => {});
  }
}

/** A free PDF carries every mark of Postr's that the poster has. A full sheet has no place for the logo (export/ackBlock.ts). */
function checkFreeMarks(where, marks, sheet) {
  const hasLogo = sheet.blocks.some(({ id }) => id === LOGO);
  if (marks.look || marks.logo !== hasLogo || !marks.cornerLine) see('MARKS', `${where}: ${JSON.stringify(marks)}, logo on the sheet: ${hasLogo}`);
}

/** Postr's logo leaves a paid print, and the credit leaves the last lines of the references: both are MARKS' business. */
function withoutLogo(paid, plain) {
  const logo = plain.blocks.filter(({ id }) => id === LOGO);
  const blocks = paid.blocks.map((block) => (block.type === 'references' ? plain.blocks.find(({ id }) => id === block.id) : block));
  return { ...paid, blocks: [...blocks, ...logo] };
}

/** What the page threw is a claim. The sign-in library's own timeout says that the run has to be repeated. */
function checkErrors(where, errors) {
  const thrown = errors.filter((error) => !TOO_BUSY.test(error));
  if (thrown.length) see('ERROR', `${where}: ${thrown[0]}`);
  else if (errors.length) controlFails.push(`${where}: the computer is too busy, run it again (${errors[0]})`);
}

/** One press of Undo for each click. One more would undo what the editor did when the poster opened: fit an image's box to its file. */
async function checkUndo(page, poster, plain) {
  for (let presses = 0; presses < LOOKS.length + 1; presses += 1) {
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await sleep(60);
  }
  await page.mouse.move(5, 895);
  await settled(page);
  if ((await markupOf(page, SHEET)) !== plain.markup) see('UNDO', poster.id);
}

/** Somebody who has bought nothing dresses the poster and takes the plain PDF. */
async function checkPlainPdf(h, assets, poster) {
  const { context, page } = await open(h, poster, assets, (opened) => prepareTiming(opened, { pack: 0 }));
  try {
    const plain = await printed(page, poster.size.w);
    await checkFirstClick(page, poster);
    const free = await printed(page, poster.size.w, async () => {
      await page.locator('[data-postr-topbar-print]').click();
      await page.getByRole('button', { name: /^Save the plain PDF/ }).click();
    });
    if (free.markup !== plain.markup) see('PLAIN', `${poster.id}: ${free.markup.length} and ${plain.markup.length} characters`);
    checkFreeMarks(`${poster.id} free`, free.marks, await read(page, poster.size.w));
    if (!(await page.locator('#poster-canvas [data-postr-look]').count())) see('PLAIN', `${poster.id}: the look left the editor`);
  } finally {
    await context.close().catch(() => {});
  }
}

/** A wrong poster has to be noticed: a block one unit further, white words on white, and a look one unit further down. */
async function checkControls(h, assets, poster) {
  const { context, page } = await open(h, poster, assets);
  try {
    const [sheet, ink] = [await read(page, poster.size.w), await inkOf(page)];
    await page.evaluate(() => {
      const block = document.querySelector('#poster-canvas > [data-block-type="heading"]');
      block.style.left = `${parseFloat(block.style.left) + 1}px`;
      document.querySelector('#poster-canvas > [data-block-type="title"]').insertAdjacentHTML('beforeend', '<style>#poster-canvas > [data-block-type="title"] *{color:#fff!important}</style>');
    });
    if (!compareSheets(sheet, await read(page, poster.size.w), 0).boxes.length) controlFails.push('a block moved by one unit is not seen by MOVE');
    if (!compareInk(ink, await inkOf(page)).differ) controlFails.push('a block moved by one unit is not seen by INK');
    if (!((await contrastOf(page)).title?.ratio < 1.5)) controlFails.push('white words on white are not seen by CONTRAST');
    await checkFirstClick(page, { ...poster, first: null });
    await page.addStyleTag({ content: '#poster-canvas [data-postr-look]{translate:0 1px}' });
    if (!(await misplacedLines(page)).length) controlFails.push('a look moved by one unit is not seen by LINE');
  } finally {
    await context.close().catch(() => {});
  }
}

/** The heights of a laptop's window, down to a very low one. */
const HEIGHTS = [900, 720, 600, 540, 500];

async function checkTab(h, assets, poster) {
  const { context, page } = await open(h, poster, assets);
  const readTabs = () => page.evaluate(() => [...document.querySelectorAll('[data-postr-tab]')].map((tab) => {
    const words = document.createRange();
    words.selectNodeContents(tab);
    const [line, ...more] = words.getClientRects();
    const { right, bottom } = tab.getBoundingClientRect();
    const style = getComputedStyle(tab);
    return { name: tab.firstChild.textContent, isOneLine: more.length === 0, isCut: line.right > right, bottom, light: style.textShadow, moves: style.animationName !== 'none' || tab.getAnimations().length > 0 };
  }));
  try {
    for (const when of ['closed', 'open']) {
      if (when === 'open') await openGlowUp(page);
      const tabs = await readTabs();
      const at = tabs.findIndex(({ name }) => name === 'glow up');
      const glow = tabs[at];
      log(`   tab ${when}: ${tabs.map(({ name }) => name).join(', ')}; light ${glow?.light}`);
      if (tabs[at + 1]?.name !== 'export' || at + 2 !== tabs.length) see('TAB', `${when}: the tabs are ${tabs.map(({ name }) => name).join(', ')}`);
      if (!glow.isOneLine || glow.isCut) see('TAB', `${when}: its words are wrapped or cut off`);
      if (glow.light === 'none' || glow.moves) see('TAB', `${when}: light ${glow.light}, moves: ${glow.moves}`);
      const others = tabs.filter(({ name, light }) => name !== 'glow up' && light !== 'none');
      if (others.length) see('TAB', `${when}: ${others.map(({ name }) => name).join(', ')} glow too`);
    }
    for (const height of HEIGHTS) {
      await page.setViewportSize({ width: 1440, height });
      await sleep(250);
      const last = (await readTabs()).at(-1);
      // Rows that give way to a low window can end a hundredth of a pixel past its edge.
      if (Math.round(last.bottom) > height) see('TAB', `a window of ${height} px ends above the end of ${last.name} (${last.bottom})`);
    }
  } finally {
    await context.close().catch(() => {});
  }
}

/** Clicks and drags the pieces of every look, as somebody does who wants one of them changed. */
async function checkPieces(h, assets, poster) {
  const { context, page, state } = await open(h, poster, assets);
  try {
    await checkFirstClick(page, poster);
    for (const name of LOOKS) {
      await panel(page).getByRole('button', { name: 'Look', exact: true }).click();
      await pickLook(page, name);
      await checkClicks(page, `${poster.id} ${name}`);
    }
    for (const zoom of ['fit', 'larger', 'smaller']) await checkDrag(page, `${poster.id} ${zoom}`, zoom);
    checkErrors(`${poster.id} pieces`, state.errors);
  } finally {
    await context.close().catch(() => {});
  }
}

async function checkClicks(page, where) {
  await page.waitForSelector('[data-postr-look-editing]', { state: 'attached' });
  const { asked, taken } = await takenFromBlocks(page);
  counts.asked += asked;
  if (taken.length) see('WORDS', `${where}: ${taken.length} of ${asked} points, ${taken.slice(0, 3).join('; ')}`);
  for (const { piece, size, x, y } of await targetsOf(page)) {
    // The bars of a chart are the chart's, and the panel has their switch.
    if (piece === 'chartColors') continue;
    counts.smallest = Math.min(counts.smallest, size);
    if (size < EASY_TO_HIT) see('PICK', `${where}: ${piece} is ${size} px where it is thickest`);
    if (!size) continue;
    await page.mouse.click(x, y);
    const row = page.locator(`[data-postr-glow-piece="${piece}"]`);
    const { name, covered } = await wordsUnderName(page);
    counts.picked += 1;
    if (!name || !(await row.count())) see('PICK', `${where}: a click on ${piece} picks ${name ?? 'nothing'}`);
    if (covered.length) see('PICK', `${where}: the name of ${piece} lies on ${covered.join(', ')}`);
    await page.keyboard.press('Escape');
  }
}

/** Every drawing can be clicked on the poster. Safari finds shapes in its own way, and six posters show few of the drawings. */
async function checkDrawings(h, assets, poster) {
  const { context, page, state } = await open(h, poster, assets);
  try {
    await checkFirstClick(page, { ...poster, first: null });
    await page.waitForSelector('[data-postr-look-editing]', { state: 'attached' });
    for (const drawing of await drawingsOf(page)) {
      await wearDrawing(page, drawing);
      const [target] = await targetsOf(page, 'drawing');
      if (!target) continue; // no room for this one on the poster
      if (target.size >= EASY_TO_HIT) counts.drawings += 1;
      else see('PICK', `${drawing.topic} ${drawing.version} in ${drawing.id}: the drawing is ${target.size} px where it is thickest`);
    }
    checkErrors('drawings', state.errors);
  } finally {
    await context.close().catch(() => {});
  }
}

const ZOOM_BUTTON = { larger: 'Zoom in', smaller: 'Zoom out' };

async function checkDrag(page, where, zoom) {
  for (let presses = 0; zoom !== 'fit' && presses < 3; presses += 1) await page.getByRole('button', { name: ZOOM_BUTTON[zoom] }).click();
  await settled(page);
  // A narrow title column has no room for the drawing.
  if (!(await page.locator('[data-postr-look] [data-piece="drawing"]').count())) return;
  for (const share of [0.2, 0.8]) {
    const { away, shift } = await dragDrawing(page, share);
    if (away > HELD) see('DRAG', `${where}: ${Math.round(away * 10) / 10} px away from the pointer`);
    if (shift !== 'none') see('DRAG', `${where}: stays ${shift} beside its place`);
  }
}

/** The first page makes the server read hundreds of files. One page asks for them, with patience, so that the jobs find them ready. */
async function warmUp(page, base) {
  await page.goto(`${base}/`, { timeout: 5 * 60_000, waitUntil: 'domcontentloaded' });
  await page.evaluate(() => Promise.all(['/src/pages/Editor.tsx', '/src/glowup/parts.ts', '/src/export/posterContent.ts'].map((path) => import(path).then(() => null))));
}

/** Runs the jobs, a few at a time; a job that breaks down is the instrument's failure and the others go on. */
async function runAll(jobs) {
  const waiting = [...jobs];
  const worker = async () => {
    for (let job = waiting.shift(); job; job = waiting.shift()) {
      const started = Date.now();
      try {
        await job.run();
        log(`   ${job.name}: ${Math.round((Date.now() - started) / 1000)} s`);
      } catch (error) {
        controlFails.push(`${job.name}: ${String(error).slice(0, 300)}`);
        log(`!! ${job.name}: ${String(error).slice(0, 300)}`);
      }
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
}

const h = await startHarness({ name: 'glow-up-check', port: PORT });
try {
  const helper = await h.browser.newContext();
  helper.setDefaultNavigationTimeout(SLOW);
  const page = await helper.newPage();
  const assets = await prepAssets(page, h.docBase, REPO);
  if (h.serve === 'dev') await warmUp(page, h.base);
  await helper.close();
  const posters = [...STUDIES, ...POSTERS].filter(({ id }) => !only || only.includes(id));
  const [first = STUDIES[0]] = posters;
  // Where a piece stands is asked of the app's own modules, which the production build does not hand out.
  const forPieces = posters.filter(({ id }) => h.serve === 'dev' && ['study-cats', 'study-side-title', 'study-upright', 'study-boxed-headings', 'user-tables', 'user-figures'].includes(id));
  const withChart = posters.filter(({ id }) => ['study-cats', 'study-grave', 'user-charts', 'user-tables'].includes(id));
  const jobs = [
    { name: 'controls', run: () => checkControls(h, assets, first) },
    { name: 'tab', run: () => checkTab(h, assets, first) },
    ...posters.map((poster) => ({ name: poster.id, run: () => checkPoster(h, assets, poster) })),
    ...withChart.map((poster) => ({ name: `${poster.id} free`, run: () => checkPlainPdf(h, assets, poster) })),
    ...forPieces.map((poster) => ({ name: `${poster.id} pieces`, run: () => checkPieces(h, assets, poster) })),
    ...(forPieces.length ? [{ name: 'pieces of every topic', run: () => checkDrawings(h, assets, forPieces[0]) }] : []),
  ];
  await runAll(jobs.filter(({ name }) => !part || name.includes(part)));
  for (const claim of CLAIMS) {
    process.stdout.write(`[${seen[claim].length ? 'OBSERVED' : 'not observed'} ${claim}]${seen[claim].length ? ` ${seen[claim].length}` : ''}\n`);
    for (const what of seen[claim].slice(0, 12)) process.stdout.write(`    ${what}\n`);
  }
  const worst = Object.entries(counts.worst).map(([type, { ratio, where }]) => `${type} ${ratio} (${where})`).join(', ');
  const pieces = counts.picked ? ` ${counts.picked} pieces clicked, the thinnest ${counts.smallest} px; ${counts.drawings} drawings within reach; ${counts.asked} points of words and figures.` : '';
  process.stdout.write(`${posters.length} posters, ${counts.looks} dressed sheets, ${counts.lines} lines of words, ${(counts.inked / 1e6).toFixed(2)} million inked pixels. Lowest contrast: ${worst}.${pieces}\n`);
  for (const fail of controlFails) process.stdout.write(`[ERROR control] ${fail}\n`);
} finally {
  await h.stop();
}
process.exit(controlFails.length ? 2 : CLAIMS.some((claim) => seen[claim].length) ? 1 : 0);
