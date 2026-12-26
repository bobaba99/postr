/**
 * Block sub-components — Image, Logo, Table, AuthorLine, RefsBlock,
 * and the BlockFrame wrapper that handles selection + drag/resize
 * affordances.
 *
 * All in one file because they share the same data model and styling
 * conventions and porting them as separate modules would scatter the
 * coupling. Re-split if any one of them grows past ~150 lines.
 */
import ReactDOM from 'react-dom';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { blockSelection } from '@/motion/timelines/blockSelection';
import { LogoPicker } from '@/components/LogoPicker';
import { stripHtmlToPlainText } from './academicMarkdown';
import { effectiveTop as blockEffectiveTop } from './blockGeometry';
import type {
  Author,
  Block,
  HeadingStyle,
  Institution,
  Palette,
  Reference,
  Styles,
  TableData,
} from '@postr/shared';
import { TABLE_BORDER_PRESETS } from './constants';
import { CITATION_STYLES, type CitationStyleKey } from './citations';
import { HANGING_INDENT } from './references/apa';
import { Citation } from './references/Citation';
import { ACK_REFERENCE_ID, withAcknowledgementReference } from '@/export/attribution';
import { ACK_REFERENCE_ATTR } from '@/export/stripPostrMarks';
import { RichTextEditor, type SelectionInfo } from './RichTextEditor';
import { CropOverlay } from './CropOverlay';
import { FloatingFormatToolbar } from './FloatingFormatToolbar';
import { TableCellEditor } from './TableCellEditor';
import { DEFAULT_PROMPTS, tablePromptFor } from './startingText';
import { ADJUSTMENTS_ENABLED } from '@/config/features';
import { onHistoryButtons } from './editorHistory';
import { isEditing } from './canvasPaste';
import {
  DEFAULT_TABLE_DATA,
  deleteColAt,
  deleteRowAt,
  insertCol,
  insertRow,
  updateCell,
} from './tableOps';
import { pasteGrid } from './tablePaste';
import { ResizeHandles, type ResizeHandle } from './resizeHandles';
import { BUTTON_MARK, HIT, ROTATE_GAP, ROW_GAP, ROW_LIFT, UNZOOM, UNZOOM_X, UNZOOM_Y, blockControls, ctl } from './selectionLayout';
import { useSelectionRoom } from './selectionRoom';
import { holdDragStep } from './dragStep';
import { useStorageUrl } from '@/hooks/useStorageUrl';
import { isStoragePath } from '@/data/posterImages';
import { IMAGE_FILE_EVENT, fittedHeight, imageFileProblem, readImageSize, storeImageFile } from './imageFile';
import { ChartBlock } from '@/charts/ChartBlock';
import { paletteUnder } from '@/glowup/blockColors';
import type { BlockColors } from '@/glowup/drawing/lookLayer';

/** 1×1 transparent GIF. Used while a `storage://` path is still
 *  being signed — preserves layout without firing a network error
 *  for the literal "storage://..." URL. */
const PLACEHOLDER_SRC =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

/** Returns a value safe to assign to `<img src>`. Falls back to a
 *  transparent placeholder when the only thing we have is an
 *  unresolved `storage://` path — otherwise the browser logs
 *  `ERR_UNKNOWN_URL_SCHEME` until the signed URL arrives. */
function pickImgSrc(resolved: string | null, raw: string | null): string {
  if (resolved && !isStoragePath(resolved)) return resolved;
  if (raw && !isStoragePath(raw)) return raw;
  return PLACEHOLDER_SRC;
}

// =========================================================================
// LogoBlock
// =========================================================================

interface LogoBlockProps {
  block: Block;
  onUpdate: (patch: Partial<Block>) => void;
}

/** Clamp a percentage to 0..49 — the four crop edges sum on each
 *  axis, and any pair summing to ≥ 100 would invert the clip. */
function clamp(pct: number): number {
  if (!Number.isFinite(pct)) return 0;
  return Math.max(0, Math.min(49, pct));
}

export function LogoBlock({ block, onUpdate }: LogoBlockProps) {
  // The LogoPicker modal gives the user three paths:
  //   1. Search the preset catalog of ~80 NA universities
  //   2. Pick a previously-uploaded logo from their account library
  //   3. Upload a new file (saved to library + used immediately)
  //
  // Two open paths:
  //   - clicking the EMPTY placeholder (no imageSrc yet) — only path
  //     to add a logo from a fresh block.
  //   - the floating "Replace" button on the BlockFrame, which
  //     dispatches `postr:replace-block` with the block id; the
  //     filled logo's click handler is a no-op so the block selects
  //     normally. This stops the previous "click anywhere on the
  //     logo to replace" behavior that prevented selection.
  const [pickerOpen, setPickerOpen] = useState(false);
  const resolvedLogoSrc = useStorageUrl(block.imageSrc);
  // Mirror of ImageBlock.autoFittedSrcRef — once we've fit the
  // block to a given src's aspect ratio, don't fight subsequent
  // user resizes by re-fitting on every render.
  const autoFittedSrcRef = useRef<string | null>(null);

  // Listen for the external Replace request so the BlockFrame's
  // floating Replace button can open this block's picker.
  useEffect(() => {
    const handler = (e: Event) => {
      const ce = e as CustomEvent<{ blockId: string }>;
      if (ce.detail?.blockId === block.id) setPickerOpen(true);
    };
    window.addEventListener('postr:replace-block', handler);
    return () => window.removeEventListener('postr:replace-block', handler);
  }, [block.id]);

  if (block.imageSrc) {
    const displaySrc = pickImgSrc(resolvedLogoSrc, block.imageSrc);
    return (
      <>
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <img
            src={displaySrc}
            alt="Poster logo"
            onLoad={(e) => {
              // Auto-fit block aspect to match the logo's natural
              // aspect ratio so the block hugs the logo edge-to-edge
              // instead of leaving transparent padding around it.
              // Skipped when imageFit === 'fill' (user has opted into
              // freeform resize, so we shouldn't fight their drags).
              if (block.imageFit === 'fill') return;
              const t = e.currentTarget;
              const nw = t.naturalWidth;
              const nh = t.naturalHeight;
              if (nw < 8 || nh < 8) return;
              if (autoFittedSrcRef.current === t.currentSrc) return;
              autoFittedSrcRef.current = t.currentSrc;
              const aspect = nw / nh;
              const newH = Math.round(block.w / aspect);
              if (Math.abs(newH - block.h) > 2) {
                onUpdate({ h: newH });
              }
            }}
            style={{
              // For 'fill' mode the image must fill the parent
              // exactly (width/height 100%), which conflicts with
              // maxWidth/maxHeight 100% + objectFit:contain that
              // makes 'contain' work correctly. Branch on imageFit.
              ...(block.imageFit === 'fill'
                ? { width: '100%', height: '100%', objectFit: 'fill' as const }
                : { maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' as const }),
              pointerEvents: 'none',
              clipPath: block.crop
                ? `inset(${clamp(block.crop.top)}% ${clamp(block.crop.right)}% ${clamp(block.crop.bottom)}% ${clamp(block.crop.left)}%)`
                : undefined,
            }}
          />
        </div>
        <LogoPicker
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          onPick={(imageSrc) => onUpdate({ imageSrc })}
        />
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setPickerOpen(true)}
        // An editor prompt, not the poster: the print copy and the thumbnail
        // drop it (export/stripEditorChrome.ts; record 31).
        data-postr-editor-ui=""
        style={{
          // Reset native button chrome (same `all: unset` pattern the
          // "+ row"/"+ col" append buttons below use) so the tile
          // keeps its custom dashed-placeholder styling. A real
          // <button> gives keyboard users Enter/Space activation
          // natively — the previous div was click-only.
          all: 'unset',
          boxSizing: 'border-box',
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '1.5px dashed #ccc',
          borderRadius: 4,
          cursor: 'pointer',
          // Logo blocks are tiny (50 poster units default); the
          // placeholder font is halved (was 13) so "+ Logo" + the
          // hint line both fit without wrapping or clipping.
          fontSize: 7,
          color: '#999',
          flexDirection: 'column',
          gap: 1,
          textAlign: 'center',
          padding: '4px 6px',
        }}
      >
        <span style={{ fontWeight: 600 }}>+ Logo</span>
        <span style={{ fontSize: 5, opacity: 0.8 }}>
          presets · upload · reuse
        </span>
      </button>
      <LogoPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onPick={(imageSrc) => onUpdate({ imageSrc })}
      />
    </>
  );
}

// =========================================================================
// ImageBlock
// =========================================================================

interface ImageBlockProps {
  block: Block;
  palette: Palette;
  onUpdate: (patch: Partial<Block>) => void;
  /**
   * Gates the in-image overlay (fit toggle + replace + remove).
   * The overlay only shows while the block is selected so it
   * doesn't visually clutter the canvas on deselected image blocks.
   */
  selected?: boolean;
  /** Required for uploading images to Supabase Storage. */
  userId?: string;
  posterId?: string;
}

export function ImageBlock({ block, palette, onUpdate, userId, posterId }: ImageBlockProps) {
  const ref = useRef<HTMLInputElement | null>(null);
  const resolvedSrc = useStorageUrl(block.imageSrc);
  // Tracks the imageSrc we already auto-fit. Prevents the auto-fit
  // from fighting a user-driven resize: the first time a given src
  // loads, we resize the block to match the natural aspect ratio;
  // any subsequent renders of the same src skip the fit.
  const autoFittedSrcRef = useRef<string | null>(null);
  // The file last put into this block (record 34): drawn while it is
  // stored (`src` undefined), then for as long as the block holds what it
  // was stored as. Never stored itself: the poster only ever holds the
  // stored image. Since record 35 every upload has a new file name, so the
  // stored image never has the path of the one it replaces (before, a file
  // of the same type overwrote {block}.{ext}, whose signed address the
  // browser may already have drawn and cached; bounded-designs §3.3 D).
  const [preview, setPreview] = useState<{ url: string; src: string | undefined } | null>(null);
  useEffect(() => {
    const url = preview?.url;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [preview?.url]);
  const latest = useRef(block);
  latest.current = block;

  /**
   * Put `file` into this block: the upload's checks, then stored
   * (imageFile.ts) and measured, then ONE update — the image, and the
   * height its shape gives the block's width — so an upload, a Replace, a
   * paste into the selected empty block and a drop on the block are each
   * one undo step. It used to store a `blob:` preview address, then the
   * storage path, then the fitted height: three undo steps, the first of
   * which put back a revoked preview that draws nothing, and a file over
   * 10 MB left that preview stored (record 34 section 4).
   *
   * Only the file put in last updates the block: one put in while another
   * is still stored replaces it, and the earlier one, when it comes back,
   * changes nothing (its preview was revoked when the later one's was
   * drawn). It used to land too: an undo step of its own, and its preview
   * revoked the later one's, so the block drew nothing until a reload
   * (record 34 review, R34-1).
   */
  const putSeq = useRef(0);
  const putFile = async (file: File) => {
    const problem = imageFileProblem(file);
    if (problem) {
      window.alert(problem);
      return;
    }
    const seq = (putSeq.current += 1);
    const url = URL.createObjectURL(file);
    setPreview({ url, src: undefined });
    const [size, src] = await Promise.all([readImageSize(file), storeImageFile(file, userId, posterId, block.id)]);
    if (seq !== putSeq.current) return;
    if (!src) {
      setPreview(null);
      return;
    }
    onUpdate(size ? { imageSrc: src, h: fittedHeight(latest.current.w, size) } : { imageSrc: src });
    setPreview({ url, src });
  };
  const putFileRef = useRef(putFile);
  putFileRef.current = putFile;

  // A file a paste or a drop hands this block (useCanvasPaste.ts).
  useEffect(() => {
    const handler = (e: Event) => {
      const ce = e as CustomEvent<{ blockId: string; file: File }>;
      if (ce.detail?.blockId === block.id) void putFileRef.current(ce.detail.file);
    };
    window.addEventListener(IMAGE_FILE_EVENT, handler);
    return () => window.removeEventListener(IMAGE_FILE_EVENT, handler);
  }, [block.id]);

  // Listen for the floating Replace button on the BlockFrame. When
  // it dispatches `postr:replace-block` for this block id, open the
  // hidden file input. Mirror of the LogoBlock listener.
  useEffect(() => {
    const handler = (e: Event) => {
      const ce = e as CustomEvent<{ blockId: string }>;
      if (ce.detail?.blockId === block.id) ref.current?.click();
    };
    window.addEventListener('postr:replace-block', handler);
    return () => window.removeEventListener('postr:replace-block', handler);
  }, [block.id]);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) void putFile(file);
  };

  const showPreview = preview !== null && (preview.src === undefined || preview.src === block.imageSrc);
  if (block.imageSrc || showPreview) {
    const displaySrc = showPreview ? preview!.url : pickImgSrc(resolvedSrc, block.imageSrc);
    const crop = block.crop;
    const clipPath =
      crop &&
      (crop.top > 0 || crop.right > 0 || crop.bottom > 0 || crop.left > 0)
        ? `inset(${clamp(crop.top)}% ${clamp(crop.right)}% ${clamp(crop.bottom)}% ${clamp(crop.left)}%)`
        : undefined;
    return (
      <div style={{ width: '100%', height: '100%', position: 'relative' }}>
        <img
          src={displaySrc}
          alt={stripHtmlToPlainText(block.caption || '') || 'Figure'}
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
          onLoad={(e) => {
            // Auto-fit block aspect to match the image's natural
            // aspect ratio. The PDF importer + manual file uploads
            // can both produce blocks whose w/h doesn't match the
            // image; without this fit, objectFit:contain leaves
            // transparent padding inside the block.
            //
            // Skipped when imageFit === 'fill' — that mode lets the
            // user freely resize the block while the image stretches
            // to fit, so we shouldn't override their dimensions.
            //
            // The ref is keyed off the DISPLAYED src (currentSrc) so
            // the placeholder GIF doesn't wrongly mark the block as
            // already-fitted before the real image loads.
            if (block.imageFit === 'fill') return;
            // A file just put in: `putFile` gives the block its shape in
            // the same update as the image (one undo step).
            if (showPreview) return;
            const t = e.currentTarget;
            const nw = t.naturalWidth;
            const nh = t.naturalHeight;
            // Placeholder GIF or pre-load is 1×1 — bail until the
            // real image loads.
            if (nw < 8 || nh < 8) return;
            if (autoFittedSrcRef.current === t.currentSrc) return;
            autoFittedSrcRef.current = t.currentSrc;
            const aspect = nw / nh;
            const newH = Math.round(block.w / aspect);
            if (Math.abs(newH - block.h) > 2) {
              onUpdate({ h: newH });
            }
          }}
          style={{
            width: '100%',
            height: '100%',
            // 'fill' stretches the image to fill the block exactly
            // (industry-standard "freeform image transform" — Figma,
            // Canva, PowerPoint all expose this as a toggle). Default
            // is 'contain' which preserves the image's aspect ratio
            // and pads the block when aspects mismatch.
            objectFit: block.imageFit ?? 'contain',
            clipPath,
            userSelect: 'none',
            WebkitUserDrag: 'none',
            KhtmlUserDrag: 'none',
            MozUserDrag: 'none',
            OUserDrag: 'none',
          } as CSSProperties}
        />
        <input ref={ref} type="file" accept="image/*" onChange={handleFile} style={{ display: 'none' }} />
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.click()}
        // An editor prompt, not the poster: the print copy and the thumbnail
        // drop it, so an empty figure prints as empty space
        // (export/stripEditorChrome.ts; record 31).
        data-postr-editor-ui=""
        style={{
          // Reset native button chrome (same `all: unset` pattern the
          // "+ row"/"+ col" append buttons use) so the tile keeps its
          // custom dashed-placeholder styling. A real <button> gives
          // keyboard users Enter/Space activation natively — the
          // previous div was click-only.
          all: 'unset',
          boxSizing: 'border-box',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          border: `1.5px dashed ${palette.muted}44`,
          borderRadius: 4,
          // Inherit the BlockFrame's cursor: move so the user sees
          // the block is draggable. The click-to-upload path still
          // fires through the onClick handler — drag-vs-click
          // disambiguation is handled by the BlockFrame's
          // didDragRef in onClickCapture.
          cursor: 'inherit',
          color: palette.muted,
          // Placeholder font size halved (was 13) so the "+ Upload
          // figure" prompt doesn't dominate small image blocks and
          // the preview reads as subtle chrome rather than content.
          fontSize: 7,
          gap: 2,
          textAlign: 'center',
          padding: '0 8px',
        }}
      >
        <span style={{ fontWeight: 600 }}>+ Upload figure</span>
        <span style={{ fontSize: 6, opacity: 0.7 }}>click to browse · drag to move</span>
      </button>
      {/* The hidden file input lives OUTSIDE the button — interactive
          content inside a <button> is invalid HTML. Sibling order
          doesn't matter: the input is display:none and only ever
          activated programmatically via ref.click(). */}
      <input ref={ref} type="file" accept="image/*" onChange={handleFile} style={{ display: 'none' }} />
    </>
  );
}

/**
 * Circular handle button — shared base for move, replace, crop, delete,
 * rotate. Drawn in CSS px inside a box scaled back to screen size (plan
 * item 19): a 24 px hit area showing a 20 px circle, its colour
 * (`backgroundColor`, never the `background` shorthand, which would reset
 * the clip) painted inside the padding only. The shadow follows what is
 * painted, not the hit area. It never shrinks in the row.
 */
const circleBtn: CSSProperties = {
  width: HIT,
  height: HIT,
  flex: '0 0 auto',
  borderRadius: '50%',
  color: '#fff',
  border: 'none',
  display: 'grid',
  placeItems: 'center',
  placeContent: 'center',
  filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.4))',
  padding: (HIT - BUTTON_MARK) / 2,
  backgroundClip: 'content-box',
  boxSizing: 'border-box',
};

