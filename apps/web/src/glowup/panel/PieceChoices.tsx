/** The open part of a piece: its colors, its drawings, the place and size of the subject, and the topic it is drawn from. */
import { useMemo } from 'react';
import type { PieceId, PosterLook, SwappablePieceId, TopicId } from '@postr/shared';
import { usePosterStore } from '@/stores/posterStore';
import { SIDES, sidesWithRoom } from '../editing/drawingPlace';
import { useGlowUpStore } from '../glowUpStore';
import { DRAWING_SIZES, SWAPPABLE_PIECES, TOPIC_IDS, TOPIC_NAMES, isVaried } from '../look';
import type { LookDetails } from '../lookDetails';
import { PanelButton } from './PanelButton';
import { Swatches } from './Swatches';
import { VersionPictures } from './VersionPictures';
import { choosePieceColor, chooseSide, chooseSize, takePieceFrom } from './clicks';
import { TopicIcon } from './icons';
import { pieceSwatches } from './pieceSwatches';
import { TEXT, column, grid, line, segment, type } from './styles';

interface PieceChoicesProps {
  piece: PieceId;
  /** The piece as the panel calls it. */
  name: string;
  look: PosterLook;
  details: LookDetails;
}

const isSwappable = (piece: PieceId): piece is SwappablePieceId => (SWAPPABLE_PIECES as readonly PieceId[]).includes(piece);

export function PieceChoices({ piece, name, look, details }: PieceChoicesProps) {
  const palette = usePosterStore((state) => state.doc?.palette);
  return (
    <div className="postr-glow-fade" style={{ ...column(11), padding: '3px 11px 13px' }}>
      <Swatches
        label={`${name}: color`}
        choices={pieceSwatches(piece, look, details, palette)}
        color={details.pieces[piece].color}
        onAnyColor={(color) => choosePieceColor(piece, color, `glow-up-${piece}`)}
      />
      {piece === 'drawing' && <DrawingPlace look={look} />}
      {isVaried(piece) && <VersionPictures piece={piece} name={name} look={look} />}
      {isSwappable(piece) && (
        <TopicGrid label={`${name}: topic`} current={look.swaps[piece] ?? look.topic} onPick={(topic) => takePieceFrom(topic, piece)} />
      )}
    </div>
  );
}

const SIDE_NAMES = {
  left: { text: 'Left', name: 'On the left' },
  right: { text: 'Right', name: 'On the right' },
};

const [LARGE, MEDIUM, SMALL] = DRAWING_SIZES;
const SIZES = [
  { size: SMALL, text: 'S', name: 'Small' },
  { size: MEDIUM, text: 'M', name: 'Medium' },
  { size: LARGE, text: 'L', name: 'Large' },
] as const;

const pair = { display: 'flex', gap: 2, padding: 2, borderRadius: 7, background: '#14141d' };
const part = (isOn: boolean, minWidth: number) => ({ ...segment(isOn), minWidth, height: 26, padding: '0 9px', borderRadius: 5, fontSize: 12.5 });

function DrawingPlace({ look }: { look: PosterLook }) {
  const measured = useGlowUpStore((state) => state.measured);
  const withRoom = useMemo(() => (measured ? sidesWithRoom(measured, look) : SIDES), [measured, look]);
  const canMove = withRoom.length === 2;
  const standsOn = canMove ? look.drawingSide : withRoom[0];
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
      <div role="group" aria-label="Side of the drawing" style={pair}>
        {SIDES.map((side) => (
          <PanelButton
            key={side}
            title={withRoom.includes(side) ? undefined : 'No room on this side'}
            aria-label={SIDE_NAMES[side].name}
            aria-pressed={standsOn === side}
            aria-disabled={!withRoom.includes(side)}
            onClick={() => canMove && chooseSide(side)}
            style={{ ...part(standsOn === side, 44), opacity: withRoom.includes(side) ? 1 : 0.4 }}
          >
            {SIDE_NAMES[side].text}
          </PanelButton>
        ))}
      </div>
      {look.id !== 'closeup' && (
        <div role="group" aria-label="Size of the drawing" style={pair}>
          {SIZES.map(({ size, text, name }) => (
            <PanelButton
              key={text}
              title={name}
              aria-pressed={look.drawingSize === size}
              onClick={() => chooseSize(size)}
              style={part(look.drawingSize === size, 32)}
            >
              {text}
            </PanelButton>
          ))}
        </div>
      )}
    </div>
  );
}

interface TopicGridProps {
  label: string;
  current: TopicId;
  onPick: (topic: TopicId) => void;
}

function TopicGrid({ label, current, onPick }: TopicGridProps) {
  return (
    <div role="group" aria-label={label} style={grid(3, '1px 3px')}>
      {TOPIC_IDS.map((topic) => (
        <PanelButton
          key={topic}
          className="postr-glow-row"
          aria-pressed={topic === current}
          onClick={() => onPick(topic)}
          style={{ ...line(5), ...type(12, 500, TEXT), height: 28, padding: '0 5px', borderRadius: 5, letterSpacing: '-0.005em' }}
        >
          <TopicIcon topic={topic} size={15} />
          <span>{TOPIC_NAMES[topic]}</span>
        </PanelButton>
      ))}
    </div>
  );
}
