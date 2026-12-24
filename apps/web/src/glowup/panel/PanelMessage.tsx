/** What the panel says back after a click, for a few seconds at its lower edge. */
import { useCallback, useEffect, useState } from 'react';
import { PanelButton } from './PanelButton';
import { line } from './styles';

interface Message {
  text: string;
  /** Offers Undo beside the text. */
  onUndo?: () => void;
}

export type Say = (text: string, onUndo?: () => void) => void;

const READING_MS = 4200;
/** Long enough to see what is gone and to want it back. */
const UNDO_MS = 9000;

export function useMessage(): { message: Message | null; say: Say; hush: () => void } {
  const [message, setMessage] = useState<Message | null>(null);
  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(null), message.onUndo ? UNDO_MS : READING_MS);
    return () => clearTimeout(timer);
  }, [message]);
  const say = useCallback<Say>((text, onUndo) => setMessage({ text, onUndo }), []);
  const hush = useCallback(() => setMessage(null), []);
  return { message, say, hush };
}

interface PanelMessageProps {
  message: Message | null;
  onHush: () => void;
}

/** It has no height of its own, so nothing in the panel moves when a message comes and goes. */
export function PanelMessage({ message, onHush }: PanelMessageProps) {
  return (
    <div
      role="status"
      style={{ position: 'sticky', zIndex: 6, bottom: 20, height: 0, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', pointerEvents: 'none' }}
    >
      {message && (
        <div
          key={message.text}
          className="postr-glow-rise"
          style={{
            ...line(14),
            padding: '11px 18px',
            borderRadius: 9,
            background: '#f4f3f9',
            color: '#17141f',
            fontSize: 14,
            fontWeight: 600,
            lineHeight: 1.4,
            boxShadow: '0 14px 34px rgba(0, 0, 0, 0.45)',
          }}
        >
          <span>{message.text}</span>
          {message.onUndo && (
            <PanelButton
              onClick={() => {
                onHush(); // first, because Undo may have something to say itself
                message.onUndo?.();
              }}
              style={{ pointerEvents: 'auto', fontWeight: 700, color: '#5641b8', textDecoration: 'underline' }}
            >
              Undo
            </PanelButton>
          )}
        </div>
      )}
    </div>
  );
}
