/**
 * Core poster data model. Mirrors PRD §Data Model.
 *
 * A `PosterDoc` is the full self-contained snapshot persisted in
 * `posters.data` (jsonb). Asset binaries live in Supabase Storage;
 * only storage paths (not base64) are stored here once Phase 5 ships.
 */
import type { PosterLook } from './glowup';

export type BlockType =
  | 'title'
  | 'authors'
  | 'heading'
  | 'text'
  | 'image'
  | 'logo'
  | 'table'
  | 'references'
  | 'chart';

export type ImageFit = 'contain' | 'cover' | 'fill';

/**
 * Per-edge border toggles used by the "Custom" border preset.
 * Stored alongside TableData so the user's custom layout
 * persists independently of the named presets.
 *
 * Each outer edge AND each inner gap is an INDEPENDENT flag so
 * the user can toggle a single line without affecting the
 * others — matches the visual mockup where clicking any
 * specific gap should only toggle that one line.
 *
 * - `topLine` / `bottomLine` / `leftLine` / `rightLine` — the
 *   four outer edges.
 * - `headerLine` — the horizontal rule under the header row
 *   (row 0 / row 1 separator). Kept as its own flag because
 *   it's the single most common toggle and the bulk "all
 *   horizontal" preset should NOT turn it off.
 * - `innerH[i]` — horizontal rule between row `i` and row
 *   `i + 1`, for i in [1, rows - 2]. `innerH[0]` corresponds
 *   to the gap after the header row. Variable-length array so
 *   tables with 3 or 30 rows both work.
 * - `innerV[i]` — vertical rule between col `i` and col
 *   `i + 1`, for i in [0, cols - 2]. Variable-length.
 *
 * Missing / short arrays default to `true` (line ON) so adding
 * a row to an existing custom table doesn't silently drop
 * previously-visible rules. The TableEditor mockup pads/truncates
 * these to match the current `rows`/`cols` on every render.
 *
 * Named presets (APA, All Lines, etc.) still use a single
 * `outerBorder` boolean on `TableBorderPreset`; the custom
 * schema is richer.
 */
export interface CustomTableBorder {
  topLine: boolean;
  bottomLine: boolean;
  leftLine: boolean;
  rightLine: boolean;
  headerLine: boolean;
  headerBox: boolean;
  /**
   * Horizontal inner lines. `innerH[i]` is the rule below the
   * row with index `i + 1`, so index 0 = the gap below row 1
   * (under the header row in a header-bearing layout — but
   * note that the dedicated `headerLine` flag owns that gap
   * when the header row is row 0. The mockup and renderer
   * treat `innerH[0]` as the gap under row 1).
   */
  innerH: boolean[];
  /**
   * Vertical inner lines. `innerV[i]` is the rule to the
   * right of column `i`, for i in [0, cols - 2].
   */
  innerV: boolean[];
}

export interface TableData {
  rows: number;
  cols: number;
  /** Flat array, row-major: cells[row * cols + col] */
  cells: string[];
  /** Percentage widths per column, null = equal */
  colWidths: number[] | null;
  /** Key into TB_PRESETS or the literal string 'custom' */
  borderPreset: string;
  /**
   * Per-edge overrides used when `borderPreset === 'custom'`.
   * Ignored for named presets. Defaults to an APA-ish layout
   * when the user first switches to custom.
   */
  customBorder?: CustomTableBorder;
}

/**
 * Chart forms the plot picker can produce. The set mirrors the
 * data-shape → form table in docs/plans/2026-07-23-plot-picker-design.md
 * §3 — deterministic recommender, no free-form chart config.
 */
export type ChartForm =
  | 'bar'
  | 'bar-grouped'
  | 'bar-stacked'
  | 'bar-diverging'
  | 'line'
  | 'area'
  | 'scatter'
  | 'histogram'
  | 'box'
  | 'heatmap'
  | 'dumbbell';

export interface ChartColumnDef {
  name: string;
  kind: 'number' | 'category' | 'date';
}

/**
 * Self-contained chart definition stored on a `chart` block. Lives
 * inside `posters.data` JSONB like every other block — no migration.
 *
 * Size caps (enforced at creation time, not here): ≤ 2,000 rows and
 * ≤ 200 KB serialized — a deliberate guard against the base64-in-JSONB
 * performance mistake paid for once already.
 *
 * Colors are palette *slots* (e.g. 'accent', 'accent2'), not hex.
 * The renderer resolves slots against `PosterDoc.palette` at render
 * time so restyling the poster restyles every chart. Slot order is
 * fixed per chart: series identity is stable — filtering or
 * re-forming never recolors survivors.
 */
