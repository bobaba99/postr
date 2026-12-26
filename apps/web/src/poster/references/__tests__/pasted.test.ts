/** Pasted entries keep their words. Those in APA style get their italics back, here between asterisks. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import type { Reference } from '@postr/shared';
import { shown } from './marked';

const WORDS = (entry: string) => entry.replace(/\*/g, '');

describe('an entry in APA style', () => {
  it.each([
    ['an article', 'Clawsworth, M. (2021). Keyboard proximity in sibling cats: A case study. *Feline Letters*, *14*(3), 88–91.'],
    ['an article with a DOI', 'Clawsworth, M., & Roe, B. (2021). Cats at rest. *Feline Letters*, *14*(3), 88-91. https://doi.org/10.1162/jocn_a_01234'],
    ['an article without an issue', 'Clawsworth, M. (2021). Cats at rest. *Feline Letters*, *14*, 88–91.'],
    ['an article with an article number', 'Clawsworth, M. (2021). Cats at rest. *Feline Letters*, *14*(9), Article e0222224. https://doi.org/10.1371/x'],
    ['an article with a double volume', 'Clawsworth, M. (2021). Cats at rest. *Feline Letters*, *12–13*, 88–91.'],
    ['a question as the title', 'Clawsworth, M. (2021). Late naps: What are we missing? *Feline Letters*, *14*(3), 88–91.'],
    ['a year and numbers in the title', 'Clawsworth, M. (2021). Naps of 3, 4 and 5 hours since 1999, 2001 and later. *Feline Letters*, *14*(3), 88–91.'],
    ['a journal in short words', 'Clawsworth, M. (2021). Cats at rest. *Proc. Natl. Acad. Naps U.S.A.*, *14*(3), 88–91.'],
    ['a journal with commas', 'Clawsworth, M. (2021). Cats at rest. *Naps, Boxes, and Yarn*, *14*(3), 88–91.'],
    ['a journal in two short words', 'Clawsworth, M. (2021). Cats at rest. *Front. Nap.*, *14*(3), 88–91.'],
    ['a journal in many short words', 'Clawsworth, M. (2021). Cats at rest. *N. Acme J. Nap Med.*, *14*(3), 88–91.'],
    ['a journal whose last word is whole', 'Clawsworth, M. (2021). Cats at rest. *Arch. Gen. Napology*, *14*(3), 88–91.'],
    ['a journal with a letter at its end', 'Clawsworth, M. (2021). Cats at rest. *Proc. Acme Soc. B*, *14*(3), 88–91.'],
    ['a journal with only its first word short', 'Clawsworth, M. (2021). Cats at rest. *Acme J. of Naps*, *14*(3), 88–91.'],
    ['a journal with small words in its middle', 'Clawsworth, M. (2021). Cats at rest. *Proc. of the Natl. Acad. of Naps*, *14*(3), 88–91.'],
    ['a journal with a small word', 'Clawsworth, M. (2021). Cats at rest. *J. of Nap Res.*, *14*(3), 88–91.'],
    ['a journal with a letter in its short name', 'Doe, A. (2021). Do cats nap at noon. *J. Child Psychol. Psychiatry*, *14*(3), 88–91.'],
    ['a journal that begins with a whole word', 'Doe, A. (2021). Do cats nap at noon. *Indian J. Psychiatry*, *14*(3), 88–91.'],
    ['a second sentence in capital letters', 'Doe, A. (2021). Do Cats Nap? A Meta-Analysis. *Psychol. Bull.*, *14*(3), 88–91.'],
    ['a title of two sentences', 'Clawsworth, M. (2021). Is it safe? A review of vitamin D. *Naps*, *14*(3), 88–91.'],
    ['a title with a short word in its middle', 'Clawsworth, M. (2021). Growth of E. coli. *Journal of Naps*, *14*(3), 88–91.'],
    ['a title in capital letters', 'Clawsworth, M. (2021). The Power of Long Naps. *Front. Nap.*, *14*(3), 88–91.'],
    ['an address after "Retrieved from"', 'Clawsworth, M. (2015). Cats at rest. *Feline Letters*, *14*(3), 88–91. Retrieved from https://acme.example/naps'],
    ['an entry without a year', 'Clawsworth, M. (n.d.). Cats at rest. *Feline Letters*, *14*(3), 88–91.'],
    ['an exact date', 'Clawsworth, M. (2021, May 1). Cats at rest. *Acme Weekly*, *14*(3), 88–91.'],
    ['a chapter', 'Doe, J. (2020). Napping in boxes. In A. Smith & B. Roe (Eds.), *Handbook of rest* (2nd ed., pp. 101–120). Acme Press.'],
    ['a chapter without editors', 'Doe, J. (2020). Napping in boxes. In *Proceedings of the Acme Nap Conference* (pp. 1–10). Acme Press.'],
    ['a chapter whose editor had help', 'Doe, J. (2020). Napping in boxes. In A. Smith (with B. Roe) (Ed.), *Handbook of rest* (pp. 1–10). Acme Press.'],
    ['a chapter without pages', 'Doe, J. (2020). Napping in boxes. In A. Smith (Ed.), *Handbook of rest*. Acme Press. https://acme.example/rest'],
    ['a chapter with an edition and no pages', 'Doe, J. (2020). Napping in boxes. In A. Smith (Ed.), *Handbook of rest* (2nd ed.). Acme Press.'],
    ['a chapter in a book with parentheses in its title', 'Doe, J. (2020). Napping (and dreaming) in boxes. In A. Smith (Ed.), *Handbook of rest (and dreams)* (pp. 1–10). Acme Press.'],
    ['a chapter with an article number', 'Doe, J. (2020). Napping in boxes. In *Handbook of rest* (Article 123). Acme Press.'],
    ['a chapter whose title has a sentence with "In"', 'Doe, J. (2020). Memory in cats. In defense of forgetting. In *Proceedings of the Acme Nap Conference* (pp. 1–10). Acme Press.'],
    ['a preprint about a species', 'Doe, J. (2021). *Naps of the zebrafish (Danio rerio)*. bioRxiv.'],
    ['a thesis with a short name in its title', 'Doe, J. (2021). *Validation of the Cat Nap Index (CNI)* [Doctoral dissertation, Acme State University].'],
    ['a data set about a species', 'Doe, J. (2021). *Naps of the zebrafish (Danio rerio)* [Data set]. Acme Data.'],
    ['a program with a short name and a version', 'Doe, J. (2021). *Cat Nap Index (CNI)* (Version 2.1) [Computer software]. Acme Press.'],
    ['a later edition whose title has a sentence with "In"', 'Doe, J. (2020). *Memory in cats. In defense of forgetting* (2nd ed.). Acme Press.'],
    ['a preprint', 'Doe, J. (2021). *Napping in boxes*. bioRxiv. https://doi.org/10.1101/2021.01.01.425001'],
    ['a preprint with its number', 'Doe, J. (2021). *Napping in boxes* (arXiv:2101.12345). arXiv. https://doi.org/10.48550/arXiv.2101.12345'],
    ['a preprint with a question as its title', 'Doe, J. (2021). *Do cats nap in boxes?* PsyArXiv.'],
    ['a thesis', 'Doe, J. (2018). *Napping in boxes* [Doctoral dissertation, Acme State University]. Acme Dissertations.'],
    ['a data set', 'Doe, J. (2021). *Cat naps* [Data set]. Acme Data.'],
    ['a poster', 'Doe, J. (2024, May 3–5). *Napping in boxes* [Poster presentation]. Acme Nap Meeting, Acme City.'],
    ['a report with its number', 'Acme Institute. (2020). *World nap report* (Report No. 12). Acme Press.'],
    ['a program', 'Doe, J. (2020). *Cat statistics* (Version 2.1). Acme Press.'],
    ['a book in a later edition', 'Doe, J. (2020). *The sleeping cat* (2nd ed.). Acme Press.'],
  ])('%s', (_situation, entry) => {
    expect(shown({ rawText: WORDS(entry) })).toBe(entry);
  });

  it('keeps its words when they stand on two lines', () => {
    expect(shown({ rawText: 'Clawsworth, M. (2021). Cats at\n  rest. Feline Letters, 14(3), 88–91.' })).toBe('Clawsworth, M. (2021). Cats at rest. *Feline Letters*, *14*(3), 88–91.');
  });

  it('takes the journal that the reader of the paste found', () => {
    const rawText = 'Clawsworth, M. (2021). Cats at rest. Acta Catol. Sect. B, 14(3), 88–91.';
    expect(shown({ rawText, title: 'Cats at rest', journal: 'acta catol. sect. B' })).toBe('Clawsworth, M. (2021). Cats at rest. *Acta Catol. Sect. B*, *14*(3), 88–91.');
  });

  it.each([
    ["İstanbul'da kedi uykusu", 'Kedi Dergisi'], ["İstanbul'da kedi ve İzmir'de köpek uykusu", 'Kedi Dergisi'], ['Cats at rest', 'İstanbul Kedi Dergisi'],
  ])('has the whole journal in italics after letters that are longer in small: %s', (title, journal) => {
    expect(shown({ rawText: `Clawsworth, M. (2020). ${title}. ${journal}, 35(2), 1–10.`, title, journal })).toBe(`Clawsworth, M. (2020). ${title}. *${journal}*, *35*(2), 1–10.`);
  });

  it.each([
    ['in press', 'Clawsworth, M. (in press). Cats at rest. *Feline Letters*.'],
    ['online first', 'Clawsworth, M. (2021). Cats at rest. *Feline Letters*. Advance online publication. https://doi.org/10.1037/x1'],
  ])('has the journal in italics without a volume when the reader of the paste found it: %s', (_situation, entry) => {
    expect(shown({ rawText: WORDS(entry), title: 'Cats at rest', journal: 'Feline Letters' })).toBe(entry);
  });

  it.each<[string, Partial<Reference>, string]>([
    ['a book', { title: 'The sleeping cat (2nd ed.)' }, 'Doe, J. (2020). *The sleeping cat* (2nd ed.). Acme Press.'],
    ['a web page', { title: 'The sleeping cat' }, 'Acme Institute. (2020, May 1). *The sleeping cat*. https://acme.example/naps'],
    ['a web page whose title ends with a year', { title: 'Naps in the U.S. by state. Estimates for cats, 2019' }, 'Acme Institute. (2020). *Naps in the U.S. by state. Estimates for cats, 2019*. https://acme.example/naps'],
    ['a book whose title has a sentence with "In"', { title: 'Memory in Cats. In Defense of Forgetting' }, 'Doe, J. (2020). *Memory in Cats. In Defense of Forgetting*. Acme Press.'],
  ])('has the title in italics when the reader of the paste found no journal: %s', (_situation, read, entry) => {
    expect(shown({ rawText: WORDS(entry), journal: '', ...read })).toBe(entry);
  });
});

