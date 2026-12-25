/**
 * Draws a look: one SVG layer that lies under the blocks of a poster, and the
 * colors a few words and lines take from it. It reads where the browser drew
 * every block and writes nothing back, so words, figures and places stay as
 * they are. Every piece is a group of its own: leaving one out never moves another.
 */
import type { LookColors, PieceId, PosterLook, SwappablePieceId, TopicId } from '@postr/shared';
import { piecesOff } from '../look';
import { READABLE, WHITE, contrast, shadingFor, visibleOnPaper } from './colors';
import { HEADING_RULES } from './headingRules';
import { relight } from './light';
import {
  bottomStrip, discBehind, fitBanner, hangingRoom, headerObstacles, headingLines, ledgeOf, marginMiddle, placeSubject, smallerSpot,
} from './placement';
import type { BannerPlace, BlockBox, Disc, HeadingLines, HeadingPlace, Obstacle, Sheet, Side, Spot } from './placement';
import { landscape, lightRings, moonPlace } from './scenery';
import { paperColors, schemeFor, subjectColors, colorOf } from './scheme';
import type { LookStyle, OwnColors, Scheme } from './scheme';
import { round1, round2 } from './svg';
import type { Box, DrawContext, Drawing, Topic } from './types';
import { versionOf } from './versions';

export interface DrawRequest {
  look: PosterLook;
  topics: Readonly<Record<TopicId, Topic>>;
  blocks: readonly BlockBox[];
  sheet: Sheet;
  /** The sheet's own color. */
  paper: string;
  /** The block that is Postr's own small logo: the bottom border keeps clear of it. */
  logoId: string;
  /** Two sheets can be on screen at once, and an SVG clip-path is found by its id. */
  clipId: string;
  /** For a file that other computers open: where the poster's font is missing, a heading may come out wider, and its icon leaves room for that. */
  forOtherComputers?: boolean;
}

/** The colors that blocks take from the look. A missing one stays the poster's own. */
export interface BlockColors {
  /** What title and names stand on. */
  banner?: string;
  title?: string;
  names?: string;
  affiliations?: string;
  headingWords?: string;
  headingLine?: string;
  chart?: string;
  chart2?: string;
}

export interface DrawnLook {
  /** The inside of the SVG layer. */
  markup: string;
  colors: BlockColors;
  /** The pieces that found a place on this poster, each with the boxes it covers. */
  pieces: Partial<Record<PieceId, readonly Box[]>>;
}

/** What every piece needs to know. */
interface Setting {
  request: DrawRequest;
  style: LookStyle;
  side: Side;
  /** The look's six colors, made readable on paper. */
  colors: LookColors;
  own: OwnColors;
  scheme: Scheme;
  place: BannerPlace;
  carriesNames: boolean;
  blocks: readonly BlockBox[];
  ledge: number;
  obstacles: readonly Obstacle[];
  headings: HeadingLines;
  subject: Pick<DrawContext, 'body' | 'line' | 'onDark'>;
  isOn(piece: PieceId): boolean;
  /** The topic a piece is drawn from: the poster's, or the one it was swapped for, with the drawings of its version. */
  topicOf(piece: SwappablePieceId): Topic;
}

/** One group of the layer. `part` names it for the entrance animation. */
interface Part {
  piece: PieceId;
  part: string;
  markup: string;
  boxes?: readonly Box[];
}

export function drawLook(request: DrawRequest): DrawnLook {
  const setting = settingFor(request);
  const spot = setting.isOn('drawing') ? subjectSpot(setting) : null;
  const parts = [
    ...bannerParts(setting),
    ...sceneryParts(setting, spot),
    ...(spot ? subjectParts(setting, spot) : []),
    ...headingParts(setting),
    ...borderParts(setting),
  ];
  const pieces: Partial<Record<PieceId, readonly Box[]>> = {};
  for (const { piece, boxes = [] } of parts) pieces[piece] = [...(pieces[piece] ?? []), ...boxes];
  const clip = `<clipPath id="${request.clipId}"><rect x="0" y="0" width="${request.sheet.width}" height="${setting.ledge}"/></clipPath>`;
  const groups = parts.map(({ piece, part, markup }) => `<g data-piece="${piece}" data-part="${part}">${markup}</g>`);
  return { markup: clip + groups.join(''), colors: blockColors(setting), pieces };
}

