// Orthogonal reconstruction of Apartment2D. Plan measurements approximate in metres;
// the kitchen opening follows the separate cabinetry drawing, not the hinged symbol.
type Opening = {
  at: number;
  width: number;
  kind: "window" | "high" | "door" | "slider" | "double" | "balcony";
};
type Wall = {
  x: number;
  z: number;
  endX: number;
  endZ: number;
  thickness: number;
  openings: Opening[];
};
export const walls: Wall[] = [];
const h = (
  z: number,
  x: number,
  endX: number,
  thickness = 0.15,
  ...openings: Opening[]
) => walls.push({ x, z, endX, endZ: z, thickness, openings });
const v = (
  x: number,
  z: number,
  endZ: number,
  thickness = 0.15,
  ...openings: Opening[]
) => walls.push({ x, z, endX: x, endZ, thickness, openings });
const o = (
  at: number,
  width: number,
  kind: Opening["kind"] = "window",
): Opening => ({ at, width, kind });
// exterior, including the two recessed terrace facades
h(
  0,
  0,
  18,
  0.22,
  o(3.0, 1.55),
  o(6.15, 0.62, "high"),
  o(8.85, 1.34),
  o(11.15, 0.47, "high"),
  o(14.95, 2.45),
);
h(
  11.4,
  0,
  18,
  0.22,
  o(3.18, 1.55),
  o(6.1, 0.62, "high"),
  o(8.9, 1.55),
  o(11.85, 1.1),
  o(15.55, 2.1),
);
v(0, 0, 3.4, 0.22, o(1.65, 1.4));
v(0, 7.1, 11.4, 0.22, o(2.15, 1.55));
v(0.35, 3.4, 7.1, 0.2, o(1.83, 1.34, "balcony"));
v(18, 0, 3.6, 0.22, o(1.8, 1.4));
v(18, 7.5, 11.4, 0.22, o(1.92, 1.55));
h(3.6, 17, 18, 0.22);
h(7.5, 17, 18, 0.22);
v(17, 3.6, 7.5, 0.2, o(1.95, 1.92, "balcony"));
// north bedrooms and services
v(5.1, 0, 3.4);
v(7.1, 0, 4.3);
v(10.5, 0, 4.3);
v(11.8, 0, 3.72);
h(3.4, 0, 5.1, 0.16, o(4.48, 0.92, "door"));
h(3.4, 5.1, 7.1, 0.15, o(0.81, 0.78, "door"));
h(4.3, 7.1, 10.5, 0.16, o(2.15, 0.9, "slider"));
h(2.55, 10.5, 11.8, 0.13, o(0.74, 0.74, "door"));
// family lounge and primary suite
v(3.85, 3.4, 7.1, 0.15, o(0.6, 0.9, "door"));
h(7.1, 0, 3.85, 0.18);
h(5.7, 3.85, 7.1, 0.16, o(0.62, 0.9, "door"));
v(5.1, 5.7, 6.78);
v(5.1, 8.28, 11.4);
v(7.1, 5.7, 11.4, 0.18);
h(8.5, 5.1, 7.1, 0.14, o(0.56, 0.76, "door"));
// third bedroom entrance, lift, stair landing and main entrance
h(5.7, 7.1, 7.36);
h(5.7, 8.45, 13.2, 0.2, o(3.25, 1.45, "double"));
v(8.7, 5.7, 7.4, 0.2);
h(7.4, 8.7, 10.4, 0.2);
v(10.4, 5.7, 11.4, 0.2);
v(13.2, 5.7, 11.4, 0.2);
type Floor = {
  x: number;
  z: number;
  w: number;
  d: number;
  kind: "wood" | "tile" | "terrace" | "core";
};
export const floors: Floor[] = [];
function floor(
  x: number,
  z: number,
  right: number,
  bottom: number,
  kind: Floor["kind"] = "wood",
) {
  floors.push({ x, z, w: right - x, d: bottom - z, kind });
}
floor(0, 0, 5.1, 3.4);
floor(5.1, 0, 7.1, 3.4, "tile");
floor(7.1, 0, 10.5, 4.3, "tile");
floor(10.5, 0, 11.8, 3.72, "tile");
floor(11.8, 0, 18, 3.6);
floor(11.8, 3.6, 17, 3.72);
floor(10.5, 3.72, 17, 5.7);
floor(13.2, 5.7, 17, 7.5);
floor(13.2, 7.5, 18, 11.4);
floor(0.35, 3.4, 3.85, 7.1);
floor(3.85, 3.4, 7.1, 5.7);
floor(7.1, 4.3, 10.5, 5.7);
floor(0, 7.1, 3.85, 11.4);
floor(3.85, 5.7, 5.1, 11.4);
floor(5.1, 5.7, 7.1, 8.5);
floor(5.1, 8.5, 7.1, 11.4, "tile");
floor(7.1, 5.7, 8.7, 7.4);
floor(7.1, 7.4, 10.4, 11.4);
floor(8.7, 5.7, 10.4, 7.4, "core");
floor(10.4, 5.7, 13.2, 11.4, "core");
floor(-1.05, 3.4, 0.35, 7.1, "terrace");
floor(17, 3.6, 18.4, 7.5, "terrace");
function eye(name: string, x: number, z: number, tx: number, tz: number) {
  return { name, x, z, tx, tz };
}
export const rooms = [
  eye("Living room", 12.2, 3.85, 15.6, 1.5),
  eye("Dining", 12.6, 4.9, 15.4, 5.55),
  eye("Salon", 13.93, 7.32, 15.8, 9.9),
  eye("Kitchen", 9.25, 4.02, 8.7, 0.6),
  eye("Family lounge", 3.48, 4.04, 1.9, 5.95),
  eye("Primary bedroom", 4.45, 6.85, 2.2, 9.6),
  eye("Bedroom 2", 4.54, 3.05, 2, 1.5),
  eye("Bedroom 3", 7.85, 7.38, 9, 9.9),
  eye("Bathroom", 5.9, 3.12, 6, 0.58),
  eye("En suite", 5.65, 8.76, 6.3, 10.75),
  eye("Guest WC", 11.24, 2.29, 11.18, 0.3),
  eye("Entrance", 11.72, 5.23, 6, 4.75),
  eye("East terrace", 17.35, 5.28, 17.72, 7),
  eye("West terrace", -0.1, 4.9, -0.4, 6.9),
];
