/** A small picture of the poster in the save window: a copy of its sheet, scaled down, that takes no click and no focus. */
import { useLayoutEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { PX } from '@/poster/constants';
import { usePosterStore } from '@/stores/posterStore';
import { picture } from './saveStyles';

interface SheetPictureProps {
  /** Null while it is being made: the paper stays empty. */
  copy: HTMLElement | null;
  /** The room for it, in px. The picture has the sheet's shape and fills the room as far as that shape allows. */
  width: number;
  height: number;
}

export function SheetPicture({ copy, width, height }: SheetPictureProps) {
  const doc = usePosterStore((state) => state.doc);
  const room = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const roomWidth = useWidth(room, width);
  useLayoutEffect(() => {
    if (copy) paper.current?.replaceChildren(copy);
  }, [copy]);
  if (!doc) return null;

  const sheet = { width: doc.widthIn * PX, height: doc.heightIn * PX };
  const scale = Math.min(roomWidth / sheet.width, height / sheet.height);
  return (
    <div ref={room}>
      <div
        aria-hidden="true"
        inert
        style={{ ...picture, width: sheet.width * scale, height: sheet.height * scale, background: doc.palette.bg }}
      >
        <div
          ref={paper}
          className={copy ? 'postr-glow-save-picture' : undefined}
          style={{ ...sheet, transform: `scale(${scale})`, transformOrigin: 'top left' }}
        />
      </div>
    </div>
  );
}

/** How wide the column is, up to `most`: in a narrow browser window it has less room than the picture wants. */
function useWidth(column: RefObject<HTMLElement | null>, most: number): number {
  const [width, setWidth] = useState(most);
  useLayoutEffect(() => {
    const measure = () => setWidth(Math.min(column.current?.clientWidth || most, most));
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [column, most]);
  return width;
}
