/**
 * What a look comes down to: for each piece whether it shows, its color and the
 * topic it is drawn from. The panel lists these, and two looks with the same
 * details are the same picture.
 */
import type { LookColors, PieceId, PosterLook, SwappablePieceId, TopicId } from '@postr/shared';
import { WHITE, visibleOnPaper } from './drawing/colors';
import { colorOf, paperColors, schemeFor, subjectColors } from './drawing/scheme';
import type { LookStyle, Scheme } from './drawing/scheme';
import type { Topic } from './drawing/types';
import { versionOf } from './drawing/versions';
import { PIECE_IDS, SWAPPABLE_PIECES, isVaried, piecesOff } from './look';

export interface PieceDetails {
  /** It is switched on and has what it needs: scenery stands on a banner, and Close-up has none. */
  shows: boolean;
  color: string;
  /** Null for pieces that are the same in every topic. */
  topic: TopicId | null;
  /** Which of the drawings; 0 is the first. */
  version: number;
}

export interface LookDetails {
  style: LookStyle;
  /** The six colors in use, readable on paper. */
  colors: LookColors;
  scheme: Scheme;
  pieces: Readonly<Record<PieceId, PieceDetails>>;
}

type Topics = Readonly<Record<TopicId, Topic>>;

/** Somebody gave the piece a color that no set of colors changes. */
export const isPainted = (look: PosterLook, piece: PieceId): boolean =>
  (piece === 'banner' ? look.bannerColors[look.id] : look.pieceColors[piece])?.startsWith('#') ?? false;

const isSwappable = (piece: PieceId): piece is SwappablePieceId => (SWAPPABLE_PIECES as readonly PieceId[]).includes(piece);

/** Scenery is the only piece that depends on another one. */
export function canShow(look: PosterLook, piece: PieceId): boolean {
  return piece !== 'scenery' || (look.id !== 'closeup' && !piecesOff(look).includes('banner'));
}

export const showsPiece = (look: PosterLook, piece: PieceId): boolean => !piecesOff(look).includes(piece) && canShow(look, piece);

export function detailsOf(look: PosterLook, topics: Topics): LookDetails {
  const style: LookStyle = look.id === 'quiet' ? 'night' : look.id;
  const own = { ...look.pieceColors, banner: look.bannerColors[look.id] };
  const colors = paperColors(look.colors ?? topics[look.topic].colors, own.chartColors);
  const scheme = schemeFor({ colors, style, own, hasBanner: showsPiece(look, 'banner'), hasScenery: showsPiece(look, 'scenery') });
  const drawing = versionOf(topics[look.swaps.drawing ?? look.topic], 'drawing', look.versions.drawing);
  const color: Record<PieceId, string> = {
    banner: scheme.banner ?? colorOf(colors, own.banner) ?? bannerColor(colors, style),
    scenery: colorOf(colors, own.scenery) ?? scheme.scenery?.far ?? colors.main,
    drawing: subjectColors(drawing, paperColors(drawing.colors), style, scheme.banner, own.drawing).body,
    headingLines: scheme.headingLine,
    headingIcons: scheme.iconCircle ?? scheme.icon,
    bottomBorder: colorOf(colors, own.bottomBorder) ?? visibleOnPaper(colors.main),
    chartColors: colors.chart,
  };
  const pieces = {} as Record<PieceId, PieceDetails>;
  for (const id of PIECE_IDS) {
    pieces[id] = { shows: showsPiece(look, id), color: color[id], topic: isSwappable(id) ? look.swaps[id] ?? look.topic : null, version: (isVaried(id) && look.versions[id]) || 0 };
  }
  return { style, colors, scheme, pieces };
}

const bannerColor = (colors: LookColors, style: LookStyle): string =>
  style === 'closeup' ? colors.dark : style === 'night' ? colors.night : colors.main;

/** Equal for two looks that give the same picture, whatever is saved behind it. */
function pictureOf(look: PosterLook | null, topics: Topics): string {
  if (!look) return 'plain';
  const { style, colors, scheme, pieces } = detailsOf(look, topics);
  const shown = PIECE_IDS.map((id) => (pieces[id].shows ? [pieces[id].color, pieces[id].topic, pieces[id].version] : null));
  const side = pieces.drawing.shows || pieces.scenery.shows ? look.drawingSide : null;
  const size = pieces.drawing.shows && style !== 'closeup' ? look.drawingSize : null;
  return JSON.stringify([style, colors, scheme.title ?? WHITE, scheme.affiliations, shown, side, size]).toLowerCase();
}

export const samePicture = (a: PosterLook | null, b: PosterLook | null, topics: Topics): boolean => pictureOf(a, topics) === pictureOf(b, topics);
