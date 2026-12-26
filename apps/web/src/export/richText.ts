/**
 * Rich-text run model for editable exports.
 *
 * Poster text content (title / heading / text blocks, captions,
 * notes, table cells) is stored as sanitized inline HTML produced by
 * `sanitizeHtml.ts` — a tight allowlist of b/strong, i/em, u,
 * s/strike/del, mark, sub, sup, br, span[color|background-color],
 * ol/ul/li plus plain text with entities.
 *
 * Both export writers need that HTML as a flat list of styled runs
 * (PPTX: `<a:r>` run objects; LaTeX: nested inline commands). This
 * parser converts the allowlisted dialect WITHOUT DOMParser so the
 * writers stay pure `PosterDoc → bytes` functions with no DOM
 * dependency (plan §5 — the standalone-pipeline constraint).
 *
 * Unknown `<` sequences are treated as literal text, so legacy
 * plain-text content like "x < y" survives unmangled.
 */
import { mix } from '@/glowup/drawing/colors';
import { listsAsShown, oneListAtATime, type ListPlace, type ListWalker, type OpenText, type ShownListPlace } from './listWalker';

export interface RichRun {
  text: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  sub: boolean;
  sup: boolean;
  /** CSS color value from span[style], null = inherit. */
  color: string | null;
  /** CSS background-color / mark highlight, null = none. */
  highlight: string | null;
}

export interface RichParagraph extends ListPlace {
  runs: RichRun[];
}

/** A line of a text, with its place in the lists as the poster shows them. */
export interface ShownLine extends ShownListPlace {
  runs: RichRun[];
}

interface StyleState {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  sub: boolean;
  sup: boolean;
  color: string | null;
  highlight: string | null;
}

const INITIAL_STATE: StyleState = {
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  sub: false,
  sup: false,
  color: null,
  highlight: null,
};

/** Browser default `<mark>` background. */
const MARK_HIGHLIGHT = '#FFFF00';

/**
 * Tags the sanitizer can emit, plus `div` and `p` — anything else is
 * literal text. A table cell stored its typed HTML unsanitized until fix
 * 27, so a cell saved before it can hold the `<div>` a browser makes for a
 * line started with Enter; this export wrote it out as text
 * ("Measure ZQE<div>ZQF</div>", MEASURED in Chromium, Firefox and WebKit,
 * docs/fixes/27-keep-work-safe.md). Read as a paragraph boundary instead.
 */
const KNOWN_TAGS = new Set([
  'b', 'strong', 'i', 'em', 'u', 's', 'strike', 'del', 'mark',
  'sub', 'sup', 'br', 'span', 'ol', 'ul', 'li', 'div', 'p',
]);

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  // Decoded to a REGULAR space on purpose: U+00A0 breaks pdfLaTeX
  // and buys nothing in an export context.
  nbsp: ' ',
};