/** Pieces that have nowhere to go when the banner is a side panel, or when there is no banner at all. */
const NEEDS_BAND: readonly PieceId[] = ['scenery', 'drawing'];
const NEEDS_HEADER: readonly PieceId[] = ['banner', ...NEEDS_BAND];

function settingFor(request: DrawRequest): Setting {
  const { look, topics, sheet } = request;
  const { place, blocks, carriesNames } = fitBanner(request.blocks, sheet);
  const homeless = place.kind === 'band' ? [] : place.kind === 'panel' ? NEEDS_BAND : NEEDS_HEADER;
  const isOn = (piece: PieceId) => !piecesOff(look).includes(piece) && !homeless.includes(piece);
  const topicOf = (piece: SwappablePieceId) => versionOf(topics[look.swaps[piece] ?? look.topic], piece, look.versions[piece]);

  const style = look.id === 'quiet' ? 'night' : look.id;
  const own: OwnColors = { ...look.pieceColors, banner: look.bannerColors[look.id] };
  const colors = paperColors(look.colors ?? topics[look.topic].colors, own.chartColors);
  const scheme = schemeFor({ colors, style, own, hasBanner: isOn('banner'), hasScenery: isOn('scenery') });
  const ledge = place.kind === 'none' ? 0 : ledgeOf(blocks);
  const drawingTopic = topicOf('drawing');
  return {
    request, style, colors, own, scheme, place, carriesNames, blocks, ledge, isOn, topicOf,
    side: look.drawingSide === 'left' ? -1 : 1,
    obstacles: headerObstacles(blocks, ledge),
    headings: headingLines(blocks),
    subject: subjectColors(drawingTopic, paperColors(drawingTopic.colors), style, scheme.banner, own.drawing),
  };
}

// ── The banner and the world behind the title ──

function bannerParts({ request, style, own, colors, scheme, place, ledge, isOn }: Setting): Part[] {
  if (place.kind === 'none' || !isOn('banner')) return [];
  if (scheme.banner) {
    const [left, top, right, bottom] = place.box;
    const size = `width="${round2(right - left)}" height="${round2(bottom - top)}"`;
    return [{ piece: 'banner', part: 'band', markup: `<rect x="${left}" y="${top}" ${size} fill="${scheme.banner}"/>`, boxes: [place.box] }];
  }
  if (style !== 'closeup' || place.kind !== 'band') return [];
  const { width } = request.sheet;
  const color = colorOf(colors, own.banner) ?? colors.dark;
  const line: Box = [0, ledge - 0.9, width, ledge + 0.9];
  return [{ piece: 'banner', part: 'line', markup: `<rect x="0" y="${line[1]}" width="${width}" height="1.8" fill="${color}"/>`, boxes: [line] }];
}

const aboveLedge = ({ request }: Setting, markup: string) => `<g clip-path="url(#${request.clipId})">${markup}</g>`;

/** Light around the subject, or a plain moon where nothing stands, and then the land. */
function sceneryParts(setting: Setting, spot: Spot | null): Part[] {
  const { request, scheme, side, ledge, obstacles, topicOf } = setting;
  const tones = scheme.scenery;
  if (!tones || !scheme.title || !scheme.affiliations) return [];
  const { sheet } = request;
  const lightSide = spot?.side ?? side;
  const disc = (spot && discOf(setting, spot)) ?? moonPlace(obstacles, sheet.width, ledge, lightSide);
  const rings = disc && lightRings(disc, obstacles, tones.glow, [scheme.title, scheme.affiliations]);
  const { scenery, seed } = topicOf('scenery');
  const land = landscape({ scenery, seed, tones, obstacles, sheetWidth: sheet.width, ledge, side: lightSide });
  return [
    ...(rings ? [{ piece: 'scenery' as const, part: 'glow', markup: aboveLedge(setting, rings) }] : []),
    { piece: 'scenery', part: 'land', markup: aboveLedge(setting, land), boxes: [[0, 0, sheet.width, ledge]] },
  ];
}

// ── The subject ──

const drawingOf = ({ style, topicOf }: Setting): Drawing => topicOf('drawing')[style === 'closeup' ? 'closeup' : 'standing'];

