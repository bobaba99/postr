/**
 * The PowerPoint file of a poster that wears a Glow up: the pieces of the look
 * lie behind the words, and the words take its colors. Most looks here are made
 * by hand, so that every color and every place in the file is known.
 */
import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import type { HeadingStyle, Palette, PieceId, PosterDoc, PosterLook } from '@postr/shared';
import { LANDSCAPE, posterBoxes } from '@/glowup/__tests__/posterBoxes';
import { drawLook } from '@/glowup/drawing/lookLayer';
import type { LookOnPaper } from '@/glowup/dress';
import { newLook } from '@/glowup/look';
import { TOPICS } from '@/glowup/topics';
import { parsePptx } from '@/import/pptx/parsePptx';
import { exportPosterPptx } from '../pptx/writer';
import { TINY_PNG_BYTES, makeFixtureDoc } from './fixtures';
import { colorIn, inches, letterColor, objectsOf, piecesOf, saying, settings, wordsIn } from './slideObjects';
import type { SlideObject } from './slideObjects';

const PALETTE: Palette = {
  bg: '#ffffff', primary: '#1a1a26', accent: '#7c6aed', accent2: '#4a6cf7', muted: '#6b7280', headerBg: '#f3f4f6', headerFg: '#1a1a26',
};
const COLORS: LookOnPaper['colors'] = {
  banner: '#1f3a5f', title: '#ffffff', names: '#ffeecc', affiliations: '#cceeff', headingWords: '#225588', headingLine: '#dd8833',
};

const piece = (id: PieceId, [x, y, width, height]: number[], color: string) =>
  `<g data-piece="${id}" data-part="made-up"><rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${color}"/></g>`;

/** A rectangle for each piece, in tenths of an inch. The heading "Methods" stands at 20, 80, is 150 wide, saved as 12 tall and drawn 19 tall. */
const LOOK: LookOnPaper = {
  look: newLook('day', 'cats'),
  markup: [
    piece('banner', [0, 0, 480, 75], '#1f3a5f'),
    piece('headingLines', [20, 92, 150, 2], '#dd8833'),
    piece('headingIcons', [90, 82, 8, 8], '#dd8833'),
    piece('bottomBorder', [10, 350, 440, 5], '#225588'),
  ].join(''),
  colors: COLORS,
  places: { titleOverflow: 0, heights: { head1: 19 }, wordsBesideNumber: { head1: 11.5 }, wordsWidth: {}, figures: {} },
};

const fileOf = async (look?: LookOnPaper | null, changes: Partial<PosterDoc> = {}) =>
  exportPosterPptx(makeFixtureDoc({ palette: PALETTE, ...changes }), { fetcher: async () => TINY_PNG_BYTES, look, attribution: { paidPlan: true } });
const slideOf = async (...args: Parameters<typeof fileOf>) => objectsOf((await fileOf(...args)).bytes);
const isOfThePoster = ({ name, words, element }: SlideObject) => !name.startsWith('Glow up: ') && (words !== '' || element.nodeName !== 'p:sp');
const saysInstead = (id: string, content: string) => makeFixtureDoc().blocks.map((block) => (block.id === id ? { ...block, content } : block));
const headingsWith = (border: HeadingStyle['border'], fill = false): Partial<PosterDoc> => ({ headingStyle: { border, fill, align: 'left' } });

/** What the letters are colored with and how far apart the lines lie, in thousandths of a percent: in a plain file, and with LOOK. */
const TEXTS = [
  { what: 'the title', words: 'Whisker Maps & ', plain: ['1A1A26', '115000'], dressed: ['FFFFFF', '95800'] },
  { what: 'the names', words: 'John Smith', plain: ['1A1A26', '115000'], dressed: ['FFEECC', '95800'] },
  { what: 'the marks beside a name', words: '1,†', plain: ['7C6AED', '115000'], dressed: ['FFEECC', '95800'] },
  { what: 'the affiliations', words: 'Sample Research Institute', plain: ['6B7280', '115000'], dressed: ['CCEEFF', '95800'] },
  { what: 'a heading', words: 'Methods', plain: ['7C6AED', '130000'], dressed: ['225588', '108300'] },
  { what: 'body text', words: 'We measured ', plain: ['1A1A26', '155000'], dressed: ['1A1A26', '129200'] },
] as const;

describe('a poster without a look', () => {
  it.each([undefined, null])('has no piece of one in its file (look: %s)', async (look) => {
    expect(piecesOf(await slideOf(look))).toEqual([]);
  });

  it.each(TEXTS)('keeps its own color and the line spacing it always had for $what', async ({ words, plain: [color, spacing] }) => {
    const text = saying(await slideOf(), words);
    expect(letterColor(text, words)).toBe(color);
    expect(settings(text, 'a:spcPct', 'val')).toEqual([spacing]);
  });

  it.each([
    ['a line of 1 point under it', 'bottom', '12700', [20, 92, 150, 0]],
    ['a thick line of 2.4 points under it', 'thick', '30480', [20, 92, 150, 0]],
    ['a bar of 2.5 points at its side', 'left', '31750', [20, 80, 0, 12]],
  ] as const)('keeps a heading with %s, in its own accent color', async (_what, border, width, place) => {
    const slide = await slideOf(null, headingsWith(border));
    const line = slide[slide.indexOf(saying(slide, 'Methods')) + 1]!;
    expect(line.place).toEqual(place.map((units) => inches(units / 10)));
    expect(settings(line, 'a:ln', 'w')).toEqual([width]);
    expect(colorIn(line.element)).toBe('7C6AED');
  });

  it('keeps the color of a caption, and single lines', async () => {
    const caption = saying(await slideOf(), 'Nap duration');
    expect(letterColor(caption, 'Figure 1. ')).toBe('6B7280');
    expect(settings(caption, 'a:spcPct', 'val')).toEqual([]);
  });

  it('keeps a heading in a box with square corners and a line of 1 point', async () => {
    const box = saying(await slideOf(null, headingsWith('box')), 'Methods');
    expect(box.place).toEqual([2, 8, 15, 1.2].map(inches));
    expect(settings(box, 'a:prstGeom', 'prst')).toEqual(['rect']);
    expect(settings(box, 'a:ln', 'w')).toEqual(['12700']);
    expect(colorIn(box.element.getElementsByTagName('a:ln')[0]!)).toBe('7C6AED');
  });
});

