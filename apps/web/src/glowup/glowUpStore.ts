/**
 * What the Glow up button, its panel and the poster tell each other while the
 * editor is open. Nothing here is saved: the look itself is part of the poster.
 */
import { create } from 'zustand';
import type { LookColors, PieceId, PosterLook, TopicId } from '@postr/shared';
import type { BlockColors, DrawnLook } from './drawing/lookLayer';
import type { Entrance } from './entrance';
import type { MadeSet } from './fresh/colors';
import type { MeasuredSheet } from './measure';

export type PanelTab = 'look' | 'pieces';

export interface GlowUpState {
  /** The panel is open in the Style tab. */
  open: boolean;
  /** The panel is on screen: open, and the Style tab is the one in front. */
  shown: boolean;
  tab: PanelTab;
  /** The piece picked in the panel or on the poster. */
  selected: PieceId | null;
  /** What the poster wore before Original, so that it comes back as it was. */
  remembered: PosterLook | null;
  /** The last sets of colors that "New colors" made for this poster or somebody mixed, the newest at the end. */
  madeSets: readonly MadeSet[];
  /** The colors that the last click on "New colors" replaced. */
  replaced: LookColors | null;
  /** The topic the poster's title names. */
  titleTopic: TopicId;
  /** Where the poster's words and figures are; null until they were measured. */
  measured: MeasuredSheet | null;
  /** What is drawn on the poster now; null on a plain one. */
  drawn: DrawnLook | null;
  /** The colors the blocks take. The same object as long as the colors are the same: a chart draws again for a new one. */
  colors: BlockColors | undefined;
  /** The poster is shown without its look for a moment, to copy it for the free PDF. */
  plain: boolean;
  /** Nobody has paid yet for saving this poster with its look. False until that was read. */
  isPreview: boolean;
  /** Pieces that were just switched on, until the layer has played their entrance. */
  entrance: Entrance | null;
  /** How far the drawing is from its place while somebody drags it, in units. */
  dragged: number;
}

const START: GlowUpState = {
  open: false,
  shown: false,
  tab: 'look',
  selected: null,
  remembered: null,
  madeSets: [],
  replaced: null,
  titleTopic: 'any',
  measured: null,
  drawn: null,
  colors: undefined,
  plain: false,
  isPreview: false,
  entrance: null,
  dragged: 0,
};

export const useGlowUpStore = create<GlowUpState>(() => START);

/** For another poster, and when the editor closes. */
export const forgetPoster = (): void => useGlowUpStore.setState(START);

/** The colors the blocks take from the look now; undefined on a plain poster. */
export const blockColorsNow = (state: GlowUpState): BlockColors | undefined => (state.plain ? undefined : state.colors);

/** The inside of the layer under the blocks; null on a plain poster. */
export const markupNow = (state: GlowUpState): string | null => (state.plain ? null : (state.drawn?.markup ?? null));

/** The id of the clip that keeps the scenery inside the banner. */
export const CLIP_ID = 'postr-look-banner';
