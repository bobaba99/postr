/** Puts looks on the open poster. Each call is one step of the editor's undo history; `null` is Original. */
import { useMemo } from 'react';
import type { PieceId, PosterLook } from '@postr/shared';
import { usePosterStore } from '@/stores/posterStore';
import { titleOf } from './dress';
import { useGlowUpStore } from './glowUpStore';
import { PIECE_IDS, newLook, readLook } from './look';
import { followTitle, toRemember } from './lookChanges';
import { samePicture, showsPiece } from './lookDetails';
import { isGraveTitle, topicFromTitle } from './topicFromTitle';
import { TOPICS } from './topics';

/** The look the open poster wears, with its topic as of now; null for a plain poster. */
export function wornLook(): PosterLook | null {
  const look = readLook(usePosterStore.getState().doc?.look);
  return look && followTitle(look, useGlowUpStore.getState().titleTopic);
}

export function useWornLook(): PosterLook | null {
  const saved = usePosterStore((state) => state.doc?.look);
  const titleTopic = useGlowUpStore((state) => state.titleTopic);
  return useMemo(() => {
    const look = readLook(saved);
    return look && followTitle(look, titleTopic);
  }, [saved, titleTopic]);
}

/** A look the poster wears already adds no undo step. `historyKey` joins quick changes of one kind into one step. */
export function wear(next: PosterLook | null, historyKey: string | null = null): void {
  const { doc, patchDoc } = usePosterStore.getState();
  const now = wornLook();
  if (!doc || JSON.stringify(next) === JSON.stringify(now)) return;
  if (!next && now) useGlowUpStore.setState({ remembered: toRemember(now), selected: null });
  const arriving = next ? PIECE_IDS.filter((piece) => showsPiece(next, piece) && !(now && isThere(now, next, piece))) : [];
  if (arriving.length) useGlowUpStore.setState({ entrance: { pieces: arriving, isWhole: !now } });
  patchDoc({ look: next ?? undefined }, historyKey);
}

/** The poster shows this piece already, drawn from the same place in its list. The drawings of another topic come without an entrance. */
const isThere = (now: PosterLook, next: PosterLook, piece: PieceId): boolean =>
  showsPiece(now, piece) && versionIn(now, piece) === versionIn(next, piece);

const versionIn = ({ versions }: PosterLook, piece: PieceId): number => (versions as Partial<Record<PieceId, number>>)[piece] ?? 0;

/** For a new color: one that gives the picture on the poster already is no change. */
export function recolor(next: PosterLook, historyKey: string | null = null): void {
  if (!samePicture(next, wornLook(), TOPICS)) wear(next, historyKey);
}

/** What a plain poster wears first: the look it had before Original, or Day in the topic of its title. */
export function firstLook(): PosterLook {
  const title = titleOf(usePosterStore.getState().doc);
  const titleTopic = topicFromTitle(title);
  const { remembered } = useGlowUpStore.getState();
  if (remembered) return followTitle(remembered, titleTopic);
  return newLook(isGraveTitle(title) ? 'quiet' : 'day', titleTopic);
}
