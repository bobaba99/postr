/**
 * Scenarios for scripts/keep-work-check.mjs: an answer that arrives after
 * the poster has changed (record docs/bugs/2026-12-24-restored-version-
 * lands-on-another-poster.md). `--only V` runs these.
 *
 * The editor asks for something (a saved version, a list read by the API, a
 * place in storage for a picture) and changes the poster once the answer is
 * there. Meanwhile the user goes on: to another poster of theirs, or with
 * this one. Each scenario holds the answer back until the user has done so,
 * and at least for as long as its `how` says.
 */
import { sleep } from './editorHarness.mjs';
import { makeRow } from './guestBackend.mjs';
import { IMAGES, fileOf, handOver, imageBytes } from './canvasPasteKit.mjs';
import { KEY, focusBlockEnd, openTab, textBlockIds } from './undoKit.mjs';
import { pageNow, rowOf, savedWith, toastsSince } from './keepWorkKit.mjs';
import { WAYS, has, typeWord, waitSheet } from './keepWorkLeave.mjs';

const A_NAME = 'ZQ Poster A';
const B_NAME = 'ZQ Poster B';
/** The save's own wait (800 ms) and its write, with room for a busy machine. */
const SAVED_MS = 2500;
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };

const sheetText = (page) => page.evaluate(() => document.querySelector('#poster-canvas')?.textContent ?? '');
const blocksOf = (state, id) => rowOf(state, id)?.data?.blocks ?? [];
const until = async (isTrue, timeout = 20000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if (await isTrue()) return Date.now() - t0;
    await sleep(100);
  }
  return null;
};

/** A gate for an answer: shut until `open()`, and for `ms` at the least. */
function gate(ms) {
  let open;
  const opened = new Promise((resolve) => { open = resolve; });
  let answeredAt = null;
  return {
    open: () => open(),
    pass: async () => { await Promise.all([opened, sleep(ms)]); answeredAt = Date.now(); },
    answeredAt: () => answeredAt,
  };
}

/**
 * The new poster stored under a name of its own, and a second poster of the
 * same user beside it: with block ids of its own, or, as the dashboard's
 * Duplicate makes it, with the same ones. Ends on the first poster, opened
 * from its card, so that the browser's Back leads to the dashboard inside
 * the app.
 */
async function twoPosters(h, s, { sameBlocks = false } = {}) {
  const { page, state, id } = s;
  await typeWord(page, 'ZQOLD');
  if (!(await savedWith(state, 'ZQOLD'))) throw new Error('the first word was not stored');
  rowOf(state, id).title = A_NAME;
  const data = structuredClone(rowOf(state, id).data);
  data.blocks = data.blocks.map((b, i) => ({
    ...b,
    ...(sameBlocks ? {} : { id: `zqb${i}` }),
    content: typeof b.content === 'string' ? b.content.replace(/ZQOLD/g, 'ZQOTHER') : b.content,
  }));
  const other = makeRow(rowOf(state, id).user_id, data, { title: B_NAME });
  state.rows.push(other);
  await WAYS.inapp.prepare(h, s);
  return other;
}

/** From the first poster to the second, inside the app: Back to the dashboard, then its card. */
async function goTo(page, other) {
  await page.goBack({ timeout: 20000 });
  const card = page.locator(`a[href="/p/${other.id}"]`).first();
  await card.waitFor({ timeout: 30000 });
  await card.click();
  await page.waitForURL(new RegExp(`/p/${other.id}$`), { timeout: 30000 });
  await waitSheet(page);
}

/** The second poster as it is stored, and how often it was written since `since`. */
const storedOf = (state, other) => JSON.stringify([rowOf(state, other.id).title, rowOf(state, other.id).data]);
const writesTo = (state, other, since) => state.log.filter((x) => x.method === 'PATCH' && x.t >= since && x.rows?.includes(other.id)).length;

/** Versions › Save version, then a newer word on the poster, stored. */
async function saveVersionThenGoOn(s) {
  const { page, state, id } = s;
  await openTab(page, 'versions');
  await page.getByRole('button', { name: 'Save version' }).click();
  if ((await until(() => state.versions.length === 1, 8000)) === null) throw new Error('the version was not saved');
  await typeWord(page, 'ZQNEW');
  if (!(await savedWith(state, 'ZQNEW'))) throw new Error('the newer word was not stored');
  if (!has(state, id, 'ZQNEW')) throw new Error('the newer word is not in the row');
}

async function clickRestore(page) {
  await openTab(page, 'versions');
  await page.getByRole('button', { name: 'Restore', exact: true }).last().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Restore', exact: true }).click();
}

