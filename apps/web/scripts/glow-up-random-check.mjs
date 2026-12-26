#!/usr/bin/env node
/**
 * glow-up-random-check.mjs — somebody who clicks everything: random clicks,
 * drags, keys and names in the Glow up panel and on the pieces of a look
 * (docs/features/2026-12-24-glow-up.md), in the real editor. A seed always
 * takes the same steps, so a round that fails can be watched again.
 *
 * CLAIMS (each observed one is printed; any fails the run)
 *   MOVED    a word, a line break or a figure stands in another place than on
 *            the plain poster, or is drawn differently with the look hidden
 *   THROWN   the page threw
 *   SAVED    the saved look has a field or a size that no look has, or the
 *            sheet wears a look and the saved poster has none
 *   RELOAD   opened again, the poster wears another drawing than before
 *   UNDO     Undo, pressed to the start, leaves something of the look behind
 * CONTROL (a failed one ends the run with 2): every round makes at least 5
 *   steps of Undo, so its clicks hit something. That a moved word or a changed
 *   pixel would show is glow-up-check.mjs's control.
 *
 * Run:   cd apps/web && node scripts/glow-up-random-check.mjs [--only study-cats,user-figures] [--seeds 1,2] [--steps 80]
 *        POSTR_SERVE=preview uses the production build (`npm run build` first), which is many times faster
 * Exit:  0 clean, 1 a claim observed, 2 the control or the instrument failed.
 */
import { openEditor, REPO, sleep, startHarness, switchesOff, switchOffReason } from './lib/editorHarness.mjs';
import { STUDIES } from './lib/glowUpPosters.mjs';
import { clickAnything } from './lib/glowUpRandom.mjs';
import { compareInk, inkOf, layerOf, markupOf, pagesAtOnce, settled, SLOW, TOO_BUSY } from './lib/glowUpRead.mjs';
import { POSTERS, prepAssets } from './lib/printPathPosters.mjs';
import { compareSheets, readSheet } from './lib/printPathRead.mjs';
import { isSameDrawing } from './lib/sameDrawing.mjs';

const PORT = 5902;
const SHEET = '#poster-canvas';
const LEAST_UNDO = 5;
/** Every field a saved look may have (packages/shared/src/types/glowup.ts). */
const FIELDS = ['id', 'topic', 'topicFromTitle', 'colorSet', 'colors', 'off', 'offInQuiet', 'onePiece', 'pieceColors', 'bannerColors', 'swaps', 'drawingSide', 'drawingSize', 'versions', 'keptColors'];
const MOST_LETTERS = 2000;

const argument = (name, otherwise) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : otherwise);
const ids = argument('--only', 'study-cats,study-side-title,study-boxed-headings,study-dark-paper,user-figures,user-title4-portrait').split(',');
const seeds = argument('--seeds', '1,2').split(',').map(Number);
const stepCount = Number(argument('--steps', '80'));

const observed = [];
const controlFails = [];

const off = switchesOff(['GLOW_UP_ENABLED']);
if (off.length) {
  process.stdout.write(`[skipped] ${switchOffReason(off)}\n`);
  process.exit(0);
}

const undoButton = (page) => page.getByRole('button', { name: 'Undo', exact: true });

/** Presses Undo until nothing is left to undo, and says how often. */
async function undoAll(page) {
  let presses = 0;
  for (; await undoButton(page).isEnabled(); presses += 1) {
    await undoButton(page).click();
    await sleep(60);
  }
  await settled(page);
  return presses;
}

async function readPlain(page, posterW) {
  // The editor fits an image's box to its file when a poster opens, as a step of Undo. It goes first, so that the end can be compared.
  await undoAll(page);
  return { sheet: await page.evaluate(readSheet, { sheetSel: SHEET, posterW, hidePrompts: true }), ink: await inkOf(page), markup: await markupOf(page, SHEET) };
}

async function checkWords(page, posterW, plain, see) {
  await settled(page);
  const now = await page.evaluate(readSheet, { sheetSel: SHEET, posterW, hidePrompts: true });
  const { boxes, wraps, linePos, missing } = compareSheets(plain.sheet, now, 0);
  const moved = [...boxes, ...wraps, ...linePos, ...missing];
  if (moved.length) see('MOVED', `${moved.length} places, the first ${JSON.stringify(moved[0]).slice(0, 160)}`);
  const { differ, corners } = compareInk(plain.ink, await inkOf(page));
  if (differ) see('MOVED', `${differ} pixels between ${corners}`);
}

