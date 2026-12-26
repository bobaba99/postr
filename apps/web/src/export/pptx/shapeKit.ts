/**
 * The pieces the PowerPoint writer's block emitters share (writer.ts, and
 * since record 31 chartShape.ts): the context, geometry and size
 * conversions, rich-text runs, and the caption and note text boxes of
 * figures and tables. Moved out of writer.ts unchanged (record 31) so the
 * chart's emitter can use them and writer.ts stays under 800 lines.
 *
 * Pure: no DOM, no store.
 */
import type PptxGenJS from 'pptxgenjs';
import type { Block, PosterDoc, TypeStyle } from '@postr/shared';
import { unitsToInches, unitsToPoints } from '../units';
import { colorOnPaper, cssColorToHex6, linesAsShown, type SeeThrough } from '../richText';
import type { ResolvedAsset } from '../resolveAssets';
import type { BlockColors } from '@/glowup/drawing/lookLayer';
import type { Box } from '@/glowup/drawing/types';
import type { PlacesOnSheet } from './placesOnSheet';
import { asFill, shownWords, type Words } from './words';
import type { PptxExportOptions } from './writer';

export interface Ctx {
  doc: PosterDoc;
  /** `doc.fontFamily` restricted to the curated families. pptxgenjs
   *  writes font names into `typeface="…"` WITHOUT escaping, so an
   *  `&` or `<` in the name emits malformed XML that PowerPoint
   *  refuses to open. Names can arrive from an imported deck, so
   *  every emitter uses this rather than `doc.fontFamily` directly. */
  font: string;
  scale: number;
  captionNumbers: Record<string, number>;
  headingNumbers: Record<string, number>;
  assets: Map<string, ResolvedAsset>;
  options: PptxExportOptions;
  /** What the words take from the poster's Glow up; nothing on a plain poster. */
  colors: BlockColors;
  places: PlacesOnSheet;
  warnings: string[];
}

export interface SubBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The library takes a number from 100 on for units of the file. A slide ends at 56 inches. */
const LONGEST = 99.9;

/** Block geometry → slide inches at the plan's scale. */
export const rect = (b: SubBox, s: number): SubBox => {
  const inches = (units: number) => Math.min(LONGEST, unitsToInches(units) * s);
  return { x: inches(b.x), y: inches(b.y), w: inches(b.w), h: inches(b.h) };
};

export const pt = (sizeUnits: number, s: number): number =>
  Math.round(unitsToPoints(sizeUnits) * s * 100) / 100;

/** What PowerPoint calls single spacing, as a share of the font's size: about this much for every font. */
const SINGLE_SPACING = 1.2;

/** The sheet counts a line's height from the size of its letters, PowerPoint from single spacing. */
export const lineSpacing = (lineHeight: number): number => Math.round((lineHeight / SINGLE_SPACING) * 1000) / 1000;

/** How far words begin from the edges of their box, in poster units. The library takes left, right, bottom, top. */
export const inset = (ctx: Ctx, side: number, below = 0.5, above = below): [number, number, number, number] =>
  [pt(side, ctx.scale), pt(side, ctx.scale), pt(below, ctx.scale), pt(above, ctx.scale)];

/**
 * A box that begins `outside` further left, for the marks of a list, while its words stay in place. PowerPoint turns a box
 * around its own middle, which is another one now, so a turned box moves as well.
 */
function widerAtLeft<T extends Pick<SubBox, 'x' | 'y' | 'w'>>(box: T, outside: number, degrees = 0): T {
  const turn = (degrees * Math.PI) / 180;
  return { ...box, x: box.x - (outside / 2) * (1 + Math.cos(turn)), y: box.y - (outside / 2) * Math.sin(turn), w: box.w + outside };
}

/**
 * A block's box for its words, which the sheet begins one unit inside. `behind`: the color of its style, which stays
 * see-through, so that the drawings of a Glow up show behind it. Where the height of the box shows, it is as tall as on the
 * sheet: around a color, and in a turned block, which turns around its middle.
 */
