/**
 * Goes over the PowerPoint file once the library has written it, for what the library cannot do, or does in another way
 * than the file format or the sheet: how paragraphs are set, characters that no file may hold, the poster's colors in
 * PowerPoint's color menus, and the shapes of a Glow up, which need groups and curves with holes.
 */
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { applyThemeColors, type MasterPalette } from './masters';

const SLIDE = 'ppt/slides/slide1.xml';
const THEME = 'ppt/theme/theme1.xml';

/** The library writes the settings of a paragraph before each of its runs. The format has them once, at the start. */
const settingsOnce = (paragraph: string): string =>
  paragraph.replace(/<a:pPr.*?<\/a:pPr>/gs, (settings, at: number) => (at === paragraph.indexOf('<a:pPr') ? settings : ''));

/**
 * A tab stop tells where the words of a paragraph begin: the library itself sets words in only as far as the mark of a
 * list needs. In the first line of a numbered heading a tab comes after the number, and there the stop stays. A stop at
 * the right says that the first line stays at the edge, as in a reference.
 */
function setIn(paragraph: string): string {
  const [, at, side] = /<a:tab pos="(\d+)" algn="(\w+)"/.exec(paragraph) ?? [];
  if (!at) return paragraph;
  const isNumbered = /^[^\t]*<a:t>\d+\.\t<\/a:t>/.test(paragraph);
  const placed = paragraph
    .replace(' indent="0" marL="0"', ` indent="${isNumbered || side === 'r' ? -at : 0}" marL="${at}"`)
    .replace(/ marL="\d+" indent="-/, ` marL="${at}" indent="-`);
  return isNumbered ? placed : placed.replace(/<a:tabLst>.*?<\/a:tabLst>/, '');
}

/** It gives a line break inside a paragraph no size, and an empty line gets the height of PowerPoint's own letters. */
const withBreakSize = (paragraph: string): string => {
  const size = /<a:rPr[^>]* sz="(\d+)"/.exec(paragraph)?.[1];
  return size ? paragraph.replaceAll('<a:br/>', `<a:br><a:rPr lang="en-US" sz="${size}"/></a:br>`) : paragraph;
};

const UNITS_PER_INCH = 914_400;
/** It turns the place of a table beyond the left or the upper edge into units of the file three times over. Once is right. */
const withTablesInPlace = (slide: string): string =>
  slide.replace(/<p:xfrm><a:off x="(.*?)" y="(.*?)"/g, (_all, x: string, y: string) => {
    const [left, top] = [x, y].map(Number).map((side) => (side < 0 ? Math.round(side / UNITS_PER_INCH ** 2) : side));
    return `<p:xfrm><a:off x="${left}" y="${top}"`;
  });

/** It counts the tables by themselves, so that a table has the number of another object. The slide itself is the first. */
function numbered(slide: string): string {
  let number = 0;
  return slide.replace(/<p:cNvPr id="\d+"/g, () => `<p:cNvPr id="${(number += 1)}"`);
}

/**
 * And it begins every item of a numbered list at 1, which LibreOffice takes at its word, and lowers the 2 of H₂O by two
 * fifths of a letter, which pushes the next line down. The sheet lowers it by a fifth.
 */
const tidied = (slide: string): string => numbered(withTablesInPlace(slide))
  .replace(/<a:p>.*?<\/a:p>/gs, (paragraph) => withBreakSize(setIn(settingsOnce(paragraph))))
  .replaceAll(' startAt="1"/>', '/>')
  .replaceAll(' baseline="-40000"', ' baseline="-20000"');

/** Ends the properties of the slide itself; its first object comes next. */
const BEFORE_FIRST_OBJECT = '</p:grpSpPr>';

/** Puts the look behind everything. Throws when the slide looks different than expected: a file that somebody paid for never lacks its look silently. */
function withLook(slide: string, look: string): string {
  if (!look) return slide;
  const at = slide.indexOf(BEFORE_FIRST_OBJECT);
  if (at < 0) throw new Error('[pptx] the slide has no place for the look');
  const place = at + BEFORE_FIRST_OBJECT.length;
  return slide.slice(0, place) + look + slide.slice(place);
}

/**
 * Characters that no XML may have, such as the soft line break of a text copied from PowerPoint. The library writes them
 * as they come, and a file with one cannot be opened (docs/bugs/2026-12-25-soft-line-break-breaks-the-powerpoint-file.md).
 */
const NOT_IN_XML = /[\0-\x08\v\f\x0e-\x1f\ufffe\uffff]/g;

/** `look`: its objects on the slide, the bottom one first; '' for a plain poster. */
export function finishFile(file: Uint8Array, palette: MasterPalette, look = ''): Uint8Array {
  const finish = (name: string, part: string): string => {
    if (name === SLIDE) return withLook(tidied(part), look);
    return name === THEME ? applyThemeColors(part, palette) : part;
  };
  const parts = Object.entries(unzipSync(file))
    .filter(([name]) => !name.endsWith('/')) // folders, which would come back as empty files
    .map(([name, part]) => [name, name.endsWith('.xml') ? strToU8(finish(name, strFromU8(part).replace(NOT_IN_XML, ''))) : part] as const);
  return zipSync(Object.fromEntries(parts));
}
