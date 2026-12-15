// 05_cotton_full prop data (pure data). Four sets, only the active one is drawn:
//   ROOM     Godavari village house pooja room (x = 60)           - hook, why, dora, meal
//   WORLD    Godavari delta: river, anicut site, fields, village  - famine .. ricebowl
//   KALLANAI Kaveri river with the Grand Anicut (x = -100)        - kallanai
//   MUSEUM   Sir Arthur Cotton Museum hall (x = 110)              - museum
export type V3 = [number, number, number];
export type Board = {id: string; lines?: [string, number, string?][]; bg?: string; border?: string; inner?: string;
  p: V3; ry?: number; w: number; h: number; k: number; post?: number; roll?: number; glow?: boolean};
export type SetName = 'room' | 'world' | 'kallanai' | 'museum';
export type Props = {
  set: SetName; boards: Board[]; cx?: Record<string, {hold?: string; y?: number; tears?: boolean; sweat?: boolean; walk?: boolean}>;
  // room
  shrine: number; deity: number; photo: number; garland: number; kalash: number; rangoli: number;
  diyas: [number, number, number]; halo: number; photoGlow: number; cool: number; shake: number; open: boolean; meal: number;
  // world
  green: number;      // 0 dry cracked fields .. 1 green paddy
  water: number;      // river water level 0 (sand bed) .. 1 full
  flow: number;       // flow arrows / foam speed visible 0..1
  sea: number;        // water running to the sea highlight 0..1
  anicut: number;     // weir built 0..1 (segments)
  foam: number;       // water pouring over the finished weir 0..1
  canal: number;      // canal water length 0..1
  site: number;       // construction site props (stones, lime, ramps) 0..1
  dead: number;       // famine props (dead tree, empty pots, crows) 0..1
  bowl: number;       // giant rice bowl 0..1
  horse: null | {p: V3; ry: number; walk: number};
  // museum
  model: number; tools: number;
  // kallanai
  kflow: number;
};
export const noProps = (): Props => ({set: 'room', boards: [], shrine: 1, deity: 1, photo: 1, garland: 1, kalash: 1, rangoli: 1, diyas: [1, 1, 1], halo: 1,
  photoGlow: 0, cool: 0, shake: 0, open: false, meal: 0, green: 0, water: 1, flow: 0, sea: 0, anicut: 0, foam: 0, canal: 0, site: 0, dead: 0, bowl: 0,
  horse: null, model: 0, tools: 0, kflow: 1});

// ---------- ROOM (x = 60) ----------
export const R: V3 = [60, 0, 0];
export const ROOM = {x0: -4.5, x1: 4.5, z0: -3.0, z1: 5.0, h: 3.3};
export const SHRINE: V3 = [R[0] + 0.9, 0, R[2] - 2.65];
export const DEITY: V3 = [SHRINE[0] - 0.42, 1.78, SHRINE[2] - 0.2];
export const PHOTO: V3 = [SHRINE[0] + 0.42, 1.78, SHRINE[2] - 0.2];
export const DIYAS: V3[] = [-0.62, 0, 0.62].map((dx) => [SHRINE[0] + dx, 1.1, SHRINE[2] + 0.2]);
export const AMMA: V3 = [R[0] - 0.55, 0, R[2] - 1.55];
export const FARMER0: V3 = [R[0] + 4.1, 0, R[2] + 1.1];
export const FARMER1: V3 = [R[0] + 2.9, 0, R[2] - 0.4];
export const MEAL: V3 = [R[0] - 0.2, 0, R[2] - 0.1];          // family meal on banana leaves, front of the room

// ---------- WORLD (Godavari delta, origin). River runs along x (flows +x to the sea), fields in front (+z) ----------
export const RIVER = {z0: -1.0, z1: 5.0, y: -0.28};
export const BANK_Z = 6.6;                                     // bank path between the river and the fields
export const FIELDS = {x0: -22, x1: 22, z0: 8.5, z1: 24};
export const ANICUT_X = -8;
export const SEA_X = 46;
export const BOWL: V3 = [2, 0, 12];

// ---------- KALLANAI (x = -100) ----------
export const KA: V3 = [-100, 0, 0];
// ---------- MUSEUM (x = 110) ----------
export const MU: V3 = [110, 0, 0];
export const MODEL: V3 = [MU[0], 0.95, MU[2] - 0.4];
export const CASE: V3 = [MU[0] - 2.4, 0, MU[2] - 1.6];
export const PORTRAIT: V3 = [MU[0] + 1.2, 2.0, MU[2] - 2.9];

type Box = [number, number, number, number, number, number, string];
export function solids(): Box[] {
  const x = R[0], z = R[2];
  return [
    [x - 4.6, x + 4.6, 0, ROOM.h, z - 3.2, z - 3.0, 'back wall'],
    [x - 4.7, x - 4.5, 0, ROOM.h, z - 3.0, z + 5.0, 'left wall'],
    [SHRINE[0] - 1.0, SHRINE[0] + 1.0, 0, 1.15, SHRINE[2] - 0.35, SHRINE[2] + 0.35, 'shrine'],
    [MU[0] - 5.2, MU[0] + 5.2, 0, 3.6, MU[2] - 3.2, MU[2] - 3.0, 'museum back wall'],
    [MODEL[0] - 1.1, MODEL[0] + 1.1, 0, 0.9, MODEL[2] - 0.6, MODEL[2] + 0.6, 'model table'],
  ];
}
