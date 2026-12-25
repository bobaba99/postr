/**
 * Copies the editor's sheet for the print window: plain for the free PDF, with
 * its look for a paid one. The poster on screen ends as it was, and nothing
 * between is ever painted.
 */
import { flushSync } from 'react-dom';
import type { Block, PosterDoc } from '@postr/shared';
import { CHART_DRAWING_ATTR } from '@/charts/chartDrawing';
import { stripPostrMarks } from '@/export/stripPostrMarks';
import { useGlowUpStore } from '../glowUpStore';
import { partsNow } from '../loadParts';
import { drawPlainChart } from './plainChart';

export interface SheetCopy {
  sheet: HTMLElement;
  /** Done when the copy can be written; null when it can be right away. */
  ready: Promise<void> | null;
}

const cloneOf = (sheet: HTMLElement) => sheet.cloneNode(true) as HTMLElement;

export function copySheet(sheet: HTMLElement, doc: PosterDoc, isPaid: boolean): SheetCopy {
  if (isPaid) return { sheet: copyDressed(sheet), ready: null };
  return doc.look ? copyPlain(sheet, doc) : { sheet: cloneOf(sheet), ready: null };
}

/** With the look, and without Postr's marks: the bottom border runs on where the logo stood. */
function copyDressed(sheet: HTMLElement): HTMLElement {
  const dress = partsNow()?.dress;
  flushSync(() => dress?.(sheet, { forPaidPrint: true }));
  const copy = cloneOf(sheet);
  flushSync(() => dress?.(sheet));
  stripPostrMarks(copy);
  return copy;
}

/** Without the look. Charts are drawn over time, so the copy gets its own in the poster's colors. */
function copyPlain(sheet: HTMLElement, doc: PosterDoc): SheetCopy {
  flushSync(() => useGlowUpStore.setState({ plain: true }));
  const copy = cloneOf(sheet);
  copy.querySelectorAll(`[${CHART_DRAWING_ATTR}]`).forEach((chart) => chart.removeAttribute(CHART_DRAWING_ATTR));
  flushSync(() => useGlowUpStore.setState({ plain: false }));
  const charts = doc.blocks.map((block) => replaceChart(copy, block, doc));
  return { sheet: copy, ready: charts.some(Boolean) ? Promise.all(charts).then(() => undefined) : null };
}

/** Null for a block without a drawn chart. */
function replaceChart(copy: HTMLElement, { id, chartSpec }: Block, doc: PosterDoc): Promise<void> | null {
  const dressed = copy.querySelector<SVGSVGElement>(`[data-block-id="${id.replace(/["\\]/g, '\\$&')}"][data-block-type="chart"] svg[viewBox]`);
  return dressed && chartSpec ? drawPlainChart(dressed, chartSpec, doc).then((plain) => dressed.replaceWith(plain)) : null;
}
