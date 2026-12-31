import type { GameKind } from '../content/stage';
import { bonbon } from './bonbon';
import { boss } from './boss';
import { brouw } from './brouw';
import { door } from './door';
import { hap } from './hap';
import { kartRace } from './kart';
import { koor } from './koor';
import { lantaarn } from './lantaarn';
import { splash } from './splash';
import { sprong } from './sprong';
import { theater } from './theater';
import { trein } from './trein';
import { tweeling } from './tweeling';
import type { Game, GameApi } from './types';
import { wie } from './wie';

export const GAMES: Record<GameKind, (api: GameApi) => Game> = { splash, hap, kart: kartRace, door, boss, sprong, koor, bellen: (api) => hap(api, true), brouw, lantaarn, wie, trein, bonbon, theater, tweeling };
