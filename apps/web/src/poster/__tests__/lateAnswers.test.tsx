/**
 * An answer that arrives after the user has gone on: to another poster, or
 * with this one (docs/bugs/2026-12-24-restored-version-lands-on-another-poster.md).
 *
 * Every test starts at the user's own click (Restore, Parse, a file chosen)
 * and holds the answer back until the user has gone on. The other poster is
 * a copy with the same block ids, as Duplicate makes it, and it opens the way
 * the editor page opens one: with the store's setPoster. The same in real
 * browsers, with the saved rows: scripts/keep-work-check.mjs --only V.
 *
 * Re-run: npx vitest run src/poster/__tests__/lateAnswers.test.tsx
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import type { PosterDoc } from '@postr/shared';

/** What the editor waits for. Each stays unanswered until the test gives an answer. */
const waiting = vi.hoisted(() => {
  const held = () => {
    const calls: { asked: unknown[]; give: (answer: unknown) => void }[] = [];
    const ask = (...asked: unknown[]) => new Promise<unknown>((give) => { calls.push({ asked, give }); });
    return { calls, ask };
  };
  return { version: held(), copy: held(), list: held(), picture: held() };
});

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getUser: async () => ({ data: { user: { id: 'u1' } } }),
      getSession: async () => ({ data: { session: null } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          order: async () => ({ data: [], error: null }),
          maybeSingle: async () => ({ data: null, error: null }),
        }),
      }),
    }),
    storage: { from: () => ({ createSignedUrl: async () => ({ data: null }) }) },
  },
}));
vi.mock('@/data/posters', async (orig) => ({
  ...(await orig<typeof import('@/data/posters')>()),
  upsertPoster: async () => ({}),
}));
vi.mock('@/data/thumbnails', () => ({ captureThumbnail: async () => null }));
vi.mock('@/data/posterVersions', async (orig) => ({
  ...(await orig<typeof import('@/data/posterVersions')>()),
  listVersions: async (posterId: string) => [
    { id: 'v1', poster_id: posterId, name: 'Before the deadline', created_at: '2026-09-01T12:00:00Z' },
  ],
  loadVersion: waiting.version.ask,
  saveVersion: waiting.copy.ask,
}));
vi.mock('@/lib/apiClient', async (orig) => ({
  ...(await orig<typeof import('@/lib/apiClient')>()),
  postJson: waiting.list.ask,
}));
vi.mock('../imageFile', async (orig) => ({
  ...(await orig<typeof import('../imageFile')>()),
  readImageSize: async () => ({ w: 400, h: 300 }),
  storeImageFile: waiting.picture.ask,
}));

import { usePosterStore } from '@/stores/posterStore';
import { click, confirmButton, dialog, findButton } from './editorKit';
import {
  KEYS,
  NoopResizeObserver,
  canvasEditor,
  clickToEnd,
  doc,
  installContentEditableShim,
  installExecCommandShim,
  leave,
  nextTask,
  openTab,
  press,
  q,
  renderEditor,
  storedText,
  typeText,
  undoDoc,
} from './undoKit';

const LIST = 'Doe, J. (2024). A sample paper. Journal of Samples.';
const BYLINE = 'Jane Roe1, (1) Acme State University';
const OLD_WORDS = 'ZQOLD words of the saved version.';

const oldVersion = (): PosterDoc => {
  const saved = undoDoc();
  return { ...saved, blocks: saved.blocks.map((b) => (b.id === 'b1' ? { ...b, content: OLD_WORDS } : b)) };
};

/** Sidebar drafts live as long as the page, so each test has posters of its own. */
let posters = 0;
const newPosterId = () => `poster-${(posters += 1)}`;
let asked = '';

