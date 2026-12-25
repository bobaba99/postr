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
import { cssColorToHex6, linesAsShown, parseRichText } from '../richText';
import type { ResolvedAsset } from '../resolveAssets';
import type { LookOnPaper } from '@/glowup/dress';
import type { Box } from '@/glowup/drawing/types';
import { paragraphsToTextProps, shownWords, wordsAsSaved, type Words } from './words';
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
  /** The colors the words take from the poster's Glow up, and where the sheet draws what grows with its words. */
  look?: LookOnPaper['colors'] & LookOnPaper['places'];
  warnings: string[];
}

export interface SubBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Block geometry → slide inches at the plan's scale. */
export const rect = (b: SubBox, s: number): SubBox => ({
  x: unitsToInches(b.x) * s,
  y: unitsToInches(b.y) * s,
  w: unitsToInches(b.w) * s,
  h: unitsToInches(b.h) * s,
});

export const pt = (sizeUnits: number, s: number): number =>
  Math.round(unitsToPoints(sizeUnits) * s * 100) / 100;

/** What PowerPoint calls single spacing, as a share of the font's size: about this much for every font. */
const SINGLE_SPACING = 1.2;

/**
 * The sheet counts a line's height from the size of its letters, PowerPoint
 * from single spacing. A plain poster's file still takes the sheet's number as
 * it is, so its lines lie further apart than on the poster
 * (docs/bugs/2026-12-24-powerpoint-text-looser-than-the-poster.md).
 */
export const lineSpacing = (lineHeight: number, ctx: Ctx): number =>
  ctx.look ? Math.round((lineHeight / SINGLE_SPACING) * 1000) / 1000 : lineHeight;

/** How far words begin from the edges of their box, in poster units. The library takes left, right, bottom, top. */
export const inset = (ctx: Ctx, side: number, below = 0.5, above = below): [number, number, number, number] =>
  [pt(side, ctx.scale), pt(side, ctx.scale), pt(below, ctx.scale), pt(above, ctx.scale)];

/**
 * A block's box for its words, which the sheet begins one unit inside. A plain
 * poster's file has PowerPoint's own margins: those are as wide at full size,
 * and twice as wide in a file at half size.
 */
export function wordBox(b: Block, ctx: Ctx, { outside, above }: Pick<Words, 'outside' | 'above'> = { outside: 0, above: 0 }): SubBox & Pick<PptxGenJS.TextPropsOptions, 'margin'> {
  const shownHeight = b.rotation ? ctx.look?.heights[b.id] : undefined; // it turns around its middle
  const box = { x: b.x - outside, y: b.y, w: b.w + outside, h: shownHeight ?? b.h };
  return { ...rect(box, ctx.scale), ...(ctx.look && { margin: inset(ctx, 1, 0.5, 0.5 + above) }) };
}

/** The words of a text, a note or a cell: as the sheet shows them on a poster with a look. `size`: of the letters, in poster units. */
export const wordsOf = (html: string, size: number, ctx: Ctx): Words =>
  ctx.look ? shownWords(linesAsShown(html), size, ctx.scale) : wordsAsSaved(parseRichText(html));

/** The words of a title or a heading, where the sheet shows the line ends of a pasted text as spaces. */
export const wordsInOneGo = (html: string, size: number, ctx: Ctx): Words =>
  wordsOf(ctx.look ? html.replace(/[ \t\r\n]+/g, ' ') : html, size, ctx);

export const hex = (css: string | null | undefined, fallback: string): string =>
  cssColorToHex6(css ?? null) ?? fallback;

export function styleOptions(
  style: TypeStyle,
  ctx: Ctx,
  fallbackColor: string,
): PptxGenJS.TextPropsOptions {
  return {
    fontFace: ctx.font,
    fontSize: pt(style.size, ctx.scale),
    bold: style.weight >= 600,
    italic: style.italic,
    color: hex(style.color, fallbackColor),
    lineSpacingMultiple: lineSpacing(style.lineHeight, ctx),
  };
}

