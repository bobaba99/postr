/**
 * Puts the shapes of a look behind everything on the poster's slide. The
 * library that writes the file has no groups and no curves with holes, so they
 * go into the finished file. Its paragraphs are tidied on the way.
 */
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';

const SLIDE = 'ppt/slides/slide1.xml';
/** Ends the properties of the slide itself; its first object comes next. */
const BEFORE_FIRST_OBJECT = '</p:grpSpPr>';

/** The library writes the settings of a paragraph before each of its runs. The format has them once, at the start. */
const settingsOnce = (paragraph: string): string =>
  paragraph.replace(/<a:pPr.*?<\/a:pPr>/gs, (settings, at: number) => (at === paragraph.indexOf('<a:pPr') ? settings : ''));

/**
 * A tab stop tells where the words of a paragraph begin: the library itself sets words in only as far as the mark of a
 * list needs. In the first line of a numbered heading a tab comes after the number, and there the stop stays.
 */
function setIn(paragraph: string): string {
  const at = /<a:tab pos="(\d+)"/.exec(paragraph)?.[1];
  if (!at) return paragraph;
  const hasTab = paragraph.includes('\t');
  const placed = paragraph
    .replace(' indent="0" marL="0"', ` indent="${hasTab ? -at : 0}" marL="${at}"`)
    .replace(/ marL="\d+" indent="-/, ` marL="${at}" indent="-`);
  return hasTab ? placed : placed.replace(/<a:tabLst>.*?<\/a:tabLst>/, '');
}

/** It gives a line break inside a paragraph no size, and an empty line gets the height of PowerPoint's own letters. */
const withBreakSize = (paragraph: string): string => {
  const size = /<a:rPr[^>]* sz="(\d+)"/.exec(paragraph)?.[1];
  return size ? paragraph.replaceAll('<a:br/>', `<a:br><a:rPr lang="en-US" sz="${size}"/></a:br>`) : paragraph;
};

/**
 * And it begins every item of a numbered list at 1, which LibreOffice takes at its word, and lowers the 2 of H₂O by two
 * fifths of a letter, which pushes the next line down. The sheet lowers it by a fifth.
 */
const tidied = (slide: string): string => slide
  .replace(/<a:p>.*?<\/a:p>/gs, (paragraph) => withBreakSize(setIn(settingsOnce(paragraph))))
  .replaceAll(' startAt="1"/>', '/>')
  .replaceAll(' baseline="-40000"', ' baseline="-20000"');

/**
 * Characters that no XML may have, such as the soft line break of a text copied from PowerPoint. The library writes them
 * as they come, and a file with one cannot be opened. A plain poster's file still has them
 * (docs/bugs/2026-12-25-soft-line-break-breaks-the-powerpoint-file.md).
 */
const NOT_IN_XML = /[\0-\x08\v\f\x0e-\x1f\ufffe\uffff]/g;
const readable = (part: Uint8Array): Uint8Array => strToU8(strFromU8(part).replace(NOT_IN_XML, ''));

/** Throws when the file looks different than expected: a file that somebody paid for never lacks its look silently. */
export function withLook(file: Uint8Array, objects: string): Uint8Array {
  const entries = Object.entries(unzipSync(file)).filter(([name]) => !name.endsWith('/'))
    .map(([name, part]): [string, Uint8Array] => [name, name.endsWith('.xml') ? readable(part) : part]);
  const slide = entries.find(([name]) => name === SLIDE)?.[1];
  const xml = slide ? tidied(strFromU8(slide)) : '';
  const at = xml.indexOf(BEFORE_FIRST_OBJECT);
  if (at < 0) throw new Error('[pptx] the slide has no place for the look');
  const place = at + BEFORE_FIRST_OBJECT.length;
  const dressed = strToU8(xml.slice(0, place) + objects + xml.slice(place));
  // stored without compressing: the theme's colors go in next, and that step compresses everything
  return zipSync({ ...Object.fromEntries(entries), [SLIDE]: dressed }, { level: 0 });
}