function checkSaved(look, isDressed, see) {
  const unknown = Object.keys(look ?? {}).filter((field) => !FIELDS.includes(field));
  if (unknown.length) see('SAVED', `unknown fields ${unknown}`);
  if (JSON.stringify(look ?? null).length > MOST_LETTERS) see('SAVED', `${JSON.stringify(look).length} letters`);
  if (isDressed !== Boolean(look)) see('SAVED', `the sheet ${isDressed ? 'wears' : 'lacks'} a look, the saved poster ${look ? 'has' : 'lacks'} one`);
}

async function checkReload(context, page, see) {
  const seen = await layerOf(page, SHEET);
  const second = await context.newPage();
  await second.goto(page.url());
  await second.waitForSelector(seen ? `${SHEET} [data-postr-look] [data-piece]` : `${SHEET} [data-block-id]`, { state: 'attached' });
  await settled(second);
  if (!isSameDrawing(await layerOf(second, SHEET), seen)) see('RELOAD', 'the drawing is another one');
  await second.close();
}

async function oneRound(h, assets, poster, seed) {
  const steps = [];
  const where = `${poster.id}, seed ${seed}`;
  const see = (claim, what) => observed.push(`${claim} ${where}, after ${steps.length} steps: ${what} (the last ones: ${steps.slice(-8).join('; ')})`);
  const { context, page, state } = await openEditor(h, {
    viewport: { width: 1440, height: 900 }, poster: poster.size, rowTitle: poster.id,
    editDoc: (doc) => ({ ...doc, ...poster.build(assets) }),
    prepare: async (fresh) => {
      fresh.setDefaultTimeout(SLOW);
      fresh.setDefaultNavigationTimeout(SLOW);
    },
  });
  try {
    await settled(page);
    const plain = await readPlain(page, poster.size.w);
    await clickAnything(page, { seed, stepCount, onStep: (step) => steps.push(step) });
    await checkWords(page, poster.size.w, plain, see);
    await sleep(2500); // the poster saves itself 0.8 s after the last change
    checkSaved(state.row.data.look, Boolean(await layerOf(page, SHEET)), see);
    await checkReload(context, page, see);
    const presses = await undoAll(page);
    if (presses < LEAST_UNDO) controlFails.push(`${where}: only ${presses} steps of Undo`);
    if ((await markupOf(page, SHEET)) !== plain.markup) see('UNDO', `another poster after ${presses} presses`);
    const thrown = state.errors.map(String).filter((error) => !TOO_BUSY.test(error));
    if (thrown.length) see('THROWN', thrown[0].slice(0, 300));
    process.stderr.write(`   ${where}: ${steps.length} steps, ${presses} presses of Undo\n`);
  } finally {
    await context.close().catch(() => {});
  }
}

const h = await startHarness({ name: 'glow-up-random-check', port: PORT });
try {
  const helper = await h.browser.newPage();
  helper.setDefaultNavigationTimeout(SLOW);
  const assets = await prepAssets(helper, h.docBase, REPO);
  await helper.close();
  const posters = [...STUDIES, ...POSTERS].filter(({ id }) => ids.includes(id));
  const rounds = posters.flatMap((poster) => seeds.map((seed) => [poster, seed]));
  const total = rounds.length;
  const lane = async () => {
    for (let round = rounds.shift(); round; round = rounds.shift()) await oneRound(h, assets, ...round);
  };
  await Promise.all(Array.from({ length: pagesAtOnce(3) }, lane));
  for (const one of observed) process.stdout.write(`[OBSERVED] ${one}\n`);
  for (const fail of controlFails) process.stdout.write(`[ERROR control] ${fail}\n`);
  process.stdout.write(`${total} rounds of ${stepCount} random steps, ${observed.length} claims observed.\n`);
} finally {
  await h.stop();
}
if (controlFails.length) process.exitCode = 2;
else if (observed.length) process.exitCode = 1;