describe('a poster with a look', () => {
  it('has the look behind every word: its pieces are the first objects on the slide, each under its name', async () => {
    const slide = await slideOf(LOOK);
    const pieces = piecesOf(slide);
    expect(slide.slice(0, 4)).toEqual(pieces);
    expect(pieces.map(({ name, place }) => [name, place])).toEqual([
      ['Glow up: Banner', [0, 0, inches(48), inches(7.5)]],
      ['Glow up: Heading lines', [inches(2), inches(9.2), inches(15), inches(0.2)]],
      ['Glow up: Heading icons', [inches(9), inches(8.2), inches(0.8), inches(0.8)]],
      ['Glow up: Bottom border', [inches(1), inches(35), inches(44), inches(0.5)]],
    ]);
  });

  it('keeps every word, figure and table where the plain file has it, in letters of the same size', async () => {
    const letters = (each: SlideObject) => (each.element.nodeName === 'p:graphicFrame' ? 'a table' : settings(each, 'a:rPr', 'sz'));
    const [plain, dressed] = [await slideOf(), await slideOf(LOOK)].map((slide) =>
      slide.filter(isOfThePoster).map((each) => [each.words.replace('\t', ' '), each.words.endsWith('Methods') ? 'a heading' : each.place, letters(each)]));
    expect(plain!.length).toBeGreaterThan(8);
    expect(dressed).toEqual(plain);
  });

  it('below a title with more lines than its block, everything but the title is as far down as the sheet pushes it', async () => {
    const [usual, pushed] = [await slideOf(LOOK), await slideOf({ ...LOOK, places: { ...LOOK.places, titleOverflow: 21 } })].map((slide) => slide.filter(isOfThePoster));
    expect(pushed!.map(({ words, place: [, top] }, i) => [words, top - usual![i]!.place[1]])).toEqual(
      usual!.map(({ words }) => [words, words.startsWith('Whisker Maps') ? 0 : inches(2.1)]));
  });

  it.each([
    ['full size', {}, 1],
    ['half size', { widthIn: 72, heightIn: 48 }, 0.5],
  ])('begins the words 0.1 inches of the poster inside their block, as the sheet does, at %s', async (_which, size, scale) => {
    const slide = await slideOf(LOOK, size);
    for (const words of ['Whisker Maps', 'John Smith', 'Methods', 'We measured', 'Rotated aside', 'References']) {
      expect(['lIns', 'rIns'].map((side) => settings(saying(slide, words), 'a:bodyPr', side)), words).toEqual(Array(2).fill([`${inches(0.1 * scale)}`]));
    }
  });

  it('calls the line under the title of a Close-up "Title line", as the panel does', async () => {
    const [first] = await slideOf({ ...LOOK, look: newLook('closeup', 'cats') });
    expect(first!.name).toBe('Glow up: Title line');
  });

  it.each(TEXTS)('gives $what the color it has on the sheet, and lines as far apart as there', async ({ words, dressed: [color, spacing] }) => {
    const text = saying(await slideOf(LOOK), words);
    expect(letterColor(text, words)).toBe(color);
    expect(settings(text, 'a:spcPct', 'val')).toEqual([spacing]);
  });

  it.each([
    ['full size', {}, 1],
    ['half size', { widthIn: 72, heightIn: 48 }, 0.5],
  ])('begins every line of a numbered heading where the sheet has its words, at %s', async (_which, size, scale) => {
    const heading = saying(await slideOf(LOOK, { ...size, blocks: saysInstead('head1', 'Materials and <b>methods</b>') }), 'Materials');
    const beside = inches(1.15 * scale);
    expect(heading.words).toBe('1.\tMaterials and methods');
    expect(settings(heading, 'a:tab', 'pos')).toEqual([`${beside}`]);
    expect(['marL', 'indent'].map((name) => settings(heading, 'a:pPr', name))).toEqual([[`${beside}`], [`-${beside}`]]);
  });

  it.each([
    ['on a plain poster', null, 'left'],
    ['that stands in the middle', LOOK, 'center'],
    ['that the sheet drew without a number', { ...LOOK, places: { ...LOOK.places, wordsBesideNumber: {} } }, 'left'],
  ] as const)('writes the number of a heading %s right in front of its words', async (_which, look, align) => {
    const heading = saying(await slideOf(look, { headingStyle: { border: 'none', fill: false, align } }), 'Methods');
    expect(heading.words).toBe('1. Methods');
    expect(['marL', 'indent', 'algn'].map((name) => settings(heading, 'a:pPr', name)[0])).toEqual(['0', '0', align === 'center' ? 'ctr' : 'l']);
  });

  // The sheet has 4 units between the number and the words. In the file a space stands there: 2 of them, for letters of 8.
  it.each([
    ['none', LOOK, [2, 2]],
    ['box', LOOK, [6.62, 6.62]],
    ['none', { ...LOOK, places: { ...LOOK.places, wordsBesideNumber: {} } }, [1, 1]],
  ] as const)('gives the words of a heading in the middle as much room as on the sheet (%s)', async (border, look, room) => {
    const { styles } = makeFixtureDoc();
    const middle = { headingStyle: { border, fill: false, align: 'center' }, styles: { ...styles, heading: { ...styles.heading, size: 8 } } } as const;
    const heading = saying(await slideOf(look, middle), 'Methods');
    const inside = ['lIns', 'rIns'].map((side) => Number(settings(heading, 'a:bodyPr', side)[0]) / inches(0.1));
    expect(inside).toEqual(room.map((units) => expect.closeTo(units, 1)));
  });

  it('says how a paragraph is set once, at its start, as the file format has it', async () => {
    const paragraphs = (await slideOf(LOOK)).flatMap(({ element }) => [...element.getElementsByTagName('a:p')]);
    const withSettings = paragraphs.filter((paragraph) => paragraph.getElementsByTagName('a:pPr').length);
    expect(withSettings.length).toBeGreaterThan(8);
    for (const paragraph of withSettings) {
      expect([paragraph.firstElementChild!.nodeName, paragraph.getElementsByTagName('a:pPr').length], wordsIn(paragraph)).toEqual(['a:pPr', 1]);
    }
  });

  it('gives the word "References" the color of the headings, and lines closer together than in a plain file', async () => {
    const spacingIn = async (look: LookOnPaper | null) => {
      const list = saying(await slideOf(look), 'References');
      expect(letterColor(list, 'References')).toBe(look ? '225588' : '7C6AED');
      return Number(settings(list, 'a:spcPct', 'val')[0]);
    };
    expect(await spacingIn(null)).toBe(120_000);
    expect(await spacingIn(LOOK)).toBeLessThan(120_000);
  });

  it('keeps the room below "References" and below each entry, and the entries a little paler, as on the sheet', async () => {
    const [reference] = makeFixtureDoc().references;
    const slide = await slideOf(LOOK, { references: [reference!, { ...reference!, id: 'second' }] });
    const [title, ...entries] = [...saying(slide, 'References').element.getElementsByTagName('a:p')];
    const in100thsOfAPoint = (paragraph: Element) => [...paragraph.getElementsByTagName('a:spcPts')].map((points) => Number(points.getAttribute('val')));
    const opacities = (paragraph: Element) => [...paragraph.getElementsByTagName('a:rPr')].map((run) => run.getElementsByTagName('a:alpha')[0]?.getAttribute('val') ?? null);
    expect(new Set(in100thsOfAPoint(title!)), '0.3 inches').toEqual(new Set([2160]));
    expect(opacities(title!)).toEqual([null]);
    expect(entries).toHaveLength(2);
    for (const entry of entries) {
      expect(new Set(in100thsOfAPoint(entry)), '0.2 inches').toEqual(new Set([1440]));
      expect(new Set(opacities(entry))).toEqual(new Set(['85000']));
    }

    const plain = saying(await slideOf(), 'References');
    expect([settings(plain, 'a:spcPts', 'val'), settings(plain, 'a:alpha', 'val')], 'a plain file stays as it was').toEqual([[], []]);
  });

  it.each(['bottom', 'thick'] as const)('leaves out the poster’s own line under a heading (%s), because the look draws one there', async (border) => {
    const plain = await slideOf(null, headingsWith(border));
    const dressed = await slideOf(LOOK, headingsWith(border));
    const isOwnLine = ({ element }: SlideObject) => element.getElementsByTagName('a:prstGeom')[0]?.getAttribute('prst') === 'line';
    expect([plain, dressed].map((slide) => slide.filter(isOwnLine).length)).toEqual([1, 0]);
  });
});

