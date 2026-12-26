/** What a title brings: a topic, and Quiet for a grave one. The titles are made up, one for each situation. */
import { describe, expect, it } from 'vitest';
import type { TopicId } from '@postr/shared';
import { isGraveTitle, topicFromTitle } from '../topicFromTitle';
import { GRAVE_WORDS, HARMLESS_PHRASES, MISLEADING_PHRASES, SUBJECTS } from '../topicWords';

const TITLES: readonly [situation: string, title: string, topic: TopicId][] = [
  ['a cat', 'What a cat hears at night', 'cats'],
  ['a dog', 'How a dog reads its owner', 'dogs'],
  ['a penguin', 'A penguin that counts its steps', 'penguins'],
  ['a cat and a dog', 'Cats and dogs under one roof', 'dogs'],
  ['animals without a drawing', 'A snail and a spider in one tree', 'any'],
  ['a subject without a drawing', 'Bacteria and yeast under a tree', 'any'],
  ['sleep', 'Sleep and memory in young adults', 'sleep'],
  ['a brain that is awake', 'What the hippocampus keeps', 'brain'],
  ['food', 'Which bread stays fresh for a week', 'food'],
  ['a drink', 'Coffee on the night shift', 'food'],
  ['a plant nobody eats', 'Moss on a north wall', 'plants'],
  ['space', 'A comet seen twice', 'space'],
  ['the ocean', 'Tides in a narrow bay', 'ocean'],
  ['genes', 'A gene for tall peas', 'genes'],
  ['weather', 'Snow in May', 'weather'],
  ['chemistry', 'A polymer that heals itself', 'chemistry'],
  ['physics', 'A quantum clock', 'physics'],
  ['health', 'Blood pressure at rest', 'health'],
  ['learning', 'Grammar games for adults', 'learning'],
  ['computers', 'An algorithm for small maps', 'computers'],

  ['a plural with s', 'What three moons have in common', 'space'],
  ['a plural with es', 'Shells on two beaches', 'ocean'],
  ['a plural with ies', 'Two galaxies on one path', 'space'],
  ['a plural with ys', 'What two kidneys do at night', 'health'],
  ['a word that starts like a listed one', 'Neuroimaging on a budget', 'brain'],
  ['listed words inside other words', 'A honeymoon and a fresh start', 'any'],
  ['a phrase with a hyphen', 'Machine-learning for beginners', 'computers'],
  ['a phrase with a dash', 'Machine – learning for beginners', 'computers'],
  ['a phrase with the hyphen that Word keeps in one line', 'Machine\u2011learning for beginners', 'computers'],
  ['a phrase that takes its words first', 'Solar cells that bend', 'physics'],
  ['a misleading phrase', 'The root cause of late trains', 'any'],
  ['a misleading phrase beside a subject', 'A bird’s-eye view of a comet', 'space'],
  ['a curly apostrophe', 'Titan’s lakes', 'space'],

  ['a title in capitals', 'WHAT A CAT HEARS AT NIGHT', 'cats'],
  ['a word in capitals: an abbreviation', 'A CAT scan of a clay jar', 'any'],
  ['the plural of an abbreviation', 'Old CATs and new ones', 'any'],
  ['an abbreviation of the lists', 'FAIR from the first day', 'learning'],
  ['an abbreviation with a small letter', 'Cryo-EM on a small budget', 'chemistry'],
  ['an everyday word with the same letters', 'A fair share of the work', 'any'],
  ['a part in capitals', 'SLEEP AND MEMORY: a study of first-year nurses', 'sleep'],
  ['an abbreviation beside such a part', 'NOTES AND LETTERS: a CAT scan of a clay jar', 'any'],
  ['an abbreviation and one word in capitals', 'A CAT SCANNER for clay jars', 'any'],
  ['a row of abbreviations', 'CT CAT PET scans of a clay jar', 'any'],
  ['a part in capitals without a long word', 'CAT SCANS OF OLD JARS: what we saw', 'any'],

  ['French with accents', 'Les courants de l’océan', 'ocean'],
  ['an accent stored as a mark of its own', 'Les courants de l’oce\u0301an', 'ocean'],
  ['Chinese', '猫的睡眠', 'any'],
  ['Arabic', 'نوم القطط', 'any'],
  ['an empty title', '', 'any'],

  ['one strong word against two hints', 'A laser for student training', 'physics'],
  ['one strong word against two hints of a subject listed earlier', 'Grammar on an island by the water', 'learning'],
  ['hints alone', 'Training for a new career', 'learning'],
  ['a word that comes back', 'Star after star after star: a village school and its teachers', 'learning'],
  ['two subjects with the same points', 'The moon and the brain', 'space'],
  ['two others with the same points', 'The brain and the heart', 'brain'],

  // Each of these holds a word that names another subject.
  ['a reaction time', 'Video games and reaction time', 'brain'],
  ['a reaction time in a flask', 'Reaction time and catalyst activity', 'chemistry'],
  ['a stress fracture', 'Stress fractures in distance runners', 'health'],
  ['a stress analysis', 'Stress analysis of a bicycle frame', 'physics'],
  ['an electric motor', 'Speed control of a small electric motor', 'physics'],
  ['a pump that runs on the sun', 'A solar-powered pump', 'physics'],
  ['a label with a star', 'Energy Star fridges at home', 'physics'],
  ['a decay named after a penguin', 'Penguin decays at a collider', 'physics'],
  ['a freezing point', 'Freezing-point depression of salt water', 'chemistry'],
  ['strength training', 'Strength training twice a week', 'health'],
  ['ice hockey', 'Helmets in youth ice hockey', 'health'],
  ['cold water for sore muscles', 'Cold water immersion after a marathon', 'health'],
  ['blood sugar', 'A short walk and blood sugar', 'health'],
  ['a wound that is rinsed', 'Saline irrigation of small wounds', 'health'],
  ['a watch named after a fruit', 'Heart rate on an Apple Watch', 'health'],
  ['sleepiness', 'Sleepiness in middle school', 'sleep'],
  ['a stream of data', 'Counting items in data streams', 'computers'],
  ['a memory that computes', 'In-memory computing with new chips', 'computers'],
  ['a nebula named after a cat', 'The Cat’s Eye Nebula in infrared light', 'space'],
  ['a plant named after a planet', 'Venus flytraps on a windowsill', 'plants'],
  ['a tree of species', 'How to draw a phylogenetic tree', 'genes'],
  ['an island of heat', 'Heat islands in three towns', 'weather'],
  ['clouds in the sky', 'What the clouds look like from above', 'weather'],
  ['a snake with the name of a language', 'Burmese pythons in the Everglades', 'any'],
  ['a tooth with the name of a dog', 'Impacted canines in teenagers', 'any'],
  ['a state with the name of an island', 'A survey of dentists in Rhode Island', 'any'],
  ['the mood on a campus', 'Campus climate and new arrivals', 'any'],
  ['who eats whom', 'Food webs in the far north', 'any'],
  ['where an idea comes from', 'The roots of populism', 'any'],
  ['dust from wood', 'Wood dust in small workshops', 'any'],
  ['a trade across the Atlantic', 'Ship records of the Atlantic slave trade', 'any'],
  ['building as a verb', 'Building trust between neighbors', 'any'],
];

