/**
 * PPTX poster writer — `PosterDoc` → PowerPoint bytes via
 * `pptxgenjs` (decided, Gavin 2026-07-27; do not re-open).
 *
 * `pptxgenjs` itself is behind the dynamic `import()` below so
 * posters that are never exported to PowerPoint pay nothing — the
 * library lands in its own lazy chunk (verified in the build).
 *
 * What the library does NOT do for us (plan §3):
 * 1. The 56-inch ceiling (§2) — `planPptxScale` decides 1:1 vs
 *    exactly-half scale, the note goes into the core properties AND
 *    an off-slide text box, and >112 in throws rather than clips.
 * 2. Rich-text run mapping — the lines of a text (`linesAsShown`)
 *    become pptxgenjs run objects in `words.ts`.
 * 3. Where things stand — a block says where it was saved, the sheet
 *    where it is seen: `placesOnSheet.ts`.
 * 4. The finished file — `finishFile.ts`.
 *
 * Pure `PosterDoc → bytes` — no DOM, no store (plan §5) — but for its two
 * browser steps, each injected with a browser default: drawing an SVG to a
 * PNG (rasterizeSvg.ts) and reading a chart's picture off the editor's sheet
 * (chartPicture.ts, record 31).
 */
import type PptxGenJS from 'pptxgenjs';
import type { Block, PosterDoc } from '@postr/shared';
import { unitsToInches, planPptxScale } from '../units';
import { readColor } from '../richText';
import { effectiveTop } from '@/poster/blockGeometry';
import { PX } from '@/poster/constants';
import { HANGING_INDENT } from '@/poster/references/apa';
import {
  computeCaptionNumbers,
  computeHeadingNumbers,
  deriveAuthorsContent,
  extractPosterTitle,
  formatReferencesForExport,
  type ExportContentOptions,
} from '../posterContent';
import { resolvePosterAssets, sniffExt, type AssetFetcher } from '../resolveAssets';
import { tableCellBorders } from './tableBorders';
import { attributionDocProperty, attributionPptxBox } from '../attribution';
import { stripAckBlock } from '../stripAckBlock';
import { colophonMarkPngDataUri } from '../colophonMarkPng';
import {
  POSTER_LAYOUT,
  buildMasters,
  resolveMasterPalette,
  safeFontFamily,
} from './masters';
import { browserRasterizeSvg, type SvgRasterizer } from './rasterizeSvg';
import { addHeading } from './headingShape';
import {
  addMutedText,
  addNote,
  bytesToBase64,
  captionSplit,
  captionText,
  hex,
  lineSpacing,
  normalizeRotation,
  orEmptyRun,
  paperUnder,
  pt,
  styleOptions,
  wordBox,
  wordsInOneGo,
  wordsOf,
  type Ctx,
} from './shapeKit';
import { addChart, type ChartPicture } from './chartShape';
import { editorChartPicture, picturePixels, type ChartDraw, type ChartDrawer } from './chartPicture';
import { SheetNotShownError } from '@/charts/chartDrawing';
import type { LookOnPaper } from '@/glowup/dress';
import { paletteUnder } from '@/glowup/blockColors';
import { isLostOn } from '@/glowup/lostWords';
import { pieceName } from '@/glowup/look';
import { lookObjects } from './look/lookObjects';
import { finishFile } from './finishFile';
import { NOT_MEASURED, type PlacesOnSheet } from './placesOnSheet';
import { frameBefore, photoToTurn } from './photo';
import { asFill, type Words } from './words';

// Moved to shapeKit.ts (record 31); still exported from here for callers.
export { normalizeRotation };

