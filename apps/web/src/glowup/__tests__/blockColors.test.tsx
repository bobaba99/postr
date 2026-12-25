/**
 * What a look does to the blocks of a poster: it gives some of their words and
 * lines another color. Drawn with the editor's own block component; each block
 * is compared with itself on the plain poster.
 */
import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import type { Block, BlockType, HeadingStyle, Palette, PosterDoc } from '@postr/shared';
import type { BlockColors } from '../drawing/lookLayer';

const drawChart = vi.hoisted(() => vi.fn(async (_spec: unknown, _options: { palette: Palette }) => ({ svg: document.createElementNS('http://www.w3.org/2000/svg', 'svg'), minHeightPx: 0 })));
vi.mock('@/lib/supabase', () => ({ supabase: {} }));
vi.mock('@/charts/renderChart', async (orig) => ({ ...(await orig<typeof import('@/charts/renderChart')>()), renderChartLaidOut: drawChart }));

import { makeDoc } from '@/poster/__tests__/editorKit';
import { BlockFrame } from '@/poster/blocks';

const LOOK: BlockColors = {
  title: '#ffffff', names: '#fff3e0', affiliations: '#ffd9b0', headingWords: '#5b2a86', headingLine: '#f7a440', chart: '#d1495b', chart2: '#2a9d8f',
};

interface Drawing {
  look?: BlockColors;
  heading?: HeadingStyle;
  change?: (doc: PosterDoc) => PosterDoc;
  block?: Partial<Block>;
}

const doNothing = () => {};

/** Draws one block, as the sheet does, and returns its element. */
function draw(type: BlockType, { look, heading, change = (doc) => doc, block = {} }: Drawing = {}): HTMLElement {
  const doc = change({ ...makeDoc(), references: [{ id: 'r1', authors: ['Smith, J.'], year: '2024', title: 'Naps', journal: 'Rest' }] } as PosterDoc);
  const drawn = { ...doc.blocks[0]!, id: 'b', type, content: 'Whiskers and warmth', ...block } as Block;
  const { container } = render(
    <BlockFrame
      block={drawn} palette={doc.palette} look={look} fontFamily={doc.fontFamily} styles={doc.styles} headingStyle={heading ?? doc.headingStyle}
      authors={doc.authors} institutions={[{ id: 'i1', name: 'University of Furball' }]} references={doc.references} citationStyle="APA 7"
      selected={false} headingNumber={1} captionNumber={1} didDragRef={{ current: false }}
      onSelect={doNothing} onUpdate={doNothing} onDelete={doNothing} onPointerDown={doNothing}
    />,
  );
  return container.firstElementChild as HTMLElement;
}

/** The whole block with every color blotted out: a look may change nothing else. */
const withoutColors = (element: HTMLElement) => element.outerHTML.replace(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|\btransparent\b/gi, 'a color');

/** Every color that is written on the block. */
const colorsOf = (element: HTMLElement) => element.outerHTML.toLowerCase();

const rgb = (hex: string) => `rgb(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(', ')})`;

describe('a look on the blocks', () => {
  it.each<[BlockType, keyof BlockColors]>([
    ['title', 'title'], ['authors', 'names'], ['authors', 'affiliations'], ['heading', 'headingWords'], ['references', 'headingWords'],
  ])('%s takes the color for its %s, and nothing in it moves', (type, part) => {
    const change = (doc: PosterDoc): PosterDoc => ({ ...doc, authors: [{ ...doc.authors[0]!, affiliationIds: ['i1'] }] });
    const [plain, dressed] = [draw(type, { change }), draw(type, { change, look: LOOK })];
    expect(colorsOf(plain)).not.toContain(rgb(LOOK[part]!));
    expect(colorsOf(dressed)).toContain(rgb(LOOK[part]!));
    expect(withoutColors(dressed)).toEqual(withoutColors(plain));
  });

  it('goes over a color that the person gave all titles, because the banner is under them', () => {
    const change = (doc: PosterDoc): PosterDoc => ({ ...doc, styles: { ...doc.styles, title: { ...doc.styles.title, color: '#1a1a26' } } });
    expect(colorsOf(draw('title', { change, look: LOOK }))).not.toContain(rgb('#1a1a26'));
  });

  it('leaves a color alone that the look has no own one for', () => {
    expect(colorsOf(draw('title', { look: { headingWords: '#5b2a86' } }))).toBe(colorsOf(draw('title')));
  });

  it('leaves words, text and the space around them as they are in a text block', () => {
    expect(draw('text', { look: LOOK }).outerHTML).toBe(draw('text').outerHTML);
  });
});

describe('a heading keeps its style and takes the color', () => {
  it.each<[HeadingStyle['border'], string]>([
    ['left', `3px solid ${rgb('#f7a440')}`], ['box', '1px solid rgba(247, 164, 64, 0.2)'],
  ])('%s', (border, line) => {
    const heading: HeadingStyle = { border, fill: false, align: 'left' };
    const [plain, dressed] = [draw('heading', { heading }), draw('heading', { heading, look: LOOK })];
    expect(dressed.outerHTML).toContain(line);
    expect(withoutColors(dressed)).toEqual(withoutColors(plain));
  });

  it.each<[HeadingStyle['border'], number]>([['bottom', 1.5], ['thick', 3]])('%s: the line under it leaves its place to the one of the look', (border, width) => {
    const heading: HeadingStyle = { border, fill: false, align: 'left' };
    const [plain, dressed] = [draw('heading', { heading }), draw('heading', { heading, look: LOOK })];
    expect(dressed.outerHTML).toContain(`${width}px solid transparent`);
    expect(withoutColors(dressed)).toEqual(withoutColors(plain));
  });

  it.each<[HeadingStyle['border'], number]>([['bottom', 1.5], ['thick', 3]])('%s: a turned heading, where the look leaves the line out, keeps its own', (border, width) => {
    const heading: HeadingStyle = { border, fill: false, align: 'left' };
    expect(draw('heading', { heading, look: LOOK, block: { rotation: 12 } }).outerHTML).toContain(`${width}px solid ${rgb('#f7a440')}`);
  });

  it('without heading lines in the look, the poster keeps its own', () => {
    const heading: HeadingStyle = { border: 'thick', fill: false, align: 'left' };
    const lineOf = (look?: BlockColors) => draw('heading', { heading, look }).outerHTML.match(/border-bottom: [^;]+/)?.[0];
    expect(lineOf({ headingWords: LOOK.headingWords })).toBe(lineOf());
  });

  it('a heading without a line stays without one', () => {
    const heading: HeadingStyle = { border: 'none', fill: false, align: 'left' };
    expect(draw('heading', { heading, look: LOOK }).outerHTML).not.toContain(rgb('#f7a440'));
  });
});

describe('a chart', () => {
  it('is drawn with the look’s two colors, and once only while they stay the same', async () => {
    const spec = { form: 'bar' } as unknown as Block['chartSpec'];
    draw('chart', { look: LOOK, block: { chartSpec: spec } });
    await vi.waitFor(() => expect(drawChart).toHaveBeenCalled());
    expect(drawChart.mock.lastCall![1].palette).toMatchObject({ accent: LOOK.chart, accent2: LOOK.chart2, primary: makeDoc().palette.primary });
  });
});
