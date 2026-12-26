/** Makes something else of the look on the poster, as often as somebody clicks. */
import type { PosterLook } from '@postr/shared';
import { usePosterStore } from '@/stores/posterStore';
import { piecesToVary } from '../fresh/graphics';
import { useGlowUpStore } from '../glowUpStore';
import { PanelButton } from './PanelButton';
import type { Say } from './PanelMessage';
import { makeColors, makeGraphics } from './clicks';
import { areAllKept } from './colorsNow';
import { Again } from './icons';
import { grid, line, type } from './styles';

export function FreshButtons({ look, say }: { look: PosterLook; say: Say }) {
  const drawn = useGlowUpStore((state) => state.drawn);
  const hasDrawings = piecesToVary(look, drawn).length > 0;
  const allStay = usePosterStore((state) => areAllKept(look, state.doc?.blocks ?? []));
  const drawOthers = () => {
    if (!makeGraphics()) say('Your title leaves no room for a drawing. Switch another piece on under Pieces.');
  };
  const mixOthers = () => {
    if (!makeColors()) say('Nothing on your poster takes new colors now. Change that under Pieces.');
  };
  return (
    <div style={grid(2, 8)}>
      <FreshButton name="New graphics" whyNot={hasDrawings ? null : 'Your poster shows no drawings now. Switch one on under Pieces.'} onMake={drawOthers} say={say} />
      <FreshButton name="New colors" whyNot={allStay ? 'The colors on your poster all stay now. Unlock one of them under Colors.' : null} onMake={mixOthers} say={say} />
    </div>
  );
}

interface FreshButtonProps {
  name: string;
  /** Said by the button when a click would change nothing. */
  whyNot: string | null;
  onMake: () => void;
  say: Say;
}

function FreshButton({ name, whyNot, onMake, say }: FreshButtonProps) {
  return (
    <PanelButton
      className="postr-glow-fresh"
      title={whyNot ?? undefined}
      aria-disabled={whyNot !== null}
      onClick={() => (whyNot === null ? onMake() : say(whyNot))}
      style={{ ...line(7), ...type(13.5, 600, '#cfc7ff'), justifyContent: 'center', height: 36, borderRadius: 8, opacity: whyNot === null ? 1 : 0.4 }}
    >
      <Again />
      {name}
    </PanelButton>
  );
}