describe('a list on a poster', () => {
  const blocks = saysInstead('text1', 'Before<ul><li>A <b>round</b> point</li><li>Another</li></ul>Between<ol><li>Step one</li><li>Step <i>two</i></li></ol>');
  const itemsOf = async (look: LookOnPaper | null) =>
    [...saying(await slideOf(look, { blocks }), 'Another').element.getElementsByTagName('a:p')].map((item) => {
      const [first] = item.getElementsByTagName('a:pPr');
      const marker = [...first!.children].find(({ nodeName }) => ['a:buNone', 'a:buChar', 'a:buAutoNum'].includes(nodeName))!;
      return [wordsIn(item), Number(first!.getAttribute('marL')), Number(first!.getAttribute('indent')), marker.nodeName, marker.getAttribute('startAt')];
    });

  it('with a look has its words 1.2 letters in, as on the sheet, and leaves the counting to PowerPoint', async () => {
    const within = Math.round(1.2 * makeFixtureDoc().styles.body.size * 91_440);
    expect(await itemsOf(LOOK)).toEqual([
      ['Before', 0, 0, 'a:buNone', null],
      ['A round point', within, -within, 'a:buChar', null],
      ['Another', within, -within, 'a:buChar', null],
      ['Between', 0, 0, 'a:buNone', null],
      ['Step one', within, -within, 'a:buAutoNum', null],
      ['Step two', within, -within, 'a:buAutoNum', null],
    ]);
  });

  /** Each line of a text in the file: its mark, how far in its words and its first line begin, in tenths of a letter, and its words. "⏎" is a line break inside of it. */
  const linesOf = async (content: string, look: LookOnPaper | null = LOOK) => {
    const text = (await slideOf(look, { blocks: saysInstead('text1', content) })).find(({ words }) => words.includes('Aa'))!;
    const lines = [...text.element.getElementsByTagName('a:p')].map((line) => {
      const [settings] = line.getElementsByTagName('a:pPr');
      const [mark] = ['a:buChar', 'a:buAutoNum'].flatMap((name) => [...settings!.getElementsByTagName(name)]);
      const inLetters = (attribute: string) => Math.round(Number(settings!.getAttribute(attribute)) / (makeFixtureDoc().styles.body.size * 9_144));
      const words = [...line.children].map((part) => (part.nodeName === 'a:br' ? '⏎' : part.nodeName === 'a:r' ? wordsIn(part) : '')).join('');
      return [mark ? (mark.getAttribute('char') ?? `from ${mark.getAttribute('startAt') ?? 1}`) : '', inLetters('marL'), inLetters('marL') + inLetters('indent'), words];
    });
    return { lines, text };
  };

  it.each<[string, string, [string, number, number, string][]]>([
    ['with a list inside an item', '<ul><li>Aa<ul><li>Bb</li></ul></li><li>Cc</li></ul>Dd', [['•', 12, 0, 'Aa'], ['◦', 24, 12, 'Bb'], ['•', 12, 0, 'Cc'], ['', 0, 0, 'Dd']]],
    ['with a list inside a list, as Google Docs copies it', '<ol><li>Aa</li><ul><li>Bb</li></ul><li>Cc</li></ol>', [['from 1', 12, 0, 'Aa'], ['◦', 24, 12, 'Bb'], ['from 1', 12, 0, 'Cc']]],
    ['three lists deep, each of which goes on after the one inside it', '<ul><li>Aa<ol><li>Bb<ul><li>Cc</li></ul></li><li>Dd</li></ol></li><li>Ee</li></ul>', [['•', 12, 0, 'Aa'], ['from 1', 24, 12, 'Bb'], ['▪', 36, 24, 'Cc'], ['from 1', 24, 12, 'Dd'], ['•', 12, 0, 'Ee']]],
    ['four lists deep', '<ul><li>Aa<ul><li>Bb<ul><li>Cc<ul><li>Dd</li></ul></li></ul></li></ul></li></ul>', [['•', 12, 0, 'Aa'], ['◦', 24, 12, 'Bb'], ['▪', 36, 24, 'Cc'], ['▪', 48, 36, 'Dd']]],
    ['of ten or more inside an item, where its numbers have room', `Aa<ul><li>Bb<ol>${'<li>Cc</li>'.repeat(10)}</ol></li></ul>`, [['', 0, 0, 'Aa'], ['•', 12, 0, 'Bb'], ...Array<[string, number, number, string]>(10).fill(['from 1', 24, 6, 'Cc'])]],
    ['with a line break at the end of its items, as Safari saves them', '<ol><li>Aa<br></li><li>Bb<br></li></ol>Cc', [['from 1', 12, 0, 'Aa'], ['from 1', 12, 0, 'Bb'], ['', 0, 0, 'Cc']]],
    ['with a second line inside an item, from Shift and Enter', '<ol><li>Aa<br>more</li><li>Bb\nmore</li><li>Cc<br><br>more</li></ol>', [['from 1', 12, 0, 'Aa⏎more'], ['from 1', 12, 0, 'Bb⏎more'], ['from 1', 12, 0, 'Cc⏎⏎more']]],
    ['with an empty item, which has a mark', '<ul><li>Aa</li><li><br></li><li></li><li>Bb</li></ul>', [['•', 12, 0, 'Aa'], ['•', 12, 0, ' '], ['•', 12, 0, ' '], ['•', 12, 0, 'Bb']]],
    ['with words after an inner list', '<ul><li>Aa<ul><li>Bb</li></ul>more</li><li>Cc</li></ul>', [['•', 12, 0, 'Aa'], ['◦', 24, 12, 'Bb'], ['', 12, 12, 'more'], ['•', 12, 0, 'Cc']]],
    ['that begins at 5: every item says so, as PowerPoint writes it', '<ol start="5"><li>Aa</li><li>Bb</li></ol>', [['from 5', 12, 0, 'Aa'], ['from 5', 12, 0, 'Bb']]],
  ])('with a look, a list %s, is as on the sheet', async (_what, content, expected) => {
    expect((await linesOf(content)).lines).toEqual(expected);
  });

  it('with a look, each line says how deep it stands, because PowerPoint counts the items of each depth by themselves', async () => {
    const { text } = await linesOf('<ol><li>Aa<ol><li>Bb</li></ol>more</li><li>Cc</li></ol>Dd');
    const depths = [...text.element.getElementsByTagName('a:p')].map((line) => [wordsIn(line), Number(line.getElementsByTagName('a:pPr')[0]!.getAttribute('lvl') ?? 0)]);
    expect(depths, 'also words that go on: as deep as the item itself, they would start its list again').toEqual([['Aa', 0], ['Bb', 1], ['more', 1], ['Cc', 0], ['Dd', 0]]);
  });

  it('with a look, an item that holds nothing but another list takes no line of its own', async () => {
    const { lines } = await linesOf('<ul><li><ul><li>Aa</li></ul></li><li>Bb</li></ul>');
    expect(lines).toEqual([['◦', 24, 12, 'Aa'], ['•', 12, 0, 'Bb']]);
  });

  it('with a look, a list of ten or more has room for two digits: its numbers stick out at the left, as on the sheet, and all words stay in place', async () => {
    const { lines, text } = await linesOf(`Aa<ol>${'<li>Bb</li>'.repeat(10)}</ol><ul><li>Cc</li></ul>`);
    const { text: usual } = await linesOf('Aa<ol><li>Bb</li></ol>');
    expect(lines).toEqual([['', 6, 6, 'Aa'], ...Array(10).fill(['from 1', 18, 0, 'Bb']), ['•', 18, 6, 'Cc']]);
    const sixTenths = Math.round(0.6 * makeFixtureDoc().styles.body.size * 91_440);
    expect(usual.place[0] - text.place[0], 'the box begins further left').toBeCloseTo(sixTenths, -2);
    expect(text.place[2] - usual.place[2], 'and ends where it did').toBeCloseTo(sixTenths, -2);
    expect(text.element.getElementsByTagName('a:tab'), 'a tab that somebody types later goes as far as in any other text').toHaveLength(0);
  });

  it('with a look, a list at the start of a text has its room above in the box, because programs leave out the room above a first line', async () => {
    const top = async (content: string) => Number(settings((await linesOf(content)).text, 'a:bodyPr', 'tIns')[0]);
    const quarter = 0.25 * makeFixtureDoc().styles.body.size * 91_440;
    expect((await top('<ul><li>Aa</li></ul>')) - (await top('Aa'))).toBeCloseTo(quarter, -3);
    const { text } = await linesOf('<ul><li>Aa</li></ul>');
    expect(text.element.getElementsByTagName('a:spcBef'), 'and once, for a program that does keep it').toHaveLength(0);
  });

  it('with a look, a line break inside an item is as tall as the letters beside it', async () => {
    const { text } = await linesOf('<ul><li>Aa<br><br>more</li></ul>');
    const sizes = [...text.element.getElementsByTagName('a:br')].map((lineBreak) => lineBreak.getElementsByTagName('a:rPr')[0]?.getAttribute('sz'));
    expect(sizes).toEqual(Array(2).fill(`${makeFixtureDoc().styles.body.size * 720}`));
  });

  it('keeps a quarter of a letter free above and below, as on the sheet', async () => {
    const roomOf = (line: Element) => ['a:spcBef', 'a:spcAft'].map((side) => Number(line.getElementsByTagName(side)[0]?.firstElementChild?.getAttribute('val') ?? 0));
    const lines = async (look: LookOnPaper | null) => [...saying(await slideOf(look, { blocks }), 'Another').element.getElementsByTagName('a:p')].map(roomOf);
    const quarter = Math.round(0.25 * makeFixtureDoc().styles.body.size * 720);
    expect(await lines(LOOK)).toEqual([[0, 0], [quarter, 0], [0, 0], [quarter, 0], [quarter, 0], [0, 0]]);
    expect((await lines(null)).flat(), 'a plain file stays as it was').toEqual(Array(12).fill(0));
    const { text } = await linesOf('Aa<ul><li>Bb<ol><li>Cc</li></ol></li><li>Dd</li></ul><ol><li>Ee</li></ol>');
    const inAndBeside = [...text.element.getElementsByTagName('a:p')].map(roomOf);
    expect(inAndBeside, 'around an inner list, and once between two lists').toEqual([[0, 0], ...Array(4).fill([quarter, 0])]);
  });

  it('in a caption, a note or a cell has its words 1.2 of the letters there in, and "Table 1." on a line of its own', async () => {
    const list = '<ul><li>One</li><li>Two</li></ul>';
    const noteOn = async (note: string) =>
      (await slideOf(LOOK, { blocks: makeFixtureDoc().blocks.map((block) => (block.type === 'table' ? { ...block, note } : block)) })).filter(({ words }) => words.includes('One')).at(-1)!;
    const withLists = makeFixtureDoc().blocks.map((block) =>
      block.type === 'table' ? { ...block, caption: list, note: list, tableData: { ...block.tableData!, cells: [list, 'Naps', 'Cats', '42'] } } : block);
    const slide = await slideOf(LOOK, { blocks: withLists });
    const lines = slide.flatMap(({ element }) => [...element.getElementsByTagName('a:p')]);
    const items = lines.filter((line) => ['One', 'Two'].includes(wordsIn(line)) && line.getElementsByTagName('a:buChar').length);
    expect(lines.map(wordsIn)).toContain('Table 1. ');
    const within = items.map((item) => Number(item.getElementsByTagName('a:pPr')[0]!.getAttribute('marL')));
    const letters = items.map((item) => Number(item.getElementsByTagName('a:rPr')[0]!.getAttribute('sz')));
    expect(items).toHaveLength(6);
    expect(new Set(letters).size, 'smaller letters in captions and notes').toBe(2);
    within.forEach((indent, i) => expect(indent / (letters[i]! * 127)).toBeCloseTo(1.2, 2));
    const roomAbove = items.map((item, i) => Number(item.getElementsByTagName('a:spcBef')[0]?.firstElementChild?.getAttribute('val') ?? 0) / letters[i]!);
    const [plainNote, listNote] = [await noteOn('One'), await noteOn(list)].map((note) => Number(settings(note, 'a:bodyPr', 'tIns')[0]) / (letters.at(-1)! * 127));
    expect(listNote! - plainNote!, 'a quarter of a letter in the box of the note').toBeCloseTo(0.25, 2);
    expect(roomAbove.map((share) => Math.round(share * 100)), 'in the cell, below "Table 1.", and in the note, whose box has it').toEqual([0, 0, 25, 0, 0, 0]);
  });

  it('of ten or more in a caption leaves "Table 1." where its words begin, too', async () => {
    const captionOf = async (items: number) => {
      const list = `<ol>${'<li>One</li>'.repeat(items)}</ol>`;
      return saying(await slideOf(LOOK, { blocks: makeFixtureDoc().blocks.map((block) => (block.type === 'table' ? { ...block, caption: list } : block)) }), 'Table 1.');
    };
    const [few, ten] = [await captionOf(2), await captionOf(10)];
    const letters = Number(settings(ten, 'a:rPr', 'sz')[0]) * 127;
    const [label, item] = [...ten.element.getElementsByTagName('a:p')].map((line) => Number(line.getElementsByTagName('a:pPr')[0]!.getAttribute('marL')) / letters);
    expect((few.place[0] - ten.place[0]) / letters, 'the box begins further left').toBeCloseTo(0.6, 2);
    expect((ten.place[2] - few.place[2]) / letters, 'and ends where it did').toBeCloseTo(0.6, 2);
    expect([label, item], 'and the words as far in').toEqual([expect.closeTo(0.6, 2), expect.closeTo(1.8, 2)]);
  });

  it('stays as it was in a plain file', async () => {
    expect((await itemsOf(null)).slice(3)).toEqual([
      ['Between', 0, 0, 'a:buNone', null],
      ['Step one', 342_900, -342_900, 'a:buAutoNum', '1'],
      ['Step two', 342_900, -342_900, 'a:buAutoNum', '1'],
    ]);
  });
});

