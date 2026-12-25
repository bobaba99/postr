/** Learning and books: a green bookworm with round glasses crawls out of an open book. */
import { WHITE, mix, rgbOf, shadingFor } from '../drawing/colors';
import type { Shading } from '../drawing/colors';
import { smile } from '../drawing/face';
import { filled, round2 } from '../drawing/svg';
import type { BorderContext, DrawContext, SceneryObject, SceneryTones, Topic } from '../drawing/types';
import type { LookColors } from '@postr/shared';

const COLORS: LookColors = {
  main: '#FF9F80', dark: '#3A1230', night: '#3A1230', bright: '#2E6FBF', chart: '#1F5FA8', chart2: '#2F7D5B',
};

// ── Colors that keep the books apart from what is behind them ──

/** Two colors this close (in steps of red, green and blue) look like one. */
const SAME_COLOR_DISTANCE = 75;

function looksLike(a: string, b: string): boolean {
  const [first, second] = [rgbOf(a), rgbOf(b)];
  return Math.hypot(first[0] - second[0], first[1] - second[1], first[2] - second[2]) < SAME_COLOR_DISTANCE;
}

/** A book never takes the color of the banner: then the look's other color steps in. */
const unlikeBanner = (color: string, other: string, banner: string | null) => (looksLike(color, banner ?? WHITE) ? other : color);

const litSide = (color: string, colors: LookColors) => shadingFor(colors)(color)[0] ?? color;
const shadedSide = (color: string, colors: LookColors) => shadingFor(colors)(color)[1] ?? color;

interface PageColors {
  paper: string;
  shade: string;
}

/** Pages are white on a banner; on white paper they take a tint of the main color. */
function pageColors(colors: LookColors, banner: string | null): PageColors {
  const paper = banner ? WHITE : mix(colors.main, WHITE, 0.72);
  return { paper, shade: shadedSide(paper, colors) };
}

// ── A closed book on its side ──

interface BookShape {
  length: number;
  thickness: number;
  coverThickness: number;
  /** How far the cover stands out over the pages. */
  overhang: number;
  /** How wide the lit edge of the cover is. */
  litEdge: number;
}

const LARGE_COVER = { coverThickness: 2.4, overhang: 1.7, litEdge: 1 };
const SMALL_COVER = { coverThickness: 1.3, overhang: 1, litEdge: 0.6 };

/** The whole cover from the side: a round spine on the left, an upper and a lower board with a gap for the pages. */
function coverPath({ length, thickness, coverThickness, overhang }: BookShape): string {
  const half = thickness / 2;
  const pagesEnd = round2(length - overhang);
  const pagesTop = coverThickness - thickness;
  const upperSpine = `M0 ${round2(-half)}C0 ${round2(-thickness * 0.8)} ${round2(half * 0.3)} ${-thickness} ${round2(half)} ${-thickness}`;
  const upperBoard =
    `H${round2(length - 0.9)}Q${length} ${-thickness} ${length} ${round2(-thickness + 0.9)}V${round2(pagesTop - 0.6)}` +
    `Q${length} ${round2(pagesTop)} ${round2(length - 0.6)} ${round2(pagesTop)}H${pagesEnd}`;
  const lowerBoard =
    `V${-coverThickness}H${round2(length - 0.6)}Q${length} ${-coverThickness} ${length} ${round2(0.6 - coverThickness)}` +
    `V-.9Q${length} 0 ${round2(length - 0.9)} 0H${round2(half)}`;
  const lowerSpine = `C${round2(half * 0.3)} 0 0 ${round2(-thickness * 0.2)} 0 ${round2(-half)}Z`;
  return upperSpine + upperBoard + lowerBoard + lowerSpine;
}