/** Where it stands, and how far its tail reaches from there to the middle of the margin and down in it. */
function subjectSpot(setting: Setting): (Spot & Pick<DrawContext, 'reach' | 'hang'>) | null {
  const { request, style, side, ledge, obstacles, headings } = setting;
  const { sheet, look } = request;
  const drawing = drawingOf(setting);
  const fitted = placeSubject(drawing, obstacles, sheet, ledge, side);
  if (!fitted) return null;
  const margin = marginMiddle(sheet, fitted.side);
  const reach = Math.abs(margin - fitted.x) / fitted.scale;
  const hang = hangingRoom(headings, fitted.side, ledge, sheet) / fitted.scale;
  if (style === 'closeup' || look.drawingSize >= 1) return { ...fitted, reach, hang };

  const scale = round2(fitted.scale * look.drawingSize);
  const outermost = round1(margin - fitted.side * reach * scale);
  const spot = smallerSpot(drawing, fitted, { scale, outermost }, obstacles, ledge);
  return { ...spot, reach: spot.x === outermost ? reach : Math.abs(margin - spot.x) / scale, hang };
}

function discOf(setting: Setting, spot: Spot): Disc | null {
  if (setting.style === 'closeup') return null;
  return discBehind(drawingOf(setting), spot, setting.obstacles, setting.ledge);
}

function subjectParts(setting: Setting, spot: Spot & Pick<DrawContext, 'reach' | 'hang'>): Part[] {
  const { style, scheme, ledge, subject, topicOf } = setting;
  const drawing = drawingOf(setting);
  const colors = paperColors(topicOf('drawing').colors);
  const context: DrawContext = {
    ...subject,
    colors,
    banner: scheme.banner,
    behind: scheme.scenery?.glow[2] ?? scheme.banner ?? WHITE,
    scale: spot.scale,
    mirrored: spot.side < 0,
    reach: spot.reach,
    hang: spot.hang,
  };
  const smallestArea = 40 / spot.scale ** 2; // the same size on the sheet, however large the drawing is
  const onSheet = (markup: string) =>
    `<g transform="translate(${spot.x} ${ledge}) scale(${spot.side * spot.scale} ${spot.scale})">${relight(markup, shadingFor(colors), { smallestArea })}</g>`;
  const body = onSheet(drawing.draw(context));
  const disc = scheme.scenery ? null : discOf(setting, spot);
  const parts: (Part | null)[] = [
    disc && { piece: 'drawing', part: 'disc', markup: aboveLedge(setting, `<circle cx="${disc.x}" cy="${disc.y}" r="${disc.r}" fill="${scheme.disc}"/>`) },
    { piece: 'drawing', part: 'subject', markup: style === 'closeup' ? aboveLedge(setting, body) : body, boxes: [subjectBox(drawing, spot, ledge)] },
    drawing.drawFront ? { piece: 'drawing', part: 'front', markup: onSheet(drawing.drawFront(context)) } : null,
  ];
  return parts.filter((part) => part !== null);
}

/** The box a selection frame is drawn around: the subject above the ledge. */
function subjectBox({ outline }: Drawing, { x, scale, side }: Spot, ledge: number): Box {
  const left = Math.min(...outline.map((box) => box[0])) * scale;
  const right = Math.max(...outline.map((box) => box[2])) * scale;
  const top = Math.min(...outline.map((box) => box[1])) * scale;
  return side > 0 ? [x + left, ledge + top, x + right, ledge] : [x - right, ledge + top, x - left, ledge];
}

// ── Headings and the bottom border ──

/** A line in the place of Postr's own heading line, and an icon after the heading's last word. */
function headingParts(setting: Setting): Part[] {
  const { headings, isOn } = setting;
  return headings.headings.flatMap((heading) => [
    ...(isOn('headingLines') && heading.hasLine ? [linePart(setting, heading)] : []),
    ...(isOn('headingIcons') ? iconParts(setting, heading) : []),
  ]);
}