describe('a line end in a title or a heading', () => {
  /** A pasted title has one where the line ended in the other program. The sheet shows it as a space. */
  it('is a space on a poster with a look, as on the sheet', async () => {
    const blocks = makeFixtureDoc().blocks.map((block) => (['title1', 'head1'].includes(block.id) ? { ...block, content: 'Cats\nand keyboards' } : block));
    const texts = (await slideOf(LOOK, { blocks })).filter(({ words }) => words.includes('keyboards'));
    expect(texts.map(({ words }) => words.replace('1.\t', ''))).toEqual(['Cats and keyboards', 'Cats and keyboards']);
    expect(texts.map(({ element }) => element.getElementsByTagName('a:p').length)).toEqual([1, 1]);
  });

  it('that somebody set is kept, and the second line of a numbered heading stands under the words, not under the number', async () => {
    const heading = saying(await slideOf(LOOK, { blocks: saysInstead('head1', 'Materials<br>and methods') }), 'Materials');
    const places = [...heading.element.getElementsByTagName('a:p')].map((line) => {
      const [first] = line.getElementsByTagName('a:pPr');
      return [wordsIn(line), first!.getAttribute('marL'), first!.getAttribute('indent')];
    });
    const beside = `${inches(1.15)}`;
    expect(places).toEqual([['1.\tMaterials', beside, `-${beside}`], ['and methods', beside, '0']]);
  });
});