/** A round button's icon. */
const iconSize = (px: number): CSSProperties => ({ display: 'block', width: px, height: px });


// =========================================================================
// TableBlock
// =========================================================================

interface TableBlockProps {
  block: Block;
  palette: Palette;
  fontFamily: string;
  styles: Styles;
  onUpdate: (patch: Partial<Block>) => void;
  selected?: boolean;
}

export function TableBlock({ block, palette, fontFamily, styles, onUpdate, selected = false }: TableBlockProps) {
  const data: TableData = block.tableData ?? DEFAULT_TABLE_DATA;
  // Resolve which edge-flag set to use. Named presets come from
  // TABLE_BORDER_PRESETS; the literal 'custom' key reads from
  // `data.customBorder` instead so users can toggle individual
  // edges via the TableEditor's Custom panel.
  //
  // For custom mode the cell-border logic below calls
  // `customInnerH(r)` and `customInnerV(c)` which consult the
  // per-line `innerH[]` / `innerV[]` arrays — each inner gap
  // is independent of the others so a user can toggle only the
  // line below row 3 without affecting row 2 or row 4.
  const isCustomBorder = data.borderPreset === 'custom' && !!data.customBorder;
  const preset = isCustomBorder
    ? {
        name: 'Custom',
        // These grouped flags are no longer consulted by the
        // cell-border renderer in custom mode (see the
        // `isCustomBorder` branch in `cellBorder` below), but
        // they still need to be non-undefined so the rest of
        // the code that reads `preset.*` shortcircuits cleanly.
        horizontalLines: false,
        verticalLines: false,
        outerBorder:
          !!data.customBorder!.leftLine || !!data.customBorder!.rightLine,
        headerLine: !!data.customBorder!.headerLine,
        topLine: !!data.customBorder!.topLine,
        bottomLine: !!data.customBorder!.bottomLine,
        headerBox: !!data.customBorder!.headerBox,
      }
    : TABLE_BORDER_PRESETS[data.borderPreset] ?? TABLE_BORDER_PRESETS.apa!;
  // Pull the independent left/right flags when using custom, so
  // cell-border rendering below can paint only the edges the
  // user actually enabled instead of both together.
  const leftEdge = isCustomBorder
    ? !!data.customBorder!.leftLine
    : preset.outerBorder;
  const rightEdge = isCustomBorder
    ? !!data.customBorder!.rightLine
    : preset.outerBorder;
  /**
   * In custom-border mode, drawing the TOP of cell-row `r` means
   * rendering the gap BELOW row `r - 1`. `innerH[i]` describes
   * the gap below data row `i + 1`, so "top of row r" maps to
   * `innerH[r - 2]`:
   *
   *   r=2 → innerH[0] (gap below row 1)
   *   r=3 → innerH[1] (gap below row 2)
   *   ...
   *
   * Row 0 is the header row and row 1's top border is owned by
   * `headerLine` (handled outside this helper), so this is only
   * consulted for r ≥ 2. Out-of-range indices return false
   * (missing / short arrays cleanly default to "no line").
   */
  const customInnerH = (r: number): boolean => {
    if (!isCustomBorder) return false;
    const arr = data.customBorder!.innerH ?? [];
    return arr[r - 2] === true;
  };
  /**
   * In custom-border mode, the gap to the LEFT of column `c` is
   * drawn if `innerV[c - 1]` is true. `innerV[i]` describes the
   * gap to the RIGHT of col i, so the left border of col c is
   * innerV[c - 1].
   */
  const customInnerV = (c: number): boolean => {
    if (!isCustomBorder) return false;
    const arr = data.customBorder!.innerV ?? [];
    return arr[c - 1] === true;
  };
  const colWidths = data.colWidths ?? Array(data.cols).fill(100 / data.cols);
  // The table's prompt, in its first body cell while the body is empty (record 29).
  const bodyPrompt = tablePromptFor(block);

  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [hoveredCol, setHoveredCol] = useState<number | null>(null);
  // Active (focused) cell for highlight + keyboard navigation
  const [activeCell, setActiveCell] = useState<{ r: number; c: number } | null>(null);

  // Clear cell focus when the block is deselected
  useEffect(() => {
    if (!selected) {
      setActiveCell(null);
      setSelectedRow(null);
      setSelectedCol(null);
      setRangeStart(null);
      setRangeEnd(null);
    }
  }, [selected]);
  // Whole-row / whole-column selection — set when the user clicks
  // the narrow header strip on the left (rows) or top (cols) of the
  // table. Pressing Delete or Backspace while one of these is set
  // removes the whole row or column. Mutually exclusive with
  // activeCell (selecting a row clears cell focus and vice versa).
  const [selectedRow, setSelectedRow] = useState<number | null>(null);
  const [selectedCol, setSelectedCol] = useState<number | null>(null);
  // Rectangular cell-range selection (drag-select). `rangeStart` and
  // `rangeEnd` are the two corners; normalize via min/max to compute
  // the rectangle. While dragging, `dragRangeRef` holds the start
  // cell and serves as the "drag in progress" flag — we use a ref
  // instead of state so mouseenter handlers see the latest value
  // without waiting for a re-render.
  const [rangeStart, setRangeStart] = useState<{ r: number; c: number } | null>(null);
  const [rangeEnd, setRangeEnd] = useState<{ r: number; c: number } | null>(null);
  const dragRangeRef = useRef<{ start: { r: number; c: number } } | null>(null);
  // Right-click context menu
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; r: number; c: number } | null>(null);

  const clearHover = () => { setHoveredRow(null); setHoveredCol(null); };

  const commit = (next: TableData) => onUpdate({ tableData: next });
  const updateCellValue = (r: number, c: number, v: string) => commit(updateCell(data, r, c, v));

  // Focus a cell's contentEditable div by (row, col)
  const focusCell = (r: number, c: number) => {
    if (r < 0 || r >= data.rows || c < 0 || c >= data.cols) return;
    setActiveCell({ r, c });
    const container = tableContainerRef.current;
    if (!container) return;
    const cells = container.querySelectorAll<HTMLElement>('td [contenteditable]');
    const idx = r * data.cols + c;
    cells[idx]?.focus();
  };

  // Keyboard navigation: Tab, Shift+Tab, Arrow keys at content edges
  const onCellKeyDown = (e: React.KeyboardEvent, r: number, c: number) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      if (e.shiftKey) {
        // Previous cell
        if (c > 0) focusCell(r, c - 1);
        else if (r > 0) focusCell(r - 1, data.cols - 1);
      } else {
        // Next cell
        if (c < data.cols - 1) focusCell(r, c + 1);
        else if (r < data.rows - 1) focusCell(r + 1, 0);
      }
      return;
    }
    // Arrow keys — only navigate when cursor is at the edge of content.
    // Use a range-based check that works with nested rich-text nodes
    // (e.g. <b>text</b>) by comparing the caret position against the
    // cell's full text length rather than the current text node.
    const el = e.currentTarget;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !sel.isCollapsed) return;

    // Compute caret offset relative to the entire cell, not just the
    // current text node. This handles <b>, <i>, <mark> wrappers.
    const caretRange = sel.getRangeAt(0);
    const preRange = document.createRange();
    preRange.selectNodeContents(el);
    preRange.setEnd(caretRange.startContainer, caretRange.startOffset);
    const caretOffset = preRange.toString().length;
    const totalLen = (el.textContent ?? '').length;
    const atStart = caretOffset === 0;
    const atEnd = caretOffset >= totalLen;

    if (e.key === 'ArrowUp' && atStart && r > 0) { e.preventDefault(); focusCell(r - 1, c); }
    if (e.key === 'ArrowDown' && atEnd && r < data.rows - 1) { e.preventDefault(); focusCell(r + 1, c); }
    if (e.key === 'ArrowLeft' && atStart && c > 0) { e.preventDefault(); focusCell(r, c - 1); }
    if (e.key === 'ArrowRight' && atEnd && c < data.cols - 1) { e.preventDefault(); focusCell(r, c + 1); }
    // Escape closes context menu
    if (e.key === 'Escape') setCtxMenu(null);
  };

  // Close context menu on any click or right-click outside. We listen
  // on `mousedown` instead of `click` and in the CAPTURE phase so the
  // handler fires BEFORE any stopPropagation in the canvas/block/
  // sidebar event tree can swallow it. The menu itself stops
  // propagation on mousedown (see TableContextMenu) so internal
  // clicks on menu items don't trigger dismissal before the button's
  // own onClick fires.
  useEffect(() => {
    if (!ctxMenu) return;
    const close = () => setCtxMenu(null);
    document.addEventListener('mousedown', close, { capture: true });
    document.addEventListener('contextmenu', close, { capture: true });
    return () => {
      document.removeEventListener('mousedown', close, { capture: true } as AddEventListenerOptions);
      document.removeEventListener('contextmenu', close, { capture: true } as AddEventListenerOptions);
    };
  }, [ctxMenu]);

  // Whole-row / whole-column delete via the Delete key. Scoped to a
  // window-level listener so it works when focus is on the header
  // strip (which is NOT contentEditable) rather than a cell.
  useEffect(() => {
    if (selectedRow === null && selectedCol === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Delete' && e.key !== 'Backspace') return;
      // Don't hijack keystrokes aimed at a text field — a menu (SELECT)
      // included, record 36's key rule — or pressed on the Undo / Redo
      // button (fix 12 review R3-F1).
      const target = e.target as HTMLElement | null;
      if (isEditing(target)) return;
      if (onHistoryButtons(target)) return;
      e.preventDefault();
      if (selectedRow !== null && data.rows > 1) {
        commit(deleteRowAt(data, selectedRow));
        setSelectedRow(null);
      } else if (selectedCol !== null && data.cols > 1) {
        commit(deleteColAt(data, selectedCol));
        setSelectedCol(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedRow, selectedCol, data, commit]);

  // Range cell-content clear via Delete/Backspace. Fires only when a
  // multi-cell range is selected and no editable target has focus.
  useEffect(() => {
    if (!rangeStart || !rangeEnd) return;
    // Skip if the range is just a single cell — single-cell work
    // goes through normal contentEditable editing.
    const single = rangeStart.r === rangeEnd.r && rangeStart.c === rangeEnd.c;
    if (single) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Delete' && e.key !== 'Backspace') return;
      // Not from a text field, a menu (SELECT) included: record 36's key
      // rule (Backspace on a focused menu cleared the cells).
      const target = e.target as HTMLElement | null;
      if (isEditing(target)) return;
      // Not from the Undo / Redo button either (fix 12 review R3-F1).
      if (onHistoryButtons(target)) return;
      e.preventDefault();
      const r0 = Math.min(rangeStart.r, rangeEnd.r);
      const r1 = Math.max(rangeStart.r, rangeEnd.r);
      const c0 = Math.min(rangeStart.c, rangeEnd.c);
      const c1 = Math.max(rangeStart.c, rangeEnd.c);
      let next = data;
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          next = updateCell(next, r, c, '');
        }
      }
      commit(next);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [rangeStart, rangeEnd, data, commit]);

  // Document-level mouseup to flip off the drag-in-progress flag.
  // The range state itself stays as-is — a single-cell range (no
  // drag) will be cleared when that cell's contentEditable gains
  // focus in the onFocus handler below.
  useEffect(() => {
    const onUp = () => {
      dragRangeRef.current = null;
    };
    document.addEventListener('mouseup', onUp);
    return () => document.removeEventListener('mouseup', onUp);
  }, []);

  // Helpers for the cell-in-range check used by the highlight logic.
  const inRange = (r: number, c: number) => {
    if (!rangeStart || !rangeEnd) return false;
    const r0 = Math.min(rangeStart.r, rangeEnd.r);
    const r1 = Math.max(rangeStart.r, rangeEnd.r);
    const c0 = Math.min(rangeStart.c, rangeEnd.c);
    const c1 = Math.max(rangeStart.c, rangeEnd.c);
    return r >= r0 && r <= r1 && c >= c0 && c <= c1;
  };
  const isMultiCellRange = !!(
    rangeStart &&
    rangeEnd &&
    (rangeStart.r !== rangeEnd.r || rangeStart.c !== rangeEnd.c)
  );

  // Click anywhere outside the table container clears row/col selection.
  useEffect(() => {
    if (selectedRow === null && selectedCol === null) return;
    const onClick = (e: MouseEvent) => {
      const el = tableContainerRef.current;
      if (!el) return;
      if (el.contains(e.target as Node)) return;
      setSelectedRow(null);
      setSelectedCol(null);
    };
    window.addEventListener('click', onClick);
    return () => window.removeEventListener('click', onClick);
  }, [selectedRow, selectedCol]);

  // Notion/Canva parity: drag-to-resize column borders. Capture the
  // pointer on mousedown over a border handle, track horizontal delta
  // in table-percentage units, and redistribute between the column
  // being dragged and the column to its right. Ships with a minimum
  // column width of 8% so users can't accidentally collapse a cell
  // to zero. The final colWidths is normalised so it always sums to
  // 100%.
  const tableContainerRef = useRef<HTMLDivElement | null>(null);
  const onColResizeStart = (colIdx: number, e: React.PointerEvent) => {
    if (colIdx < 0 || colIdx >= data.cols - 1) return;
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const tableEl = tableContainerRef.current?.querySelector('table');
    if (!tableEl) return;
    const tableWidthPx = tableEl.getBoundingClientRect().width;
    if (tableWidthPx <= 0) return;
    const startWidths = [...colWidths];
    const MIN = 8;
    // One undo step for the whole drag (fix 12, the merge review's F1).
    holdDragStep(e);
    const onMove = (ev: PointerEvent) => {
      const dxPct = ((ev.clientX - startX) / tableWidthPx) * 100;
      const next = [...startWidths];
      let delta = dxPct;
      if (next[colIdx]! + delta < MIN) delta = MIN - next[colIdx]!;
      if (next[colIdx + 1]! - delta < MIN) delta = next[colIdx + 1]! - MIN;
      next[colIdx] = next[colIdx]! + delta;
      next[colIdx + 1] = next[colIdx + 1]! - delta;
      commit({ ...data, colWidths: next });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  // Per-cell border CSS based on the active preset.
  //
  // Named presets fall through the legacy path using
  // `preset.horizontalLines` / `preset.verticalLines` as grouped
  // flags. Custom mode branches on `isCustomBorder` and calls
  // `customInnerH(r)` / `customInnerV(c)` so each inner gap is
  // drawn based on its own per-line flag — toggling innerH[2]
  // does NOT affect innerH[1] or innerH[3].
  const cellBorder = (r: number, c: number): CSSProperties => {
    const lw = '0.8px';
    const col = palette.muted + '55';
    let t = 'none', ri = 'none', b = 'none', l = 'none';
    if (leftEdge && c === 0) l = `${lw} solid ${col}`;
    if (rightEdge && c === data.cols - 1) ri = `${lw} solid ${col}`;
    if (preset.topLine && r === 0) t = `1.5px solid ${palette.primary}`;
    if (preset.headerLine && r === 1) t = `1px solid ${palette.primary}`;
    if (preset.bottomLine && r === data.rows - 1) b = `1.5px solid ${palette.primary}`;
    if (isCustomBorder) {
      // Per-line inner flags. Draw the TOP border of a cell
      // when the gap above it is enabled (innerH[r - 1]) and
      // the LEFT border when innerV[c - 1] is enabled. The
      // outer edges are already set above.
      if (r > 1 && customInnerH(r)) t = `${lw} solid ${col}`;
      if (c > 0 && customInnerV(c)) l = `${lw} solid ${col}`;
    } else {
      if (preset.outerBorder) {
        if (r === 0) t = `${lw} solid ${col}`;
        if (r === data.rows - 1) b = `${lw} solid ${col}`;
      }
      if (preset.horizontalLines && r > 0) t = `${lw} solid ${col}`;
      if (preset.verticalLines && c > 0) l = `${lw} solid ${col}`;
    }
    if (preset.headerBox && r === 0) {
      t = `1.5px solid ${palette.primary}`;
      b = `1px solid ${palette.primary}`;
      if (c === 0) l = `1px solid ${palette.primary}`;
      if (c === data.cols - 1) ri = `1px solid ${palette.primary}`;
    }
    return { borderTop: t, borderRight: ri, borderBottom: b, borderLeft: l };
  };

  // Row and column strips: an 8-unit band 2 units out from the table. On a
  // selected table, one size on screen at every zoom (plan item 19): a 24
  // px hit area reaching outward from 2 px out, scaled back across its
  // thickness, the 8 px band at its inner edge (the colour paints inside the
  // padding only). Not selected: as before, in the sheet's units (where they
  // show at all is Q7, on the Later list).
  const stripAcross: CSSProperties = selected
    ? {
        right: `calc(100% + ${ctl(2)})`, width: HIT, paddingLeft: HIT - 8, backgroundClip: 'content-box', borderRadius: 2,
        transform: UNZOOM_X, transformOrigin: 'right center',
      }
    : { left: -10, width: 8, borderRadius: 2 };
  const stripDown: CSSProperties = selected
    ? {
        bottom: `calc(100% + ${ctl(2)})`, height: HIT, paddingTop: HIT - 8, backgroundClip: 'content-box', borderRadius: 2,
        transform: UNZOOM_Y, transformOrigin: 'center bottom',
      }
    : { top: -10, height: 8, borderRadius: 2 };

  // Shared handle button style (circle with + or ×).
  return (
    <div
      style={{ width: '100%', height: '100%', overflow: 'visible', padding: 2, position: 'relative' }}
      onMouseLeave={clearHover}
    >
      {/*
        B4 fix: the bottom/right append "+" handles were positioned
        against the BlockFrame's declared `h`, not the table's actual
        height. Small tables (e.g. the default 3×3 placeholder) left
        the bottom "+" floating far below the table in empty space.
        Wrap the table + all handles in a relative container that
        shrinks to the table's intrinsic size, so "+ bottom" really
        sits on the table's bottom edge.
      */}
      <div
        ref={tableContainerRef}
        // Cells selected by dragging: a paste on the canvas waits, as with
        // a caret in a cell (useCanvasPaste.ts; record 34 review, R34-3).
        data-postr-cell-range={isMultiCellRange ? '' : undefined}
        style={{ position: 'relative', display: 'inline-block', width: '100%' }}
      >
      {/*
        Column resize handles — one thin vertical stripe on every
        border EXCEPT the rightmost. Starts a drag that redistributes
        percentage width between this column and the one to its right.
        Semi-transparent by default, darkens on hover for discovery.
      */}
      {/*
        Active-cell row + column guide overlay. When a cell is focused,
        draw a faint gray band spanning the whole row and another
        spanning the whole column, so the user can see which row/col
        they're typing in at a glance (Excel / Numbers pattern). Uses
        percentage-based positioning so it survives column resize.
      */}
      {activeCell && (
        <>
          {/* Row band — full width, positioned at the active row's vertical slot */}
          <div
            aria-hidden="true"
            data-postr-editor-ui=""
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: `${(activeCell.r / data.rows) * 100}%`,
              height: `${100 / data.rows}%`,
              background: '#9ca3af18',
              borderTop: '1px solid #9ca3af66',
              borderBottom: '1px solid #9ca3af66',
              pointerEvents: 'none',
              zIndex: 1,
            }}
          />
          {/* Column band — full height, positioned at the active col's horizontal slot */}
          <div
            aria-hidden="true"
            data-postr-editor-ui=""
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: `${colWidths.slice(0, activeCell.c).reduce((s, w) => s + w, 0)}%`,
              width: `${colWidths[activeCell.c] ?? 100 / data.cols}%`,
              background: '#9ca3af18',
              borderLeft: '1px solid #9ca3af66',
              borderRight: '1px solid #9ca3af66',
              pointerEvents: 'none',
              zIndex: 1,
            }}
          />
        </>
      )}
      {/* The table's canvas controls (column-border drag, row and column
          strips, the hover "+", the right-click menu) are hidden
          (ADJUSTMENTS_ENABLED, record 29); the Format tab's Rows and
          Columns buttons stay (D5). */}
      {ADJUSTMENTS_ENABLED && colWidths.slice(0, -1).map((_, i) => {
        const leftPct = colWidths.slice(0, i + 1).reduce((s, w) => s + w, 0);
        return (
          <div
            key={`col-resize-${i}`}
            title="Drag to resize column"
            data-postr-editor-ui=""
            onPointerDown={(e) => onColResizeStart(i, e)}
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              // Selected: a 24 px grip on screen at every zoom (plan item
              // 19), scaled back across. Not selected: as before.
              left: selected ? `calc(${leftPct}% - ${ctl(HIT / 2)})` : `calc(${leftPct}% - 3px)`,
              width: selected ? HIT : 6,
              ...(selected ? { transform: UNZOOM_X, transformOrigin: 'left center' } : {}),
              cursor: 'col-resize',
              zIndex: 2,
            }}
          />
        );
      })}
      <table
        style={{ width: '100%', borderCollapse: 'collapse', fontFamily, fontSize: styles.body.size, tableLayout: 'fixed' }}
      >
        <colgroup>
          {colWidths.map((w, i) => (
            <col key={i} style={{ width: `${w}%` }} />
          ))}
        </colgroup>
        <tbody>
          {Array.from({ length: data.rows }).map((_, r) => (
            <tr key={r}>
              {Array.from({ length: data.cols }).map((_, c) => {
                const isActive = activeCell?.r === r && activeCell?.c === c;
                const inSelectedRow = selectedRow === r;
                const inSelectedCol = selectedCol === c;
                const inRangeCell = inRange(r, c);
                const inSelection = inSelectedRow || inSelectedCol || inRangeCell;
                return (
                <td
                  key={c}
                  onMouseDown={(e) => {
                    // Left button only; ignore right-click.
                    if (e.button !== 0) return;
                    // Seed the drag-range at this cell. If the user
                    // releases without moving, this ends up being a
                    // no-op — the contentEditable inside focuses
                    // normally and the onFocus handler clears the
                    // range. If they drag into another cell, the
                    // onMouseEnter below extends the range.
                    dragRangeRef.current = { start: { r, c } };
                    setRangeStart({ r, c });
                    setRangeEnd({ r, c });
                    // Also clear whole-row/col selection.
                    setSelectedRow(null);
                    setSelectedCol(null);
                  }}
                  onMouseEnter={() => {
                    setHoveredRow(r);
                    setHoveredCol(c);
                    // If a drag is in progress, extend the range to
                    // this cell. Also blur whatever contentEditable
                    // the drag started in so its caret doesn't
                    // stutter during the drag.
                    if (dragRangeRef.current) {
                      const start = dragRangeRef.current.start;
                      if (start.r !== r || start.c !== c) {
                        (document.activeElement as HTMLElement | null)?.blur?.();
                      }
                      setRangeEnd({ r, c });
                    }
                  }}
                  onContextMenu={(e) => {
                    // Hidden: the browser's own menu shows (record 29).
                    if (!ADJUSTMENTS_ENABLED) return;
                    e.preventDefault();
                    e.stopPropagation();
                    setCtxMenu({ x: e.clientX, y: e.clientY, r, c });
                  }}
                  style={{
                    ...cellBorder(r, c),
                    padding: '2px 4px',
                    // Selected row/col/range tints the whole cell;
                    // header row keeps its faint accent underlay
                    // otherwise.
                    background: inSelection
                      ? palette.accent + '22'
                      : r === 0
                        ? palette.accent + '0a'
                        : 'transparent',
                    fontWeight: r === 0 ? 700 : 400,
                    color: palette.primary,
                    position: 'relative',
                    // Active cell highlight — subtle accent border.
                    // Selected row/col/range overrides with a stronger
                    // border on every cell in the selection.
                    boxShadow: inSelection
                      ? `inset 0 0 0 1.5px ${palette.accent}`
                      : isActive
                        ? `inset 0 0 0 1.5px ${palette.accent}88`
                        : 'none',
                    userSelect: isMultiCellRange ? 'none' : 'auto',
                  }}
                >
                  <TableCellEditor
                    html={data.cells[r * data.cols + c] ?? ''}
                    placeholder={r === 1 && c === 0 ? bodyPrompt : undefined}
                    historyKey={`cell:${block.id}:${r * data.cols + c}`}
                    onCommit={(html) => updateCellValue(r, c, html)}
                    onFocus={() => {
                      setActiveCell({ r, c });
                      // Focusing a cell clears any whole-row/col
                      // selection AND any multi-cell range. If a
                      // range drag is still in progress (ref is set)
                      // we leave the range state alone so the drag
                      // can continue — focus-clear only wins on a
                      // completed click.
                      setSelectedRow(null);
                      setSelectedCol(null);
                      if (!dragRangeRef.current) {
                        setRangeStart(null);
                        setRangeEnd(null);
                      }
                    }}
                    onBlur={() => setActiveCell((prev) => prev?.r === r && prev?.c === c ? null : prev)}
                    onKeyDown={(e) => onCellKeyDown(e, r, c)}
                    onPasteGrid={(rows) => commit(pasteGrid(data, r, c, rows))}
                    style={{
                      outline: 'none',
                      width: '100%',
                      minHeight: '1em',
                      fontFamily,
                      fontSize: styles.body.size,
                      color: palette.primary,
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                    }}
                  />
                </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      {/*
        Row selector strip — narrow clickable band along the left edge.
        Each row gets one strip; clicking it selects the whole row and
        highlights every cell in that row. Pressing Delete (handled by
        the window listener above) removes the row. Header row 0 is
        included so users can delete it if they don't want a header.
      */}
      {ADJUSTMENTS_ENABLED && Array.from({ length: data.rows }).map((_, r) => {
        // Row height is 100% / rows — use flex spacing via top %.
        const topPct = (r / data.rows) * 100;
        const heightPct = 100 / data.rows;
        const isSel = selectedRow === r;
        return (
          <div
            key={`row-sel-${r}`}
            role="button"
            data-postr-editor-ui=""
            aria-label={`Select row ${r + 1}`}
            title={`Select row ${r + 1} (Delete to remove)`}
            tabIndex={0}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedRow((prev) => (prev === r ? null : r));
              setSelectedCol(null);
              setActiveCell(null);
            }}
            // Keyboard parity for the click toggle — Enter/Space
            // selects/deselects the row; once selected, the existing
            // window-level Delete/Backspace listener removes it
            // (the strip is not contentEditable, so it passes the
            // listener's editable-target guard).
            onKeyDown={(e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              e.preventDefault();
              e.stopPropagation();
              setSelectedRow((prev) => (prev === r ? null : r));
              setSelectedCol(null);
              setActiveCell(null);
            }}
            style={{
              position: 'absolute',
              top: `${topPct}%`,
              height: `${heightPct}%`,
              ...stripAcross,
              cursor: 'pointer',
              backgroundColor: isSel ? palette.accent : 'transparent',
              opacity: isSel ? 0.9 : 0.2,
              transition: 'opacity 100ms, background-color 100ms',
              zIndex: 3,
            }}
            onMouseEnter={(e) => {
              if (!isSel) e.currentTarget.style.backgroundColor = palette.accent + '55';
              e.currentTarget.style.opacity = '1';
            }}
            onMouseLeave={(e) => {
              if (!isSel) e.currentTarget.style.backgroundColor = 'transparent';
              e.currentTarget.style.opacity = isSel ? '0.9' : '0.2';
            }}
          />
        );
      })}

      {/*
        Column selector strip — narrow clickable band along the top
        edge. Same pattern as rows.
      */}
      {ADJUSTMENTS_ENABLED && Array.from({ length: data.cols }).map((_, c) => {
        const leftPct = colWidths.slice(0, c).reduce((s, w) => s + w, 0);
        const widthPct = colWidths[c] ?? 100 / data.cols;
        const isSel = selectedCol === c;
        return (
          <div
            key={`col-sel-${c}`}
            role="button"
            data-postr-editor-ui=""
            aria-label={`Select column ${c + 1}`}
            title={`Select column ${c + 1} (Delete to remove)`}
            tabIndex={0}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedCol((prev) => (prev === c ? null : c));
              setSelectedRow(null);
              setActiveCell(null);
            }}
            // Keyboard parity for the click toggle — Enter/Space
            // selects/deselects the column; once selected, the
            // existing window-level Delete/Backspace listener
            // removes it.
            onKeyDown={(e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              e.preventDefault();
              e.stopPropagation();
              setSelectedCol((prev) => (prev === c ? null : c));
              setSelectedRow(null);
              setActiveCell(null);
            }}
            style={{
              position: 'absolute',
              ...stripDown,
              left: `${leftPct}%`,
              width: `${widthPct}%`,
              cursor: 'pointer',
              backgroundColor: isSel ? palette.accent : 'transparent',
              opacity: isSel ? 0.9 : 0.2,
              transition: 'opacity 100ms, background-color 100ms',
              zIndex: 3,
            }}
            onMouseEnter={(e) => {
              if (!isSel) e.currentTarget.style.backgroundColor = palette.accent + '55';
              e.currentTarget.style.opacity = '1';
            }}
            onMouseLeave={(e) => {
              if (!isSel) e.currentTarget.style.backgroundColor = 'transparent';
              e.currentTarget.style.opacity = isSel ? '0.9' : '0.2';
            }}
          />
        );
      })}

      {/*
        Hover-only "+" at bottom and right edges (Notion pattern).
        Only visible when the mouse is over the table — not permanent.
        Like the strips, the grips and the active-cell bands, tagged
        data-postr-editor-ui: the print copy and the thumbnail drop it
        (export/stripEditorChrome.ts). ⌘P copies the sheet with the
        pointer still here, and the bar printed as a 0.3 in accent bar
        (record 30's review round 2, R2-F1).
        Single append action, no delete buttons on the canvas.
        All structural edits (insert-at-position, delete) live in the
        sidebar TableEditor stepper.
      */}
      {ADJUSTMENTS_ENABLED && hoveredRow !== null && hoveredRow === data.rows - 1 && (
        <button
          type="button"
          title="Add row"
          data-postr-editor-ui=""
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            commit(insertRow(data, data.rows - 1, 'below'));
          }}
          style={{
            all: 'unset',
            cursor: 'pointer',
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: 3,
            background: palette.accent,
            opacity: 0.7,
            borderRadius: 1,
            zIndex: 2,
          }}
        />
      )}
      {ADJUSTMENTS_ENABLED && hoveredCol !== null && hoveredCol === data.cols - 1 && (
        <button
          type="button"
          title="Add column"
          data-postr-editor-ui=""
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            commit(insertCol(data, data.cols - 1, 'right'));
          }}
          style={{
            all: 'unset',
            cursor: 'pointer',
            position: 'absolute',
            top: 0,
            bottom: 0,
            right: 0,
            width: 3,
            background: palette.accent,
            opacity: 0.7,
            borderRadius: 1,
            zIndex: 2,
          }}
        />
      )}
      </div>

      {/* Figma-style right-click context menu */}
      {ADJUSTMENTS_ENABLED && ctxMenu && ReactDOM.createPortal(
        <TableContextMenu
          x={ctxMenu.x}
          y={ctxMenu.y}
          r={ctxMenu.r}
          c={ctxMenu.c}
          data={data}
          onAction={(action) => {
            setCtxMenu(null);
            switch (action) {
              case 'insertRowAbove': commit(insertRow(data, ctxMenu.r, 'above')); break;
              case 'insertRowBelow': commit(insertRow(data, ctxMenu.r, 'below')); break;
              case 'insertColLeft': commit(insertCol(data, ctxMenu.c, 'left')); break;
              case 'insertColRight': commit(insertCol(data, ctxMenu.c, 'right')); break;
              case 'deleteRow': if (data.rows > 1) commit(deleteRowAt(data, ctxMenu.r)); break;
              case 'deleteCol': if (data.cols > 1) commit(deleteColAt(data, ctxMenu.c)); break;
              case 'clearCell': commit(updateCell(data, ctxMenu.r, ctxMenu.c, '')); break;
            }
          }}
          onClose={() => setCtxMenu(null)}
        />,
        document.body,
      )}
    </div>
  );
}

