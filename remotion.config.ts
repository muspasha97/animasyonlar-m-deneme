import {Config} from '@remotion/cli/config';

// No GPU anywhere: WebGL runs on the CPU through ANGLE + SwiftShader (swangle) (also the only option on GitHub's runners).
Config.setChromiumOpenGlRenderer('swangle');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setOverwriteOutput(true);
