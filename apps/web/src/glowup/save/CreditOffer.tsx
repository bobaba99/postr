/** What the save window offers somebody with credits from the pack: one of them saves this poster and keeps it unlocked. */
import { BusyIndicator } from '@/components/BusyIndicator';
import { ErrorNote } from './ErrorNote';
import { LoadingButton, SaveButton } from './SaveButton';
import { DIM, smallText } from './saveStyles';
import type { CreditSave } from './useCreditSave';

interface CreditOfferProps {
  credits: number;
  /** The look's drawings are on their way, and without them there is nothing to print. */
  isLoading: boolean;
  save: CreditSave;
  onClose: () => void;
}

const inWords = (credits: number) => `${credits} credit${credits === 1 ? '' : 's'}`;

export function CreditOffer({ credits, isLoading, save, onClose }: CreditOfferProps) {
  const left = credits - 1;
  return (
    <>
      <p style={smallText}>{`You have ${inWords(credits)}. This poster’s PDF uses 1 and stays unlocked for good.`}</p>
      {isLoading ? (
        <LoadingButton />
      ) : (
        <SaveButton look="main" title="Use 1 credit and save" isDisabled={save.isTaking} onClick={save.start}>
          {`${left > 0 ? inWords(left) : 'No credits'} left after this`}
        </SaveButton>
      )}
      {save.isTaking && <BusyIndicator inline label="Preparing your poster…" tone={DIM} style={smallText} />}
      {save.hasFailed && (
        <ErrorNote
          text="Something went wrong, but you can try again: Glow up never takes more than 1 credit for this poster."
          report="Saving with a credit did not work"
          onClose={onClose}
        />
      )}
    </>
  );
}