// ── TableContextMenu — Figma-style right-click menu ────────────────

type CtxAction = 'insertRowAbove' | 'insertRowBelow' | 'insertColLeft' | 'insertColRight' | 'deleteRow' | 'deleteCol' | 'clearCell';

function TableContextMenu({ x, y, r, c, data, onAction, onClose }: {
  x: number;
  y: number;
  r: number;
  c: number;
  data: TableData;
  onAction: (a: CtxAction) => void;
  onClose: () => void;
}) {
  const menuRef = useRef<HTMLDivElement>(null);

  // Adjust position so menu doesn't overflow viewport
  const adjX = Math.min(x, window.innerWidth - 200);
  const adjY = Math.min(y, window.innerHeight - 260);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const item = (label: string, action: CtxAction, danger?: boolean, disabled?: boolean) => (
    <button
      key={action}
      onClick={(e) => { e.stopPropagation(); onAction(action); }}
      disabled={disabled}
      style={{
        all: 'unset',
        display: 'block',
        width: '100%',
        padding: '6px 12px',
        fontSize: 13,
        color: disabled ? '#555' : danger ? '#f87171' : '#c8cad0',
        cursor: disabled ? 'not-allowed' : 'pointer',
        borderRadius: 4,
        boxSizing: 'border-box',
      }}
      onMouseEnter={(e) => { if (!disabled) e.currentTarget.style.background = '#1e1e2e'; }}
      onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
    >
      {label}
    </button>
  );

  const sep = <div style={{ height: 1, background: '#2a2a3a', margin: '4px 0' }} />;

  return (
    <div
      ref={menuRef}
      // The menu closes on Esc (its own listener above), so Esc neither
      // leaves the text nor deselects while it is open (record 36).
      data-postr-takes-escape=""
      // Stop both click AND mousedown so the window-level close
      // listener below (which listens on mousedown to dodge
      // stopPropagation on button clicks elsewhere in the tree)
      // doesn't dismiss the menu while the user is trying to click
      // one of its items.
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); }}
      style={{
        position: 'fixed',
        top: adjY,
        left: adjX,
        width: 180,
        background: '#111118',
        border: '1px solid #2a2a3a',
        borderRadius: 8,
        padding: '4px 0',
        boxShadow: '0 8px 30px rgba(0,0,0,0.5)',
        zIndex: 10003,
        fontFamily: "'DM Sans', system-ui, sans-serif",
      }}
    >
      <div style={{ padding: '4px 12px 6px', fontSize: 13, color: '#6b7280', fontWeight: 600 }}>
        Cell ({r + 1}, {c + 1})
      </div>
      {sep}
      {item('Insert row above', 'insertRowAbove')}
      {item('Insert row below', 'insertRowBelow')}
      {sep}
      {item('Insert column left', 'insertColLeft')}
      {item('Insert column right', 'insertColRight')}
      {sep}
      {item('Clear cell', 'clearCell')}
      {sep}
      {item('Delete row', 'deleteRow', true, data.rows <= 1)}
      {item('Delete column', 'deleteCol', true, data.cols <= 1)}
    </div>
  );
}