/** The light on the cover: up around the spine and along the upper edge, then back a little further in. */
function litCoverPath({ length, thickness, litEdge }: BookShape): string {
  const half = thickness / 2;
  const innerSpine = round2(litEdge * 1.4);
  const start = `${round2(half * 0.7)}-.2`;
  const outward =
    `C${round2(half * 0.2)} ${round2(-thickness * 0.06)} 0 ${round2(-thickness * 0.26)} 0 ${round2(-half)}` +
    `C0 ${round2(-thickness * 0.8)} ${round2(half * 0.3)} ${-thickness} ${round2(half)} ${-thickness}`;
  const upperEdge =
    `H${round2(length - 0.9)}Q${length} ${-thickness} ${length} ${round2(litEdge - thickness)}H${round2(half + litEdge * 0.4)}`;
  const inward =
    `C${round2(half * 0.5 + litEdge * 0.8)} ${round2(litEdge - thickness)} ${innerSpine} ${round2(-thickness * 0.76)} ${innerSpine} ${round2(-half)}` +
    `C${innerSpine} ${round2(-thickness * 0.3)} ${round2(half * 0.3 + litEdge * 0.8)} ${round2(-thickness * 0.12)} ${start}Z`;
  return `M${start}${outward}${upperEdge}${inward}`;
}

/** The shade along the lower edge of the cover. */
function shadedCoverPath({ length, thickness, litEdge }: BookShape): string {
  const half = thickness / 2;
  const curve = `C${round2(half * 0.8)} 0 ${round2(half * 0.6)} ${round2(-litEdge * 0.3)} ${round2(half * 0.45)} ${-litEdge}`;
  return `M${round2(half)} 0${curve}H${length}V-.9Q${length} 0 ${round2(length - 0.9)} 0Z`;
}

/** The pages between the boards, with the shadow of the upper board and one soft line. */
function pagesBetween({ length, thickness, coverThickness, overhang, litEdge }: BookShape, pages: PageColors): string {
  const half = thickness / 2;
  const end = round2(length - overhang);
  const top = round2(coverThickness - thickness);
  const bulge = round2(half - 1);
  const block =
    `M${end} ${top}H${round2(half + 0.6)}C${bulge} ${round2(-thickness * 0.62)} ${bulge} ${round2(-thickness * 0.38)} ` +
    `${round2(half + 0.6)} ${-coverThickness}H${end}Z`;
  const shadow = `M${end} ${top}H${round2(half + 0.6)}L${round2(half)} ${round2(coverThickness - thickness + litEdge)}H${end}Z`;
  const lineHeight = round2(-coverThickness - (thickness - 2 * coverThickness) * 0.3);
  const softLine = `M${end} ${lineHeight}H${round2(half + 1.8)}v${round2(-litEdge * 0.8)}H${end}Z`;
  return filled(block, pages.paper) + filled(shadow + softLine, pages.shade);
}

interface ClosedBook {
  /** The lower left corner. */
  x: number;
  y: number;
  shape: BookShape;
  cover: string;
  pages: PageColors;
  shading: (fill: string) => Shading;
  /** The spine is on the right. */
  flipped?: boolean;
}

function closedBook({ x, y, shape, cover, pages, shading, flipped = false }: ClosedBook): string {
  const [lit, shaded] = shading(cover);
  const place = flipped
    ? `translate(${round2(x + shape.length)} ${round2(y)}) scale(-1 1)`
    : `translate(${round2(x)} ${round2(y)})`;
  const light = filled(litCoverPath(shape), lit ?? cover);
  const shade = shaded ? filled(shadedCoverPath(shape), shaded) : '';
  return `<g data-flat="1" transform="${place}">${filled(coverPath(shape), cover)}${light}${shade}${pagesBetween(shape, pages)}</g>`;
}

// ── The bookworm, standing ──

/** A round part of the worm. */
const ball = (x: number, y: number, radius: number, color: string, height = radius) =>
  `<ellipse cx="${x}" cy="${y}" rx="${radius}" ry="${height}" fill="${color}"/>`;

interface Glasses {
  /** The middle of the bridge between the lenses. */
  x: number;
  y: number;
  radius: number;
  gap: number;
  rimWidth: number;
}

