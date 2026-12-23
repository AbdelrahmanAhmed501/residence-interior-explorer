import * as THREE from 'three';
import type { Builder } from './builder';
import type { MatKey } from './materials';
import type { StyleId } from './styles';

/** A cabinet front with its hardware. y is the lower edge, z the carcass face. */
export function front(b: Builder, s: StyleId, m: MatKey, w: number, h: number, x: number, y: number, z: number, hinge: -1 | 1 = 1, tall = false, drawer = false) {
  b.box(m, w, h, 0.02, x, y, z + 0.01, 0.003);
  const f = z + 0.02;
  const hy = tall ? 1.02 : y + h * 0.62;
  if (s === 'classic') {
    const t = Math.min(0.055, w * 0.2, h * 0.28);
    b.box(m, w, t, 0.014, x, y, f + 0.006, 0.004);
    b.box(m, w, t, 0.014, x, y + h - t, f + 0.006, 0.004);
    for (const q of [-1, 1]) b.box(m, t, h, 0.014, x + q * (w / 2 - t / 2), y, f + 0.006, 0.004);
    if (h > 0.3 && w > 0.2) b.box(m, w - t * 2 - 0.05, h - t * 2 - 0.05, 0.012, x, y + t + 0.025, f + 0.003, 0.005);
    b.ball('metal', 0.014, drawer ? x : x + hinge * (w / 2 - t / 2), drawer ? y + h / 2 : hy, f + 0.028);
  } else if (s === 'modern') {
    if (drawer || !tall) b.box('metal', Math.min(0.16, w * 0.5), 0.008, 0.018, x, y + h - 0.05, f + 0.008, 0.002);
    else b.box('metal', 0.008, 0.36, 0.018, x + hinge * (w / 2 - 0.04), hy - 0.18, f + 0.008, 0.002);
  } else {
    if (drawer || !tall) b.box('metal', w - 0.02, 0.014, 0.022, x, y + h - 0.016, f + 0.004, 0.003);
    else b.box('metal', 0.016, h * 0.7, 0.024, x + hinge * (w / 2 - 0.03), y + h * 0.15, f + 0.008, 0.003);
  }
}

type UnitKind = 'doors' | 'drawers' | 'washer' | 'dishwasher' | 'blank';
const D = 0.6;

function unit(b: Builder, s: StyleId, w: number, kind: UnitKind, depth = D) {
  const m: MatKey = 'cab';
  const zf = depth / 2 - 0.025;
  b.box('black', w, 0.1, depth - 0.08, 0, 0, -0.03, 0);
  b.box(m, w, 0.76, depth - 0.03, 0, 0.1, -0.015, 0);
  if (kind === 'doors') for (const q of [-1, 1]) front(b, s, m, w / 2 - 0.008, 0.74, (q * w) / 4, 0.11, zf, q === 1 ? -1 : 1);
  if (kind === 'drawers') for (const [y, h] of [[0.11, 0.29], [0.41, 0.27], [0.69, 0.16]]) front(b, s, m, w - 0.01, h, 0, y, zf, 1, false, true);
  if (kind === 'washer') {
    b.box('ceramic', w - 0.02, 0.75, 0.03, 0, 0.105, zf + 0.01, 0.008);
    b.ring('steel', 0.18, 0.024, 0, 0.44, zf + 0.035, 0);
    b.cyl('screen', 0.165, 0.165, 0.02, 0, 0.43, zf + 0.03, 40, Math.PI / 2);
    b.box('screen', 0.17, 0.045, 0.01, 0.12, 0.77, zf + 0.027, 0.002);
    b.cyl('steel', 0.027, 0.027, 0.02, -0.05, 0.78, zf + 0.03, 20, Math.PI / 2);
  }
  if (kind === 'dishwasher') {
    b.box('steel', w - 0.02, 0.75, 0.03, 0, 0.105, zf + 0.01, 0.006);
    b.cyl('metal', 0.009, 0.009, w - 0.12, 0, 0.75 - (w - 0.12) / 2, zf + 0.05, 10, 0, 0, Math.PI / 2);
    b.box('screen', w - 0.1, 0.03, 0.006, 0, 0.805, zf + 0.026, 0.001);
  }
}