export interface PptxExportOptions extends ExportContentOptions {
  /** Injectable for tests / server pipelines. */
  fetcher?: AssetFetcher;
  /**
   * Accepted-but-ignored. Once toggled whether the explainer + empty
   * template slides were appended after the poster; the poster export no
   * longer appends anything (a poster is a single slide), so this is now
   * inert. Kept only so callers that still pass it are not broken.
   */
  templateSlides?: boolean;
  /**
   * SVG → PNG rasterizer. pptxgenjs cannot embed an SVG data URI —
   * its `<img>`-based loader fires `onerror` and `pptx.write()`
   * rejects — so every SVG asset (most commonly the seeded
   * acknowledgement mark) is converted to PNG before it reaches
   * `addImage`. Defaults to the browser canvas implementation;
   * injectable so tests and headless pipelines can supply their own
   * or omit it (a doc with no SVG asset never calls it).
   */
  rasterizeSvg?: SvgRasterizer;
  /**
   * Reads a chart block off the editor's sheet, then draws its picture
   * (record 31). Defaults to the editor's own drawing (chartPicture.ts);
   * injectable for tests. Every chart is read before the writer's first
   * await; a chart it cannot read or draw is left out of the file, with a
   * warning. A reading that throws SheetNotShownError (the poster hidden
   * or gone) stops the export: nothing is written.
   */
  drawChart?: ChartDrawer;
  /**
   * The poster's Glow up as a paid file shows it (glowup/dress.ts,
   * lookOnPaper): its pieces lie behind the words as groups of shapes, and
   * the words take its colors. Null or left out for a plain poster.
   */
  look?: LookOnPaper | null;
  /**
   * Where the editor's sheet draws what grows with its words. Left out when
   * no sheet was there to measure: the file then has the saved sizes.
   */
  places?: PlacesOnSheet | null;
  // `attribution` (the paid-plan seam) is inherited from
  // ExportContentOptions, which also threads it into the references
  // formatter so the credit entry honours the same seam.
}

export interface PptxExportResult {
  bytes: Uint8Array;
  /** True when the poster exceeded 56 in and was emitted at half size. */
  scaled: boolean;
  /** The user-facing half-size note (also written into the file). */
  note: string | null;
  warnings: string[];
}

/** In every version, on every computer. */
const SHOWN_BY_POWERPOINT = new Set(['png', 'jpg', 'gif']);

// ── block emitters ───────────────────────────────────────────────────

/** The title takes the look's color, and so does a word whose own color would vanish on the banner, as on the sheet. */
function addTitle(slide: PptxGenJS.Slide, b: Block, ctx: Ctx): void {
  const st = ctx.doc.styles.title;
  const { banner, title } = ctx.colors;
  const behind = readColor(st.highlight);
  const isLost = (color?: string) => color !== undefined && banner !== undefined && title !== undefined && isLostOn(banner, `#${color}`);
  const runs = wordsInOneGo(b.content, st.size, ctx, paperUnder(behind, banner ?? ctx.doc.palette.bg)).runs
    .map(({ text, options }) => ({ text, options: { ...options, ...(isLost(options?.color) && { color: undefined, transparency: undefined }) } }));
  slide.addText(orEmptyRun(runs), {
    ...wordBox(b, ctx, undefined, behind),
    ...styleOptions({ ...st, color: title ?? st.color }, ctx, hex(ctx.doc.palette.primary, '111111')),
    align: 'center',
    valign: 'top',
    rotate: normalizeRotation(b.rotation),
  });
}

function addAuthors(slide: PptxGenJS.Slide, b: Block, ctx: Ctx): void {
  const st = ctx.doc.styles.authors;
  const content = deriveAuthorsContent(ctx.doc.authors, ctx.doc.institutions);
  const palette = paletteUnder(ctx.colors, 'authors', ctx.doc.palette);
  const primary = hex(palette.primary, '111111');
  const accent = hex(palette.accent, '0F4C75');
  const muted = hex(palette.muted, '6B7280');
  const runs: PptxGenJS.TextProps[] = [];
  // institutions alone have no numbers, and neither the weight nor the lines of the names
  const isNamed = content.authors.length > 0;

  content.authors.forEach((a, i) => {
    runs.push({ text: (i > 0 ? ', ' : '') + a.name, options: {} });
    if (a.markers.length > 0) {
      runs.push({
        text: a.markers.join(','),
        options: { superscript: true, color: accent, bold: true },
      });
    }
  });
  if (runs.length > 0) runs[runs.length - 1]!.options!.breakLine = true;

  content.affiliations.forEach((aff, i) => {
    const size = pt(st.size * 0.82, ctx.scale);
    if (i > 0) runs.push({ text: ' · ', options: { fontSize: size, color: muted } });
    if (isNamed) runs.push({ text: String(aff.index), options: { superscript: true, fontSize: size, color: muted, bold: true } });
    runs.push({ text: aff.text, options: { fontSize: size, color: muted } });
  });
  if (content.affiliations.length > 0) runs[runs.length - 1]!.options!.breakLine = true;

  if (content.footnote) {
    runs.push({
      text: content.footnote,
      options: { fontSize: pt(st.size * 0.72, ctx.scale), color: muted, italic: true },
    });
  }
  if (runs.length === 0) return;

  slide.addText(runs, {
    ...wordBox(b, ctx),
    fontFace: ctx.font,
    fontSize: pt(st.size, ctx.scale),
    color: primary,
    bold: isNamed && st.weight >= 600,
    align: 'center',
    valign: 'top',
    lineSpacingMultiple: lineSpacing(isNamed ? Math.min(1.2, st.lineHeight) : 1.15),
    rotate: normalizeRotation(b.rotation),
  });
}

