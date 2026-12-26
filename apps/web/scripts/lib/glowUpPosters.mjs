/**
 * Made-up studies for scripts/glow-up-check.mjs: one poster for each
 * situation a look has to cope with that the posters of
 * lib/printPathPosters.mjs leave out (they are read too). Names, places and
 * findings are invented. `first` is the look and topic that the first click
 * has to choose.
 */
import { prose } from './arrangeScenarios.mjs';

const AUTHORS = [
  { id: 'a1', name: 'Feline DeMeow', affiliationIds: ['i1'], isCorresponding: false, equalContrib: false },
  { id: 'a2', name: 'Kitty Purrington', affiliationIds: ['i1'], isCorresponding: false, equalContrib: false },
  { id: 'a3', name: 'Whiskers McFluffington', affiliationIds: ['i2'], isCorresponding: false, equalContrib: false },
];
const INSTITUTIONS = [
  { id: 'i1', name: 'University of Furball', dept: '' },
  { id: 'i2', name: 'Meowssachusetts Institute of Catology', dept: '' },
];
const REFERENCES = [
  { id: 'r1', authors: ['Clawsworth, M.'], year: '2021', title: 'Keyboard proximity in sibling cats', journal: 'Feline Behavioral Research Letters' },
];

/** A template with this title, short texts, a figure and a chart, and three authors. */
function study(assets, template, title, { words = 28, change = (block) => block } = {}) {
  let texts = 0;
  const blocks = assets.t[template].map((block) => {
    if (block.type === 'title') return { ...block, content: title };
    if (block.type === 'text') return { ...block, content: prose((texts += 1), words) };
    if (block.type === 'image') return { ...block, imageSrc: assets.figure, caption: 'A participant during data collection.', captionPosition: 'bottom' };
    if (block.type === 'table') return { ...block, type: 'chart', tableData: null, chartSpec: assets.charts[0].spec, caption: assets.charts[0].caption, captionPosition: 'bottom' };
    return block;
  });
  return { blocks: blocks.map(change), authors: AUTHORS, institutions: INSTITUTIONS, references: REFERENCES };
}

const LANDSCAPE = { w: 48, h: 36 };
const CATS = 'Cats sit closer to the keyboard when you type faster';

/** Title and names in a column of their own on the left, everything else beside it. */
function inSideColumn(block) {
  if (block.type === 'title') return { ...block, x: 11, y: 14, w: 104, h: 90 };
  if (block.type === 'authors') return { ...block, x: 11, y: 150, w: 104, h: 40 };
  return { ...block, x: 126 + (block.x - 10) * 0.72, w: block.w * 0.72, y: Math.max(10, block.y - 70) };
}

export const STUDIES = [
  { id: 'study-cats', size: LANDSCAPE, first: { look: 'Day', topic: 'Cats' }, build: (a) => study(a, '3col@48x36', CATS) },
  { id: 'study-upright', size: { w: 36, h: 48 }, first: { look: 'Day', topic: 'Ocean' }, build: (a) => study(a, '3col@36x48', 'What a whale hears at noon') },
  { id: 'study-grave', size: LANDSCAPE, first: { look: 'Quiet', topic: 'Health' }, build: (a) => study(a, '3col@48x36', 'Living with cancer: a diary study') },
  { id: 'study-side-title', size: LANDSCAPE, first: { look: 'Day', topic: 'Space' }, build: (a) => study(a, '3col@48x36', 'A comet seen twice', { change: inSideColumn }) },
  {
    id: 'study-boxed-headings', size: LANDSCAPE, first: { look: 'Day', topic: 'Plants' },
    build: (a) => ({ ...study(a, '3col@48x36', 'Moss on a north wall'), headingStyle: { border: 'box', fill: true, align: 'center' } }),
  },
  {
    id: 'study-side-line-headings', size: LANDSCAPE, first: { look: 'Day', topic: 'Weather' },
    build: (a) => ({ ...study(a, '3col@48x36', 'Snow in May'), headingStyle: { border: 'left', fill: false, align: 'left' } }),
  },
  {
    id: 'study-dark-paper', size: LANDSCAPE, first: { look: 'Day', topic: 'Physics' },
    build: (a) => ({
      ...study(a, '3col@48x36', 'A quantum clock on a wrist'),
      palette: { bg: '#101820', primary: '#f2f4f8', accent: '#8fd0c1', accent2: '#f7a440', muted: '#a9b4c2', headerBg: '#1b2638', headerFg: '#f2f4f8' },
    }),
  },
  {
    id: 'study-colored-title', size: LANDSCAPE, first: { look: 'Day', topic: 'Cats' },
    build: (a) => study(a, '3col@48x36', '<span style="color: #ffa500">Orange</span> cats and <span style="color: #1b2638">dark</span> cats'),
  },
  { id: 'study-long-words', size: LANDSCAPE, first: { look: 'Day', topic: 'Dogs' }, build: (a) => study(a, '3col@48x36', 'How a dog reads its owner', { words: 75 }) },
];
