// Voyager story prop data (pure data): space set (Voyager, phone, thermos, Earth, signal) + NASA control room.
export type V3 = [number, number, number];
export type Board = {id: string; lines?: [string, number, string?][]; bg?: string; border?: string; inner?: string;
  p: V3; ry?: number; w: number; h: number; k: number; post?: number; roll?: number; glow?: boolean};
/** per-frame state of the animated parts (0..1 unless noted) */
export type Props = {
  boards: Board[]; space: boolean;
  phone: number; phoneDead: number; phoneFrost: number;          // phone visible / screen dead / frost
  thermos: number; blankets: [number, number, number];           // pop-ins
  rtg: number; heat: number;                                     // RTG glow, heat-flow arrows
  louver: number;                                                // 0 closed .. 1 open
  pipeHeat: number; crsHeater: number; crsFrost: number; crsBlink: number;
  rings: number; lever: number;                                  // signal rings visible, control-room lever 0 = ON (up) .. 1 = OFF (down)
};
export const noProps = (): Props => ({boards: [], space: false, phone: 0, phoneDead: 0, phoneFrost: 0, thermos: 0, blankets: [0, 0, 0], rtg: 0.6, heat: 0,
  louver: 0, pipeHeat: 0.6, crsHeater: 1, crsFrost: 0, crsBlink: 0, rings: 0, lever: 0});

// ---------- layout ----------
/** Voyager centre (dish faces +z = Earth); bus behind the dish */
export const S: V3 = [-80, 12, 0];
export const BUS_Z = -0.7, BUS_R = 0.9, BUS_D = 0.45, DISH_R = 1.85;
export const RTG_AT = [-2.0, -2.6, -3.2].map((x) => [S[0] + x, S[1] - 0.35, S[2] + BUS_Z]) as V3[];
export const CRS: V3 = [S[0] + 3.0, S[1] + 1.75, S[2] + BUS_Z];          // science-boom tip instrument (the 2019 heater test)
export const LOUVER: V3 = [S[0] + BUS_R * 0.97, S[1], S[2] + BUS_Z];     // louver panel on the +x bus face
export const TANK: V3 = [S[0], S[1] - 1.05, S[2] + BUS_Z];               // hydrazine tank under the bus
export const PHONE: V3 = [S[0] + 0.3, S[1] + 0.1, S[2] + 6.5];
export const THERMOS: V3 = [S[0] - 1.6, S[1] + 0.3, S[2] + BUS_Z - 1.6];
export const EARTH: V3 = [S[0] + 8, S[1] + 2.5, S[2] + 46];
/** control room */
export const R: V3 = [80, 0, 0];
export const LEVER: V3 = [R[0] + 2.3, 0, R[2] - 0.2];

type Box = [number, number, number, number, number, number, string];
export function solids(): Box[] {
  return [
    [S[0] - DISH_R, S[0] + DISH_R, S[1] - DISH_R, S[1] + DISH_R, S[2] - 0.15, S[2] + 0.5, 'dish'],
    [S[0] - BUS_R, S[0] + BUS_R, S[1] - BUS_R, S[1] + BUS_R, S[2] + BUS_Z - BUS_D / 2, S[2] + BUS_Z + BUS_D / 2, 'bus'],
    [TANK[0] - 0.4, TANK[0] + 0.4, TANK[1] - 0.4, TANK[1] + 0.4, TANK[2] - 0.4, TANK[2] + 0.4, 'tank'],
    [R[0] - 6.2, R[0] + 6.2, 0, 4.2, R[2] - 3.2, R[2] - 3.0, 'room back wall'], [R[0] - 6.2, R[0] - 6.0, 0, 4.2, R[2] - 3, R[2] + 7, 'room wall L'], [R[0] + 6.0, R[0] + 6.2, 0, 4.2, R[2] - 3, R[2] + 7, 'room wall R'],
    [R[0] - 4.0, R[0] + 4.0, 0, 0.8, R[2] - 2.2, R[2] - 1.4, 'consoles'], [LEVER[0] - 0.25, LEVER[0] + 0.25, 0, 1.0, LEVER[2] - 0.2, LEVER[2] + 0.2, 'lever panel'],
  ];
}
