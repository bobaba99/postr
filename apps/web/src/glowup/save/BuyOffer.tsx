/** What the save window offers somebody who has nothing yet: the term or the pack, after the tick box of the refund rule. */
import { useState } from 'react';
import type { CSSProperties } from 'react';
import { BusyIndicator } from '@/components/BusyIndicator';
import { ACCESS_NOW_LINE, REFUND_LINE_BOTH, REFUND_TERMS_PATH } from '@/data/refundCopy';
import { CheckingLine } from './CheckingLine';
import { ErrorNote } from './ErrorNote';
import { SaveButton } from './SaveButton';
import { DIM, smallText } from './saveStyles';
import { useCheckout } from './useCheckout';
import type { Sku } from './useCheckout';
import type { PaidAccess } from './usePaidAccess';

interface BuyOfferProps {
  posterId: string;
  access: PaidAccess;
  isReadingAccount: boolean;
  goToCheckout: (address: string) => void;
  /** A guest cannot check out: an account comes first. */
  onNeedsAccount: () => void;
  onHasTerm: () => void;
  onClose: () => void;
}

const tickRow: CSSProperties = { ...smallText, display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' };
const tickBox: CSSProperties = { flex: 'none', width: 17, height: 17, margin: '1px 0 0', accentColor: '#7c6aed', cursor: 'pointer' };
const termsLink: CSSProperties = { color: 'inherit', textDecoration: 'underline' };

export function BuyOffer({ posterId, access, isReadingAccount, goToCheckout, onNeedsAccount, onHasTerm, onClose }: BuyOfferProps) {
  // Unticked every time the window opens: people agree to each purchase, never by default.
  const [agreed, setAgreed] = useState(false);
  const checkout = useCheckout({ posterId, access, onHasTerm, goTo: goToCheckout });
  const isLocked = !agreed || checkout.isOpening || isReadingAccount;
  const buy = (sku: Sku) => {
    if (access.plan.isGuest) onNeedsAccount();
    else void checkout.open(sku);
  };

  return (
    <>
      <label style={tickRow}>
        <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} style={tickBox} />
        <span>{ACCESS_NOW_LINE}</span>
      </label>
      <p style={smallText}>
        {REFUND_LINE_BOTH} Saving with Glow up counts as a paid export.{' '}
        <a href={REFUND_TERMS_PATH} target="_blank" rel="noopener noreferrer" style={termsLink}>
          Refund terms
        </a>
      </p>
      <SaveButton look="main" title="Get the term" isDisabled={isLocked} onClick={() => buy('term')}>
        CA$18.99 + applicable taxes. Renews every 4 months, cancel anytime. Glow up on every poster while your term runs.
      </SaveButton>
      <SaveButton look="second" title="Get the pack" isDisabled={isLocked} onClick={() => buy('pack')}>
        CA$9.99 + applicable taxes. 3 credits that never expire; this poster uses 1.
      </SaveButton>
      {isReadingAccount && <CheckingLine />}
      {checkout.isOpening && <BusyIndicator inline label="Opening checkout…" tone={DIM} style={smallText} />}
      {checkout.hasFailed && <ErrorNote report="Checkout did not open from the save window" onClose={onClose} />}
    </>
  );
}
