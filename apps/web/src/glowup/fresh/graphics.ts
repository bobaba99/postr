/** "New graphics": other drawings of the same topic for every piece on the poster. Colors, places and sizes stay. */
import type { PosterLook, TopicId, VariedPieceId } from '@postr/shared';
import type { DrawnLook } from '../drawing/lookLayer';
import type { Topic } from '../drawing/types';
import { RECIPES, versionsOf } from '../drawing/versions';
import { VARIED_PIECES } from '../look';
import { pickVersion } from '../lookChanges';
import { showsPiece } from '../lookDetails';

/** A number from 0 up to 1, as Math.random gives it. */
export type Dice = () => number;

type Topics = Readonly<Record<TopicId, Topic>>;

interface Workshop {
  topics: Topics;
  dice: Dice;
  /** Whether the title leaves room for the drawing of a look. Subjects differ in width. */
  hasRoom(look: PosterLook): boolean;
}

/**
 * The pieces that somebody would see change: switched on, and with a place on this poster, as headings in a box have
 * no line under them. A drawing without a place is tried too, because a narrower subject may find one.
 */
export const piecesToVary = (look: PosterLook, drawn: DrawnLook | null): readonly VariedPieceId[] =>
  VARIED_PIECES.filter((piece) => showsPiece(look, piece) && (piece === 'drawing' || !drawn || drawn.pieces[piece] !== undefined));

/** The topic a piece is drawn from. */
export const topicOfPiece = (look: PosterLook, piece: VariedPieceId): TopicId =>
  (piece === 'headingLines' ? undefined : look.swaps[piece]) ?? look.topic;

/** Another drawing for each of the `pieces`; the subject first, because the scenery has to go with it. */
export const freshGraphics = (look: PosterLook, pieces: readonly VariedPieceId[], workshop: Workshop): PosterLook =>
  [...pieces]
    .sort((a, b) => Number(b === 'drawing') - Number(a === 'drawing'))
    .reduce((changed, piece) => withAnother(changed, piece, workshop), look);

function withAnother(look: PosterLook, piece: VariedPieceId, workshop: Workshop): PosterLook {
  const { topics, dice } = workshop;
  const count = versionsOf(topics[topicOfPiece(look, piece)], piece);
  const saved = look.versions[piece] ?? 0;
  const place = piece === 'scenery' ? saved % RECIPES : saved;
  const now = place < count ? place : 0; // an unknown one shows the first
  if (piece === 'drawing') return withNextDrawing(look, now, count, workshop);
  if (piece === 'scenery') return withOtherScenery(look, now, count, workshop);
  return pickVersion(look, piece, another(now, count, dice));
}

/** The next subject that fits, so that each one comes by before the first returns. */
function withNextDrawing(look: PosterLook, now: number, count: number, { hasRoom }: Workshop): PosterLook {
  const others = Array.from({ length: count - 1 }, (_, step) => pickVersion(look, 'drawing', (now + step + 1) % count));
  return others.find(hasRoom) ?? look;
}

/** Other hills each time, with other things on them, and none that the drawing shows already. */
function withOtherScenery(look: PosterLook, now: number, count: number, { topics, dice }: Workshop): PosterLook {
  const suitable = Array.from({ length: count }, (_, place) => place).filter((place) => !isDouble(look, place, topics));
  const others = suitable.filter((place) => place !== now);
  return pickVersion(look, 'scenery', throwOf(dice) * RECIPES + pick(others.length ? others : suitable, dice));
}

function isDouble(look: PosterLook, scenery: number, topics: Topics): boolean {
  const topic = topicOfPiece(look, 'drawing');
  if (!showsPiece(look, 'drawing') || topic !== topicOfPiece(look, 'scenery')) return false;
  const { drawing = 0 } = look.versions;
  return (topics[topic].more?.doubles ?? []).some((pair) => pair[0] === drawing && pair[1] === scenery);
}

const pick = (places: readonly number[], dice: Dice): number => places[Math.floor(dice() * places.length)]!;

/** Any place in a list of `count` but the one it has now. */
const another = (now: number, count: number, dice: Dice): number =>
  count > 1 ? (now + 1 + Math.floor(dice() * (count - 1))) % count : 0;

/** How the dice fall for hills and stars: 1 to 999. */
export const throwOf = (dice: Dice): number => 1 + Math.floor(dice() * 999);
