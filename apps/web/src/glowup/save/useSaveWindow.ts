/** Loads the save window. A plain poster never needs it, so it stays out of the editor's first download. */
import { useCallback, useEffect, useState } from 'react';

type SaveWindow = typeof import('./SaveWindow').SaveWindow;

let loading: Promise<SaveWindow> | null = null;

/** The same window for every caller. After a failure, the next call tries again. */
function loadSaveWindow(): Promise<SaveWindow> {
  loading ??= import('./SaveWindow').then(
    (file) => file.SaveWindow,
    (error: unknown) => {
      loading = null;
      console.error('[glow up] the save window did not load', error);
      throw error;
    },
  );
  return loading;
}

/** The window once it is here, and `load`, which rejects when it cannot be loaded now. */
export function useSaveWindow(): { SaveWindow: SaveWindow | null; load: () => Promise<void> } {
  const [loaded, setLoaded] = useState<SaveWindow | null>(null);
  const load = useCallback(async () => {
    const saveWindow = await loadSaveWindow();
    setLoaded(() => saveWindow);
  }, []);

  // Ahead of the click, so that the window opens with it. The click asks again, and that is when a failure matters.
  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  return { SaveWindow: loaded, load };
}