/** The worm's glasses are dark; on a dark worm they take the main color. */
const rimColor = (body: string, colors: LookColors) => (looksLike(body, colors.dark) ? colors.main : colors.dark);

/** One lens is the white of an eye. Pupil and glint are those of drawing/face.ts, turned toward the title. */
function lens(centerX: number, { y, radius, rimWidth }: Glasses, rim: string, colors: LookColors): string {
  const faceEyeRadius = 6.4; // half the width of the eye in drawing/face.ts
  const size = (radius - rimWidth / 2) / faceEyeRadius;
  const shadeRadius = radius * 0.97;
  const shadeStart = `${round2(0.809 * shadeRadius)} ${round2(-0.588 * shadeRadius)}`;
  const shadeEnd = `${round2(-0.766 * shadeRadius)} ${round2(0.643 * shadeRadius)}`;
  const shade =
    `M${shadeStart}C${round2(radius * 0.86)} ${round2(radius * 0.3)} ${round2(radius * 0.1)} ${round2(radius * 0.86)} ${shadeEnd}` +
    `A${round2(shadeRadius)} ${round2(shadeRadius)} 0 0 0 ${shadeStart}Z`;
  const pupil = `<circle cx="${round2(-1.8 * size)}" cy="${round2(0.6 * size)}" r="${round2(3.5 * size)}" fill="${colors.dark}"/>`;
  const glint = `<circle cx="${round2(-2.95 * size)}" cy="${round2(-0.7 * size)}" r="${round2(1.15 * size)}" fill="${WHITE}"/>`;
  return (
    `<g transform="translate(${round2(centerX)} ${round2(y)})"><circle r="${radius}" fill="${WHITE}"/>${filled(shade, shadedSide(WHITE, colors))}` +
    `${pupil}${glint}<circle r="${radius}" fill="none" stroke="${rim}" stroke-width="${rimWidth}"/></g>`
  );
}

function glasses(shape: Glasses, body: string, colors: LookColors): string {
  const { x, y, radius, gap, rimWidth } = shape;
  const rim = rimColor(body, colors);
  const toLens = radius + gap / 2;
  const halfBridge = round2(gap / 2 + rimWidth * 0.2);
  const bridgeY = y - radius * 0.2;
  const bridge = `M${round2(x - halfBridge)} ${round2(bridgeY)}Q${round2(x)} ${round2(bridgeY - gap * 0.5)} ${round2(x + halfBridge)} ${round2(bridgeY)}`;
  const lenses = lens(x - toLens, shape, rim, colors) + lens(x + toLens, shape, rim, colors);
  return `<g data-flat="1">${lenses}<path d="${bridge}" fill="none" stroke="${rim}" stroke-width="${rimWidth}"/></g>`;
}

/** The bookmark hangs at least this far out, by the end of the closed book. */
const NEAREST_MARGIN = 20;
/** Beyond this the page margin is too far away for the bookmark to get there. */
const FARTHEST_MARGIN = 32;
const LONGEST_BOOKMARK = 40;

/** The bookmark: out of the book, over the ledge and down the page margin. Where the margin is far away only a short end shows. */
function bookmark({ colors, reach, hang }: DrawContext): string {
  const color = colors.bright;
  const lit = litSide(color, colors);
  const margin = Math.max(NEAREST_MARGIN, reach);
  if (margin > FARTHEST_MARGIN) {
    return `<path data-flat="1" d="M18-6.8C21-6.8 22.6-5.4 26-4.8L24.2-2.5L25.4 0C22-.6 20.4-2.6 18-2.6Z" fill="${color}"/><path d="M19-6.1C21.4-6 22.8-4.7 25-4.3" fill="none" stroke="${lit}" stroke-width="1.1"/>`;
  }
  const overLedge = `M12-4.8H${round2(margin - 4.6)}C${round2(margin - 1.4)}-4.8 ${round2(margin)}-1.2 ${round2(margin)} 5`;
  const left = round2(margin - 2.1);
  const right = round2(margin + 2.1);
  const end = Math.min(LONGEST_BOOKMARK, hang);
  const hanging = `M${left} 4.8H${right}V${round2(end)}L${round2(margin)} ${round2(end - 3)}L${left} ${round2(end)}Z`;
  const shade = `M${round2(margin + 1)} 8L${right} 4V${round2(end)}L${round2(margin + 1)} ${round2(end - 1.6)}Z`;
  // The fold over the ledge catches the light.
  const light = `<path d="${overLedge}" transform="translate(.5 -1.2)" fill="none" stroke="${lit}" stroke-width="1.1" stroke-linecap="round"/>`;
  return `<g data-flat="1"><path d="${overLedge}" fill="none" stroke="${color}" stroke-width="4.2"/>${filled(hanging, color)}${filled(shade, shadedSide(color, colors))}${light}</g>`;
}

