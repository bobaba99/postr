#!/usr/bin/env node
/**
 * glow-up-pptx-words.mjs — the words of a poster with a look (Glow up) stand in
 * its PowerPoint file where the poster has them
 * (docs/features/2026-12-24-glow-up-in-powerpoint.md). Every poster is opened in
 * the editor, dressed and exported with its buttons; LibreOffice draws the file,
 * and every word of the drawing is compared with the same word on the sheet. What
 * a word looks like is read from the file itself. Pictures are compared as pixels.
 * The pieces of a look are compared by scripts/glow-up-pptx-check.mjs.
 *
 * CLAIMS (a part is a block, or the caption, the note or the body of a figure)
 *   LOST   a word of the sheet, or the mark of a list item, is not in the file, or the file has one that the sheet lacks
 *   PLACE  a word begins more than 2 units (1/5 inch) beside, above or below its place
 *   OVER   words of two parts lie on each other, and on the sheet the two parts lie apart
 *   STYLE  letters have another color, weight, slant, size, line or color behind them than on the sheet, or a font of their own
 *   MARK   on a plain poster, the mark of a list item begins more than 2 units beside its place, or is not drawn
 *   PICTURE  in more than a twentieth of an uploaded picture, the file has nothing of the sheet's color there: it lies on its side, is
 *          missing, or something covers it; or a drawing has fewer than 300 dots an inch, or another picture fewer than it came with
 * It also lists WRAP: a part whose lines break one word apart, where a line is full to within half a percent of its
 * room, or would be with one more word. Two programs measure letters that differently, so this is no fault.
 *
 * CONTROLS (exit 2 if one fails)
 *   K-match   at least 85 % of a poster's words are found again in the file
 *   K-font    both sides draw letters of the same width: the same words are as wide, within 3 %
 *   K-notice  with the sheet's words moved by 5 units, every word in its place counts as moved
 *   K-mark    on a plain poster, four of five marks have ink on the sheet, where a caption cuts its own off
 *   K-picture every picture of the sheet beside itself upside down counts as another one
 *
 * BLIND SPOTS: PowerPoint breaks and spaces lines in its own way; words in a
 * chart are part of its picture; a block that is turned by anything but a
 * quarter is left out; so are how large and how high the mark of a list item is,
 * and marks in a turned text. LibreOffice gives every item of a list that begins at 5 the number 5, so the drawing is
 * searched for that, and the file for the right numbers. In the file, a centered
 * heading has its number beside its words and every line in the middle,
 * which was decided, so it is compared up and down only. A word wider than its
 * column sticks out on the sheet and is broken in the file. STYLE leaves out the
 * colors of a block past the edge of the sheet, which the editor writes in white
 * as a warning. Words past the edge are read in the file alone, since no drawing
 * shows them.
 *
 * RUN (from apps/web): node scripts/glow-up-pptx-words.mjs [poster ...] [--looks Day,Night]
 *   [--off "Heading lines"] [--font Arial] [--plain] [--out folder] [--again]
 *   --plain exports the posters without a look. --again compares the files that an earlier run left in --out.
 *   A poster can carry its size and its look: welcome@72x48:Night. PowerPoint takes a poster over 56 inches at half its size.
 *   Needs soffice (LibreOffice), pdftotext and pdftoppm (Poppler) and the font, or one that is as wide, on this computer.
 * EXIT 0 no claim observed · 1 a claim observed · 2 a control failed or an error.
 */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { openEditor, startHarness } from './lib/editorHarness.mjs';
import { STUDIES } from './lib/glowUpPosters.mjs';
import { pagesAtOnce, settled } from './lib/glowUpRead.mjs';
import { PANEL, glowUp } from './lib/glowUpTab.mjs';
import { downloadPptx } from './lib/keepWorkKit.mjs';
import { bothSides, inkBegins, lostDots, picturesOnSheet, shareApart } from './lib/picturesInPptx.mjs';
import { POSTERS, prepAssets } from './lib/printPathPosters.mjs';
import { TEXT_POSTERS } from './lib/textPosters.mjs';
import { wordsDrawn, wordsWritten } from './lib/wordsInPptx.mjs';
import { wordsOnSheet } from './lib/wordsOnSheet.mjs';

