/**
 * Made-up posters whose words are hard to put in the same place twice, for
 * scripts/glow-up-pptx-words.mjs: headings of two lines, lists and lists in
 * lists, words beside a figure, references, words on a color and turned words,
 * and one with every kind of picture that browsers show. Names and findings are
 * invented.
 */
const COLUMN_GAP = 6;
const EDGE = 10;

const block = (id, type, at, content, more = {}) => ({ id, type, content, imageSrc: null, imageFit: 'contain', tableData: null, ...at, ...more });
const isTop = ({ type }) => type === 'title' || type === 'authors';

/** The title and the names of the landscape template on a sheet of this width, with a short title. */
const topOf = (assets, width, title = 'Cats and keyboards') =>
  assets.t['3col@48x36'].filter(isTop).map((each) => ({ ...each, w: width - 2 * EDGE, ...(each.type === 'title' && { content: title }) }));

/** These blocks in three columns, `step` units below each other. */
const inColumns = (width, step, blocks, top = 95) => {
  const column = (width - 2 * EDGE - 2 * COLUMN_GAP) / 3;
  return blocks.map((make, i) => make({ x: EDGE + (i % 3) * (column + COLUMN_GAP), y: top + Math.floor(i / 3) * step, w: column, h: step - 15 }));
};

const HEADINGS = [
  'Introduction', 'Research questions and hypotheses', 'Materials and methods', 'Statistical analysis plan', 'Results of the second experiment',
  'Discussion and conclusions', 'Limitations and future directions', 'Funding, data<br>and thanks', 'Sleep <i>beside</i> a <u>warm</u> keyboard with CO<sub>2</sub>',
];
const headings = (border, align, fill = false) => ({ w, h }) => ({
  size: { w, h },
  build: (assets) => ({
    headingStyle: { border, align, fill },
    blocks: [...topOf(assets, w * 10), ...inColumns(w * 10, 60, HEADINGS.map((words, i) => (at) => block(`heading${i}`, 'heading', { ...at, h: 12 }, words)))],
  }),
});

const LISTS = [
  '<ul><li>A first point that is long enough to need a second line in a column of this width, and then some</li><li>A second point</li></ul>',
  '<ol><li>Step one</li><li>Step <b>two</b> with a bold word</li><li>Step three, long enough to need a second line in a column of this width</li></ol>',
  'Before the list<ul><li>Apples</li><li>Bananas</li></ul>After the list',
  'One line<br><br>After an empty line<br>Next line',
  'Water H<sub>2</sub>O and areas in m<sup>2</sup>, <b>bold</b>, <i>slanted</i>, <u>underlined</u>, <s>struck</s> and <span style="background-color: #fff59d">highlighted</span> words.',
  '<ol><li>First</li><li>Second</li></ol>Between the lists<ol><li>First again</li><li>Second again</li></ol>',
];
/** Lists as texts, and one each in the cells, the caption and the note of a table. */
const lists = (points, step) => (assets, { styles }) => ({
  styles: { ...styles, body: { ...styles.body, size: points / 7.2 } },
  blocks: [
    ...topOf(assets, 480),
    ...inColumns(480, step, LISTS.map((words, i) => (at) => block(`list${i}`, 'text', at, words))),
    block('cells', 'table', { x: EDGE, y: 95 + 2 * step, w: 220, h: 40 }, '', {
      tableData: { rows: 2, cols: 2, cells: ['Group', 'Steps', 'Cats', '<ol><li>Sit</li><li>Sleep</li></ol>'], colWidths: null, borderPreset: 'apa' },
      caption: '<ul><li>What cats do</li><li>What cats leave</li></ul>', captionPosition: 'top', note: 'Note.<ul><li>Counted by hand</li><li>Counted twice</li></ul>',
    }),
  ],
});