function upper(b: Builder, s: StyleId, w: number, doors: number) {
  b.mode = 'high';
  const m: MatKey = s === 'newmodern' ? 'cab2' : 'cab';
  b.box(m, w, 0.72, 0.32, 0, 1.5, 0, 0.003);
  for (let k = 0; k < doors; k++) front(b, s, m, w / doors - 0.008, 0.71, (k - (doors - 1) / 2) * (w / doors), 1.505, 0.16, k % 2 ? -1 : 1);
  // LED strip drawn in the kitchen sketch
  b.box('light', w - 0.06, 0.008, 0.018, 0, 1.488, 0.1, 0);
  if (s === 'classic') b.box(m, w + 0.01, 0.05, 0.36, 0, 2.22, 0.01, 0.014);
  b.mode = 'low';
}

function core(b: Builder, w: number, d: number, h: number) {
  b.cutBox('cap', -w / 2 + 0.02, w / 2 - 0.02, 0.05, h - 0.02, -d / 2 + 0.02, d / 2 - 0.05);
}

/**
 * The U-shaped kitchen from the cabinetry sketch, in plan coordinates.
 * Left run: corner, two 80 cm bases, deep freezer, fridge.
 * Window run: washer, 80 cm sink, dishwasher, heater above the corner.
 * Right run: base, base with wall unit, built-in hob with hood, drawers, oven tower.
 */
