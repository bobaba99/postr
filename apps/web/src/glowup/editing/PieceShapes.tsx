/** The look's shapes once more, unseen and above the blocks: they take the clicks and show which piece the pointer is on. */
import { useMemo } from 'react';
import type { CSSProperties } from 'react';
import type { PieceId, PosterLook } from '@postr/shared';
import { CLIP_ID, useGlowUpStore } from '../glowUpStore';
import { PIECE_IDS, pieceName } from '../look';
import { pick } from './pieceActions';
import { movedByTouch, shapesLayer } from './styles';
import type { OnPress } from './useDrawingDrag';
import { pathAroundWords } from './wordHoles';

interface PieceShapesProps {
  look: PosterLook;
  /** What the layer under the blocks shows. */
  markup: string;
  width: number;
  height: number;
  zoom: number;
  picked: PieceId | null;
  onPressDrawing: OnPress;
}

const WORDS_CLIP_ID = `${CLIP_ID}-words`;

/** Pixels on screen. A line of the look is 2 or 3 of them high, and a hand needs more. */
const BESIDE_A_LINE = 5;

const isThin = (piece: PieceId, look: PosterLook): boolean =>
  piece === 'headingLines' || piece === 'headingIcons' || piece === 'bottomBorder' || (piece === 'banner' && look.id === 'closeup');

/** Otherwise the editor would start to select blocks with a rectangle. */
const keepPress: OnPress = (event) => event.stopPropagation();

export function PieceShapes({ look, markup, width, height, zoom, picked, onPressDrawing }: PieceShapesProps) {
  const blocks = useGlowUpStore((state) => state.measured?.blocks);
  const { clips, pieces } = useMemo(() => pieceByPiece(markup, look), [markup, look]);
  const aroundWords = useMemo(() => pathAroundWords(blocks ?? [], width, height), [blocks, width, height]);
  return (
    <svg
      className="postr-glow-shapes"
      aria-hidden="true"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ ...shapesLayer, '--postr-glow-beside': `${(2 * BESIDE_A_LINE) / zoom}px` } as CSSProperties}
    >
      <clipPath id={WORDS_CLIP_ID}>
        <path d={aroundWords} clipRule="evenodd" />
      </clipPath>
      <g dangerouslySetInnerHTML={clips} />
      <g clipPath={`url(#${WORDS_CLIP_ID})`}>
        {pieces.map(({ piece, shapes }) => (
          <g
            key={piece}
            className="postr-glow-shape"
            data-piece={piece}
            data-picked={piece === picked || undefined}
            data-thin={isThin(piece, look) || undefined}
            onClick={(event) => {
              event.stopPropagation();
              pick(piece);
            }}
            onPointerDown={piece === 'drawing' ? onPressDrawing : keepPress}
            style={piece === 'drawing' ? movedByTouch : undefined}
            dangerouslySetInnerHTML={shapes}
          />
        ))}
      </g>
    </svg>
  );
}

/** React draws the shapes anew for every new object of this kind, and a shape replaced between press and release gets no click. */
interface Shapes {
  __html: string;
}

interface PieceMarkup {
  piece: PieceId;
  shapes: Shapes;
}

const CUT_BY_STYLE = /style="clip-path:path\('([^']*)'\) view-box"/g;

/**
 * Safari misses the pointer in shapes that a style cuts: ten drawings were out of reach. Cut by a clipPath
 * element, the same shapes look the same and are found.
 */
function cutByElements(markup: string): string {
  const cuts: string[] = [];
  const shapes = markup.replace(CUT_BY_STYLE, (_, outline: string) => {
    const id = `${CLIP_ID}-cut-${cuts.length}`;
    cuts.push(`<clipPath id="${id}"><path d="${outline}"/></clipPath>`);
    return `clip-path="url(#${id})"`;
  });
  return cuts.join('') + shapes;
}

/** The layer's markup by piece. Its style element stays out: it is for the blocks' words. */
function pieceByPiece(markup: string, look: PosterLook): { clips: Shapes; pieces: PieceMarkup[] } {
  const layer = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  // A clip is found by its id in the whole page: with two of the same name, the look could lose its own.
  layer.innerHTML = cutByElements(markup.replaceAll(CLIP_ID, `${CLIP_ID}-editing`));
  const groupsOf = (piece: PieceId) => [...layer.querySelectorAll(`[data-piece="${piece}"]`)];
  return {
    clips: { __html: [...layer.querySelectorAll('clipPath')].map((clip) => clip.outerHTML).join('') },
    pieces: PIECE_IDS.filter((piece) => groupsOf(piece).length).map((piece) => ({
      piece,
      shapes: withName(pieceName(piece, look), groupsOf(piece)),
    })),
  };
}

/** The name shows beside a pointer that rests on the piece. */
const withName = (name: string, groups: readonly Element[]): Shapes => ({
  __html: `<title>${name}</title>${groups.map((group) => group.innerHTML).join('')}`,
});