export interface ChartSpec {
  version: 1;
  form: ChartForm;
  data: {
    columns: ChartColumnDef[];
    /** Row-major values, aligned with `columns`. */
    rows: (string | number | null)[][];
  };
  encoding: {
    x?: string;
    y?: string;
    series?: string;
    value?: string;
  };
  options: {
    legend: boolean;
    sort: 'value' | 'label' | 'none';
    horizontal: boolean;
    directLabel: 'auto' | 'none';
  };
  /** Palette slot names resolved against `PosterDoc.palette`. */
  paletteSlots: string[];
  /**
   * Optional override: when set, the chart's CATEGORICAL series fills
   * come from the fixed CVD-tested science palette with this id
   * (see charts/seriesPalettes.ts) instead of from `paletteSlots`.
   * That chart is then pinned to the tested set and is immune to
   * poster restyle for its series fills — a deliberate, per-chart
   * opt-out of the "restyle poster → restyle charts" invariant.
   *
   * Sequential (heatmap) and diverging (Likert) ramps ignore this and
   * always follow `paletteSlots`. Unset (the default, and every chart
   * created before this field) = full slot-based colouring. A stale id
   * (palette no longer in the file) falls back to slots, visibly.
   *
   * Optional (not `| null`) so pre-existing specs stay valid without a
   * migration — same reasoning as `paletteSlots`.
   */
  seriesPaletteId?: string;
  title?: string;
  xLabel?: string;
  yLabel?: string;
}

export interface Block {
  id: string;
  type: BlockType;
  /** Left position in poster coordinate units (1 unit = 1/10 inch) */
  x: number;
  y: number;
  w: number;
  /** Height (ignored for headings — auto-sized) */
  h: number;
  /** Text content (title, heading, text) */
  content: string;
  /**
   * The grey prompt an empty block shows on the canvas, as PowerPoint's
   * "Click to add text" does: a template text block's guidance sentence, or
   * a table's hint in its first body cell. Optional; a block without one
   * shows its type's default prompt. Never the block's text: it is not
   * printed, exported or counted as content (record 29,
   * docs/fixes/29-mvp-simplify.md; bounded-designs.md §3.1 rule 6).
   */
  prompt?: string;
  /** Storage path (post Phase 5) or base64 data URL (during prototype port) */
  imageSrc: string | null;
  imageFit: ImageFit;
  tableData: TableData | null;
  /**
   * Chart definition for `chart` blocks. Optional (rather than
   * `ChartSpec | null` like `tableData`) so every block created
   * before charts existed remains valid without a migration.
   * Undefined / null on non-chart blocks.
   */
  chartSpec?: ChartSpec | null;
  /**
   * Rotation in degrees, clockwise, around the block's center.
   * Optional — undefined or 0 means axis-aligned (the default for
   * every block created before this field existed). Applied as a
   * CSS `transform: rotate()` on the BlockFrame and does NOT change
   * the block's (x, y, w, h) bounding box in poster coordinates.
   * Resize handles transform the screen-space pointer delta into
   * the block's local rotated frame so drag math stays intuitive.
   */
  rotation?: number;
  /**
   * Caption/title text shown alongside image and table blocks. The
   * number prefix ("Figure 1.", "Table 2.") is auto-computed from
   * reading order (top-to-bottom, left-to-right) and prepended at
   * render time, so the user only stores the descriptive text.
   * Empty string / undefined = no caption rendered.
   */
  caption?: string;
  /**
   * Where the caption renders relative to the block frame.
   * - `top` (default) — title-over-figure layout, the convention
   *   most academic poster designers reach for first
   * - `bottom` — classic figure caption placement
   * - `left` / `right` — side captions for portrait figures
   * - `none` — hide the caption + number entirely
   */
  captionPosition?: 'top' | 'bottom' | 'left' | 'right' | 'none';
  /**
   * Pixel gap between the caption and the block's content. Applied
   * as a flex `gap` on the CaptionWrapper so it works for all four
   * positions (top/bottom/left/right) with no extra math. Defaults
   * to 6 px; the editor slider clamps to 0–24.
   */
  captionGap?: number;
  /**
   * Optional footnote / note rendered below the block content for
   * figures and tables. Supports the academic-markdown dialect
   * (`**bold**`, `*italic*`, `^super^`, auto-superscript of `*†‡§¶#`
   * attached to a word) via the TableEditor / CaptionEditor Format
   * button. Stored as HTML so the renderer can pass it through
   * `dangerouslySetInnerHTML` without re-parsing on each frame.
   */
  note?: string;
  /**
   * Inline crop applied to image blocks via `clip-path: inset()`.
   * Each value is a percentage 0..50 (a 50% top crop hides the top
   * half of the image). The original `imageSrc` is preserved — undo
   * with one click by clearing this field.
   *
   * `imageFit` still controls how the cropped image fits inside the
   * block frame (contain / cover / fill).
   *
   * Ignored on non-image / non-logo blocks.
   */
  crop?: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
  /**
   * Marks a block the editor placed and the user may not remove.
   *
   * Semantics are deliberately narrow: a locked block is fully
   * MOVABLE, RESIZABLE and RESTYLEABLE — drag it, scale it, recolor
   * it, send it behind another block. The single thing it refuses is
   * DELETION. Everything else about it is the user's poster to
   * arrange, which is what keeps it an acknowledgement rather than a
   * watermark stapled to a fixed corner.
   *
   * Optional, and only ever `true` — a block without the field is
   * unlocked. That keeps every poster document written before this
   * field existed valid as-is, so there is no migration: `locked`
   * is absent on all of them and `!b.locked` reads false.
   *
   * Enforcement lives at each delete site (keyboard handler, context
   * menu, group delete) rather than in the type, because TypeScript
   * cannot stop `blocks.filter()`. The type is the marker; the call
   * sites are the lock.
   */
  locked?: true;
}

