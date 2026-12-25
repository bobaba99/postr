/** The one click for a plain poster: a finished look in the topic of its title, or the one it wore before Original. */
import { firstLook, wear } from '../wear';
import { PanelButton } from './PanelButton';
import { OPEN_TAB, focusInPanel } from './focusInPanel';
import { WHITE, column, hint, line, type } from './styles';

export function GlowUpNow() {
  const glowUp = () => {
    // The button goes with the click, and people who move with the keyboard go on from the tab below it.
    focusInPanel(OPEN_TAB);
    wear(firstLook());
  };
  return (
    <div style={column(8)}>
      <PanelButton
        className="postr-glow-now"
        onClick={glowUp}
        style={{ ...line(0), ...type(15, 600, WHITE), justifyContent: 'center', height: 44, borderRadius: 9 }}
      >
        Glow up my poster
      </PanelButton>
      <div style={hint}>One click. Your words and figures stay put.</div>
    </div>
  );
}