/** The open book the worm comes out of: two halves of pages above a cover with a white diamond on either side. */
function openBook(cover: string, pages: PageColors, colors: LookColors): string {
  const halfOfPages =
    filled('M0-3.6C2.4-8.4 6.6-10.8 12.6-10.8C18.4-10.8 23.4-9.6 26.8-7.8V-4H0Z', pages.paper) +
    filled('M0-3.6C2.4-8.4 6.6-10.8 12.6-10.8C7.8-9.4 4.6-7.2 3-3.6Z', pages.shade);
  const wholeCover = filled(
    'M0-4.2C7-5.2 20-5.4 27.2-5.2Q28-5.2 28-4.4V-.8Q28 0 27.2 0H-27.2Q-28 0-28-.8V-4.4Q-28-5.2-27.2-5.2C-20-5.4-7-5.2 0-4.2Z',
    cover,
  );
  const litEdge = filled(
    'M0-4.2C7-5.2 20-5.4 27.2-5.2Q28-5.2 28-4.4V-4.1C20-4.3 7-4.1 0-3.1C-7-4.1-20-4.3-28-4.1V-4.4Q-28-5.2-27.2-5.2C-20-5.4-7-5.2 0-4.2Z',
    litSide(cover, colors),
  );
  const shadedEdge = filled('M-28-1.1H28V-.8Q28 0 27.2 0H-27.2Q-28 0-28-.8Z', shadedSide(cover, colors));
  const diamonds = filled('M13.6-4.2L16.6-2.5L13.6-.8L10.6-2.5ZM-13.6-4.2L-10.6-2.5L-13.6-.8L-16.6-2.5Z', WHITE);
  return `<g transform="translate(-3 -9.4)" data-flat="1">${halfOfPages}<g transform="scale(-1 1)">${halfOfPages}</g>${wholeCover}${litEdge}${shadedEdge}${diamonds}</g>`;
}

/** The bookworm crawls out of an open book that lies on a closed one. */
function standingBookworm(context: DrawContext): string {
  const { body, line, colors, onDark, banner } = context;
  const pages = pageColors(colors, banner);
  const lowerCover = onDark ? colors.main : unlikeBanner(colors.dark, colors.main, banner);
  const upperCover = unlikeBanner(colors.bright, colors.main, banner);
  const lowerBook = closedBook({
    x: -28.4, y: 0, shape: { length: 49.6, thickness: 9.4, ...LARGE_COVER }, cover: lowerCover, pages, shading: shadingFor(colors),
  });
  const belly = `<path data-flat="1" d="M-12-22H6V-12H-12Z" fill="${shadedSide(body, colors)}"/>`;
  const back = ball(-20.5, -19, 6.4, body) + ball(-12, -22.4, 8, body) + ball(-1.6, -24.8, 9.4, body) + ball(8.8, -27, 10.6, body);
  const feelers = `<path d="M9-53C9-56.4 8.4-58.7 7.2-60.6M16.4-53C16.4-56.4 17-58.7 18.2-60.6" fill="none" stroke="${body}" stroke-width="2.2" stroke-linecap="round"/>`;
  const feelerTips = ball(6.9, -61.8, 2.5, body) + ball(18.5, -61.8, 2.5, body);
  const head = ball(10.8, -42.4, 14.4, body, 13.6);
  const face = glasses({ x: 9.6, y: -43.6, radius: 6.3, gap: 2.4, rimWidth: 1.5 }, body, colors) + smile(9.6, -33.4, 4.6, line);
  return `${bookmark(context)}
  ${lowerBook}
  ${belly}${back}
  ${feelers}${feelerTips}
  ${head}
  ${face}
  ${openBook(upperCover, pages, colors)}`;
}

