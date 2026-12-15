// King Kullen solids for the checkers: downtown block + grocery interior / workshop + the new garage block.
import {townSolids} from '../../engine/kits/downtown/townData';
import {storeSolids, garageSolids} from './props';
type Box = [number, number, number, number, number, number, string];
export const SOLIDS: Box[] = [...townSolids(), ...storeSolids(), ...garageSolids()];
export const LOGIC_SOLIDS: Box[] = SOLIDS.filter((b) => b[2] < 1.0 && !b[6].startsWith('far car'));
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
