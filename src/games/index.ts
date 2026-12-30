import type { GameKind } from '../content/world1';
import { boss } from './boss';
import { door } from './door';
import { hap } from './hap';
import { kartRace } from './kart';
import { splash } from './splash';
import type { Game, GameApi } from './types';

export const GAMES: Record<GameKind, (api: GameApi) => Game> = { splash, hap, kart: kartRace, door, boss };