export function wordBox(
  b: Block, ctx: Ctx, { outside, above }: Pick<Words, 'outside' | 'above'> = { outside: 0, above: 0 }, behind: SeeThrough | null = null,
): SubBox & Pick<PptxGenJS.TextPropsOptions, 'margin' | 'fill'> {
  const shownHeight = b.rotation || behind ? ctx.places.heights[b.id] : undefined;
  const box = widerAtLeft({ x: b.x, y: b.y, w: b.w, h: shownHeight ?? b.h }, outside, b.rotation);
  return { ...rect(box, ctx.scale), margin: inset(ctx, 1, 0.5, 0.5 + above), ...(behind && { fill: asFill(behind) }) };
}

/** The words of a text, a note or a cell. `size`: of the letters, in poster units. `besideText`: see `Letters` in words.ts. */
export const wordsOf = (html: string, size: number, ctx: Ctx, paper = ctx.doc.palette.bg, besideText?: number): Words =>
  shownWords(linesAsShown(html), { size, scale: ctx.scale, paper, besideText });

/** The words of a title or a heading, where the sheet shows the line ends of a pasted text as spaces. */
export const wordsInOneGo = (html: string, size: number, ctx: Ctx, paper?: string): Words => wordsOf(html.replace(/[ \t\r\n]+/g, ' '), size, ctx, paper);

export const hex = (css: string | null | undefined, fallback: string): string =>
  cssColorToHex6(css ?? null) ?? fallback;

/** The color that words stand on: the one behind their block, on paper of this color. */
export const paperUnder = (behind: SeeThrough | null, paper: string): string => (behind ? `#${colorOnPaper(behind, paper)}` : paper);

export function styleOptions(style: TypeStyle, ctx: Ctx, fallbackColor: string): PptxGenJS.TextPropsOptions {
  return {
    fontFace: ctx.font,
    fontSize: pt(style.size, ctx.scale),
    bold: style.weight >= 600,
    italic: style.italic,
    color: hex(style.color, fallbackColor),
    lineSpacingMultiple: lineSpacing(style.lineHeight),
  };
}

/** Guard: pptxgenjs needs at least one run per text shape. */
export const orEmptyRun = (runs: PptxGenJS.TextProps[]): PptxGenJS.TextProps[] =>
  runs.length > 0 ? runs : [{ text: '', options: {} }];

/** Caption layout: returns caption + content + note boxes within the
 *  block frame, mirroring the canvas CaptionWrapper geometry. The
 *  note always sits directly under the content (canvas keeps body +
 *  note in one vertical sub-column regardless of caption side). They
 *  are where the sheet drew them; a turned figure, and a poster whose
 *  sheet was not measured, get an estimate. */
export function captionSplit(
  b: Block,
  ctx: Ctx,
): { caption: SubBox | null; content: SubBox; note: SubBox | null } {
  const shown = ctx.places.figures[b.id];
  // A picture can be dragged so flat that the sheet shows nothing of it. The library writes a size of 0 as one inch.
  const least = 0.01;
  const boxOf = ([left, top, right, bottom]: Box): SubBox => ({ x: left, y: top, w: Math.max(least, right - left), h: Math.max(least, bottom - top) });
  const { caption, content, note } = shown
    ? { caption: shown.caption && boxOf(shown.caption), content: boxOf(shown.body), note: shown.note && boxOf(shown.note) }
    : estimatedSplit(b, ctx);
  return { caption: caption && rect(caption, ctx.scale), content: rect(content, ctx.scale), note: note && rect(note, ctx.scale) };
}

