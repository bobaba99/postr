/** The look of a poster: one SVG layer under all blocks of a sheet. It takes no clicks and holds no words. */
import { useLayoutEffect, useRef } from 'react';
import { enter } from './entrance';
import { CLIP_ID, markupNow, useGlowUpStore } from './glowUpStore';
import { morph } from './morph';

interface LookLayerProps {
  width: number;
  height: number;
  /** Preview shows a second sheet beside the hidden one; an SVG clip is found by its id, so each needs its own. */
  sheetName?: string;
}

export function LookLayer({ width, height, sheetName }: LookLayerProps) {
  const markup = useGlowUpStore(markupNow);
  const entrance = useGlowUpStore((state) => state.entrance);
  const dragged = useGlowUpStore((state) => state.dragged);
  const layer = useRef<SVGSVGElement>(null);

  useLayoutEffect(() => {
    if (!layer.current || markup === null) return;
    morph(layer.current, sheetName ? markup.replaceAll(CLIP_ID, `${CLIP_ID}-${sheetName}`) : markup);
  }, [markup, sheetName]);

  useLayoutEffect(() => {
    if (!layer.current || !entrance) return;
    enter(layer.current, entrance);
    useGlowUpStore.setState({ entrance: null });
  }, [entrance, markup]);

  useLayoutEffect(() => {
    for (const group of layer.current?.querySelectorAll<SVGGElement>('[data-piece="drawing"]') ?? []) {
      group.style.translate = dragged ? `${dragged}px 0` : '';
    }
  }, [dragged, markup]);

  if (markup === null) return null;
  return (
    <svg
      ref={layer}
      data-postr-look=""
      aria-hidden="true"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }}
    />
  );
}