function addText(slide: PptxGenJS.Slide, b: Block, ctx: Ctx): void {
  const st = ctx.doc.styles.body;
  const behind = readColor(st.highlight);
  const words = wordsOf(b.content, st.size, ctx, paperUnder(behind, ctx.doc.palette.bg), behind ? 0 : Infinity);
  slide.addText(orEmptyRun(words.runs), {
    ...wordBox(b, ctx, words, behind),
    ...styleOptions(st, ctx, hex(ctx.doc.palette.primary, '111111')),
    align: 'left',
    valign: 'top',
    rotate: normalizeRotation(b.rotation),
  });
}

function addImage(slide: PptxGenJS.Slide, b: Block, ctx: Ctx): void {
  const asset = ctx.assets.get(b.id);
  if (!asset && !b.imageSrc && !b.note && !b.caption) return; // fully empty image block
  const { caption, content, note } = captionSplit(b, ctx);
  const muted = hex(ctx.doc.palette.muted, '6B7280');

  if (asset) {
    // No SVG warning here any more: an SVG, and any other picture that
    // PowerPoint does not show, is a PNG by now (`exportPosterPptx`). If
    // that failed the asset was dropped and the `else` branch below emits a
    // placeholder.
    if (b.crop && (b.crop.top || b.crop.right || b.crop.bottom || b.crop.left)) {
      ctx.warnings.push(
        'An inline image crop is not applied in the PowerPoint export — the full image is included.',
      );
    }
    const fit = b.imageFit ?? 'contain';
    const { asset: photo, turn } = photoToTurn(asset);
    const frame = frameBefore(turn, content);
    slide.addImage({
      data: `${photo.mime};base64,${bytesToBase64(photo.bytes)}`,
      ...frame,
      sizing: fit === 'fill' ? undefined : { type: fit, w: frame.w, h: frame.h },
      rotate: normalizeRotation((b.rotation ?? 0) + turn.degrees),
      flipH: turn.isMirrored,
    });
  } else if (b.imageSrc) {
    ctx.warnings.push('An image could not be loaded — exported as a placeholder box.');
    slide.addText([{ text: 'missing image', options: { color: muted, italic: true } }], {
      ...content,
      align: 'center',
      valign: 'middle',
      fontSize: pt(ctx.doc.styles.body.size, ctx.scale),
      line: { color: muted, width: Math.max(0.5, 1 * ctx.scale), dashType: 'dash' },
    });
  }

  if (caption) {
    addMutedText(slide, captionText(b, ctx, 'Figure'), caption, ctx);
  }
  if (note) {
    addNote(slide, b, note, ctx);
  }
}

/** What the sheet keeps free beside the words of a cell, and above and below them (TableBlock in poster/blocks.tsx), in poster units. */
const CELL = { sides: 4, ends: 2 };

/** That room, in which the marks of a list stand, and the distance of the lines (1.5 is the page's own). */
const cellAsShown = (ctx: Ctx, { outside }: Words): Pick<PptxGenJS.TextPropsOptions, 'margin' | 'lineSpacingMultiple'> => {
  const [ends, right, left] = [CELL.ends, CELL.sides, Math.max(0, CELL.sides - outside)].map((units) => unitsToInches(units) * ctx.scale) as [number, number, number];
  return { margin: [ends, right, ends, left], lineSpacingMultiple: lineSpacing(1.5) };
};

