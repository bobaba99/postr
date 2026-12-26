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

/** How a browser shows the words of a `<mark>`, whatever color the words around them have. */
const MARKED = { highlight: '#FFFF00', color: '#000000' };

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
      return { ...state, ...MARKED };
    case 'sub':
      return { ...state, sub: true };
    case 'sup':
      return { ...state, sup: true };
    case 'span': {
      const { color, highlight } = parseSpanStyle(tag.attrs);
      return {
        ...state,
        color: readColor(color) ? color : state.color,
        highlight: paintedOn(highlight, state.highlight),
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

/** A color in the six digits that the files take, and how much of it covers what lies below: 0.4 for "#FFEB3B66". */
export interface SeeThrough {
  digits: string;
  strength: number;
}

const inDigits = (...channels: number[]): string =>
  channels.map((channel) => Math.round(Math.max(0, Math.min(255, channel))).toString(16).padStart(2, '0')).join('').toUpperCase();

/**
 * A color as the poster can have it: "#fe4", "#FFEB3B66", "rgb(255, 235, 59)", "rgba(100%, 92%, 23%, 40%)". Null for one
 * that nobody can see, and for words such as "inherit", which leave what is there.
 */
export function readColor(css: string | null | undefined): SeeThrough | null {
  const [, hex, parts] = /^(?:#([\da-f]+)|rgba?\(([^()]*)\))$/i.exec(css?.trim() ?? '') ?? [];
  // the short form has each digit once
  const pairs = hex && hex.length < 5 ? [...hex].map((digit) => digit + digit) : hex?.match(/..?/g);
  const shares = pairs ? pairs.map((pair) => (pair.length === 2 ? parseInt(pair, 16) / 255 : NaN))
    : (parts ?? '').trim().split(/[\s,/]+/).map((part, i) => (part.endsWith('%') ? Number(part.slice(0, -1)) / 100 : Number(part) / (i < 3 ? 255 : 1)));
  const [red, green, blue, strength = 1] = shares as [number, number, number, number?];
  if (shares.length < 3 || shares.length > 4 || shares.some(Number.isNaN) || strength <= 0) return null;
  return { digits: inDigits(red * 255, green * 255, blue * 255), strength: Math.min(1, strength) };
}

/** Two colors on each other as one, which lets as much through as both. */
export function onTop(upper: SeeThrough, lower: SeeThrough): SeeThrough {
  const strength = upper.strength + lower.strength * (1 - upper.strength);
  return { digits: mix(`#${lower.digits}`, `#${upper.digits}`, upper.strength / strength).slice(1).toUpperCase(), strength };
}

/** A color inside a span that has one, as a browser paints them: on each other. */
function paintedOn(inner: string | null, outer: string | null): string | null {
  const [upper, lower] = [readColor(inner), readColor(outer)];
  if (!upper || !lower) return upper ? inner : outer;
  const { digits, strength } = onTop(upper, lower);
  return `#${digits}${inDigits(strength * 255)}`;
}

/** The six digits of a CSS color, whatever it lets through: the form that LaTeX and PowerPoint take. */
export const cssColorToHex6 = (css: string | null | undefined): string | null => readColor(css)?.digits ?? null;

/** The six digits of what a color shows on paper of this CSS color. */
export const colorOnPaper = (color: SeeThrough | null, paper: string): string | null =>
  color && onTop(color, readColor(paper) ?? { digits: 'FFFFFF', strength: 1 }).digits;
