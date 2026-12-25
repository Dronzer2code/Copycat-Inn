import { createAudio } from '../audio/index.ts';
import { createWorldView } from '../render/index.ts';
import { createSignalHub } from '../signals/index.ts';
import { createSim } from '../sim/index.ts';
import { boot } from './boot.ts';

boot({ createSignalHub, createSim, createWorldView, createAudio });