it('has a journal in italics from the end of the title on, when the reader of the paste wrote its name in full', () => {
  const rawText = 'Clawsworth, M. (2021). Naps. Acta Catiatr. Scandinavica, 14(3), 88–91.';
  expect(shown({ rawText, title: 'Naps', journal: 'Acta Catiatrica Scandinavica' })).toBe('Clawsworth, M. (2021). Naps. *Acta Catiatr. Scandinavica*, *14*(3), 88–91.');
});

it.each([
  ['whole', 'Front. Nap.'], ['without its last period', 'Front. Nap'], ['in full', 'Frontiers in Napping'],
])('has a short journal in italics from its first word on, when the reader of the paste wrote it %s', (_how, journal) => {
  expect(shown({ rawText: 'Clawsworth, M. (2021). Naps. Front. Nap., 14(3), 88–91.', title: 'Naps', journal })).toBe('Clawsworth, M. (2021). Naps. *Front. Nap.*, *14*(3), 88–91.');
});

/** The reader of the paste is asked for the journal, and may name a publisher or a site. */
describe('stays upright where the words leave open what stands there', () => {
  it.each<[string, Partial<Reference>, string]>([
    ['a publisher in the place of a journal', { title: 'The sleeping cat', journal: 'Acme Press' }, 'Doe, J. (2020). The sleeping cat. Acme Press.'],
    ['the same with a DOI', { title: 'The sleeping cat', journal: 'Acme Press' }, 'Doe, J. (2020). The sleeping cat. Acme Press. https://doi.org/10.1037/x1'],
    ['a chapter in a book that nobody recognized', { title: 'Napping in boxes', journal: '' }, 'Doe, J. (2020). Napping in boxes. In CatPearls. Acme Press.'],
    ['a title that could be a part of the journal', {}, 'Doe, J. (2020). Sleeping Cats. Front. Nap., 14(3), 88–91.'],
  ])('%s', (_situation, read, entry) => {
    expect(shown({ rawText: entry, ...read })).toBe(entry);
  });
  it('and a short journal gets its italics once the reader names it', () => {
    expect(shown({ rawText: 'Doe, J. (2020). Sleeping Cats. Front. Nap., 14(3), 88–91.', journal: 'Front. Nap.' })).toBe('Doe, J. (2020). Sleeping Cats. *Front. Nap.*, *14*(3), 88–91.');
  });
  it('and a chapter has its book in italics once the reader names it', () => {
    expect(shown({ rawText: 'Doe, J. (2020). Napping in boxes. In CatPearls. Acme Press.', title: 'Napping in boxes', journal: 'CatPearls' })).toBe('Doe, J. (2020). Napping in boxes. In *CatPearls*. Acme Press.');
  });
});

