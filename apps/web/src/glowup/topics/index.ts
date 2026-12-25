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
import { ocean } from './ocean';
import { penguins } from './penguins';
import { physics } from './physics';
import { plants } from './plants';
import { sleep } from './sleep';
import { space } from './space';
import { weather } from './weather';

export const TOPICS: Readonly<Record<TopicId, Topic>> = {
  cats,
  ocean,
  learning,
  space,
  health,
  physics,
  computers,
  brain,
  genes,
  weather,
  chemistry,
  penguins,
  sleep,
  food,
  plants,
  dogs,
  any: anyTopic,
};
