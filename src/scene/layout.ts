/**
 * One furniture schedule, used by both the 3D model and the drawn-plan fallback.
 * x, z: centre in metres. r: degrees; at 0 the piece faces +z (down the plan).
 * w runs along the piece's own width, d along its depth.
 */
export type Kind =
  | 'sofa' | 'armchair' | 'coffee' | 'side' | 'console' | 'media' | 'feature'
  | 'dining' | 'chair' | 'sideboard' | 'bed' | 'night' | 'wardrobe' | 'closet'
  | 'desk' | 'bookcase' | 'bench' | 'pouf' | 'rug' | 'lamp' | 'plant' | 'wc'
  | 'vanity' | 'tub' | 'terraceChair' | 'terraceTable' | 'planter' | 'pendant'
  | 'art' | 'mirror' | 'towels' | 'kitchen' | 'lift' | 'stairs';

export interface Item { k: Kind; x: number; z: number; w: number; d: number; r: number; v: number }

const i = (k: Kind, x: number, z: number, w: number, d: number, r = 0, v = 0): Item => ({ k, x, z, w, d, r, v });

export const LAYOUT: Item[] = [
  // Bedroom one
  i('rug', 1.8, 2.0, 2.7, 1.9, 0, 1),
  i('bed', 1.75, 2.25, 1.6, 2.08, 180, 1),
  i('night', 0.62, 3.05, 0.46, 0.4, 180),
  i('night', 2.88, 3.05, 0.46, 0.4, 180),
  i('desk', 3.3, 0.4, 1.2, 0.52, 0),
  i('chair', 3.3, 0.88, 0.46, 0.48, 180, 1),
  i('wardrobe', 4.7, 1.3, 2.0, 0.58, 270),
  i('art', 1.75, 3.3, 1.1, 0.04, 180, 0),
  i('pendant', 2.0, 1.75, 0.5, 0.5, 0, 1),
  // Family bathroom
  i('tub', 5.62, 1.05, 1.65, 0.72, 90),
  i('wc', 6.42, 0.45, 0.38, 0.62, 0),
  i('vanity', 6.76, 1.9, 0.85, 0.46, 270),
  i('towels', 5.6, 0.12, 0.5, 0.08, 0),
  // Kitchen
  i('kitchen', 8.8, 2.15, 3.2, 4.1, 0),
  // Guest WC and open basin
  i('wc', 11.15, 0.45, 0.38, 0.62, 0),
  i('vanity', 10.76, 1.45, 0.46, 0.34, 90, 1),
  i('vanity', 10.8, 3.1, 0.75, 0.42, 90, 2),
  // Living
  i('rug', 14.35, 1.8, 3.7, 2.7, 0, 0),
  i('media', 12.12, 1.75, 2.3, 0.4, 90),
  i('sofa', 15.95, 1.8, 2.7, 0.98, 270),
  i('coffee', 14.4, 1.8, 1.25, 0.75, 90),
  i('armchair', 13.85, 0.72, 0.8, 0.8, 12),
  i('pouf', 13.75, 2.9, 0.55, 0.55, 0),
  i('console', 16.63, 1.8, 1.7, 0.3, 90),
  i('armchair', 17.25, 0.78, 0.78, 0.8, 225, 1),
  i('lamp', 17.55, 1.75, 0.35, 0.35, 0),
  i('plant', 17.5, 3.05, 0.6, 0.6, 0, 0),
  i('plant', 12.2, 0.33, 0.36, 0.36, 0, 1),
  i('pendant', 14.6, 1.8, 0.9, 0.9, 0, 1),
  // Dining
  i('rug', 15.3, 5.5, 2.5, 3.45, 0, 2),
  i('dining', 15.3, 5.5, 2.25, 1.05, 90),
  ...[-0.7, 0, 0.7].flatMap((o) => [
    i('chair', 14.6, 5.5 + o, 0.48, 0.5, 90),
    i('chair', 16.0, 5.5 + o, 0.48, 0.5, 270),
  ]),
  i('chair', 15.3, 4.2, 0.48, 0.5, 0),
  i('chair', 15.3, 6.8, 0.48, 0.5, 180),
  i('sideboard', 13.51, 6.44, 1.3, 0.38, 90),
  i('pendant', 15.3, 5.5, 1.1, 1.1, 0, 0),
  // Salon
  i('rug', 15.2, 9.6, 3.5, 2.7, 0, 1),
  i('feature', 13.45, 9.6, 2.3, 0.34, 90),
  i('sofa', 16.75, 9.6, 2.5, 0.98, 270, 1),
  i('armchair', 14.6, 8.33, 0.8, 0.8, 6, 1),
  i('armchair', 15.6, 8.33, 0.8, 0.8, -6, 1),
  i('sofa', 15.1, 10.82, 1.7, 0.88, 180, 1),
  i('coffee', 15.2, 9.6, 1.15, 0.8, 90, 1),
  i('side', 16.85, 11.05, 0.42, 0.42, 0),
  i('lamp', 17.5, 11.02, 0.35, 0.35, 0),
  i('plant', 17.5, 8.0, 0.6, 0.6, 0, 1),
  i('pendant', 15.2, 9.6, 1.0, 1.0, 0, 0),
  // Foyer and gallery
  i('rug', 7.6, 4.98, 4.2, 0.8, 0, 2),
  i('console', 9.45, 5.48, 1.2, 0.26, 180),
  i('mirror', 9.45, 5.6, 0.75, 0.04, 180),
  i('bench', 6.25, 5.46, 1.1, 0.34, 180),
  i('art', 6.25, 5.6, 1.0, 0.04, 180, 1),
  i('plant', 10.75, 5.35, 0.36, 0.36, 0, 1),
  // Family lounge
  i('rug', 2.15, 5.2, 2.7, 2.0, 0, 0),
  i('media', 1.95, 3.7, 1.6, 0.36, 0, 1),
  i('sofa', 2.15, 6.48, 2.2, 0.92, 180),
  i('coffee', 2.1, 5.2, 0.85, 0.62, 0),
  i('lamp', 3.55, 6.8, 0.35, 0.35, 0),
  i('plant', 0.72, 6.78, 0.4, 0.4, 0, 0),
  i('pendant', 2.1, 5.2, 0.6, 0.6, 0, 1),
  // Primary bedroom
  i('rug', 1.95, 8.95, 3.2, 2.5, 0, 1),
  i('bed', 1.95, 8.32, 1.9, 2.12, 0),
  i('night', 0.62, 7.47, 0.5, 0.42, 0),
  i('night', 3.28, 7.47, 0.5, 0.42, 0),
  i('bench', 1.95, 9.68, 1.35, 0.4, 0),
  i('armchair', 0.8, 10.6, 0.76, 0.78, 135, 1),
  i('side', 1.55, 10.95, 0.4, 0.4, 0),
  i('sideboard', 4.78, 10.1, 1.5, 0.42, 270),
  i('mirror', 4.98, 10.1, 0.9, 0.04, 270),
  i('pendant', 1.95, 9.3, 0.7, 0.7, 0, 0),
  i('plant', 4.65, 11.05, 0.36, 0.36, 0, 1),
  // Dressing nook
  i('closet', 6.72, 7.1, 2.4, 0.54, 270),
  i('closet', 5.88, 6.06, 1.1, 0.5, 0),
  i('pouf', 5.85, 7.25, 0.44, 0.44, 0),
  // Ensuite
  i('tub', 6.62, 9.6, 1.65, 0.72, 90, 1),
  i('vanity', 5.42, 10.0, 0.85, 0.44, 90),
  i('wc', 6.0, 10.98, 0.38, 0.62, 180),
  // Bedroom three
  i('rug', 8.75, 9.15, 2.0, 2.3, 0, 2),
  i('bed', 9.27, 9.15, 1.4, 2.05, 270, 2),
  i('night', 10.1, 8.13, 0.42, 0.38, 270),
  i('night', 10.1, 10.17, 0.42, 0.38, 270),
  i('desk', 8.15, 11.0, 1.15, 0.5, 180),
  i('chair', 8.15, 10.5, 0.46, 0.48, 0, 1),
  i('wardrobe', 9.65, 11.0, 1.3, 0.54, 180),
  i('bookcase', 7.34, 9.3, 1.0, 0.27, 90),
  i('art', 10.31, 9.15, 0.9, 0.04, 270, 2),
  i('pendant', 8.6, 9.0, 0.5, 0.5, 0, 1),
  // Core
  i('lift', 9.55, 6.55, 1.45, 1.45, 0),
  i('stairs', 11.8, 8.55, 2.6, 5.5, 0),
  // Terraces
  i('terraceChair', -0.48, 4.15, 0.68, 0.7, -20),
  i('terraceChair', -0.48, 6.35, 0.68, 0.7, 200),
  i('terraceTable', -0.72, 5.25, 0.42, 0.42, 0),
  i('planter', -0.72, 3.68, 0.5, 0.26, 0),
  i('planter', -0.72, 6.84, 0.5, 0.26, 0),
  i('terraceChair', 17.72, 4.55, 0.68, 0.7, 20),
  i('terraceChair', 17.72, 6.55, 0.68, 0.7, 160),
  i('terraceTable', 18.02, 5.55, 0.42, 0.42, 0),
  i('planter', 17.7, 3.93, 0.9, 0.26, 0),
  i('planter', 17.7, 7.18, 0.9, 0.26, 0),
];

