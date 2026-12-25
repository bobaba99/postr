/** Lets people click the pieces of the look on the poster, for as long as the panel is on screen. */
import { useGlowUpStore } from './glowUpStore';
import { useParts } from './loadParts';

export interface LookEditingProps {
  /** The sheet, in units. */
  width: number;
  height: number;
  /** Screen pixels per unit. */
  zoom: number;
  /** A piece was picked: a picked block is let go. */
  onPick: () => void;
}

export function LookEditingSlot(props: LookEditingProps) {
  const isShown = useGlowUpStore((state) => state.shown && !state.plain && state.drawn !== null);
  const { parts } = useParts(isShown);
  return parts ? <parts.LookEditing {...props} /> : null;
}
