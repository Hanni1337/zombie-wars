// Was eine Ware aus Laden, Kiste oder Tor bewirkt, hängt von der Startwaffe ab.
import type { Ware } from '../config/loot.ts';
import { rootOf } from '../game/evolutions.ts';
import { game } from './app.ts';

export const effectOf = (w: Ware): string => w.with?.[rootOf(game.arms[0]!.id)] ?? w.effect;
