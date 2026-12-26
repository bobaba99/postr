/** The References tab and the block on the poster: typing an entry, choosing a file, and the finished list in APA 7. */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, waitFor } from '@testing-library/react';
import type { PosterDoc, Reference } from '@postr/shared';

vi.mock('@/lib/supabase', () => {
  const chain = { eq: () => chain, order: () => Promise.resolve({ data: [], error: null }), maybeSingle: () => Promise.resolve({ data: null, error: null }) };
  return {
    supabase: {
      auth: {
        getUser: async () => ({ data: { user: { id: 'u1' } } }),
        getSession: async () => ({ data: { session: null } }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      },
      from: () => ({ select: () => chain }),
      storage: { from: () => ({ createSignedUrl: async () => ({ data: null }) }) },
    },
  };
});
vi.mock('@/data/posters', async (orig) => ({ ...(await orig<typeof import('@/data/posters')>()), upsertPoster: vi.fn(async () => ({})) }));
vi.mock('@/data/thumbnails', () => ({ captureThumbnail: async () => null }));

import { usePosterStore } from '@/stores/posterStore';
import { NAME, NoopResizeObserver, click, doc, findButton, makeDoc, nextTask, openTab, q, renderEditor } from './editorKit';

let view: { unmount: () => void } | null = null;
const originalObserver = globalThis.ResizeObserver;
beforeAll(() => { globalThis.ResizeObserver = NoopResizeObserver as unknown as typeof ResizeObserver; });
afterAll(() => { globalThis.ResizeObserver = originalObserver; });
beforeEach(() => { localStorage.clear(); });
afterEach(() => { view?.unmount(); view = null; });

/** Each test has a poster of its own: an unfinished entry is kept with its poster. */
let posters = 0;
async function open(references: Reference[] = []) {
  const poster = makeDoc();
  const block = { ...poster.blocks[2]!, id: 'refs', type: 'references', x: 250, y: 240, h: 100, content: '' };
  posters += 1;
  usePosterStore.getState().setPoster(`poster-${posters}`, { ...poster, blocks: [...poster.blocks, block], references } as PosterDoc, NAME);
  view = renderEditor();
  await nextTask();
  openTab(/^references$/i);
  await nextTask();
}

const field = (name: string) => q<HTMLInputElement>(`input[aria-label^="${name}"]`);
async function type(parts: Record<string, string>) {
  for (const [name, value] of Object.entries(parts)) {
    fireEvent.change(field(name), { target: { value } });
    await nextTask();
  }
}
const choose = async (kind: string) => {
  fireEvent.change(q('select[aria-label="Kind of reference"]'), { target: { value: kind } });
  await nextTask();
};
const add = () => click(findButton('+ Add Reference') ?? findButton('Add Reference'), '+ Add Reference');

/** The entries of the block on the poster, italics between asterisks. */
const onPoster = () => {
  const block = document.querySelector('[data-block-id="refs"]')!;
  const entries = [...block.querySelectorAll<HTMLElement>('div')].filter((div) => div.style.textIndent);
  return entries.map((entry) => [...entry.childNodes].map((node) => (node.nodeName === 'EM' ? `*${node.textContent}*` : node.textContent)).join(''));
};
const inTab = () => [...document.querySelectorAll('button[aria-label="Remove reference"]')].map((button) => button.previousElementSibling!.textContent);

describe('typing an entry', () => {
  it('puts a finished article on the poster, with volume, issue, pages and DOI', async () => {
    await open();
    await type({ Authors: 'Clawsworth M, Roe B', Year: '2021', Title: 'Cats at rest', Journal: 'Feline Letters', Volume: '14', Issue: '3', Pages: '88-91', 'DOI or link': 'doi:10.1162/jocn_a_01234' });
    await add();
    expect(onPoster()[0]).toBe('Clawsworth, M., & Roe, B. (2021). Cats at rest. *Feline Letters*, *14*(3), 88–91. https://doi.org/10.1162/jocn_a_01234');
    expect(inTab()).toEqual([onPoster()[0]!.replace(/\*/g, '')]);
  });

  it('tells two works by the same authors from one year apart, on the poster and in the tab', async () => {
    await open();
    for (const title of ['Yarn at rest', 'Boxes at rest']) {
      await type({ Authors: 'Doe J, Roe B', Year: '2023', Title: title, Journal: 'Feline Letters' });
      await add();
    }
    expect(onPoster().slice(0, 2)).toEqual(['Doe, J., & Roe, B. (2023a). Boxes at rest. *Feline Letters*.', 'Doe, J., & Roe, B. (2023b). Yarn at rest. *Feline Letters*.']);
    expect(inTab()).toEqual(onPoster().slice(0, 2).map((entry) => entry.replace(/\*/g, '')));
  });

  it('puts a chapter and a book there as APA has them, and clears the fields but not the kind', async () => {
    await open();
    await choose('chapter');
    await type({ Authors: 'Doe J', Year: '2020', Title: 'Napping in boxes', Editors: 'Smith J, Roe B', 'Book title': 'Handbook of rest', Pages: '101-120', Publisher: 'Acme Press' });
    await add();
    expect(onPoster()[0]).toBe('Doe, J. (2020). Napping in boxes. In J. Smith & B. Roe (Eds.), *Handbook of rest* (pp. 101–120). Acme Press.');
    expect(field('Book title').value).toBe('');
    await choose('whole');
    await type({ Authors: 'Acme Institute', Year: '2024, May 1', Title: 'World nap report', Publisher: 'Acme News', 'DOI or link': 'https://acme.example/naps' });
    await add();
    expect(onPoster()[0]).toBe('Acme Institute. (2024, May 1). *World nap report*. Acme News. https://acme.example/naps');
    expect(doc().references.at(-1)).toMatchObject({ kind: 'whole', url: 'https://acme.example/naps', doi: '' });
  });

  it.each([
    ['chapter', 'The sleeping cat. (2020). In *Feline Letters*.'],
    ['whole', '*The sleeping cat*. (2020).'],
  ])('leaves out what stands in a field that only another kind has: %s', async (kind, entry) => {
    await open();
    await type({ Title: 'The sleeping cat', Year: '2020', Journal: 'Feline Letters', Volume: '14' });
    await choose(kind);
    await add();
    expect(onPoster()[0]).toBe(entry);
  });

  it.each([
    ['10.1037/x1', 'https://doi.org/10.1037/x1'],
    ['DOI: 10.1037/x1', 'https://doi.org/10.1037/x1'],
    ['https://doi.org/10.1037/x1', 'https://doi.org/10.1037/x1'],
    ['dx.doi.org/10.1037/x1', 'https://doi.org/10.1037/x1'],
    // the page of a publisher: its DOI is 10.3389/fcat.2020.01234
    ['https://www.frontiersin.org/articles/10.3389/fcat.2020.01234/full', 'https://www.frontiersin.org/articles/10.3389/fcat.2020.01234/full'],
    ['www.biorxiv.org/content/10.1101/2020.03.22.002386v3', 'www.biorxiv.org/content/10.1101/2020.03.22.002386v3'],
  ])('prints a DOI as its link, and the address of a page as it was typed: %s', async (typed, printed) => {
    await open();
    await type({ Title: 'Cats at rest', Journal: 'Feline Letters', 'DOI or link': typed });
    await add();
    expect(onPoster()[0]).toBe(`Cats at rest. (n.d.). *Feline Letters*. ${printed}`);
  });

  it('reads "Smith, John, Jr." as one author', async () => {
    await open();
    await type({ Authors: 'Smith, John, Jr.', Title: 'Cats at rest', Year: '2021', Journal: 'Feline Letters' });
    await add();
    expect(onPoster()[0]).toBe('Smith, J., Jr. (2021). Cats at rest. *Feline Letters*.');
  });

  it('makes editors of the people before "(Eds.)"', async () => {
    await open();
    await choose('whole');
    await type({ Authors: 'Smith, J., & Roe, B. (Eds.)', Title: 'Handbook of rest', Year: '2020', Publisher: 'Acme Press' });
    await add();
    expect(onPoster()[0]).toBe('Smith, J., & Roe, B. (Eds.). (2020). *Handbook of rest*. Acme Press.');
    expect(doc().references.at(-1)).toMatchObject({ authors: [], editors: ['Smith, J.', 'Roe, B.'] });
  });

  it('waits for a title', async () => {
    await open();
    await type({ Authors: 'Doe J' });
    await add();
    expect(doc().references).toEqual([]);
    expect(field('Authors').value).toBe('Doe J');
  });
});

describe('the Issues tab', () => {
  const rows = () => [...document.querySelectorAll('[data-postr-sidebar] button')].map((button) => button.textContent ?? '').filter((text) => text.startsWith('Reference missing'));
  const book: Reference = { id: 'book', kind: 'whole', authors: [], year: '2020', title: 'Handbook of rest', journal: '' };

  it.each([
    ['names a book with neither authors nor editors', book, 1],
    ['is content with a book by its editors', { ...book, editors: ['Smith, John'] }, 0],
  ])('%s', async (_what, reference, count) => {
    await open([reference]);
    openTab(/^issues/i);
    await nextTask();
    expect(rows()).toHaveLength(count);
  });
});

describe('the list in the tab', () => {
  const article = (id: string, author: string): Reference => ({ id, authors: [author], year: '2020', title: `Naps of ${id}`, journal: 'Feline Letters' });

  it('stands in the order of the poster, and the × takes away the entry beside it', async () => {
    await open([article('smith', 'Smith, J.'), article('doe', 'Doe, J.'), article('roe', 'Roe, B.')]);
    expect(inTab().map((entry) => entry!.split(',')[0])).toEqual(['Doe', 'Roe', 'Smith']);
    await click(document.querySelectorAll('button[aria-label="Remove reference"]')[0], 'the × beside Doe');
    expect(doc().references.map(({ id }) => id)).toEqual(['smith', 'roe']);
  });

  it('hangs its lines on the poster, and breaks a long link', async () => {
    await open([article('doe', 'Doe, J.')]);
    const entry = [...document.querySelectorAll<HTMLElement>('[data-block-id="refs"] div')].find((div) => div.style.textIndent)!;
    expect([entry.style.paddingLeft, entry.style.textIndent, entry.style.overflowWrap]).toEqual(['1.5em', '-1.5em', 'anywhere']);
  });
});

describe('choosing a file', () => {
  const pick = (text: BlobPart, name: string) => {
    const input = q<HTMLInputElement>('input[type="file"][accept*=".bib"]');
    fireEvent.change(input, { target: { files: [new File([text], name)] } });
  };
  const status = () => document.querySelector('[role="status"]')?.textContent ?? '';
  const BIB = '@article{cat, author = {Clawsworth, Mittens and Roe, Bob}, title = {Cats at rest}, journal = {Feline Letters}, year = 2021, volume = 14, number = 3, pages = {88--91}}';

  it('adds its entries in APA 7 and says how many', async () => {
    await open();
    pick(BIB, 'cats.bib');
    await waitFor(() => expect(status()).toBe('✓ Added 1 reference.'));
    expect(onPoster()[0]).toBe('Clawsworth, M., & Roe, B. (2021). Cats at rest. *Feline Letters*, *14*(3), 88–91.');
  });

  const inUtf16 = (text: string) => new Uint8Array(Uint16Array.from(text, (letter) => letter.charCodeAt(0)).buffer);
  it.each<[string, Uint8Array<ArrayBuffer>]>([
    ['an old Windows program', Uint8Array.from('@book{a, title = {Na\xefve cats \x96 a study}, author = {Mu\xf1oz, Ana}}', (letter) => letter.charCodeAt(0))],
    ['a program that leaves empty signs, which the database refuses', new TextEncoder().encode('@book{a, title = {Naïve\0 cats – a study\0}, author = {Muñoz, Ana}}')],
    ['a program that writes UTF-16', inUtf16('\uFEFF@book{a, title = {Naïve cats – a study}, author = {Muñoz, Ana}}')],
    ['one that writes each pair of bytes the other way around', new Uint8Array(new Uint16Array(inUtf16('\uFEFF@book{a, title = {Naïve cats – a study}, author = {Muñoz, Ana}}').buffer).map((pair) => ((pair & 255) << 8) | (pair >> 8)).buffer)],
    ['a program that writes UTF-8 with a mark', new TextEncoder().encode('\uFEFF@book{a, title = {Naïve cats – a study}, author = {Muñoz, Ana}}')],
  ])('reads the letters of %s', async (_program, bytes) => {
    await open();
    pick(bytes, 'cats.bib');
    await waitFor(() => expect(status()).toBe('✓ Added 1 reference.'));
    expect(onPoster()[0]).toBe('Muñoz, A. (n.d.). *Naïve cats – a study*.');
  });

  it('keeps the other letters of a file with a broken one', async () => {
    await open();
    pick(new Uint8Array([...new TextEncoder().encode('@book{a, title = {Naïve cats'), 0xe9, ...new TextEncoder().encode('}}')]), 'cats.bib');
    await waitFor(() => expect(status()).toBe('✓ Added 1 reference.'));
    expect(onPoster()[0]).toBe('*Naïve cats\uFFFD*. (n.d.).');
  });

  it.each([
    ['an EndNote file', '%0 Journal Article\n%A Clawsworth, Mittens\n%T Cats at rest\n', 'cats.enw'],
    ['an empty file', '', 'empty.bib'],
    ['another text', 'Dear cats, this is a letter.', 'letter.ris'],
  ])('says so when nothing could be read: %s', async (_what, text, name) => {
    await open();
    pick(text, name);
    await waitFor(() => expect(status()).toBe('No references found in this file. Choose a .bib or .ris file, or paste your list below.'));
    expect(doc().references).toEqual([]);
  });

  it('says so when the browser cannot open the file', async () => {
    await open();
    const read = vi.spyOn(FileReader.prototype, 'readAsArrayBuffer').mockImplementation(function (this: FileReader) {
      this.dispatchEvent(new ProgressEvent('error'));
    });
    pick(BIB, 'moved.bib');
    await waitFor(() => expect(status()).toMatch(/^No references found/));
    read.mockRestore();
  });

  it('empties the chooser, so that the same file can be chosen again', async () => {
    await open();
    const emptied = vi.fn();
    Object.defineProperty(q('input[type="file"][accept*=".bib"]'), 'value', { set: emptied, get: () => 'cats.bib' });
    pick(BIB, 'cats.bib');
    expect(emptied).toHaveBeenCalledWith('');
  });

  it('offers only files that it can read', async () => {
    await open();
    expect(q<HTMLInputElement>('input[type="file"][accept*=".bib"]').accept).toBe('.bib,.bibtex,.ris');
  });
});
