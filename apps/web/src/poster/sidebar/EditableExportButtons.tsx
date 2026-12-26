/**
 * EditableExportButtons — the "keep editing elsewhere" export:
 * PowerPoint (.pptx). The LaTeX (.zip) export is hidden while
 * LATEX_EXPORT_ENABLED is false (config/features.ts, 2026-10-06): its
 * button, its hint and its handler stay here behind the switch, and no
 * other copy in this panel names it (fix 25).
 *
 * The writers are pure `PosterDoc → bytes` modules loaded via
 * dynamic import, so fflate/pptxgenjs and the writer code stay out
 * of the editor bundle for users who never export.
 *
 * PowerPoint's 56-inch ceiling is surfaced HERE, before export —
 * silent scaling is how someone prints a 36-inch poster for a
 * 72-inch board. Beyond 112 in the PPTX button is disabled and the
 * copy steers to the PDF (Save PDF, above this panel).
 *
 * Reads from `usePosterStore` directly (same pattern as
 * PostrExportButton) so the host tab needs no new plumbing beyond
 * the citation style used to render the references block.
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { create } from 'zustand';
import { BusyIndicator, busyProps } from '@/components/BusyIndicator';
import { usePosterStore } from '@/stores/posterStore';
import type { CitationStyleKey } from '@/poster/citations';
import { PPTX_MAX_DIMENSION_IN } from '@/export/units';
import { usePlan } from '@/hooks/usePlan';
import { SecureWorkModal } from '@/poster/SecureWorkModal';
import { createCheckout, isAlreadySubscribedError } from '@/data/billing';
import { noteCheckout } from '@/data/purchase';
import { BILLING_COPY } from '@/i18n/billing';
import { stashCheckoutIntent, type CheckoutPlan } from '@/data/checkoutIntent';
import { ACCESS_NOW_LINE, REFUND_LINE_BOTH } from '@/data/refundCopy';
import { GLOW_UP_ENABLED, LATEX_EXPORT_ENABLED } from '@/config/features';
import { CHART_DRAW_WAIT_MS, ChartsStillDrawingError, SheetNotShownError, editorSheet, waitForChartsReadable } from '@/charts/chartDrawing';
import { placesOn } from '@/export/pptx/placesOnSheet';
import { loadParts } from '@/glowup/loadParts';
import { measureSheet } from '@/glowup/measure';
import { payForExport } from './payForExport';

type ExportKind = 'latex' | 'pptx';

interface ExportState {
  busy: ExportKind | null;
  done: ExportKind | null;
  /** Product-toned notes from the writer (fit approximations etc.). */
  notes: string[];
  failed: boolean;
}

/** A file that is built and not yet the person's. */
interface BuiltFile {
  notes: string[];
  handOver: () => void;
}

/** Null while the poster is hidden or gone. */
const measureShown = (sheet: HTMLElement | null) => sheet && measureSheet(sheet);

const IDLE: ExportState = { busy: null, done: null, notes: [], failed: false };

/**
 * The export of each poster, kept outside of the buttons: another tab of the
 * sidebar takes them off the page while it goes on. Buttons that knew nothing
 * of it on the way back would make a second file, for a second credit. The
 * Export tab of another poster has nothing to say about it.
 */
const useExports = create<Readonly<Record<string, ExportState>>>(() => ({}));
const exportOf = (posterId: string): ExportState => useExports.getState()[posterId] ?? IDLE;
const setExportOf = (posterId: string, change: Partial<ExportState>): void =>
  useExports.setState({ [posterId]: { ...exportOf(posterId), ...change } });
const forgetUnlessBusy = (posterId: string): void => {
  if (!exportOf(posterId).busy) setExportOf(posterId, IDLE);
};

/** Copy for a checkout the server refused because a term is already
 *  active (409 already_subscribed, P0-2). Generic on purpose — never the
 *  raw error text. */
const ALREADY_SUBSCRIBED_NOTICE =
  'You already have an active term — PowerPoint export is unlocked, and so are PDFs with Glow up. Manage it from your profile.';

