import {FilmDef} from '../../engine/film';
import {RenderTest} from './RenderTest';

export const film: FilmDef = {
  slug: 'kabustan-sabaha',
  fps: 24,
  width: 1920,
  height: 1080,
  compositions: [{id: 'kabustan-sabaha-test', component: RenderTest, seconds: 3}],
};
