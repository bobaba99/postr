/**
 * Every word, figure and table stands in the PowerPoint file as the sheet shows it, on a plain poster and on one with a
 * Glow up. What a look adds is tested in pptxLook.test.ts, and what a browser shows by scripts/glow-up-pptx-words.mjs.
 */
import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import type { PosterDoc } from '@postr/shared';
import { makeFixtureDoc } from './fixtures';
import { BOTH, LOOK, PALETTE, PLACES, fileOf, headingsWith, saysInstead, slideOf } from './posterFile';
import { colorIn, inches, letterColor, objectsOf, piecesOf, saying, settings, wordsIn } from './slideObjects';
import type { SlideObject } from './slideObjects';

const LETTERS = makeFixtureDoc().styles.body.size;

it('is the same for both but for the look’s pieces and its colors', async () => {
  // The bar beside a heading is drawn on both; a line under one is drawn by the look itself.
  const [plain, dressed] = await Promise.all([null, LOOK].map(async (look) => {
    const slide = await slideOf(look, headingsWith('left'));
    return slide.filter((each) => !piecesOf(slide).includes(each)).map(({ element }) => element.outerHTML.replace(/ (id|name)="[^"]*"/g, '').replace(/<a:srgbClr val="\w+"/g, '<a:srgbClr'));
  }));
  expect(plain!.length).toBeGreaterThan(8);
  expect(dressed).toEqual(plain);
});

/** The color of a shape and how much of it covers what lies below, in thousandths of a percent; null for all of it. */
const fillOf = ({ element }: SlideObject): [string | null, string | null] | null => {
  const fill = [...element.getElementsByTagName('p:spPr')[0]!.children].find(({ nodeName }) => nodeName === 'a:solidFill');
  return fill ? [colorIn(fill), fill.getElementsByTagName('a:alpha')[0]?.getAttribute('val') ?? null] : null;
};

describe.each(BOTH)('%s', (_which, look) => {
  const barColor = look ? 'DD8833' : '7C6AED';

  describe('its words', () => {
    /** In thousandths of a percent of PowerPoint's single spacing, which is 1.2 times the letters. */
    it.each([
      ['the title', 'Whisker Maps & ', '95800'],
      ['the names', 'John Smith', '95800'],
      ['a heading', 'Methods', '108300'],
      ['body text', 'We measured ', '129200'],
      ['the references', 'References', '95800'],
    ])('stand in lines as far apart as there: %s', async (_what, words, spacing) => {
      expect(settings(saying(await slideOf(look), words), 'a:spcPct', 'val')).toEqual([spacing]);
    });

    it('below a title with more lines than its block, everything but the title is as far down as the sheet pushes it', async () => {
      const [usual, pushed] = [await slideOf(look), await slideOf(look, {}, { ...PLACES, titleOverflow: 21 })].map((slide) => slide.filter((each) => !piecesOf(slide).includes(each)));
      expect(pushed!.map(({ words, place: [, top] }, i) => [words, top - usual![i]!.place[1]])).toEqual(
        usual!.map(({ words }) => [words, words.startsWith('Whisker Maps') ? 0 : inches(2.1)]));
    });

    it.each([
      ['full size', {}, 1],
      ['half size', { widthIn: 72, heightIn: 48 }, 0.5],
    ])('begin 0.1 inches of the poster inside their block, at %s', async (_size, size, scale) => {
      const slide = await slideOf(look, size);
      for (const words of ['Whisker Maps', 'John Smith', 'Methods', 'We measured', 'Rotated aside', 'References']) {
        expect(['lIns', 'rIns'].map((side) => settings(saying(slide, words), 'a:bodyPr', side)), words).toEqual(Array(2).fill([`${inches(0.1 * scale)}`]));
      }
    });

    it('say how a paragraph is set once, at its start, as the file format has it', async () => {
      const paragraphs = (await slideOf(look)).flatMap(({ element }) => [...element.getElementsByTagName('a:p')]);
      const withSettings = paragraphs.filter((paragraph) => paragraph.getElementsByTagName('a:pPr').length);
      expect(withSettings.length).toBeGreaterThan(8);
      for (const paragraph of withSettings) {
        expect([paragraph.firstElementChild!.nodeName, paragraph.getElementsByTagName('a:pPr').length], wordsIn(paragraph)).toEqual(['a:pPr', 1]);
      }
    });

    it('have the 2 of H₂O a fifth of a letter lower: further down it would push the next line away', async () => {
      const slide = await slideOf(look, { blocks: saysInstead('text1', 'H<sub>2</sub>O on 3 m<sup>2</sup>') });
      expect(settings(saying(slide, ' on 3 m'), 'a:rPr', 'baseline')).toEqual([null, '-20000', '30000']);
    });

    it('turn around the middle of what the sheet shows, in a block that somebody turned', async () => {
      const blocks = makeFixtureDoc().blocks.map((block) => (block.id === 'text1' ? { ...block, rotation: 90, content: 'We measured naps.' } : block));
      const { x, y, w } = blocks.find(({ id }) => id === 'text1')!;
      const slide = await slideOf(look, { blocks }, { ...PLACES, heights: { text1: 12 } });
      expect(saying(slide, 'We measured ').place).toEqual([x, y, w, 12].map((units) => inches(units / 10)));
    });

    it('can be read when the title, a heading, a text and a name hold a character that no XML may have, such as the soft line break of a text copied from PowerPoint', async () => {
      const { authors, blocks } = makeFixtureDoc();
      const pasted = (text: string) => `${text.slice(0, 4)}\u000B${text.slice(4)}\uFFFE`;
      const { bytes } = await fileOf(look, {
        authors: authors.map((author) => ({ ...author, name: pasted(author.name) })),
        blocks: blocks.map((block) => (['title1', 'head1', 'text1'].includes(block.id) ? { ...block, content: pasted('Cats and keyboards') } : block)),
      });
      const parts = Object.entries(unzipSync(bytes)).filter(([name]) => /\.(xml|rels)$/.test(name));
      const broken = parts.filter(([, part]) => new DOMParser().parseFromString(strFromU8(part), 'text/xml').getElementsByTagName('parsererror').length);
      expect(broken.map(([name]) => name)).toEqual([]);
      expect(objectsOf(bytes).filter(({ words }) => words.includes('Cats and keyboards'))).toHaveLength(3);
    });

    it('have the room below "References" and below each entry, and the entries a little paler', async () => {
      const [reference] = makeFixtureDoc().references;
      const slide = await slideOf(look, { references: [reference!, { ...reference!, id: 'second' }] });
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
    });
  });

  describe('a color behind words', () => {
    const mark = (slide: SlideObject[], words: string) => {
      const run = [...saying(slide, words).element.getElementsByTagName('a:r')].find((each) => wordsIn(each).includes(words))!;
      const [found] = run.getElementsByTagName('a:highlight');
      return found ? colorIn(found) : null;
    };

    /** The five colors of the toolbar's highlighter have 34 to 40 percent of their strength on the sheet. */
    it.each([
      ['#FFEB3B66', 'FFF7B1'], ['rgba(255, 235, 59, 0.4)', 'FFF7B1'], ['#9C27B055', 'DEB7E5'], ['#f0f8', 'FF77FF'],
      ['#fff59d', 'FFF59D'], ['rgb(255, 245, 157)', 'FFF59D'], ['rgba(0, 0, 0, 0)', null],
      ['rgba(255, 235, 59, 40%)', 'FFF7B1'], ['rgb(255, 235, 59, 0.4)', 'FFF7B1'], ['rgb(255 235 59)', 'FFEB3B'], ['rgba(100%, 92%, 23%, 0.4)', 'FFF7B1'],
      ['rgba(255, 235, 59)', 'FFEB3B'], ['rgba(255, 235, 59, 2)', 'FFEB3B'], ['rgba(0, 0, 0, 100)', '000000'], ['rgba(255, 235, 59, 0%)', null],
    ])('is as pale as on the white sheet: %s', async (color, inFile) => {
      const slide = await slideOf(look, { blocks: saysInstead('text1', `Long <span style="background-color: ${color}">naps</span> help`) });
      expect(mark(slide, 'naps')).toBe(inFile);
    });

    /** Firefox leaves the color of the whole sentence around a word whose own color somebody took away. */
    it.each([
      ['yellow around a word without a color', '#fff59d', 'transparent', 'FFF59D'],
      ['yellow around a word that takes what is there', '#fff59d', 'inherit', 'FFF59D'],
      ['yellow around blue', '#fff59d', '#90caf9', '90CAF9'],
      ['nothing around a word without a color', 'transparent', 'transparent', null],
    ])('is the one that the sheet shows, with %s', async (_what, outer, inner, inFile) => {
      const slide = await slideOf(look, { blocks: saysInstead('text1', `<span style="background-color: ${outer}">Long <span style="background-color: ${inner}">naps</span></span> help`) });
      expect(mark(slide, 'naps')).toBe(inFile);
    });

    it('is both where a see-through one lies in another', async () => {
      const slide = await slideOf(look, { blocks: saysInstead('text1', '<span style="background-color: #FFEB3B66">Long <span style="background-color: #4CAF5055">naps</span></span> help') });
      const channels = (color: string) => color.match(/../g)!.map((pair) => parseInt(pair, 16));
      const [shown, wanted] = [mark(slide, 'naps')!, 'C3DF90'].map(channels);
      expect(Math.max(...shown!.map((channel, i) => Math.abs(channel - wanted![i]!))), `${mark(slide, 'naps')}, one of 255 away at most`).toBeLessThanOrEqual(1);
    });

    it('is under letters that are as see-through as on the sheet', async () => {
      const slide = await slideOf(look, { blocks: saysInstead('text1', 'Long <span style="color: rgba(255, 0, 0, 0.5)">naps</span> help') });
      const [letters] = [...saying(slide, 'naps').element.getElementsByTagName('a:r')].filter((run) => wordsIn(run) === 'naps').map((run) => run.getElementsByTagName('a:rPr')[0]!);
      expect([colorIn(letters!), letters!.getElementsByTagName('a:alpha')[0]?.getAttribute('val')]).toEqual(['FF0000', '50000']);
    });

    it('lets the paper through, whatever its color, and the banner behind the title', async () => {
      const marked = '<span style="background-color: rgba(255, 255, 255, 0.5)">naps</span>';
      const slide = await slideOf(look, { palette: { ...PALETTE, bg: '#102030' }, blocks: saysInstead('text1', marked) });
      expect(mark(slide, 'naps')).toBe('889098');
      const title = await slideOf(look, { palette: { ...PALETTE, bg: '#102030' }, blocks: saysInstead('title1', marked) });
      expect(mark(title, 'naps')).toBe(look ? '8F9DAF' : '889098');
    });

    it('lies on the tint of a filled heading, and of the first row of a table', async () => {
      const marked = '<span style="background-color: #ffffff80">naps</span>';
      // half white over 8 percent of the accent color (#7c6aed) or of the look's heading line (#dd8833) on black, or over 3 percent in a box
      for (const [fill, border, shown] of [[true, 'none', look ? '898582' : '85848A'], [false, 'box', look ? '838281' : '828183'], [false, 'left', '808080']] as const) {
        const heading = await slideOf(look, { headingStyle: { border, align: 'left', fill }, palette: { ...PALETTE, bg: '#000000' }, blocks: saysInstead('head1', marked) });
        expect(mark(heading, 'naps'), `${border}, filled: ${fill}`).toBe(shown);
      }
      const cells = ['Group', marked, 'Cats', marked];
      const blocks = makeFixtureDoc().blocks.map((block) => (block.type === 'table' ? { ...block, tableData: { ...block.tableData!, cells } } : block));
      const table = saying(await slideOf(look, { palette: { ...PALETTE, bg: '#000000' }, blocks }), 'Cats');
      expect([...table.element.getElementsByTagName('a:highlight')].map(colorIn)).toEqual(['828284', '808080']);
    });

    it.each([
      ['title', 'title1', '#ffeb3b80', look ? '799C4E' : 'C3DE83'], ['body', 'text1', '#ffeb3b80', 'C3DE83'], ['body', 'text1', '#FFEB3B', 'C3D742'], ['heading', 'head1', '#FFEB3B44', 'C3E1A2'],
    ] as const)('lies on the color that a style lays behind every word: %s, %s, %s', async (level, id, highlight, shown) => {
      const { styles } = makeFixtureDoc();
      const blocks = saysInstead(id, 'Long <span style="background-color: #4CAF5055">naps</span> help');
      const slide = await slideOf(look, { styles: { ...styles, [level]: { ...styles[level], highlight } }, ...headingsWith('none'), blocks });
      expect(mark(slide, 'naps')).toBe(shown);
    });

    /** Before the highlighter, a style could mark every text, every title or every heading. */
    it.each([
      ['title', 'title1', 'Whisker Maps', 41],
      ['body', 'text1', 'We measured', 57],
      ['heading', 'head1', 'Methods', 19],
    ] as const)('of a style lies behind the whole block, as tall as the sheet draws it: %s', async (level, id, words, height) => {
      const { styles } = makeFixtureDoc();
      const changes = { styles: { ...styles, [level]: { ...styles[level], highlight: '#ffeb3b80' } }, ...headingsWith('none') };
      const places = { ...PLACES, heights: { ...PLACES.heights, title1: 41, text1: 57 } };
      const block = saying(await slideOf(look, changes, places), words);
      const { x, y, w } = makeFixtureDoc().blocks.find((each) => each.id === id)!;
      expect(block.place).toEqual([x, y, w, height].map((units) => inches(units / 10)));
      expect(fillOf(block), 'see-through, so that the drawings of a look show behind it').toEqual(['FFEB3B', '50196']);
      const without = saying(await slideOf(look, headingsWith('none'), places), words);
      expect(without.element.getElementsByTagName('p:spPr')[0]!.getElementsByTagName('a:solidFill')).toHaveLength(0);
    });
  });

  it.each([['box', false], ['box', true], ['left', true], ['none', true]] as const)('the color of a style covers the tint of its headings (%s, filled: %s)', async (border, fill) => {
    const { styles } = makeFixtureDoc();
    const changes = { styles: { ...styles, heading: { ...styles.heading, highlight: '#fff59d' } }, headingStyle: { border, align: 'left' as const, fill } };
    expect(fillOf(saying(await slideOf(look, changes), 'Methods')), 'the color, all of it').toEqual(['FFF59D', null]);

    const wide = await slideOf(look, changes, { ...PLACES, wordsWidth: { head1: 200 } });
    const words = saying(wide, 'Methods');
    expect([fillOf(wide[wide.indexOf(words) - 1]!), fillOf(words)], 'a word that sticks out of its block has it as far as the block goes').toEqual([['FFF59D', null], null]);
  });

  /** A shape has one color, so the two are mixed; how much of it covers the drawings of a look stays the same. */
  it.each([
    ['box', false, look ? ['FEE83B', '51759'] : ['FBE740', '51759']], ['box', true, look ? ['FCE43A', '54298'] : ['F5E148', '54298']],
    ['left', true, look ? ['FCE43A', '54298'] : ['F5E148', '54298']], ['left', false, ['FFEB3B', '50196']],
  ] as const)('the see-through color of a style lets the tint of its headings through (%s, filled: %s)', async (border, fill, shown) => {
    const { styles } = makeFixtureDoc();
    const changes = { styles: { ...styles, heading: { ...styles.heading, highlight: '#ffeb3b80' } }, headingStyle: { border, align: 'left' as const, fill } };
    expect(fillOf(saying(await slideOf(look, changes), 'Methods'))).toEqual(shown);
  });

  it('see-through letters of the title stay so, also on a banner where they read well', async () => {
    const slide = await slideOf(look, { blocks: saysInstead('title1', 'Long <span style="color: rgba(255, 255, 255, 0.7)">naps</span> <span style="color: rgba(31, 58, 95, 0.7)">help</span>') });
    const letters = (words: string) => {
      const [run] = [...saying(slide, 'Long naps').element.getElementsByTagName('a:r')].filter((each) => wordsIn(each) === words).map((each) => each.getElementsByTagName('a:rPr')[0]!);
      return [colorIn(run!), run!.getElementsByTagName('a:alpha')[0]?.getAttribute('val') ?? null];
    };
    expect(letters('naps')).toEqual(['FFFFFF', '70000']);
    expect(letters('help'), 'as dark as the banner: the title’s own color').toEqual(look ? ['FFFFFF', null] : ['1F3A5F', '70000']);
  });

  describe('the names', () => {
    const boldIn = (block: SlideObject) => [...block.element.getElementsByTagName('a:r')].map((run) => [wordsIn(run), run.getElementsByTagName('a:rPr')[0]!.getAttribute('b') === '1']);

    it.each([[400, false], [600, true], [700, true]] as const)('are as heavy as their style says: %d', async (weight, isBold) => {
      const { styles } = makeFixtureDoc();
      const names = saying(await slideOf(look, { styles: { ...styles, authors: { ...styles.authors, weight } } }), 'John Smith');
      const words = boldIn(names).filter(([text]) => !/^[\d,†*]+$/.test(text as string));
      expect(words.map(([text]) => text)).toEqual(['John Smith', ', Jane Doe', 'Acme State University, Dept. of Cat Studies', ' · ', 'Sample Research Institute', '†Corresponding author']);
      expect(new Set(words.map(([, bold]) => bold))).toEqual(new Set([isBold]));
    });

    it('leave the numbers of the institutions out while nobody is named', async () => {
      const { styles } = makeFixtureDoc();
      const names = saying(await slideOf(look, { authors: [], styles: { ...styles, authors: { ...styles.authors, weight: 700, lineHeight: 1.5 } } }), 'Acme State University');
      expect(boldIn(names)).toEqual([['Acme State University, Dept. of Cat Studies', false], [' · ', false], ['Sample Research Institute', false]]);
      expect(settings(names, 'a:spcPct', 'val'), 'in lines 1.15 letters apart').toEqual(['95800']);
    });

    it('list every institution while nobody is named, also when somebody who waits for a name belongs to one of them', async () => {
      const blank = { id: 'a', name: '', affiliationIds: ['sri'], isCorresponding: false, equalContrib: false };
      const names = saying(await slideOf(look, { authors: [blank] }), 'Sample Research Institute');
      expect(names.words).toBe('Acme State University, Dept. of Cat Studies · Sample Research Institute');
    });
  });

  it.each([['the names', 'authors1', 'John Smith'], ['the references', 'refs1', 'References']])('%s turn with their block, around its middle', async (_what, id, words) => {
    const blocks = makeFixtureDoc().blocks.map((block) => (block.id === id ? { ...block, rotation: 90 } : block));
    const { x, y, w } = blocks.find((block) => block.id === id)!;
    const turned = saying(await slideOf(look, { blocks }, { ...PLACES, heights: { [id]: 17 } }), words);
    expect(settings(turned, 'a:xfrm', 'rot')).toEqual([`${90 * 60_000}`]);
    expect(turned.place).toEqual([x, y, w, 17].map((units) => inches(units / 10)));
  });

  describe('the references', () => {
    const [article] = makeFixtureDoc().references;
    const entriesOf = async (...args: Parameters<typeof slideOf>) => {
      const [, ...entries] = [...saying(await slideOf(...args), 'References').element.getElementsByTagName('a:p')];
      return entries;
    };

    it('have the italics of the poster, and a DOI with its underscores', async () => {
      const [entry] = await entriesOf(look, { references: [{ ...article!, volume: '14', issue: '3', pages: '88-91', doi: '10.1162/jocn_a_01234' }] });
      const runs = [...entry!.getElementsByTagName('a:r')].map((run) => [wordsIn(run), run.getElementsByTagName('a:rPr')[0]!.getAttribute('i') === '1']);
      expect(runs).toEqual([
        ['Smith, J. (2026). Whisker-driven navigation. ', false], ['Journal of Sample Research', true], [', ', false], ['14', true],
        ['(3), 88–91. https://doi.org/10.1162/jocn_a_01234', false],
      ]);
    });

    it.each([
      ['full size', {}, 1],
      ['half size', { widthIn: 72, heightIn: 48 }, 0.5],
    ])('hang their lines below the first one as far in as on the poster, at %s', async (_size, size, scale) => {
      const entries = await entriesOf(look, { ...size, references: [article!, { ...article!, id: 'pasted', rawText: 'Doe, J. (2020). The sleeping cat. Acme Press.' }] });
      const lettersAndAHalf = `${inches(1.5 * 0.88 * LETTERS * 0.1 * scale)}`;
      expect(entries).toHaveLength(2);
      for (const entry of entries) {
        const [first] = entry.getElementsByTagName('a:pPr');
        expect([first!.getAttribute('marL'), first!.getAttribute('indent'), first!.getElementsByTagName('a:tabLst').length]).toEqual([lettersAndAHalf, `-${lettersAndAHalf}`, 0]);
      }
    });
  });

  describe('a line end in a title or a heading', () => {
    /** A pasted title has one where the line ended in the other program. The sheet shows it as a space. */
    it('is a space', async () => {
      const blocks = makeFixtureDoc().blocks.map((block) => (['title1', 'head1'].includes(block.id) ? { ...block, content: 'Cats\nand keyboards' } : block));
      const texts = (await slideOf(look, { blocks })).filter(({ words }) => words.includes('keyboards'));
      expect(texts.map(({ words }) => words.replace('1.\t', ''))).toEqual(['Cats and keyboards', 'Cats and keyboards']);
      expect(texts.map(({ element }) => element.getElementsByTagName('a:p').length)).toEqual([1, 1]);
    });

    it('that somebody set is kept, and the second line of a numbered heading stands under the words, not under the number', async () => {
      const heading = saying(await slideOf(look, { blocks: saysInstead('head1', 'Materials<br>and methods') }), 'Materials');
      const places = [...heading.element.getElementsByTagName('a:p')].map((line) => {
        const [first] = line.getElementsByTagName('a:pPr');
        return [wordsIn(line), first!.getAttribute('marL'), first!.getAttribute('indent')];
      });
      const beside = `${inches(1.15)}`;
      expect(places).toEqual([['1.\tMaterials', beside, `-${beside}`], ['and methods', beside, '0']]);
    });
  });

  describe('a list', () => {
    /** How far left of its words a dot begins, in tenths of a letter: a browser keeps 7 units between them at any size of the letters. */
    const DOT = 70 / LETTERS + 6;
    /** Each line of a text in the file: its mark, how far inside the block its words and its first line begin, in tenths of a letter, and its words. "⏎" is a line break inside of it. */
    const linesOf = async (content: string) => {
      const blocks = saysInstead('text1', content);
      const text = (await slideOf(look, { blocks })).find(({ words }) => words.includes('Aa'))!;
      const further = inches(blocks.find(({ id }) => id === 'text1')!.x / 10) - text.place[0];
      const lines = [...text.element.getElementsByTagName('a:p')].map((line) => {
        const [first] = line.getElementsByTagName('a:pPr');
        const [mark] = ['a:buChar', 'a:buAutoNum'].flatMap((name) => [...first!.getElementsByTagName(name)]);
        const inLetters = (...attributes: string[]) => Math.round((attributes.reduce((sum, attribute) => sum + Number(first!.getAttribute(attribute)), 0) - further) / (LETTERS * 9_144));
        const words = [...line.children].map((part) => (part.nodeName === 'a:br' ? '⏎' : part.nodeName === 'a:r' ? wordsIn(part) : '')).join('');
        return [mark ? (mark.getAttribute('char') ?? `from ${mark.getAttribute('startAt') ?? 1}`) : '', inLetters('marL'), inLetters('marL', 'indent'), words];
      });
      return { lines, text };
    };
    const roomAround = (line: Element) => ['a:spcBef', 'a:spcAft'].map((side) => Number(line.getElementsByTagName(side)[0]?.firstElementChild?.getAttribute('val') ?? 0));

    it('has its words 1.2 letters in and its marks as far beside them as a browser, and leaves the counting to PowerPoint', async () => {
      const { lines, text } = await linesOf('Aa<ul><li>A <b>round</b> point</li><li>Another</li></ul>Between<ol><li>Step one</li><li>Step <i>two</i></li></ol>');
      expect(lines).toEqual([
        ['', 0, 0, 'Aa'], ['•', 12, 12 - DOT, 'A round point'], ['•', 12, 12 - DOT, 'Another'], ['', 0, 0, 'Between'], ['from 1', 12, 0, 'Step one'], ['from 1', 12, 0, 'Step two'],
      ]);
      expect(settings(text, 'a:buAutoNum', 'startAt'), 'a program that takes "begins at 1" at its word counts 1, 1, 1').toEqual([null]);
    });

    it.each<[string, string, [string, number, number, string][]]>([
      ['with a list inside an item', '<ul><li>Aa<ul><li>Bb</li></ul></li><li>Cc</li></ul>Dd', [['•', 12, 12 - DOT, 'Aa'], ['◦', 24, 24 - DOT, 'Bb'], ['•', 12, 12 - DOT, 'Cc'], ['', 0, 0, 'Dd']]],
      ['with a list inside a list, as Google Docs copies it', '<ol><li>Aa</li><ul><li>Bb</li></ul><li>Cc</li></ol>', [['from 1', 12, 0, 'Aa'], ['◦', 24, 24 - DOT, 'Bb'], ['from 1', 12, 0, 'Cc']]],
      ['three lists deep, each of which goes on after the one inside it', '<ul><li>Aa<ol><li>Bb<ul><li>Cc</li></ul></li><li>Dd</li></ol></li><li>Ee</li></ul>', [['•', 12, 12 - DOT, 'Aa'], ['from 1', 24, 12, 'Bb'], ['▪', 36, 36 - DOT, 'Cc'], ['from 1', 24, 12, 'Dd'], ['•', 12, 12 - DOT, 'Ee']]],
      ['four lists deep', '<ul><li>Aa<ul><li>Bb<ul><li>Cc<ul><li>Dd</li></ul></li></ul></li></ul></li></ul>', [['•', 12, 12 - DOT, 'Aa'], ['◦', 24, 24 - DOT, 'Bb'], ['▪', 36, 36 - DOT, 'Cc'], ['▪', 48, 48 - DOT, 'Dd']]],
      ['of ten or more inside an item, where its numbers have room', `Aa<ul><li>Bb<ol>${'<li>Cc</li>'.repeat(10)}</ol></li></ul>`, [['', 0, 0, 'Aa'], ['•', 12, 12 - DOT, 'Bb'], ...Array<[string, number, number, string]>(9).fill(['from 1', 24, 12, 'Cc']), ['from 1', 24, 6, 'Cc']]],
      ['with a line break at the end of its items, as Safari saves them', '<ol><li>Aa<br></li><li>Bb<br></li></ol>Cc', [['from 1', 12, 0, 'Aa'], ['from 1', 12, 0, 'Bb'], ['', 0, 0, 'Cc']]],
      ['with a second line inside an item, from Shift and Enter', '<ol><li>Aa<br>more</li><li>Bb\nmore</li><li>Cc<br><br>more</li></ol>', [['from 1', 12, 0, 'Aa⏎more'], ['from 1', 12, 0, 'Bb⏎more'], ['from 1', 12, 0, 'Cc⏎⏎more']]],
      ['with an empty item, which has a mark', '<ul><li>Aa</li><li><br></li><li></li><li>Bb</li></ul>', [['•', 12, 12 - DOT, 'Aa'], ['•', 12, 12 - DOT, ' '], ['•', 12, 12 - DOT, ' '], ['•', 12, 12 - DOT, 'Bb']]],
      ['with words after an inner list', '<ul><li>Aa<ul><li>Bb</li></ul>more</li><li>Cc</li></ul>', [['•', 12, 12 - DOT, 'Aa'], ['◦', 24, 24 - DOT, 'Bb'], ['', 12, 12, 'more'], ['•', 12, 12 - DOT, 'Cc']]],
      ['that begins at 5: every item says so, as PowerPoint writes it', '<ol start="5"><li>Aa</li><li>Bb</li></ol>', [['from 5', 12, 0, 'Aa'], ['from 5', 12, 0, 'Bb']]],
    ])('%s, is as on the sheet', async (_what, content, expected) => {
      expect((await linesOf(content)).lines).toEqual(expected);
    });

    it('says for each line how deep it stands, because PowerPoint counts the items of each depth by themselves', async () => {
      const { text } = await linesOf('<ol><li>Aa<ol><li>Bb</li></ol>more</li><li>Cc</li></ol>Dd');
      const depths = [...text.element.getElementsByTagName('a:p')].map((line) => [wordsIn(line), Number(line.getElementsByTagName('a:pPr')[0]!.getAttribute('lvl') ?? 0)]);
      expect(depths, 'also words that go on: as deep as the item itself, they would start its list again').toEqual([['Aa', 0], ['Bb', 1], ['more', 1], ['Cc', 0], ['Dd', 0]]);
    });

    it('ten lists deep stays within the nine depths that PowerPoint has, and its words as far in as on the sheet', async () => {
      const { lines, text } = await linesOf(`${'<ul><li>Aa'.repeat(10)}${'</li></ul>'.repeat(10)}`);
      expect(settings(text, 'a:pPr', 'lvl')).toEqual([null, '1', '2', '3', '4', '5', '6', '7', '8']);
      expect(lines.at(-1)).toEqual(['▪', 120, 120 - DOT, 'Aa']);
    });

    it.each([
      ['above ten numbers', `Aa\tBb<ol>${'<li>Cc</li>'.repeat(10)}</ol>`, ['', 0, 0, 'Aa\tBb']],
      ['below an inner list', '<ul><li>Aa<ul><li>Bb</li></ul>Cc\tDd</li></ul>', ['', 12, 12, 'Cc\tDd']],
    ])('leaves a line with a tab %s where the line begins without it', async (_where, content, expected) => {
      expect((await linesOf(content)).lines).toContainEqual(expected);
    });

    it('has no line for an item that holds nothing but another list', async () => {
      const { lines } = await linesOf('<ul><li><ul><li>Aa</li></ul></li><li>Bb</li></ul>');
      expect(lines).toEqual([['◦', 24, 24 - DOT, 'Aa'], ['•', 12, 12 - DOT, 'Bb']]);
    });

    it('of ten or more has room for two digits from the tenth on: it sticks out at the left, below numbers that end where it ends, and all words stay in place', async () => {
      const { lines, text } = await linesOf(`Aa<ol>${'<li>Bb</li>'.repeat(10)}</ol>`);
      const { text: usual } = await linesOf('Aa<ol><li>Bb</li></ol>');
      expect(lines).toEqual([['', 0, 0, 'Aa'], ...Array(9).fill(['from 1', 12, 0, 'Bb']), ['from 1', 12, -6, 'Bb']]);
      const sixTenths = Math.round(0.6 * LETTERS * 91_440);
      expect(usual.place[0] - text.place[0], 'the box begins further left').toBeCloseTo(sixTenths, -2);
      expect(text.place[2] - usual.place[2], 'and ends where it did').toBeCloseTo(sixTenths, -2);
      expect(text.element.getElementsByTagName('a:tab'), 'a tab that somebody types later goes as far as in any other text').toHaveLength(0);
    });

    it.each([[90, [-1, -1]], [180, [0, 0]], [270, [-1, 1]]] as const)('in a text turned by %s degrees stands where it stands there: the block turns around its own middle', async (rotation, [right, down]) => {
      const turned = (content: string) => saysInstead('text1', content).map((block) => (block.id === 'text1' ? { ...block, rotation } : block));
      const { x, y, w } = turned('').find(({ id }) => id === 'text1')!;
      const box = saying(await slideOf(look, { blocks: turned('Aa<ul><li>Bb</li></ul>') }, { ...PLACES, heights: { text1: 20 } }), 'Aa');
      const further = 7 - 0.6 * LETTERS; // the words are 1.2 letters in, the dot 0.6 letters and 7 units to their left
      expect(box.place).toEqual([x + (right * further) / 2, y + (down * further) / 2, w + further, 20].map((units) => inches(units / 10)));
    });

    it('stays inside a color that the style lays behind it, as its numbers do', async () => {
      const doc = makeFixtureDoc();
      const styles = { ...doc.styles, body: { ...doc.styles.body, highlight: '#FFEB3B' } };
      const text = saying(await slideOf(look, { styles, blocks: saysInstead('text1', 'Aa<ul><li>Bb</li></ul>') }), 'Aa');
      expect(text.place[0]).toBe(inches(doc.blocks.find(({ id }) => id === 'text1')!.x / 10));
      expect(['marL', 'indent'].map((side) => Number(settings(text, 'a:pPr', side)[1]) / (LETTERS * 91_440))).toEqual([expect.closeTo(1.2, 2), expect.closeTo(-1.2, 2)]);
    });

    it('in a cell begins at the edge of the cell, and its words stand where they stand there', async () => {
      const cells = ['<ul><li>One</li></ul>', `<ol>${'<li>Two</li>'.repeat(10)}</ol>`, 'Cats', '<ol start="100"><li>Three</li></ol>'];
      const table = saying(await slideOf(look, { blocks: makeFixtureDoc().blocks.map((block) => (block.type === 'table' ? { ...block, tableData: { ...block.tableData!, cells } } : block)) }), 'Cats');
      const placesIn = (cell: Element) => {
        const from = Number(cell.getElementsByTagName('a:tcPr')[0]!.getAttribute('marL'));
        const last = [...cell.getElementsByTagName('a:pPr')].at(-1)!;
        return [from + Number(last.getAttribute('marL')), from + Number(last.getAttribute('marL')) + Number(last.getAttribute('indent')), from].map((at) => at / 91_440);
      };
      const [dots, numbers, plain, wide] = [...table.element.getElementsByTagName('a:tc')].map(placesIn);
      const wordsAt = 4 + 1.2 * LETTERS; // 4 units of room in a cell
      expect(dots!.slice(0, 2)).toEqual([expect.closeTo(wordsAt, 2), expect.closeTo(Math.max(0, wordsAt - 7 - 0.6 * LETTERS), 2)]);
      expect(numbers!.slice(0, 2)).toEqual([expect.closeTo(wordsAt, 2), expect.closeTo(wordsAt - 1.8 * LETTERS, 2)]);
      expect(plain![0]).toBeCloseTo(4, 2);
      expect(wide![2], 'a number wider than all of the room moves the words, and never the edge of the cell').toBe(0);
    });

    it('has a quarter of a letter free above and below', async () => {
      const quarter = Math.round(0.25 * LETTERS * 720);
      const { text } = await linesOf('Aa<ul><li>Bb<ol><li>Cc</li></ol></li><li>Dd</li></ul><ol><li>Ee</li></ol>');
      const rooms = [...text.element.getElementsByTagName('a:p')].map(roomAround);
      expect(rooms, 'around an inner list, and once between two lists').toEqual([[0, 0], ...Array(4).fill([quarter, 0])]);
    });

    it('at the start of a text has its room above in the box, because programs leave out the room above a first line', async () => {
      const top = async (content: string) => Number(settings((await linesOf(content)).text, 'a:bodyPr', 'tIns')[0]);
      expect((await top('<ul><li>Aa</li></ul>')) - (await top('Aa'))).toBeCloseTo(0.25 * LETTERS * 91_440, -3);
      const { text } = await linesOf('<ul><li>Aa</li></ul>');
      expect(text.element.getElementsByTagName('a:spcBef'), 'and once, for a program that does keep it').toHaveLength(0);
    });

    it('has line breaks inside an item as tall as the letters beside them', async () => {
      const { text } = await linesOf('<ul><li>Aa<br><br>more</li></ul>');
      const sizes = [...text.element.getElementsByTagName('a:br')].map((lineBreak) => lineBreak.getElementsByTagName('a:rPr')[0]?.getAttribute('sz'));
      expect(sizes).toEqual(Array(2).fill(`${LETTERS * 720}`));
    });

    it('in a caption, a note or a cell has its words 1.2 of the letters there in, and "Table 1." on a line of its own', async () => {
      const list = '<ol><li>One</li><li>Two</li></ol>';
      const noteOn = async (note: string) =>
        (await slideOf(look, { blocks: makeFixtureDoc().blocks.map((block) => (block.type === 'table' ? { ...block, note } : block)) })).filter(({ words }) => words.includes('One')).at(-1)!;
      const withLists = makeFixtureDoc().blocks.map((block) =>
        block.type === 'table' ? { ...block, caption: list, note: list, tableData: { ...block.tableData!, cells: [list, 'Naps', 'Cats', '42'] } } : block);
      const lines = (await slideOf(look, { blocks: withLists })).flatMap(({ element }) => [...element.getElementsByTagName('a:p')]);
      const items = lines.filter((line) => ['One', 'Two'].includes(wordsIn(line)) && line.getElementsByTagName('a:buAutoNum').length);
      expect(lines.map(wordsIn)).toContain('Table 1. ');
      const within = items.map((item) => Number(item.getElementsByTagName('a:pPr')[0]!.getAttribute('marL')));
      const letters = items.map((item) => Number(item.getElementsByTagName('a:rPr')[0]!.getAttribute('sz')));
      expect(items).toHaveLength(6);
      expect(new Set(letters).size, 'smaller letters in captions and notes').toBe(2);
      within.forEach((indent, i) => expect(indent / (letters[i]! * 127)).toBeCloseTo(1.2, 2));
      const roomAbove = items.map((item, i) => roomAround(item)[0]! / letters[i]!);
      const [plainNote, listNote] = [await noteOn('One'), await noteOn(list)].map((note) => Number(settings(note, 'a:bodyPr', 'tIns')[0]) / (letters.at(-1)! * 127));
      expect(listNote! - plainNote!, 'a quarter of a letter in the box of the note').toBeCloseTo(0.25, 2);
      expect(roomAbove.map((share) => Math.round(share * 100)), 'in the cell, below "Table 1.", and in the note, whose box has it').toEqual([0, 0, 25, 0, 0, 0]);
    });

    it('in a caption or a note has its dots as far from its words as in a text, and its words in place', async () => {
      const list = '<ul><li>One</li></ul>';
      const [dots, plain] = await Promise.all([list, 'One'].map(async (words) => {
        const blocks = makeFixtureDoc().blocks.map((block) => (block.type === 'table' ? { ...block, caption: words, note: words } : block));
        return (await slideOf(look, { blocks })).filter(({ element, words: all }) => element.nodeName === 'p:sp' && all.includes('One'));
      }));
      expect([dots, plain].map((boxes) => boxes!.length)).toEqual([2, 2]);
      dots!.forEach((box, i) => {
        const letters = Number(settings(box, 'a:rPr', 'sz').at(-1)) / 720;
        const further = (plain![i]!.place[0] - box.place[0]) / 91_440;
        const [words, dot] = ['marL', 'indent'].map((side) => Number(settings(box, 'a:pPr', side).at(-1)) / 91_440);
        expect([further, words! - further, dot]).toEqual([expect.closeTo(7 - 0.6 * letters, 1), expect.closeTo(1.2 * letters, 1), expect.closeTo(-7 - 0.6 * letters, 1)]);
      });
    });

    it('of ten or more in a caption leaves "Table 1." where its words begin, too', async () => {
      const captionOf = async (items: number) => {
        const list = `<ol>${'<li>One</li>'.repeat(items)}</ol>`;
        return saying(await slideOf(look, { blocks: makeFixtureDoc().blocks.map((block) => (block.type === 'table' ? { ...block, caption: list } : block)) }), 'Table 1.');
      };
      const [few, ten] = [await captionOf(2), await captionOf(10)];
      const letters = Number(settings(ten, 'a:rPr', 'sz')[0]) * 127;
      const [label, item] = [...ten.element.getElementsByTagName('a:p')].map((line) => Number(line.getElementsByTagName('a:pPr')[0]!.getAttribute('marL')) / letters);
      expect((few.place[0] - ten.place[0]) / letters, 'the box begins further left').toBeCloseTo(0.6, 2);
      expect((ten.place[2] - few.place[2]) / letters, 'and ends where it did').toBeCloseTo(0.6, 2);
      expect([label, item], 'and the words as far in').toEqual([expect.closeTo(0.6, 2), expect.closeTo(1.8, 2)]);
    });
  });

  describe('a heading', () => {
    it.each([
      ['full size', {}, 1],
      ['half size', { widthIn: 72, heightIn: 48 }, 0.5],
    ])('with a number begins every line where the sheet has its words, at %s', async (_size, size, scale) => {
      const heading = saying(await slideOf(look, { ...size, blocks: saysInstead('head1', 'Materials and <b>methods</b>') }), 'Materials');
      const beside = inches(1.15 * scale);
      expect(heading.words).toBe('1.\tMaterials and methods');
      expect(settings(heading, 'a:tab', 'pos')).toEqual([`${beside}`]);
      expect(['marL', 'indent'].map((name) => settings(heading, 'a:pPr', name))).toEqual([[`${beside}`], [`-${beside}`]]);
    });

    it.each([
      ['that stands in the middle', PLACES, 'center'],
      ['that the sheet drew without a number', { ...PLACES, wordsBesideNumber: {} }, 'left'],
      ['on a sheet that was not measured', null, 'left'],
    ] as const)('%s has its number right in front of its words', async (_what, places, align) => {
      const heading = saying(await slideOf(look, { headingStyle: { border: 'none', fill: false, align } }, places), 'Methods');
      expect(heading.words).toBe('1. Methods');
      expect(['marL', 'indent', 'algn'].map((name) => settings(heading, 'a:pPr', name)[0])).toEqual(['0', '0', align === 'center' ? 'ctr' : 'l']);
    });

    // The sheet has 4 units between the number and the words. In the file a space stands there: 2 of them, for letters of 8.
    it.each([
      ['none', PLACES, [2, 2]],
      ['box', PLACES, [6.62, 6.62]],
      ['none', { ...PLACES, wordsBesideNumber: {} }, [1, 1]],
    ] as const)('in the middle has as much room for its words as on the sheet (%s)', async (border, places, room) => {
      const { styles } = makeFixtureDoc();
      const middle = { headingStyle: { border, fill: false, align: 'center' }, styles: { ...styles, heading: { ...styles.heading, size: 8 } } } as const;
      const heading = saying(await slideOf(look, middle, places), 'Methods');
      const inside = ['lIns', 'rIns'].map((side) => Number(settings(heading, 'a:bodyPr', side)[0]) / inches(0.1));
      expect(inside).toEqual(room.map((units) => expect.closeTo(units, 1)));
    });

    // On the sheet a block has a frame of one unit that nobody sees. The bar begins inside it, is 3 wide, and 6 more are left free.
    it.each([
      ['the sheet drew the heading', PLACES, 1.9],
      ['its block, where the sheet drew none', { ...PLACES, heights: {} }, 1.2],
    ])('has a bar 0.3 inches wide with the words 1 inch in, as tall as %s', async (_what, places, height) => {
      const slide = await slideOf(look, headingsWith('left'), places);
      const words = saying(slide, 'Methods');
      const bar = slide[slide.indexOf(words) + 1]!;
      expect(bar.place).toEqual([2.1, 8.1, 0.3, height - 0.2].map(inches));
      expect(settings(bar, 'a:prstGeom', 'prst')).toEqual(['rect']);
      expect(colorIn(bar.element)).toBe(barColor);
      expect(words.place).toEqual([2, 8, 15, height].map(inches));
      expect(settings(words, 'a:bodyPr', 'lIns')).toEqual([`${inches(1)}`]);
    });

    it('has a box with round corners and a line of 0.1 inches, as tall as the sheet drew the heading', async () => {
      const box = saying(await slideOf(look, headingsWith('box')), 'Methods');
      // On the sheet the line fills the tenth of an inch inside the frame. PowerPoint draws one along the edge of its box, half outside.
      expect(box.place).toEqual([2.15, 8.15, 14.7, 1.6].map(inches));
      expect(settings(box, 'a:prstGeom', 'prst')).toEqual(['roundRect']);
      expect(settings(box, 'a:gd', 'fmla'), 'corners of 0.3 inches, as a share of the shorter side').toEqual([`val ${Math.round((0.3 / 1.6) * 100_000)}`]);
      expect(settings(box, 'a:ln', 'w')).toEqual([`${inches(0.1)}`]);
      expect(colorIn(box.element.getElementsByTagName('a:ln')[0]!)).toBe(barColor);
      const [left, top, right, bottom] = ['lIns', 'tIns', 'rIns', 'bIns'].map((side) => Number(settings(box, 'a:bodyPr', side)[0]));
      // The words begin 0.8 and 0.5 inches inside the block: 0.15 to the box, 0.088 that PowerPoint keeps clear of the corners, and these.
      expect([left, top, right, bottom].map((side) => (side! / inches(1)).toFixed(3))).toEqual(['0.562', '0.262', '0.562', '0.262']);
    });

    it.each([
      ['a box', headingsWith('box'), '3137'],
      ['a tinted box', headingsWith('box', true), '8235'],
      ['a tint alone', headingsWith('none', true), '8235'],
    ])('with %s is filled with a little of the color', async (_what, headings, share) => {
      const [fill] = saying(await slideOf(look, headings), 'Methods').element.getElementsByTagName('p:spPr')[0]!.getElementsByTagName('a:solidFill');
      expect(colorIn(fill!)).toBe(barColor);
      expect(fill!.getElementsByTagName('a:alpha')[0]!.getAttribute('val')).toBe(share);
    });

    describe('with a word that is wider than its block', () => {
      /** The block of the heading is 150 wide. Its number and the gap take 11.5, its longest word 147. */
      const wide = { ...PLACES, wordsWidth: { head1: 147 } };

      it.each([
        ['a line', 'bottom', 1, 1, 0.5],
        ['a bar', 'left', 10, 1, 0.5],
        ['a box', 'box', 8, 8, 5],
      ] as const)('has a frame that the word fits in, beside its number (%s)', async (_what, border, before, after, above) => {
        const words = saying(await slideOf(look, headingsWith(border), wide), 'Methods');
        const room = ['lIns', 'rIns', 'tIns'].map((side) => Number(settings(words, 'a:bodyPr', side)[0]) / inches(0.1));
        expect(room).toEqual([before, after, above].map((units) => expect.closeTo(units, 2)));
        expect(words.place[0]).toBe(inches(2));
        expect(words.place[2]! / inches(0.1), 'one unit more, for a program with slightly wider letters').toBeCloseTo(before + 11.5 + 147 + after + 1, 2);
      });

      it.each([
        ['box', headingsWith('box'), [2.15, 8.15, 14.7, 1.6], 'roundRect'],
        ['tint', headingsWith('none', true), [2, 8, 15, 1.9], 'rect'],
      ] as const)('has its %s as wide as the block', async (_what, headings, place, shape) => {
        const slide = await slideOf(look, headings, wide);
        const words = saying(slide, 'Methods');
        const behind = slide[slide.indexOf(words) - 1]!;
        expect(behind.place).toEqual(place.map(inches));
        expect(settings(behind, 'a:prstGeom', 'prst')).toEqual([shape]);
        expect(colorIn(behind.element.getElementsByTagName('a:solidFill')[0]!)).toBe(barColor);
        expect(words.element.getElementsByTagName('p:spPr')[0]!.getElementsByTagName('a:solidFill')).toHaveLength(0);
      });

      it('keeps one frame while every word fits, to the last hundredth', async () => {
        const fits = { ...PLACES, wordsWidth: { head1: 150 - 1 - 11.5 - 1 + 0.05 } };
        const [usual, full] = [await slideOf(look, headingsWith('none', true)), await slideOf(look, headingsWith('none', true), fits)];
        expect(full.map(({ place, words }) => [place, words])).toEqual(usual.map(({ place, words }) => [place, words]));
      });
    });

    /** The heading is 150 wide and 19 tall around 95, 89.5. Its own thick line is 148 long and lies 7 below that point, its bar is 17 tall and stands 72.5 left of it. */
    it.each([
      ['line', 'thick', 90, [14, 89.5, 148, 0]],
      ['line', 'thick', 180, [21, 82.5, 148, 0]],
      ['bar', 'left', 90, [93.5, 8.5, 3, 17]],
      ['bar', 'left', 180, [166, 81, 3, 17]],
    ] as const)('that somebody turned has its %s (%s) turned with the words, at %s degrees', async (_what, border, rotation, place) => {
      const blocks = makeFixtureDoc().blocks.map((block) => (block.id === 'head1' ? { ...block, rotation } : block));
      const slide = await slideOf(look, { ...headingsWith(border), blocks });
      const words = saying(slide, 'Methods');
      const own = slide[slide.indexOf(words) + 1]!;
      expect(own.place.map((length) => length / inches(0.1))).toEqual(place.map((length) => expect.closeTo(length, 3)));
      expect([own, words].map((each) => settings(each, 'a:xfrm', 'rot'))).toEqual([[`${rotation * 60_000}`], [`${rotation * 60_000}`]]);
    });

    // A PowerPoint file that somebody brings along can hold a box as narrow as a letter. The frame takes 2 or 3 units of it.
    it.each([['box', 1], ['box', 3], ['thick', 1], ['bottom', 1]] as const)(
      'keeps a width above zero in each of its parts where its block is narrower than the frame: %s, %s wide',
      async (border, w) => {
        const blocks = makeFixtureDoc().blocks.map((block) => (block.id === 'head1' ? { ...block, w, rotation: 90 } : block)); // turned, it always draws its own line
        const slide = await slideOf(look, { ...headingsWith(border), blocks });
        expect(slide.filter(({ place: [, , width, height] }) => width <= 0 || height < 0).map(({ name }) => name)).toEqual([]);
        expect(slide.flatMap((object) => settings(object, 'a:gd', 'fmla')).filter((corner) => !/^val \d+$/.test(corner!))).toEqual([]);
      },
    );

    it.each([['box', 2], ['box', 3], ['left', 1.5], ['left', 2]] as const)(
      'keeps a height above zero in each of its parts where its block is flatter than the frame, and nobody could measure the sheet: %s, %s tall',
      async (border, h) => {
        const blocks = makeFixtureDoc().blocks.map((block) => (block.id === 'head1' ? { ...block, h } : block));
        const slide = await slideOf(look, { ...headingsWith(border), blocks }, null);
        const words = saying(slide, 'Methods');
        expect([words, slide[slide.indexOf(words) + 1]!].filter(({ place: [, , , height] }) => height <= 0).map(({ name }) => name)).toEqual([]);
      },
    );
  });

  describe('a figure or a table', () => {
    /** What the sheet shows, in units: the table with a caption of two lines above it and a note below, and the picture between its note and its caption. */
    const TABLE = { caption: [21, 171, 169, 183], body: [23, 183, 167, 241], rows: [24, 34], note: [21, 243, 169, 253] } as const;
    const PICTURE = { body: [201, 96, 319, 186], note: [201, 186, 319, 196], caption: [201, 196, 319, 206], rows: [] } as const;
    const places = { ...PLACES, figures: { tbl1: TABLE, img1: PICTURE } };
    const shown = (scale: number, [left, top, right, bottom]: readonly number[]) => [left!, top!, right! - left!, bottom! - top!].map((units) => inches((units / 10) * scale));
    const blocks = makeFixtureDoc().blocks.map((block) => ({
      ...block,
      ...(block.id === 'tbl1' && { caption: 'Naps in both groups of cats', note: 'Counted by hand.' }),
      ...(block.id === 'img1' && { note: 'Drawn by a cat.' }),
    }));
    const isPicture = ({ element }: SlideObject) => element.nodeName === 'p:pic';

    it.each([
      ['full size', {}, 1],
      ['half size', { widthIn: 72, heightIn: 48 }, 0.5],
    ])('stands with its caption and its note where the sheet has them, at %s', async (_size, size, scale) => {
      const slide = await slideOf(look, { ...size, blocks }, places);
      expect(saying(slide, 'Naps in both groups').place).toEqual(shown(scale, TABLE.caption));
      expect(saying(slide, 'Counted by hand').place).toEqual(shown(scale, TABLE.note));
      expect(saying(slide, 'Cats & kittens').place.slice(0, 3)).toEqual(shown(scale, TABLE.body).slice(0, 3));
      expect(slide.find(isPicture)!.place).toEqual(shown(scale, PICTURE.body));
      expect(saying(slide, 'Nap duration').place).toEqual(shown(scale, PICTURE.caption));
      expect(saying(slide, 'Drawn by a cat').place).toEqual(shown(scale, PICTURE.note));
    });

    // Somebody can drag a wide picture so small that no height is left. The library writes a size of 0 as one inch.
    it.each([
      ['is nowhere to be seen', [260, 95, 260, 95]],
      ['is nowhere to be seen, with edges that were rounded past each other', [48.59, 95, 48.58, 95]],
    ] as const)('a picture that %s on the sheet is so in the file too', async (_what, body) => {
      const slide = await slideOf(look, { blocks }, { ...PLACES, figures: { img1: { ...PICTURE, body } } });
      const sides = slide.find(isPicture)!.place.slice(2);
      expect(sides.filter((side) => side <= 0 || side > inches(0.01))).toEqual([]);
    });

    it('has the words of its caption at the very edge, and those of its note 0.4 inches down', async () => {
      const slide = await slideOf(look, { blocks }, places);
      const insets = (words: string) => ['lIns', 'rIns', 'tIns'].map((side) => settings(saying(slide, words), 'a:bodyPr', side)[0]);
      for (const caption of ['Naps in both groups', 'Nap duration']) expect(insets(caption)).toEqual(['0', '0', '0']);
      for (const note of ['Counted by hand', 'Drawn by a cat']) expect(insets(note)).toEqual(['0', '0', `${inches(0.4)}`]);
    });

    it('has its caption in lines 1.35 letters apart, with "Figure 1." and "Table 1." upright and in the color of the text, and the words after them slanted and paler', async () => {
      const slide = await slideOf(look, { blocks }, places);
      for (const [label, words] of [['Figure 1. ', 'Nap duration'], ['Table 1. ', 'Naps in both groups']] as const) {
        const caption = saying(slide, words);
        const slants = [...caption.element.getElementsByTagName('a:rPr')].map((run) => run.getAttribute('i'));
        expect([letterColor(caption, label), slants], '1 is slanted, nothing upright').toEqual(['1A1A26', [null, '1']]);
        expect(settings(caption, 'a:spcPct', 'val')).toEqual(['112500']);
      }
    });

    it('as a table has rows as tall, letters as large and room around the words as wide as there', async () => {
      const table = saying(await slideOf(look, { blocks }, places), 'Cats & kittens');
      expect(settings(table, 'a:tr', 'h')).toEqual([2.4, 3.4].map((height) => `${inches(height)}`));
      expect(settings(table, 'a:rPr', 'sz')).toEqual([`${LETTERS * 7.2 * 100}`]);
      expect(['marL', 'marR', 'marT', 'marB'].map((side) => settings(table, 'a:tcPr', side)[0])).toEqual([0.4, 0.4, 0.2, 0.2].map((side) => `${inches(side)}`));
      expect(settings(table, 'a:spcPct', 'val'), 'lines 1.5 times the letters apart').toEqual(['125000']);
    });

    it('as a table has the pale tint of its first row, a 25th of the accent color, which lets a picture under the table through', async () => {
      const table = saying(await slideOf(look, { blocks }, places), 'Cats & kittens');
      const fills = [...table.element.getElementsByTagName('a:tcPr')].map((cell) => [...cell.children].find(({ nodeName }) => nodeName === 'a:solidFill'));
      const tints = fills.map((fill) => fill && [colorIn(fill), fill.getElementsByTagName('a:alpha')[0]?.getAttribute('val')]);
      expect(tints).toEqual([['7C6AED', '3922'], ['7C6AED', '3922'], undefined, undefined]);
    });

    it('that still waits for its picture has its caption', async () => {
      const waiting = blocks.map((block) => (block.id === 'img1' ? { ...block, imageSrc: null, note: '' } : block));
      const slide = await slideOf(look, { blocks: waiting }, places);
      expect(saying(slide, 'Nap duration').words).toBe('Figure 1. Nap duration by whisker length');
      expect(saying(slide, 'Nap duration').place).toEqual(shown(1, PICTURE.caption));
    });

    /** Pulling a group by its upper left corner can bring a table there. */
    it.each([[-12, 170], [-0.5, 170], [20, -8], [-400, -3]])('as a table that reaches over the left or the upper edge does so in the file: %d, %d', async (x, y) => {
      const outside = blocks.map((block) => (block.id === 'tbl1' ? { ...block, x, y } : block));
      const body = [x, y, x + 144, y + 58] as const;
      const table = saying(await slideOf(look, { blocks: outside }, { ...PLACES, figures: { tbl1: { ...TABLE, body } } }), 'Cats & kittens');
      expect(table.place.slice(0, 2)).toEqual([x, y].map((units) => inches(units / 10)));
      expect(saying(await slideOf(look, { blocks: outside }), 'Cats & kittens').place[0], 'on a sheet that was not measured, too').toBe(inches(x / 10));
    });

    it('that is empty writes nothing', async () => {
      const empty = blocks.map((block) => (block.id === 'img1' ? { ...block, imageSrc: null, note: '', caption: '' } : block));
      expect((await slideOf(look, { blocks: empty }, places)).filter(({ words }) => words.includes('Figure'))).toEqual([]);
    });

    /** Lines of 1.5 units, 1 unit and 0.8 units; a unit is 7.2 points. The thin ones show a third of their color, #6b7280 on white. */
    it.each([
      ['apa', [10.8, 7.2, 10.8], ['1A1A26']],
      ['all', [5.76], ['CED0D5']],
    ] as const)('as a table has lines as thick as its styles say, and as pale as there (%s)', async (borderPreset, points, colors) => {
      const lined = blocks.map((block) => (block.type === 'table' ? { ...block, tableData: { ...block.tableData!, borderPreset } } : block));
      const table = saying(await slideOf(look, { blocks: lined }, places), 'Cats & kittens');
      const lines = ['a:lnT', 'a:lnR', 'a:lnB', 'a:lnL'].flatMap((side) => [...table.element.getElementsByTagName(side)]).filter((line) => colorIn(line));
      const widths = new Set(lines.map((line) => Number(line.getAttribute('w')) / 12700));
      expect([...widths].sort((a, b) => a - b)).toEqual([...new Set(points)].sort((a, b) => a - b));
      expect([...new Set(lines.map(colorIn))]).toEqual(colors);
    });

    it('that somebody turned, in a block narrower than the gap beside its caption, keeps a width above zero', async () => {
      const narrow = makeFixtureDoc().blocks.map((block) => (block.id === 'img1' ? { ...block, w: 0.5, rotation: 90, captionPosition: 'left' as const } : block));
      const slide = await slideOf(look, { blocks: narrow });
      expect(slide.filter(({ place: [, , width, height] }) => width <= 0 || height < 0).map(({ name }) => name)).toEqual([]);
    });
  });

  it('has whole numbers for a block that stands or reaches more than 100 inches away, still off the slide', async () => {
    const far = makeFixtureDoc().blocks.map((block) => (block.id === 'text1' ? { ...block, x: 1005, w: 1005 } : block));
    const { place } = saying(await slideOf(look, { blocks: far }), 'We measured');
    expect(place.filter((length) => !Number.isInteger(length))).toEqual([]);
    expect(place[0]).toBeGreaterThan(inches(56));
  });

  it('has the note and the caption of a figure that was not measured 0.06 inches below each other, each as tall as 1.6 small letters', async () => {
    const { styles, blocks } = makeFixtureDoc();
    const withNote = blocks.map((block) => (block.id === 'img1' ? { ...block, x: 200, y: 95, w: 120, h: 90, captionPosition: 'bottom' as const, note: 'Drawn by a cat.' } : block));
    // letters of 4 units make small ones of 3, whose lines are 4.8 tall
    const slide = await slideOf(look, { blocks: withNote, styles: { ...styles, body: { ...styles.body, size: 4 } } });
    expect(saying(slide, 'Drawn by a cat').place).toEqual([20, 18.56, 12, 0.48].map(inches));
    expect(saying(slide, 'Nap duration').place).toEqual([20, 19.1, 12, 0.48].map(inches));
  });

  it.each(['top', 'bottom', 'left', 'right'] as const)('has whole numbers for a turned figure there, with its caption: %s', async (captionPosition) => {
    const far = makeFixtureDoc().blocks.map((block) => (block.id === 'img1' ? { ...block, x: 1005, y: 1005, rotation: 90, captionPosition, note: 'Drawn by a cat.' } : block));
    const slide = await slideOf(look, { blocks: far });
    expect(slide.flatMap(({ words, place }) => (place.every(Number.isInteger) ? [] : [[words, place]]))).toEqual([]);
  });

  it('has a number of its own for every object on the slide', async () => {
    const numbers = (await slideOf(look)).flatMap(({ element }) => [...element.getElementsByTagName('p:cNvPr')].map((each) => each.getAttribute('id')));
    expect(numbers.length).toBeGreaterThan(8);
    expect(numbers.filter((number, i) => number === '1' || numbers.indexOf(number) !== i), 'the slide itself is number 1').toEqual([]);
  });

  describe('a poster larger than 56 inches, which PowerPoint takes at half size', () => {
    const LARGE = { widthIn: 72, heightIn: 48 };

    it('has a bar half as wide beside a heading, and the words half as far in', async () => {
      const slide = await slideOf(look, { ...LARGE, ...headingsWith('left') });
      const words = saying(slide, 'Methods');
      expect(slide[slide.indexOf(words) + 1]!.place).toEqual([1.05, 4.05, 0.15, 0.85].map(inches));
      expect(settings(words, 'a:bodyPr', 'lIns')).toEqual([`${inches(0.5)}`]);
    });

    it('has a box with a line half as thick around a heading, and the words half as far in', async () => {
      const box = saying(await slideOf(look, { ...LARGE, ...headingsWith('box') }), 'Methods');
      expect(box.place).toEqual([1.075, 4.075, 7.35, 0.8].map(inches));
      expect(settings(box, 'a:ln', 'w')).toEqual([`${inches(0.05)}`]);
      expect(['lIns', 'tIns'].map((side) => (Number(settings(box, 'a:bodyPr', side)[0]) / inches(1)).toFixed(3))).toEqual(['0.281', '0.131']);
      expect(settings(box, 'a:gd', 'fmla'), 'corners as round as at full size').toEqual([`val ${Math.round((0.3 / 1.6) * 100_000)}`]);
    });

    it('has the words and marks of a list half as far in, with half as much room above it', async () => {
      const listOn = async (size: Partial<PosterDoc>) => {
        const item = saying(await slideOf(look, { ...size, blocks: saysInstead('text1', 'Aa<ul><li>Bb</li></ul>') }), 'Bb').element.getElementsByTagName('a:p')[1]!;
        const [first] = item.getElementsByTagName('a:pPr');
        return [first!.getAttribute('marL'), first!.getAttribute('indent'), item.getElementsByTagName('a:spcBef')[0]!.firstElementChild!.getAttribute('val')].map(Number);
      };
      const [half, whole] = [await listOn(LARGE), await listOn({})];
      half.forEach((value, i) => expect(value / whole[i]!).toBeCloseTo(0.5, 2));
    });

    it('has the dots of a list in a caption half as far beside its words, which stay in place', async () => {
      const further = async (size: Partial<PosterDoc>) => {
        const [dots, plain] = await Promise.all(['<ul><li>Bb</li></ul>', 'Bb'].map(async (caption) => {
          const blocks = makeFixtureDoc().blocks.map((block) => (block.type === 'table' ? { ...block, caption } : block));
          return saying(await slideOf(look, { ...size, blocks }), 'Bb').place;
        }));
        return [plain![0] - dots![0], dots![2] - plain![2]];
      };
      const [half, whole] = [await further(LARGE), await further({})];
      expect(whole[0]).toBeGreaterThan(inches(0.1));
      half.forEach((value, i) => expect(value / whole[i]!).toBeCloseTo(0.5, 2));
    });
  });
});

// On the sheet a line under a heading is the last thing inside the frame: 1.5 units thick and pale, or 3 and in the full color.
it.each([
  ['a pale line', 'bottom', 0.15, '27000'],
  ['a thick line', 'thick', 0.3, null],
] as const)('a heading of a plain poster has %s under it, where and as thick as on the sheet', async (_what, border, thickness, share) => {
  const slide = await slideOf(null, headingsWith(border));
  const line = slide[slide.indexOf(saying(slide, 'Methods')) + 1]!;
  expect(line.place).toEqual([2.1, 8 + 1.9 - 0.1 - thickness / 2, 14.8, 0].map(inches));
  expect([settings(line, 'a:ln', 'w'), colorIn(line.element)]).toEqual([[`${inches(thickness)}`], '7C6AED']);
  expect(settings(line, 'a:alpha', 'val'), 'how much of the color').toEqual(share ? [share] : []);
});
