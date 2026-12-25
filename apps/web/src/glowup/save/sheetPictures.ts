/** Takes the two pictures of the save window: the copies of the sheet that the two PDFs are written from, with its look and without it. */
import { useEffect, useState } from 'react';
import type { PosterDoc } from '@postr/shared';
import { stripEditorChrome } from '@/export/stripEditorChrome';
import { usePosterStore } from '@/stores/posterStore';
import { CLIP_ID } from '../glowUpStore';
import { copySheet } from './copySheet';

/** Null until the copy can be seen. */
export interface SheetPictures {
  dressed: HTMLElement | null;
  plain: HTMLElement | null;
}

/** Taken once, when the window opens. */
export function useSheetPictures(): SheetPictures {
  const [pictures, setPictures] = useState<SheetPictures>({ dressed: null, plain: null });
  useEffect(() => {
    let isGone = false;
    const show = (taken: Partial<SheetPictures>) => {
      if (!isGone) setPictures((shown) => ({ ...shown, ...taken }));
    };
    // Both copies redraw the sheet at once, which React refuses to do while it runs an effect.
    queueMicrotask(() => {
      const sheet = document.getElementById('poster-canvas');
      const { doc } = usePosterStore.getState();
      if (!isGone && sheet && doc) takePictures(sheet, doc, show);
    });
    return () => {
      isGone = true;
    };
  }, []);
  return pictures;
}

function takePictures(sheet: HTMLElement, doc: PosterDoc, show: (taken: Partial<SheetPictures>) => void): void {
  // The look comes first: for the plain copy, the charts on the sheet lose their colors and are drawn again.
  const dressed = forPicture(withOwnClip(copySheet(sheet, doc, true).sheet));
  const { sheet: copy, ready } = copySheet(sheet, doc, false);
  const plain = forPicture(copy);
  show({ dressed, plain: ready ? null : plain });
  // Before that, its charts still have the look's colors.
  ready
    ?.catch((error: unknown) => console.error('[glow up] a chart of the plain picture was not drawn', error))
    .then(() => show({ plain }));
}

/** An SVG clip is found by its id, and the first one on the page is hidden behind Preview, where it cuts nothing. */
function withOwnClip(copy: HTMLElement): HTMLElement {
  const layer = copy.querySelector('[data-postr-look]');
  if (layer) layer.innerHTML = layer.innerHTML.replaceAll(CLIP_ID, `${CLIP_ID}-save`);
  return copy;
}

/** At its natural size, without the editor's handles, and without the id by which the editor finds its sheet. */
function forPicture(copy: HTMLElement): HTMLElement {
  stripEditorChrome(copy);
  copy.removeAttribute('id');
  copy.style.transform = '';
  return copy;
}