describe('any other entry stays as it was pasted', () => {
  it.each([
    ['Vancouver', 'Clawsworth M, Roe B. Cats at rest. Feline Lett. 2021;14(3):88-91.'],
    ['IEEE', '[3] M. Clawsworth and B. Roe, “Cats at rest,” Feline Letters, vol. 14, no. 3, pp. 88–91, 2021.'],
    ['Harvard', "Clawsworth, M. (2021) 'Cats at rest', Feline Letters, 14(3), pp. 88–91."],
    ['Harvard, with a question as its title', 'Clawsworth, M. (2021) What are we missing? Feline Letters, 14(3), 88–91.'],
    ['Chicago', 'Clawsworth, Mittens. 2021. “Cats at Rest.” Feline Letters 14 (3): 88–91.'],
    ['a volume before the comma', 'Clawsworth, M. (2021). Cats at rest. Feline Lett. 14, 88–91. doi: 10.1037/x1'],
    ['an article number after such a volume', 'Clawsworth, M. (2021). Cats at rest. Feline Lett. 14, 881.'],
    ['pages without a volume', 'Clawsworth, M. (2021). Cats at rest. Feline Letters, 88–91.'],
    ['the year at the end', 'Clawsworth, M. & Roe, B. Cats at rest. Feline Lett. 14, 88–91 (2021).'],
    ['a comma after the title', 'Clawsworth, M. (2021). Cats at rest, Feline Letters, 14(3), 88–91.'],
    ['a book nobody read', 'Doe, J. (2020). The sleeping cat. Acme Press.'],
    ['underscores and asterisks', 'Doe, J. (2020). The _nap_ gene. Acme Press.'],
    ['a few words', 'Smith 2020'],
  ])('%s', (_style, rawText) => {
    expect(shown({ rawText })).toBe(rawText);
  });
});

