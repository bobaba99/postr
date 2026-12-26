/** Where the editor's sheet draws what grows with its words, for the PowerPoint file. The saved numbers of a poster do not tell. */
import type { PosterDoc } from '@postr/shared';
import type { BlockBox, FigureBox } from '@/glowup/drawing/placement';
import type { MeasuredSheet } from '@/glowup/measure';

/** By the id of the block. */
export interface PlacesOnSheet {
  /** How far a title with more lines than its block pushes everything else down (poster/blockGeometry.ts, effectiveTop). */
  titleOverflow: number;
  /** Of the blocks of words, and of turned ones: those turn around the middle of what the sheet draws. */
  heights: Readonly<Record<string, number>>;
  /** Of headings with a number: how far from its left edge the words begin. */
  wordsBesideNumber: Readonly<Record<string, number>>;
  /** Of headings: how wide the room for the words is, which may be more than their block has. */
  wordsWidth: Readonly<Record<string, number>>;
  /** Of upright pictures, charts, tables and logos. */
  figures: Readonly<Record<string, FigureBox>>;
}

/** Without a sheet, everything is where the poster has it saved. */
export const NOT_MEASURED: PlacesOnSheet = { titleOverflow: 0, heights: {}, wordsBesideNumber: {}, wordsWidth: {}, figures: {} };

const WITH_WORDS = new Set(['title', 'heading', 'text']);

/** `measured`: the sheet while it showed this very poster. */
export function placesOn({ blocks }: MeasuredSheet, doc: PosterDoc): PlacesOnSheet {
  const heightOf = ({ h, turnedHeight }: BlockBox) => turnedHeight ?? h;
  const title = doc.blocks.find((block) => block.type === 'title');
  const shownTitle = blocks.find((block) => block.id === title?.id);
  return {
    titleOverflow: title && shownTitle ? Math.max(0, heightOf(shownTitle) - title.h) : 0,
    heights: Object.fromEntries(blocks.filter(({ type, turnedHeight }) => WITH_WORDS.has(type) || turnedHeight).map((block) => [block.id, heightOf(block)])),
    wordsBesideNumber: Object.fromEntries(blocks.flatMap(({ id, wordsBesideNumber }) => (wordsBesideNumber ? [[id, wordsBesideNumber]] : []))),
    wordsWidth: Object.fromEntries(blocks.flatMap(({ id, wordsWidth }) => (wordsWidth ? [[id, wordsWidth]] : []))),
    figures: Object.fromEntries(blocks.flatMap(({ id, figure }) => (figure ? [[id, figure]] : []))),
  };
}
