import type React from 'react';

// Every film folder (src/films/<slug>/index.ts) exports one FilmDef.
// Composition ids are "<slug>" for the whole film and "<slug>-<part>" for parts/tests.
export type CompDef = {
  id: string;
  component: React.FC;
  seconds: number;
  width?: number;
  height?: number;
};

export type FilmDef = {
  slug: string;
  fps: number;
  width: number;
  height: number;
  compositions: CompDef[];
};