/** The look's line stands where the heading's own one is, which takes no color under a look (headingBorderStyle in poster/blocks.tsx). */
function linePart({ request, style, scheme, headings }: Setting, { block, line: [left, top, right, bottom] }: HeadingPlace): Part {
  const rule = HEADING_RULES[request.look.versions.headingLines ?? 0] ?? HEADING_RULES[0]!;
  const isThin = style === 'closeup' && rule === HEADING_RULES[0]; // Close-up draws the plain bar as thin as the heading's own line
  const strip: Box = [left, top, right, isThin ? bottom : top + headings.thickness];
  return { piece: 'headingLines', part: 'rule', markup: rule.draw({ strip, words: block.lines, color: scheme.headingLine }), boxes: [strip] };
}

/** How much wider words can get in the font that stands in for a missing one: a tenth. */
const WIDER = 0.1;

function iconParts({ request, scheme, blocks, topicOf }: Setting, { block, line }: HeadingPlace): Part[] {
  if (!block.lines.length) return [];
  const lowest = Math.max(...block.lines.map((box) => box[3]));
  const lastLine = block.lines.filter((box) => box[3] > lowest - 4);
  const [, top, , bottom] = lastLine[0]!;
  const letters = (bottom - top) * 0.72;
  const r = letters * 0.52;
  // half a letter after the last word, level with its small letters
  const [start, end] = [Math.min(...lastLine.map((box) => box[0])), Math.max(...lastLine.map((box) => box[2]))];
  const beside = end + letters * 0.5 + r;
  const clear = request.forOtherComputers ? end + (end - start) * WIDER + letters * 0.1 + r : beside;
  const [x, y] = [Math.max(beside, Math.min(clear, line[2] - r)), top + (bottom - top) * 0.53];
  const covers = (box: Box) => x - r < box[2] && x + r > box[0] && y - r < box[3] && y + r > box[1];
  const onOtherWords = blocks.some((other) => other !== block && other.lines.some(covers));
  if (beside + r > line[2] || onOtherWords) return [];

  const { headingIcon } = topicOf('headingIcons');
  const at = `translate(${round2(x)} ${round2(y)})`;
  const markup = scheme.iconCircle
    ? `<g transform="${at}"><circle r="${round2(r)}" fill="${scheme.iconCircle}"/><g transform="scale(${round2(r * 0.107)})">${headingIcon(scheme.icon, scheme.iconCircle)}</g></g>`
    : `<g transform="${at} scale(${round2(r * 0.145)})">${headingIcon(scheme.icon, WHITE)}</g>`;
  return [{ piece: 'headingIcons', part: 'icon', markup, boxes: [[x - r, y - r, x + r, y + r]] }];
}

/** The line along the bottom margin, where at least 4.5 units are free. */
function borderParts({ request, blocks, colors, own, scheme, subject, isOn, topicOf }: Setting): Part[] {
  const zone = bottomStrip(blocks, request.sheet, request.logoId);
  if (!isOn('bottomBorder') || zone.thin < 4.5) return [];
  const main = colorOf(colors, own.bottomBorder) ?? visibleOnPaper(colors.main);
  const border = topicOf('bottomBorder').bottomBorder({ ...subject, colors: { ...colors, main }, banner: scheme.banner, zone });
  return [{
    piece: 'bottomBorder',
    part: 'border',
    markup: relight(border, shadingFor(colors), { smallestArea: 26 }),
    boxes: [[zone.left, zone.bottom - Math.max(zone.thin, zone.tall), zone.right, zone.bottom]],
  }];
}

// ── What the blocks take from the look ──

/** Words and chart colors stay the poster's own wherever the look's would be hard to read on this sheet. */
function blockColors({ request, colors, scheme, carriesNames, isOn }: Setting): BlockColors {
  const reads = (color: string, least = READABLE) => contrast(color, request.paper) >= least;
  const darkReads = reads(colors.dark);
  const titleReads = scheme.banner !== null || darkReads;
  const chartReads = reads(colors.chart, 3) && reads(colors.chart2, 3);
  return {
    ...(scheme.banner ? { banner: scheme.banner } : {}),
    ...(scheme.title && titleReads ? { title: scheme.title, ...(carriesNames ? { names: scheme.title } : {}) } : {}),
    ...(scheme.affiliations && carriesNames ? { affiliations: scheme.affiliations } : {}),
    ...(isOn('headingLines') ? { headingLine: scheme.headingLine, ...(darkReads ? { headingWords: scheme.headingWords } : {}) } : {}),
    ...(isOn('chartColors') && chartReads ? { chart: colors.chart, chart2: colors.chart2 } : {}),
  };
}
