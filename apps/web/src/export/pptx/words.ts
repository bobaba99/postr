/**
 * The words of a text as runs for the library that writes the PowerPoint file: as they are saved for a plain poster, and
 * line by line as the sheet shows them for a poster with a look.
 */
import type PptxGenJS from 'pptxgenjs';
import { cssColorToHex6, type RichParagraph, type RichRun, type ShownLine } from '../richText';
import { unitsToInches, unitsToPoints } from '../units';

export interface Words {
  runs: PptxGenJS.TextProps[];
  /** How far their box has to begin further left, for the numbers from 10 on: they stick out of the text. In poster units. */
  outside: number;
  /** What a list at the start of the box needs above it, in poster units: programs leave out the room above a first line. */
  above: number;
}

function runOptions(run: RichRun): PptxGenJS.TextPropsOptions {
  const opts: PptxGenJS.TextPropsOptions = {};
  if (run.bold) opts.bold = true;
  if (run.italic) opts.italic = true;
  if (run.underline) opts.underline = { style: 'sng' };
  if (run.strike) opts.strike = 'sngStrike';
  if (run.sub) opts.subscript = true;
  if (run.sup) opts.superscript = true;
  const color = cssColorToHex6(run.color);
  if (color) opts.color = color;
  const highlight = cssColorToHex6(run.highlight);
  if (highlight) opts.highlight = highlight;
  return opts;
}

/** Paragraphs → pptxgenjs run array with breakLine + bullets, for a plain poster (docs/bugs/2026-12-24-powerpoint-text-looser-than-the-poster.md). */
export function paragraphsToTextProps(
  paragraphs: readonly RichParagraph[],
): PptxGenJS.TextProps[] {
  const out: PptxGenJS.TextProps[] = [];
  paragraphs.forEach((p, pi) => {
    const last = pi === paragraphs.length - 1;
    const bullet: PptxGenJS.TextPropsOptions['bullet'] =
      p.list === 'unordered' ? true : p.list === 'ordered' ? { type: 'number' } : undefined;
    if (p.runs.length === 0) {
      out.push({ text: '', options: { breakLine: !last } });
      return;
    }
    p.runs.forEach((run, ri) => {
      const opts = runOptions(run);
      if (bullet !== undefined && ri === 0) opts.bullet = bullet;
      opts.breakLine = ri === p.runs.length - 1 && !last;
      out.push({ text: run.text, options: opts });
    });
  });
  return out;
}

export const wordsAsSaved = (paragraphs: readonly RichParagraph[]): Words => ({ runs: paragraphsToTextProps(paragraphs), outside: 0, above: 0 });

// How the sheet draws a list (`[data-block-id] ul, ol` in index.css), as shares of the letters' size: how far in its
// words stand, what stays free above and below it, and how much room a digit takes, as well as the dot after it.
const INDENT = 1.2;
const ROOM = 0.25;
const DIGIT = 0.6;

/** •, ◦ and ▪, by how deep the list is. */
const MARKS = ['2022', '25E6', '25AA'];

/**
 * The lines of a text on a poster with a look: each list with its marks, as far in and with as much room around it as on
 * the sheet. `size`: of the letters, in poster units. `label`: words that stand before the text, such as "Table 1. ",
 * and above it when it begins with a list.
 */
export function shownWords(lines: readonly ShownLine[], size: number, scale: number, label?: PptxGenJS.TextProps): Words {
  const digits = `${Math.max(1, ...lines.map(({ listIndex }) => listIndex ?? 1))}`.length;
  const roomForMark = { unordered: INDENT, ordered: DIGIT * (digits + 1) };
  const outside = Math.max(0, ...lines.map(({ list, level }) => (list ? roomForMark[list] - level * INDENT : 0)));

  const points = (share: number) => unitsToPoints(share * size) * scale;
  const wordsBegin = (level: number): PptxGenJS.TextPropsOptions => {
    const at = (outside + level * INDENT) * size;
    return at > 0 ? { tabStops: [{ position: unitsToInches(at) * scale }] } : {}; // `setIn` in look/slidePatch.ts
  };
  const isFirst = (line: ShownLine) => line === lines[0] && !label;
  const isSameParagraph = (line?: ShownLine) => Boolean(line && line.goesOn && !line.atListEdge);
  const settingsOf = (line: ShownLine): PptxGenJS.TextPropsOptions => {
    if (isSameParagraph(line)) return { softBreakBefore: true };
    const bullet = line.list && !line.goesOn && {
      indent: points(roomForMark[line.list]),
      ...(line.list === 'ordered' ? { type: 'number' as const, numberStartAt: line.startsAt! } : { characterCode: MARKS[Math.min(line.level, MARKS.length) - 1] }),
    };
    return {
      ...wordsBegin(line.level),
      ...(line.atListEdge && !isFirst(line) && { paraSpaceBefore: points(ROOM) }),
      // words that go on below an inner list count as deeper, so that the numbers of their list go on after them
      ...(line.list && { indentLevel: line.goesOn ? line.level : line.level - 1 }),
      ...(bullet && { bullet }),
    };
  };

  const runs = lines.flatMap((line, i): PptxGenJS.TextProps[] => {
    const next = lines[i + 1];
    const breakLine = Boolean(next) && !isSameParagraph(next);
    const words = line.runs.map((run) => ({ text: run.text, options: runOptions(run) }));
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
    outside: outside * size,
    above: beginsWithList && !label ? ROOM * size : 0,
  };
}