/** Lists as people type them and paste them, in the forms that the browsers save. */
const STEPS = Array.from({ length: 11 }, (_, i) => `<li>Step ${i + 1}${i % 2 ? '' : ', which is long enough to need a second line in a column of this width'}</li>`);
const LISTS_IN_LISTS = [
  '<ul><li>Cats<ul><li>Indoor cats that sleep on a warm keyboard for most of the day<ul><li>Kittens</li></ul></li><li>Barn cats</li></ul></li><li>Dogs</li></ul>After the list',
  '<ol><li>Feed the cat<ul><li>Dry food</li><li>Wet food</li></ul></li><li>Count its naps</li><li>Write them down</li></ol>',
  '<ol><li>An item from Google Docs</li><ul><li>Its inner list stands beside the item</li></ul><li>The next item</li></ol>',
  '<ol><li>An item from Safari<br></li><li>Its line break makes no line<br></li></ol>After the list',
  '<ul><li>A point<br>with a second line</li><li>Another point\nwith a second line</li><li>A third one<br><br>with an empty line</li></ul>',
  'From five on<ol start="5"><li>Fifth</li><li>Sixth</li></ol>An empty point<ul><li>First</li><li><br></li><li>Third</li></ul>',
  `Eleven steps<ol>${STEPS.join('')}</ol>`,
  '<ul><li>Naps<ul><li>Short</li><li>Long</li></ul>counted by hand</li><li>Meals</li></ul>',
];
const listsInLists = (points) => (assets, { styles }) => ({
  styles: { ...styles, body: { ...styles.body, size: points / 7.2 } },
  // a title that was pasted with a line end, which the sheet shows as a space
  blocks: [...topOf(assets, 480, 'Cats\nand keyboards'), ...inColumns(480, 78, LISTS_IN_LISTS.map((words, i) => (at) => block(`inner${i}`, 'text', at, words)))],
});

/** A picture with its words on each of its four sides. */
const besideFigures = (assets) => {
  const figure = (side, caption, note) => (at) => block(`figure-${side}`, 'image', { ...at, h: 60 }, '', { imageSrc: assets.figure, caption, captionPosition: side, note });
  return {
    blocks: [...topOf(assets, 480), ...inColumns(480, 105, [
      figure('left', 'The words at the left side of a figure.', 'Note. One line.'),
      figure('right', 'The words at the right side of a figure.', undefined),
      figure('top', 'Words <b>above</b> the figure with H<sub>2</sub>O.', 'Note. One line.<br>Another line.'),
      figure('bottom', 'Words below the figure.', 'Note. One line.'),
    ])],
  };
};

const TURNS = [90, 270, 180];
const turned = (border) => (assets) => ({
  headingStyle: { border, align: 'left', fill: false },
  blocks: [
    ...topOf(assets, 480),
    ...TURNS.map((rotation, i) => block(`turned-heading${rotation}`, 'heading', { x: 20 + i * 150, y: 150, w: 100, h: 12 }, 'Turned heading', { rotation })),
    ...TURNS.map((rotation, i) => block(`turned-text${rotation}`, 'text', { x: 20 + i * 150, y: 260, w: 90, h: 40 }, 'Turned words of a text that needs two lines<ul><li>and has a list</li></ul>', { rotation })),
  ],
});
const turnedLists = (assets) => ({
  references: REFERENCES.slice(0, 1),
  blocks: [
    ...topOf(assets, 480),
    ...TURNS.map((rotation, i) => block(`turned-names${rotation}`, 'authors', { x: 20 + i * 150, y: 150, w: 110, h: 22 }, '', { rotation })),
    ...TURNS.map((rotation, i) => block(`turned-references${rotation}`, 'references', { x: 20 + i * 150, y: 270, w: 110, h: 40 }, '', { rotation })),
  ],
});

