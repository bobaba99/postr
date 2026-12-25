/** A wide button of the save window: what it does, and under that what it costs or leaves. */
import type { MouseEvent, ReactNode } from 'react';
import { wideButton, wideButtonTitle } from './saveStyles';

interface SaveButtonProps {
  /** Named after what stands on it; the colors are in save.css. */
  look: 'main' | 'second' | 'free';
  title: string;
  children?: ReactNode;
  isDisabled?: boolean;
  onClick?: () => void;
}

export function SaveButton({ look, title, children, isDisabled = false, onClick }: SaveButtonProps) {
  // The second click of a double click on Save PDF is not meant for the button that has just come up under the pointer.
  const press = (event: MouseEvent) => {
    if (event.detail < 2) onClick?.();
  };
  return (
    <button type="button" className={`postr-glow-save-${look}`} style={wideButton} disabled={isDisabled} onClick={press}>
      <span style={wideButtonTitle}>{title}</span>
      {children}
    </button>
  );
}

/** In place of a button that prints the look, until the look's drawings are here. */
export const LoadingButton = () => <SaveButton look="main" title="Loading Glow up…" isDisabled />;