const run = promisify(execFile);
const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OPTIONS = ['--looks', '--off', '--font', '--out'];
const args = process.argv.slice(2);
const valueOf = (name, usual) => (args.includes(name) ? args[args.indexOf(name) + 1] : usual);
const isPlain = args.includes('--plain');
const looks = valueOf('--looks', 'Day').split(',');
const off = valueOf('--off', '').split(',').filter(Boolean);
const font = valueOf('--font', 'Arial');
const named = args.filter((arg, i) => !arg.startsWith('--') && !OPTIONS.includes(args[i - 1]));
const OUT = path.resolve(valueOf('--out', fs.mkdtempSync(path.join(tmpdir(), 'glow-up-words-'))));

const FAR = 2; // poster units, tenths of an inch
const NEARLY = 0.005; // of a line's room
const OTHER_PICTURE = 0.05; // of its points
const CLAIMS = ['LOST', 'PLACE', 'OVER', 'STYLE', 'MARK', 'PICTURE'];

const withTitle = (poster, title) => ({
  ...poster,
  id: `${poster.id}-long-title`,
  build: (assets, plain) => {
    const doc = poster.build(assets, plain);
    return { ...doc, blocks: doc.blocks.map((block) => (block.type === 'title' ? { ...block, content: title } : block)) };
  },
});
const LONG_TITLE = 'Sleeping close to a warm keyboard and the speed of typing in forty-eight indoor cats: a year of observations in twelve homes, two libraries and one very patient laboratory in Acme State';
const studyCats = STUDIES.find(({ id }) => id === 'study-cats');
const ALL = [...STUDIES, ...POSTERS, withTitle(studyCats, LONG_TITLE), ...TEXT_POSTERS];
/** A template has the editor's prompts, which no file carries. */
const HAS_WORDS = ({ id }) => !id.startsWith('tpl-');
const ON_A_LARGE_SHEET = ['welcome@72x48', 'user-tables@72x48', 'study-boxed-headings@72x48', 'study-side-line-headings@72x48', 'texts-lists@72x48'];

/**
 * Pairs the same words of both sides, in their order: the longest common run
 * through the two lists. A word of one side can be two of the other, where a
 * line ends inside it ("well-" and "known"), and a long link many of the file.
 * Gives the rest of both sides too.
 */
function pairUp(sheet, file) {
  const same = (i, j) => sheet[i].text === file[j].text;
  const cutOnSheet = (i, j) => i + 1 < sheet.length && sheet[i].text + sheet[i + 1].text === file[j].text;
  /** How many words of the file make this one of the sheet, 0 for none. */
  const cutInFile = (i, j) => {
    for (let [text, n] = ['', 0]; j + n < file.length; n += 1) {
      text += file[j + n].text;
      if (text === sheet[i].text) return n + 1;
      if (!sheet[i].text.startsWith(text)) return 0;
    }
    return 0;
  };
  const longest = Array.from({ length: sheet.length + 2 }, () => new Uint16Array(file.length + 2));
  for (let i = sheet.length - 1; i >= 0; i -= 1) {
    for (let j = file.length - 1; j >= 0; j -= 1) {
      if (same(i, j)) longest[i][j] = longest[i + 1][j + 1] + 1;
      else if (cutOnSheet(i, j)) longest[i][j] = longest[i + 2][j + 1] + 1;
      else if (cutInFile(i, j)) longest[i][j] = longest[i + 1][j + cutInFile(i, j)] + 1;
      else longest[i][j] = Math.max(longest[i + 1][j], longest[i][j + 1]);
    }
  }
  const [pairs, lost, added] = [[], [], []];
  let [i, j] = [0, 0];
  while (i < sheet.length && j < file.length) {
    const steps = same(i, j) ? [1, 1] : cutOnSheet(i, j) ? [2, 1] : cutInFile(i, j) ? [1, cutInFile(i, j)] : null;
    if (steps) {
      pairs.push({ sheet: sheet[i], file: file[j] });
      [i, j] = [i + steps[0], j + steps[1]];
    } else if (longest[i + 1][j] >= longest[i][j + 1]) lost.push(sheet[i++]);
    else added.push(file[j++]);
  }
  return { pairs, lost: [...lost, ...sheet.slice(i)], added: [...added, ...file.slice(j)] };
}

