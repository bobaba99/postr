/** Reads the poster's slide in a PowerPoint file for the tests: every object on it, the bottom one first. */
import { strFromU8, unzipSync } from 'fflate';

export interface SlideObject {
  name: string;
  /** Everything it says, without a break between two lines. */
  words: string;
  /** Left, top, width and height, as the file counts them: see `inches`. */
  place: [number, number, number, number];
  element: Element;
}

/** Inches in the unit of the file: 914,400 make one. */
export const inches = (length: number): number => Math.round(length * 914_400);

export function objectsOf(file: Uint8Array): SlideObject[] {
  const slide = strFromU8(unzipSync(file)['ppt/slides/slide1.xml']!);
  const tree = new DOMParser().parseFromString(slide, 'text/xml').getElementsByTagName('p:spTree')[0]!;
  // the first two describe the slide itself
  return [...tree.children].slice(2).map((element) => ({
    name: element.getElementsByTagName('p:cNvPr')[0]!.getAttribute('name')!,
    words: wordsIn(element),
    place: placeOf(element),
    element,
  }));
}

export const wordsIn = (element: Element): string => [...element.getElementsByTagName('a:t')].map((text) => text.textContent).join('');

function placeOf(element: Element): SlideObject['place'] {
  const frame = element.getElementsByTagName('a:xfrm')[0] ?? element.getElementsByTagName('p:xfrm')[0]!;
  const number = (tag: string, name: string) => Number(frame.getElementsByTagName(tag)[0]!.getAttribute(name));
  return [number('a:off', 'x'), number('a:off', 'y'), number('a:ext', 'cx'), number('a:ext', 'cy')];
}

/** The pieces of a Glow up on the slide. */
export const piecesOf = (objects: readonly SlideObject[]) => objects.filter(({ name }) => name.startsWith('Glow up: '));

/** The object that says this. */
export function saying(objects: readonly SlideObject[], words: string): SlideObject {
  const found = objects.find((object) => object.words.includes(words));
  if (!found) throw new Error(`nothing on the slide says "${words}"`);
  return found;
}

/** What an attribute says everywhere in an object, every answer once. */
export const settings = ({ element }: SlideObject, tag: string, attribute: string): (string | null)[] => [
  ...new Set([...element.getElementsByTagName(tag)].map((each) => each.getAttribute(attribute))),
];

/** The color of the letters that say exactly this. */
export function letterColor({ element }: SlideObject, words: string): string | null {
  const letters = [...element.getElementsByTagName('a:r')].find((each) => wordsIn(each) === words);
  if (!letters) throw new Error(`no letters say exactly "${words}"`);
  return colorIn(letters.getElementsByTagName('a:rPr')[0]!);
}

/** The first color that is set in here. */
export const colorIn = (element: Element): string | null => element.getElementsByTagName('a:srgbClr')[0]?.getAttribute('val') ?? null;