async function openPoster(id: string) {
  act(() => usePosterStore.getState().setPoster(id, undoDoc(), id));
  await nextTask();
}
/** The copy, and what it holds before the answer arrives. */
async function openTheCopy(): Promise<PosterDoc> {
  await openPoster(newPosterId());
  return doc();
}
async function answer(kind: keyof typeof waiting, value: unknown) {
  await waitFor(() => expect(waiting[kind].calls.length, `the editor asks for the ${kind}`).toBeGreaterThan(0));
  await act(async () => {
    waiting[kind].calls.at(-1)!.give(value);
    await nextTask();
  });
  await nextTask();
}
const field = (selector: string) => q<HTMLInputElement>(selector);
async function fill(selector: string, value: string) {
  fireEvent.change(field(selector), { target: { value } });
  await nextTask();
}

async function clickRestore() {
  openTab(/versions/i);
  await click(await screen.findByRole('button', { name: 'Restore' }), 'Restore');
  const box = dialog(/restore this version/i);
  await click(box && confirmButton(box), 'confirm restore');
}
async function parse(tab: RegExp, box: string, text: string) {
  openTab(tab);
  await fill(box, text);
  await click(findButton('Parse with AI'), 'Parse with AI');
}
const REFERENCES_BOX = 'textarea[placeholder^="Smith, J. (2023)"]';
const AUTHORS_BOX = 'textarea[placeholder^="John Smith"]';
const parseReferences = () => parse(/^references$/i, REFERENCES_BOX, LIST);
const parseAuthors = () => parse(/^authors$/i, AUTHORS_BOX, BYLINE);
const READ_REFERENCES = { references: [{ authors: ['Doe, J.'], year: '2024', title: 'A sample paper' }] };
const READ_AUTHORS = {
  authors: [{ name: 'Jane Roe', affiliationIndices: [1, 2] }],
  institutions: [{ index: 1, name: 'Acme State University' }, { index: 2, name: 'Sample Research Institute' }],
};

function chooseReferencesFile() {
  const file = new File(['@article{doe, title={A sample paper}, author={Doe, Jane}, year={2024}}'], 'sample.bib');
  fireEvent.change(field('input[accept^=".bib"]'), { target: { files: [file] } });
}
const theFileIsRead = () => act(async () => { await new Promise((done) => setTimeout(done, 50)); });