// =========================================================================
// AuthorLine — renders the author + affiliation footer
// =========================================================================

interface AuthorLineProps {
  authors: Author[];
  institutions: Institution[];
  palette: Palette;
  fontFamily: string;
  styles: Styles;
}

export function AuthorLine({ authors, institutions, palette, fontFamily, styles }: AuthorLineProps) {
  const validAuthors = authors.filter((a) => a.name);
  // Prefer institutions actually referenced by an author's
  // affiliationIds, but fall back to ALL institutions when no
  // author has linked one (or when there are no authors yet).
  // That way users who added institutions in the sidebar still
  // see them on the canvas even if they haven't wired up the
  // author→institution mapping — the block reads as a visible
  // placeholder for the affiliation line rather than vanishing.
  const linked = institutions.filter((inst) =>
    authors.some((a) => a.affiliationIds.includes(inst.id)),
  );
  const used = linked.length > 0 ? linked : institutions;

  // Empty state: show the appropriate "add X in sidebar" prompt.
  // If the user has already added institutions, render them even
  // without authors so their work isn't invisible.
  if (!validAuthors.length) {
    if (institutions.length === 0) {
      return (
        <span data-postr-editor-ui="" style={{ color: palette.muted, fontStyle: 'italic', fontSize: styles.authors.size }}>
          Add authors in sidebar →
        </span>
      );
    }
    return (
      <div
        style={{
          textAlign: 'center',
          fontFamily,
          fontSize: styles.authors.size,
          color: palette.primary,
          lineHeight: 1.15,
        }}
      >
        <span data-postr-editor-ui="" style={{ color: palette.muted, fontStyle: 'italic' }}>
          Add authors in sidebar →
        </span>
        <div style={{ fontSize: styles.authors.size * 0.82, color: palette.muted }}>
          {institutions.map((inst, i) => (
            <span key={inst.id}>
              {i > 0 ? ' · ' : ''}
              {[inst.name, inst.dept, inst.location].filter(Boolean).join(', ')}
            </span>
          ))}
        </div>
      </div>
    );
  }

  const hasEqual = validAuthors.some((a) => a.equalContrib);
  const hasCorr = validAuthors.some((a) => a.isCorresponding);

  return (
    <div
      style={{
        textAlign: 'center',
        fontFamily,
        fontSize: styles.authors.size,
        fontWeight: styles.authors.weight,
        color: palette.primary,
        // Force tight line-height at the component level (was
        // `styles.authors.lineHeight` which defaults to 1.5 and
        // left ~50 % blank space above/below each line). The
        // authors block now wraps as snugly as the title block,
        // matching the user's expectation that the block frame
        // track the font size. Users can still override via the
        // Style tab — we read back from styles.authors.lineHeight
        // but clamp to a tighter ceiling to avoid the old bloat.
        lineHeight: Math.min(1.2, styles.authors.lineHeight),
      }}
    >
      <div>
        {validAuthors.map((a, i) => {
          const indices = a.affiliationIds
            .map((id) => used.findIndex((x) => x.id === id))
            .filter((x) => x >= 0)
            .map((x) => x + 1);
          const markers: (number | string)[] = [...indices];
          if (a.equalContrib) markers.push('*');
          if (a.isCorresponding) markers.push('†');
          return (
            <span key={a.id}>
              {i > 0 ? ', ' : ''}
              {a.name}
              {markers.length > 0 && (
                <sup style={{ fontSize: '0.6em', color: palette.accent, fontWeight: 600 }}>{markers.join(',')}</sup>
              )}
            </span>
          );
        })}
      </div>
      {used.length > 0 && (
        <div style={{ fontSize: styles.authors.size * 0.82, color: palette.muted }}>
          {used.map((inst, i) => (
            <span key={inst.id}>
              {i > 0 ? ' · ' : ''}
              <sup style={{ fontSize: '0.7em', fontWeight: 600 }}>{i + 1}</sup>
              {[inst.name, inst.dept, inst.location].filter(Boolean).join(', ')}
            </span>
          ))}
        </div>
      )}
      {(hasEqual || hasCorr) && (
        <div style={{ fontSize: styles.authors.size * 0.72, color: palette.muted, fontStyle: 'italic' }}>
          {hasEqual && '*Equal contribution'}
          {hasEqual && hasCorr && ' · '}
          {hasCorr && '†Corresponding author'}
        </div>
      )}
    </div>
  );
}