function addTable(slide: PptxGenJS.Slide, b: Block, ctx: Ctx): void {
  const data = b.tableData;
  if (!data || data.rows === 0 || data.cols === 0) return;
  if (b.rotation) {
    ctx.warnings.push('PowerPoint tables cannot rotate — a rotated table was exported upright.');
  }
  const { caption, content, note } = captionSplit(b, ctx);
  const primary = hex(ctx.doc.palette.primary, '111111');
  const { size } = ctx.doc.styles.body;
  /** Of the first row, as in TableBlock (poster/blocks.tsx): so pale that a picture under the table shows. */
  const tint = readColor(`${paletteUnder(ctx.colors, 'table', ctx.doc.palette).accent}0a`);

  const rows: PptxGenJS.TableRow[] = [];
  for (let r = 0; r < data.rows; r++) {
    const row: PptxGenJS.TableCell[] = [];
    for (let c = 0; c < data.cols; c++) {
      // A cell's lines stay lines (`breakLine`): flattening its paragraphs
      // into one run list joined the words either side of an Enter typed
      // in the cell ("Measure ZQEZQF", MEASURED, fix 27,
      // docs/fixes/27-keep-work-safe.md).
      const paper = paperUnder(r === 0 ? tint : null, ctx.doc.palette.bg);
      const words = wordsOf(data.cells[r * data.cols + c] ?? '', size, ctx, paper, CELL.sides);
      const runsCells: PptxGenJS.TableCell[] = words.runs;
      row.push({
        text: runsCells.length > 0 ? runsCells : '',
        options: {
          bold: r === 0 ? true : undefined,
          ...(r === 0 && tint && { fill: asFill(tint) }),
          border: tableCellBorders(data, r, c, ctx.doc.palette, ctx.scale),
          valign: 'middle',
          ...cellAsShown(ctx, words),
        },
      });
    }
    rows.push(row);
  }

  const widths = data.colWidths?.length === data.cols ? data.colWidths : null;
  const colW = Array.from({ length: data.cols }, (_, c) => {
    const pct = widths ? widths[c]! : 100 / data.cols;
    return (content.w * pct) / 100;
  });

  slide.addTable(rows, {
    x: content.x,
    y: content.y,
    w: content.w,
    colW,
    rowH: ctx.places.figures[b.id]?.rows.map((height) => unitsToInches(height) * ctx.scale),
    fontFace: ctx.font,
    fontSize: pt(size, ctx.scale),
    color: primary,
    autoPage: false,
  });

  if (caption) {
    addMutedText(slide, captionText(b, ctx, 'Table'), caption, ctx);
  }
  if (note) {
    addNote(slide, b, note, ctx);
  }
}

function addReferences(slide: PptxGenJS.Slide, b: Block, ctx: Ctx): void {
  const st = ctx.doc.styles.body;
  const accent = hex(paletteUnder(ctx.colors, 'references', ctx.doc.palette).accent, '0F4C75');
  const entries = formatReferencesForExport(ctx.doc.references, ctx.options);
  // A poster with no references: the editor shows only its hint there and
  // the PDF nothing, so the file writes nothing either, not a "References"
  // title over an empty list (record 31).
  if (entries.length === 0) return;
  const entryPt = pt(st.size * 0.88, ctx.scale);
  /** The sheet's room below the title and below each entry, in poster units (RefsBlock in poster/blocks.tsx). */
  const roomBelow = (units: number) => ({ paraSpaceAfter: pt(units, ctx.scale) });
  const runs: PptxGenJS.TextProps[] = [
    { text: 'References', options: { bold: true, color: accent, breakLine: true, ...roomBelow(3) } },
  ];
  /** `setIn` in finishFile.ts turns a stop at the right into the indent that hangs. */
  const hanging = { tabStops: [{ position: unitsToInches(HANGING_INDENT * st.size * 0.88) * ctx.scale, alignment: 'r' as const }] };
  entries.forEach((entry, i) => {
    entry.forEach((piece, at) => {
      runs.push({
        text: piece.text,
        options: {
          italic: piece.italic || undefined,
          fontSize: entryPt,
          breakLine: at === entry.length - 1 && i < entries.length - 1,
          ...roomBelow(2),
          ...hanging,
          transparency: 15, // the sheet draws the entries a little paler
        },
      });
    });
  });
  slide.addText(runs, {
    ...wordBox(b, ctx),
    fontFace: ctx.font,
    fontSize: pt(st.size, ctx.scale),
    color: hex(ctx.doc.palette.primary, '111111'),
    align: 'left',
    valign: 'top',
    lineSpacingMultiple: lineSpacing(1.15),
    rotate: normalizeRotation(b.rotation),
  });
}