// ── Close-up ──

/** The bookworm looks over the top of its own big book, its back curling away behind. */
function largeBookworm({ body, line, colors }: DrawContext): string {
  const back = ball(47, -8.6, 11.6, body) + ball(35, -11, 16, body);
  const feelers = `<path d="M-10-42C-11-45-13-46.2-16-46.2M10-42C11-45 13-46.2 16-46.2" fill="none" stroke="${body}" stroke-width="2.8" stroke-linecap="round"/>`;
  const feelerTips = ball(-17.6, -46, 3.2, body) + ball(17.6, -46, 3.2, body);
  const head = filled('M-35 4C-36.4-5-36.6-12-35.6-18.8C-33.4-35.8-19-45.4 0-45.4S33.4-35.8 35.6-18.8C36.6-12 36.4-5 35 4Z', body);
  const face = glasses({ x: -1.4, y: -27.4, radius: 12, gap: 6, rimWidth: 2.6 }, body, colors) + smile(-1.4, -13.2, 6.4, line);
  return `${back}
  ${feelers}${feelerTips}
  ${head}
  ${face}`;
}

/** Its book stands in front of the ledge, both covers toward the reader. */
function largeOpenBook({ colors }: DrawContext): string {
  const { dark, main } = colors;
  const halfOfPages =
    `<path d="M0-3C5.4-10.4 13-13.4 25-13.4C37-13.4 48-11.7 57.6-9V0H0Z" fill="${WHITE}" stroke="${dark}" stroke-width="2" stroke-linejoin="round"/>` +
    filled('M3.6-4.6C8-9.8 14.8-12.5 25-12.5C17.4-10.8 11.4-8.2 8.4-4.6Z', shadedSide(WHITE, colors)) +
    `<path d="M9.6-5.4C13-8.6 18-10.1 26-10.1C37-10.1 47.4-8.6 56.6-6.1" fill="none" stroke="${dark}" stroke-width="1"/>`;
  const pages = `<g data-flat="1">${halfOfPages}<g transform="scale(-1 1)">${halfOfPages}</g></g>`;
  const covers = filled(
    'M0-4.2C10-6.6 42-7 58.6-6.4Q60.2-6.3 60.2-4.7V3Q60.2 4.6 58.6 4.6H-58.6Q-60.2 4.6-60.2 3V-4.7Q-60.2-6.3-58.6-6.4C-42-7-10-6.6 0-4.2Z',
    dark,
  );
  const spine = `<path d="M-1.4-2.4V4.6M1.4-2.4V4.6" stroke="${litSide(dark, colors)}" stroke-width=".9"/>`;
  const diamonds = filled('M31-4.4L36.4-.8L31 2.8L25.6-.8ZM-31-4.4L-25.6-.8L-31 2.8L-36.4-.8Z', main);
  return pages + covers + spine + diamonds;
}

// ── Heading icon and bottom border ──

const openBookIcon = (color: string) =>
  `<g fill="${color}"><path d="M-.5-3.9C-2-5.1-4-5.4-5.9-5.1V2.2C-4 1.9-2 2.2-.5 3.4Z"/><path d="M.5-3.9C2-5.1 4-5.4 5.9-5.1V2.2C4 1.9 2 2.2 .5 3.4Z"/><path d="M-5.9 3.3C-3.8 3-1.8 3.3 0 4.6C1.8 3.3 3.8 3 5.9 3.3V4.6C3.8 4.3 1.8 4.6 0 5.9C-1.8 4.6-3.8 4.3-5.9 4.6Z"/></g>`;