it('lowers the 2 of H₂O by a fifth of a letter on a poster with a look, as the sheet does: further down it would push the next line away', async () => {
  const blocks = saysInstead('text1', 'H<sub>2</sub>O on 3 m<sup>2</sup>');
  const heights = async (look: LookOnPaper | null) => settings(saying(await slideOf(look, { blocks }), ' on 3 m'), 'a:rPr', 'baseline');
  expect(await heights(LOOK)).toEqual([null, '-20000', '30000']);
  expect(await heights(null), 'a plain file stays as it was').toEqual([null, '-40000', '30000']);
});

it('can be opened when a text, the title and a name hold a character that no XML may have, such as the soft line break of a text copied from PowerPoint', async () => {
  const { authors, blocks } = makeFixtureDoc();
  const pasted = (text: string) => `${text.slice(0, 4)}\u000B${text.slice(4)}\uFFFE`;
  const { bytes } = await fileOf(LOOK, {
    authors: authors.map((author) => ({ ...author, name: pasted(author.name) })),
    blocks: blocks.map((block) => (['title1', 'head1', 'text1'].includes(block.id) ? { ...block, content: pasted('Cats and keyboards') } : block)),
  });
  const parts = Object.entries(unzipSync(bytes)).filter(([name]) => /\.(xml|rels)$/.test(name));
  const broken = parts.filter(([, part]) => new DOMParser().parseFromString(strFromU8(part), 'text/xml').getElementsByTagName('parsererror').length);
  expect(broken.map(([name]) => name)).toEqual([]);
  expect(objectsOf(bytes).filter(({ words }) => words.includes('Cats and keyboards'))).toHaveLength(3);
});

describe('a word in the title that somebody colored by hand', () => {
  /** On white, #777777 has a contrast of 4.48 to 1 and #767676 one of 4.54. Words need 4.5. */
  it.each([
    ['takes the title’s color where it would vanish on the banner', '#777777', '#ffffff', '1F3A5F'],
    ['does so too when its color is saved as red, green and blue', 'rgb(250, 250, 250)', '#ffffff', '1F3A5F'],
    ['keeps its own color where that stays readable', '#767676', '#ffffff', '767676'],
    ['keeps its own color without a banner behind it', '#777777', undefined, '777777'],
  ])('%s', async (_what, color, banner, expected) => {
    const content = `Maps and <span style="color: ${color}">naps</span>`;
    const blocks = makeFixtureDoc().blocks.map((block) => (block.type === 'title' ? { ...block, content } : block));
    const slide = await slideOf({ ...LOOK, colors: { ...COLORS, banner, title: '#1f3a5f' } }, { blocks });
    expect(letterColor(saying(slide, 'Maps and '), 'naps')).toBe(expected);
  });
});

describe('a heading with a frame, on a poster with a look', () => {
  // On the sheet a block has a frame of one unit that nobody sees. The bar begins inside it, is 3 wide, and 6 more are left free.
  it.each([
    ['the sheet drew the heading', LOOK, 1.9],
    ['its block, where the sheet drew none', { ...LOOK, places: { ...LOOK.places, heights: {} } }, 1.2],
  ])('has a bar 0.3 inches wide in the look’s color with the words 1 inch in, as tall as %s', async (_what, look, height) => {
    const slide = await slideOf(look, headingsWith('left'));
    const words = saying(slide, 'Methods');
    const bar = slide[slide.indexOf(words) + 1]!;
    expect(bar.place).toEqual([2.1, 8.1, 0.3, height - 0.2].map(inches));
    expect(settings(bar, 'a:prstGeom', 'prst')).toEqual(['rect']);
    expect(colorIn(bar.element)).toBe('DD8833');
    expect(words.place).toEqual([2, 8, 15, height].map(inches));
    expect(settings(words, 'a:bodyPr', 'lIns')).toEqual([`${inches(1)}`]);
  });

  it('has a box with round corners and a line of 0.1 inches in the look’s color, as tall as the sheet drew the heading', async () => {
    const box = saying(await slideOf(LOOK, headingsWith('box')), 'Methods');
    // On the sheet the line fills the tenth of an inch inside the frame. PowerPoint draws one along the edge of its box, half outside.
    expect(box.place).toEqual([2.15, 8.15, 14.7, 1.6].map(inches));
    expect(settings(box, 'a:prstGeom', 'prst')).toEqual(['roundRect']);
    expect(settings(box, 'a:gd', 'fmla'), 'corners of 0.3 inches, as a share of the shorter side').toEqual([`val ${Math.round((0.3 / 1.6) * 100_000)}`]);
    expect(settings(box, 'a:ln', 'w')).toEqual([`${inches(0.1)}`]);
    expect(colorIn(box.element.getElementsByTagName('a:ln')[0]!)).toBe('DD8833');
    const [left, top, right, bottom] = ['lIns', 'tIns', 'rIns', 'bIns'].map((side) => Number(settings(box, 'a:bodyPr', side)[0]));
    // The words begin 0.8 and 0.5 inches inside the block: 0.15 to the box, 0.088 that PowerPoint keeps clear of the corners, and these.
    expect([left, top, right, bottom].map((side) => (side! / inches(1)).toFixed(3))).toEqual(['0.562', '0.262', '0.562', '0.262']);
  });

  it.each([
    ['a box', headingsWith('box'), '3000'],
    ['a tinted box', headingsWith('box', true), '8000'],
    ['a tinted line of words', headingsWith('none', true), '8000'],
  ])('%s is filled with a little of the look’s color', async (_what, headings, share) => {
    const [fill] = saying(await slideOf(LOOK, headings), 'Methods').element.getElementsByTagName('p:spPr')[0]!.getElementsByTagName('a:solidFill');
    expect(colorIn(fill!)).toBe('DD8833');
    expect(fill!.getElementsByTagName('a:alpha')[0]!.getAttribute('val')).toBe(share);
  });
});