/** The API's answer to a pasted list, held back by `gate`. */
async function answerList(s, what, held, body) {
  await s.context.route(`**/api/import/parse-${what}`, async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    await held.pass();
    return route.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify(body) }).catch(() => {});
  });
}
const PASTED_REFERENCES = {
  references: [{ authors: ['Smith J'], year: '2023', title: 'ZQPASTED sleep in cats', journal: 'Journal of Examples', doi: '', rawText: '' }],
};
const PASTED_AUTHORS = {
  authors: [{ name: 'ZQPASTED Smith', affiliationIndices: [1] }],
  institutions: [{ index: 1, name: 'Acme State University' }],
};

async function pasteList(page, tab, text) {
  await openTab(page, tab);
  await page.locator('textarea[data-own-undo]').first().fill(text);
  await page.getByRole('button', { name: /Parse with AI/ }).click();
}

const DOC_LIST = (page, key) => page.evaluate(async (k) => {
  const { doc } = (await import('/src/stores/posterStore.ts')).usePosterStore.getState();
  return JSON.stringify(doc[k]);
}, key);

export const LATE_ANSWERS = [
  {
    id: 'V1-restore-other-poster', claims: ['V1', 'V1r', 'V1a', 'V1t'],
    how: 'a version of poster A saved, a newer word typed; Versions › Restore, confirmed, its answer held 1.5 s and until poster B is open (Back to the dashboard, B\'s card): does B show A\'s words (V1), is B\'s row changed (V1r), has A lost its newer word (V1a), is B told "Version restored" (V1t)?',
    async run(h, s) {
      const { page, state, id } = s;
      const other = await twoPosters(h, s);
      await saveVersionThenGoOn(s);
      const before = storedOf(state, other);
      const held = gate(1500);
      state.faults.holdVersion = held.pass;
      const t0 = Date.now();
      await clickRestore(page);
      await goTo(page, other);
      const since = await pageNow(page);
      held.open();
      if ((await until(() => held.answeredAt() !== null)) === null) throw new Error('the version was never asked for');
      await sleep(SAVED_MS);
      const text = await sheetText(page);
      const toasts = await toastsSince(page, since);
      return {
        claims: { V1: text.includes('ZQOLD') || !text.includes('ZQOTHER'), V1r: storedOf(state, other) !== before, V1a: !has(state, id, 'ZQNEW'), V1t: toasts.includes('Version restored') },
        numbers: {
          answerAfterMs: held.answeredAt() - t0, sheetOfB: text.includes('ZQOLD') ? 'the words of A' : 'its own words', writesToB: writesTo(state, other, t0),
          storedB: storedOf(state, other) === before ? 'as before' : 'changed', versionsOfA: state.versions.map((v) => v.name || 'unnamed').join(' + '), toasts: toasts.join(', ') || 'none',
        },
      };
    },
  },
  {
    id: 'V2-restore-stays', claims: ['V2', 'V2u', 'V2b'],
    how: 'the same without leaving: is the version not on the sheet and in the row (V2), does one Undo not bring the newer word back (V2u), is there no "Before restore" version with the newer word (V2b)? (guards)',
    async run(h, s) {
      const { page, state, id } = s;
      await twoPosters(h, s);
      await saveVersionThenGoOn(s);
      const held = gate(1500);
      state.faults.holdVersion = held.pass;
      held.open();
      const since = await pageNow(page);
      await clickRestore(page);
      const restoredMs = await until(async () => (await toastsSince(page, since)).includes('Version restored'));
      await sleep(SAVED_MS);
      const text = await sheetText(page);
      const inRow = has(state, id, 'ZQOLD') && !has(state, id, 'ZQNEW');
      const kept = state.versions.find((v) => /^Before restore/.test(v.name));
      await page.keyboard.press(KEY.undo);
      await sleep(600);
      const undone = await sheetText(page);
      return {
        claims: { V2: restoredMs === null || !text.includes('ZQOLD') || text.includes('ZQNEW') || !inRow, V2u: !undone.includes('ZQNEW'), V2b: !kept || !JSON.stringify(kept.data).includes('ZQNEW') },
        numbers: { restoredMs, afterOneUndo: undone.includes('ZQNEW') ? 'the newer word is back' : 'it is not', versions: state.versions.map((v) => v.name || 'unnamed').join(' + ') },
      };
    },
  },
  {
    id: 'V3-restore-typed-meanwhile', claims: ['V3', 'V3u'],
    how: 'Restore, its answer held 1.5 s and until " ZQLATE" has been typed on the same poster: is ZQLATE missing from the "Before restore" version (V3), does one Undo not bring it back (V3u)?',
    async run(h, s) {
      const { page, state } = s;
      await twoPosters(h, s);
      await saveVersionThenGoOn(s);
      const held = gate(1500);
      state.faults.holdVersion = held.pass;
      const since = await pageNow(page);
      await clickRestore(page);
      // The second text block: the first one is selected, and its lower handle is where a click on one line lands.
      await focusBlockEnd(page, (await textBlockIds(page))[1]);
      await page.keyboard.type(' ZQLATE', { delay: 20 });
      held.open();
      const restoredMs = await until(async () => (await toastsSince(page, since)).includes('Version restored'));
      if (restoredMs === null) throw new Error('nothing was restored');
      await sleep(600);
      const kept = state.versions.find((v) => /^Before restore/.test(v.name));
      await page.keyboard.press(KEY.undo);
      await sleep(600);
      const undone = await sheetText(page);
      return {
        claims: { V3: !JSON.stringify(kept?.data ?? {}).includes('ZQLATE'), V3u: !undone.includes('ZQLATE') },
        numbers: { restoredMs, inBeforeRestore: JSON.stringify(kept?.data ?? {}).includes('ZQLATE'), afterOneUndo: undone.includes('ZQLATE') },
      };
    },
  },
  {
    id: 'V4-old-picture-typed-meanwhile', claims: ['V4', 'V4r', 'V4b', 'V4m'],
    how: 'poster B holds a picture inside its document, as an uploaded logo is stored; B opened, the picture\'s move to storage held 6 s; meanwhile " ZQTYPED" typed: is the word gone from the sheet (V4) or the row (V4r) once the picture is moved, is it gone after Undo and Redo (V4b), is the picture not moved (V4m, a guard)?',
    async run(h, s) {
      const { page, state } = s;
      const other = await twoPosters(h, s);
      const picture = rowOf(state, other.id).data.blocks.find((b) => b.type === 'image');
      picture.imageSrc = `data:image/png;base64,${imageBytes(IMAGES.A).toString('base64')}`;
      state.faults.uploadDelayMs = 6000;
      const uploads = state.uploads.length;
      const t0 = Date.now();
      await goTo(page, other);
      await typeWord(page, 'ZQTYPED');
      const typedMs = Date.now() - t0;
      if (state.uploads.length > uploads) throw new Error(`the picture was moved before the word was typed (${typedMs} ms)`);
      const movedMs = await until(() => state.uploads.length > uploads);
      await sleep(SAVED_MS);
      const text = await sheetText(page);
      const src = blocksOf(state, other.id).find((b) => b.type === 'image')?.imageSrc ?? '';
      const inRow = has(state, other.id, 'ZQTYPED');
      await page.keyboard.press(KEY.undo);
      await sleep(400);
      await page.keyboard.press(KEY.redo);
      await sleep(400);
      const redone = await sheetText(page);
      return {
        claims: { V4: !text.includes('ZQTYPED'), V4r: !inRow, V4b: !redone.includes('ZQTYPED'), V4m: !src.startsWith('storage://') },
        numbers: { typedMs, movedMs, onSheet: text.includes('ZQTYPED'), inRow, afterUndoAndRedo: redone.includes('ZQTYPED'), picture: src.slice(0, 22) },
      };
    },
  },
  {
    id: 'V5-references-added-meanwhile', claims: ['V5', 'V5p'],
    how: 'references › a pasted list, "Parse with AI", its answer held 3 s and until one reference has been typed in by hand ("+ Add Reference"): is that one gone when the answer is there (V5), is the pasted one missing (V5p, a guard)?',
    async run(h, s) {
      const { page } = s;
      const held = gate(3000);
      await answerList(s, 'references', held, PASTED_REFERENCES);
      await pasteList(page, 'references', 'Smith, J. (2023). ZQPASTED sleep in cats. Journal of Examples, 12(3), 42–69.');
      await page.getByPlaceholder('Title', { exact: true }).fill('ZQHAND whales that hum');
      await page.getByRole('button', { name: '+ Add Reference' }).click();
      const wasThere = (await DOC_LIST(page, 'references')).includes('ZQHAND');
      held.open();
      const readMs = await until(async () => (await DOC_LIST(page, 'references')).includes('ZQPASTED'));
      const list = await DOC_LIST(page, 'references');
      return {
        claims: { V5: !wasThere || !list.includes('ZQHAND'), V5p: readMs === null },
        numbers: { typedOneAtFirst: wasThere, readMs, list: JSON.parse(list).map((r) => r.title.split(' ')[0]).join(' + ') },
      };
    },
  },
  {
    id: 'V6-authors-added-meanwhile', claims: ['V6', 'V6p'],
    how: 'authors › a pasted list, "Parse with AI", its answer held 3 s and until one author has been typed in by hand ("+ Add Author"): is that one gone (V6), is the pasted one or its institution missing (V6p, a guard)?',
    async run(h, s) {
      const { page } = s;
      const held = gate(3000);
      await answerList(s, 'authors', held, PASTED_AUTHORS);
      await pasteList(page, 'authors', 'ZQPASTED Smith (1), (1) Acme State University');
      await page.getByRole('button', { name: '+ Add Author' }).click();
      await page.getByPlaceholder('Author name', { exact: true }).last().fill('ZQHAND Doe');
      const wasThere = (await until(async () => (await DOC_LIST(page, 'authors')).includes('ZQHAND'), 1500)) !== null;
      held.open();
      const readMs = await until(async () => (await DOC_LIST(page, 'authors')).includes('ZQPASTED'));
      const list = JSON.parse(await DOC_LIST(page, 'authors'));
      const institutions = JSON.parse(await DOC_LIST(page, 'institutions'));
      const pasted = list.find((a) => a.name.includes('ZQPASTED'));
      return {
        claims: { V6: !wasThere || !list.some((a) => a.name.includes('ZQHAND')), V6p: !institutions.some((i) => i.name === 'Acme State University' && pasted?.affiliationIds.includes(i.id)) },
        numbers: { typedOneAtFirst: wasThere, readMs, list: list.map((a) => a.name.split(' ')[0]).join(' + '), institutions: institutions.length },
      };
    },
  },
  {
    id: 'V7-references-other-poster', claims: ['V7', 'V7r'],
    how: 'a pasted list of references on poster A, its answer held until poster B is open: does B get them on the sheet (V7) or in its row (V7r)?',
    async run(h, s) {
      const { page, state } = s;
      const other = await twoPosters(h, s);
      const before = storedOf(state, other);
      const held = gate(1500);
      await answerList(s, 'references', held, PASTED_REFERENCES);
      const t0 = Date.now();
      await pasteList(page, 'references', 'Smith, J. (2023). ZQPASTED sleep in cats. Journal of Examples, 12(3), 42–69.');
      await goTo(page, other);
      held.open();
      if ((await until(() => held.answeredAt() !== null)) === null) throw new Error('the list was never sent');
      await sleep(SAVED_MS);
      return {
        claims: { V7: (await DOC_LIST(page, 'references')).includes('ZQPASTED'), V7r: storedOf(state, other) !== before },
        numbers: { answerAfterMs: held.answeredAt() - t0, storedB: storedOf(state, other) === before ? 'as before' : 'changed', writesToB: writesTo(state, other, t0) },
      };
    },
  },
  {
    id: 'V8-picture-other-poster', claims: ['V8', 'V8r'],
    how: 'a picture chosen for poster A\'s image block, its upload held 6 s; meanwhile A\'s copy opened (the same block ids, as the dashboard\'s Duplicate makes them): does the copy get the picture on the sheet (V8) or in its row (V8r)?',
    async run(h, s) {
      const { page, state } = s;
      const other = await twoPosters(h, s, { sameBlocks: true });
      const before = storedOf(state, other);
      const file = fileOf(IMAGES.A);
      handOver(s, [file]);
      state.faults.uploadDelayMs = 6000;
      const uploads = state.uploads.length;
      const t0 = Date.now();
      await page.locator('#poster-canvas [data-block-type="image"] input[type="file"]').first()
        .setInputFiles({ name: file.name, mimeType: file.type, buffer: file.bytes });
      await goTo(page, other);
      const openedMs = Date.now() - t0;
      if (state.uploads.length > uploads) throw new Error(`the upload was over before the copy was open (${openedMs} ms)`);
      const storedMs = await until(() => state.uploads.length > uploads);
      if (storedMs === null) throw new Error('the picture was never sent');
      await sleep(SAVED_MS);
      const src = await page.evaluate(async () => (await import('/src/stores/posterStore.ts')).usePosterStore.getState().doc.blocks.find((b) => b.type === 'image')?.imageSrc ?? null);
      return {
        claims: { V8: !!src, V8r: storedOf(state, other) !== before },
        numbers: { openedMs, pictureOnTheCopy: src ? 'yes' : 'no', storedB: storedOf(state, other) === before ? 'as before' : 'changed' },
      };
    },
  },
];
