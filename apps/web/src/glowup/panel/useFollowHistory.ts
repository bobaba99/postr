/** Keeps the panel in step with the look on the poster, which Undo and Redo change from outside the panel. */
import { useEffect } from 'react';
import { usePosterStore } from '@/stores/posterStore';
import { useGlowUpStore } from '../glowUpStore';
import { piecesOff, readLook } from '../look';
import { firstLook, wornLook } from '../wear';
import { madeSetsNow } from './colorSetList';

/** The set that the poster wears keeps its button, as the poster wore it last. */
function keepSet(): void {
  const look = wornLook();
  if (look) useGlowUpStore.setState(({ madeSets }) => ({ madeSets: madeSetsNow(look, madeSets) }));
}

export function useFollowHistory(): void {
  useEffect(() => {
    keepSet();
    // `wear` remembers a look right before it takes it off. Undo and Redo do not.
    let isTakenOffByHand = false;
    const stopWatchingPanel = useGlowUpStore.subscribe((now, before) => {
      if (now.remembered !== before.remembered) isTakenOffByHand = true;
    });
    const stopWatchingPoster = usePosterStore.subscribe((now, before) => {
      if (now.doc?.look === before.doc?.look) return;
      keepSet();
      const look = wornLook();
      const { selected } = useGlowUpStore.getState();
      // A poster that Undo made plain needs a look to pick; a person who took the last piece off goes on with pieces.
      if (!look && !isTakenOffByHand) {
        const last = readLook(before.doc?.look) ?? firstLook();
        useGlowUpStore.setState({ tab: 'look', remembered: { ...firstLook(), id: last.id } });
      }
      // Scenery without its banner stays picked: it shows its choices again as soon as the banner is back.
      if (selected && (!look || piecesOff(look).includes(selected))) useGlowUpStore.setState({ selected: null });
      isTakenOffByHand = false;
    });
    return () => {
      stopWatchingPanel();
      stopWatchingPoster();
    };
  }, []);
}
