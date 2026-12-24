/** A row of round colors to click, with any other color at its end. */
import { AnyColor } from './AnyColor';
import { PanelButton } from './PanelButton';
import { line } from './styles';

export interface SwatchChoice {
  name: string;
  color: string;
  isOn: boolean;
  pick: () => void;
}

interface SwatchesProps {
  /** What the colors are for, for people who hear the page. */
  label: string;
  choices: readonly SwatchChoice[];
  /** The color in use now. */
  color: string;
  onAnyColor: (color: string) => void;
}

const ring = (isOn: boolean) => (isOn ? '0 0 0 2px #1b1b27, 0 0 0 4px #fff' : '0 0 0 1px #5a5a70');

export function Swatches({ label, choices, color, onAnyColor }: SwatchesProps) {
  return (
    <div role="group" aria-label={label} style={{ ...line(10), flexWrap: 'wrap' }}>
      {choices.map((choice) => (
        <PanelButton
          key={choice.name}
          title={choice.name}
          aria-label={choice.name}
          aria-pressed={choice.isOn}
          onClick={choice.pick}
          style={{ width: 27, height: 27, borderRadius: '50%', background: choice.color, boxShadow: ring(choice.isOn) }}
        />
      ))}
      <AnyColor color={color} onPick={onAnyColor} />
    </div>
  );
}