/** The five colors of the highlighter, each see-through, and the yellow of a poster from before. */
const HIGHLIGHTS = ['#FFEB3B66', '#4CAF5055', '#2196F355', '#FF572255', '#9C27B055', '#fff59d'];
const marked = (words, colors = HIGHLIGHTS) => words.split(' ').map((word, i) => (colors[i] ? `<span style="background-color: ${colors[i]}">${word}</span>` : word)).join(' ');
/** The yellow as only markup from elsewhere writes it: pale in the first three, full in the next two, and nowhere to be seen. */
const FORMS = ['rgba(255, 235, 59, 40%)', 'rgb(255, 235, 59, 0.4)', 'rgba(100%, 92%, 23%, 0.4)', 'rgb(255 235 59)', 'rgba(255, 235, 59, 2)', 'rgba(255, 235, 59, 0%)'];
const COLORS_IN_COLORS = [
  '<span style="background-color: #FFEB3B66">Yellow <span style="background-color: #4CAF5055">under green</span> alone again</span>',
  '<span style="background-color: #fff59d">yellow <span style="background-color: transparent">around nothing</span></span>',
  '<span style="color: rgba(200, 0, 0, 0.5)">pale letters <span style="background-color: #2196F355">on blue</span></span>',
  '<span style="color: #1f6f6f">green letters <mark>under a marker</mark></span>',
].join(', ');
/** Highlighted words everywhere, bold names, the first row of a table, and a figure that waits for its picture. */
const onColors = (assets, { styles, palette }) => ({
  palette: { ...palette, bg: '#fdf6e3' },
  styles: { ...styles, authors: { ...styles.authors, weight: 700 } },
  blocks: [...topOf(assets, 480), ...inColumns(480, 90, [
    (at) => block('marked-heading', 'heading', { ...at, h: 12 }, marked('Six words on six colors here')),
    (at) => block('marked-text', 'text', at, marked('Yellow green blue orange purple and old words')),
    (at) => block('marked-list', 'text', at, `<ul><li>${marked('Yellow green blue')}</li><li>${marked('Yellow green blue orange')}</li></ul>`),
    (at) => block('marked-table', 'table', { ...at, h: 40 }, '', {
      tableData: { rows: 2, cols: 2, cells: ['Group', marked('Naps'), marked('Cats'), '42'], colWidths: null, borderPreset: 'apa' },
      caption: marked('A caption on colors'), captionPosition: 'top', note: marked('A note on colors'),
    }),
    (at) => block('waiting', 'image', at, '', { caption: 'A figure that waits for its picture.', captionPosition: 'bottom' }),
    (at) => block('forms', 'text', at, marked('Pale pale pale full full none', FORMS)),
    (at) => block('colors-in-colors', 'text', at, COLORS_IN_COLORS),
  ])],
});
/** A color behind every title, heading and text, as a style could have it before the highlighter, highlighted words on it, and institutions alone. */
const markedStyles = (border, fill, authors = []) => (assets, { styles }) => ({
  authors,
  institutions: ['Acme State University', 'Sample Research Institute'].map((name, i) => ({ id: `i${i}`, name, dept: '' })),
  headingStyle: { border, align: 'left', fill },
  styles: {
    ...styles,
    title: { ...styles.title, highlight: '#fff59d' }, heading: { ...styles.heading, highlight: '#90caf980' }, body: { ...styles.body, highlight: 'rgba(255, 235, 59, 0.3)' },
  },
  blocks: [...topOf(assets, 480, marked('Cats and keyboards')), ...inColumns(480, 90, [
    ...['Introduction', marked('A heading that needs two lines in a column of this width')].map((words, i) => (at) => block(`styled-heading${i}`, 'heading', { ...at, h: 12 }, words)),
    (at) => block('styled-text', 'text', at, marked('A text of two or three lines on the color that its style has for every text of the poster')),
  ])],
});

/** A table that reaches over the left and the upper edge, beside the title, as a group that somebody pulled by its corner. */
const overTheEdge = (assets) => ({
  blocks: [
    ...topOf(assets, 480).map((each) => ({ ...each, x: 190, w: 280 })),
    block('outside', 'table', { x: -28, y: -9, w: 200, h: 60 }, '', {
      tableData: { rows: 4, cols: 3, cells: ['Group', 'Naps', 'Meals', 'Cats', 'Many short naps', '4', 'Dogs', 'One long nap', '2', 'Goats', 'Hardly any', '9'], colWidths: null, borderPreset: 'apa' },
    }),
    ...inColumns(480, 90, [(at) => block('beside', 'text', { ...at, x: -0.5 }, 'A text whose block begins a little outside of the sheet and whose words stand on it')]),
  ],
});

