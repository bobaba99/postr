/**
 * The editor's top bar: a row across the top of the whole editor, above the
 * sidebar and the workspace, holding the Undo and Redo buttons (owner
 * decision 5 of 2026-10-06, "Undo and Redo buttons in the editor's top
 * bar"; record docs/fixes/12-one-undo-history.md, section 11).
 *
 * Before, the buttons floated over the workspace's top gutter, which is
 * where a selected block's handle row is drawn for a block at the top of
 * the sheet: on some poster shapes at the fit they covered its move button
 * (the merge review's F2, MEASURED in Chromium, Firefox and WebKit). In a
 * bar of its own, outside the scrolling workspace, nothing on the sheet can
 * be drawn under them, at any zoom or scroll.
 *
 * Not drawn for read-only viewers (the phone share view is one): they get
 * no buttons, and a bar with nothing in it would only take the poster's
 * room. It spans the window, so it is as wide as the editor at every width.
 *
 * At its right end, "Save PDF" (owner decision D2, the MVP design doc §3.0
 * and §3.10; record docs/fixes/30-one-print-path.md): the editor's one
 * print function, the same as the Export tab's "⎙ Save PDF", Preview's
 * Print / Save PDF and ⌘P / Ctrl+P.
 *
 * Between them, beside Redo, [A−] Body 36 pt [A+] (`TextSizeControl`; the
 * MVP design doc §3.7, record docs/fixes/33-text-size.md): the text size of
 * the whole poster. After it, "Glow up" (`glowup/GlowUpButton.tsx`;
 * docs/features/2026-12-24-glow-up.md), 8 px on.
 */
import { GLOW_UP_ENABLED } from '@/config/features';
import { GlowUpButton } from '@/glowup/GlowUpButton';
import { HISTORY_GROUP_WIDTH, HistoryButtons } from './HistoryButtons';
import { TextSizeControl } from './TextSizeControl';
import type { HistoryDirection, HistoryRunOptions } from './editorHistory';

/** The bar's height, in px. The sidebar's Show button is centred in it. */
export const TOP_BAR_HEIGHT = 44;

/** The space between the History group and the text-size group, in px. */
const TEXT_SIZE_GAP = 8;

/** The text-size group's width with a body of two digits, in px (scripts/glow-up-check.mjs BUTTON holds the gap after it). */
const TEXT_SIZE_GROUP_WIDTH = 147;

const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

export function EditorTopBar({
  sidebarOpen,
  onRun,
  onSavePdf,
  onShowGlowUp,
}: {
  sidebarOpen: boolean;
  onRun: (dir: HistoryDirection, opts?: HistoryRunOptions) => void;
  onSavePdf: () => void;
  /** Shows the sidebar's Style tab, where the Glow up panel is. */
  onShowGlowUp?: () => void;
}) {
  return (
    <div
      data-postr-editor-topbar
      style={{
        flex: '0 0 auto',
        position: 'relative',
        height: TOP_BAR_HEIGHT,
        background: '#111118',
        borderBottom: '1px solid #1e1e2e',
        boxSizing: 'border-box',
      }}
    >
      {/* Clear of the sidebar's Show button (fixed, 16–52 px from the
          left) when the sidebar is hidden. */}
      <HistoryButtons left={sidebarOpen ? 12 : 64} onRun={onRun} />
      {/* 8 px after the History group, wherever it sits. */}
      <TextSizeControl left={(sidebarOpen ? 12 : 64) + HISTORY_GROUP_WIDTH + TEXT_SIZE_GAP} />
      {GLOW_UP_ENABLED && onShowGlowUp && (
        <GlowUpButton
          left={(sidebarOpen ? 12 : 64) + HISTORY_GROUP_WIDTH + TEXT_SIZE_GAP + TEXT_SIZE_GROUP_WIDTH + TEXT_SIZE_GAP}
          onShowPanel={onShowGlowUp}
        />
      )}
      <button
        type="button"
        data-postr-topbar-print
        title={`Save PDF (${MAC ? '⌘P' : 'Ctrl+P'})`}
        onClick={onSavePdf}
        style={{
          all: 'unset',
          position: 'absolute',
          // Centred in the 44 px bar, 30 px tall.
          top: 7,
          right: 12,
          height: 30,
          padding: '0 14px',
          display: 'flex',
          alignItems: 'center',
          boxSizing: 'border-box',
          borderRadius: 6,
          background: '#7c6aed',
          color: '#fff',
          fontSize: 13,
          fontWeight: 600,
          fontFamily: "'DM Sans', system-ui, sans-serif",
          cursor: 'pointer',
          whiteSpace: 'nowrap',
        }}
      >
        Save PDF
      </button>
    </div>
  );
}