/** Guard: pptxgenjs needs at least one run per text shape. */
export const orEmptyRun = (runs: PptxGenJS.TextProps[]): PptxGenJS.TextProps[] =>
  runs.length > 0 ? runs : [{ text: '', options: {} }];

/** Caption layout: returns caption + content + note boxes within the
 *  block frame, mirroring the canvas CaptionWrapper geometry. The
 *  note always sits directly under the content (canvas keeps body +
 *  note in one vertical sub-column regardless of caption side). On a
 *  poster with a look they are where the sheet drew them. */
export function captionSplit(
  b: Block,
  ctx: Ctx,
): { caption: SubBox | null; content: SubBox; note: SubBox | null } {
  const shown = ctx.look?.figures[b.id];
  if (shown) {
    // A picture can be dragged so flat that the sheet shows nothing of it. The library writes a size of 0 as one inch.
    const least = 0.01;
    const place = ([left, top, right, bottom]: Box) =>
      rect({ x: left, y: top, w: Math.max(least, right - left), h: Math.max(least, bottom - top) }, ctx.scale);
    return { caption: shown.caption && place(shown.caption), content: place(shown.body), note: shown.note && place(shown.note) };
  }
  const box = rect(b, ctx.scale);
  const position = b.captionPosition ?? 'top';
  const n = ctx.captionNumbers[b.id];
  const smallPt = pt(Math.round(ctx.doc.styles.body.size * 0.85), ctx.scale);
  const smallH = (smallPt / 72) * 1.6; // one small-text line + breathing room, inches
  const gap = 0.06 * ctx.scale;
  const noteUnder = (content: SubBox): SubBox | null =>
    b.note
      ? { x: content.x, y: content.y + content.h + gap, w: content.w, h: smallH }
      : null;
  if (position === 'none' || n === undefined) {
    return { caption: null, content: box, note: noteUnder(box) };
  }
  if (position === 'left' || position === 'right') {
    const capW = box.w * 0.35;
    const contentW = box.w - capW - gap;
    const capX = position === 'left' ? box.x : box.x + contentW + gap;
    const contentX = position === 'left' ? box.x + capW + gap : box.x;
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
  if (!ctx.look) {
    const words = paragraphsToTextProps(parseRichText(b.caption ?? ''));
    return { runs: [{ text, options: { bold: true } }, ...words], outside: 0, above: 0 };
  }
  // On the sheet, "Figure 1." stands upright and in the color of the text.
  const options = { bold: true, italic: false, color: hex(ctx.doc.palette.primary, '111111') };
  return shownWords(linesAsShown(b.caption ?? ''), mutedSize(ctx), ctx.scale, { text, options });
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
  const sticksOut = unitsToInches(outside) * ctx.scale;
  // The library slants every run of a slanted box, also one that is to stand
  // upright, so with a look each run says it for itself.
  const words = orEmptyRun(ctx.look ? runs.map((run) => ({ ...run, options: { ...run.options, italic: run.options?.italic !== false } })) : runs);
  slide.addText(words, {
    ...box,
    x: box.x - sticksOut,
    w: box.w + sticksOut,
    ...(rotate ? { rotate } : {}),
    fontFace: ctx.font,
    fontSize: pt(mutedSize(ctx), ctx.scale),
    color: hex(ctx.doc.palette.muted, '6B7280'),
    italic: !ctx.look,
    align: 'left',
    valign: 'top',
    lineSpacingMultiple: ctx.look && lineSpacing(1.35, ctx),
    ...(ctx.look && { margin: inset(ctx, 0, 0, above) }),
  });
}

/** What the sheet keeps free above the words of a note (CaptionWrapper in poster/blocks.tsx). */
const ABOVE_NOTE = 4;

/** The note under a figure or a table. */
export function addNote(slide: PptxGenJS.Slide, b: Block, box: SubBox, ctx: Ctx, rotate?: number): void {
  const words = wordsOf(b.note ?? '', mutedSize(ctx), ctx);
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