const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;
const byPart = (pairs) => Map.groupBy(pairs, ({ sheet }) => sheet.part);

/** Where the first letter of a word begins, in the middle of the line, for words that run right, down, left or up. */
const beginOf = ({ x, y, w, h }, turn) => ({ 0: [x, y + h / 2], 90: [x + w / 2, y], 180: [x + w, y + h / 2], 270: [x + w / 2, y + h] })[turn];

/** How far each word stands from its place on the sheet. */
const withDistance = (pair) => {
  const [[x, y], [fileX, fileY]] = [pair.sheet, pair.file].map((word) => beginOf(word, pair.sheet.turn));
  return { ...pair, right: pair.sheet.isCentered ? 0 : fileX - x, down: fileY - y };
};
const distance = ({ right, down }) => Math.max(Math.abs(right), Math.abs(down));

/** Whether the first word of a part that is not in its place stands where the sheet all but breaks the line, too. */
function breaksNearby({ sheet: first, down }, words) {
  if (first.turn) return false;
  const middle = ({ y, h }) => y + h / 2;
  const lineAt = (y) => words.filter((word) => Math.abs(middle(word) - y) < FAR);
  const widthOf = (line) => Math.max(...line.map(({ x, w }) => x + w)) - Math.min(...line.map(({ x }) => x));
  const isFull = (width) => Math.abs(first.room - width) < NEARLY * first.room;
  if (down > FAR) return isFull(widthOf(lineAt(middle(first))));
  const above = words.map(middle).filter((y) => y < middle(first) - FAR);
  const space = first.styles[0].size / 4;
  return down < -FAR && above.length > 0 && isFull(widthOf(lineAt(Math.max(...above))) + space + first.w);
}

/** The parts with words that are not in their place, each with the farthest, and whether that is only another break of a full line. */
function movedIn(pairs) {
  const wordsOf = byPart(pairs);
  return [...byPart(pairs.filter((pair) => distance(pair) > FAR))].map(([part, moved]) => {
    const { sheet, right, down } = moved.reduce((a, b) => (distance(b) > distance(a) ? b : a));
    return {
      isWrap: breaksNearby(moved[0], wordsOf.get(part).map((pair) => pair.sheet)),
      line: `${part}: ${moved.length} words, "${sheet.text}" stands ${right.toFixed(1)} right, ${down.toFixed(1)} down of its place`,
    };
  });
}

/** The two sides round a see-through color in their own ways. */
const isOtherColor = (a, b) => [0, 2, 4].some((at) => Math.abs(parseInt(a.slice(at, at + 2), 16) - parseInt(b.slice(at, at + 2), 16)) > 2);

/** What is different between two styles of the same letters, as "slant" or "color 1A1A26 to 6B7280". */
function differences(part, sheet, file) {
  return [
    sheet.color && sheet.color !== file.color && `color ${sheet.color} to ${file.color}`,
    Math.abs(sheet.opacity - file.opacity) > 0.02 && `opacity ${sheet.opacity} to ${file.opacity}`,
    sheet.isBold !== file.isBold && 'weight',
    sheet.isSlanted !== file.isSlanted && 'slant',
    sheet.isUnderlined !== file.isUnderlined && 'underline',
    sheet.isStruck !== file.isStruck && 'strike',
    sheet.behind && isOtherColor(sheet.behind, file.behind) && `behind ${sheet.behind} to ${file.behind}`,
    sheet.hasOwnFont !== file.hasOwnFont && 'font',
    file.size && Math.abs(file.size / sheet.size - 1) > 0.02 && `size ${sheet.size} to ${file.size.toFixed(2)}`,
  ].filter(Boolean);
}

const letterStyles = ({ styles }) => styles.flatMap(({ letters, ...style }) => Array(letters).fill(style));