/** The board the small books stand on. Their heights are shares of `bookHeight`. */
interface Shelf {
  top: number;
  bookHeight: number;
}

/** A standing book; `bands` are white stripes across its spine, at shares of its height. */
function uprightBook({ top, bookHeight }: Shelf, x: number, width: number, height: number, bands: readonly number[] = []): string {
  const stripes = bands.map(
    (band) => `<rect x="${round2(x - 0.1)}" y="${round2(top - bookHeight * height * band)}" width="${round2(width + 0.2)}" height=".5" fill="${WHITE}"/>`,
  );
  return `<path d="M${round2(x)} ${round2(top + 0.2)}V${round2(top - bookHeight * height)}h${width}V${round2(top + 0.2)}Z"/>${stripes.join('')}`;
}

const leaningBook = ({ top, bookHeight }: Shelf, x: number) =>
  `<path d="M${round2(x + 1.5)} ${round2(top + 0.1)}L${round2(x)} ${round2(top - bookHeight * 0.82)}L${round2(x + 1.8)} ${round2(top - bookHeight * 0.9)}L${round2(x + 3.4)} ${round2(top + 0.1)}Z"/>`;

/** A lying book; `above` is how high it lies over the shelf. */
const flatBook = ({ top, bookHeight }: Shelf, x: number, width: number, height: number, above: number) =>
  `<rect x="${round2(x)}" y="${round2(top - bookHeight * (above + height))}" width="${width}" height="${round2(bookHeight * height)}" rx=".4"/>`;

const GROUP_WIDTH = 13.7;

const leaningGroup = (shelf: Shelf, x: number) =>
  uprightBook(shelf, x, 2.6, 1, [0.78, 0.4]) +
  uprightBook(shelf, x + 2.95, 1.8, 0.78) +
  uprightBook(shelf, x + 5.1, 2.9, 0.92, [0.66]) +
  uprightBook(shelf, x + 8.35, 1.7, 0.7) +
  leaningBook(shelf, x + 10.3);

const stackedGroup = (shelf: Shelf, x: number) =>
  uprightBook(shelf, x, 1.8, 0.74) +
  uprightBook(shelf, x + 2.15, 2.8, 0.96, [0.74]) +
  uprightBook(shelf, x + 5.3, 2, 0.84, [0.6, 0.3]) +
  flatBook(shelf, x + 7.9, 5.8, 0.3, 0) +
  flatBook(shelf, x + 8.5, 4.6, 0.26, 0.37);

/** The two kinds of group in turn, at an even step from `first` to `last`; a single group stands in the middle. */
function rowOfGroups(shelf: Shelf, first: number, last: number): string {
  if (last < first) return '';
  const step = 35;
  const steps = Math.round((last - first) / step);
  const groups = Array.from({ length: steps + 1 }, (_, i) => {
    const x = steps ? first + (i * (last - first)) / steps : (first + last) / 2;
    return i % 2 ? stackedGroup(shelf, x) : leaningGroup(shelf, x);
  });
  return groups.join('');
}

const STACK_WIDTH = 27;
const STACK_HEIGHT = 18.2;

/** Two lying books with an apple on top. */
function stackWithApple(colors: LookColors): string {
  const pages = pageColors(colors, null);
  const shading = shadingFor(colors);
  const lower = closedBook({
    x: 0, y: 0, shape: { length: STACK_WIDTH, thickness: 4.6, ...SMALL_COVER }, cover: colors.dark, pages, shading,
  });
  const upper = closedBook({
    x: 1.8, y: -4.6, shape: { length: 23, thickness: 4.5, ...SMALL_COVER }, cover: colors.bright, pages, shading, flipped: true,
  });
  const fruit = filled(
    'M0-6.2C-1.4-7.3-4.4-7-4.4-3.7C-4.4-1.3-2.7 0-1.4 0C-.8 0-.5-.2 0-.2S.8 0 1.4 0C2.7 0 4.4-1.3 4.4-3.7C4.4-7 1.4-7.3 0-6.2Z',
    colors.main,
  );
  const stem = `<path d="M0-6C-.1-7.1 .2-7.9 .8-8.6" fill="none" stroke="${colors.dark}" stroke-width=".8" stroke-linecap="round"/>`;
  const leaf = filled('M.5-7.2C1.2-8.7 2.8-9.1 4.2-8.6C3.6-7.2 2-6.7 .5-7.2Z', colors.bright);
  return `${lower}${upper}<g transform="translate(12.4 -9.1)">${fruit}${stem}${leaf}</g>`;
}