const GRAVE_TITLES: readonly [situation: string, title: string, grave: boolean][] = [
  ['a grave illness', 'Living with cancer', true],
  ['violence', 'A map of old violence', true],
  ['a grave title in capitals', 'LIVING WITH CANCER', true],
  ['a phrase that only sounds grave', 'Cell death in yeast', false],
  ['such a phrase beside a grave word', 'Cell death in cancer', true],
  ['a grave abbreviation', 'Living with AIDS', true],
  ['an everyday word with the same letters', 'Hearing aids for young children', false],
  ['the same word in a title in capitals', 'HEARING AIDS AT CONCERTS', false],
  ['a grave part in capitals', 'BREAST CANCER SCREENING: what stops women in rural towns', true],

  ['a heart attack', 'Time to treatment after a heart attack', true],
  ['the plural of metastasis', 'Brain metastases after surgery', true],
  ['a transplantation', 'Bone marrow transplantation in young adults', true],
  ['epileptic seizures', 'Epileptic seizures at work', true],
  ['COVID19 without the hyphen', 'COVID19 and schools', true],
  ['Covid19 in small letters', 'Covid19 and schools', true],
  ['SARS-CoV-2 with other capitals and hyphens', 'Air filters and SARS-Cov2', true],
  ['posttraumatic in one word', 'Posttraumatic stress in firefighters', true],
  ['a suicide', 'Suicide in small towns', true],
  ['a drowning', 'Drownings at public beaches', true],
  ['victims', 'Burn victims and peer support', true],
  ['human trafficking', 'Human trafficking in the court system', true],
  ['the slave trade', 'Ship records of the Atlantic slave trade', true],
  ['enslaved people', 'Names of enslaved families', true],

  ['a robot called a slave', 'Master-slave control of two robots', false],
  ['drowning in work', 'Drowning in data: how small labs store files', false],
  ['a paralysis that passes', 'Sleep paralysis in first-year students', false],
  ['a freezing point', 'Freezing-point depression of salt water', false],
  ['a shot at a basket', 'Three-point shooting after practice', false],
  ['a war with a rope', 'The physics of tug-of-war', false],

  ['a cheerful title', 'What a cat hears at night', false],
  ['an empty title', '', false],
];

describe('topicFromTitle', () => {
  it.each(TITLES)('%s: "%s" gets %s', (_situation, title, topic) => {
    expect(topicFromTitle(title)).toBe(topic);
  });
});

describe('isGraveTitle', () => {
  it.each(GRAVE_TITLES)('%s: "%s" gives %s', (_situation, title, grave) => {
    expect(isGraveTitle(title)).toBe(grave);
  });
});

/** The words of a list as somebody would type them; a star becomes the rest of a word. */
const typed = (list: string): string[] => list.split(/[|\n]/).map((word) => word.trim().replace('*', 'x'));

describe('the word lists', () => {
  it('the subjects keep their order, which settles a tie', () => {
    const first = ['animals', 'space', 'ocean', 'plants', 'brain', 'genes', 'cells', 'history'];
    const second = ['weather', 'earth', 'chemistry', 'physics', 'health', 'learning', 'people', 'data'];
    expect(Object.keys(SUBJECTS)).toEqual([...first, ...second]);
  });

  it.each(Object.entries(SUBJECTS))('every word of %s leads to its drawings', (_name, subject) => {
    const drawings = [subject, ...(subject.narrower ?? [])].map(({ topic }) => topic);
    const words = [...typed(subject.strong), ...typed(subject.hints)];
    expect(words.filter((word) => !drawings.includes(topicFromTitle(word)))).toEqual([]);
  });

  it('no misleading phrase leads to a drawing', () => {
    expect(typed(MISLEADING_PHRASES).filter((phrase) => topicFromTitle(phrase) !== 'any')).toEqual([]);
  });

  it('every grave word gives Quiet, and no harmless phrase does', () => {
    expect(typed(GRAVE_WORDS).filter((word) => !isGraveTitle(word))).toEqual([]);
    expect(typed(HARMLESS_PHRASES).filter(isGraveTitle)).toEqual([]);
  });
});
