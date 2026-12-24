/** The account window over the save window, for a guest who wants to buy. */
import { useEffect, useRef } from 'react';
import { SecureWorkModal } from '@/poster/SecureWorkModal';

interface AccountFirstProps {
  /** The account is there. */
  onAccount: () => void;
  onClose: () => void;
}

export function AccountFirst({ onAccount, onClose }: AccountFirstProps) {
  const holder = useRef<HTMLDivElement>(null);
  // SecureWorkModal leaves the focus where it was, which is behind it.
  useEffect(() => {
    const before = document.activeElement;
    holder.current?.querySelector('button')?.focus();
    return () => {
      if (before instanceof HTMLElement) before.focus();
    };
  }, []);
  return (
    <div ref={holder}>
      <SecureWorkModal reason="glowup" onClose={onClose} onConverted={onAccount} />
    </div>
  );
}