// =========================================================================
// RefsBlock — references list rendered with active citation style
// =========================================================================

interface RefsBlockProps {
  references: Reference[];
  palette: Palette;
  fontFamily: string;
  styles: Styles;
  citationStyle: CitationStyleKey;
}

export function RefsBlock({ references, palette, fontFamily, styles, citationStyle }: RefsBlockProps) {
  if (!references?.length) {
    return (
      // An editor prompt, not the poster (record 31): never printed.
      <div data-postr-editor-ui="" style={{ color: palette.muted, fontSize: styles.body.size, fontStyle: 'italic' }}>
        Add references in Refs tab →
      </div>
    );
  }
  const fmt = CITATION_STYLES[citationStyle] ?? CITATION_STYLES['APA 7'];
  // The Postr credit renders as the LAST entry, in the poster's own
  // citation style — the same list the exporters build via
  // `formatReferencesForExport`, so what the user sees on canvas is
  // what prints. Appending here (rather than into `doc.references`)
  // keeps the credit out of the user's editable reference list in the
  // Refs tab, where it would look like a row they could delete.
  //
  // A poster with no references of its own gets no credit line: the
  // early return above means we never reach here, and
  // `withAcknowledgementReference` declines it independently. A
  // "References" heading whose only entry is the tool reads as
  // self-serving — the logo block carries the acknowledgement instead.
  const entries = withAcknowledgementReference(references);
  return (
    <div style={{ fontFamily, fontSize: styles.body.size * 0.88, color: palette.primary, lineHeight: 1.15 }}>
      <div style={{ fontWeight: 700, fontSize: styles.body.size, marginBottom: 3, color: palette.accent }}>
        References
      </div>
      {entries.map((r, i) => (
        <div
          key={r.id ?? i}
          // A paid Glow up print takes Postr's own line out (export/stripPostrMarks.ts).
          {...{ [ACK_REFERENCE_ATTR]: r.id === ACK_REFERENCE_ID ? '' : undefined }}
          style={{
            marginBottom: 2,
            opacity: 0.85,
            paddingLeft: `${HANGING_INDENT}em`,
            textIndent: `${-HANGING_INDENT}em`,
            overflowWrap: 'anywhere', // a link is one long word
            // The credit is bold at the owner's request. Only that row:
            // bolding the whole list would flatten the distinction
            // between the user's citations and ours.
            ...(r.id === ACK_REFERENCE_ID ? { fontWeight: 600 } : null),
          }}
        >
          <Citation pieces={fmt(r as Reference, i)} />
        </div>
      ))}
    </div>
  );
}

// =========================================================================
// CaptionWrapper — renders figure/table caption alongside the content
// =========================================================================
//
// Wraps image and table blocks so their optional caption renders as a
// flex sibling of the actual content. `captionPosition` controls the
// flex direction (top → column-reverse, bottom → column, left → row-
// reverse, right → row); if the position is 'none' or the block has
// no stored caption + no auto number, the wrapper is a pass-through.
//
// The `Figure N.` / `Table N.` numbering prefix is driven entirely by
// the `captionNumber` prop (auto-computed by PosterEditor based on
// reading-order rank). Users type only the descriptive text — the
// number updates automatically whenever they drag the underlying
// block into a new position on the canvas.

interface CaptionWrapperProps {
  block: Block;
  palette: Palette;
  fontFamily: string;
  styles: Styles;
  captionNumber?: number;
  label: 'Figure' | 'Table';
  children: React.ReactNode;
  /**
   * A chart's least height at the minimum text sizes (ChartBlock's
   * `onMinHeight`, poster units): its pinned body is never shorter.
   */
  bodyMinH?: number | null;
}

