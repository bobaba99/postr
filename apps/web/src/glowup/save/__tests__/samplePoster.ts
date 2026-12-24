/** A made-up poster for the tests of saving, 48 by 36 inches: 480 by 360 units on the sheet. */
import type { Block, PosterDoc, TypeStyle } from '@postr/shared';

export const SHEET = { width: 480, height: 360 };

const block = (id: string, type: Block['type'], content: string): Block => ({
  id,
  type,
  content,
  x: 20,
  y: 20,
  w: 210,
  h: 60,
  imageSrc: null,
  imageFit: 'contain',
  tableData: null,
});

const words = (size: number, weight: TypeStyle['weight']): TypeStyle => ({ size, weight, italic: false, lineHeight: 1.3, color: null, highlight: null });

export const SAMPLE_POSTER: PosterDoc = {
  version: 1,
  widthIn: 48,
  heightIn: 36,
  blocks: [block('t1', 'title', 'Cats and keyboards'), block('b1', 'text', 'Cats sat on every keyboard we tried.')],
  fontFamily: 'Source Sans 3',
  palette: { bg: '#ffffff', primary: '#1a1a26', accent: '#7c6aed', accent2: '#4a6cf7', muted: '#6b7280', headerBg: '#f3f4f6', headerFg: '#1a1a26' },
  styles: { title: words(60, 700), heading: words(28, 700), authors: words(22, 400), body: words(18, 400) },
  headingStyle: { border: 'bottom', fill: false, align: 'left' },
  institutions: [],
  authors: [],
  references: [],
};

/** The same poster with a chart, whose drawing comes from charts/renderChart.ts. */
export const withChart = (poster: PosterDoc): PosterDoc => ({
  ...poster,
  blocks: [...poster.blocks, { ...block('c1', 'chart', ''), chartSpec: { kind: 'bar' } as never }],
});
