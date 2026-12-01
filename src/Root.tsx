import React from 'react';
import {Composition} from 'remotion';
import {FILMS} from './films/registry';

export const RemotionRoot: React.FC = () => (
  <>
    {FILMS.flatMap((f) =>
      f.compositions.map((c) => (
        <Composition
          key={c.id}
          id={c.id}
          component={c.component}
          durationInFrames={Math.round(c.seconds * f.fps)}
          fps={f.fps}
          width={c.width ?? f.width}
          height={c.height ?? f.height}
        />
      )),
    )}
  </>
);
