/** What the save window says when something failed: one sentence, another try where no button offers one, and Send Feedback. */
import { useFeedbackStore } from '@/stores/feedbackStore';
import { smallText, textButton } from './saveStyles';

interface ErrorNoteProps {
  text?: string;
  /** The title of the report, for whoever reads it. */
  report: string;
  onTryAgain?: () => void;
  /** Closes the window, so that the feedback form stands alone. */
  onClose: () => void;
}

export function ErrorNote({ text = 'Something went wrong.', report, onTryAgain, onClose }: ErrorNoteProps) {
  const openFeedback = useFeedbackStore((state) => state.open);
  const sendFeedback = () => {
    onClose();
    openFeedback('bug', { title: report });
  };
  return (
    <div style={{ ...smallText, display: 'flex', flexWrap: 'wrap', gap: '4px 14px' }}>
      <span role="alert" style={{ color: '#fca5a5' }}>
        {text}
      </span>
      {onTryAgain && (
        <button type="button" style={textButton} onClick={onTryAgain}>
          Try again
        </button>
      )}
      <button type="button" style={textButton} onClick={sendFeedback}>
        Send Feedback
      </button>
    </div>
  );
}