/** A bookshelf: small groups of books and, where there is room, a stack with an apple at its end. */
function bookshelf({ colors, zone }: BorderContext): string {
  const boardHeight = 1.2;
  const logoRoom = 17; // the left end stays free for the corner logo, and the same room is left before the stack
  const shelf: Shelf = { top: zone.bottom - boardHeight, bookHeight: Math.min(6, zone.thin) - boardHeight };
  const stackSize = Math.max(0, zone.tall - boardHeight) / STACK_HEIGHT;
  const stackLeft = zone.right - STACK_WIDTH * stackSize;
  const board = `<rect x="${zone.left}" y="${round2(shelf.top)}" width="${round2(zone.right - zone.left)}" height="1.2" rx=".6"/>`;
  const row = rowOfGroups(shelf, zone.left + logoRoom, stackLeft - logoRoom - GROUP_WIDTH);
  const books = `<g fill="${colors.main}">${board}${row}</g>`;
  if (!zone.tall) return books;
  return `${books}<g transform="translate(${round2(stackLeft)} ${round2(shelf.top + 0.1)}) scale(${round2(stackSize)})">${stackWithApple(colors)}</g>`;
}

// ── The small world behind the title: a study at home or at school ──

/** A standing book seen from its spine, with round upper corners. */
const spinePath = (x: number, width: number, height: number) =>
  `M${round2(x)} 0V${round2(0.9 - height)}Q${round2(x)} ${round2(-height)} ${round2(x + 0.9)} ${round2(-height)}` +
  `H${round2(x + width - 0.9)}Q${round2(x + width)} ${round2(-height)} ${round2(x + width)} ${round2(0.9 - height)}V0Z`;

const rowOfBooks: SceneryObject = {
  width: 30,
  height: 33,
  draw: ({ far, near, deep, rim, lit, warm }) => `<path d="${spinePath(-15, 6.8, 27)}" fill="${far}"/><path d="M-10-27H-9.1Q-8.2-27-8.2-26.1V0H-10Z" fill="${deep}"/><path d="M-15-22.6H-8.2V-21H-15ZM-15-6.4H-8.2V-4.8H-15Z" fill="${lit}"/>
    <path d="${spinePath(-7.8, 6.4, 33)}" fill="${rim}"/><path d="M-3.1-33H-2.3Q-1.4-33-1.4-32.1V0H-3.1Z" fill="${near}"/><path d="M-5.4-20.4L-3.6-17.2L-5.4-14L-7.2-17.2Z" fill="${near}"/>
    <path d="${spinePath(-1, 5.2, 22)}" fill="${warm}"/><path d="M2.7-22H3.3Q4.2-22 4.2-21.1V0H2.7Z" fill="${deep}"/>
    <g transform="translate(9.6 0) rotate(-14)"><path d="${spinePath(0, 5.2, 24.5)}" fill="${lit}"/><path d="M0-20H5.2V-18.4H0ZM0-6H5.2V-4.4H0Z" fill="${near}"/></g>`,
};