describe('a heading with a word that is wider than its block, on a poster with a look', () => {
  /** The block of the heading is 150 wide. Its number and the gap take 11.5, its longest word 147. */
  const wide = { ...LOOK, places: { ...LOOK.places, wordsWidth: { head1: 147 } } };

  it.each([
    ['a line', 'bottom', 1, 1, 0.5],
    ['a bar', 'left', 10, 1, 0.5],
    ['a box', 'box', 8, 8, 5],
  ] as const)('has a frame that the word fits in, beside its number (%s)', async (_what, border, before, after, above) => {
    const words = saying(await slideOf(wide, headingsWith(border)), 'Methods');
    const room = ['lIns', 'rIns', 'tIns'].map((side) => Number(settings(words, 'a:bodyPr', side)[0]) / inches(0.1));
    expect(room).toEqual([before, after, above].map((units) => expect.closeTo(units, 2)));
    expect(words.place[0]).toBe(inches(2));
    expect(words.place[2]! / inches(0.1), 'one unit more, for a program with slightly wider letters').toBeCloseTo(before + 11.5 + 147 + after + 1, 2);
  });

  it.each([
    ['box', headingsWith('box'), [2.15, 8.15, 14.7, 1.6], 'roundRect'],
    ['tint', headingsWith('none', true), [2, 8, 15, 1.9], 'rect'],
  ] as const)('its %s stays as wide as the block, as on the sheet', async (_what, headings, place, shape) => {
    const slide = await slideOf(wide, headings);
    const words = saying(slide, 'Methods');
    const behind = slide[slide.indexOf(words) - 1]!;
    expect(behind.place).toEqual(place.map(inches));
    expect(settings(behind, 'a:prstGeom', 'prst')).toEqual([shape]);
    expect(colorIn(behind.element.getElementsByTagName('a:solidFill')[0]!)).toBe('DD8833');
    expect(words.element.getElementsByTagName('p:spPr')[0]!.getElementsByTagName('a:solidFill')).toHaveLength(0);
  });

  it('keeps one frame while every word fits, to the last hundredth', async () => {
    const fits = { ...LOOK, places: { ...LOOK.places, wordsWidth: { head1: 150 - 1 - 11.5 - 1 + 0.05 } } };
    const [usual, full] = [await slideOf(LOOK, headingsWith('none', true)), await slideOf(fits, headingsWith('none', true))];
    expect(full.map(({ place, words }) => [place, words])).toEqual(usual.map(({ place, words }) => [place, words]));
  });
});

it('a text that somebody turned turns around the middle of what the sheet shows, on a poster with a look', async () => {
  const blocks = makeFixtureDoc().blocks.map((block) => (block.id === 'text1' ? { ...block, rotation: 90 } : block));
  const { x, y, w, h } = blocks.find(({ id }) => id === 'text1')!;
  const shown = { ...LOOK, places: { ...LOOK.places, heights: { text1: 12 } } };
  const place = async (look: LookOnPaper | null) => saying(await slideOf(look, { blocks }), 'We measured ').place;
  expect(await place(shown)).toEqual([x, y, w, 12].map((units) => inches(units / 10)));
  expect(await place(null), 'a plain file stays as it was').toEqual([x, y, w, h].map((units) => inches(units / 10)));
});

describe('a heading that somebody turned, on a poster with a look', () => {
  /** The heading is 150 wide and 19 tall around 95, 89.5. Its own thick line is 148 long and lies 7 below that point, its bar is 17 tall and stands 72.5 left of it. */
  it.each([
    ['line', 'thick', 90, [14, 89.5, 148, 0]],
    ['line', 'thick', 180, [21, 82.5, 148, 0]],
    ['bar', 'left', 90, [93.5, 8.5, 3, 17]],
    ['bar', 'left', 180, [166, 81, 3, 17]],
  ] as const)('has its %s (%s) turned with the words, at %s degrees', async (_what, border, rotation, place) => {
    const blocks = makeFixtureDoc().blocks.map((block) => (block.id === 'head1' ? { ...block, rotation } : block));
    const slide = await slideOf(LOOK, { ...headingsWith(border), blocks });
    const words = saying(slide, 'Methods');
    const own = slide[slide.indexOf(words) + 1]!;
    expect(own.place.map((length) => length / inches(0.1))).toEqual(place.map((length) => expect.closeTo(length, 3)));
    expect([own, words].map((each) => settings(each, 'a:xfrm', 'rot'))).toEqual([[`${rotation * 60_000}`], [`${rotation * 60_000}`]]);
  });

  // A PowerPoint file that somebody brings along can hold a box as narrow as a letter. The frame takes 2 or 3 units of it.
  it.each([['box', 1], ['box', 3], ['thick', 1], ['bottom', 1]] as const)(
    'keeps a width above zero in each of its parts where its block is narrower than the frame: %s, %s wide',
    async (border, w) => {
      const blocks = makeFixtureDoc().blocks.map((block) => (block.id === 'head1' ? { ...block, w, rotation: 90 } : block)); // turned, it draws its own line
      const slide = await slideOf(LOOK, { ...headingsWith(border), blocks });
      expect(slide.filter(({ place: [, , width, height] }) => width <= 0 || height < 0).map(({ name }) => name)).toEqual([]);
      expect(slide.flatMap((object) => settings(object, 'a:gd', 'fmla')).filter((corner) => !/^val \d+$/.test(corner!))).toEqual([]);
    },
  );
});

