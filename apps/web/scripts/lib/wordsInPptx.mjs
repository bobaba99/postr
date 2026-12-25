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

function styleOf(settings, inside, themeFont, units) {
  const colorIn = (tag) => new RegExp(`<a:${tag}><a:srgbClr val="(\\w+)"`).exec(inside)?.[1] ?? null;
  return {
    color: colorIn('solidFill'), highlight: colorIn('highlight'),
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

/** Every word of the slide with its styles. The runs of a line are read as one text; a list item starts with its mark. */
export function wordsWritten(pptx, isHalf) {
  const file = unzipSync(fs.readFileSync(pptx));
  const themeFont = /<a:minorFont><a:latin typeface="([^"]+)"/.exec(strFromU8(file['ppt/theme/theme1.xml']))?.[1];
  const units = unitsPerPoint(isHalf);
  let markOf = markCounter();
  return [...strFromU8(file['ppt/slides/slide1.xml']).matchAll(/<[ap]:txBody>|<a:p>.*?<\/a:p>/gs)].flatMap(([paragraph]) => {
    if (paragraph.endsWith(':txBody>')) { markOf = markCounter(); return []; }
    if (paragraph.includes(SIZE_HINT)) return [];
    const mark = markOf(/<a:pPr.*?<\/a:pPr>/s.exec(paragraph)?.[0] ?? '');
    const words = mark ? [{ text: mark, isMark: true, styles: [] }] : [];
    let open = null;
    for (const [run, settings, inside, text] of paragraph.matchAll(/<a:br>|<a:r>.*?<a:rPr(.*?)>(.*?)<\/a:rPr><a:t>(.*?)<\/a:t>/gs)) {
      if (run === '<a:br>') { open = null; continue; }
      const style = styleOf(settings, inside, themeFont, units);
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

/** Whether `next` goes on where `word` ends, as the 2 in H2O. */
function goesOn(word, next) {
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