const PASSABLE: Kind[] = ['rug', 'pendant', 'art', 'mirror', 'towels', 'kitchen', 'stairs'];

/** Plan rectangles that stop someone walking the interior. */
export const SOLIDS = [
  ...LAYOUT.filter((o) => !PASSABLE.includes(o.k)).map((o) => {
    const a = (o.r * Math.PI) / 180;
    const c = Math.abs(Math.cos(a));
    const s = Math.abs(Math.sin(a));
    const hw = (o.w * c + o.d * s) / 2;
    const hd = (o.w * s + o.d * c) / 2;
    return { x0: o.x - hw, x1: o.x + hw, z0: o.z - hd, z1: o.z + hd };
  }),
  { x0: 7.1, x1: 7.92, z0: 0, z1: 4.0 },
  { x0: 7.1, x1: 10.5, z0: 0, z1: 0.75 },
  { x0: 9.82, x1: 10.5, z0: 0, z1: 4.3 },
];

/** Room bounds by plan name: where labels sit, and which room a walker is in. */
export const ZONES: [number, number, number, number, string][] = [
  [0, 5.1, 0, 3.4, 'Bedroom 2'], [5.1, 7.1, 0, 3.4, 'Bathroom'], [7.1, 10.5, 0, 4.3, 'Kitchen'],
  [10.5, 11.8, 0, 2.55, 'Guest WC'], [11.8, 18, 0, 3.6, 'Living room'], [17, 18.4, 3.6, 7.5, 'East terrace'],
  [13.2, 17, 3.6, 7.5, 'Dining'], [13.2, 18, 7.5, 11.4, 'Salon'], [-1.05, 0.35, 3.4, 7.1, 'West terrace'],
  [0.35, 3.85, 3.4, 7.1, 'Family lounge'], [0, 5.1, 7.1, 11.4, 'Primary bedroom'], [3.85, 5.1, 5.7, 7.1, 'Primary bedroom'],
  [5.1, 7.1, 5.7, 8.5, 'Primary bedroom'], [5.1, 7.1, 8.5, 11.4, 'En suite'], [7.1, 10.4, 7.4, 11.4, 'Bedroom 3'],
  [7.1, 8.7, 5.7, 7.4, 'Bedroom 3'], [3.85, 13.2, 2.55, 5.7, 'Entrance'],
];
export const zoneNameAt = (x: number, z: number) =>
  ZONES.find(([a, b, c, d]) => x >= a && x < b && z >= c && z < d)?.[4];

/** Where a room's label sits: its bounds if known, otherwise between eye and target. */
export function labelPoint(room: { name: string; x: number; z: number; tx: number; tz: number }) {
  if (room.name === 'Entrance') return { x: 11.8, z: 4.75 };
  const b = ZONES.find((o) => o[4] === room.name);
  return b ? { x: (b[0] + b[1]) / 2, z: (b[2] + b[3]) / 2 } : { x: (room.x + room.tx) / 2, z: (room.z + room.tz) / 2 };
}
