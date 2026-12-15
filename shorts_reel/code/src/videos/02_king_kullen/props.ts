// Story prop data (pure data, no three/React) shared by stage.ts (who/what is where), set.tsx (render) and solids.ts (checkers).
export type V3 = [number, number, number];
/** an in-world text board (plaque, sign, page, calendar). k = pop-in scale 0..1+ (spring), pivot = post foot / board centre */
export type Board = {id: string; lines?: [string, number, string?][]; cal?: number; bg?: string; border?: string; inner?: string;
  p: V3; ry?: number; w: number; h: number; k: number; post?: number; roll?: number; paper?: boolean};
export type Can = {p: V3; c: string; k: number};
export type Coin = {p: V3; k: number; spin: number};
export type Props = {boards: Board[]; cans: Can[]; coins: Coin[]; door: number; stock: boolean};
export const noProps = (): Props => ({boards: [], cans: [], coins: [], door: 0, stock: false});

// ---------- the King Kullen garage set (new, built in the kit style): Jamaica Ave, Queens ----------
export const GX = 100;                       // garage centre x; facade plane z = 0, street side = +z
export const G = {x0: GX - 5, x1: GX + 5, o0: GX - 2.8, o1: GX + 2.8, oh: 3.6, h: 5.6, d: 9,
  chain: [GX - 15, GX - 5] as [number, number], right: [GX + 5, GX + 15] as [number, number], walk: 4.6};
type Box = [number, number, number, number, number, number, string];
export function garageSolids(): Box[] {
  return [
    [G.chain[0], G.chain[1], 0, 6.5, -8, 0.12, 'chain store'], [G.right[0], G.right[1], 0, 6, -8, 0.12, 'tailor'],
    [G.x0, G.o0, 0, G.h, -G.d, 0.15, 'garage pier L'], [G.o1, G.x1, 0, G.h, -G.d, 0.15, 'garage pier R'],
    [G.o0, G.o1, G.oh, G.h, -0.15, 0.15, 'garage lintel'], [G.x0, G.x1, 0, G.h, -G.d - 0.2, -G.d, 'garage back'],
    [G.chain[0] + 0.3, G.chain[1] - 0.3, 2.4, 3.05, 0, 1.25, 'chain awning'],
  ];
}
// ---------- the workshop / office (kit grocery kit, x = 12) and the store interior: solids the kit itself does not list ----------
export function storeSolids(): Box[] {
  return [
    [-1.6, -1.1, 0, 2.1, -11.9, -2.2, 'aisle shelf L'], [1.1, 1.6, 0, 2.1, -11.9, -2.2, 'aisle shelf R'],
    [-3.25, -1.55, 0, 1.1, 1.2, 2.0, 'counter'], [-2.5, -1.9, 0, 0.6, -1.7, -1.1, 'can pyramid L'], [1.9, 2.5, 0, 0.6, -1.7, -1.1, 'can pyramid R'],
    [-4.1, -3.95, 0, 3.6, -14, 4, 'store wall L'], [3.95, 4.1, 0, 3.6, -14, 4, 'store wall R'], [-4, 4, 0, 3.6, -14.1, -13.9, 'store back wall'],
    [-4, -1.2, 0, 3.6, 3.95, 4.2, 'store front L'], [1.2, 4, 0, 3.6, 3.95, 4.2, 'store front R'],
    [9.9, 14.1, 0, 3.2, -1.6, -1.45, 'workshop back'], [9.85, 10.0, 0, 3.2, -1.5, 4, 'workshop wall L'], [14.0, 14.15, 0, 3.2, -1.5, 4, 'workshop wall R'],
    [10.2, 12.6, 0, 0.95, -1.5, -0.72, 'workbench'], [12.7, 13.9, 0, 1.75, -1.45, -0.88, 'workshop shelf'],
  ];
}
