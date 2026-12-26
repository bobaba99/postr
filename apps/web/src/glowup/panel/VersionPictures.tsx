/** Small pictures of every drawing a piece can have. A click puts one on the poster. */
import { memo, useId, useMemo } from 'react';
import type { PosterLook, VariedPieceId } from '@postr/shared';
import { usePosterStore } from '@/stores/posterStore';
import { WHITE } from '../drawing/colors';
import { RECIPES, versionsOf } from '../drawing/versions';
import { piecesToVary, throwOf, topicOfPiece } from '../fresh/graphics';
import { useGlowUpStore } from '../glowUpStore';
import { readColor } from '../look';
import { TOPICS } from '../topics';
import { PanelButton } from './PanelButton';
import { chooseVersion } from './clicks';
import { nameOfVersion } from './drawingNames';
import { Again } from './icons';
import { HEADING_WORDS, drawSample, windowOn } from './sampleSheet';
import { CHIP, frame, grid } from './styles';

/** How many pictures stand side by side, and the shape of one. */
const SHAPES: Readonly<Record<VariedPieceId, { across: number; ratio: string }>> = {
  drawing: { across: 5, ratio: '1 / 1' },
  headingIcons: { across: 5, ratio: '1 / 1' },
  scenery: { across: 2, ratio: '150 / 62' },
  bottomBorder: { across: 3, ratio: '90 / 26' },
  headingLines: { across: 3, ratio: '64 / 26' },
};

interface VersionPicturesProps {
  piece: VariedPieceId;
  /** The piece as the panel calls it. */
  name: string;
  look: PosterLook;
}

export function VersionPictures({ piece, name, look }: VersionPicturesProps) {
  const drawn = useGlowUpStore((state) => state.drawn);
  if (!piecesToVary(look, drawn).includes(piece)) return null; // no picture for a choice that would change nothing here
  const topic = topicOfPiece(look, piece);
  const count = versionsOf(TOPICS[topic], piece);
  const { across, ratio } = SHAPES[piece];
  const now = look.versions[piece] ?? 0;
  // The hills keep the shape they have now, whichever scenery stands on them.
  const lastThrow = piece === 'scenery' ? now - (now % RECIPES) : 0;
  const shown = now - lastThrow < count ? now - lastThrow : 0;
  const tile = { display: 'grid', placeItems: 'center', overflow: 'hidden', aspectRatio: ratio, borderRadius: 6 } as const;
  return (
    <div role="group" aria-label={`${name}: pictures`} style={grid(across, 8)}>
      {Array.from({ length: count }, (_, place) => {
        const label = nameOfVersion(piece, topic, place);
        return (
          <PanelButton
            key={place}
            title={label}
            aria-label={label}
            aria-pressed={place === shown}
            onClick={() => chooseVersion(piece, lastThrow + place)}
            style={{ ...tile, background: WHITE, boxShadow: frame(place === shown) }}
          >
            <VersionPicture piece={piece} version={lastThrow + place} look={look} />
          </PanelButton>
        );
      })}
      {piece === 'scenery' && (
        <PanelButton
          title="Other hills"
          aria-label="Other hills"
          onClick={() => chooseVersion(piece, throwOf(Math.random) * RECIPES + shown)}
          style={{ ...tile, background: CHIP, color: '#cfc7ff', boxShadow: frame(false) }}
        >
          <Again />
        </PanelButton>
      )}
    </div>
  );
}

interface VersionPictureProps {
  piece: VariedPieceId;
  version: number;
  look: PosterLook;
}

const isSame = (before: VersionPictureProps, after: VersionPictureProps) => JSON.stringify(before) === JSON.stringify(after);

const VersionPicture = memo(function VersionPicture({ piece, version, look }: VersionPictureProps) {
  const paper = readColor(usePosterStore((state) => state.doc?.palette.bg)) ?? WHITE;
  const clipId = useId();
  const drawn = useMemo(() => drawSample(look, piece, version, paper, clipId), [look, piece, version, paper, clipId]);
  const [left, top, right, bottom] = windowOn(piece, drawn);
  const [wordsLeft, wordsTop, wordsRight, wordsBottom] = HEADING_WORDS;
  return (
    <svg
      aria-hidden="true"
      viewBox={`${left} ${top} ${right - left} ${bottom - top}`}
      style={{ display: 'block', width: '100%', height: '100%', background: (piece === 'drawing' && drawn.colors.banner) || paper }}
    >
      {piece === 'headingLines' && (
        <rect x={wordsLeft} y={wordsTop + 1} width={wordsRight - wordsLeft} height={wordsBottom - wordsTop - 3} rx={2} fill={drawn.colors.headingWords ?? '#9a9aa5'} />
      )}
      <g dangerouslySetInnerHTML={{ __html: drawn.markup }} />
    </svg>
  );
}, isSame);