let unshims: Array<() => void> = [];
beforeAll(() => {
  unshims = [installContentEditableShim(), installExecCommandShim()];
});
afterAll(() => unshims.forEach((undo) => undo()));
beforeEach(async () => {
  vi.stubGlobal('ResizeObserver', NoopResizeObserver);
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:sample', revokeObjectURL: () => {} }));
  for (const { calls } of Object.values(waiting)) calls.length = 0;
  asked = newPosterId();
  act(() => usePosterStore.getState().setPoster(asked, undoDoc(), asked));
  renderEditor();
  await nextTask();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('an answer that arrives when another poster is open leaves that one alone', () => {
  it('a version to restore, which also makes no "Before restore" and reports nothing', async () => {
    await clickRestore();
    const copy = await openTheCopy();
    await answer('version', oldVersion());
    expect(doc()).toBe(copy);
    expect(waiting.copy.calls).toHaveLength(0);
    expect(screen.queryByText('Version restored')).toBeNull();
  });

  it('a version whose poster was left while "Before restore" was being saved', async () => {
    await clickRestore();
    await answer('version', oldVersion());
    const copy = await openTheCopy();
    await answer('copy', undefined);
    expect(doc()).toBe(copy);
    expect(screen.queryByText('Version restored')).toBeNull();
  });

  it.each([
    ['references', parseReferences, READ_REFERENCES, REFERENCES_BOX, LIST, /^references$/i],
    ['authors', parseAuthors, READ_AUTHORS, AUTHORS_BOX, BYLINE, /^authors$/i],
  ] as const)('a pasted list of %s, which waits in the box of its own poster', async (_, start, read, box, text, tab) => {
    await start();
    const copy = await openTheCopy();
    await answer('list', read);
    expect(doc()).toBe(copy);

    await openPoster(asked);
    openTab(tab);
    await nextTask();
    expect(field(box).value).toBe(text);
    expect(findButton('Parse with AI')?.disabled, 'and can be sent again').toBe(false);
    expect(document.body.textContent).not.toContain('✓ Added');
  });

  it('a file of references', async () => {
    openTab(/^references$/i);
    chooseReferencesFile();
    act(() => usePosterStore.getState().setPoster(newPosterId(), undoDoc(), 'the copy'));
    const copy = doc();
    await theFileIsRead();
    expect(doc()).toBe(copy);
  });

  it('a picture for an image block', async () => {
    const file = new File(['picture'], 'sample.png', { type: 'image/png' });
    fireEvent.change(field('[data-block-id="im1"] input[type="file"]'), { target: { files: [file] } });
    const copy = await openTheCopy();
    await answer('picture', 'storage://u1/sample.png');
    expect(doc()).toBe(copy);
  });
});

describe('an answer that arrives while the user goes on with the poster keeps what they did', () => {
  it('words typed while a version is on its way are in "Before restore", and one Undo brings them back', async () => {
    await clickRestore();
    const words = canvasEditor('b1');
    await clickToEnd(words);
    await typeText(words, ' ZQTYPED');
    await leave();
    await answer('version', oldVersion());
    const [id, name, before] = waiting.copy.calls[0]!.asked as [string, string, PosterDoc];
    expect([id, name]).toEqual([asked, expect.stringContaining('Before restore')]);
    expect(before.blocks.find((b) => b.id === 'b1')!.content).toContain('ZQTYPED');

    await answer('copy', undefined);
    expect(storedText('b1')).toBe(OLD_WORDS);
    expect(screen.queryByText('Version restored')).not.toBeNull();
    await press(document.body, KEYS.undo);
    expect(storedText('b1')).toContain('ZQTYPED');
  });

  it('a reference added by hand while a pasted list is read', async () => {
    await parseReferences();
    await fill('input[placeholder="Title"]', 'Added by hand');
    await click(findButton('Add Reference'), 'Add Reference');
    await answer('list', READ_REFERENCES);
    expect(doc().references.map((r) => r.title)).toEqual(['Added by hand', 'A sample paper']);
    expect(field(REFERENCES_BOX).value).toBe('');
  });

  it('a reference added by hand while a file of references is read', async () => {
    openTab(/^references$/i);
    await fill('input[placeholder="Title"]', 'Added by hand');
    chooseReferencesFile();
    fireEvent.click(findButton('Add Reference')!);
    await theFileIsRead();
    expect(doc().references.map((r) => r.title)).toEqual(['Added by hand', 'A sample paper']);
  });

  it('an author and an institution added by hand while a pasted list is read', async () => {
    await parseAuthors();
    await click(findButton('Add Institution'), 'Add Institution');
    await fill('input[aria-label="Institution 1 name"]', 'Acme State University');
    await click(findButton('Add Author'), 'Add Author');
    const authorsByHand = doc().authors;
    const [acme] = doc().institutions;
    await answer('list', READ_AUTHORS);
    expect(doc().institutions.map((i) => i.name)).toEqual(['Acme State University', 'Sample Research Institute']);
    expect(doc().authors.slice(0, -1)).toEqual(authorsByHand);
    const [, sample] = doc().institutions;
    expect(doc().authors.at(-1)).toMatchObject({ name: 'Jane Roe', affiliationIds: [acme!.id, sample!.id] });
  });

  it('a picture stored a moment later still reaches its block', async () => {
    const file = new File(['picture'], 'sample.png', { type: 'image/png' });
    fireEvent.change(field('[data-block-id="im1"] input[type="file"]'), { target: { files: [file] } });
    await nextTask();
    await answer('picture', 'storage://u1/sample.png');
    expect(doc().blocks.find((b) => b.id === 'im1')!.imageSrc).toBe('storage://u1/sample.png');
  });
});
