// 04_cotton prop data (pure data): a Godavari village house pooja room + doorway to the courtyard.
export type V3 = [number, number, number];
export type Board = {id: string; lines?: [string, number, string?][]; bg?: string; border?: string; inner?: string;
  p: V3; ry?: number; w: number; h: number; k: number; post?: number; roll?: number; glow?: boolean};
/** per-frame state of the animated parts (0..1 pop-ins unless noted) */
export type Props = {
  boards: Board[];
  shrine: number; deity: number; photo: number; garland: number; kalash: number; rangoli: number;
  diyas: [number, number, number];   // flame lit 0..1
  halo: number;                      // deity frame glow
  photoGlow: number;                 // Cotton photo glow
  cool: number;                      // 0 warm lamp light .. 1 cool twist light
  shake: number;                     // garland/bell sway impulse
  open: boolean;                     // cutaway: hide ceiling + camera-side wall for the wide 45-deg shot
};
export const noProps = (): Props => ({boards: [], shrine: 1, deity: 1, photo: 1, garland: 1, kalash: 1, rangoli: 1, diyas: [0, 0, 0], halo: 0, photoGlow: 0, cool: 0, shake: 0, open: false});

// ---------- layout (room far from the kit's grocery lamps) ----------
export const R: V3 = [60, 0, 0];
export const ROOM = {x0: -4.5, x1: 4.5, z0: -3.0, z1: 5.0, h: 3.3};
/** shrine centre on the back wall (world) */
export const SHRINE: V3 = [R[0] + 0.9, 0, R[2] - 2.65];
export const DEITY: V3 = [SHRINE[0] - 0.42, 1.78, SHRINE[2] - 0.2];
export const PHOTO: V3 = [SHRINE[0] + 0.42, 1.78, SHRINE[2] - 0.2];
export const DIYAS: V3[] = [-0.62, 0, 0.62].map((dx) => [SHRINE[0] + dx, 1.1, SHRINE[2] + 0.2]);
export const AMMA: V3 = [R[0] - 0.55, 0, R[2] - 1.55];
export const DOOR: V3 = [R[0] + 4.4, 0, R[2] + 1.1];
export const FARMER0: V3 = [R[0] + 4.1, 0, R[2] + 1.1];
export const FARMER1: V3 = [R[0] + 2.9, 0, R[2] - 0.4];

type Box = [number, number, number, number, number, number, string];
export function solids(): Box[] {
  const x = R[0], z = R[2];
  return [
    [x - 4.6, x + 4.6, 0, ROOM.h, z - 3.2, z - 3.0, 'back wall'],
    [x - 4.7, x - 4.5, 0, ROOM.h, z - 3.0, z + 5.0, 'left wall'],
    [x + 4.5, x + 4.7, 0, ROOM.h, z - 3.0, z + 0.45, 'right wall A'],
    [SHRINE[0] - 1.0, SHRINE[0] + 1.0, 0, 1.15, SHRINE[2] - 0.35, SHRINE[2] + 0.35, 'shrine'],
  ];
}
