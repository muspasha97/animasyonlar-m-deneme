import {Config} from '@remotion/cli/config';

// No GPU anywhere: WebGL runs on the CPU through SwiftShader (also the only option on GitHub's runners).
Config.setChromiumOpenGlRenderer('swiftshader');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setOverwriteOutput(true);
