/** What a drawing shows, in the words the panel uses for it. */
import type { TopicId, VariedPieceId } from '@postr/shared';
import { HEADING_RULES } from '../drawing/headingRules';
import { TOPICS } from '../topics';

/** The first drawing of each topic; the others bring their own names. */
const FIRST_SUBJECTS: Readonly<Record<TopicId, string>> = {
  cats: 'Sitting cat',
  ocean: 'Octopus',
  learning: 'Bookworm',
  space: 'Planet',
  health: 'Heart',
  physics: 'Magnet',
  computers: 'Old computer',
  brain: 'Brain',
  genes: 'Double helix',
  weather: 'Cloud',
  chemistry: 'Conical flask',
  penguins: 'King penguin',
  sleep: 'Sleeping brain',
  food: 'Mug',
  plants: 'Leafy pot',
  dogs: 'Sitting dog',
  any: 'Magnifying glass',
};

const NUMBERED: Readonly<Record<Exclude<VariedPieceId, 'drawing' | 'headingLines'>, string>> = {
  scenery: 'Scenery',
  headingIcons: 'Icon',
  bottomBorder: 'Border',
};

/** `place` is where it stands in its list. */
export function nameOfVersion(piece: VariedPieceId, topic: TopicId, place: number): string {
  if (piece === 'drawing') return place ? TOPICS[topic].more!.subjects[place - 1]!.name : FIRST_SUBJECTS[topic];
  if (piece === 'headingLines') return HEADING_RULES[place]!.name;
  return `${NUMBERED[piece]} ${place + 1}`;
}