it.each([
  ['written another way', 'Clawsworth, M. (2021). Cats at rest. Feline Lett. 14, 88–91.'],
  ['also a part of the title', 'Clawsworth, M. (2021). Cats in Feline Letters. Feline Lett. 14, 88–91.'],
])('leaves an entry upright when the journal that the reader of the paste found is %s', (_how, rawText) => {
  expect(shown({ rawText, title: 'Cats at rest', journal: 'Feline Letters' })).toBe(rawText);
});

it('shows the six references of a new account’s first poster in APA style', () => {
  const file = unzipSync(readFileSync(resolve(process.cwd(), 'public/seeds/welcome-cat-poster.postr')));
  const doc = Object.entries(file).filter(([name]) => name.endsWith('.json')).map(([, bytes]) => JSON.parse(strFromU8(bytes))).map((json) => json.doc ?? json).find((json) => json.references);
  const entries = (doc.references as Reference[]).map(shown);
  expect(entries).toHaveLength(6);
  expect(entries.map(WORDS)).toEqual((doc.references as Reference[]).map(({ rawText }) => rawText));
  for (const entry of entries) expect(entry).toMatch(/^[^*]+ \(\d{4}\)\. [^*]+[.?!] \*[^*]+\*, \*\d+\*(\(\d+\))?, \d+–\d+\.$/);
});
