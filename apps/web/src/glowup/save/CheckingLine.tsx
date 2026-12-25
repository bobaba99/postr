/** The line in the save window while it reads what somebody has. */
import { BusyIndicator } from '@/components/BusyIndicator';
import { DIM, smallText } from './saveStyles';

export const CheckingLine = () => <BusyIndicator inline label="Checking what you have…" tone={DIM} style={smallText} />;
