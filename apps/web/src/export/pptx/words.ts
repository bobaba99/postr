/** The words of a text as runs for the library that writes the PowerPoint file, line by line as the sheet shows them. */
import type PptxGenJS from 'pptxgenjs';
import { colorOnPaper, readColor, type RichRun, type SeeThrough, type ShownLine } from '../richText';
import { unitsToInches, unitsToPoints } from '../units';

export interface Words {
  runs: PptxGenJS.TextProps[];
  /** How far their box has to begin further left, for marks that stick out of the text: dots, and numbers from 10 on. In poster units. */
  outside: number;
  /** What a list at the start of the box needs above it, in poster units: programs leave out the room above a first line. */
  above: number;
}

/** How the library writes a color that lets something through. */
export const asFill = ({ digits, strength }: SeeThrough): { color: string; transparency: number } => ({ color: digits, transparency: (1 - strength) * 100 });

/** PowerPoint knows see-through letters, and behind words only full colors: those are mixed with the paper. */
function runOptions(run: RichRun, paper: string): PptxGenJS.TextPropsOptions {
  const opts: PptxGenJS.TextPropsOptions = {};
  if (run.bold) opts.bold = true;
  if (run.italic) opts.italic = true;
  if (run.underline) opts.underline = { style: 'sng' };
  if (run.strike) opts.strike = 'sngStrike';
  if (run.sub) opts.subscript = true;
  if (run.sup) opts.superscript = true;
  const letters = readColor(run.color);
  if (letters) Object.assign(opts, asFill(letters));
  const highlight = colorOnPaper(readColor(run.highlight), paper);
  if (highlight) opts.highlight = highlight;
  return opts;
}

// How the sheet draws a list (`[data-block-id] ul, ol` in index.css), as shares of the letters' size: how far in its
// words stand, what stays free above and below it, and how much room a digit takes, as well as the dot after it.
const INDENT = 1.2;
const ROOM = 0.25;
const DIGIT = 0.6;
/** What browsers keep free between a dot, which takes about a digit's room, and its words: as much for letters of any size. In poster units. */
const BESIDE_DOT = 7;

/** •, ◦ and ▪, by how deep the list is. */
const MARKS = ['2022', '25E6', '25AA'];
/** The format counts nine depths, from 0. */
const DEEPEST = 8;

interface Letters {
  /** In poster units. */
  size: number;
  scale: number;
  /** The color below them, which a see-through mark lets through. */
  paper: string;
  /** How far dots can stick out of the text, in poster units; 0 where its box stays as wide as it is, and the dots inside. */
  besideText?: number;
}

/**
 * The lines of a text: each list with its marks, as far in and with as much room around it as on the sheet. `label`: words
 * that stand before the text, such as "Table 1. ", and above it when it begins with a list.
 */
export function shownWords(lines: readonly ShownLine[], { size, scale, paper, besideText = 0 }: Letters, label?: PptxGenJS.TextProps): Words {
  const within = (level: number) => level * INDENT * size;
  const roomForMark = ({ list, listIndex, level }: ShownLine): number =>
    list === 'ordered' ? DIGIT * (`${listIndex ?? 1}`.length + 1) * size : Math.min(BESIDE_DOT + DIGIT * size, within(level) + besideText);
  const outside = Math.max(0, ...lines.map((line) => (line.list ? roomForMark(line) - within(line.level) : 0)));

  const points = (units: number) => unitsToPoints(units) * scale;
  const wordsBegin = (level: number): PptxGenJS.TextPropsOptions => {
    const at = outside + within(level);
    return at > 0 ? { tabStops: [{ position: unitsToInches(at) * scale }] } : {}; // `setIn` in finishFile.ts
  };
  const isFirst = (line: ShownLine) => line === lines[0] && !label;
  const isSameParagraph = (line?: ShownLine) => Boolean(line && line.goesOn && !line.atListEdge);
  const settingsOf = (line: ShownLine): PptxGenJS.TextPropsOptions => {
    if (isSameParagraph(line)) return { softBreakBefore: true };
    const bullet = line.list && !line.goesOn && {
      indent: points(roomForMark(line)),
      ...(line.list === 'ordered' ? { type: 'number' as const, numberStartAt: line.startsAt! } : { characterCode: MARKS[Math.min(line.level, MARKS.length) - 1] }),
    };
    return {
      ...wordsBegin(line.level),
      ...(line.atListEdge && !isFirst(line) && { paraSpaceBefore: points(ROOM * size) }),
      // words that go on below an inner list count as deeper, so that the numbers of their list go on after them
      ...(line.list && { indentLevel: Math.min(DEEPEST, line.goesOn ? line.level : line.level - 1) }),
      ...(bullet && { bullet }),
    };
  };

  const runs = lines.flatMap((line, i): PptxGenJS.TextProps[] => {
    const next = lines[i + 1];
    const breakLine = Boolean(next) && !isSameParagraph(next);
    const words = line.runs.map((run) => ({ text: run.text, options: runOptions(run, paper) }));
    // programs show a mark only beside words
    const shown = words.length > 0 ? words : [{ text: line.list && !isSameParagraph(line) ? ' ' : '', options: {} }];
    return shown.map(({ text, options }, at) => ({
      text,
      options: { ...options, ...(at === 0 && settingsOf(line)), breakLine: breakLine && at === shown.length - 1 },
    }));
  });
  const beginsWithList = Boolean(lines[0]?.list);
  return {
    runs: label ? [{ ...label, options: { ...label.options, ...wordsBegin(0), breakLine: beginsWithList } }, ...runs] : runs,
    outside,
    above: beginsWithList && !label ? ROOM * size : 0,
  };
}
