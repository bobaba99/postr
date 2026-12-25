/** The Glow up panel, in the place of the Style tab while it is open: pick a look for the poster, then change its topic, colors and pieces. */
import { useEffect, useMemo, useState } from 'react';
import type { PosterLook } from '@postr/shared';
import { usePosterStore } from '@/stores/posterStore';
import { PANEL_ID } from '../GlowUpButton';
import type { MixedColor } from '../colorSets';
import { titleOf } from '../dress';
import { useGlowUpStore } from '../glowUpStore';
import type { PanelTab } from '../glowUpStore';
import { withoutChanges } from '../lookChanges';
import { samePicture } from '../lookDetails';
import { refreshSavedLooks } from '../savedLooks';
import { TOPICS } from '../topics';
import { firstLook, useWornLook } from '../wear';
import { ColorsSection } from './ColorsSection';
import { LookTiles } from './LookTiles';
import { PanelButton } from './PanelButton';
import { PanelMessage, useMessage } from './PanelMessage';
import { PiecesTab } from './PiecesTab';
import { TopicMenu } from './TopicMenu';
import { resetChanges } from './clicks';
import { OPEN_TAB, focusInPanel, isFromKeyboard } from './focusInPanel';
import { Cross } from './icons';
import './panel.css';
import { CHIP, DIM, caption, column, hint, line, segment, type } from './styles';
import { useFollowHistory } from './useFollowHistory';
import { usePlanLine } from './usePlanLine';

export function GlowUpPanel() {
  const look = useWornLook();
  const basis = useBasis(look);
  const tab = useGlowUpStore((state) => state.tab);
  const planLine = usePlanLine();
  const { message, say, hush } = useMessage();
  const [openColor, setOpenColor] = useState<MixedColor | null>(null);
  const closeColors = () => setOpenColor(null);
  useFollowHistory();
  useEffect(refreshSavedLooks, []);
  return (
    <div id={PANEL_ID} data-postr-glow-up="" role="region" aria-label="Glow up" className="postr-glow-panel" style={{ ...column(12), paddingTop: 14 }}>
      <Header look={look} onReset={closeColors} />
      <Tabs tab={tab} />
      {tab === 'pieces' ? (
        <PiecesTab look={look} basis={basis} />
      ) : (
        <>
          <TopicMenu look={basis} />
          <LookTiles look={look} basis={basis} say={say} onWearSaved={closeColors} />
          {look && <ColorsSection look={look} openColor={openColor} onOpenColor={setOpenColor} />}
          <div style={hint}>{planLine}</div>
        </>
      )}
      <PanelMessage message={message} onHush={hush} />
    </div>
  );
}

/** What the panel shows on a plain poster too: the look that a first click would start from. */
function useBasis(look: PosterLook | null): PosterLook {
  const title = usePosterStore((state) => titleOf(state.doc));
  const remembered = useGlowUpStore((state) => state.remembered);
  // firstLook reads the title and what was worn before from the stores, so both are named here.
  return useMemo(() => look ?? firstLook(), [look, title, remembered]);
}

function Header({ look, onReset }: { look: PosterLook | null; onReset: () => void }) {
  const isChanged = look !== null && !samePicture(withoutChanges(look), look, TOPICS);
  const reset = () => {
    focusInPanel(OPEN_TAB);
    resetChanges();
    onReset();
  };
  return (
    <div style={{ ...line(8), justifyContent: 'space-between', height: 26 }}>
      <span style={{ ...caption, fontSize: 13 }}>GLOW UP</span>
      <span style={line(8)}>
        {isChanged && (
          <PanelButton className="postr-glow-words" onClick={reset} style={{ ...line(0), ...type(13, 600, '#b8acff'), height: 26, padding: '0 6px' }}>
            Reset my changes
          </PanelButton>
        )}
        <PanelButton
          title="Close"
          aria-label="Close Glow up"
          onClick={closePanel}
          style={{ display: 'grid', placeItems: 'center', width: 26, height: 26, marginRight: -6, borderRadius: 6, color: DIM }}
        >
          <Cross />
        </PanelButton>
      </span>
    </div>
  );
}

/** People who close it from the keyboard go on at the button that opens it again. */
function closePanel(click: { detail: number }): void {
  if (isFromKeyboard(click)) document.querySelector<HTMLElement>(`[aria-controls="${PANEL_ID}"]`)?.focus();
  useGlowUpStore.setState({ open: false, selected: null });
}

const TABS: readonly { id: PanelTab; name: string }[] = [
  { id: 'look', name: 'Look' },
  { id: 'pieces', name: 'Pieces' },
];

/** Looks are about the whole poster, so the picked piece is let go on the way to them. */
const openTab = (tab: PanelTab): void => useGlowUpStore.setState(tab === 'look' ? { tab, selected: null } : { tab });

function Tabs({ tab }: { tab: PanelTab }) {
  return (
    <div style={{ display: 'flex', gap: 3, padding: 3, borderRadius: 9, background: CHIP }}>
      {TABS.map(({ id, name }) => (
        <PanelButton
          key={id}
          data-postr-glow-tab={id}
          aria-pressed={tab === id}
          onClick={() => openTab(id)}
          style={{ ...segment(tab === id), flex: 1, height: 30, borderRadius: 6, fontSize: 13.5 }}
        >
          {name}
        </PanelButton>
      ))}
    </div>
  );
}
