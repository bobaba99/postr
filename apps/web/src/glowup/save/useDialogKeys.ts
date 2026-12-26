/** Keeps keys and focus inside the save window while it is open, by the rules of components/ConfirmModal.tsx. */
import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { focusDialogInView, inView, openDialogs, trapTab } from '@/components/ConfirmModal';

/** Save and bookmark. The editor keeps the browser's own windows for them away, and while this one is open it hears no key. */
const BROWSER_KEYS = ['s', 'd'];
const isMac = () => /Mac|iPhone|iPad|iPod/.test(navigator.platform);

interface Dialog {
  content: () => HTMLElement | null;
  /** What takes the focus when the dialog opens, and when the focus got lost. */
  first: () => HTMLElement | null;
}

/** `shell` holds the window, and the account window while that is open over it. */
export function useDialogKeys(shell: RefObject<HTMLElement | null>, isOpen: boolean, onEscape: () => void): void {
  const escape = useRef(onEscape);
  escape.current = onEscape;

  useEffect(() => {
    if (!isOpen) return undefined;
    const before = document.activeElement;
    const dialog = topDialogIn(shell);
    if (isInView(dialog)) dialog.first()?.focus();
    openDialogs.add(dialog);

    // On the window and before everybody else: the editor's shortcuts, and Preview, which closes on Escape too.
    const onKey = (event: KeyboardEvent) => {
      if (isInView(dialog)) handleKey(event, dialog, escape.current);
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      openDialogs.delete(dialog);
      if (before instanceof HTMLElement && before.isConnected && before !== document.body) before.focus();
      focusDialogInView();
    };
  }, [shell, isOpen]);
}

function topDialogIn(shell: RefObject<HTMLElement | null>): Dialog {
  const content = () => [...(shell.current?.querySelectorAll<HTMLElement>('[aria-modal="true"]') ?? [])].at(-1) ?? null;
  const first = () => content()?.querySelector<HTMLElement>('button:not([disabled]), input:not([disabled])') ?? null;
  return { content, first };
}

function isInView({ content }: Dialog): boolean {
  const element = content();
  return element !== null && inView(element);
}

function handleKey(event: KeyboardEvent, { content, first }: Dialog, onEscape: () => void): void {
  const dialog = content();
  if (!dialog) return;
  event.stopImmediatePropagation();
  const isCommand = isMac() ? event.metaKey : event.ctrlKey;
  if (isCommand && BROWSER_KEYS.includes(event.key.toLowerCase())) event.preventDefault();
  if (event.key === 'Escape') {
    event.preventDefault();
    onEscape();
  } else if ((event.key === 'Enter' || event.key === ' ') && event.repeat) {
    // The key that opened the window, still held down, would press Close.
    event.preventDefault();
  } else if (event.key === 'Tab') {
    // trapTab knows buttons and tick boxes. The one link stands between them, so the browser's own Tab leads on from it.
    if (!(document.activeElement instanceof HTMLAnchorElement)) trapTab(event, dialog, first);
  } else if (!(event.target instanceof Node) || !dialog.contains(event.target)) {
    event.preventDefault();
    first()?.focus();
  }
}
