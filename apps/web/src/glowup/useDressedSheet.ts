/** Keeps the look on the editor's sheet for as long as the poster wears one or the panel is open. */
import { useLayoutEffect } from 'react';
import type { RefObject } from 'react';
import { GLOW_UP_ENABLED } from '@/config/features';
import { forgetPoster, useGlowUpStore } from './glowUpStore';
import { useParts } from './loadParts';

export function useDressedSheet(workspace: RefObject<HTMLElement | null>, posterId: string | null, wearsLook: boolean): void {
  const isOpen = useGlowUpStore((state) => state.open);
  const { parts } = useParts(GLOW_UP_ENABLED && (wearsLook || isOpen));
  // Before the next effect: another poster forgets this one's look first and is dressed after that.
  useLayoutEffect(() => forgetPoster, [posterId]);
  useLayoutEffect(() => {
    const sheet = workspace.current?.querySelector<HTMLElement>('#poster-canvas');
    return parts && sheet ? parts.keepDressed(sheet) : undefined;
  }, [parts, workspace, posterId]);
}
