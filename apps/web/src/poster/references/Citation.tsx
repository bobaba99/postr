/** One entry of the reference list, with its italics. */
import type { CitationPiece } from './apa';

export function Citation({ pieces }: { pieces: readonly CitationPiece[] }) {
  return <>{pieces.map(({ text, italic }, i) => (italic ? <em key={i}>{text}</em> : text))}</>;
}
