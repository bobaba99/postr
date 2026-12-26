/**
 * Rich-text run parser — the sanitized-HTML → styled-runs bridge
 * both export writers depend on (plan §6: "rich-text run splitting").
 */
import { describe, expect, it } from 'vitest';
import {
  colorOnPaper,
  cssColorToHex6,
  decodeEntities,
  onTop,
  parseRichText,
  readColor,
  richTextToPlain,
} from '../richText';

describe('parseRichText', () => {
  it('returns [] for empty input', () => {
    expect(parseRichText('')).toEqual([]);
  });

  it('parses plain text as a single unstyled run', () => {
    const [p] = parseRichText('Hello poster');
    expect(p?.runs).toHaveLength(1);
    expect(p?.runs[0]).toMatchObject({
      text: 'Hello poster',
      bold: false,
      italic: false,
      underline: false,
      strike: false,
      sub: false,
      sup: false,
      color: null,
      highlight: null,
    });
  });

  it('splits runs at style boundaries', () => {
    const [p] = parseRichText('plain <b>bold</b> tail');
    expect(p?.runs.map((r) => [r.text, r.bold])).toEqual([
      ['plain ', false],
      ['bold', true],
      [' tail', false],
    ]);
  });

  it('handles nested styles cumulatively', () => {
    const [p] = parseRichText('<b>bold <i>bold-italic</i></b>');
    expect(p?.runs).toHaveLength(2);
    expect(p?.runs[0]).toMatchObject({ text: 'bold ', bold: true, italic: false });
    expect(p?.runs[1]).toMatchObject({ text: 'bold-italic', bold: true, italic: true });
  });

  it('maps strong/em to bold/italic', () => {
    const [p] = parseRichText('<strong>a</strong><em>b</em>');
    expect(p?.runs[0]).toMatchObject({ text: 'a', bold: true });
    expect(p?.runs[1]).toMatchObject({ text: 'b', italic: true });
  });

  it('maps u / s / strike / del (identical styles merge)', () => {
    const [p] = parseRichText('<u>u</u><s>s</s><strike>k</strike><del>d</del>');
    expect(p?.runs[0]).toMatchObject({ text: 'u', underline: true, strike: false });
    // s / strike / del all map to strike — adjacent identical
    // styles merge into a single run.
    expect(p?.runs[1]).toMatchObject({ text: 'skd', strike: true });
    expect(p?.runs).toHaveLength(2);
  });

  it('merges adjacent runs with identical style', () => {
    const [p] = parseRichText('<s>a</s><del>b</del>');
    expect(p?.runs).toHaveLength(1);
    expect(p?.runs[0]).toMatchObject({ text: 'ab', strike: true });
  });

  it('maps sub and sup', () => {
    const [p] = parseRichText('H<sub>2</sub>O and x<sup>2</sup>');
    expect(p?.runs[1]).toMatchObject({ text: '2', sub: true });
    expect(p?.runs[3]).toMatchObject({ text: '2', sup: true });
  });

  it('maps mark to the browser\'s colors: black on yellow, but for words with a color of their own', () => {
    const [p] = parseRichText('<span style="color: #ffffff"><mark>hi<span style="color: #cc0000">red</span></mark></span>');
    expect(p?.runs).toMatchObject([{ text: 'hi', highlight: '#FFFF00', color: '#000000' }, { text: 'red', highlight: '#FFFF00', color: '#cc0000' }]);
  });

  it('reads span color and background-color', () => {
    const [p] = parseRichText(
      '<span style="color: #c1121f">red</span><span style="background-color: rgb(255, 235, 59)">hl</span>',
    );
    expect(p?.runs[0]).toMatchObject({ text: 'red', color: '#c1121f' });
    expect(p?.runs[1]).toMatchObject({ text: 'hl', highlight: 'rgb(255, 235, 59)' });
  });

  it('splits paragraphs on <br>', () => {
    const ps = parseRichText('line one<br>line two');
    expect(ps).toHaveLength(2);
    expect(ps[0]?.runs[0]?.text).toBe('line one');
    expect(ps[1]?.runs[0]?.text).toBe('line two');
  });

  it('splits paragraphs on literal newlines (pre-wrap content)', () => {
    const ps = parseRichText('alpha\nbeta');
    expect(ps).toHaveLength(2);
    expect(ps[1]?.runs[0]?.text).toBe('beta');
  });

  it('carries style across a <br> inside a styled range', () => {
    const ps = parseRichText('<b>one<br>two</b>');
    expect(ps).toHaveLength(2);
    expect(ps[0]?.runs[0]).toMatchObject({ text: 'one', bold: true });
    expect(ps[1]?.runs[0]).toMatchObject({ text: 'two', bold: true });
  });

  it('drops trailing empty paragraphs from dangling <br>', () => {
    const ps = parseRichText('text<br>');
    expect(ps).toHaveLength(1);
  });

  it('preserves interior blank lines', () => {
    const ps = parseRichText('a<br><br>b');
    expect(ps).toHaveLength(3);
    expect(ps[1]?.runs).toHaveLength(0);
  });

  it('decodes entities', () => {
    const [p] = parseRichText('Smith &amp; Doe &lt;2026&gt; &#39;q&#39;&nbsp;&#x41;');
    expect(p?.runs[0]?.text).toBe("Smith & Doe <2026> 'q' A");
  });

  it('treats an unknown < sequence as literal text', () => {
    const [p] = parseRichText('x < y and p<0.05');
    expect(richTextToPlain([p!])).toBe('x < y and p<0.05');
  });

  it('parses unordered lists into bulleted paragraphs', () => {
    const ps = parseRichText('<ul><li>first</li><li>second</li></ul>');
    expect(ps).toHaveLength(2);
    expect(ps[0]).toMatchObject({ list: 'unordered', listIndex: null });
    expect(ps[0]?.runs[0]?.text).toBe('first');
    expect(ps[1]?.runs[0]?.text).toBe('second');
  });

  it('numbers ordered lists, honoring start', () => {
    const ps = parseRichText('<ol start="5"><li>five</li><li>six</li></ol>');
    expect(ps[0]).toMatchObject({ list: 'ordered', listIndex: 5 });
    expect(ps[1]).toMatchObject({ list: 'ordered', listIndex: 6 });
  });

  it('text after a list starts a fresh non-list paragraph', () => {
    const ps = parseRichText('<ul><li>item</li></ul>after');
    expect(ps).toHaveLength(2);
    expect(ps[1]).toMatchObject({ list: null });
    expect(ps[1]?.runs[0]?.text).toBe('after');
  });

  it('tolerates mismatched closing tags without crashing', () => {
    const ps = parseRichText('<b>bold</i></b> plain');
    expect(richTextToPlain(ps)).toBe('bold plain');
  });
});