/** One of each kind, typed, imported and pasted, with links that are longer than a line. */
const REFERENCES = [
  { kind: 'article', authors: ['Clawsworth, Mittens', 'Smith, John A.'], year: '2021', title: 'Keyboard proximity in sibling cats', journal: 'Feline Behavioral Research Letters', volume: '14', issue: '3', pages: '88-91', doi: '10.1162/jocn_a_01234' },
  { kind: 'article', authors: Array.from({ length: 22 }, (_, i) => `Cat${String.fromCharCode(97 + i)}, B. C.`), year: '2019', title: 'What are we missing?', journal: 'J. Sample Res.', volume: '9', pages: 'e87445' },
  { kind: 'chapter', authors: ['Doe, Jane'], year: '2020', title: 'Napping in boxes', editors: ['Smith, J.', 'Roe, B.'], journal: 'Handbook of rest (2nd ed.)', pages: '101-120', publisher: 'Acme Press' },
  { kind: 'whole', authors: ['Acme Institute of Feline Health'], year: '2024, May 1', title: 'World nap report', publisher: 'Acme News', url: `https://acme.example/reports/2024/${'long-name-of-a-page-'.repeat(8)}` },
  { authors: ['Poe, C.'], year: '', title: 'An entry from before, without a journal' },
  { authors: [], rawText: 'Hissington, P. (2020). The attention theft model: Why your cat does not care about your deadline. Annual Review of Catology, 7, 201–218. https://doi.org/10.1037/abc0000123' },
  { authors: [], rawText: 'Whisker T, Paw B. Naps before noon. Feline Lett. 2018;14(3):88-91.' },
].map((reference, i) => ({ id: `reference${i}`, ...reference }));
const references = (assets) => ({
  references: REFERENCES,
  blocks: [...topOf(assets, 480), ...[[10, 220], [240, 120], [370, 100]].map(([x, w], i) => block(`references${i}`, 'references', { x, y: 95, w, h: 200 }, ''))],
});

