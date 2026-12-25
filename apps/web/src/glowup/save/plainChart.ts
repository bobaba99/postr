/** Draws a chart of a dressed poster again in the poster's own colors, for the free PDF and for PowerPoint. */
import type { ChartSpec, PosterDoc } from '@postr/shared';
import { renderChartLaidOut } from '@/charts/renderChart';
import { FONTS, POINTS_PER_UNIT, PX } from '@/poster/constants';

/** The same chart as `onSheet`, which the sheet shows in the look's colors: same size, same words, same places. */
export async function drawPlainChart(onSheet: SVGSVGElement, spec: ChartSpec, doc: PosterDoc): Promise<SVGSVGElement> {
  const [, , width = 0, height = 0] = (onSheet.getAttribute('viewBox') ?? '').split(/\s+/).map(Number);
  const { svg } = await renderChartLaidOut(spec, {
    palette: doc.palette,
    fontFamily: FONTS[doc.fontFamily]?.css ?? doc.fontFamily,
    widthPx: width,
    heightPx: height,
    pxPerPt: PX / POINTS_PER_UNIT,
  });
  Object.assign(svg.style, { width: '100%', height: '100%', display: 'block' });
  return svg;
}
