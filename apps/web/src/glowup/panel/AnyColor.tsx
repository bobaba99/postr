/** The browser's own color field behind a round rainbow, for a color that no swatch has. */
import { useRef, useState } from 'react';
import { useColorDrag } from './useColorDrag';

interface AnyColorProps {
  /** `#rrggbb`, the color in use, where the field starts. */
  color: string;
  onPick: (color: string) => void;
}

const RAINBOW = 'conic-gradient(from 210deg, #f2c14e, #e4572e, #d6336c, #5b45c9, #1a80bb, #2f9e77, #f2c14e)';

export function AnyColor({ color, onPick }: AnyColorProps) {
  const field = useRef<HTMLInputElement>(null);
  // The poster may take a darker color than the one picked, for words that stay readable. Shown in the
  // field in the middle of a drag, that color would pull the mark away from under the pointer.
  const [picked, setPicked] = useState<string | null>(null);
  const { hold, letGo } = useColorDrag(field, () => setPicked(null));
  return (
    <label className="postr-glow-press postr-glow-any" title="Any color" style={{ position: 'relative', display: 'block', width: 27, height: 27, cursor: 'pointer' }}>
      <input
        ref={field}
        type="color"
        aria-label="Any color"
        data-no-anim=""
        value={picked ?? color}
        onChange={(event) => {
          if (event.nativeEvent.type === 'input') {
            hold();
            setPicked(event.target.value);
          }
          onPick(event.target.value);
        }}
        onBlur={letGo}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
      />
      <span
        style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: RAINBOW, boxShadow: '0 0 0 1px #5a5a70', pointerEvents: 'none' }}
      />
    </label>
  );
}