/** The words of each part that look different, the first one with what is different. */
function restyled(pairs) {
  const changed = pairs.map(({ sheet, file }) => {
    const [own, other] = [sheet, file].map(letterStyles);
    return { part: sheet.part, text: sheet.text, how: [...new Set(own.flatMap((style, i) => (other[i] ? differences(sheet.part, style, other[i]) : [])))] };
  }).filter(({ how }) => how.length);
  return [...Map.groupBy(changed, ({ part }) => part)].map(([part, words]) => `${part}: ${words.length} words, first "${words[0].text}": ${words[0].how.join(', ')}`);
}

/** The letters of a word: its box is taller than they are. */
const lettersOf = ({ x, y, w, h }, turn) => (turn % 180 ? { left: x + w * 0.3, right: x + w * 0.7, top: y, bottom: y + h } : { left: x, right: x + w, top: y + h * 0.3, bottom: y + h * 0.7 });
const lieOnEachOther = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top);

/** The rectangle around all words of a part, on the sheet. */
function areaOf(words) {
  const [left, top] = [Math.min(...words.map(({ sheet }) => sheet.x)), Math.min(...words.map(({ sheet }) => sheet.y))];
  return { left, top, right: Math.max(...words.map(({ sheet }) => sheet.x + sheet.w)), bottom: Math.max(...words.map(({ sheet }) => sheet.y + sheet.h)) };
}

const lieApart = (a, b) => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;

/** Pairs of parts whose words lie on each other in the file, each with the first two words that do. */
function overprints(pairs) {
  const parts = [...byPart(pairs)].map(([name, words]) => ({
    name, area: areaOf(words), words: words.map(({ sheet, file }) => ({ text: sheet.text, letters: lettersOf(file, sheet.turn) })),
  }));
  return parts.flatMap((one, i) => parts.slice(i + 1).flatMap((other) => {
    if (!lieApart(one.area, other.area)) return [];
    for (const word of one.words) {
      const under = other.words.find(({ letters }) => lieOnEachOther(word.letters, letters));
      if (under) return [`${one.name} and ${other.name}: "${word.text}" on "${under.text}"`];
    }
    return [];
  }));
}

/** Every list item with a mark and a word: how far the mark begins beside its place, null where only the sheet shows it, and undefined where the sheet shows none. */
function marksBeside(sheet, pairs, pictures) {
  return sheet.flatMap((mark, i) => {
    const pair = mark.isMark && !mark.turn && pairs.find(({ sheet: { at, part, isMark } }) => at === i + 1 && part === mark.part && !isMark);
    if (!pair) return [];
    const size = Math.max(...pair.sheet.styles.map((style) => style.size));
    const room = (/\d/.test(mark.drawn) ? 0.6 * mark.drawn.length * size : 0.6 * size + 7) + 2.5;
    const [own, other] = ['sheet', 'file'].map((side) => inkBegins(pictures[side], { ...pair[side], x: pair[side].x - room, w: room - 0.5 }, pictures.perUnit));
    return [{ what: `${mark.text} ${pair.sheet.text}`, part: mark.part, right: own === null ? undefined : other === null ? null : other - own }];
  });
}

async function exported(h, assets, { poster, look, name }) {
  const { context, page, state } = await openEditor(h, {
    viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, poster: poster.size, rowTitle: name,
    editDoc: (doc) => ({ ...doc, ...poster.build(assets, doc), fontFamily: font }),
  });
  await settled(page);
  if (!isPlain) {
    const panel = page.locator(PANEL);
    await glowUp(page);
    await panel.getByRole('button', { name: new RegExp(`^${look}\\b`) }).first().click();
    if (off.length) await panel.locator('[data-postr-glow-tab="pieces"]').click();
    for (const piece of off) await panel.getByRole('switch', { name: piece }).click();
  }
  await page.mouse.move(5, 895);
  await settled(page);
  // The printed sheet, as the file, has none of the editor's own prompts, such as "Add authors in sidebar".
  const withoutPrompts = await page.addStyleTag({ content: '[data-postr-editor-ui] { display: none !important }' });
  const sheet = { words: await page.evaluate(wordsOnSheet), pictures: await page.evaluate(picturesOnSheet) };
  fs.writeFileSync(path.join(OUT, `${name}.png`), await page.locator('#poster-canvas').screenshot());
  await withoutPrompts.evaluate((element) => element.remove());
  fs.writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify(sheet));
  const file = path.join(OUT, `${name}.pptx`);
  fs.writeFileSync(file, await downloadPptx(page));
  if (state.errors.length) throw new Error(`${name}: ${state.errors.join(' · ')}`);
  await context.close();
  return sheet;
}

