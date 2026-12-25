/** The Pieces tab: one row per piece of the look, with its color and its switch. One row at a time shows its choices. */
import { useMemo } from 'react';
import type { ReactNode } from 'react';
import type { PieceId, PosterLook } from '@postr/shared';
import { useGlowUpStore } from '../glowUpStore';
import { PIECE_IDS, PIECE_NAMES } from '../look';
import { detailsOf } from '../lookDetails';
import { TOPICS } from '../topics';
import { PanelButton } from './PanelButton';
import { PieceChoices } from './PieceChoices';
import { canSwitch, flipPiece, openPiece } from './clicks';
import { DIM, WHITE, column, dot, hint, line, type } from './styles';

interface PiecesTabProps {
  /** Null on a plain poster. */
  look: PosterLook | null;
  /** The look the rows describe: the poster's, or the one that comes with a first piece. */
  basis: PosterLook;
}

export function PiecesTab({ look, basis }: PiecesTabProps) {
  const selected = useGlowUpStore((state) => state.selected);
  const details = useMemo(() => detailsOf(basis, TOPICS), [basis]);
  const isCloseup = basis.id === 'closeup';
  const nameOf = (piece: PieceId) => (piece === 'banner' && isCloseup ? 'Title line' : PIECE_NAMES[piece]);
  const pieces = PIECE_IDS.filter((piece) => piece !== 'scenery' || !isCloseup);
  return (
    <div style={column(3)}>
      <div style={{ ...hint, paddingBottom: 6 }}>
        {look ? 'Click a piece on the poster to change it.' : 'Your poster is plain now. Switch on a single piece, or pick a look.'}
      </div>
      {pieces.map((piece) => {
        const isOn = look !== null && details.pieces[piece].shows;
        const isOpen = isOn && selected === piece;
        return (
          <PieceRow
            key={piece}
            piece={piece}
            name={nameOf(piece)}
            color={details.pieces[piece].color}
            isOn={isOn}
            isOpen={isOpen}
            isPossible={canSwitch(look, piece)}
          >
            {isOpen && <PieceChoices piece={piece} name={nameOf(piece)} look={basis} details={details} />}
          </PieceRow>
        );
      })}
    </div>
  );
}

interface PieceRowProps {
  piece: PieceId;
  name: string;
  color: string;
  isOn: boolean;
  isOpen: boolean;
  /** Scenery has nothing to stand on without a banner. */
  isPossible: boolean;
  children: ReactNode;
}

function PieceRow({ piece, name, color, isOn, isOpen, isPossible, children }: PieceRowProps) {
  return (
    <div style={{ marginLeft: piece === 'scenery' ? 16 : 0, borderRadius: 8, background: isOpen ? '#1d1d2a' : 'transparent' }}>
      <div style={{ ...line(0), height: 40, paddingRight: 9 }}>
        <PanelButton
          still
          data-postr-glow-piece={piece}
          aria-expanded={isOpen}
          onClick={() => openPiece(piece)}
          style={{ ...line(9), ...type(14, 600, isOn ? WHITE : DIM), flex: 1, height: 40, paddingLeft: 11 }}
        >
          <span>{name}</span>{' '}
          {!isPossible && <span style={type(12.5, 500, DIM)}>needs the banner</span>}
        </PanelButton>
        <PanelButton
          title="Change color"
          aria-label={`${name}: change color`}
          onClick={() => openPiece(piece)}
          style={{ display: 'grid', placeItems: 'center', width: 26, height: 26, marginRight: 8 }}
        >
          <span style={{ ...dot(18, color), opacity: isOn ? 1 : 0.35 }} />
        </PanelButton>
        <Switch name={name} isOn={isOn} isPossible={isPossible} onClick={() => flipPiece(piece)} />
      </div>
      {children}
    </div>
  );
}

function Switch({ name, isOn, isPossible, onClick }: { name: string; isOn: boolean; isPossible: boolean; onClick: () => void }) {
  return (
    <PanelButton
      still
      role="switch"
      aria-checked={isOn}
      aria-disabled={!isPossible}
      aria-label={name}
      onClick={onClick}
      style={{ ...line(0), width: 40, height: 26, padding: 2, opacity: isPossible ? 1 : 0.4 }}
    >
      <span
        className="postr-glow-track"
        style={{ boxSizing: 'border-box', width: 36, height: 21, padding: 2, borderRadius: 11, background: isOn ? '#6a55da' : '#3a3a4c' }}
      >
        <span
          className="postr-glow-knob"
          style={{ display: 'block', width: 17, height: 17, borderRadius: '50%', background: WHITE, transform: `translateX(${isOn ? 15 : 0}px)` }}
        />
      </span>
    </PanelButton>
  );
}