/** Where they stand for all that the poster has saved, in poster units. */
function estimatedSplit(b: Block, ctx: Ctx): ReturnType<typeof captionSplit> {
  const box = { x: b.x, y: b.y, w: b.w, h: b.h };
  const position = b.captionPosition ?? 'top';
  const n = ctx.captionNumbers[b.id];
  const smallH = mutedSize(ctx) * 1.6; // one line of small text and some air
  const gap = 0.6;
  const noteUnder = (content: SubBox): SubBox | null =>
    b.note
      ? { x: content.x, y: content.y + content.h + gap, w: content.w, h: smallH }
      : null;
  if (position === 'none' || n === undefined) {
    return { caption: null, content: box, note: noteUnder(box) };
  }
  if (position === 'left' || position === 'right') {
    const capW = box.w * 0.35;
    const between = Math.min(gap, box.w * 0.1); // in a block as narrow as a letter, something is left for the figure
    const contentW = box.w - capW - between;
    const capX = position === 'left' ? box.x : box.x + contentW + between;
    const contentX = position === 'left' ? box.x + capW + between : box.x;
    const content = { x: contentX, y: box.y, w: contentW, h: box.h };
    return {
      caption: { x: capX, y: box.y, w: capW, h: box.h },
      content,
      note: noteUnder(content),
    };
  }
  if (position === 'bottom') {
    const note = noteUnder(box);
    // Canvas order for bottom captions is content → note → caption,
    // so the caption drops below the note when one exists.
    const capY = note ? note.y + note.h + gap : box.y + box.h + gap;
    return {
      caption: { x: box.x, y: capY, w: box.w, h: smallH },
      content: box,
      note,
    };
  }
  // top (default): caption above, content keeps its declared frame
  // shifted below — same as the canvas where top captions grow the
  // block downward rather than squeezing the image.
  const content = { x: box.x, y: box.y + smallH + gap, w: box.w, h: box.h };
  return {
    caption: { x: box.x, y: box.y, w: box.w, h: smallH },
    content,
    note: noteUnder(content),
  };
}

/** The size of the words of captions and notes, in poster units. */
const mutedSize = (ctx: Ctx): number => Math.round(ctx.doc.styles.body.size * 0.85);

export function captionText(b: Block, ctx: Ctx, label: 'Figure' | 'Table'): Words {
  const text = `${label} ${ctx.captionNumbers[b.id]}. `;
  // On the sheet, "Figure 1." stands upright and in the color of the text.
  const options = { bold: true, italic: false, color: hex(ctx.doc.palette.primary, '111111') };
  return shownWords(linesAsShown(b.caption ?? ''), { size: mutedSize(ctx), scale: ctx.scale, paper: ctx.doc.palette.bg, besideText: Infinity }, { text, options });
}

/** Small muted italic text shape — captions and figure/table notes,
 *  matching the canvas CaptionWrapper styling (0.85 × body size). */
export function addMutedText(
  slide: PptxGenJS.Slide,
  { runs, outside, above }: Words,
  box: SubBox,
  ctx: Ctx,
  /** A turned chart's caption turns with it (record 31). */
  rotate?: number,
): void {
  // The library slants every run of a slanted box, also one that is to stand upright, so each run says it for itself.
  const words = orEmptyRun(runs).map((run) => ({ ...run, options: { ...run.options, italic: run.options?.italic !== false } }));
  slide.addText(words, {
    ...widerAtLeft(box, unitsToInches(outside) * ctx.scale, rotate),
    ...(rotate ? { rotate } : {}),
    fontFace: ctx.font,
    fontSize: pt(mutedSize(ctx), ctx.scale),
    color: hex(ctx.doc.palette.muted, '6B7280'),
    align: 'left',
    valign: 'top',
    lineSpacingMultiple: lineSpacing(1.35),
    margin: inset(ctx, 0, 0, above),
  });
}

/** What the sheet keeps free above the words of a note (CaptionWrapper in poster/blocks.tsx). */
const ABOVE_NOTE = 4;

/** The note under a figure or a table. */
export function addNote(slide: PptxGenJS.Slide, b: Block, box: SubBox, ctx: Ctx, rotate?: number): void {
  const words = wordsOf(b.note ?? '', mutedSize(ctx), ctx, undefined, Infinity);
  addMutedText(slide, { ...words, above: words.above + ABOVE_NOTE }, box, ctx, rotate);
}

// ── helpers ──────────────────────────────────────────────────────────

/** Ours: clockwise degrees, any sign. pptxgenjs: 0–359 clockwise. */
export function normalizeRotation(rotation: number | undefined): number | undefined {
  if (!rotation) return undefined;
  return ((Math.round(rotation) % 360) + 360) % 360 || undefined;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(bin);
}