describe('a color inside another one', () => {
  /** The last run: the inner word, or the whole text where the two look the same. */
  const inner = (style: string, around: string) => parseRichText(`<span style="${around}">Long <span style="${style}">naps</span></span>`)[0]!.runs.at(-1)!;

  it.each(['transparent', 'inherit', 'rgba(0, 0, 0, 0)'])('leaves the letters and what is behind them as they are, where it says %s', (nothing) => {
    expect(inner(`color: ${nothing}; background-color: ${nothing}`, 'color: #c1121f; background-color: #fff59d')).toMatchObject({ color: '#c1121f', highlight: '#fff59d' });
  });

  it('takes its place, or lies on it where it is see-through', () => {
    expect(inner('color: #0f4c75; background-color: #90caf9', 'color: #c1121f; background-color: #fff59d')).toMatchObject({ color: '#0f4c75' });
    expect(readColor(inner('background-color: #90caf9', 'background-color: #fff59d').highlight)).toEqual({ digits: '90CAF9', strength: 1 });
    // 0x55 of 255 on 0x66 of 255 cover 0.6 of the paper together
    expect(readColor(inner('background-color: #4CAF5055', 'background-color: #FFEB3B66').highlight)).toEqual({ digits: expect.stringMatching(/^9C[CD]/), strength: 0.6 });
    expect(inner('background-color: #4CAF5055', 'color: #c1121f').highlight).toBe('#4CAF5055');
  });
});

describe('decodeEntities', () => {
  it('decodes named, decimal, and hex entities', () => {
    expect(decodeEntities('&amp;&lt;&gt;&quot;&apos;&#65;&#x42;')).toBe('&<>"\'AB');
  });

  it('leaves unknown entities untouched', () => {
    expect(decodeEntities('&bogus; &;')).toBe('&bogus; &;');
  });
});

describe('readColor', () => {
  it.each([
    ['#fe4', 'FFEE44', 1], ['#fe48', 'FFEE44', 0x88 / 255], ['#FFEB3B66', 'FFEB3B', 0.4], ['rgba(100%, 92%, 23%, 40%)', 'FFEB3B', 0.4],
    ['rgb(255 235 59)', 'FFEB3B', 1], [' RGB( 255 , 235 , 59 ) ', 'FFEB3B', 1], ['rgb(255 235 59 / 0.4)', 'FFEB3B', 0.4], ['rgba(300, 235, 59, 2)', 'FFEB3B', 1], ['rgb(-5, 235, 59)', '00EB3B', 1],
  ])('knows %s', (css, digits, strength) => {
    expect(readColor(css)).toEqual({ digits, strength });
  });

  it.each(['#ab', '#abcde', '#abcdefa', '#aabbccddee', 'rgb(1, 2)', 'rgb(1, 2, 3, 4, 5)', 'rgb(1, 2, x)', 'rgb()', 'rgba(1, 2, 3, 0)', '#ffeb3b00', 'transparent', 'red', ''])('has none for %s', (css) => {
    expect(readColor(css)).toBeNull();
  });

  it('shows on paper as a browser paints it, and on white paper where the poster has no color that anybody knows', () => {
    expect(colorOnPaper(readColor('#FFEB3B66'), '#ffffff')).toBe('FFF7B1');
    expect(colorOnPaper(readColor('#FFEB3B66'), 'paper')).toBe('FFF7B1');
    expect(colorOnPaper(null, '#ffffff')).toBeNull();
  });

  it('puts two on each other as one that lets as much through as both', () => {
    expect(onTop({ digits: '000000', strength: 0.5 }, { digits: 'FFFFFF', strength: 0.5 })).toEqual({ digits: '555555', strength: 0.75 });
    expect(onTop({ digits: '000000', strength: 0.5 }, { digits: 'FFFFFF', strength: 1 })).toEqual({ digits: '808080', strength: 1 });
  });
});

describe('cssColorToHex6', () => {
  it('normalizes hex forms', () => {
    expect(cssColorToHex6('#c1121f')).toBe('C1121F');
    expect(cssColorToHex6('#abc')).toBe('AABBCC');
    expect(cssColorToHex6('#aabbccdd')).toBe('AABBCC');
    expect(cssColorToHex6('#abcd')).toBe('AABBCC');
  });

  it('normalizes rgb()/rgba()', () => {
    expect(cssColorToHex6('rgb(255, 235, 59)')).toBe('FFEB3B');
    expect(cssColorToHex6('rgba(0, 0, 0, 0.5)')).toBe('000000');
  });

  it('returns null for unparseable values', () => {
    expect(cssColorToHex6('url(javascript:x)')).toBeNull();
    expect(cssColorToHex6('')).toBeNull();
    expect(cssColorToHex6(null)).toBeNull();
  });
});
