/**
 * What a topic brings, and what the drawings are told about the poster.
 *
 * Lengths are poster units: 1 unit = 1/10 inch on paper. A drawing measures
 * from the point on the ledge under its middle: right is positive x, up is
 * negative y. The ledge is the line under the title that the subject stands on.
 */
import type { LookColors, TopicId } from '@postr/shared';

/** [left, top, right, bottom]. */
export type Box = readonly [left: number, top: number, right: number, bottom: number];

export interface DrawContext {
  /** The drawing's own topic colors: it keeps them whatever palette the poster wears. */
  colors: LookColors;
  /** The subject's main color: a coat, a mug, a planet. */
  body: string;
  /** What shows up on the body: the look's dark, or white. */
  line: string;
  /** The banner behind the subject is dark. */
  onDark: boolean;
  /** The banner's color; null on white paper. */
  banner: string | null;
  /** What the subject stands in front of: the light around it, the banner, or white paper. */
  behind: string;
  /** How large the drawing is on the sheet; 1 = as drawn. */
  scale: number;
  /** The subject stands on the left, where the sheet shows the drawing in a mirror. */
  mirrored: boolean;
  /** From the subject's middle to the middle of the sheet's outer margin, in the drawing's own units. */
  reach: number;
  /** How far down that margin a tail or a cord may hang, in the drawing's own units. */
  hang: number;
}

/** The free strip along the bottom margin of the sheet. */
export interface BorderZone {
  left: number;
  right: number;
  /** The strip's lower edge. */
  bottom: number;
  /** How tall the border may be along its whole length. */
  thin: number;
  /** How tall one object at its right end may be; 0 = no room for one. */
  tall: number;
  /** Where that object's room begins. */
  objectLeft: number;
}

export interface BorderContext extends Omit<DrawContext, 'behind' | 'scale' | 'mirrored' | 'reach' | 'hang'> {
  zone: BorderZone;
}

/** A subject: a cat, a planet, a flask. */
export interface Drawing {
  /** Boxes that together cover the subject; the words of the header stay outside all of them. */
  outline: readonly Box[];
  /** The largest and smallest scale it is drawn at. */
  largest?: number;
  smallest?: number;
  draw(context: DrawContext): string;
  /** The part that comes in front of the ledge: paws over the line. */
  drawFront?(context: DrawContext): string;
}

/** The colors of the small world behind the title, from far away to close by. */
export interface SceneryTones {
  far: string;
  near: string;
  /** Shaded sides. */
  deep: string;
  /** Lit edges. */
  rim: string;
  /** Lamps, windows and other pale parts. */
  lit: string;
  /** One warm detail. */
  warm: string;
  /** Tiny lights: a star, a glint on glass. */
  glint: string;
  banner: string;
  dark: string;
}

/** Something that stands on the land, or floats in the air. */
export interface SceneryObject {
  width: number;
  height: number;
  /** Free room after it; 3 by default. */
  gap?: number;
  draw(tones: SceneryTones): string;
}

export interface Scenery {
  far: 'hills' | 'clouds' | 'roofs' | 'peaks';
  near: 'hills' | 'clouds';
  /** The small things in the air. */
  specks: 'stars' | 'dots' | 'bubbles' | 'leaves';
  /** How high the land rises at the sheet's edges, as a share of the banner. */
  farHeight?: number;
  nearHeight?: number;
  /** Tall ones first: they stand at the edge, lower ones toward the words. */
  objects: readonly SceneryObject[];
  inTheAir?: SceneryObject;
}

/** `#rrggbb`, or the name of a look color, which then follows the palette. */
export type ColorChoice = string | keyof LookColors;

export interface Topic {
  id: TopicId;
  /** The hills and stars are thrown from this word. It is frozen: another word would redraw every saved poster. */
  seed: string;
  colors: LookColors;
  /** The subject's color on a light banner, on a dark one and in Close-up. */
  coat: { onLight?: ColorChoice; onDark?: ColorChoice; closeup?: ColorChoice };
  standing: Drawing;
  closeup: Drawing;
  scenery: Scenery;
  /** The small icon beside a heading, about 12 units across around (0, 0). `hole` is the color behind it. */
  headingIcon(color: string, hole: string): string;
  bottomBorder(context: BorderContext): string;
  more?: MoreDrawings;
}

/** A subject in both of its forms. */
export interface Subject {
  /** What it is, as the panel says it: "Sleeping cat". */
  name: string;
  /** Its own colors on a light banner, on a dark one and in Close-up; the topic's by default. */
  coat?: Topic['coat'];
  standing: Drawing;
  closeup: Drawing;
}

/**
 * What "New graphics" chooses from, beside the topic's first drawings. A saved
 * poster remembers a place in these lists, so they only ever grow at the end.
 */
export interface MoreDrawings {
  subjects: readonly Subject[];
  sceneries: readonly Scenery[];
  headingIcons: readonly Topic['headingIcon'][];
  bottomBorders: readonly Topic['bottomBorder'][];
  /** Pairs that show one thing twice, such as a moon under a sky with a moon. "New graphics" keeps them apart. */
  doubles?: readonly (readonly [subject: number, scenery: number])[];
}
