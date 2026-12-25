/** The left side of the save window: the poster with its look, and what a save with it takes from this person. */
import { useParts } from '../loadParts';
import { BuyOffer } from './BuyOffer';
import { CheckingLine, OnItsWayLine } from './CheckingLine';
import { CreditOffer } from './CreditOffer';
import { ErrorNote } from './ErrorNote';
import { printWithGlowUp } from './printWithGlowUp';
import type { Print } from './printWithGlowUp';
import { LoadingButton, SaveButton } from './SaveButton';
import { side, sideTitle, smallText } from './saveStyles';
import { SheetPicture } from './SheetPicture';
import type { CreditSave } from './useCreditSave';
import type { PaidAccess, PaidBy } from './usePaidAccess';

interface OfferProps {
  posterId: string;
  access: PaidAccess;
  credit: CreditSave;
  /** A click on a price found a term that runs already. */
  foundTerm: boolean;
  /** A guest has just made an account, and the plan does not show it yet. */
  isReadingAccount: boolean;
  print: Print;
  /** Leaves this page for the checkout's address. */
  goToCheckout: (address: string) => void;
  onNeedsAccount: () => void;
  onHasTerm: () => void;
  onClose: () => void;
}

interface GlowUpSideProps extends OfferProps {
  picture: HTMLElement | null;
}

export function GlowUpSide({ picture, ...offer }: GlowUpSideProps) {
  const news = newsIn(offer);
  return (
    <section aria-label="With Glow up" style={side}>
      <SheetPicture copy={picture} width={420} height={315} />
      <h3 style={sideTitle}>With Glow up</h3>
      {news && (
        <p role="status" style={smallText}>
          {news}
        </p>
      )}
      <Offer {...offer} />
    </section>
  );
}

/** One line about why the offer has just changed, for as long as it is true. */
function newsIn({ access, credit, foundTerm }: OfferProps): string | null {
  if (foundTerm && access.paidBy === 'term') return 'You already have an active term.';
  if (credit.hadNoCredit && !access.paidBy && access.plan.credits < 1) return 'You have no credits left.';
  return null;
}

function Offer({ posterId, access, credit, isReadingAccount, print, goToCheckout, onNeedsAccount, onHasTerm, onClose }: OfferProps) {
  const { plan, paidBy } = access;
  const isPrintable = paidBy !== null || plan.credits > 0;
  const drawings = useParts(isPrintable);
  const tryAgain = () => {
    if (access.hasFailed) void access.startOver();
    drawings.retry();
  };
  const saveAsPaid = (payer: PaidBy) => {
    if (printWithGlowUp(print, payer)) onClose();
  };

  if (access.isChecking) {
    return <CheckingLine />;
  }
  // Before the error below: the plan is read again and again until the purchase is there.
  if (!isPrintable && plan.purchaseOnItsWay) {
    return <OnItsWayLine />;
  }
  if (access.hasFailed || (isPrintable && drawings.failed)) {
    return <ErrorNote report="The save window could not check what I have" onTryAgain={tryAgain} onClose={onClose} />;
  }
  if (paidBy) {
    return drawings.parts ? <SaveButton look="main" title="Save with Glow up" onClick={() => saveAsPaid(paidBy)} /> : <LoadingButton />;
  }
  if (plan.credits > 0) {
    return <CreditOffer credits={plan.credits} isLoading={!drawings.parts} save={credit} onClose={onClose} />;
  }
  return (
    <BuyOffer
      posterId={posterId}
      access={access}
      isReadingAccount={isReadingAccount}
      goToCheckout={goToCheckout}
      onNeedsAccount={onNeedsAccount}
      onHasTerm={onHasTerm}
      onClose={onClose}
    />
  );
}
