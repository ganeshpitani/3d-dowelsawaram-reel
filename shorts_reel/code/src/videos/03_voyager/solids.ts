// Voyager solids for the checkers (spacecraft parts the camera must not enter + control-room walls / furniture).
import {solids} from './props';
type Box = [number, number, number, number, number, number, string];
export const SOLIDS: Box[] = solids();
export const LOGIC_SOLIDS: Box[] = SOLIDS.filter((b) => b[2] < 1.0);
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
