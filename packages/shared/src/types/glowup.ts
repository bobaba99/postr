/**
 * Glow up: the look a poster wears over its own design.
 *
 * A poster saves names and #rrggbb colors only. The drawings live in the app
 * (apps/web/src/glowup), so a saved poster stays small. Ids are frozen once a
 * poster has been saved with them; the names people read can change.
 */

/** day = the topic's color, night = its dark color, closeup = a large drawing under the title, quiet = night with two pieces. */
export type LookId = 'day' | 'night' | 'closeup' | 'quiet';

/** The parts of a look that people switch, recolor and swap one by one. */
export type PieceId =
  | 'banner'
  | 'scenery'
  | 'drawing'
  | 'headingLines'
  | 'headingIcons'
  | 'bottomBorder'
  | 'chartColors';

/** The pieces that can come from another topic. */
export type SwappablePieceId = 'scenery' | 'drawing' | 'headingIcons' | 'bottomBorder';

/** The pieces that come in more than one version. */
export type VariedPieceId = SwappablePieceId | 'headingLines';

/** What the drawings are about. `any` fits every poster. */
export type TopicId =
  | 'cats'
  | 'ocean'
  | 'learning'
  | 'space'
  | 'health'
  | 'physics'
  | 'computers'
  | 'brain'
  | 'genes'
  | 'weather'
  | 'chemistry'
  | 'penguins'
  | 'sleep'
  | 'plants'
  | 'food'
  | 'dogs'
  | 'any';

/** The six colors a look is made of, each `#rrggbb`. */
export interface LookColors {
  /** The banner, the heading lines and the bottom border. */
  main: string;
  /** Title and heading words. */
  dark: string;
  /** The banner of Night and Quiet. */
  night: string;
  /** Small bright details in the drawings: a nose, a collar, a flag. */
  bright: string;
  /** Takes the place of the poster's accent color in charts and tables. */
  chart: string;
  /** Takes the place of the poster's second accent color. */
  chart2: string;
}

/** The three colors people set for a whole look. Night follows dark, and chart2 follows chart. */
export type MixedColor = 'main' | 'dark' | 'chart';

/** The look saved on a poster. */
export interface PosterLook {
  id: LookId;
  topic: TopicId;
  /** True while the topic follows the poster's title; false once a person picked one. */
  topicFromTitle: boolean;
  /** The colors in use: 'topic' for the topic's own, the name of one of Postr's palettes or of a set that "New colors" made, or 'own'. */
  colorSet: string;
  /** The colors of that palette; null while the topic's own are used. */
  colors: LookColors | null;
  /** The colors that "New colors" leaves alone: those somebody picked by hand or locked. */
  keptColors: MixedColor[];
  /** Pieces switched off in Day, Night and Close-up. */
  off: PieceId[];
  /** Pieces switched off in Quiet, which starts with most of them off. */
  offInQuiet: PieceId[];
  /** One piece was switched on by itself on a plain poster; the next look picked brings the others back. */
  onePiece: boolean;
  /** A piece's own color: `#rrggbb`, or the name of a look color, which then follows the palette. */
  pieceColors: Partial<Record<Exclude<PieceId, 'banner'>, string>>;
  /** The banner has its own color for each look, because a color that suits Day rarely suits Night. */
  bannerColors: Partial<Record<LookId, string>>;
  /** Pieces that come from another topic. */
  swaps: Partial<Record<SwappablePieceId, TopicId>>;
  /** Which version of a piece shows, as a place in the app's lists of drawings. Left out = the first one, as on posters from before there were more. */
  versions: Partial<Record<VariedPieceId, number>>;
  drawingSide: 'left' | 'right';
  /** 1 = as large as fits. */
  drawingSize: number;
}