function CaptionWrapper({
  block,
  palette,
  fontFamily,
  styles,
  captionNumber,
  label,
  children,
  bodyMinH,
}: CaptionWrapperProps) {
  const position = block.captionPosition ?? 'top';
  // Even an empty caption gets the auto-numbered prefix so users can
  // see "Figure 1." immediately after placing a figure. Setting
  // `captionPosition: 'none'` opts out entirely.
  const showCaption = position !== 'none' && captionNumber !== undefined;
  const hasNote = !!block.note;
  if (!showCaption && !hasNote) {
    return <>{children}</>;
  }

  // Caption sits before the body for top/left, after for bottom/right.
  const captionFirst = position === 'top' || position === 'left';
  const isSideCaption = position === 'left' || position === 'right';
  const flexDirection: React.CSSProperties['flexDirection'] = isSideCaption
    ? 'row'
    : 'column';

  const captionStyle: React.CSSProperties = {
    fontFamily,
    fontSize: Math.round(styles.body.size * 0.85),
    lineHeight: 1.35,
    color: palette.muted || '#6b7280',
    fontStyle: 'italic',
    flex: '0 0 auto',
    width: isSideCaption ? '35%' : undefined,
    whiteSpace: 'pre-wrap',
    wordWrap: 'break-word',
    overflow: 'hidden',
  };

  // The note is typed in a <textarea>, where Enter makes a newline, and it
  // is stored as typed; PowerPoint makes each line a paragraph
  // (export/richText.ts reads a newline as one). Drawn with white-space:
  // normal, the lines ran together on the canvas and in the PDF (MEASURED in
  // Chromium, Firefox and WebKit, fix 27 review round 1, keep-work-check
  // E11). `pre-wrap`, as the caption above.
  const noteStyle: React.CSSProperties = {
    fontFamily,
    fontSize: Math.round(styles.body.size * 0.85),
    lineHeight: 1.35,
    color: palette.muted || '#6b7280',
    fontStyle: 'italic',
    flex: '0 0 auto',
    paddingTop: 4,
    whiteSpace: 'pre-wrap',
  };

  // Body + note share a vertical sub-column so the note always sits
  // directly under the figure/table content, regardless of where the
  // caption is placed. Note is rendered as HTML (pre-parsed by the
  // Format button) so inline tags survive JSONB round-trips.
  //
  // For image/logo blocks, the inner content div is pinned to a
  // fixed `block.h` (the user's resized image area) so the note
  // and caption sit as natural-height siblings that ADD to the
  // wrapper's total height instead of squeezing the image. For
  // tables, the body auto-sizes (the `<table>` determines its own
  // height by row count) — matches the long-standing behavior
  // where `growsWithContent` makes the frame hug the grid.
  //
  // Chart blocks are pinned the same way (plan item 13 part 2): a chart
  // draws at the box it is laid out in, so a caption that took height from
  // it shrank its text, and with the chart keeping its own aspect the
  // caption, sample-data prefix and all, fell past the frame.
  const isImageLike = block.type === 'image' || block.type === 'logo' || block.type === 'chart';
  const bodyAndNote = (
    <div
      style={{
        flex: isSideCaption ? '1 1 0' : '0 0 auto',
        minHeight: 0,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div
        // Auto-Arrange reads the image area as drawn (arrangeMeasure.ts).
        data-postr-figure-area={isImageLike ? '' : undefined}
        style={{
          flex: '0 0 auto',
          height: isImageLike ? Math.max(block.h, bodyMinH ?? 0) : 'auto',
          minHeight: 0,
          minWidth: 0,
          position: 'relative',
        }}
      >
        {children}
      </div>
      {hasNote && (
        <div
          data-postr-note=""
          style={noteStyle}
          dangerouslySetInnerHTML={{ __html: block.note! }}
        />
      )}
    </div>
  );

  // `data-postr-caption` and `data-postr-note`: where the PowerPoint export
  // reads a chart's caption and note as drawn (export/pptx/chartPicture.ts;
  // record 31).
  const captionEl = showCaption ? (
    <div data-postr-caption="" style={captionStyle}>
      <b style={{ fontStyle: 'normal', color: palette.primary }}>
        {label} {captionNumber}.
      </b>
      {block.caption ? (
        <span
          dangerouslySetInnerHTML={{ __html: ` ${block.caption}` }}
        />
      ) : null}
    </div>
  ) : null;

  return (
    <div
      style={{
        width: '100%',
        // Always `auto` so caption (column mode) or note (any mode)
        // can ADD height to the block instead of squeezing the
        // image. The frame's `growsWithContent` path expands the
        // parent to match.
        height: 'auto',
        display: 'flex',
        flexDirection,
        boxSizing: 'border-box',
        gap: Math.max(0, Math.min(24, block.captionGap ?? 0)),
      }}
    >
      {captionFirst ? (
        <>
          {captionEl}
          {bodyAndNote}
        </>
      ) : (
        <>
          {bodyAndNote}
          {captionEl}
        </>
      )}
    </div>
  );
}

// =========================================================================
// BlockFrame — wraps every block with selection chrome and drag/resize
// =========================================================================

interface BlockFrameProps {
  block: Block;
  palette: Palette;
  /**
   * The colors this poster's look gives its blocks (Glow up,
   * docs/features/2026-12-24-glow-up.md); undefined on a plain poster.
   */
  look?: BlockColors;
  fontFamily: string;
  styles: Styles;
  headingStyle: HeadingStyle;
  authors: Author[];
  institutions: Institution[];
  references: Reference[];
  citationStyle: CitationStyleKey;
  headingNumber: number;
  selected: boolean;
  /**
   * The sheet's zoom (screen px per sheet unit). The controls are drawn
   * the same size on screen at every zoom; it decides which of them a
   * block small on screen draws (plan item 19). 1 where nothing zooms.
   */
  zoom?: number;
  /**
   * True for ~700 ms after the block was inserted via the Insert
   * tab. Drives the one-shot `postr-block-insert` CSS mount
   * animation in index.css — scale-bounce + fade-in + purple
   * accent glow — so fresh blocks feel "placed" instead of just
   * popping into existence at the canvas center.
   */
  justInserted?: boolean;
  onSelect: (id: string, additive?: boolean) => void;
  onPointerDown: (
    e: React.PointerEvent,
    id: string,
    mode: 'move' | 'resize' | 'rotate',
    handle?: import('./resizeHandles').ResizeHandle,
  ) => void;
  /**
   * Shared ref from useBlockDrag — true when the user's most recent
   * pointerdown → pointerup sequence actually moved the block.
   * BlockFrame's onClick consults this to decide whether a synthetic
   * click (e.g. from a drag that ended on an image upload div)
   * should be swallowed or forwarded to children.
   */
  didDragRef: React.MutableRefObject<boolean>;
  onUpdate: (id: string, patch: Partial<Block>) => void;
  onDelete: (id: string) => void;
  /**
   * Clone the block at a small position offset. Wired from
   * PosterEditor's `duplicateBlock`. Used by the ⌘D shortcut
   * AND the right-click context menu's "Duplicate" entry.
   */
  onDuplicate?: (id: string) => void;
  /**
   * Move the block +1 / -1 in the document's block array. Later
   * indices paint on top, so +1 = "bring forward" and -1 =
   * "send back". Used by the right-click context menu.
   */
  onReorder?: (id: string, direction: 1 | -1) => void;
  titleOverflowPx?: number;
  /** True if this block extends outside the poster canvas bounds. */
  isOutOfBounds?: boolean;
  /**
   * Auto-computed figure/table index from reading order. 1-based,
   * undefined for blocks that aren't images or tables. Renders as
   * "Figure 1." / "Table 1." prefix on the caption — the user
   * can't edit the number directly, only the order of blocks.
   */
  captionNumber?: number;
  /** For uploading images to Supabase Storage. */
  userId?: string;
  posterId?: string;
  /**
   * An image pasted with no text into this block's text (the title, a
   * heading, a text block): the canvas places a new image block next to it
   * (record 34; bounded-designs §3.3 table A row 3).
   */
  onPasteImage?: (id: string, file: File) => void;
}

export function BlockFrame(props: BlockFrameProps) {
  const {
    block: b,
    palette: p,
    look,
    fontFamily: ff,
    styles: st,
    headingStyle: hs,
    authors,
    institutions,
    references,
    citationStyle,
    headingNumber,
    selected,
    zoom = 1,
    justInserted,
    onSelect,
    onPointerDown,
    didDragRef,
    onUpdate,
    onDelete,
    onDuplicate,
    onReorder,
    titleOverflowPx,
    isOutOfBounds,
    captionNumber,
    userId,
    posterId,
    onPasteImage,
  } = props;
  // Table A row 3 (record 34): an image pasted into this block's text goes to the canvas.
  const pasteImageHere = onPasteImage ? (file: File) => onPasteImage(b.id, file) : undefined;

  // Block context menu state. Right-clicking a non-table block
  // pops a small menu with Duplicate / Bring Forward / Send
  // Back / Delete. Tables have their own richer menu handled
  // inside TableBlock. Text-like blocks skip this so the
  // browser's native right-click (copy/paste for
  // contentEditable) still works.
  const [blockMenu, setBlockMenu] = useState<{
    x: number;
    y: number;
  } | null>(null);

  // Inline crop overlay state. Toggled by the crop button on the
  // top-row toolbar (image / logo blocks only). When true, a
  // CropOverlay paints a draggable inset rectangle over the image
  // and commits to `block.crop` in real time.
  const [cropMode, setCropMode] = useState(false);
  // Auto-exit crop mode if the user deselects the block.
  useEffect(() => {
    if (!selected) setCropMode(false);
  }, [selected]);

  // B1 fix: every non-title block shifts DOWN by the title's overflow
  // amount so wrapped title lines no longer collide with the authors
  // row / body blocks.
  // B1 fix. Shared with the ISSUES pre-flight checks (boundsCheck.ts) so
  // the warnings can never describe a layout the canvas does not paint.
  const effectiveTop = blockEffectiveTop(b, titleOverflowPx ?? 0);

  const isHeading = b.type === 'heading';
  // Image/logo blocks need to grow downward whenever they have
  // chrome that adds vertical space — a top/bottom caption OR a
  // footnote — so the extra text ADDS to the total block height
  // instead of squeezing the image. Without this the caption /
  // note flex siblings would compete with the body for the fixed
  // `b.h`. Side captions (left/right) without a note share width,
  // not height — but a note still grows the block even with side
  // captions because the note always renders below the image.
  const imageHasGrowingChrome =
    (b.type === 'image' || b.type === 'logo') &&
    ((b.captionPosition !== 'none' &&
      b.captionPosition !== 'left' &&
      b.captionPosition !== 'right' &&
      captionNumber !== undefined) ||
      !!b.note);
  // Chart blocks grow with any caption or note, a side caption included
  // (plan item 13 part 2). The chart body is pinned to `b.h` like an
  // image's, and a frame held at `b.h` has only `b.h` less its border
  // inside, so a side caption's block would cut the chart's x-axis title
  // and tick labels off, and a side caption taller than the chart would be
  // cut too. Growing, the frame holds both whole.
  const chartHasGrowingChrome =
    b.type === 'chart' &&
    ((b.captionPosition !== 'none' && captionNumber !== undefined) || !!b.note);
  // A chart whose text at the minimum sizes does not fit the block's height
  // (a long legend or long category labels in a small block) reports the
  // least height it takes, and its box grows to it rather than the chart be
  // scaled down below the minimums (fix 13c review Q-R1): the pinned body
  // under a caption, or the frame itself (that height plus its border).
  const [chartMinH, setChartMinH] = useState<number | null>(null);
  const onChartMinHeight = useCallback((h: number) => setChartMinH((old) => (old === h ? old : h)), []);
  const frameBorder = isOutOfBounds || selected ? 1.5 : 1;
  const fixedHeight = b.type === 'chart' && chartMinH !== null ? Math.max(b.h, chartMinH + 2 * frameBorder) : b.h;
  // Blocks that grow with their text content (B1 fix). These use
  // minHeight: b.h as a floor, height: auto so the visible area
  // expands as the user adds more text. Prevents the "title
  // clipped mid-word when too long" bug where the second line
  // disappeared behind the block's fixed bottom edge.
  //
  // B2 fix: `references` added — a poster with many refs was
  // clipping the last entry below the declared block height.
  //
  // 2026-04-11: `authors` added — the default h:22 was too tight
  // for two-line author lists (authors on line 1, institution
  // affiliations on line 2), plus the placeholder "Add authors in
  // sidebar →" was getting partially clipped even as single-line
  // content because of padding + line-height combo. Auto-grow is
  // safer than bumping the declared h and reflowing every template.
  const growsWithContent =
    b.type === 'title' ||
    b.type === 'text' ||
    b.type === 'references' ||
    b.type === 'authors' ||
    imageHasGrowingChrome ||
    chartHasGrowingChrome ||
    // Tables auto-size too — otherwise the user's stored `b.h`
    // was forcing the frame taller than the grid needed, and
    // the caption wrapper's `flex: 1 content` stretched to
    // fill, leaving a blank strip under the table. Growing with
    // content guarantees the block frame hugs (caption + gap +
    // grid) exactly. Users can still resize tables — the
    // resize handle updates b.w for width (fixed) and the drag
    // math doesn't depend on h.
    b.type === 'table';
  const level = b.type === 'title' ? st.title : b.type === 'authors' ? st.authors : isHeading ? st.heading : st.body;
  const frameRef = useRef<HTMLDivElement | null>(null);
  // Which controls the selected block draws for its size on screen, and
  // where the rotate control goes (plan item 19, selectionLayout.ts): from
  // the box the handles sit on as rendered (a block growing with its text
  // does not store its height), and the type label's width (a handle row
  // wider than its block shows only its move button: review F3).
  const labelRef = useRef<HTMLDivElement | null>(null);
  const room = useSelectionRoom(frameRef, { active: selected, zoom, rotationDeg: b.rotation ?? 0, stored: { w: b.w, h: b.h }, labelRef });
  const laidOut = blockControls({
    wPx: room.widthUnits * zoom,
    hPx: room.heightUnits * zoom,
    // Images: corners-only in default (contain) mode so edge drags can't
    // unintentionally reshape a figure block — the figure should mostly
    // match its source aspect. "Stretch to fit" (imageFit: 'fill') opts
    // into freeform 8-handle resize. Logos: always 8 handles (utility
    // marks the user often wants to give more breathing room).
    cornersOnly: b.type === 'image' && b.imageFit !== 'fill',
    row: { labelPx: room.labelPx, imageButtons: b.type === 'image' || b.type === 'logo' },
    zoom,
  });
  // The rotate control is hidden (ADJUSTMENTS_ENABLED, record 29); a stored
  // rotation still draws. The handle row keeps room for the hidden crop
  // button, so it is cut to its move button a little sooner than it needs.
  const controls = ADJUSTMENTS_ENABLED ? laidOut : { ...laidOut, rotate: false };
  const rotateInRow = controls.rotate && !room.rotateBelow;
  // The rotate control: below the block on a stem, or the last button of
  // the handle row when below there is no room (plan item 19). Dragging it
  // turns the block about its centre, wherever the control sits.
  const rotateButton = (inRow: boolean) => (
    <button
      type="button"
      data-no-anim
      onPointerDown={(e) => {
        e.stopPropagation();
        onPointerDown(e, b.id, 'rotate');
      }}
      style={{
        ...circleBtn,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        cursor: 'grab',
        pointerEvents: 'auto',
        // Below the block: counter-rotate so the icon stays upright
        // even when the block is rotated (the row is counter-rotated
        // already).
        transform: !inRow && b.rotation ? `rotate(${-b.rotation}deg)` : undefined,
      }}
      title="Drag to rotate — snaps at 0/45/90/135/180° (Shift = 15° steps)"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden style={iconSize(11)}>
        <path d="M21 2v6h-6" />
        <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
        <path d="M3 22v-6h6" />
        <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
      </svg>
    </button>
  );
  // Selection info for the floating format toolbar — populated by
  // the RichTextEditor inside this block when the user highlights
  // a range. null = no selection, toolbar hidden.
  const [selectionInfo, setSelectionInfo] = useState<SelectionInfo | null>(null);

  // Pop the selection ring when this block becomes selected.
  // Skip on initial mount to avoid GSAP forced reflows during page load.
  const hasMountedRef = useRef(false);
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    if (selected && frameRef.current) {
      blockSelection(frameRef.current);
    }
  }, [selected]);

  // A look recolors what is drawn inside the block; the selection marks keep
  // the poster's own colors. Widths and padding stay: nothing moves.
  const lookPalette = useMemo(() => paletteUnder(look, b.type, p), [look, b.type, p]);
  const lineColor = look?.headingLine ?? p.accent;
  // A look draws its line in the place of the one under a heading, which keeps its room. Under a turned heading it draws none.
  const underColor = look?.headingLine && !b.rotation ? 'transparent' : look?.headingLine;
  const headingBorderStyle = (): CSSProperties => {
    if (hs.border === 'bottom') return { borderBottom: `1.5px solid ${underColor ?? `${p.accent}44`}`, paddingBottom: 2 };
    if (hs.border === 'left') return { borderLeft: `3px solid ${lineColor}`, paddingLeft: 6 };
    if (hs.border === 'box') return { border: `1px solid ${lineColor}33`, padding: '3px 6px', borderRadius: 3 };
    if (hs.border === 'thick') return { borderBottom: `3px solid ${underColor ?? p.accent}`, paddingBottom: 1 };
    return {};
  };

  const bg = isHeading
    ? hs.fill
      ? lineColor + '15'
      : hs.border === 'box'
        ? lineColor + '08'
        : 'transparent'
    : 'transparent';

  // Out-of-bounds blocks sit on the dark canvas-outer ruler area,
  // where the configured text color (often a near-black palette
  // primary) becomes invisible. Force-paint white while OOB so the
  // user can still read the content while dragging it back. Reverts
  // automatically once the block re-enters the canvas bounds.
  const txtStyle: CSSProperties = {
    fontFamily: ff,
    fontSize: level.size,
    fontWeight: level.weight,
    fontStyle: level.italic ? 'italic' : 'normal',
    color: isOutOfBounds ? '#ffffff' : level.color || p.primary,
    lineHeight: level.lineHeight,
    backgroundColor: level.highlight || 'transparent',
  };

  const update = (patch: Partial<Block>) => onUpdate(b.id, patch);

  const isTextLike = b.type === 'title' || b.type === 'heading' || b.type === 'text';

  return (
    <div
      ref={frameRef}
      // onClickCapture runs BEFORE the bubbling onClick chain, so if
      // the user just finished a drag we can swallow the synthetic
      // click before it reaches child elements (e.g. the empty
      // ImageBlock's file-picker handler).
      onClickCapture={(e) => {
        // Swallow synthetic clicks that trail a drag gesture.
        // Always reset the flag so it never stays stuck — a stuck
        // didDragRef blocks ALL future clicks on this block (the
        // root cause of image block buttons not working).
        if (didDragRef.current) {
          didDragRef.current = false;
          e.stopPropagation();
          return;
        }
      }}
      onClick={(e) => {
        e.stopPropagation();
        const additive = e.shiftKey || e.metaKey || e.ctrlKey;
        // Nothing to do if the click is actually the tail of a drag
        // — onClickCapture already reset the ref.
        if (!selected || additive) {
          onSelect(b.id, additive);
          return;
        }
        // Already selected + text-like → focus the inner contentEditable
        // so the caret blinks on the next click. Without this users
        // reported "no blinker until I arrow-key the selection".
        if (isTextLike) {
          const ce = frameRef.current?.querySelector<HTMLElement>('[contenteditable="true"]');
          ce?.focus();
        }
      }}
      onPointerDown={(e) => {
        // For image + logo blocks, require the user to use the
        // external move handle above the block. The browser's native
        // image-drag behavior is aggressive (even with
        // draggable=false there are residual cases on Firefox /
        // Safari where pointerdown on an <img> can still produce
        // weird selection states), so routing every move through the
        // dedicated handle eliminates the edge cases entirely. Text
        // and table blocks still support drag-from-anywhere because
        // there's no competing native behavior there.
        if (b.type === 'image' || b.type === 'logo') return;
        onPointerDown(e, b.id, 'move');
      }}
      onContextMenu={(e) => {
        // Right-click → pop our block-level menu. Skip for table
        // blocks (they have a richer menu managed inside
        // TableBlock) and for text-like blocks where the user
        // usually wants the browser's default menu for
        // cut/copy/paste inside contentEditable.
        if (
          b.type === 'table' ||
          b.type === 'title' ||
          b.type === 'text' ||
          b.type === 'heading' ||
          b.type === 'authors'
        ) {
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        if (!selected) onSelect(b.id);
        setBlockMenu({ x: e.clientX, y: e.clientY });
      }}
      data-block-id={b.id}
      data-block-type={b.type}
      data-postr-selected={selected ? 'true' : undefined}
      data-postr-oob={isOutOfBounds ? 'true' : undefined}
      style={{
        position: 'absolute',
        left: b.x,
        top: effectiveTop,
        width: b.w,
        // Selected block renders above all unselected blocks so
        // resize handles are never covered by overlapping siblings.
        zIndex: selected ? 2 : 0,
        // Headings + title/text grow with content. Everything else
        // (image, logo, table, references, authors) stays at its
        // declared h. growsWithContent blocks use minHeight as the
        // floor so they never shrink below the user's resize.
        height: isHeading || growsWithContent ? 'auto' : fixedHeight,
        // Text-like blocks (title / text / heading / authors /
        // references) snap to their natural content height instead
        // of a `minHeight: b.h` floor. Prior behavior left blank
        // padding below short text when the user dragged the block
        // taller — users expected the frame to track the typed
        // content exactly. A small floor keeps empty blocks
        // grabbable; resizing to taller is handled by Auto-Arrange
        // + re-measuring on content change. Authors + title get
        // the tightest floor (6 units) since they should read as
        // a single line of header text at ~5 units font size.
        minHeight: growsWithContent
          ? b.type === 'authors' || b.type === 'title'
            ? 6
            : 12
          : undefined,
        background: bg,
        border: isOutOfBounds
          ? `${frameBorder}px dashed #f87171`
          : selected
            ? `${frameBorder}px solid ${p.accent}88`
            : `${frameBorder}px solid transparent`,
        borderRadius: 2,
        // Smooth the selection ring so clicking a block fades the
        // border in over ~140ms instead of snapping. Scoped to
        // border-color + box-shadow only — transitioning transform
        // would interfere with rotation/drag.
        transition:
          'border-color 140ms var(--ease-out), box-shadow 140ms var(--ease-out)',
        // One-shot mount animation for freshly-inserted blocks.
        // `postr-block-insert` scales 0.94 → 1.04 → 1 with a purple
        // accent glow, playing once then clearing when the
        // `justInserted` flag flips back to false 700 ms later. Starts
        // at 0.94 (not 0) so the block settles into place rather than
        // punching out of nothing, and runs at 260 ms to stay within
        // the sub-300ms UI budget. Combined with the existing
        // `b.rotation` transform via inline style order — the
        // animation's `transform: scale()` overrides the rotate during
        // the animation window, which is fine because users can't
        // rotate a block the same frame they insert it. Reduced-motion
        // users get no movement: index.css nulls the animation on
        // [data-block-id] under `prefers-reduced-motion: reduce`.
        ...(justInserted && !b.rotation
          ? { animation: 'postr-block-insert 260ms var(--ease-back)' }
          : {}),
        // Image + logo blocks get `default` cursor because drag is
        // only available from the move handle. Tables also use
        // default because they have their own inner interactions.
        // Everything else gets the `move` cursor as a hint.
        cursor:
          b.type === 'table' || b.type === 'image' || b.type === 'logo'
            ? 'default'
            : 'move',
        // Frame has no padding — handles positioned with `top: -26`
        // are measured from the padding box edge, which means any
        // padding on the frame would push the handles visually
        // farther from the block content depending on block type.
        // Moving padding to the INNER content div keeps the frame's
        // padding box === border box, so handle positions are
        // consistent across image/logo/table (which had padding 0)
        // and text/title/heading/references (which had padding 4 6).
        padding: 0,
        boxSizing: 'border-box',
        overflow: 'visible',
        // Apply user-defined rotation around the block's center.
        // This is purely a render transform — the block's bounding
        // box in poster coords (x, y, w, h) stays axis-aligned, and
        // the drag math transforms screen-space deltas into the
        // rotated local frame for resize.
        transform: b.rotation ? `rotate(${b.rotation}deg)` : undefined,
        transformOrigin: 'center center',
      }}
    >
      <div
        style={{
          width: '100%',
          height: isHeading || growsWithContent ? 'auto' : '100%',
          // Text/title blocks no longer clip — content overflow is
          // visible so the user sees everything they typed. Image /
          // table / references still clip since they're constrained.
          overflow: isHeading || growsWithContent ? 'visible' : 'hidden',
          // Zero padding on all block types — content fills the
          // block edge-to-edge. Users control whitespace by
          // positioning blocks with gaps between them, matching
          // PowerPoint/Slides behavior.
          padding: 0,
          // Let flex children (the CaptionWrapper for image/table
          // blocks) align to the top of the frame rather than
          // stretching to fill — this prevents a blank strip
          // between the content and the bottom border when the
          // table or image is shorter than the stored `b.h`.
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'stretch',
          boxSizing: 'border-box',
        }}
      >
        {b.type === 'title' && (
          <RichTextEditor
            value={b.content}
            onChange={(v) => update({ content: v })}
            historyKey={`content:${b.id}`}
            placeholder={b.prompt ?? DEFAULT_PROMPTS.title}
            multiline={false}
            stopPointerDown
            onSelectionChange={setSelectionInfo}
            onPasteImage={pasteImageHere}
            style={{
              ...txtStyle,
              fontSize: st.title.size,
              fontWeight: st.title.weight,
              color: isOutOfBounds
                ? '#ffffff'
                : look?.title || st.title.color || p.primary,
              lineHeight: st.title.lineHeight,
              textAlign: 'center',
            }}
          />
        )}

        {b.type === 'authors' && (
          <AuthorLine authors={authors} institutions={institutions} palette={lookPalette} fontFamily={ff} styles={st} />
        )}

        {isHeading && (
          <div
            style={{
              ...txtStyle,
              fontSize: st.heading.size,
              fontWeight: st.heading.weight,
              color: isOutOfBounds
                ? '#ffffff'
                : look?.headingWords || st.heading.color || p.accent,
              lineHeight: st.heading.lineHeight,
              textAlign: hs.align,
              ...headingBorderStyle(),
              display: 'flex',
              alignItems: 'baseline',
              gap: 4,
            }}
          >
            {headingNumber > 0 && <span>{headingNumber}.</span>}
            <RichTextEditor
              value={b.content}
              onChange={(v) => update({ content: v })}
              historyKey={`content:${b.id}`}
              placeholder={b.prompt ?? DEFAULT_PROMPTS.heading}
              multiline={false}
              stopPointerDown
              onSelectionChange={setSelectionInfo}
              onPasteImage={pasteImageHere}
              style={{
                fontSize: st.heading.size,
                fontWeight: st.heading.weight,
                color: isOutOfBounds
                  ? '#ffffff'
                  : look?.headingWords || st.heading.color || p.accent,
                flex: 1,
              }}
            />
          </div>
        )}

        {b.type === 'text' && (
          <RichTextEditor
            value={b.content}
            onChange={(v) => update({ content: v })}
            historyKey={`content:${b.id}`}
            multiline
            stopPointerDown
            onSelectionChange={setSelectionInfo}
            onPasteImage={pasteImageHere}
            placeholder={b.prompt ?? DEFAULT_PROMPTS.text}
            style={txtStyle}
          />
        )}

        {b.type === 'references' && (
          <RefsBlock
            references={references}
            palette={lookPalette}
            fontFamily={ff}
            styles={st}
            citationStyle={citationStyle}
          />
        )}

        {b.type === 'image' && (
          <CaptionWrapper
            block={b}
            palette={p}
            fontFamily={ff}
            styles={st}
            captionNumber={captionNumber}
            label="Figure"
          >
            <ImageBlock block={b} palette={p} onUpdate={update} selected={selected} userId={userId} posterId={posterId} />
            {ADJUSTMENTS_ENABLED && selected && cropMode && (
              <CropOverlay
                block={b}
                onUpdate={(id, patch) => update(patch)}
                onClose={() => setCropMode(false)}
              />
            )}
          </CaptionWrapper>
        )}
        {b.type === 'logo' && (
          <CaptionWrapper
            block={b}
            palette={p}
            fontFamily={ff}
            styles={st}
            captionNumber={captionNumber}
            label="Figure"
          >
            <LogoBlock block={b} onUpdate={update} />
            {ADJUSTMENTS_ENABLED && selected && cropMode && (
              <CropOverlay
                block={b}
                onUpdate={(id, patch) => update(patch)}
                onClose={() => setCropMode(false)}
              />
            )}
          </CaptionWrapper>
        )}

        {b.type === 'table' && (
          <CaptionWrapper
            block={b}
            palette={p}
            fontFamily={ff}
            styles={st}
            captionNumber={captionNumber}
            label="Table"
          >
            <TableBlock block={b} palette={lookPalette} fontFamily={ff} styles={st} onUpdate={update} selected={selected} />
          </CaptionWrapper>
        )}

        {b.type === 'chart' && (
          <CaptionWrapper
            block={b}
            palette={p}
            fontFamily={ff}
            styles={st}
            captionNumber={captionNumber}
            label="Figure"
            bodyMinH={chartMinH}
          >
            <ChartBlock block={b} palette={lookPalette} fontFamily={ff} onMinHeight={onChartMinHeight} />
          </CaptionWrapper>
        )}
      </div>

      {selected && (
        <ResizeHandles
          accent={p.accent}
          onPointerDown={(e, handle) => onPointerDown(e, b.id, 'resize', handle)}
          // Corners only for a contained image; fewer on a block small on
          // screen (`controls` above).
          handles={controls.handles}
        />
      )}

      {selected && (
        <>
          {/*
            Top handle row — move + label + delete laid out in a
            single flex container positioned above the block.
            Rewritten 2026-04-11 because narrow blocks (logo at 50
            poster units) ended up with the label pill visually
            covering the move and delete buttons. The flex container
            has a `minWidth` that guarantees enough room for all
            three children + two gaps, and since it's centered via
            `left: 50%; translate(-50%)`, the row extends beyond
            the block's bounds symmetrically on narrow blocks — no
            more button overlap. Wider blocks grow the container via
            `width: 100%` so the three items still span the block's
            full width when there's room.
            Since plan item 19 (review F3), zoomed far out, a row whose
            buttons are wider than the block on screen draws only the move
            button: there it reached over the neighbouring blocks
            (`blockControls`).
          */}
          <div
            data-postr-selection-ui="true"
            style={{
              position: 'absolute',
              // Its bottom 14 px above the block on screen at every
              // zoom, clear of the resize handles' reach; drawn in
              // px and scaled back about that edge (plan item 19).
              bottom: '100%',
              marginBottom: ctl(ROW_LIFT),
              left: '50%',
              // Row stays glued to the block's horizontal center no
              // matter how the block is sized or rotated. The
              // rotation is cancelled so the handles stay upright,
              // about the row's own centre (half its height above
              // its bottom on screen), not the bottom edge it is
              // scaled about: turned about that edge, a block near
              // 180° would hang the row back over its own handles.
              transform: b.rotation
                ? `translateX(-50%) translateY(${ctl(-HIT / 2)}) rotate(${-b.rotation}deg) translateY(${ctl(HIT / 2)}) ${UNZOOM}`
                : `translateX(-50%) ${UNZOOM}`,
              transformOrigin: 'center bottom',
              // Width is driven by the row's children — the
              // fixed 24 px buttons + the pill sized to its
              // text content. This makes the total handle row
              // **independent of the block's own width** so
              // resizing the block shrinks/grows the block but
              // leaves the control row the same length. The row
              // just stays horizontally centered above the block.
              width: 'max-content',
              height: HIT,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: ROW_GAP,
              boxSizing: 'border-box',
              zIndex: 10,
            }}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              data-no-anim
              onPointerDown={(e) => {
                e.stopPropagation();
                onPointerDown(e, b.id, 'move');
              }}
              style={{
                ...circleBtn,
                backgroundColor: p.accent,
                cursor: 'move',
                pointerEvents: 'auto',
              }}
              title="Drag to move (or use arrow keys)"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
                style={iconSize(11)}
              >
                <polyline points="5 9 2 12 5 15" />
                <polyline points="9 5 12 2 15 5" />
                <polyline points="15 19 12 22 9 19" />
                <polyline points="19 9 22 12 19 15" />
                <line x1="2" y1="12" x2="22" y2="12" />
                <line x1="12" y1="2" x2="12" y2="22" />
              </svg>
            </button>

            {controls.label && (
            <div
              ref={labelRef}
              style={{
                // Pill sizes to its text content — never grows or
                // shrinks with block width. The outer row is
                // `width: max-content` so this intrinsic size
                // bubbles up and the whole control row stays a
                // constant length regardless of the block's own
                // dimensions. Hidden on a block under 120 px wide on
                // screen (plan item 19).
                flex: '0 0 auto',
                height: BUTTON_MARK,
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 10,
                background: p.accent,
                color: '#fff',
                padding: '0 8px',
                borderRadius: BUTTON_MARK / 2,
                border: 'none',
                fontFamily: 'system-ui',
                fontWeight: 700,
                letterSpacing: 0.5,
                textTransform: 'uppercase',
                lineHeight: 1,
                whiteSpace: 'nowrap',
                boxShadow: '0 1px 4px rgba(0,0,0,0.4)',
                pointerEvents: 'none',
              }}
            >
              {b.type}
              {typeof b.rotation === 'number' && b.rotation !== 0 && (
                <span style={{ marginLeft: 6, opacity: 0.8 }}>
                  {Math.round(b.rotation)}°
                </span>
              )}
            </div>
            )}

            {controls.buttons && (b.type === 'image' || b.type === 'logo') && (
              <>
                {/* Replace button — opens the LogoPicker (logo blocks)
                    or the file input (image blocks). The block itself
                    listens for the postr:replace-block CustomEvent and
                    responds in its own way; this button just dispatches.
                    Replaces the previous "click anywhere on the logo to
                    open the picker" behavior, which prevented users
                    from selecting filled logo blocks. */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    window.dispatchEvent(
                      new CustomEvent('postr:replace-block', {
                        detail: { blockId: b.id },
                      }),
                    );
                  }}
                  style={{
                    ...circleBtn,
                    backgroundColor: 'rgba(0,0,0,0.6)',
                    cursor: 'pointer',
                    pointerEvents: 'auto',
                  }}
                  title={b.type === 'logo' ? 'Replace logo' : 'Replace image'}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                    style={iconSize(12)}
                  >
                    <path d="M3 12a9 9 0 0 1 9-9 9 9 0 0 1 6.7 3" />
                    <polyline points="21 4 21 9 16 9" />
                    <path d="M21 12a9 9 0 0 1-9 9 9 9 0 0 1-6.7-3" />
                    <polyline points="3 20 3 15 8 15" />
                  </svg>
                </button>
                {ADJUSTMENTS_ENABLED && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setCropMode((s) => !s);
                  }}
                  style={{
                    ...circleBtn,
                    backgroundColor: cropMode ? '#7c6aed' : 'rgba(0,0,0,0.6)',
                    cursor: 'pointer',
                    pointerEvents: 'auto',
                  }}
                  title={cropMode ? 'Exit crop' : 'Crop image'}
                  aria-pressed={cropMode}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                    style={iconSize(12)}
                  >
                    <path d="M6 2v14a2 2 0 0 0 2 2h14" />
                    <path d="M18 22V8a2 2 0 0 0-2-2H2" />
                  </svg>
                </button>
                )}
              </>
            )}

            {controls.buttons && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(b.id);
              }}
              style={{
                ...circleBtn,
                backgroundColor: '#d33',
                cursor: 'pointer',
                pointerEvents: 'auto',
              }}
              title="Delete block"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
                style={iconSize(11)}
              >
                <line x1="6" y1="6" x2="18" y2="18" />
                <line x1="18" y1="6" x2="6" y2="18" />
              </svg>
            </button>
            )}

            {/* The hidden crop button's slot (ADJUSTMENTS_ENABLED, record
                29): empty, unpainted and inert, so the row, centred on
                the block, keeps the width record 19 measured its overview
                threshold with. Without it every button moved 14 px and,
                zoomed out to 0.35, a 3 in image's Replace sat over the
                blocks beside it (the merge of main, record 30, into
                record 29; control-size-check Fd, Fh). */}
            {!ADJUSTMENTS_ENABLED && controls.buttons && (b.type === 'image' || b.type === 'logo') && (
              <span aria-hidden="true" data-postr-row-slot="" style={{ ...circleBtn, visibility: 'hidden', pointerEvents: 'none' }} />
            )}

            {/* The rotate control, when below the block it would meet
                the ZoomBar or leave the visible canvas (plan item 19). */}
            {rotateInRow && rotateButton(true)}
          </div>

          {/*
            External ROTATE handle — BELOW the block, centered.
            Moved from top-center to bottom-center on 2026-04-11 so
            the top row is just move + delete (no three-button
            crowding). Its 24 px hit area starts 14 px below the
            block's bottom edge (clear of the resize handles' reach),
            with a short visual stem connecting it back to the block —
            standard rotation-handle UX from design tools. Where below
            the block it would meet the ZoomBar or leave the visible
            canvas, it is the last button of the handle row instead
            (plan item 19, selectionRoom.ts).

            Drag in a circle around the block's center to rotate.
            Magnetic snap at 0/45/90/135/180/270° with a 4° catch
            radius (always on). Hold Shift for harder 15° snaps.
          */}
          {controls.rotate && room.rotateBelow && (
            <>
              <div
                data-postr-selection-ui="true"
                // Stem connecting the handle to the block. `pointerEvents:
                // none` so clicks pass through to the handle below it.
                // From the block's edge to the circle, 1.5 × 16 px on
                // screen: drawn in px, scaled back about its top.
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: '50%',
                  marginLeft: ctl(-0.75),
                  width: 1.5,
                  height: ROTATE_GAP + (HIT - BUTTON_MARK) / 2,
                  transform: UNZOOM,
                  transformOrigin: 'left top',
                  background: p.accent,
                  opacity: 0.5,
                  pointerEvents: 'none',
                }}
              />
              <div
                data-postr-selection-ui="true"
                // The rotate control's 24 px hit area, 14 px below the
                // block: a box scaled back about its top-left corner
                // (no transform on the button but its upright turn).
                style={{
                  position: 'absolute',
                  top: '100%',
                  marginTop: ctl(ROTATE_GAP),
                  left: '50%',
                  marginLeft: ctl(-HIT / 2),
                  width: HIT,
                  height: HIT,
                  transform: UNZOOM,
                  transformOrigin: 'left top',
                  zIndex: 10,
                  pointerEvents: 'none',
                }}
              >
                {rotateButton(false)}
              </div>
            </>
          )}
        </>
      )}

      {/* Floating format toolbar for text-like blocks. Mounted at the
          BlockFrame level (not inside RichTextEditor) so it's
          positioned relative to the viewport via portal and doesn't
          get clipped by the poster canvas's overflow. */}
      <FloatingFormatToolbar info={selectionInfo} />

      {/* Block-level right-click context menu (non-table, non-text
          blocks only). Portal to document.body so the canvas
          transform doesn't scale it, same reason the LogoPicker
          modal uses a portal. Dismissed by clicking anywhere
          outside via an overlay backdrop. */}
      {blockMenu &&
        ReactDOM.createPortal(
          <div
            // While the menu is open Esc neither deselects nor leaves text
            // (record 36). The menu has no Esc of its own yet: the block
            // menu's own fix.
            data-postr-takes-escape=""
            onClick={() => setBlockMenu(null)}
            onContextMenu={(e) => {
              e.preventDefault();
              setBlockMenu(null);
            }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9998,
              // No background — just a click-catcher so the menu
              // closes on any outside click.
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'fixed',
                left: blockMenu.x,
                top: blockMenu.y,
                minWidth: 180,
                padding: 4,
                background: '#1a1a26',
                border: '1px solid #2a2a3a',
                borderRadius: 8,
                boxShadow: '0 12px 40px rgba(0, 0, 0, 0.6)',
                color: '#e2e2e8',
                fontFamily: "'DM Sans', system-ui, sans-serif",
                fontSize: 13,
                zIndex: 9999,
              }}
            >
              {(
                [
                  ['Duplicate', 'onDuplicate', '⌘D'],
                  ['Bring Forward', 'bringForward', ''],
                  ['Send Back', 'sendBack', ''],
                  ['Delete', 'delete', '⌫'],
                ] as const
              ).map(([label, action, shortcut]) => (
                <button
                  key={action}
                  type="button"
                  onClick={() => {
                    setBlockMenu(null);
                    if (action === 'onDuplicate') onDuplicate?.(b.id);
                    else if (action === 'bringForward') onReorder?.(b.id, 1);
                    else if (action === 'sendBack') onReorder?.(b.id, -1);
                    else if (action === 'delete') onDelete(b.id);
                  }}
                  style={{
                    all: 'unset',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 16,
                    padding: '8px 12px',
                    borderRadius: 5,
                    color: action === 'delete' ? '#f87171' : '#e2e2e8',
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.background =
                      action === 'delete'
                        ? 'rgba(248, 113, 113, 0.12)'
                        : 'rgba(124, 106, 237, 0.15)';
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.background =
                      'transparent';
                  }}
                >
                  <span>{label}</span>
                  {shortcut && (
                    <span style={{ fontSize: 11, color: '#6b7280' }}>
                      {shortcut}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
