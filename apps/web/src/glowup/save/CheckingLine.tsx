/** The lines in the save window while it waits: for what somebody has, or for what they have just bought. */
import { BusyIndicator } from '@/components/BusyIndicator';
import { BILLING_COPY } from '@/i18n/billing';
import { DIM, smallText } from './saveStyles';

const waitingFor = (label: string) => <BusyIndicator inline label={label} tone={DIM} style={smallText} />;

export const CheckingLine = () => waitingFor('Checking what you have…');
export const OnItsWayLine = () => waitingFor(BILLING_COPY.en.onItsWay);
