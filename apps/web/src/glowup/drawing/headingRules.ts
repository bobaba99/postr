/**
 * The line under a heading, in five styles. All of them fill the same strip,
 * from the top of the heading's own line downward, so the words above and
 * below stay equally far away whichever one a poster wears.
 */
import { round2 } from './svg';
import type { Box } from './types';

export interface HeadingRule {
  /** The strip the line may fill. */
  strip: Box;
  /** The heading's words, which a short bar stands under. */
  words: readonly Box[];
  color: string;
}

type Side = 'start' | 'middle' | 'end';
type Stretch = readonly [from: number, to: number];

/** A thin line, in units: 1.3 mm on paper. */
const THIN = 0.5;

const heightOf = ([, top, , bottom]: Box) => bottom - top;
const widthOf = ([left, , right]: Box) => right - left;

/** Where the words stand over their line. */
function sideOf({ strip: [left, , right], words }: HeadingRule): Side {
  if (!words.length) return 'start';
  const before = Math.min(...words.map((box) => box[0])) - left;
  const after = right - Math.max(...words.map((box) => box[2]));
  if (before < 4 || before <= after / 2) return 'start';
  return after <= before / 2 ? 'end' : 'middle';
}

/** Stretches of these lengths, one after another from one end of the strip, or from its middle to both sides. */
function row([left, , right]: Box, side: Side, lengths: readonly number[], gap = 0): Stretch[] {
  const middle = (left + right) / 2;
  const begin = side === 'middle' ? -lengths[0]! / 2 : 0;
  return lengths.flatMap((length, index): Stretch[] => {
    const from = begin + lengths.slice(0, index).reduce((sum, before) => sum + before + gap, 0);
    const to = from + length;
    if (side === 'start') return [[left + from, left + to]];
    if (side === 'end') return [[right - to, right - from]];
    const onTheRight: Stretch = [middle + from, middle + to];
    return index ? [onTheRight, [middle - to, middle - from]] : [onTheRight];
  });
}

const box = ([left, top, right, bottom]: Box, color: string) =>
  `<rect x="${round2(left)}" y="${round2(top)}" width="${round2(right - left)}" height="${round2(bottom - top)}" fill="${color}"/>`;

/** Stretches as thick as the strip. */
const bars = ({ strip, color }: HeadingRule, stretches: readonly Stretch[]) =>
  stretches.map(([from, to]) => box([from, strip[1], to, strip[3]], color)).join('');

/** One line from end to end, as thick as asked for, at the top of the strip or at its foot. */
function fullLine({ strip: [left, top, right, bottom], color }: HeadingRule, height: number, isAtFoot = false): string {
  const thick = Math.min(height, bottom - top);
  return box(isAtFoot ? [left, bottom - thick, right, bottom] : [left, top, right, top + thick], color);
}

const wholeBar = (rule: HeadingRule) => fullLine(rule, heightOf(rule.strip));

/** A thick piece where the words begin, on a thin line. */
const shortBar = (rule: HeadingRule) =>
  fullLine(rule, THIN, true) + bars(rule, row(rule.strip, sideOf(rule), [widthOf(rule.strip) * 0.22]));

/** A thick line over a thin one, as in old books. */
const doubleLine = (rule: HeadingRule) =>
  fullLine(rule, heightOf(rule.strip) * 0.45) + fullLine(rule, Math.min(THIN, heightOf(rule.strip) * 0.2), true);

/** Three pieces, each shorter than the one before. */
function dashes(rule: HeadingRule): string {
  const width = widthOf(rule.strip);
  return bars(rule, row(rule.strip, sideOf(rule), [width * 0.3, width * 0.13, width * 0.05], heightOf(rule.strip)));
}

/** A bar with a short piece cut off at the end that the words leave free, or at both ends for words in the middle. */
function cutBar(rule: HeadingRule): string {
  const [width, height] = [widthOf(rule.strip), heightOf(rule.strip)];
  const [piece, gap] = [height * 2.4, height];
  const side = sideOf(rule);
  if (side === 'middle') return bars(rule, row(rule.strip, side, [width - 2 * (piece + gap), piece], gap));
  return bars(rule, row(rule.strip, side === 'start' ? 'end' : 'start', [piece, width - piece - gap], gap));
}

/** A saved poster remembers a place in this list, so it only ever grows at its end. */
export const HEADING_RULES: readonly { name: string; draw(rule: HeadingRule): string }[] = [
  { name: 'Bar', draw: wholeBar },
  { name: 'Short bar', draw: shortBar },
  { name: 'Double line', draw: doubleLine },
  { name: 'Dashes', draw: dashes },
  { name: 'Cut bar', draw: cutBar },
];
