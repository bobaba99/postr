/** What "New colors" finds on the poster: the colors in use, those that stay, and whether another set would show at all. */
import type { Block, PosterLook } from '@postr/shared';
import { tryOn } from '../editing/drawingPlace';
import { baseOf } from '../fresh/colors';
import type { Base } from '../fresh/colors';
import { MIXED_COLOR_IDS } from '../look';
import { detailsOf, showsPiece } from '../lookDetails';
import type { MeasuredSheet } from '../measure';
import { TOPICS } from '../topics';

export const colorsNow = (look: PosterLook): Base => baseOf(look, detailsOf(look, TOPICS).colors);

/** Charts that were made in Postr. A table takes no more than a hint of their colors behind its first row, too little to see another one. */
const haveChart = (blocks: readonly Pick<Block, 'type'>[]): boolean => blocks.some(({ type }) => type === 'chart');

/** Every color that the poster shows stays. The one for charts shows on charts alone. */
export function areAllKept(look: PosterLook, blocks: readonly Block[]): boolean {
  const { kept } = colorsNow(look);
  const hasCharts = showsPiece(look, 'chartColors') && haveChart(blocks);
  return MIXED_COLOR_IDS.every((which) => kept.includes(which) || (which === 'chart' && !hasCharts));
}

/** The poster shows no difference between two looks: a piece that is switched off or painted by hand takes no colors from a set. */
export function looksTheSame(measured: MeasuredSheet, a: PosterLook, b: PosterLook): boolean {
  const hasCharts = haveChart(measured.blocks);
  const [one, other] = [a, b].map((look) => {
    const { markup, colors: { chart, chart2, ...words } } = tryOn(measured, look);
    return JSON.stringify([markup, words, hasCharts && [chart, chart2]]);
  });
  return one === other;
}