export type FontWeight = 300 | 400 | 500 | 600 | 700 | 800;

export interface TypeStyle {
  /** Font size in poster coordinate units */
  size: number;
  weight: FontWeight;
  italic: boolean;
  /** CSS line-height multiplier (1.0–3.0) */
  lineHeight: number;
  /** Hex color override, null = use palette */
  color: string | null;
  /** Background highlight color, null = none */
  highlight: string | null;
}

export type StyleLevel = 'title' | 'heading' | 'authors' | 'body';

export type Styles = Record<StyleLevel, TypeStyle>;

export interface Palette {
  bg: string;
  primary: string;
  accent: string;
  accent2: string;
  muted: string;
  headerBg: string;
  headerFg: string;
}

export type HeadingBorder = 'none' | 'bottom' | 'left' | 'box' | 'thick';
export type HeadingAlign = 'left' | 'center';

export interface HeadingStyle {
  border: HeadingBorder;
  fill: boolean;
  align: HeadingAlign;
}

export interface Institution {
  id: string;
  name: string;
  dept?: string;
  location?: string;
}

export interface Author {
  id: string;
  name: string;
  /** References to Institution.id values (multi-affiliation supported) */
  affiliationIds: string[];
  isCorresponding: boolean;
  equalContrib: boolean;
}

/** An article in a journal, a chapter in a book, or a work that stands alone: a book, a report, a thesis, a web page. */
export type ReferenceKind = 'article' | 'chapter' | 'whole';

/** The fields from `kind` to `url` came on December 25, 2026: posters from before have none of them. */
export interface Reference {
  id: string;
  /** "Last, First" each. A group, such as "World Health Organization", stands in full. */
  authors: string[];
  /** Or what stands in its place: "2024, May 1", "in press". */
  year?: string;
  /** Of a work that stands alone, with what follows it upright: "The sleeping cat (2nd ed.)". */
  title?: string;
  /** The journal, or the book that a chapter is in. */
  journal?: string;
  kind?: ReferenceKind;
  volume?: string;
  issue?: string;
  /** "45-67", or an article number such as "e87445". */
  pages?: string;
  /** Of the book that a chapter is in, as `authors`. */
  editors?: string[];
  /** Or the university of a thesis, or the site of a web page. */
  publisher?: string;
  url?: string;
  doi?: string;
  /**
   * Pre-formatted citation string — set when the user pasted a
   * fully-formatted reference block from a manuscript. When this
   * is present, citation formatters keep its words instead of
   * composing fields, so the user's existing APA / Vancouver /
   * custom format stays intact.
   */
  rawText?: string;
}

/** Snapshot persisted in `posters.data` — self-contained. */
export interface PosterDoc {
  /** Document schema version — bump on breaking changes */
  version: 1;
  widthIn: number;
  heightIn: number;
  blocks: Block[];
  fontFamily: string;
  palette: Palette;
  styles: Styles;
  headingStyle: HeadingStyle;
  institutions: Institution[];
  authors: Author[];
  references: Reference[];
  /** The Glow up look it wears; absent = the plain poster. Read it through `readLook` (apps/web/src/glowup/look.ts). */
  look?: PosterLook;
}
