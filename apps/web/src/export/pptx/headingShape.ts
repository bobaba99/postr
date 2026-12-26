/**
 * A section heading in the PowerPoint file: its number, its words, and the
 * line, bar, box or tint of the poster's heading style.
 */
import type PptxGenJS from 'pptxgenjs';
import type { Block } from '@postr/shared';
import { unitsToInches } from '../units';
import { colorOnPaper } from '../richText';
import { hex, inset, normalizeRotation, orEmptyRun, pt, rect, styleOptions, wordsInOneGo, type Ctx } from './shapeKit';

/** The poster's color under the pale tint of its headings (`bg` in poster/blocks.tsx). A see-through color lies on that. */
function paperOf(ctx: Ctx): string {
  const { border, fill } = ctx.doc.headingStyle;
  const { bg, accent } = ctx.doc.palette;
  const tint = (fill || border === 'box') && colorOnPaper(`${ctx.colors.headingLine ?? accent}${fill ? '15' : '08'}`, bg);
  return tint ? `#${tint}` : bg;
}

/** As tall as the sheet draws the heading, whose block is often taller, and with the frame of the poster's heading style. */
export function addHeading(slide: PptxGenJS.Slide, b: Block, ctx: Ctx): void {
  const st = ctx.doc.styles.heading;
  const accent = hex(ctx.doc.palette.accent, '0F4C75');
  const paper = paperOf(ctx);
  const words = withNumber(orEmptyRun(wordsInOneGo(b.content, st.size, ctx, paper).runs), b, ctx);
  addInFrame(slide, b, words, {
    ...rect(b, ctx.scale),
    ...styleOptions({ ...st, color: ctx.colors.headingWords ?? st.color }, ctx, accent, paper),
    align: ctx.doc.headingStyle.align === 'center' ? 'center' : 'left',
    valign: 'top',
    rotate: normalizeRotation(b.rotation),
  }, ctx);
}

/**
 * "1. " and the words. A tab stop puts the words where the sheet has them, and later lines begin there too (`setIn` in
 * finishFile.ts). Words in the middle have no such place, and neither has a heading that was not measured.
 */
function withNumber(words: PptxGenJS.TextProps[], b: Block, ctx: Ctx): PptxGenJS.TextProps[] {
  const n = ctx.headingNumbers[b.id];
  if (!n || n <= 0) return words;
  const beside = ctx.doc.headingStyle.align === 'center' ? undefined : ctx.places.wordsBesideNumber[b.id];
  if (!beside) return [{ text: `${n}. `, options: {} }, ...words];
  const after = unitsToInches(beside) * ctx.scale;
  return [{ text: `${n}.\t`, options: {} } as PptxGenJS.TextProps, ...words]
    .map(({ text, options }) => ({ text, options: { ...options, tabStops: [{ position: after + (options?.tabStops?.[0]?.position ?? 0) }] } }));
}

/**
 * The words with the line, bar, box or tint around them, as thick, as pale and as far from the words as on the sheet
 * (headingBorderStyle in poster/blocks.tsx, one unit inside the block).
 */
function addInFrame(slide: PptxGenJS.Slide, b: Block, words: PptxGenJS.TextProps[], options: PptxGenJS.TextPropsOptions, ctx: Ctx): void {
  const { border, fill } = ctx.doc.headingStyle;
  /** `mark`: the color that the style of all headings has behind its words. It covers the tint. */
  const { fill: mark, ...opts } = options;
  const color = hex(ctx.colors.headingLine, hex(ctx.doc.palette.accent, '0F4C75'));
  const height = ctx.places.heights[b.id] ?? b.h;
  /**
   * A part of the heading, in poster units from the corner of its block. It turns with the block, around the block's
   * middle. In a block smaller than its own frame it stays one unit wide, and tall: the format forbids sizes below zero.
   */
  const part = (x: number, y: number, width: number, h: number) => {
    const w = Math.max(1, width);
    const angle = ((b.rotation ?? 0) * Math.PI) / 180;
    const [right, down] = [x + (w - b.w) / 2, y + (h - height) / 2]; // from the middle of the block to the middle of the part
    const middle = {
      x: b.x + b.w / 2 + right * Math.cos(angle) - down * Math.sin(angle),
      y: b.y + height / 2 + right * Math.sin(angle) + down * Math.cos(angle),
    };
    return { ...rect({ x: middle.x - w / 2, y: middle.y - h / 2, w, h }, ctx.scale), rotate: normalizeRotation(b.rotation) };
  };

  // In the middle of its block, a number has a space after it (a quarter of a letter), where the sheet has 4 units. The
  // rest of them stays free at both ends, so the words of a heading of up to two lines have the sheet's room.
  const beside = ctx.places.wordsBesideNumber[b.id] ?? 0;
  const spared = beside && opts.align === 'center' ? Math.max(0, 4 - ctx.doc.styles.heading.size / 4) / 2 : 0;

  // A word that needs more room than the block has sticks out of it on the sheet. In the file, a wider frame keeps it whole and beside its number.
  const [before, after, above] = border === 'box' ? [8, 8, 5] : [border === 'left' ? 10 : 1, 1, 0.5];
  const needed = before + beside + (ctx.places.wordsWidth[b.id] ?? 0) + after;
  const sticksOut = needed > b.w + 0.1;
  const frame: PptxGenJS.TextPropsOptions = {
    ...opts,
    ...part(0, 0, sticksOut ? needed + 1 : b.w, height),
    margin: [before + spared, after + spared, above, above].map((side) => pt(side, ctx.scale)) as [number, number, number, number],
  };

  if (border === 'box') {
    // PowerPoint draws half of a line outside its shape, the sheet all of it
    // inside. And it keeps the words clear of round corners by itself.
    const corner = 3;
    const keptClear = corner * (1 - Math.SQRT1_2);
    const box = {
      ...part(1.5, 1.5, b.w - 3, Math.max(1, height - 3)),
      rectRadius: rect({ x: 0, y: 0, w: corner, h: corner }, ctx.scale).w,
      fill: mark ?? { color, transparency: fill ? 92 : 97 },
      line: { color, width: pt(1, ctx.scale), transparency: 80 },
    };
    if (sticksOut) {
      slide.addShape('roundRect', box);
      slide.addText(words, frame);
    } else slide.addText(words, { ...opts, ...box, shape: 'roundRect', margin: inset(ctx, 6.5 - keptClear + spared, 3.5 - keptClear) });
    return;
  }

  const tint = mark ? { fill: mark } : fill && { fill: { color, transparency: 92 } };
  if (sticksOut && tint) slide.addShape('rect', { ...part(0, 0, b.w, height), ...tint });
  slide.addText(words, { ...frame, ...(!sticksOut && tint) });
  if (border === 'left') {
    slide.addShape('rect', { ...part(1, 1, 3, Math.max(1, height - 2)), fill: { color } });
  } else if (border === 'bottom' || border === 'thick') {
    const looksLine = ctx.colors.headingLine;
    if (looksLine && !b.rotation) return; // the look draws its line in this one's place
    const thickness = border === 'thick' ? 3 : 1.5;
    slide.addShape('line', {
      ...part(1, height - 1 - thickness / 2, b.w - 2, 0),
      line: { color, width: pt(thickness, ctx.scale), transparency: border === 'thick' || looksLine ? 0 : 73 },
    });
  }
}