export function kitchen(b: Builder, s: StyleId) {
  const L = 7.18, R = 10.42, N = 0.12;
  const left = (z: number, fn: () => void, d = D) => b.at(L + d / 2, z, 90, fn);
  const right = (z: number, fn: () => void) => b.at(R - D / 2, z, 270, fn);
  const north = (x: number, fn: () => void) => b.at(x, N + D / 2, 0, fn);

  left(N + 0.32, () => unit(b, s, 0.64, 'blank'));
  left(1.16, () => { unit(b, s, 0.8, 'doors'); });
  left(1.96, () => { unit(b, s, 0.8, 'drawers'); });
  b.at(L + 0.17, 1.55, 90, () => upper(b, s, 1.6, 4));
  b.at(L + 0.17, 0.44, 90, () => upper(b, s, 0.62, 1));

  // Tall refrigeration, freezer first
  for (const [z, fridge] of [[2.75, false], [3.51, true]] as [number, boolean][]) left(z, () => {
    b.mode = 'tall';
    const h = 1.98, w = 0.74, d = 0.68, integrated = s !== 'modern';
    const m: MatKey = integrated ? 'cab' : 'steel';
    b.box(m, w, h, d - 0.05, 0, 0.02, -0.02, 0.01);
    if (integrated) { front(b, s, m, w - 0.012, 0.66, 0, 0.09, d / 2 - 0.045, 1); front(b, s, m, w - 0.012, 1.21, 0, 0.76, d / 2 - 0.045, 1, true); }
    else {
      b.box(m, w - 0.01, 0.64, 0.045, 0, 0.09, d / 2 - 0.025, 0.012);
      b.box(m, w - 0.01, 1.23, 0.045, 0, 0.74, d / 2 - 0.025, 0.012);
      b.box('metal', 0.014, 0.62, 0.03, w / 2 - 0.07, 0.86, d / 2 + 0.022, 0.005);
      b.box('metal', 0.014, 0.38, 0.03, w / 2 - 0.07, 0.26, d / 2 + 0.022, 0.005);
      if (fridge) b.box('screen', 0.17, 0.26, 0.008, -0.12, 1.3, d / 2, 0.003);
    }
    b.mode = 'low';
    core(b, w, d, h);
  }, 0.68);

  const wall0 = L + D, wall1 = R - D;
  const wash = 0.6, sink = 0.8, dish = wall1 - wall0 - wash - sink;
  north(wall0 + wash / 2, () => unit(b, s, wash, 'washer'));
  north(wall0 + wash + sink / 2, () => unit(b, s, sink, 'doors'));
  north(wall1 - dish / 2, () => unit(b, s, dish, 'dishwasher'));

  right(N + 0.3, () => unit(b, s, 0.6, 'blank'));
  right(1.07, () => unit(b, s, 0.72, 'doors'));
  right(1.9, () => unit(b, s, 0.94, 'drawers'));
  right(2.79, () => unit(b, s, 0.84, 'drawers'));
  b.at(R - 0.17, 1.07, 270, () => upper(b, s, 0.72, 2));
  b.at(R - 0.17, 2.79, 270, () => upper(b, s, 0.84, 2));

  // Oven tower: drawers, gas oven, microwave, cupboard over
  right(3.7, () => {
    b.mode = 'tall';
    const w = 0.92, h = 2.24, zf = D / 2 - 0.025;
    b.box('cab', w, h, D - 0.03, 0, 0, -0.015, 0.004);
    front(b, s, 'cab', w - 0.012, 0.28, 0, 0.1, zf, 1, false, true);
    front(b, s, 'cab', w - 0.012, 0.26, 0, 0.39, zf, 1, false, true);
    for (const [y, hh] of [[0.68, 0.6], [1.3, 0.38]]) {
      b.box('steel', w - 0.16, hh, 0.025, 0, y, zf + 0.012, 0.004);
      b.box('screen', w - 0.2, hh - 0.14, 0.012, 0, y + 0.03, zf + 0.026, 0.003);
      b.cyl('metal', 0.009, 0.009, w - 0.28, 0, y + hh - 0.08 - (w - 0.28) / 2, zf + 0.055, 10, 0, 0, Math.PI / 2);
      for (const q of [-1, 1]) b.cyl('metal', 0.014, 0.014, 0.018, q * 0.28, y + hh - 0.045, zf + 0.032, 14, Math.PI / 2);
    }
    for (const q of [-1, 1]) front(b, s, 'cab', w / 2 - 0.01, 0.49, (q * w) / 4, 1.71, zf, q === 1 ? -1 : 1);
    b.mode = 'low';
    core(b, w, D, h);
  });

  // Worktop and upstand
  const y = 0.86, t = 0.035;
  const slab = (x0: number, x1: number, z0: number, z1: number) =>
    b.at(0, 0, 0, () => b.box('stone', x1 - x0, t, z1 - z0, (x0 + x1) / 2, y, (z0 + z1) / 2, 0.004));
  slab(L, L + D + 0.02, N, 2.37);
  slab(R - D - 0.02, R, N, 3.22);
  const sx = wall0 + wash + sink / 2;
  slab(L + D, sx - 0.31, N, N + D + 0.02);
  slab(sx + 0.31, R - D, N, N + D + 0.02);
  slab(sx - 0.31, sx + 0.31, N, N + 0.12);
  slab(sx - 0.31, sx + 0.31, N + 0.52, N + D + 0.02);
  b.at(0, 0, 0, () => {
    const top = y + t;
    b.box('stone', 0.02, 0.08, 2.24, L + 0.01, top, 1.25, 0.002);
    b.box('stone', 0.02, 0.08, 3.1, R - 0.01, top, 1.67, 0.002);
    // Sink with raised tap
    b.box('steel', 0.6, 0.012, 0.4, sx, y - 0.16, N + 0.32, 0.003);
    for (const q of [-1, 1]) {
      b.box('steel', 0.012, 0.19, 0.4, sx + q * 0.305, y - 0.15, N + 0.32, 0.002);
      b.box('steel', 0.62, 0.19, 0.012, sx, y - 0.15, N + 0.32 + q * 0.2, 0.002);
    }
    b.cyl('metal', 0.018, 0.022, 0.1, sx, top, N + 0.07, 16);
    b.tube('metal', [[sx, top + 0.08, N + 0.07], [sx, top + 0.3, N + 0.07], [sx, top + 0.38, N + 0.14], [sx, top + 0.34, N + 0.25], [sx, top + 0.25, N + 0.26]], 0.012, 24);
    // Built-in hob
    const hx = R - 0.31, hz = 1.9;
    b.box('screen', 0.5, 0.012, 0.78, hx, top, hz, 0.004);
    for (const [ox, oz, r] of [[-0.11, -0.22, 0.07], [0.12, -0.22, 0.055], [0, 0, 0.09], [-0.11, 0.22, 0.055], [0.12, 0.22, 0.07]]) {
      b.cyl('black', r * 0.55, r * 0.6, 0.014, hx + ox, top + 0.012, hz + oz, 20);
      b.ring('metal', r * 0.75, 0.006, hx + ox, top + 0.03, hz + oz);
      for (let k = 0; k < 2; k++) b.box('black', r * 2.1, 0.009, 0.009, hx + ox, top + 0.032, hz + oz, 0, 0, k * Math.PI / 2);
    }
    for (let k = 0; k < 5; k++) b.cyl('steel', 0.016, 0.016, 0.02, hx - 0.215, top + 0.012, hz - 0.15 + k * 0.075, 14);
    b.lathe('metal', [[0, 0], [0.11, 0], [0.115, 0.12], [0.12, 0.125], [0.105, 0.125], [0.1, 0.02], [0, 0.015]], hx + 0.11, top + 0.045, hz + 0.21, 28);
    b.box('wood2', 0.3, 0.022, 0.21, L + 0.3, top, 1.85, 0.008, 0, 0.12);
    for (let k = 0; k < 4; k++) b.ball(k % 2 ? 'fabric3' : 'leaf', 0.036, L + 0.25 + k * 0.036, top + 0.055, 1.82 + (k % 2) * 0.05);
    for (let k = 0; k < 3; k++) b.lathe('ceramic', [[0, 0], [0.05, 0], [0.056, 0.13 - k * 0.02], [0.03, 0.15 - k * 0.02], [0, 0.155 - k * 0.02]], L + 0.16, top, 0.98 + k * 0.13, 20);
    // Fold-down table under the TV point, on the door wall
    b.box('wood', 0.66, 0.03, 0.32, 8.35, 0.74, 4.06, 0.01);
    for (const q of [-1, 1]) b.box('metal', 0.02, 0.24, 0.02, 8.35 + q * 0.24, 0.52, 4.08, 0.002, -0.72);
    b.cyl('ceramic', 0.038, 0.03, 0.08, 8.44, 0.77, 4.03, 20);
    b.mode = 'high';
    b.box('screen', 0.72, 0.42, 0.03, 8.32, 1.3, 4.185, 0.006);
    // Hood
    if (s === 'classic') {
      const h = new THREE.CylinderGeometry(0.17, 0.43, 0.6, 4, 1).rotateY(Math.PI / 4).scale(0.72, 1, 1.1);
      h.computeVertexNormals();
      h.translate(R - 0.24, 2.02, 1.9);
      b.add(h, 'cab');
      b.box('metal', 0.5, 0.035, 0.7, R - 0.25, 1.69, 1.9, 0.006);
      b.box('cab', 0.25, 0.6, 0.38, R - 0.15, 2.3, 1.9, 0.004);
    } else {
      b.box(s === 'modern' ? 'steel' : 'metal', 0.46, 0.05, 0.86, R - 0.23, 1.64, 1.9, 0.006);
      b.box(s === 'modern' ? 'steel' : 'cab2', 0.25, 1.2, 0.3, R - 0.13, 1.69, 1.9, 0.004);
    }
    b.box('light', 0.2, 0.008, 0.4, R - 0.24, 1.635, 1.9, 0);
    // Water heater over the right-hand corner
    b.cyl('ceramic', 0.21, 0.21, 0.72, R - 0.24, 1.52, N + 0.25, 36);
    b.ball('ceramic', 0.21, R - 0.24, 2.24, N + 0.25, 0.3);
    b.ball('ceramic', 0.21, R - 0.24, 1.52, N + 0.25, 0.3);
    b.box('screen', 0.012, 0.06, 0.1, R - 0.452, 1.7, N + 0.25, 0.002);
    b.mode = 'low';
  });
}
