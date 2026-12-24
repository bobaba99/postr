/** A button of the Glow up panel: a real one, without the browser's look and without the app's own hover and press. */
import type { ComponentProps } from 'react';

interface PanelButtonProps extends ComponentProps<'button'> {
  /** For rows and switches, which stay in place under a press. */
  still?: boolean;
}

export function PanelButton({ still = false, className = '', ...rest }: PanelButtonProps) {
  const feel = still ? '' : 'postr-glow-press';
  return <button type="button" data-no-anim="" className={`postr-glow-button ${feel} ${className}`} {...rest} />;
}