/** A photo with the note that a phone writes into it: how its dots have to be turned to stand upright. */
const withNote = (photo, turn) => {
  const bytes = Buffer.from(photo.split(',')[1], 'base64');
  const note = Buffer.concat([Buffer.from('Exif\0\0MM\0*\0\0\0\x08\0\x01\x01\x12\0\x03\0\0\0\x01\0', 'latin1'), Buffer.from([turn, 0, 0, 0, 0, 0, 0])]);
  return `data:image/jpeg;base64,${Buffer.concat([bytes.subarray(0, 2), Buffer.from([0xff, 0xe1, 0, note.length + 2]), note, bytes.subarray(2)]).toString('base64')}`;
};
const drawing = (size, inside) => `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" ${size}>${inside}</svg>`).toString('base64')}`;
/** 6.4 by 4.8 inches of a screen, as matplotlib saves a figure. */
const PLOT = drawing('width="460.8pt" height="345.6pt" viewBox="0 0 460 345"', '<path d="M60 20V300H440" fill="none" stroke="#222" stroke-width="2"/><path d="M80 280L200 230 300 120 420 60" fill="none" stroke="#1a80bb" stroke-width="4"/><circle cx="80" cy="280" r="14" fill="#a00000"/>');
const LOGO = drawing('width="200" height="60"', '<rect width="200" height="60" fill="#7a1f3d"/><rect x="12" y="12" width="60" height="36" fill="#ffd54f"/>');
const PANEL = drawing('width="100" height="100"', '<rect width="100" height="100" fill="#1f6f6f"/><rect width="50" height="50" fill="#7a1f3d"/>');
/** Four colors in another order than from any other side. */
const AVIF = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAE1pUHJhdmlmbWlhZm1pZjEAAAEhbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAkZGluZgAAABxkcmVmAAAAAAAAAAEAAAAMdXJsIAAAAAEAAAAOcGl0bQAAAAAAAQAAACNpaW5mAAAAAAABAAAAFWluZmUCAAAAAAEAAGF2MDEAAAAAgWlwcnAAAABgaXBjbwAAABNjb2xybmNseAACAAIABoAAAAAMY2xsaQDLAEAAAAAUaXNwZQAAAAAAAAGQAAABLAAAAAlpcm90AAAAABBwaXhpAAAAAAMICAgAAAAMYXYxQ4EADAAAAAAZaXBtYQAAAAAAAAABAAEGgQIDBYaEAAAAHmlsb2MAAAAARAAAAQABAAAAAQAAAVEAAADpAAAAAW1kYXQAAAAAAAAA+RIACg4AAAAERj5Wf/wIEBA0IDLUARABhIACCCCItFVVk8YJVKAuN7WvowUe1bWnsoB/JsVZoCSk0+90XDOosEVFkEbBiksdYaddqdyDFNHbkgUVzmSmwe6Do9Q8TRD+flzWqPDHnJ95yIHQXLiB9rLyc69va++G/wHbC+FbPfkifV606Yy99QRJsGysT2AC4xgbTdqryQ98sF6eQepBfaFasMKm3nMwjkc6vD4EnYNihwnPccWMmxRu/q67V1wOg/41GdIMmIr6Wqn79k/pCCJSliXKj6hGtKyNLHwC6FuvsPFofVl2yFiA';

/** Photos that lie on their side in their file, drawings, pictures that PowerPoint does not know, and a table on a picture. */
const pictures = (assets) => {
  const picture = (id, imageSrc, more) => (at) => block(id, 'image', { ...at, h: 70 }, '', { imageSrc, ...more });
  const table = { tableData: { rows: 3, cols: 2, cells: ['Group', 'Naps', 'Cats', '42', 'Dogs', '17'], colWidths: null, borderPreset: 'apa' } };
  return {
    blocks: [...topOf(assets, 480), ...inColumns(480, 90, [
      picture('photo', withNote(assets.photo, 6), { w: 45, caption: 'A photo from a phone.', captionPosition: 'bottom' }),
      picture('photo-filling', withNote(assets.photo, 7), { imageFit: 'fill' }),
      picture('photo-turned', withNote(assets.photo, 3), { rotation: 180, captionPosition: 'none' }),
      picture('plot', PLOT, { caption: 'A drawing.', captionPosition: 'top' }),
      picture('webp', assets.webp),
      picture('avif', AVIF),
      picture('panel', PANEL, { imageFit: 'fill' }),
      (at) => block('logo', 'logo', { ...at, h: 40 }, '', { imageSrc: LOGO }),
      ({ x, y }) => block('on-the-panel', 'table', { x: x - 300, y: y + 10, w: 120, h: 40 }, '', table),
    ])],
  };
};

const LANDSCAPE = { w: 48, h: 36 };
const UPRIGHT = { w: 36, h: 48 };

export const TEXT_POSTERS = [
  { id: 'texts-headings-upright', ...headings('bottom', 'left')(UPRIGHT) },
  { id: 'texts-headings-small', ...headings('left', 'left')({ w: 24, h: 36 }) },
  { id: 'texts-headings-boxed', ...headings('box', 'left', true)(UPRIGHT) },
  { id: 'texts-headings-centered', ...headings('none', 'center')(UPRIGHT) },
  { id: 'texts-lists', size: LANDSCAPE, build: lists(28, 90) },
  { id: 'texts-lists-large', size: LANDSCAPE, build: lists(40, 80) },
  { id: 'texts-lists-in-lists', size: LANDSCAPE, build: listsInLists(28) },
  { id: 'texts-beside-figures', size: LANDSCAPE, build: besideFigures },
  { id: 'texts-references', size: LANDSCAPE, build: references },
  { id: 'texts-turned', size: LANDSCAPE, build: turned('thick') },
  { id: 'texts-turned-bar', size: LANDSCAPE, build: turned('left') },
  { id: 'texts-turned-lists', size: LANDSCAPE, build: turnedLists },
  { id: 'texts-on-colors', size: LANDSCAPE, build: onColors },
  { id: 'texts-styles-with-colors', size: LANDSCAPE, build: markedStyles('left', false) },
  { id: 'texts-styles-with-colors-boxed', size: LANDSCAPE, build: markedStyles('box', true, [{ id: 'waiting', name: '', affiliationIds: ['i0'], isCorresponding: false, equalContrib: false }]) },
  { id: 'texts-over-the-edge', size: LANDSCAPE, build: overTheEdge },
  { id: 'pictures', size: LANDSCAPE, build: pictures },
];
