/** The print window of a poster that has to wait for a moment: for a chart to draw, or for a credit to be taken. */

export interface PrintRequest {
  /** With the look and without Postr's marks. */
  isPaid?: boolean;
  /** The window waits for this; `false` closes it and prints nothing. */
  until?: Promise<boolean>;
}

const NOTE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Preparing your poster</title><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#111118;color:#e2e2e8;font:600 16px 'DM Sans',system-ui,sans-serif}
</style></head><body><p role="status">Preparing your poster…</p></body></html>`;

/**
 * Writes the poster once everything it waits for is there. The window was
 * opened in the click, because browsers refuse one that opens later.
 */
export async function writeWhenReady(
  printWindow: Window,
  waitsFor: readonly (Promise<boolean | void> | null | undefined)[],
  write: () => void,
): Promise<void> {
  printWindow.document.write(NOTE);
  printWindow.document.close();
  try {
    const answers = await Promise.all(waitsFor);
    if (printWindow.closed) return;
    if (answers.includes(false)) printWindow.close();
    else write();
  } catch (error) {
    console.error('[glow up] the poster could not be prepared for print', error);
    printWindow.close();
  }
}
