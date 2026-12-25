/** All topics of Glow up, by id. Loaded only when a poster has a look or the panel is open: the drawings are large. */
import type { TopicId } from '@postr/shared';
import type { Topic } from '../drawing/types';
import { any as anyTopic } from './any';
import { brain } from './brain';
import { cats } from './cats';
import { chemistry } from './chemistry';
import { computers } from './computers';
import { dogs } from './dogs';
import { food } from './food';
import { genes } from './genes';
import { health } from './health';
import { learning } from './learning';
import { anyMore } from './more/any';
import { brainMore } from './more/brain';
import { catsMore } from './more/cats';
import { chemistryMore } from './more/chemistry';
import { computersMore } from './more/computers';
import { dogsMore } from './more/dogs';
import { foodMore } from './more/food';
import { genesMore } from './more/genes';
import { healthMore } from './more/health';
import { learningMore } from './more/learning';
import { oceanMore } from './more/ocean';
import { penguinsMore } from './more/penguins';
import { physicsMore } from './more/physics';
import { plantsMore } from './more/plants';
import { sleepMore } from './more/sleep';
import { spaceMore } from './more/space';
import { weatherMore } from './more/weather';
import { ocean } from './ocean';
import { penguins } from './penguins';
import { physics } from './physics';
import { plants } from './plants';
import { sleep } from './sleep';
import { space } from './space';
import { weather } from './weather';

export const TOPICS: Readonly<Record<TopicId, Topic>> = {
  cats: { ...cats, more: catsMore },
  ocean: { ...ocean, more: oceanMore },
  learning: { ...learning, more: learningMore },
  space: { ...space, more: spaceMore },
  health: { ...health, more: healthMore },
  physics: { ...physics, more: physicsMore },
  computers: { ...computers, more: computersMore },
  brain: { ...brain, more: brainMore },
  genes: { ...genes, more: genesMore },
  weather: { ...weather, more: weatherMore },
  chemistry: { ...chemistry, more: chemistryMore },
  penguins: { ...penguins, more: penguinsMore },
  sleep: { ...sleep, more: sleepMore },
  food: { ...food, more: foodMore },
  plants: { ...plants, more: plantsMore },
  dogs: { ...dogs, more: dogsMore },
  any: { ...anyTopic, more: anyMore },
};