const globe: SceneryObject = {
  width: 19.8,
  height: 22.3,
  draw: ({ rim, lit, warm }) => `<path d="M-6.4 0C-6.2-2-4.4-2.9-1.4-3V-5H1.4V-3C4.4-2.9 6.2-2 6.4 0Z" fill="${rim}"/><path d="M3.6-21.4A9 9 0 1 1-3.6-4.9" fill="none" stroke="${rim}" stroke-width="1.7" stroke-linecap="round"/>
    <circle cx="0" cy="-13.1" r="7.4" fill="${warm}"/><path d="M-5.6-17.4C-3.4-20-.2-20.6 1.6-19.8C2.4-18.6 .4-18-.2-16.6C-.8-15-2.6-15.4-3-13.6C-3.4-12.2-5.2-12.6-6.6-11.6C-7.4-13.6-6.8-16-5.6-17.4ZM1.2-13.8C3-15 5.6-14.6 6.8-13.4C6.8-10.6 5.4-8.2 3.4-7C2-7.6 2.4-9.4 1.6-10.6C.6-11.6 .2-13 1.2-13.8Z" fill="${lit}"/>`,
};

/** A pencil in the cup, point up, leaning by `degrees`. */
function pencil(x: number, degrees: number, height: number, color: string, { glint, deep }: SceneryTones): string {
  const shaft = filled(`M-1.4 0V${-height}H1.4V0Z`, color);
  const wood = filled(`M-1.4 ${-height}L-.4 ${round2(-height - 2.4)}H.4L1.4 ${-height}Z`, glint);
  const lead = filled(`M-.45 ${round2(-height - 2.3)}L0 ${round2(-height - 3.4)}L.45 ${round2(-height - 2.3)}Z`, deep);
  return `<g transform="translate(${x} -4) rotate(${degrees})">${shaft}${wood}${lead}</g>`;
}

const pencilCup: SceneryObject = {
  width: 16,
  height: 14.6,
  draw: (tones) => {
    const { rim, near, lit, warm } = tones;
    const pencils = pencil(-2.8, -17, 6.4, warm, tones) + pencil(2.8, 17, 5.8, warm, tones) + pencil(0, 1, 7.2, lit, tones);
    const cup = filled('M-5.2-7H5.2L4.5-1Q4.4 0 3.4 0H-3.4Q-4.4 0-4.5-1Z', rim);
    const shade = filled('M2.8-7H5.2L4.5-1Q4.4 0 3.4 0H2.1Z', near);
    const band = filled('M-5-5.2H5L4.8-3.4H-4.8Z', lit);
    return pencils + cup + shade + band;
  },
};

/** The plane is 16 wide; the clear room around it keeps it out of the narrow sky beside the authors. */
const paperPlane: SceneryObject = {
  width: 21,
  height: 12.8,
  draw: ({ glint, rim, lit }) =>
    filled('M8-4.6L-8-1.4L-3 1Z', glint) + filled('M8-4.6L-3 1L-2.6 4.6L-.6 2.1Z', rim) + filled('M8-4.6L-1 1.9L3.9 4.6Z', lit),
};

export const learning: Topic = {
  id: 'learning',
  seed: 'books',
  colors: COLORS,
  coat: { onLight: '#268B7A', onDark: '#4FC2A0', closeup: '#268B7A' }, // always a green worm, lighter on a dark banner
  standing: {
    outline: [
      [4.3, -64.3, 21.1, -56], [2, -56, 19.6, -53.4], [-1.3, -53.4, 22.9, -50.6],
      [-4.9, -50.6, 25.2, -29], [-20, -34.4, 25.2, -20], [-31, -25.6, 25.2, 0],
    ],
    draw: standingBookworm,
  },
  closeup: {
    outline: [
      [-20.8, -49.2, 20.8, -41], [-28, -41, 28, -34], [-36.4, -34, 36.4, -14],
      [30, -27, 58.6, -14], [-60.4, -14.8, 60.4, 0],
    ],
    largest: 1.15,
    draw: largeBookworm,
    drawFront: largeOpenBook,
  },
  scenery: {
    far: 'roofs', near: 'hills', specks: 'dots', farHeight: 0.5, objects: [rowOfBooks, globe, pencilCup], inTheAir: paperPlane,
  },
  headingIcon: openBookIcon,
  bottomBorder: bookshelf,
};