function downloadBytes(bytes: Uint8Array, fileName: string, mime: string): void {
  const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const blob = new Blob([buf as ArrayBuffer], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const exportButtonStyle = (
  disabled: boolean,
  done: boolean,
  accent: string,
  border: string,
): React.CSSProperties => ({
  padding: '14px 20px',
  background: '#1a1a26',
  color: done ? '#a6e3a1' : accent,
  border: `1px solid ${done ? '#3a5a3a' : border}`,
  borderRadius: 8,
  cursor: disabled ? 'wait' : 'pointer',
  fontSize: 15,
  fontWeight: 600,
  textAlign: 'center',
  width: '100%',
  opacity: disabled ? 0.65 : 1,
});

const hintStyle: React.CSSProperties = {
  fontSize: 12,
  color: '#6b7280',
  marginTop: 6,
  lineHeight: 1.5,
};

export function EditableExportButtons({
  citationStyle,
}: {
  citationStyle: CitationStyleKey;
}) {
  const doc = usePosterStore((s) => s.doc);
  const posterTitle = usePosterStore((s) => s.posterTitle);
  const plan = usePlan();
  const { isGuest } = plan;
  const navigate = useNavigate();
  const posterId = usePosterStore((s) => s.posterId) ?? '';
  const state = useExports((exports) => exports[posterId] ?? IDLE);
  const setState = (change: Partial<ExportState>) => setExportOf(posterId, change);
  useEffect(() => () => forgetUnlessBusy(posterId), [posterId]);
  // Anonymous export gate: a guest can edit and preview, but taking an
  // editable file means securing the poster to a real account first. The
  // click opens SecureWorkModal instead of running the writer — the
  // conversion is in place, so the poster carries over. Never shown to a
  // permanent user (the run() gate is on isGuest), keeping the logged-in
  // export path unchanged.
  const [securePrompt, setSecurePrompt] = useState(false);
  // EU right-of-withdrawal waiver: to enforce "no refund once you've
  // exported" against EU buyers, they must expressly consent to immediate
  // performance and acknowledge losing the 14-day withdrawal right. Gate
  // the buy buttons on this (shown only in the paywall). Non-EU users are
  // unaffected legally, but a single clear checkbox for everyone is simplest
  // and honest.
  const [withdrawalAck, setWithdrawalAck] = useState(false);
  // A non-failure notice from checkout (the duplicate-term guard). Kept
  // apart from `failed` so it never reads as "something went wrong".
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);

  // The paywall (docs/plans/2026-07-28-payment-and-paywall.md): editable
  // exports are paid. Unlock on an active term (unlimited) or an export
  // credit from the pack. A credit-based export spends one credit
  // (server-side, once the file is built); a term export does not.
  const canExport = plan.canExport;
  const usesCredit = !plan.hasActiveTerm && plan.credits > 0;

  // The 56-inch ceiling, surfaced BEFORE export (plan §2 req. 1).
  const overCeiling =
    !!doc &&
    (doc.widthIn > PPTX_MAX_DIMENSION_IN || doc.heightIn > PPTX_MAX_DIMENSION_IN);
  const beyondHalf =
    !!doc &&
    (doc.widthIn > PPTX_MAX_DIMENSION_IN * 2 || doc.heightIn > PPTX_MAX_DIMENSION_IN * 2);

  async function run(kind: ExportKind, build: () => Promise<BuiltFile>) {
    if (!doc || exportOf(posterId).busy) return;
    // Anonymous gate (before the paywall): a guest never runs the writer.
    // Securing the poster to a real account comes first — the modal drives
    // the in-place conversion, so the work carries over.
    if (isGuest) {
      setSecurePrompt(true);
      return;
    }
    // Paywall gate: a user without an active term or a credit can't run
    // an editable export — the button is disabled and the upgrade prompt
    // is shown instead, so this is a belt-and-suspenders guard.
    if (!canExport) return;
    setState({ ...IDLE, busy: kind });
    try {
      const { notes, handOver } = await build();
      // Built first, so a failed export never burns a credit; handed over
      // last, so a file nobody pays for stays here.
      const refusal = await payForExport({ usesCredit, applyCredits: plan.applyCredits });
      if (refusal) {
        setState({ ...IDLE, notes: [refusal] });
        return;
      }
      handOver();
      setState({ busy: null, done: kind, notes, failed: false });
      setTimeout(() => setState({ done: null }), 2500);
    } catch (err) {
      // A chart still drawing after the wait, or the poster hidden by
      // Preview (record 31's review rounds 1 and 2, R1-F2 and R2-F1):
      // nothing was written and nothing spent, and that is no failure: the
      // note says so, and the next click exports.
      if (err instanceof ChartsStillDrawingError || err instanceof SheetNotShownError) {
        setState({ ...IDLE, notes: [err.message] });
        return;
      }
      // House rule: the user-facing message stays generic. But the
      // error itself must not vanish — an earlier revision swallowed it
      // entirely, which is why a real pptxgenjs failure (it cannot embed
      // SVG, so the seeded acknowledgement mark threw) surfaced only as
      // "Something went wrong" with nothing in the console to diagnose.
      // Log it so the Send Feedback capture and any future debugging
      // have the actual cause.
      console.error(`[export:${kind}]`, err);
      setState({ busy: null, done: null, notes: [], failed: true });
    }
  }

  async function startCheckout(sku: CheckoutPlan) {
    // A guest cannot check out — create-checkout requires a permanent
    // account (it returns permanent_account_required). Route them through
    // the account-first flow instead of firing a doomed API call: /auth
    // creates a real account (or links Google) and then resumes checkout
    // for this plan. The stash is the OAuth-round-trip fallback.
    if (plan.isGuest) {
      stashCheckoutIntent(sku);
      navigate(`/auth?plan=${sku}`);
      return;
    }
    setCheckoutNotice(null);
    try {
      // Bought meanwhile, in another tab or on another computer: the plan
      // shows it now, so the prices go and the export is unlocked.
      const owned = await plan.refresh();
      if (owned.canExport) return;
      const url = await createCheckout(sku);
      noteCheckout(owned);
      window.location.href = url;
    } catch (err) {
      // The server refused a second term (P0-2). The local plan is stale
      // (it still says "no term") — re-read, and only claim the term is
      // active if the fresh row agrees (the paywall then drops and the
      // buttons unlock). If it does NOT agree — the server's guard and
      // the row disagree (a stuck subscription status) — never tell the
      // user they own something the app can see they cannot use: fall
      // back to the generic failure so they reach support.
      if (isAlreadySubscribedError(err)) {
        const fresh = await plan.refresh().catch(() => null);
        if (fresh?.hasActiveTerm) {
          setCheckoutNotice(ALREADY_SUBSCRIBED_NOTICE);
          return;
        }
        console.error('[billing] checkout refused as already_subscribed but the plan row shows no active term');
        setState({ failed: true });
        return;
      }
      console.error('[billing] checkout failed:', err);
      setState({ failed: true });
    }
  }

  const handlePptx = () =>
    run('pptx', async () => {
      const clicked = doc!;
      const atClick = measureShown(editorSheet());
      const wearsLook = GLOW_UP_ENABLED && Boolean(clicked.look);
      const hasCharts = clicked.blocks.some((b) => b.type === 'chart');
      const [{ exportPosterPptx }, { safeFileBaseName }, glowUp] = await Promise.all([
        import('@/export/pptx/writer'),
        import('@/export/posterContent'),
        wearsLook ? loadParts() : null,
      ]);
      // Each chart's picture is copied from the editor's drawing, so the
      // export waits (the button busy, at most CHART_DRAW_WAIT_MS) until the
      // poster is shown (Preview hides it) and no chart on it is drawing;
      // past that, or at once with the editor left, it throws before the
      // credit is spent: nothing written, nothing spent (record 31's review
      // rounds 1 and 2, R1-F2 and R2-F1). The writer reads the charts as
      // soon as this resolves. A poster without charts does not wait.
      if (hasCharts) await waitForChartsReadable(CHART_DRAW_WAIT_MS);
      // Another poster may be open by now, and its sheet shows other blocks, other charts and another look.
      const open = usePosterStore.getState();
      const sheet = (open.posterId ?? '') === posterId ? editorSheet() : null;
      if (!sheet && (wearsLook || hasCharts)) throw new SheetNotShownError('gone');
      // As the poster is now: a block may have moved while the writer was loading. Preview hides the sheet; then the
      // file, like that of a poster that is no longer open, is as the poster was at the click.
      const shownNow = measureShown(sheet);
      const [poster, measured] = shownNow && open.doc ? [open.doc, shownNow] : [clicked, atClick];
      const { bytes, note, warnings } = await exportPosterPptx(poster, {
        citationStyle,
        attribution: { paidPlan: canExport },
        look: glowUp?.lookOnPaper(measured, poster),
        places: measured && placesOn(measured, poster),
      });
      return {
        notes: note ? [note, ...warnings] : warnings,
        handOver: () => downloadBytes(
          bytes,
          `${safeFileBaseName(posterTitle)}.pptx`,
          'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        ),
      };
    });

  // Hidden export (LATEX_EXPORT_ENABLED): the writer is imported only
  // inside the switch, so with it off nothing can run it or fetch it.
  const handleLatex = () => {
    if (LATEX_EXPORT_ENABLED) {
      void run('latex', async () => {
        const [{ exportPosterLatex }, { safeFileBaseName }] = await Promise.all([
          import('@/export/latex/exportLatex'),
          import('@/export/posterContent'),
        ]);
        const { bytes, warnings } = await exportPosterLatex(doc!, {
          citationStyle,
          attribution: { paidPlan: canExport },
        });
        return {
          notes: warnings,
          handOver: () => downloadBytes(bytes, `${safeFileBaseName(posterTitle)}-latex.zip`, 'application/zip'),
        };
      });
    }
  };

  // A guest's export buttons stay CLICKABLE — the click is what trips the
  // secure-work modal (the guest's gate is account creation, not the
  // paywall). The paywall/credit machinery only applies once they have a
  // real account, so `!canExport` disables buttons for permanent users
  // only. The permanent-user path is unchanged: for a non-guest,
  // `exportUnlocked === canExport` exactly as before.
  const exportUnlocked = isGuest || canExport;
  const pptxDisabled = !doc || state.busy !== null || beyondHalf || !exportUnlocked;
  const latexDisabled = !doc || state.busy !== null || !exportUnlocked;

  return (
    <div {...busyProps(state.busy !== null)}>
      {securePrompt && (
        <SecureWorkModal
          reason="export"
          onClose={() => setSecurePrompt(false)}
        />
      )}
      {/*
        Paywall (docs/plans/2026-07-28-payment-and-paywall.md): editable
        exports are the paid line. Shown only once the plan has loaded and
        the user can't export — never flashes during the initial read.
        Copy names what they GET ("keep editing in PowerPoint"), not what
        they're blocked from (marketing rule). Stripe prices are before
        tax (owner, 2026-10-06), so each price says taxes are extra.
        Suppressed for guests: their next step is creating an account (the
        secure-work modal on export click), not paying — the paywall would
        only apply after they convert. A buyer whose purchase is still on
        its way reads that in place of the prices.
      */}
      {!canExport && plan.purchaseOnItsWay && (
        <p role="status" style={{ ...hintStyle, color: '#a3a7b3', marginTop: 0, marginBottom: 10 }}>
          {BILLING_COPY.en.onItsWay}
        </p>
      )}
      {!plan.loading && !canExport && !isGuest && !plan.purchaseOnItsWay && (
        <div
          style={{
            padding: '14px 16px',
            marginBottom: 12,
            borderRadius: 8,
            border: '1px solid #3a3050',
            background: '#17141f',
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 600, color: '#e2e2e8', marginBottom: 4 }}>
            Keep editing in PowerPoint
          </div>
          <div style={{ fontSize: 12.5, color: '#9ca3af', lineHeight: 1.5, marginBottom: 12 }}>
            Your plain PDF is free. Unlock PowerPoint and Glow up PDFs with the
            term at CA$18.99 + applicable taxes (renews every 4 months, cancel
            anytime), or a 3-credit pack at CA$9.99 + applicable taxes (its
            credits never expire). One credit saves one PowerPoint file, or
            unlocks a poster’s PDF with Glow up for good.
          </div>
          {/* EU right-of-withdrawal waiver (required to enforce the refund
              policy). Gates the buy buttons. */}
          <label
            htmlFor="withdrawal-ack"
            style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginBottom: 12, cursor: 'pointer' }}
          >
            <input
              id="withdrawal-ack"
              type="checkbox"
              checked={withdrawalAck}
              onChange={(e) => setWithdrawalAck(e.target.checked)}
              style={{ marginTop: 2, accentColor: '#7c6aed', width: 15, height: 15, flexShrink: 0 }}
            />
            <span style={{ fontSize: 11.5, color: '#8b8f99', lineHeight: 1.45 }}>
              {ACCESS_NOW_LINE}{' '}
              <a href="/terms#refunds" target="_blank" rel="noopener noreferrer" style={{ color: '#9b8cf0' }}>
                Refund terms
              </a>
              .
            </span>
          </label>
          {/* The refund rule, in front of the buyer BEFORE they buy (owner
              rule, 2026-09-11): one line covering both plans, directly
              above the buttons it governs. Wording: data/refundCopy.ts. */}
          <p style={{ fontSize: 12, color: '#a3a7b3', lineHeight: 1.5, margin: '0 0 10px' }}>
            {REFUND_LINE_BOTH}
          </p>
          <div style={{ display: 'flex', gap: 8, opacity: withdrawalAck ? 1 : 0.5 }}>
            {!plan.hasActiveTerm && (
            <button
              disabled={!withdrawalAck}
              onClick={() => startCheckout('term')}
              style={{
                flex: 1,
                padding: '9px 12px',
                borderRadius: 7,
                border: 'none',
                background: '#5641b8',
                color: '#fff',
                fontSize: 13,
                fontWeight: 600,
                cursor: withdrawalAck ? 'pointer' : 'not-allowed',
              }}
            >
              Get the term
            </button>
            )}
            <button
              disabled={!withdrawalAck}
              onClick={() => startCheckout('pack')}
              style={{
                flex: 1,
                padding: '9px 12px',
                borderRadius: 7,
                border: '1px solid #3a3050',
                background: '#1a1a26',
                color: '#c8cad0',
                fontSize: 13,
                fontWeight: 600,
                cursor: withdrawalAck ? 'pointer' : 'not-allowed',
              }}
            >
              Get the pack
            </button>
          </div>
        </div>
      )}
      {checkoutNotice && (
        <p role="status" style={{ ...hintStyle, color: '#a3a7b3', marginTop: 0, marginBottom: 10 }}>
          {checkoutNotice}
        </p>
      )}
      {/* Credit-holder reassurance: show the remaining count so a pack
          buyer knows an export will spend one of a finite number. */}
      {!plan.loading && canExport && usesCredit && (
        <div style={{ ...hintStyle, color: '#a3a7b3', marginTop: 0, marginBottom: 10 }}>
          {plan.credits} export credit{plan.credits === 1 ? '' : 's'} left in your pack —
          each PowerPoint export uses one. Credits never expire.
        </div>
      )}
      <button
        onClick={handlePptx}
        disabled={pptxDisabled}
        data-postr-export-pptx
        style={exportButtonStyle(
          pptxDisabled,
          state.done === 'pptx',
          '#f0a35e',
          '#c46a1f',
        )}
      >
        {state.done === 'pptx' ? (
          '✓ Saved'
        ) : state.busy === 'pptx' ? (
          // The first click pays a ~368 kB pptxgenjs chunk fetch before
          // any slide is written, so the label alone left the button
          // looking frozen. The dot proves the app is alive.
          <BusyIndicator inline tone="#f0a35e" label="Building slides…" />
        ) : (
          '▤ PowerPoint (.pptx)'
        )}
      </button>
      {doc && beyondHalf && (
        <div style={{ ...hintStyle, color: '#fca5a5' }}>
          This poster is {doc.widthIn}×{doc.heightIn} in — too large for
          PowerPoint even at half size (its limit is {PPTX_MAX_DIMENSION_IN} in
          per side). Save a PDF instead.
        </div>
      )}
      {doc && overCeiling && !beyondHalf && (
        <div style={{ ...hintStyle, color: '#d4b106' }}>
          Your poster is {doc.widthIn}×{doc.heightIn} in. PowerPoint&apos;s
          limit is {PPTX_MAX_DIMENSION_IN} in per side, so this file will be
          exactly half size ({doc.widthIn / 2}×{doc.heightIn / 2} in) —{' '}
          <strong style={{ color: '#e3c520' }}>print at 200%</strong>. The note
          is also written inside the file.
          {LATEX_EXPORT_ENABLED && ' For a full-size editable export, use LaTeX below.'}
        </div>
      )}
      {/* Since record 31 the writer draws each chart block as a picture
          of the editor's drawing (pptx/chartShape.ts), not an editable
          chart. Third-party app compatibility is not claimed: nothing here
          checks it. */}
      {!beyondHalf && (
        <div style={hintStyle}>
          One editable slide. Text, images and tables become PowerPoint text
          boxes, pictures and tables. Charts made in Postr become pictures.
          {GLOW_UP_ENABLED && ' Glow up becomes shapes you can move, recolor or delete.'}
        </div>
      )}

      {/* The hidden LaTeX export (LATEX_EXPORT_ENABLED, fix 25): kept,
          not rendered. Before it comes back: docs/stress-test/PLAN.md,
          "LaTeX export: before it is switched back on". */}
      {LATEX_EXPORT_ENABLED && (
        <>
          <div style={{ height: 10 }} />

          <button
            onClick={handleLatex}
            disabled={latexDisabled}
            data-postr-export-latex
            style={exportButtonStyle(
              latexDisabled,
              state.done === 'latex',
              '#8ec5ff',
              '#3178c6',
            )}
          >
            {state.done === 'latex' ? (
              '✓ Saved'
            ) : state.busy === 'latex' ? (
              <BusyIndicator inline tone="#8ec5ff" label="Writing LaTeX…" />
            ) : (
              '⌨ LaTeX source (.zip)'
            )}
          </button>
          {/* poster.tex loads fontspec, so it needs XeLaTeX or LuaLaTeX
              (exportLatex.ts README); references.bib ships only when the
              poster has references (hasBib); charts are not emitted. */}
          <div style={hintStyle}>
            A <code>poster.tex</code> for XeLaTeX or LuaLaTeX, with your images and,
            when the poster has references, a <code>references.bib</code>. Each
            block keeps its position. Charts made in Postr are not included. Full
            size at any poster dimension.
          </div>
        </>
      )}

      {state.notes.length > 0 && (
        <ul
          style={{
            fontSize: 12,
            color: '#d4b106',
            marginTop: 6,
            lineHeight: 1.5,
            paddingLeft: 16,
          }}
        >
          {state.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
      {state.failed && (
        <div role="alert" style={{ fontSize: 12, color: '#fca5a5', marginTop: 6 }}>
          Something went wrong. Try again, or send feedback from your profile
          page so we can look into it.
        </div>
      )}
      {state.done && (
        <span role="status" aria-live="polite" className="sr-only">
          {state.done === 'pptx'
            ? 'PowerPoint file saved'
            : LATEX_EXPORT_ENABLED && 'LaTeX source saved'}
        </span>
      )}
    </div>
  );
}
