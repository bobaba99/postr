/** The right side of the save window: the plain poster, free as always. */
import { SaveButton } from './SaveButton';
import { side, sideTitle, smallText } from './saveStyles';
import { SheetPicture } from './SheetPicture';

interface PlainSideProps {
  picture: HTMLElement | null;
  isDisabled: boolean;
  onSave: () => void;
}

export function PlainSide({ picture, isDisabled, onSave }: PlainSideProps) {
  return (
    <section aria-label="Plain" style={side}>
      <SheetPicture copy={picture} width={270} height={202.5} />
      <h3 style={sideTitle}>Plain</h3>
      <SaveButton look="free" title="Save the plain PDF" isDisabled={isDisabled} onClick={onSave}>
        Free
      </SaveButton>
      <p style={{ ...smallText, lineHeight: 1.5 }}>Your Glow up stays on the poster in the editor either way.</p>
    </section>
  );
}