describe('a figure or a table on a poster with a look', () => {
  /** What the sheet shows, in units: the table with a caption of two lines above it and a note below, and the picture between its note and its caption. */
  const TABLE = { caption: [21, 171, 169, 183], body: [23, 183, 167, 241], rows: [24, 34], note: [21, 243, 169, 253] } as const;
  const PICTURE = { body: [201, 96, 319, 186], note: [201, 186, 319, 196], caption: [201, 196, 319, 206], rows: [] } as const;
  const shown = (scale: number, [left, top, right, bottom]: readonly number[]) => [left!, top!, right! - left!, bottom! - top!].map((units) => inches((units / 10) * scale));
  const blocks = makeFixtureDoc().blocks.map((block) => ({
    ...block,
    ...(block.id === 'tbl1' && { caption: 'Naps in both groups of cats', note: 'Counted by hand.' }),
    ...(block.id === 'img1' && { note: 'Drawn by a cat.' }),
  }));
  const withFigures = { ...LOOK, places: { ...LOOK.places, figures: { tbl1: TABLE, img1: PICTURE } } };

  it.each([
    ['full size', {}, 1],
    ['half size', { widthIn: 72, heightIn: 48 }, 0.5],
  ])('stands with its caption and its note where the sheet has them, at %s', async (_which, size, scale) => {
    const slide = await slideOf(withFigures, { ...size, blocks });
    expect(saying(slide, 'Naps in both groups').place).toEqual(shown(scale, TABLE.caption));
    expect(saying(slide, 'Counted by hand').place).toEqual(shown(scale, TABLE.note));
    expect(saying(slide, 'Cats & kittens').place.slice(0, 3)).toEqual(shown(scale, TABLE.body).slice(0, 3));
    expect(slide.find(({ element }) => element.nodeName === 'p:pic')!.place).toEqual(shown(scale, PICTURE.body));
    expect(saying(slide, 'Nap duration').place).toEqual(shown(scale, PICTURE.caption));
    expect(saying(slide, 'Drawn by a cat').place).toEqual(shown(scale, PICTURE.note));
  });

  // Somebody can drag a wide picture so small that no height is left. The library writes a size of 0 as one inch.
  it.each([
    ['is nowhere to be seen', [260, 95, 260, 95]],
    ['is nowhere to be seen, with edges that were rounded past each other', [48.59, 95, 48.58, 95]],
  ] as const)('a picture that %s on the sheet is so in the file too', async (_what, body) => {
    const slide = await slideOf({ ...LOOK, places: { ...LOOK.places, figures: { img1: { ...PICTURE, body } } } }, { blocks });
    const sides = slide.find(({ element }) => element.nodeName === 'p:pic')!.place.slice(2);
    expect(sides.filter((side) => side <= 0 || side > inches(0.01))).toEqual([]);
  });

  it('has the words of its caption at the very edge, and those of its note 0.4 inches down, as on the sheet', async () => {
    const slide = await slideOf(withFigures, { blocks });
    const insets = (words: string) => ['lIns', 'rIns', 'tIns'].map((side) => settings(saying(slide, words), 'a:bodyPr', side)[0]);
    for (const caption of ['Naps in both groups', 'Nap duration']) expect(insets(caption)).toEqual(['0', '0', '0']);
    for (const note of ['Counted by hand', 'Drawn by a cat']) expect(insets(note)).toEqual(['0', '0', `${inches(0.4)}`]);
  });

  it('writes "Figure 1." and "Table 1." upright and in the color of the text, and the words after them slanted and paler', async () => {
    const slide = await slideOf(withFigures, { blocks });
    const plain = await slideOf(null, { blocks });
    /** The label, then the words: 1 is slanted, nothing upright. */
    const slants = (from: SlideObject[], words: string) => [...saying(from, words).element.getElementsByTagName('a:rPr')].map((run) => run.getAttribute('i'));
    for (const [label, words] of [['Figure 1. ', 'Nap duration'], ['Table 1. ', 'Naps in both groups']] as const) {
      expect([letterColor(saying(slide, words), label), slants(slide, words)]).toEqual(['1A1A26', [null, '1']]);
      expect([letterColor(saying(plain, words), label), slants(plain, words)], 'a plain file stays as it was').toEqual(['6B7280', ['1', '1']]);
    }
  });

  it('a table has rows as tall, letters as large and room around the words as wide as on the sheet', async () => {
    const table = saying(await slideOf(withFigures, { blocks }), 'Cats & kittens');
    expect(settings(table, 'a:tr', 'h')).toEqual([2.4, 3.4].map((height) => `${inches(height)}`));
    expect(settings(table, 'a:rPr', 'sz')).toEqual([`${makeFixtureDoc().styles.body.size * 7.2 * 100}`]);
    expect(['marL', 'marR', 'marT', 'marB'].map((side) => settings(table, 'a:tcPr', side)[0])).toEqual([0.4, 0.4, 0.2, 0.2].map((side) => `${inches(side)}`));
    expect(settings(table, 'a:spcPct', 'val'), 'lines 1.5 times the letters apart').toEqual(['125000']);
  });

  /** Lines of 1.5 units, 1 unit and 0.8 units; a unit is 7.2 points. The thin ones show a third of their color, #6b7280 on white. */
  it.each([
    ['apa', [10.8, 7.2, 10.8], ['1A1A26']],
    ['all', [5.76], ['CED0D5']],
  ] as const)('a table has lines as thick and as pale as on the sheet (%s)', async (borderPreset, points, colors) => {
    const lined = blocks.map((block) => (block.type === 'table' ? { ...block, tableData: { ...block.tableData!, borderPreset } } : block));
    const table = saying(await slideOf(withFigures, { blocks: lined }), 'Cats & kittens');
    const lines = ['a:lnT', 'a:lnR', 'a:lnB', 'a:lnL'].flatMap((side) => [...table.element.getElementsByTagName(side)]).filter((line) => colorIn(line));
    const widths = new Set(lines.map((line) => Number(line.getAttribute('w')) / 12700));
    expect([...widths].sort((a, b) => a - b)).toEqual([...new Set(points)].sort((a, b) => a - b));
    expect([...new Set(lines.map(colorIn))]).toEqual(colors);
  });

  it('in a plain file, a table keeps its smaller letters and rows as tall as their words', async () => {
    const table = saying(await slideOf(null, { blocks }), 'Cats & kittens');
    expect(settings(table, 'a:tr', 'h')).toEqual(['0']);
    expect(Number(settings(table, 'a:rPr', 'sz')[0])).toBeCloseTo(makeFixtureDoc().styles.body.size * 0.9 * 720, -1);
  });
});

describe('a poster larger than 56 inches, which PowerPoint takes at half size', () => {
  const LARGE = { widthIn: 72, heightIn: 48 };

  it('has its look at half size too, so that each piece stays at its words', async () => {
    const slide = await slideOf(LOOK, LARGE);
    const [banner, line, icon] = piecesOf(slide).map(({ place }) => place);
    expect(banner).toEqual([0, 0, inches(24), inches(3.75)]);
    expect(line).toEqual([inches(1), inches(4.6), inches(7.5), inches(0.1)]);
    expect(icon).toEqual([inches(4.5), inches(4.1), inches(0.4), inches(0.4)]);
    expect(saying(slide, 'Methods').place).toEqual([1, 4, 7.5, 0.95].map(inches));
  });

  it('has a bar half as wide beside a heading, and the words half as far in', async () => {
    const slide = await slideOf(LOOK, { ...LARGE, ...headingsWith('left') });
    const words = saying(slide, 'Methods');
    expect(slide[slide.indexOf(words) + 1]!.place).toEqual([1.05, 4.05, 0.15, 0.85].map(inches));
    expect(settings(words, 'a:bodyPr', 'lIns')).toEqual([`${inches(0.5)}`]);
  });

  it('has a box with a line half as thick around a heading, and the words half as far in', async () => {
    const box = saying(await slideOf(LOOK, { ...LARGE, ...headingsWith('box') }), 'Methods');
    expect(box.place).toEqual([1.075, 4.075, 7.35, 0.8].map(inches));
    expect(settings(box, 'a:ln', 'w')).toEqual([`${inches(0.05)}`]);
    expect(['lIns', 'tIns'].map((side) => (Number(settings(box, 'a:bodyPr', side)[0]) / inches(1)).toFixed(3))).toEqual(['0.281', '0.131']);
    expect(settings(box, 'a:gd', 'fmla'), 'corners as round as at full size').toEqual([`val ${Math.round((0.3 / 1.6) * 100_000)}`]);
  });

  it('has the words and marks of a list half as far in, with half as much room above it', async () => {
    const listOn = async (size: Partial<PosterDoc>) => {
      const item = saying(await slideOf(LOOK, { ...size, blocks: saysInstead('text1', 'Aa<ul><li>Bb</li></ul>') }), 'Bb').element.getElementsByTagName('a:p')[1]!;
      const [first] = item.getElementsByTagName('a:pPr');
      return [first!.getAttribute('marL'), first!.getAttribute('indent'), item.getElementsByTagName('a:spcBef')[0]!.firstElementChild!.getAttribute('val')].map(Number);
    };
    const [half, whole] = [await listOn(LARGE), await listOn({})];
    half.forEach((value, i) => expect(value / whole[i]!).toBeCloseTo(0.5, 2));
  });
});

/** The look as the app draws it for a paid file, on a made-up poster of the same size. */
function drawnLook(off: PieceId[] = [], id: PosterLook['id'] = 'day'): LookOnPaper {
  const look = { ...newLook(id, 'cats'), off };
  const { markup, colors } = drawLook({
    look, topics: TOPICS, blocks: posterBoxes(LANDSCAPE), sheet: LANDSCAPE, paper: PALETTE.bg, logoId: 'logo', clipId: 'clip', forOtherComputers: true,
  });
  return { look, markup, colors, places: { titleOverflow: 0, heights: {}, wordsBesideNumber: {}, wordsWidth: {}, figures: {} } };
}