// ── entry point ──────────────────────────────────────────────────────

/**
 * Export a poster as an editable .pptx. Throws `PptxSizeLimitError`
 * (from units.ts) when the poster exceeds 112 in — the UI steers
 * the user to the PDF (Save PDF) instead of clipping; the LaTeX export
 * is hidden (config/features.ts LATEX_EXPORT_ENABLED).
 */
export async function exportPosterPptx(
  input: PosterDoc,
  options: PptxExportOptions = {},
): Promise<PptxExportResult> {
  // Paid seam, applied BEFORE assets resolve: the seeded acknowledgement
  // mark is an ordinary locked `logo` block, and the block loop below
  // writes every logo as a picture shape. Dropping it here (and only
  // here) is what makes a paid deck carry no Postr mark at all — the
  // colophon box further down consults the same predicate.
  const doc = stripAckBlock(input, options.attribution);
  const plan = planPptxScale(doc.widthIn, doc.heightIn);
  // Every chart block read off the editor's sheet now, in one pass before
  // anything is awaited, so a scroll or a zoom while the file is built
  // cannot move one (record 31's review round 1, R1-F1); drawn below.
  const drawChart = options.drawChart ?? editorChartPicture;
  const chartDraws = new Map<string, ChartDraw>();
  for (const b of doc.blocks) {
    if (b.type !== 'chart') continue;
    let draw: ChartDraw | null = null;
    try {
      draw = drawChart(b, doc);
    } catch (err) {
      // The poster hidden (Preview) or gone: nothing can be copied, so
      // nothing is written, rather than a file with no charts (review round
      // 2, R2-F1). Any other failure leaves that chart out, with a warning.
      if (err instanceof SheetNotShownError) throw err;
      draw = null;
    }
    if (draw) chartDraws.set(b.id, draw);
  }
  const { assets } = await resolvePosterAssets(doc, options.fetcher);

  // pptxgenjs cannot embed SVG (see rasterizeSvg.ts), and PowerPoint shows
  // nothing for an AVIF or, before 2021, a WebP. Convert each of them to PNG
  // in place BEFORE any slide is drawn, so `addImage` only ever sees a
  // picture that shows. An SVG gets as many dots as its room on the sheet
  // takes at 300 an inch, like a chart: one at a time, each is a canvas of
  // up to 16.8 MP. On conversion failure the asset is dropped (not left as
  // SVG, which would make pptxgenjs throw), so `addImage` emits a
  // missing-image placeholder — because `b.imageSrc` is untouched, its
  // `else` branch fires — instead of aborting the whole export.
  const rasterizeSvg = options.rasterizeSvg ?? browserRasterizeSvg;
  for (const block of doc.blocks) {
    const asset = assets.get(block.id);
    if (!asset || SHOWN_BY_POWERPOINT.has(sniffExt(asset.bytes) ?? '')) continue;
    const [left, top, right, bottom] = options.places?.figures[block.id]?.body ?? [0, 0, block.w, block.h];
    const room = picturePixels((right - left) / PX, (bottom - top) / PX);
    const png = await rasterizeSvg(asset.bytes, room.w, room.h, asset.mime);
    if (png && png.length > 0) {
      assets.set(block.id, { bytes: png, ext: 'png', mime: 'image/png' });
    } else {
      assets.delete(block.id);
    }
  }

  // Each chart block's picture, from what was read above (record 31): one
  // at a time, each picture is a canvas of up to 16.8 MP.
  const chartPictures = new Map<string, ChartPicture>();
  for (const [id, draw] of chartDraws) {
    const picture = await draw(rasterizeSvg).catch(() => null);
    if (picture) chartPictures.set(id, picture);
  }

  // Lazy-load pptxgenjs so it stays out of the main bundle.
  const { default: PptxGen } = await import('pptxgenjs');
  const pptx = new PptxGen();
  pptx.defineLayout({
    name: 'POSTR_POSTER',
    width: plan.slideWidthIn,
    height: plan.slideHeightIn,
  });
  pptx.layout = 'POSTR_POSTER';

  // Theme fonts — `+mj-lt` / `+mn-lt` in ppt/theme/theme1.xml. This is
  // what a NEW shape or slide inherits in PowerPoint, so the poster's
  // family is the default rather than Calibri. Theme COLOURS are not
  // expressible here; `finishFile` puts them in after write.
  //
  // Routed through `safeFontFamily` because pptxgenjs interpolates the
  // name into `typeface="…"` unescaped, and theme1.xml is the first
  // part PowerPoint parses — a stray `&` there breaks the whole file.
  const themeFont = safeFontFamily(doc.fontFamily);
  pptx.theme = { headFontFace: themeFont, bodyFontFace: themeFont };

  // Named layouts, offered in PowerPoint's New Slide / Layout gallery.
  // The first is the empty `POSTER_LAYOUT` used by the poster slide.
  for (const master of buildMasters(doc, plan.slideWidthIn, plan.slideHeightIn, plan.scale)) {
    pptx.defineSlideMaster(master);
  }

  const title = extractPosterTitle(doc) || 'Poster';
  pptx.title = title;
  const authorNames = doc.authors.filter((a) => a.name).map((a) => a.name);
  if (authorNames.length > 0) pptx.author = authorNames.join(', ');
  // Document properties. The generator string goes in `company`
  // (app.xml <Company>) — a free slot that does NOT clobber the
  // half-scale note. core.xml's only writable fields are title /
  // subject / creator / revision, and the first three already carry
  // real poster data, so `dc:subject` is used for the generator ONLY
  // when there is no half-scale note to put there instead.
  pptx.company = attributionDocProperty();
  if (plan.note) {
    // Core-properties note (dc:subject) — survives being emailed
    // onward without the export screen (plan §2 requirement 2).
    // Takes precedence over the generator string.
    pptx.subject = plan.note;
  } else {
    pptx.subject = attributionDocProperty();
  }

  const warnings: string[] = [
    `Fonts are referenced by name, not embedded — install "${doc.fontFamily}" ` +
      `(https://fonts.google.com/specimen/${encodeURIComponent(doc.fontFamily.replace(/ /g, '+'))}) ` +
      'before opening, or PowerPoint will substitute and reflow lines.',
  ];

  const ctx: Ctx = {
    doc,
    font: themeFont,
    scale: plan.scale,
    captionNumbers: computeCaptionNumbers(doc.blocks, doc.widthIn * PX),
    headingNumbers: computeHeadingNumbers(doc.blocks, doc.widthIn * PX),
    assets,
    options,
    colors: options.look?.colors ?? {},
    places: options.places ?? NOT_MEASURED,
    warnings,
  };

  // The poster slide attaches to the deliberately EMPTY
  // `POSTER_LAYOUT`. A layout supplies defaults only, and an empty one
  // has no object to inherit from — so every block below keeps the
  // exact geometry, size and colour it had before masters existed.
  const slide = pptx.addSlide({ masterName: POSTER_LAYOUT });
  // Background: the poster's own fill colour, and nothing else. A look's
  // pieces are shapes above it (look/lookObjects.ts), put in at the end.
  //
  // An earlier build flattened the acknowledgement mark into a
  // generated background IMAGE so it could not be selected or deleted.
  // That worked, and it cost every user the background-colour picker:
  // PowerPoint cannot recolour a picture fill, so a user who never
  // wanted to touch the credit could no longer restyle their poster.
  // The mark is an ordinary picture shape again (see the block loop) —
  // on FREE exports only; `stripAckBlock` at the entry point removes it
  // for paid ones — and this is a plain solid fill.
  slide.background = { color: hex(doc.palette.bg, 'FFFFFF') };

  for (const saved of doc.blocks) {
    // On the sheet, a title with more lines than its block pushes everything else down.
    const b = { ...saved, y: effectiveTop(saved, ctx.places.titleOverflow) };
    switch (b.type) {
      case 'title':
        addTitle(slide, b, ctx);
        break;
      case 'authors':
        addAuthors(slide, b, ctx);
        break;
      case 'heading':
        addHeading(slide, b, ctx);
        break;
      case 'text':
        addText(slide, b, ctx);
        break;
      case 'image':
      case 'logo':
        addImage(slide, b, ctx);
        break;
      case 'table':
        addTable(slide, b, ctx);
        break;
      case 'references':
        addReferences(slide, b, ctx);
        break;
      case 'chart':
        addChart(slide, b, ctx, chartPictures.get(b.id));
        break;
    }
  }

  // Colophon — a real, small, muted text box near the bottom edge.
  // Added last so it layers above the poster background. It is an
  // ordinary shape: the user can click it and press Delete in
  // PowerPoint, which is deliberate — the mark is non-coercive.
  const attributionBox = attributionPptxBox(
    plan.slideWidthIn,
    plan.slideHeightIn,
    options.attribution,
  );
  if (attributionBox) {
    // A small muted logo sits just left of the text (settled 2026-08-06).
    // Same muted PNG as the print colophon; sized to the text so it reads
    // as part of the colophon, not a badge. Like the text box it is an
    // ordinary picture the user can select and delete in PowerPoint.
    const markIn = 0.16; // ~ the text cap height at fontSize 11
    slide.addImage({
      data: colophonMarkPngDataUri(),
      x: attributionBox.x,
      y: attributionBox.y + attributionBox.h - markIn - 0.02,
      w: markIn,
      h: markIn,
    });
    slide.addText([{ text: attributionBox.text, options: {} }], {
      x: attributionBox.x + markIn + 0.04,
      y: attributionBox.y,
      w: attributionBox.w,
      h: attributionBox.h,
      fontFace: themeFont,
      fontSize: attributionBox.fontSize,
      color: hex(doc.palette.muted, '6B7280'),
      align: 'left',
      valign: 'bottom',
    });
  }

  if (plan.note) {
    // Off-slide text box — the in-file warning a supervisor sees
    // when the deck gets forwarded (plan §2 requirement 2).
    slide.addText([{ text: `⚠ ${plan.note}`, options: {} }], {
      x: 0.2,
      y: plan.slideHeightIn + 0.3,
      w: Math.min(plan.slideWidthIn - 0.4, 12),
      h: 1,
      fontSize: 14,
      color: 'C1121F',
      align: 'left',
      valign: 'top',
    });
  }

  // Everything above belongs to slide 1, and the poster export stops
  // there: a poster is a single canvas, so its `.pptx` is a single
  // slide. The empty talk-layout template slides that once followed the
  // poster (an explainer + one slide per named layout) belong to the
  // talk deck, not the poster — `templateSlides.ts` stays for that path
  // to reuse, but the poster no longer appends them.
  //
  // `options.templateSlides` is accepted-but-ignored: it was the seam
  // that turned the appended slides off for the no-regression test, and
  // nothing appends now, so it can only ever be a no-op. Kept so callers
  // that still pass it are not broken; `pptxTemplateSlides.test.ts`
  // pins that it stays inert.

  const written = new Uint8Array((await pptx.write({ outputType: 'arraybuffer' })) as ArrayBuffer);
  const { look } = options;
  const pieces = look ? lookObjects({
    markup: look.markup,
    nameOf: (piece) => pieceName(piece, look.look),
    width: doc.widthIn * PX,
    height: doc.heightIn * PX,
    scale: plan.scale,
  }) : '';
  const bytes = finishFile(written, resolveMasterPalette(doc.palette), pieces);
  return {
    bytes,
    scaled: plan.scaled,
    note: plan.note,
    warnings: [...new Set(warnings)],
  };
}