/** Decode the entity forms `escapeHtml` / browsers emit. */
export function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (match, body: string) => {
    if (body.startsWith('#x') || body.startsWith('#X')) {
      const code = Number.parseInt(body.slice(2), 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    if (body.startsWith('#')) {
      const code = Number.parseInt(body.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match;
  });
}

interface ParsedTag {
  name: string;
  closing: boolean;
  attrs: string;
  /** Index just past the closing `>`. */
  end: number;
}

/**
 * Try to read a tag at `start` (which points at `<`). Returns null
 * when the text is not a well-formed known tag — caller treats the
 * `<` as literal text.
 */
function readTag(html: string, start: number): ParsedTag | null {
  const close = html.indexOf('>', start);
  if (close === -1) return null;
  const raw = html.slice(start + 1, close).trim();
  if (!raw) return null;
  const closing = raw.startsWith('/');
  const body = (closing ? raw.slice(1) : raw).replace(/\/$/, '').trim();
  const nameMatch = /^([a-zA-Z]+)([\s\S]*)$/.exec(body);
  if (!nameMatch) return null;
  const name = nameMatch[1]!.toLowerCase();
  if (!KNOWN_TAGS.has(name)) return null;
  return { name, closing, attrs: nameMatch[2] ?? '', end: close + 1 };
}

/** Extract color / background-color from a span's attrs string. */
function parseSpanStyle(attrs: string): { color: string | null; highlight: string | null } {
  const styleMatch = /style\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attrs);
  const style = styleMatch?.[1] ?? styleMatch?.[2] ?? '';
  let color: string | null = null;
  let highlight: string | null = null;
  for (const rule of style.split(';')) {
    const idx = rule.indexOf(':');
    if (idx === -1) continue;
    const prop = rule.slice(0, idx).trim().toLowerCase();
    const value = rule.slice(idx + 1).trim();
    if (!value) continue;
    if (prop === 'color') color = value;
    if (prop === 'background-color') highlight = value;
  }
  return { color, highlight };
}

/** Read the `start` attribute off an `<ol>` tag, default 1. */
function parseOlStart(attrs: string): number {
  const m = /start\s*=\s*(?:"(\d{1,4})"|'(\d{1,4})'|(\d{1,4}))/i.exec(attrs);
  const raw = m?.[1] ?? m?.[2] ?? m?.[3];
  const n = raw ? Number.parseInt(raw, 10) : NaN;
  return Number.isFinite(n) && n > 0 ? n : 1;
}

function applyTag(state: StyleState, tag: ParsedTag): StyleState {
  switch (tag.name) {
    case 'b':
    case 'strong':
      return { ...state, bold: true };
    case 'i':
    case 'em':
      return { ...state, italic: true };
    case 'u':
      return { ...state, underline: true };
    case 's':
    case 'strike':
    case 'del':
      return { ...state, strike: true };
    case 'mark':
      return { ...state, highlight: MARK_HIGHLIGHT };
    case 'sub':
      return { ...state, sub: true };
    case 'sup':
      return { ...state, sup: true };
    case 'span': {
      const { color, highlight } = parseSpanStyle(tag.attrs);
      return {
        ...state,
        color: color ?? state.color,
        highlight: highlight ?? state.highlight,
      };
    }
    default:
      return state;
  }
}

const STYLE_TAGS = new Set([
  'b', 'strong', 'i', 'em', 'u', 's', 'strike', 'del', 'mark', 'sub', 'sup', 'span',
]);

/**
 * Parse sanitized inline HTML into paragraphs of styled runs.
 * Paragraph boundaries: `<br>`, literal newlines (the editor renders
 * with `white-space: pre-wrap`), `<li>` items, and `<div>` / `<p>` (a
 * table cell saved before fix 27). Trailing empty
 * paragraphs are dropped; empty input returns [].
 */
export const parseRichText = (html: string): RichParagraph[] => readRichText(html, oneListAtATime);

/** The lines of a text, with its lists as the poster shows them, for PowerPoint files. */
export const linesAsShown = (html: string): ShownLine[] => readRichText(html, listsAsShown);

function readRichText<Place extends ListPlace>(
  html: string,
  walkLists: (text: OpenText) => ListWalker<Place>,
): (Place & { runs: RichRun[] })[] {
  const paragraphs: (Place & { runs: RichRun[] })[] = [];
  let runs: RichRun[] = [];

  /** Style stack — index 0 is the base state. */
  const stack: Array<{ tag: string; state: StyleState }> = [
    { tag: '', state: INITIAL_STATE },
  ];
  const top = (): StyleState => stack[stack.length - 1]!.state;

  const flushParagraph = () => {
    paragraphs.push({ runs, ...lists.placeOfLine() });
    runs = [];
  };
  const lists = walkLists({ hasWords: () => runs.length > 0, endLine: flushParagraph });

  const pushText = (raw: string) => {
    if (!raw) return;
    const state = top();
    const pieces = raw.split('\n');
    pieces.forEach((piece, i) => {
      if (i > 0) flushParagraph();
      if (!piece) return;
      const text = decodeEntities(piece);
      const prev = runs[runs.length - 1];
      if (prev && runsCompatible(prev, state)) {
        runs[runs.length - 1] = { ...prev, text: prev.text + text };
      } else {
        runs.push({ ...state, text });
      }
    });
  };

  let i = 0;
  while (i < html.length) {
    const lt = html.indexOf('<', i);
    if (lt === -1) {
      pushText(html.slice(i));
      break;
    }
    pushText(html.slice(i, lt));
    const tag = readTag(html, lt);
    if (!tag) {
      // Not a known tag — literal `<`.
      pushText('&lt;');
      i = lt + 1;
      continue;
    }
    i = tag.end;

    if (tag.name === 'br') {
      flushParagraph();
      continue;
    }

    // A line in its own block (`a<div>b</div>`, `<div>a</div><div>b</div>`):
    // the text before or inside it ends a paragraph. An empty line,
    // `<div><br></div>`, is the <br>'s paragraph.
    if (tag.name === 'div' || tag.name === 'p') {
      if (runs.length > 0) flushParagraph();
      continue;
    }

    if (tag.name === 'ol' || tag.name === 'ul') {
      if (tag.closing) lists.closeList();
      else if (tag.name === 'ol') lists.openList('ordered', parseOlStart(tag.attrs));
      else lists.openList('unordered', 1);
      continue;
    }

    if (tag.name === 'li') {
      if (tag.closing) lists.closeItem();
      else lists.openItem();
      continue;
    }

    if (STYLE_TAGS.has(tag.name)) {
      if (!tag.closing) {
        stack.push({ tag: tag.name, state: applyTag(top(), tag) });
      } else {
        // Pop the nearest matching frame; tolerate mismatched HTML.
        for (let s = stack.length - 1; s >= 1; s--) {
          if (stack[s]!.tag === tag.name) {
            stack.splice(s, 1);
            break;
          }
        }
      }
    }
  }

  lists.endText();

  // Drop trailing empty paragraphs (a dangling <br> shouldn't emit
  // an empty line in the export).
  while (paragraphs.length > 0 && isEmptyParagraph(paragraphs[paragraphs.length - 1]!)) {
    paragraphs.pop();
  }
  return paragraphs;
}

function isEmptyParagraph(p: Pick<RichParagraph, 'list' | 'runs'>): boolean {
  return p.list === null && p.runs.every((r) => r.text.length === 0);
}

function runsCompatible(run: RichRun, state: StyleState): boolean {
  return (
    run.bold === state.bold &&
    run.italic === state.italic &&
    run.underline === state.underline &&
    run.strike === state.strike &&
    run.sub === state.sub &&
    run.sup === state.sup &&
    run.color === state.color &&
    run.highlight === state.highlight
  );
}

/** Plain-text projection — for alt text, warnings, filenames. */
export function richTextToPlain(paragraphs: RichParagraph[]): string {
  return paragraphs
    .map((p) => p.runs.map((r) => r.text).join(''))
    .join('\n');
}

/**
 * Normalize a CSS color to a 6-digit uppercase hex string (no `#`),
 * the form both LaTeX `[HTML]` and PPTX hex options accept.
 * Alpha channels are dropped. Returns null for unparseable values.
 */
export function cssColorToHex6(value: string | null | undefined): string | null {
  if (!value) return null;
  const v = value.trim().toLowerCase();
  const hexMatch = /^#([0-9a-f]{3,8})$/.exec(v);
  if (hexMatch) {
    const h = hexMatch[1]!;
    if (h.length === 3 || h.length === 4) {
      return (h[0]! + h[0]! + h[1]! + h[1]! + h[2]! + h[2]!).toUpperCase();
    }
    if (h.length === 6 || h.length === 8) {
      return h.slice(0, 6).toUpperCase();
    }
    return null;
  }
  const rgbMatch = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(v);
  if (rgbMatch) {
    const toHex = (raw: string): string => {
      const n = Math.max(0, Math.min(255, Math.round(Number.parseFloat(raw))));
      return n.toString(16).padStart(2, '0');
    };
    return (toHex(rgbMatch[1]!) + toHex(rgbMatch[2]!) + toHex(rgbMatch[3]!)).toUpperCase();
  }
  return null;
}

/** How much of a color covers what lies below it: 0.4 for "#FFEB3B66" and for "rgba(255, 235, 59, 0.4)". */
function strengthOf(css: string): number {
  const [, short, long] = /^#(?:[\da-f]{3}([\da-f])|[\da-f]{6}([\da-f]{2}))$/i.exec(css) ?? [];
  if (short || long) return parseInt(long ?? `${short}${short}`, 16) / 255;
  return Number(/^rgba\(.*,\s*([\d.]+)\s*\)$/i.exec(css)?.[1] ?? 1);
}

/** The six digits of what a see-through color shows on paper of this CSS color; null for one that nobody can see. */
export function colorOnPaper(css: string | null | undefined, paper: string): string | null {
  const [color, strength] = [cssColorToHex6(css), strengthOf((css ?? '').trim())];
  return color && strength > 0 ? cssColorToHex6(mix(`#${cssColorToHex6(paper) ?? 'FFFFFF'}`, `#${color}`, strength)) : null;
}
