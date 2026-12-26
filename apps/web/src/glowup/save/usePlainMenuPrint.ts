/**
 * The browser's own File > Print goes past Save PDF and prints the page as it
 * stands. A poster that nobody has paid for is printed plain there too.
 */
import { useEffect } from 'react';
import { flushSync } from 'react-dom';
import { useGlowUpStore } from '../glowUpStore';

export function usePlainMenuPrint(isPaid: boolean): void {
  useEffect(() => {
    if (isPaid) return undefined;
    const show = (plain: boolean) => useGlowUpStore.setState({ plain });
    // At once: the browser takes the page as it is right after this event.
    const undress = () => flushSync(() => show(true));
    const dressAgain = () => show(false);
    window.addEventListener('beforeprint', undress);
    window.addEventListener('afterprint', dressAgain);
    return () => {
      window.removeEventListener('beforeprint', undress);
      window.removeEventListener('afterprint', dressAgain);
      dressAgain();
    };
  }, [isPaid]);
}
