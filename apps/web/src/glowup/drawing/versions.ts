/** Which of its drawings a topic shows. Version 0 is what the topic was first drawn with. */
import type { SwappablePieceId, VariedPieceId } from '@postr/shared';
import { HEADING_RULES } from './headingRules';
import type { Topic } from './types';

/** A scenery's version names two things: its last digit the recipe, the digits before it how the dice fell for hills and stars. */
export const RECIPES = 10;

/** How many drawings a topic has for a piece, its first one counted. The line under a heading has the same styles in every topic. */
export function versionsOf({ more }: Topic, piece: VariedPieceId): number {
  if (piece === 'headingLines') return HEADING_RULES.length;
  if (!more) return 1;
  const lists = { drawing: more.subjects, scenery: more.sceneries, headingIcons: more.headingIcons, bottomBorder: more.bottomBorders };
  return 1 + lists[piece].length;
}

/** The topic with one version in the place of its first drawings. A version this app does not know shows the first one. */
export function versionOf(topic: Topic, piece: SwappablePieceId, version = 0): Topic {
  const { more } = topic;
  if (!version || !more) return topic;
  if (piece === 'scenery') {
    return { ...topic, scenery: more.sceneries[(version % RECIPES) - 1] ?? topic.scenery, seed: `${topic.seed} ${version}` };
  }
  if (piece === 'drawing') {
    const { coat = topic.coat, standing, closeup } = more.subjects[version - 1] ?? topic;
    return { ...topic, coat, standing, closeup };
  }
  if (piece === 'headingIcons') return { ...topic, headingIcon: more.headingIcons[version - 1] ?? topic.headingIcon };
  return { ...topic, bottomBorder: more.bottomBorders[version - 1] ?? topic.bottomBorder };
}
