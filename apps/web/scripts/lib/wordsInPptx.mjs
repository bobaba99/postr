/**
 * Every word of a PowerPoint file, for scripts/glow-up-pptx-words.mjs: what its
 * letters look like, read from the file, and where LibreOffice draws it, read
 * from the PDF it makes. Both in the order of the objects on the slide.
 */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import { promisify } from 'node:util';
import { strFromU8, unzipSync } from 'fflate';

const run = promisify(execFile);
/** A poster unit is a tenth of an inch. PowerPoint gets a poster over 56 inches at half its size. */
const unitsPerPoint = (isHalf) => (10 / 72) * (isHalf ? 2 : 1);

const plainText = (text) => text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&amp;/g, '&');

/** `below`: the color behind the shape or the cell that these letters stand in. */
function styleOf(settings, inside, below, themeFont, units) {
  const colorIn = (tag) => new RegExp(`<a:${tag}><a:srgbClr val="(\\w+)"`).exec(inside)?.[1] ?? null;
  return {
    color: colorIn('solidFill'), behind: colorIn('highlight') ?? below,
    opacity: Number(/<a:alpha val="(\d+)"/.exec(inside)?.[1] ?? 100_000) / 100_000,
    isBold: / b="1"/.test(settings), isSlanted: / i="1"/.test(settings), isUnderlined: / u="sng"/.test(settings), isStruck: / strike="sngStrike"/.test(settings),
    size: / baseline="/.test(settings) ? null : (Number(/ sz="(\d+)"/.exec(settings)[1]) / 100) * units, // PowerPoint makes a raised letter smaller by itself
    hasOwnFont: (/<a:latin typeface="([^"+]+)"/.exec(inside)?.[1] ?? themeFont) !== themeFont,
  };
}

/** Beside a slide at half size, the file says how to print it. */
const SIZE_HINT = '<a:t>⚠ This poster is ';

/**
 * The mark beside a paragraph, or null. Numbers are counted as the file format says: for each level by itself, on after
 * deeper paragraphs, and from the start again after any other one.
 */
function markCounter() {
  let counts = [];
  return (settings) => {
    const level = Number(/ lvl="(\d+)"/.exec(settings)?.[1] ?? 0);
    const isNumbered = settings.includes('<a:buAutoNum');
    const first = Number(/ startAt="(\d+)"/.exec(settings)?.[1] ?? 1);
    counts = [...Array.from({ length: level }, (_, i) => counts[i]), isNumbered ? (counts[level] ?? first - 1) + 1 : undefined];
    const code = /<a:buChar char="&#x(\w+);"/.exec(settings)?.[1];
    return isNumbered ? `${counts[level]}.` : code ? String.fromCodePoint(parseInt(code, 16)) : null;
  };
}

const FILL = /<a:solidFill><a:srgbClr val="(\w+)"(?:>\s*<a:alpha val="(\d+)")?/;
const channels = (hex) => [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16));

/** The color of a shape or a cell on the paper: its fill, which the lines around it are not. */
function fillOf(part, paper) {
  const settings = /<p:spPr.*?<\/p:spPr>|<a:tcPr.*?<\/a:tcPr>/s.exec(part)?.[0] ?? '';
  const [, color, alpha = 100_000] = FILL.exec(settings.replace(/<a:ln.*?<\/a:ln\w?>/gs, '')) ?? [];
  if (!color) return paper;
  return channels(paper).map((below, i) => Math.round(below + ((channels(color)[i] - below) * alpha) / 100_000).toString(16).padStart(2, '0')).join('').toUpperCase();
}

/** Every word of the slide with its styles. The runs of a line are read as one text; a list item starts with its mark. */
export function wordsWritten(pptx, isHalf) {
  const file = unzipSync(fs.readFileSync(pptx));
  const themeFont = /<a:minorFont><a:latin typeface="([^"]+)"/.exec(strFromU8(file['ppt/theme/theme1.xml']))?.[1];
  const slide = strFromU8(file['ppt/slides/slide1.xml']);
  const paper = FILL.exec(/<p:bg>.*?<\/p:bg>/s.exec(slide)?.[0] ?? '')?.[1] ?? 'FFFFFF';
  const units = unitsPerPoint(isHalf);
  return [...slide.matchAll(/<p:sp>.*?<\/p:sp>|<a:tc[ >].*?<\/a:tc>/gs)].flatMap(([part]) => wordsIn(part, fillOf(part, paper), themeFont, units));
}

/** The words of one shape or one cell. */
function wordsIn(part, below, themeFont, units) {
  const markOf = markCounter();
  return [...part.matchAll(/<a:p>.*?<\/a:p>/gs)].flatMap(([paragraph]) => {
    if (paragraph.includes(SIZE_HINT)) return [];
    const mark = markOf(/<a:pPr.*?<\/a:pPr>/s.exec(paragraph)?.[0] ?? '');
    const words = mark ? [{ text: mark, isMark: true, styles: [] }] : [];
    let open = null;
    for (const [run, settings, inside, text] of paragraph.matchAll(/<a:br>|<a:r>.*?<a:rPr(.*?)>(.*?)<\/a:rPr><a:t>(.*?)<\/a:t>/gs)) {
      if (run === '<a:br>') { open = null; continue; }
      const style = styleOf(settings, inside, below, themeFont, units);
      for (const [part] of plainText(text).matchAll(/\s+|\S+/g)) {
        if (/\s/.test(part)) { open = null; continue; }
        if (!open) words.push((open = { text: '', styles: [] }));
        open.text += part;
        open.styles.push({ letters: part.length, ...style });
      }
    }
    return words;
  });
}

/** A word that runs up or down the sheet. The next line of a turned text begins beside it. */
const isStanding = ({ text, w, h }) => text.length > 2 && h > w;

/** Whether `next` goes on where `word` ends, as the 2 in H2O. */
function goesOn(word, next) {
  if (isStanding(word) || isStanding(next)) return false;
  const tall = Math.min(word.h, next.h);
  const down = Math.min(word.y + word.h, next.y + next.h) - Math.max(word.y, next.y);
  return Math.abs(next.x - (word.x + word.w)) < 0.1 * tall && down > 0.3 * tall;
}

const together = (a, b) => {
  const { y, h } = a.h >= b.h ? a : b;
  return { text: a.text + b.text, x: a.x, y, w: b.x + b.w - a.x, h };
};

/** Every word that LibreOffice drew, with its place in poster units. */
export async function wordsDrawn(pdf, isHalf) {
  const { stdout } = await run('pdftotext', ['-raw', '-bbox', pdf, '-'], { maxBuffer: 1e8 });
  const units = unitsPerPoint(isHalf);
  return [...stdout.matchAll(/<word xMin="([\d.-]+)" yMin="([\d.-]+)" xMax="([\d.-]+)" yMax="([\d.-]+)">(.*?)<\/word>/g)].reduce((words, [, left, top, right, bottom, text]) => {
    const word = { text: plainText(text), x: left * units, y: top * units, w: (right - left) * units, h: (bottom - top) * units };
    const last = words.at(-1);
    if (last && goesOn(last, word)) words[words.length - 1] = together(last, word);
    else words.push(word);
    return words;
  }, []);
}
