/** A small picture of the open poster in one look, for a tile of the panel: its layer, its words as bars, its figures as shapes. */
import { memo, useDeferredValue, useMemo } from 'react';
import type { PosterLook } from '@postr/shared';
import { ACK_BLOCK_ID } from '@/export/ackBlock';
import { usePosterStore } from '@/stores/posterStore';
import { WHITE } from '../drawing/colors';
import { drawLook } from '../drawing/lookLayer';
import type { Sheet } from '../drawing/placement';
import { useGlowUpStore } from '../glowUpStore';
import { readColor } from '../look';
import { TOPICS } from '../topics';
import { BlockShapes } from './BlockShapes';

interface LookPictureProps {
  /** Null is Original, the poster without a look. */
  look: PosterLook | null;
  /** Only this picture has it: an SVG clip is found by its id, and all pictures are on one page. */
  name: string;
}

/** The frame of a picture, in px. */
export const PICTURE = { width: 98, height: 73 };

/** It fills the frame it is put in, which gives it its shape. */
const filling = { position: 'absolute', inset: 0, display: 'block', width: '100%', height: '100%' } as const;

const isSame = (before: LookPictureProps, after: LookPictureProps) =>
  before.name === after.name && JSON.stringify(before.look) === JSON.stringify(after.look);

export const LookPicture = memo(function LookPicture({ look, name }: LookPictureProps) {
  // A drawing takes a few milliseconds, so typing and dragging go first and the pictures follow.
  const measured = useDeferredValue(useGlowUpStore((state) => state.measured));
  const lookToDraw = useDeferredValue(look);
  const palette = usePosterStore((state) => state.doc?.palette);
  const styles = usePosterStore((state) => state.doc?.styles);
  const paper = readColor(palette?.bg) ?? WHITE;
  const drawn = useMemo(() => {
    if (!measured || !lookToDraw) return null;
    return drawLook({ ...measured, look: lookToDraw, topics: TOPICS, paper, logoId: ACK_BLOCK_ID, clipId: `postr-look-tile-${name}` });
  }, [measured, lookToDraw, paper, name]);

  if (!measured || !palette || !styles) return <span style={{ ...filling, background: paper }} />;
  const { sheet, blocks } = measured;
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${sheet.width} ${sheet.height}`}
      preserveAspectRatio={`xMidYMid ${fillsTheFrame(sheet) ? 'slice' : 'meet'}`}
      style={filling}
    >
      <rect width={sheet.width} height={sheet.height} fill={paper} />
      {drawn && <g dangerouslySetInnerHTML={{ __html: drawn.markup }} />}
      <BlockShapes blocks={blocks} colors={drawn?.colors ?? {}} palette={palette} styles={styles} />
    </svg>
  );
}, isSame);

/** The usual 4:3 sheet differs from the frame by a third of a pixel, which would show as a dark line at both sides. */
const fillsTheFrame = ({ width, height }: Sheet): boolean => Math.abs(width / height - PICTURE.width / PICTURE.height) < 0.03;