/** Exports every case, a few at a time. */
async function exportAll(cases) {
  const h = await startHarness({ name: 'glow-up-pptx-words', port: Number(process.env.PORT ?? 5913) });
  const results = [];
  try {
    const helper = await h.browser.newPage();
    const assets = await prepAssets(helper, h.docBase, path.resolve(WEB, '../..'));
    await helper.close();
    const waiting = [...cases];
    await Promise.all(Array.from({ length: pagesAtOnce(4) }, async () => {
      while (waiting.length) {
        const next = waiting.shift();
        results.push({ ...next, sheet: await exported(h, assets, next) });
      }
    }));
    return results;
  } finally {
    await h.stop();
  }
}

const seen = Object.fromEntries([...CLAIMS, 'WRAP'].map((claim) => [claim, []]));
const controlFails = [];
const total = { words: 0, marks: 0, pictures: 0, farthest: 0 };

const quoted = (words) => words.slice(0, 8).map(({ text }) => `"${text}"`).join(' ');

function compare({ name, look, poster, sheet: { words: sheet, pictures }, drawn, written, shown, isHalf }) {
  const isWithin = (middle, end) => middle > 0 && middle < end;
  const onPaper = sheet.filter(({ isMark, x, y, w, h }) => isMark || (isWithin(x + w / 2, poster.size.w * 10) && isWithin(y + h / 2, poster.size.h * 10)));
  const { pairs, lost, added } = pairUp(onPaper.map((word) => ({ ...word, text: word.drawn ?? word.text, at: sheet.indexOf(word) })), drawn);
  const inText = pairUp(sheet, written);
  if (!(pairs.length / onPaper.length >= 0.85)) controlFails.push(`K-match ${name}: ${pairs.length} of ${onPaper.length} words found again`);
  const placed = pairs.filter(({ sheet: { isMark } }) => !isMark).map(withDistance);
  const wider = median(placed.filter(({ sheet: { text }, file }) => text.length > 4 && text === file.text).map(({ sheet: { turn, ...own }, file }) => (turn % 180 ? file.h / own.h : file.w / own.w)));
  if (Math.abs(wider - 1) > 0.03) controlFails.push(`K-font ${name}: the file's words are ${wider.toFixed(3)} times as wide`);
  if (placed.some((pair) => distance(pair) <= FAR && distance({ ...pair, down: pair.down + 5 }) <= FAR)) controlFails.push(`K-notice ${name}`);

  const marks = look === 'plain' ? marksBeside(sheet, pairs, shown) : [];
  const unseen = marks.filter(({ right }) => right === undefined).length;
  if (unseen > marks.length / 5) controlFails.push(`K-mark ${name}: the sheet shows ${unseen} of ${marks.length} marks nowhere`);
  for (const picture of pictures) if (shareApart(shown, picture, true) <= OTHER_PICTURE) controlFails.push(`K-picture ${name}: ${picture.name} looks the same upside down`);

  const moved = movedIn(placed);
  const claims = {
    LOST: [
      lost.length && `drawn without ${quoted(lost)}`, added.length && `drawn with ${quoted(added)} besides`,
      inText.lost.length && `written without ${quoted(inText.lost)}`, inText.added.length && `written with ${quoted(inText.added)} besides`,
    ].filter(Boolean),
    PLACE: moved.filter(({ isWrap }) => !isWrap).map(({ line }) => line),
    WRAP: moved.filter(({ isWrap }) => isWrap).map(({ line }) => line),
    OVER: overprints(placed),
    STYLE: restyled(inText.pairs),
    MARK: marks.filter(({ right }) => right === null || Math.abs(right) > FAR)
      .map(({ what, part, right }) => `${part}: the mark of "${what}" ${right === null ? 'is not drawn' : `stands ${right.toFixed(1)} right of its place`}`),
    PICTURE: pictures.flatMap((picture) => {
      const [apart, dots] = [shareApart(shown, picture), lostDots(path.join(OUT, `${name}.pptx`), picture, isHalf)];
      return [apart > OTHER_PICTURE && `${picture.name}: ${Math.round(100 * apart)} % of it looks different`, dots && `${picture.name} ${dots}`].filter(Boolean);
    }),
  };
  for (const claim of Object.keys(seen)) for (const line of claims[claim]) seen[claim].push(`${name}: ${line}`);
  total.words += pairs.length;
  total.marks += marks.length;
  total.pictures += pictures.length;
  total.farthest = Math.max(total.farthest, ...placed.map(distance));
  console.log(`${name.padEnd(38)} ${String(poster.size.w).padStart(3)} x ${poster.size.h}  ${byPart(pairs).size} parts, ${pairs.length} words: ${lost.length + added.length} lost, ${claims.PLACE.length} parts moved, ${claims.OVER.length} on each other, ${claims.STYLE.length} restyled, ${claims.MARK.length} of ${marks.length} marks and ${claims.PICTURE.length} of ${pictures.length} pictures apart${claims.WRAP.length ? `, ${claims.WRAP.length} wrapped` : ''}`);
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const asked = named.length ? named : [...ALL.filter(HAS_WORDS).map(({ id }) => id), ...ON_A_LARGE_SHEET];
  const cases = asked.flatMap((entry) => {
    const [idAndSize, own] = entry.split(':');
    const [id, size] = idAndSize.split('@');
    const found = ALL.find((each) => each.id === id);
    if (!found) throw new Error(`no poster is called ${id}`);
    const [w, h] = size?.split('x').map(Number) ?? [];
    const poster = size ? { ...found, size: { w, h } } : found;
    return (own ? [own] : isPlain ? ['plain'] : looks).map((look) => ({ poster, look, name: `${idAndSize}-${look}` }));
  });
  const results = args.includes('--again') ? cases.map((each) => ({ ...each, sheet: JSON.parse(fs.readFileSync(path.join(OUT, `${each.name}.json`), 'utf8')) })) : await exportAll(cases);
  const profile = pathToFileURL(path.join(OUT, 'libreoffice')).href;
  await run('soffice', [`-env:UserInstallation=${profile}`, '--headless', '--convert-to', 'pdf', '--outdir', OUT, ...results.map(({ name }) => path.join(OUT, `${name}.pptx`))], { maxBuffer: 1e8 });
  for (const result of cases.map(({ name }) => results.find((each) => each.name === name))) {
    const isHalf = Math.max(result.poster.size.w, result.poster.size.h) > 56;
    compare({
      ...result,
      drawn: await wordsDrawn(path.join(OUT, `${result.name}.pdf`), isHalf),
      written: wordsWritten(path.join(OUT, `${result.name}.pptx`), isHalf),
      shown: await bothSides(fs.readFileSync(path.join(OUT, `${result.name}.png`)), path.join(OUT, `${result.name}.pdf`), result.poster.size.w * 10),
      isHalf,
    });
  }
  for (const claim of Object.keys(seen)) {
    console.log(`\n${claim}: ${seen[claim].length}`);
    for (const line of seen[claim].slice(0, 12)) console.log(`  ${line}`);
  }
  console.log(`\n${results.length} files, ${total.words} words, ${total.marks} marks, ${total.pictures} pictures. The farthest stands ${total.farthest.toFixed(2)} units from its place. Files in ${OUT}`);
  if (controlFails.length) {
    console.log(`\nCONTROLS FAILED\n  ${controlFails.join('\n  ')}`);
    return 2;
  }
  return CLAIMS.some((claim) => seen[claim].length) ? 1 : 0;
}

main().then((code) => process.exit(code), (error) => {
  console.error(error);
  process.exit(2);
});
