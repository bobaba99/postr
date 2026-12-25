/** The place of the Glow up panel in the sidebar: the panel, or what is said while it loads. */
import { useEffect } from 'react';
import { useGlowUpStore } from './glowUpStore';
import { useParts } from './loadParts';

export function GlowUpSection() {
  const { parts, failed, retry } = useParts(true);
  useEffect(() => {
    useGlowUpStore.setState({ shown: true });
    return () => useGlowUpStore.setState({ shown: false, selected: null });
  }, []);
  if (parts) return <parts.GlowUpPanel />;
  return (
    <div role="status" style={{ padding: '18px 4px', color: '#a3a7b3', fontSize: 14, lineHeight: 1.5 }}>
      {failed ? (
        <>
          Glow up did not load. Check your connection.{' '}
          <button type="button" onClick={retry} style={{ all: 'unset', color: '#b8acff', fontWeight: 600, cursor: 'pointer' }}>
            Try again
          </button>
        </>
      ) : (
        'Loading Glow up…'
      )}
    </div>
  );
}