describe('a look without some of its pieces', () => {
  const ALL = ['Banner', 'Scenery', 'Drawing', 'Heading lines', 'Heading icons', 'Bottom border'];
  const shortName = ({ name }: SlideObject) => name.replace('Glow up: ', '');
  const namesOn = (slide: SlideObject[]) => [...new Set(piecesOf(slide).map(shortName))];
  /** Every object has a number, and with fewer objects the numbers move. */
  const withoutNumbers = ({ element }: SlideObject) => element.outerHTML.replace(/ id="\d+"/g, '');

  // Without the scenery the drawing gets a disc behind it, and without the drawing the light in the scenery moves.
  it.each<[string, PieceId, string[], string[]]>([
    ['the banner, and the scenery that stands in it', 'banner', ['Banner', 'Scenery'], ['Drawing']],
    ['the scenery', 'scenery', ['Scenery'], ['Drawing']],
    ['the drawing', 'drawing', ['Drawing'], ['Scenery']],
    ['the heading lines', 'headingLines', ['Heading lines'], []],
    ['the heading icons', 'headingIcons', ['Heading icons'], []],
    ['the bottom border', 'bottomBorder', ['Bottom border'], []],
  ])('lacks the group of %s, and the rest stays', async (_which, off, gone, changed) => {
    const [whole, rest] = [await slideOf(drawnLook()), await slideOf(drawnLook([off]))];
    expect(namesOn(whole)).toEqual(ALL);
    expect(namesOn(rest)).toEqual(ALL.filter((name) => !gone.includes(name)));

    const others = (slide: SlideObject[]) => piecesOf(slide).filter((each) => ![...gone, ...changed].includes(shortName(each))).map(withoutNumbers);
    expect(others(rest)).toEqual(others(whole));
    const wordsOn = (slide: SlideObject[]) => slide.filter(({ words }) => words).map(({ words, place }) => [words, place]);
    expect(wordsOn(rest)).toEqual(wordsOn(whole));
  });

  it('lacks the line under the title of a Close-up', async () => {
    const whole = namesOn(await slideOf(drawnLook([], 'closeup')));
    expect(whole).toContain('Title line');
    expect(namesOn(await slideOf(drawnLook(['banner'], 'closeup')))).toEqual(whole.filter((name) => name !== 'Title line'));
  });

  // On the sheet a line under a heading is the last thing inside the frame: 1.5 units thick and pale, or 3 and in the full color.
  it.each([
    ['its own pale line', 'bottom', 0.15, '27000'],
    ['its own thick line', 'thick', 0.3, null],
  ] as const)('gives a heading %s and its color back when the heading lines are off', async (_which, border, thickness, share) => {
    const look = drawnLook(['headingLines']);
    const slide = await slideOf({ ...look, places: { ...look.places, heights: { head1: 19 } } }, headingsWith(border));
    const words = saying(slide, 'Methods');
    const line = slide[slide.indexOf(words) + 1]!;
    expect(letterColor(words, 'Methods')).toBe('7C6AED');
    expect(line.place).toEqual([2.1, 8 + 1.9 - 0.1 - thickness / 2, 14.8, 0].map(inches));
    expect([settings(line, 'a:ln', 'w'), colorIn(line.element)]).toEqual([[`${inches(thickness)}`], '7C6AED']);
    expect(settings(line, 'a:alpha', 'val'), 'how much of the color').toEqual(share ? [share] : []);
  });
});

/** The empty layouts that PowerPoint offers for a new slide: where each of their boxes lies, and the size of the slide. */
async function layoutsOf(...args: Parameters<typeof fileOf>) {
  const parts = unzipSync((await fileOf(...args)).bytes);
  const xml = (part: string) => new DOMParser().parseFromString(strFromU8(parts[part]!), 'application/xml');
  const sides = (element: Element, names: [string, string]) => names.map((name) => Number(element.getAttribute(name))) as [number, number];
  const boxes = Object.keys(parts).filter((part) => /^ppt\/slideLayouts\/slideLayout\d+\.xml$/.test(part)).flatMap((part) =>
    [...xml(part).getElementsByTagName('p:sp')].map((shape) => {
      const [x, y] = sides(shape.getElementsByTagName('a:off')[0]!, ['x', 'y']);
      const [width, height] = sides(shape.getElementsByTagName('a:ext')[0]!, ['cx', 'cy']);
      return { x, y, width, height, holdsWords: shape.getElementsByTagName('p:ph').length > 0 };
    }));
  return { boxes, slide: sides(xml('ppt/presentation.xml').getElementsByTagName('p:sldSz')[0]!, ['cx', 'cy']) };
}

describe('the empty layouts for a new slide, in the file of a poster with a look', () => {
  // The format forbids a height below zero. On a slide lower than 24.5 inches the boxes for text got one.
  it.each([
    ['36 by 24 inches', 36, 24],
    ['A1 on its side', 33.1, 23.4],
    ['72 by 48 inches, which PowerPoint takes at half size', 72, 48],
    ['a slide that somebody brought along', 13.33, 7.5],
    ['the smallest sheet that Postr draws', 3, 3],
    ['a strip of 4 by 36 inches', 4, 36],
    ['a strip of 10 by 57 inches, at half size too', 10, 57],
  ])('lie on the slide with all their boxes, each with a width and a height: %s', async (_size, widthIn, heightIn) => {
    const { boxes, slide: [right, bottom] } = await layoutsOf(LOOK, { widthIn, heightIn });
    expect(boxes.length).toBeGreaterThan(30);
    const isOnTheSlide = ({ x, y, width, height }: (typeof boxes)[number]) => x >= 0 && y >= 0 && width > 0 && height >= 0 && x + width <= right + 1 && y + height <= bottom + 1;
    expect(boxes.filter((box) => !isOnTheSlide(box) || (box.holdsWords && box.height === 0))).toEqual([]);
  });

  it.each([
    ['a low slide keeps the widths', 36, 24, 'width'],
    ['a narrow slide keeps the heights, and with them the room for lines', 10, 48, 'height'],
  ] as const)('are made smaller only along the side that is short of room: %s', async (_which, widthIn, heightIn, kept) => {
    const sides = async (look: LookOnPaper | null) => (await layoutsOf(look, { widthIn, heightIn })).boxes.map((box) => box[kept]);
    expect(await sides(LOOK)).toEqual(await sides(null));
  });

  it.each([['48 by 36 inches', 48, 36], ['24 by 36 inches', 24, 36], ['A0 on its side', 46.8, 33.1]])(
    'are those of a plain poster at the sizes on Postr’s list: %s',
    async (_size, widthIn, heightIn) => {
      expect(await layoutsOf(LOOK, { widthIn, heightIn })).toEqual(await layoutsOf(null, { widthIn, heightIn }));
    },
  );
});

describe('the file opened in Postr again', () => {
  it.each(['bottom', 'left', 'box'] as const)('gives the words, the figure and the table back, and nothing of the look (headings: %s)', async (border) => {
    const { doc, media, title, warnings } = parsePptx((await fileOf(drawnLook(), headingsWith(border))).bytes);
    expect(title).toBe('Whisker Maps & Naps: 100% Cat Science');
    expect(doc.blocks.map(({ type }) => type), 'with a caption each for the figure and the table').toEqual([
      'title', 'text', 'heading', 'text', 'image', 'text', 'table', 'text', 'text', 'text',
    ]);
    const words = doc.blocks.map(({ content }) => content).join(' ');
    for (const each of ['John Smith', 'Methods', 'We measured', 'Nap duration by whisker length', 'Rotated aside', 'References']) expect(words).toContain(each);
    expect(words, 'white letters of a banner would be lost on white paper').not.toContain('color');
    expect(media.map(({ bytes }) => bytes)).toEqual([TINY_PNG_BYTES]);
    expect(doc.blocks.find(({ type }) => type === 'table')!.tableData!.cells).toEqual(['Group', 'Naps', 'Cats &amp; kittens', '42']);
    expect(warnings).toEqual([]);
  });
});
