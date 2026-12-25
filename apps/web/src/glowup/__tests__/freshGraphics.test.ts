/** Which drawing "New graphics" takes next, for topics with many drawings and with one. */
import { describe, expect, it } from 'vitest';
import type { PieceId, PosterLook, TopicId } from '@postr/shared';
import { RECIPES, versionsOf } from '../drawing/versions';
import { TOPIC_IDS, VARIED_PIECES, newLook } from '../look';
import { freshGraphics, topicOfPiece } from '../fresh/graphics';
import { TOPICS } from '../topics';

const { more: _more, ...onlyOne } = TOPICS.ocean;
/** The ocean as it was before it had more than one drawing of each kind. */
const topics = { ...TOPICS, ocean: onlyOne };
const workshop = { topics, dice: () => 0.5, hasRoom: () => true };

describe('new graphics', () => {
  it('for a piece from a topic with one drawing keep that drawing', () => {
    const look = { ...newLook('day', 'cats'), swaps: { drawing: 'ocean', bottomBorder: 'ocean' } as const };
    const { versions } = freshGraphics(look, ['drawing', 'headingIcons', 'bottomBorder'], workshop);
    expect(versions.drawing).toBeUndefined();
    expect(versions.bottomBorder).toBeUndefined();
    expect(versions.headingIcons, 'this one is still the cats’').toBeGreaterThan(0);
  });

  it('for a topic with one drawing of each kind still bring other hills and heading lines', () => {
    const { versions } = freshGraphics(newLook('day', 'ocean'), VARIED_PIECES, workshop);
    expect(Object.keys(versions).sort()).toEqual(['headingLines', 'scenery']);
  });

  it('start at the first drawing after a place that the list does not have', () => {
    const look = { ...newLook('day', 'cats'), versions: { drawing: 77 } };
    expect(freshGraphics(look, ['drawing'], workshop).versions.drawing).toBe(1);
  });

  it('leave the drawing as it is where no other one fits', () => {
    const look = { ...newLook('day', 'cats'), versions: { drawing: 1 } };
    expect(freshGraphics(look, ['drawing'], { ...workshop, hasRoom: () => false })).toEqual(look);
  });
});

describe('a subject and a scenery that show one thing twice', () => {
  const doublesOf = (id: TopicId) => TOPICS[id].more?.doubles ?? [];
  /** The places of the subject and the scenery after each of `count` clicks. */
  function pairs(start: PosterLook, count: number): [number, number][] {
    let seed = 11;
    const dice = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
    let look = start;
    return Array.from({ length: count }, () => {
      look = freshGraphics(look, VARIED_PIECES, { topics: TOPICS, dice, hasRoom: () => true });
      return [look.versions.drawing ?? 0, (look.versions.scenery ?? 0) % RECIPES];
    });
  }
  const asText = (list: readonly (readonly [number, number])[]) => list.map((pair) => pair.join(' in '));

  it('stay apart, while every subject and every scenery still comes by', () => {
    for (const id of TOPIC_IDS) {
      const seen = pairs(newLook('day', id), 150);
      for (const double of asText(doublesOf(id))) expect(asText(seen), `${id}: ${double}`).not.toContain(double);
      expect(new Set(seen.map(([subject]) => subject)).size, id).toBe(versionsOf(TOPICS[id], 'drawing'));
      expect(new Set(seen.map(([, scenery]) => scenery)).size, id).toBe(versionsOf(TOPICS[id], 'scenery'));
    }
  });

  it('are pairs that exist, and leave each subject a scenery', () => {
    for (const id of TOPIC_IDS) {
      const [subjects, sceneries] = [versionsOf(TOPICS[id], 'drawing'), versionsOf(TOPICS[id], 'scenery')];
      for (const [subject, scenery] of doublesOf(id)) {
        expect(subject, id).toBeLessThan(subjects);
        expect(scenery, id).toBeLessThan(sceneries);
        expect(doublesOf(id).filter(([other]) => other === subject).length, id).toBeLessThan(sceneries);
      }
    }
  });

  it('may meet when only one of them is on the poster, or comes from another topic', () => {
    const noDrawing = { ...newLook('day', 'sleep'), versions: { drawing: 1 }, off: ['drawing'] as PieceId[] };
    let look: PosterLook = noDrawing;
    const seen = new Set<number>();
    for (let i = 0; i < 20; i += 1) {
      look = freshGraphics(look, ['scenery'], { topics: TOPICS, dice: () => ((i * 7) % 10) / 10, hasRoom: () => true });
      seen.add((look.versions.scenery ?? 0) % RECIPES);
    }
    expect([...seen].sort()).toEqual([0, 1, 2]);
    const swapped = { ...newLook('day', 'cats'), swaps: { drawing: 'sleep' } as const };
    expect(new Set(asText(pairs(swapped, 150))).size).toBe(versionsOf(TOPICS.sleep, 'drawing') * versionsOf(TOPICS.cats, 'scenery'));
  });
});

it('a heading line belongs to the topic of the look, as it has no topic of its own', () => {
  const look = { ...newLook('day', 'cats'), swaps: { headingIcons: 'space' } as const };
  expect(topicOfPiece(look, 'headingLines')).toBe('cats');
  expect(topicOfPiece(look, 'headingIcons')).toBe('space');
});
