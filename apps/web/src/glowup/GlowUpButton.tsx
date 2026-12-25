/** "Glow up" in the editor's top bar: one click dresses the poster and opens the panel. */
import { useState } from 'react';
import type { CSSProperties } from 'react';
import { usePosterStore } from '@/stores/posterStore';
import { topBarGroup } from '@/poster/HistoryButtons';
import { useGlowUpStore } from './glowUpStore';
import { loadParts } from './loadParts';

/** The panel's id in the page, which the button names as what it opens. */
export const PANEL_ID = 'postr-glow-up-panel';

interface GlowUpButtonProps {
  left: number;
  /** Shows the sidebar's Style tab, where the panel is. */
  onShowPanel: () => void;
}

export function GlowUpButton({ left, onShowPanel }: GlowUpButtonProps) {
  const hasDoc = usePosterStore((state) => state.doc !== null);
  const wearsLook = usePosterStore((state) => Boolean(state.doc?.look));
  const isShown = useGlowUpStore((state) => state.shown);
  const [isLoading, setIsLoading] = useState(false);
  if (!hasDoc) return null;

  const press = async () => {
    if (isShown && wearsLook) return useGlowUpStore.setState({ open: false });
    useGlowUpStore.setState({ open: true, tab: 'look', selected: null });
    onShowPanel();
    if (wearsLook) return undefined;
    const { posterId } = usePosterStore.getState();
    setIsLoading(true);
    try {
      const { firstLook, wear } = await loadParts();
      // On a slow connection, the person can be at another poster by now.
      if (usePosterStore.getState().posterId === posterId) wear(firstLook());
    } catch {
      // The panel, open now, says that the drawings did not load and offers another try.
    } finally {
      setIsLoading(false);
    }
    return undefined;
  };

  return (
    <button
      type="button"
      data-postr-glow-up=""
      aria-label="Glow up"
      title="Glow up: a finished look for your poster"
      aria-expanded={isShown}
      aria-controls={isShown ? PANEL_ID : undefined}
      aria-busy={isLoading || undefined}
      // The drawings start to load as soon as somebody points at the button.
      onPointerEnter={() => void loadParts().catch(() => undefined)}
      onClick={() => void press()}
      style={{ ...button, left, border: `1px solid ${wearsLook ? '#7c6aed' : '#2a2a3a'}`, background: isShown ? '#2a2350' : '#1a1a26' }}
    >
      <Mark />
      <span data-postr-glow-up-label="">Glow up</span>
    </button>
  );
}

const button: CSSProperties = {
  ...topBarGroup,
  height: 36,
  boxSizing: 'border-box',
  padding: '0 14px 0 10px',
  gap: 9,
  color: '#fff',
  font: "600 14px 'DM Sans', system-ui, sans-serif",
  cursor: 'pointer',
  whiteSpace: 'nowrap',
};

/** A small poster with a banner and a drawing. */
function Mark() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" style={{ display: 'block', flex: 'none' }}>
      <rect x="1.5" y="2.5" width="15" height="13" rx="1.6" fill="#fff" />
      <path d="M1.5 4.1A1.6 1.6 0 0 1 3.1 2.5H14.9A1.6 1.6 0 0 1 16.5 4.1V8H1.5Z" fill="#f7a440" />
      <circle cx="13.2" cy="6.6" r="2.7" fill="#2a1a33" />
      <path d="M3.6 11h4.2M3.6 13h3M10 11h4.4M10 13h3.2" stroke="#8b8798" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}
