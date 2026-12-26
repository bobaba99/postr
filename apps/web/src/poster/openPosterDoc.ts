/**
 * For a change that had to wait: for the server, a file or a picture.
 *
 * Meanwhile the user can open another poster, or go on with this one. So the
 * answer goes to the poster it was asked for, as that poster is by the time
 * the answer is there (docs/bugs/2026-12-24-restored-version-lands-on-another-poster.md).
 */
import type { PosterDoc } from '@postr/shared';
import { usePosterStore } from '@/stores/posterStore';

/** What poster `posterId` holds right now; null when another poster, or none, is open. */
export function openPosterDoc(posterId: string | null | undefined): PosterDoc | null {
  const open = usePosterStore.getState();
  return open.posterId !== null && open.posterId === posterId ? open.doc : null;
}
