/**
 * Loads Glow up's drawings and panel. They are large and a plain poster never
 * needs them, so they come when a poster wears a look or the panel opens.
 */
import { useEffect, useState, useSyncExternalStore } from 'react';

export type Parts = typeof import('./parts');

let loading: Promise<Parts> | null = null;
let loaded: Parts | null = null;

/**
 * Those who wait for the parts, whoever asked for them. They hear of the parts
 * before the promise does: an export that waited for them finds the sheet dressed.
 */
const waiting = new Set<() => void>();
const onArrival = (tell: () => void) => {
  waiting.add(tell);
  return () => waiting.delete(tell);
};

/** The parts if they are here already. */
export const partsNow = (): Parts | null => loaded;

/** The same parts for every caller. After a failure, the next call tries again. */
export function loadParts(): Promise<Parts> {
  loading ??= import('./parts').then(
    (parts) => {
      loaded = parts;
      waiting.forEach((tell) => tell());
      return parts;
    },
    (error: unknown) => {
      loading = null;
      throw error;
    },
  );
  return loading;
}

export interface PartsState {
  parts: Parts | null;
  failed: boolean;
  retry: () => void;
}

/** The parts once they are here; nothing is loaded while `needed` is false. */
export function useParts(needed: boolean): PartsState {
  const parts = useSyncExternalStore(onArrival, partsNow);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!needed || parts) return undefined;
    let isGone = false;
    setFailed(false);
    loadParts().catch((error: unknown) => {
      console.error('[glow up] the drawings did not load', error);
      if (!isGone) setFailed(true);
    });
    return () => {
      isGone = true;
    };
  }, [needed, parts, attempt]);
  return { parts: needed ? parts : null, failed: failed && !parts, retry: () => setAttempt((count) => count + 1) };
}
