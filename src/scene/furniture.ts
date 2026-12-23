import * as THREE from 'three';
import type { Builder, P3 } from './builder';
import type { MatKey } from './materials';
import type { StyleId } from './styles';
import type { Item } from './layout';
import { kitchen, front } from './kitchen';

type B = Builder;
type S = StyleId;
const PI = Math.PI;

/** Annular sector opening toward +z, centred on the item. Used for curved upholstery. */
function arc(r1: number, r2: number, half: number, cz: number) {
  const s = new THREE.Shape();
  // Shape y is minus world z.
  const cy = -cz;
  s.absarc(0, cy, r2, PI / 2 - half, PI / 2 + half, false);
  s.absarc(0, cy, r1, PI / 2 + half, PI / 2 - half, true);
  s.closePath();
  return s;
}
export function oval(w: number, d: number, power = 1) {
  const s = new THREE.Shape();
  for (let k = 0; k <= 64; k++) {
    const t = (k / 64) * PI * 2;
    const f = (v: number) => Math.sign(v) * Math.abs(v) ** power;
    const x = (f(Math.cos(t)) * w) / 2, y = (f(Math.sin(t)) * d) / 2;
    if (k === 0) s.moveTo(x, y); else s.lineTo(x, y);
  }
  return s;
}

const turned = (h: number, r: number): [number, number][] => [
  [0, 0], [r * 0.55, 0], [r * 0.7, h * 0.06], [r * 0.45, h * 0.14], [r * 0.62, h * 0.35], [r * 0.95, h * 0.66],
  [r * 0.6, h * 0.76], [r * 1.05, h * 0.82], [r * 0.7, h * 0.88], [r, h * 0.93], [r, h],
];

function legs(b: B, s: S, w: number, d: number, h: number, inset = 0.05, m?: MatKey) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (w / 2 - inset), z = sz * (d / 2 - inset);
    if (s === 'modern') b.cyl(m ?? 'wood', 0.017, 0.012, h, x, 0, z, 12);
    else if (s === 'classic') b.lathe(m ?? 'wood', turned(h, 0.03), x, 0, z, 16);
    else b.box(m ?? 'metal', 0.022, h, 0.022, x, 0, z, 0.003);
  }
}

function vase(b: B, m: MatKey, h: number, x: number, y: number, z: number, stems = 0) {
  b.lathe(m, [[0, 0], [h * 0.2, 0], [h * 0.34, h * 0.3], [h * 0.3, h * 0.58], [h * 0.13, h * 0.8], [h * 0.17, h], [h * 0.13, h]], x, y, z);
  for (let k = 0; k < stems; k++) {
    const a = k * 2.4, l = h * (1 + b.rnd() * 0.6);
    const tip: P3 = [x + Math.cos(a) * l * 0.35, y + h + l, z + Math.sin(a) * l * 0.35];
    b.tube('soil', [[x, y + h * 0.8, z], [x + Math.cos(a) * l * 0.12, y + h + l * 0.5, z + Math.sin(a) * l * 0.12], tip], 0.003, 6);
    for (let n = 0; n < 5; n++) {
      const t = 0.3 + n * 0.16;
      b.leaf('leaf', 0.09, 0.05, x + (tip[0] - x) * t, y + h + l * t, z + (tip[2] - z) * t, a + n * 2.2, 0.7, 0.8);
    }
  }
}

function books(b: B, n: number, x: number, y: number, z: number, flat = true) {
  const ms: MatKey[] = ['book1', 'paper', 'book2', 'linen', 'black'];
  let p = 0;
  for (let k = 0; k < n; k++) {
    const t = 0.018 + b.rnd() * 0.026;
    if (flat) b.box(ms[k % 5], 0.25 - k * 0.018, t, 0.18 - k * 0.01, x, y + p, z, 0.003, 0, (b.rnd() - 0.5) * 0.5);
    else { const h = 0.17 + b.rnd() * 0.08; b.box(ms[Math.floor(b.rnd() * 5)], t, h, 0.15, x + p + t / 2, y, z, 0.002); }
    p += t + (flat ? 0 : 0.002);
  }
  return p;
}

function tableLamp(b: B, s: S, x: number, y: number, z: number) {
  if (s === 'modern') {
    b.ball('ceramic', 0.085, x, y + 0.075, z, 0.85);
    b.cyl('metal', 0.007, 0.007, 0.1, x, y + 0.14, z, 8);
    b.cyl('shade', 0.1, 0.15, 0.17, x, y + 0.22, z, 28);
  } else if (s === 'classic') {
    b.lathe('metal', turned(0.28, 0.06), x, y, z);
    b.lathe('shade', [[0.19, 0], [0.155, 0.06], [0.12, 0.15], [0.1, 0.21]], x, y + 0.27, z, 32);
    b.ring('metal', 0.19, 0.005, x, y + 0.27, z);
  } else {
    b.cyl('stone', 0.06, 0.06, 0.05, x, y, z, 28);
    b.cyl('metal', 0.012, 0.012, 0.2, x, y + 0.05, z, 12);
    b.ball('light', 0.095, x, y + 0.33, z);
  }
}

function sofa(b: B, s: S, w: number, d: number, v: number) {
  const f: MatKey = v === 1 ? 'fabric2' : 'fabric';
  const n = w > 2 ? 3 : 2;
  if (s === 'newmodern') {
    // One sweeping crescent on a recessed bronze plinth
    const R = w * 0.86, half = Math.asin((w * 0.5) / R) * 0.94;
    const cz = R - d / 2;
    b.plan('metal', arc(R - d * 0.86, R - 0.1, half * 0.94, cz), 0.09, 0, 0, 0, 0.004);
    b.plan(f, arc(R - d * 0.92, R - 0.03, half, cz), 0.23, 0, 0.09, 0, 0.09);
    b.plan(f, arc(R - d * 0.95, R - 0.2, half * 0.94, cz), 0.17, 0, 0.3, 0, 0.075);
    b.plan(f, arc(R - 0.27, R, half, cz), 0.62, 0, 0.12, 0, 0.12);
    for (const [q, m] of [[-0.62, 'fabric3'], [-0.42, 'linen'], [0.6, v ? 'fabric3' : 'fabric2']] as [number, MatKey][]) {
      const a = q * half, r = R - 0.34;
      b.soft(m, 0.46, 0.42, 0.17, Math.sin(a) * r, 0.44, cz - Math.cos(a) * r, 0.4, -0.25, -a);
    }
    return;
  }
  const classic = s === 'classic';
  const arm = classic ? 0.2 : 0.16;
  const iw = w - arm * 2;
  if (classic) {
    legs(b, s, w, d, 0.15, 0.07);
    b.box('wood', w - 0.06, 0.045, d - 0.05, 0, 0.13, 0, 0.012);
    b.box(f, w - 0.08, 0.19, d - 0.08, 0, 0.17, 0, 0.03);
    // Camelback
    const sh = new THREE.Shape();
    const hw = w / 2 - 0.05;
    sh.moveTo(-hw, 0); sh.lineTo(hw, 0); sh.lineTo(hw, 0.4);
    sh.bezierCurveTo(hw * 0.7, 0.42, hw * 0.5, 0.63, 0, 0.64);
    sh.bezierCurveTo(-hw * 0.5, 0.63, -hw * 0.7, 0.42, -hw, 0.4);
    b.face(f, sh, 0.17, 0, 0.32, -d / 2 + 0.02, 0.06);
    for (let y = 0; y < 2; y++) for (let k = 0; k < n * 3 - y; k++) {
      b.ball('metal', 0.011, (k - (n * 3 - 1 - y) / 2) * (iw / (n * 3)), 0.62 + y * 0.12, -d / 2 + 0.196, 1);
    }
    for (const q of [-1, 1]) {
      b.box(f, 0.14, 0.3, d - 0.1, q * (w / 2 - 0.09), 0.32, 0.02, 0.04);
      b.cyl(f, 0.105, 0.105, d - 0.08, q * (w / 2 - 0.09), 0.62 - (d - 0.08) / 2, 0.02, 28, PI / 2);
      b.cyl('wood', 0.06, 0.06, 0.02, q * (w / 2 - 0.09), 0.61, d / 2 - 0.015, 24, PI / 2);
      b.ball('metal', 0.022, q * (w / 2 - 0.09), 0.62, d / 2, 1);
    }
  } else {
    b.box('wood', w - 0.06, 0.06, d - 0.06, 0, 0.09, 0, 0.012);
    for (const x of [-1, 1]) b.box('wood', 0.07, 0.1, d - 0.18, x * (w / 2 - 0.25), 0, 0, 0.01);
    b.box(f, w, 0.17, d, 0, 0.15, 0, 0.045);
    b.box(f, w, 0.42, 0.2, 0, 0.26, -d / 2 + 0.1, 0.065);
    for (const q of [-1, 1]) b.box(f, arm, 0.33, d, q * (w / 2 - arm / 2), 0.26, 0, 0.06);
  }
  const cw = iw / n;
  for (let k = 0; k < n; k++) {
    const x = (k - (n - 1) / 2) * cw;
    b.box(f, cw - 0.012, 0.13, d - 0.24, x, classic ? 0.35 : 0.31, 0.09, 0.05);
    b.soft(f, cw - 0.03, 0.05, d - 0.28, x, classic ? 0.455 : 0.41, 0.09, 0.28);
    if (!classic) b.soft(f, cw - 0.02, 0.42, 0.2, x, 0.42, -d / 2 + 0.27, 0.32, -0.16);
  }
  b.soft('fabric3', 0.45, 0.42, 0.16, -iw / 2 + 0.24, 0.46, -d / 2 + 0.41, 0.42, -0.28, 0.24);
  b.soft(v === 1 ? 'fabric' : 'fabric2', 0.48, 0.44, 0.16, iw / 2 - 0.26, 0.46, -d / 2 + 0.41, 0.42, -0.28, -0.2);
  b.soft('linen', 0.42, 0.3, 0.13, iw / 2 - 0.42, 0.46, -d / 2 + 0.53, 0.42, -0.36, -0.1);
  if (!classic) {
    // Throw folded over the arm
    b.box('fabric2', arm + 0.035, 0.022, 0.42, w / 2 - arm / 2, 0.585, 0.12, 0.01);
    b.box('fabric2', 0.02, 0.3, 0.42, w / 2 + 0.012, 0.3, 0.12, 0.009);
  }
}

function armchair(b: B, s: S, w: number, d: number, v: number) {
  const f: MatKey = v === 1 ? 'fabric3' : 'fabric2';
  if (s === 'newmodern') {
    b.cyl('metal', 0.2, 0.24, 0.05, 0, 0, 0, 36);
    b.cyl(f, w * 0.42, w * 0.38, 0.2, 0, 0.05, 0, 40);
    b.plan(f, arc(w * 0.33, w * 0.5, 1.95, 0), 0.52, 0, 0.14, 0, 0.07);
    b.plan(f, oval(w * 0.72, w * 0.76), 0.15, 0, 0.26, 0.04, 0.06);
    b.soft('linen', 0.38, 0.3, 0.13, 0, 0.42, -0.14, 0.42, -0.25);
  } else if (s === 'classic') {
    legs(b, s, w - 0.08, d - 0.06, 0.2, 0.05);
    b.box('wood', w - 0.08, 0.05, d - 0.08, 0, 0.18, 0, 0.015);
    b.box(f, w - 0.1, 0.12, d - 0.1, 0, 0.22, 0, 0.035);
    b.soft(f, w - 0.26, 0.17, d - 0.2, 0, 0.32, 0.05, 0.3);
    const sh = new THREE.Shape();
    const hw = w / 2 - 0.05;
    sh.moveTo(-hw, 0); sh.lineTo(hw, 0); sh.lineTo(hw, 0.6);
    sh.quadraticCurveTo(hw, 0.76, 0, 0.8); sh.quadraticCurveTo(-hw, 0.76, -hw, 0.6);
    b.face(f, sh, 0.13, 0, 0.3, -d / 2 + 0.02, 0.05);
    for (let y = 0; y < 3; y++) for (let k = 0; k < 3 - (y % 2); k++) b.ball('metal', 0.01, (k - (2 - (y % 2)) / 2) * 0.17, 0.62 + y * 0.12, -d / 2 + 0.155);
    for (const q of [-1, 1]) {
      b.box(f, 0.09, 0.42, 0.24, q * (w / 2 - 0.08), 0.58, -d / 2 + 0.2, 0.04);
      b.box(f, 0.11, 0.26, d - 0.14, q * (w / 2 - 0.09), 0.3, 0.02, 0.04);
      b.cyl(f, 0.07, 0.07, d - 0.16, q * (w / 2 - 0.09), 0.57 - (d - 0.16) / 2, 0.03, 22, PI / 2);
    }
  } else {
    // Open oak frame lounge chair
    for (const q of [-1, 1]) {
      const x = q * (w / 2 - 0.03);
      b.cyl('wood', 0.018, 0.014, 0.56, x, 0, d / 2 - 0.08, 12);
      b.cyl('wood', 0.018, 0.014, 0.6, x, 0, -d / 2 + 0.14, 12, -0.08);
      b.box('wood', 0.065, 0.026, d - 0.02, x, 0.55, 0.01, 0.012);
      b.box('wood', 0.025, 0.045, d - 0.18, x, 0.25, 0.02, 0.008);
    }
    b.box('wood', w - 0.06, 0.04, 0.03, 0, 0.26, d / 2 - 0.1, 0.008);
    b.box('wood', w - 0.06, 0.04, 0.03, 0, 0.25, -d / 2 + 0.16, 0.008);
    b.soft(f, w - 0.12, 0.17, d - 0.16, 0, 0.29, 0.03, 0.27);
    b.soft(f, w - 0.13, 0.54, 0.17, 0, 0.4, -d / 2 + 0.17, 0.28, -0.24);
    b.soft('linen', 0.4, 0.26, 0.11, 0, 0.46, -d / 2 + 0.3, 0.42, -0.3);
  }
}

function coffee(b: B, s: S, w: number, d: number, v: number) {
  if (s === 'modern') {
    b.plan('wood', oval(w, d, 0.62), 0.045, 0, 0.3, 0, 0.015);
    for (const q of [-1, 1]) b.box('wood', 0.05, 0.3, d * 0.62, q * w * 0.29, 0, 0, 0.02);
    b.plan('stone', oval(w * 0.42, w * 0.42), 0.035, w * 0.36, 0.42, d * 0.3, 0.01);
    b.cyl('wood2', 0.07, 0.12, 0.42, w * 0.36, 0, d * 0.3, 28);
  } else if (s === 'classic') {
    legs(b, s, w, d, 0.42, 0.07);
    b.box('wood', w - 0.08, 0.08, d - 0.08, 0, 0.34, 0, 0.01);
    b.box('metal', w - 0.07, 0.012, d - 0.07, 0, 0.36, 0, 0.003);
    b.plan('stone', oval(w, d, 0.4), 0.035, 0, 0.42, 0, 0.012);
    b.box('wood', w - 0.16, 0.025, d - 0.16, 0, 0.11, 0, 0.008);
  } else {
    b.plan('stone', oval(w * 0.78, d, 0.8), 0.06, -w * 0.1, 0.27, 0, 0.02);
    b.cyl('stone', d * 0.24, d * 0.24, 0.27, -w * 0.24, 0, 0, 36);
    b.cyl('stone', d * 0.17, d * 0.17, 0.27, w * 0.12, 0, 0, 36);
    b.cyl('metal', 0.23, 0.23, 0.025, w * 0.36, 0.38, d * 0.12, 40);
    b.cyl('metal', 0.03, 0.03, 0.38, w * 0.36, 0, d * 0.12, 16);
    b.cyl('metal', 0.14, 0.15, 0.015, w * 0.36, 0, d * 0.12, 32);
  }
  const y = s === 'classic' ? 0.455 : s === 'modern' ? 0.345 : 0.33;
  books(b, 3, -w * 0.2, y, d * 0.12);
  vase(b, s === 'modern' ? 'ceramic' : 'metal', 0.15, -w * 0.02, y, -d * 0.16, v ? 7 : 5);
  b.lathe('ceramic', [[0, 0], [0.04, 0], [0.1, 0.035], [0.105, 0.045], [0.04, 0.012], [0, 0.01]], -w * 0.3, y, -d * 0.2);
}

function chair(b: B, s: S, w: number, d: number, v: number) {
  if (s === 'modern') {
    for (const q of [-1, 1]) {
      b.cyl('wood', 0.015, 0.012, 0.45, q * (w / 2 - 0.05), 0, d / 2 - 0.05, 10);
      b.tube('wood', [[q * (w / 2 - 0.05), 0, -d / 2 + 0.05], [q * (w / 2 - 0.04), 0.4, -d / 2 + 0.06], [q * (w / 2 - 0.03), 0.7, -d / 2 + 0.11]], 0.014, 8);
    }
    b.tube('wood', [[-w / 2, 0.69, 0.05], [-w / 2 + 0.03, 0.72, -d / 2 + 0.12], [0, 0.77, -d / 2 + 0.02], [w / 2 - 0.03, 0.72, -d / 2 + 0.12], [w / 2, 0.69, 0.05]], 0.018, 28);
    b.box('wood', 0.1, 0.32, 0.013, 0, 0.44, -d / 2 + 0.05, 0.004, -0.06);
    b.box('wood', w - 0.06, 0.03, d - 0.08, 0, 0.415, 0, 0.012);
    b.soft(v ? 'fabric2' : 'fabric', w - 0.05, 0.055, d - 0.08, 0, 0.435, 0, 0.3);
  } else if (s === 'classic') {
    legs(b, s, w - 0.02, d - 0.02, 0.44, 0.04);
    b.box('wood', w - 0.03, 0.055, d - 0.04, 0, 0.4, 0, 0.012);
    b.soft('fabric2', w - 0.05, 0.1, d - 0.07, 0, 0.435, 0, 0.3);
    const back = oval(0.41, 0.48);
    b.face('wood', back, 0.045, 0, 0.8, -d / 2 + 0.005, 0.016);
    b.face('fabric2', oval(0.33, 0.4), 0.04, 0, 0.8, -d / 2 + 0.028, 0.018);
    b.ball('metal', 0.024, 0, 1.045, -d / 2 + 0.03);
    for (const q of [-1, 1]) b.box('wood', 0.03, 0.2, 0.03, q * 0.15, 0.44, -d / 2 + 0.03, 0.006);
  } else {
    for (const q of [-1, 1]) for (const e of [-1, 1]) b.cyl('metal', 0.012, 0.008, 0.42, q * 0.16, 0, e * 0.16, 10, e * 0.1, 0, -q * 0.1);
    b.plan(v ? 'leather' : 'fabric2', oval(w - 0.03, d - 0.04, 0.8), 0.1, 0, 0.39, 0, 0.04);
    b.plan(v ? 'leather' : 'fabric2', arc(w * 0.4, w * 0.52, 1.5, 0), 0.34, 0, 0.46, 0, 0.026);
    b.ring('metal', 0.18, 0.006, 0, 0.385, 0);
  }
}

function dining(b: B, s: S, w: number, d: number) {
  if (s === 'modern') {
    b.plan('wood', oval(w, d, 0.42), 0.045, 0, 0.705, 0, 0.016);
    for (const q of [-1, 1]) for (const e of [-1, 1]) b.box('wood', 0.055, 0.72, 0.09, q * w * 0.33, 0, e * d * 0.2, 0.018, e * -0.24, 0, 0);
    b.box('wood', w * 0.64, 0.06, 0.04, 0, 0.6, 0, 0.01);
  } else if (s === 'classic') {
    b.plan('wood', oval(w, d, 0.62), 0.045, 0, 0.71, 0, 0.018);
    b.plan('metal', oval(w - 0.05, d - 0.05, 0.62), 0.012, 0, 0.698, 0, 0.003);
    b.plan('wood', oval(w - 0.12, d - 0.12, 0.62), 0.08, 0, 0.62, 0, 0.01);
    for (const q of [-1, 1]) {
      b.lathe('wood', turned(0.6, 0.12), q * w * 0.24, 0.05, 0, 30);
      for (let k = 0; k < 4; k++) {
        const a = k * PI / 2 + PI / 4, x = q * w * 0.24;
        b.tube('wood', [[x, 0.22, 0], [x + Math.cos(a) * 0.14, 0.17, Math.sin(a) * 0.14], [x + Math.cos(a) * 0.29, 0.03, Math.sin(a) * 0.29]], 0.027, 12);
        b.ball('metal', 0.032, x + Math.cos(a) * 0.29, 0.032, Math.sin(a) * 0.29);
      }
    }
  } else {
    b.plan('stone', oval(w, d, 0.7), 0.05, 0, 0.7, 0, 0.02);
    for (const q of [-1, 1]) {
      const x = q * w * 0.22;
      b.cyl('wood', 0.19, 0.19, 0.68, x, 0.02, 0, 36);
      for (let k = 0; k < 24; k++) b.cyl('wood', 0.021, 0.021, 0.66, x + Math.cos(k * PI / 12) * 0.195, 0.03, Math.sin(k * PI / 12) * 0.195, 8);
      b.cyl('metal', 0.22, 0.23, 0.028, x, 0, 0, 36);
      b.cyl('metal', 0.215, 0.215, 0.015, x, 0.685, 0, 36);
    }
  }
  const y = 0.753;
  const plate = (x: number, z: number, ry: number) => {
    if (s !== 'modern') b.cyl('metal', 0.155, 0.155, 0.005, x, y, z, 32);
    b.lathe('ceramic', [[0, 0.004], [0.08, 0.004], [0.13, 0.016], [0.134, 0.021], [0.08, 0.011], [0, 0.011]], x, y, z, 28);
    b.box(s === 'modern' ? 'fabric2' : 'fabric3', 0.055, 0.012, 0.14, x, y + 0.014, z, 0.004, 0, ry);
    const c = Math.cos(ry), t = Math.sin(ry);
    b.lathe('glass', [[0, 0], [0.032, 0.002], [0.005, 0.008], [0.005, 0.08], [0.034, 0.11], [0.03, 0.17]], x + c * 0.16 - t * 0.08, y, z - t * 0.16 - c * 0.08, 14);
  };
  for (const x of [-0.7, 0, 0.7]) { plate(x, d / 2 - 0.2, 0); plate(x, -d / 2 + 0.2, PI); }
  plate(-w / 2 + 0.2, 0, PI / 2); plate(w / 2 - 0.2, 0, -PI / 2);
  vase(b, s === 'classic' ? 'metal' : 'ceramic', 0.2, 0, y, 0, 11);
  for (const q of [-1, 1]) {
    b.cyl('metal', 0.02, 0.035, 0.1, q * 0.32, y, 0, 16);
    b.cyl('paper', 0.011, 0.011, 0.17, q * 0.32, y + 0.1, 0, 10);
  }
}

function cabinet(b: B, s: S, w: number, d: number, h: number, doors: number, m: MatKey = 'wood') {
  const lift = s === 'classic' ? 0.12 : s === 'modern' ? 0.14 : 0.06;
  if (s === 'newmodern') b.box('metal', w - 0.1, lift, d - 0.08, 0, 0, 0, 0.003);
  else legs(b, s, w, d, lift, 0.06);
  b.box(m, w, h - lift, d - 0.025, 0, lift, -0.012, 0.008);
  for (let k = 0; k < doors; k++) {
    const dw = w / doors, x = (k - (doors - 1) / 2) * dw;
    if (s === 'newmodern') {
      const flutes = Math.round(dw / 0.034);
      for (let q = 0; q < flutes; q++) b.cyl(m, 0.015, 0.015, h - lift - 0.04, x - dw / 2 + (q + 0.5) * (dw / flutes), lift + 0.02, d / 2 - 0.024, 8);
      if (k) b.box('metal', 0.008, h - lift - 0.03, 0.034, x - dw / 2, lift + 0.015, d / 2 - 0.022, 0.002);
    } else front(b, s, m, dw - 0.014, h - lift - 0.04, x, lift + 0.02, d / 2 - 0.025, k % 2 ? -1 : 1);
  }
  b.box(s === 'modern' ? m : 'stone', w + 0.025, 0.025, d + 0.015, 0, h, 0, 0.006);
}

function bed(b: B, s: S, w: number, d: number, v: number) {
  const head: MatKey = v === 0 ? 'fabric2' : v === 1 ? 'fabric3' : 'fabric';
  if (s === 'modern') {
    b.box('wood', w + 0.1, 0.1, d, 0, 0.16, 0, 0.02);
    for (const q of [-1, 1]) for (const e of [-1, 1]) b.cyl('wood', 0.03, 0.022, 0.17, q * (w / 2 - 0.12), 0, e * (d / 2 - 0.18), 14);
    b.box('wood', w + 0.14, 0.08, 0.05, 0, 0.9, -d / 2 + 0.02, 0.02);
    for (let k = 0; k < 15; k++) b.box('wood', 0.028, 0.72, 0.025, (k - 7) * ((w + 0.04) / 14), 0.2, -d / 2 + 0.02, 0.008);
    b.soft(head, w * 0.48, 0.42, 0.13, -w * 0.25, 0.46, -d / 2 + 0.12, 0.25, -0.05);
    b.soft(head, w * 0.48, 0.42, 0.13, w * 0.25, 0.46, -d / 2 + 0.12, 0.25, -0.05);
  } else if (s === 'classic') {
    b.box('wood', w + 0.08, 0.2, d, 0, 0.12, 0, 0.025);
    b.box('metal', w + 0.09, 0.014, d + 0.004, 0, 0.27, 0, 0.004);
    const sh = new THREE.Shape(), hw = w / 2 + 0.06;
    sh.moveTo(-hw, 0); sh.lineTo(hw, 0); sh.lineTo(hw, 0.72);
    sh.bezierCurveTo(hw * 0.75, 0.74, hw * 0.62, 1.06, 0, 1.08);
    sh.bezierCurveTo(-hw * 0.62, 1.06, -hw * 0.75, 0.74, -hw, 0.72);
    b.face('wood', sh, 0.07, 0, 0.3, -d / 2 - 0.02, 0.025);
    const inner = new THREE.Shape(sh.getPoints(20).map((p) => new THREE.Vector2(p.x * 0.91, p.y * 0.91)));
    b.face(head, inner, 0.08, 0, 0.33, -d / 2 + 0.02, 0.032);
    for (let y = 0; y < 4; y++) for (let k = 0; k < 7 - (y % 2); k++) {
      const x = (k - (6 - (y % 2)) / 2) * (w / 7.6);
      if (Math.abs(x) < hw * (y > 2 ? 0.52 : 0.9)) b.ball('metal', 0.012, x, 0.72 + y * 0.15, -d / 2 + 0.102);
    }
    for (const q of [-1, 1]) {
      b.lathe('wood', turned(1.08, 0.05), q * hw, 0, -d / 2 + 0.03, 20);
      b.ball('metal', 0.045, q * hw, 1.12, -d / 2 + 0.03);
      b.lathe('wood', turned(0.62, 0.05), q * hw, 0, d / 2 - 0.02, 20);
      b.ball('metal', 0.04, q * hw, 0.66, d / 2 - 0.02);
    }
    b.box('wood', w + 0.02, 0.32, 0.045, 0, 0.25, d / 2 - 0.02, 0.016);
  } else {
    b.box('metal', w - 0.1, 0.09, d - 0.2, 0, 0, 0, 0.004);
    b.box(head, w + 0.1, 0.24, d, 0, 0.09, 0, 0.075);
    const total = w + 0.62, n = Math.round(total / 0.165);
    for (let k = 0; k < n; k++) b.box(head, total / n - 0.003, 1.02, 0.12, (k - (n - 1) / 2) * (total / n), 0.12, -d / 2 + 0.03, 0.05);
    b.box('metal', total + 0.03, 0.018, 0.1, 0, 1.14, -d / 2 + 0.02, 0.004);
  }
  const top = 0.52;
  b.box('linen', w, 0.25, d - 0.12, 0, 0.27, 0.03, 0.07);
  b.drape('linen', w - 0.02, d - 0.66, top + 0.035, -d / 2 + 0.6, s === 'classic' ? 0.22 : 0.27, 0.017, s !== 'classic');
  b.drape('linen', w - 0.01, 0.26, top + 0.062, -d / 2 + 0.55, 0.2, 0.01, false);
  b.drape(v === 0 ? 'fabric3' : 'fabric2', w, 0.55, top + 0.068, d / 2 - 0.66, 0.25, 0.018, false);
  for (const q of [-1, 1]) {
    b.soft('linen', w * 0.44, 0.17, 0.44, q * w * 0.24, 0.53, -d / 2 + 0.38, 0.4, 0.5);
    b.soft('linen', w * 0.42, 0.16, 0.4, q * w * 0.24, 0.56, -d / 2 + 0.5, 0.4, 0.62);
  }
  b.soft(v === 0 ? 'fabric2' : 'fabric', w * 0.34, 0.27, 0.13, 0, 0.59, -d / 2 + 0.67, 0.42, -0.42);
}

function hangers(b: B, w: number, y: number, z: number) {
  const ms: MatKey[] = ['linen', 'fabric2', 'fabric', 'black', 'fabric3', 'paper', 'leather'];
  b.cyl('metal', 0.012, 0.012, w, 0, y - w / 2, z, 10, 0, 0, PI / 2);
  for (let x = -w / 2 + 0.05; x < w / 2 - 0.04; x += 0.045 + b.rnd() * 0.035) {
    const h = 0.68 + b.rnd() * 0.34;
    b.soft(ms[Math.floor(b.rnd() * ms.length)], 0.035, h, 0.4, x, y - h - 0.03, z, 0.6, 0, (b.rnd() - 0.5) * 0.18);
    b.ring('metal', 0.018, 0.003, x, y + 0.004, z, 0, PI / 2);
  }
}

function tallCore(b: B, w: number, d: number, h: number) {
  b.cutBox('cap', -w / 2 + 0.02, w / 2 - 0.02, 0.05, h - 0.02, -d / 2 + 0.02, d / 2 - 0.04);
}

function plant(b: B, s: S, w: number, v: number) {
  const ph = v ? 0.34 : 0.4, pr = Math.min(w * 0.42, 0.21);
  if (s === 'classic') b.lathe('pot', [[0, 0], [pr * 0.75, 0], [pr * 0.72, 0.04], [pr * 0.35, 0.08], [pr * 0.5, ph * 0.4], [pr, ph * 0.72], [pr * 0.86, ph * 0.86], [pr * 1.12, ph], [pr * 0.9, ph], [pr * 0.8, ph * 0.9], [0, ph * 0.9]], 0, 0, 0, 32);
  else if (s === 'modern') b.lathe('pot', [[0, 0], [pr * 0.7, 0], [pr * 1.02, ph * 0.35], [pr, ph], [pr * 0.88, ph], [pr * 0.86, ph * 0.88], [0, ph * 0.88]], 0, 0, 0, 32);
  else { b.cyl('pot', pr, pr * 0.8, ph, 0, 0, 0, 36); b.cyl('metal', pr * 1.01, pr * 1.01, 0.02, 0, ph - 0.05, 0, 36); }
  b.cyl('soil', pr * 0.86, pr * 0.86, 0.012, 0, ph - 0.004, 0, 24);
  const big = w > 0.5;
  const n = big ? 13 : 9;
  for (let k = 0; k < n; k++) {
    const a = k * 2.399 + b.rnd() * 0.4, t = k / n;
    if (s === 'modern' && big) {
      // Slender tree with broad leaves
      const h = 0.75 + t * 0.95, r = 0.13 + 0.16 * Math.sin(t * PI);
      const q: P3 = [Math.cos(a) * r, h, Math.sin(a) * r];
      b.tube('soil', [[0, h - 0.16, 0], [q[0] * 0.5, h - 0.05, q[2] * 0.5], q], 0.006, 5);
      for (let m = 0; m < 4; m++) b.leaf('leaf', 0.24 + b.rnd() * 0.09, 0.15, q[0], q[1] - m * 0.03, q[2], PI / 2 - a + (m - 1.5) * 1.1, 0.6 - m * 0.12, 1.2);
    } else {
      const h = (big ? 0.62 : 0.32) + (1 - t) * (big ? 0.75 : 0.38);
      const r = 0.07 + t * (big ? 0.26 : 0.16);
      const q: P3 = [Math.cos(a) * r, ph + h, Math.sin(a) * r];
      b.tube('leaf', [[Math.cos(a) * 0.03, ph - 0.03, Math.sin(a) * 0.03], [q[0] * 0.4, ph + h * 0.6, q[2] * 0.4], q], 0.006, 7);
      const narrow = s === 'classic';
      b.leaf('leaf', big ? 0.52 : 0.3, narrow ? 0.09 : big ? 0.23 : 0.14, q[0], q[1], q[2], PI / 2 - a, 0.95, 1.7);
      if (narrow) for (const e of [-0.5, 0.5, -0.9, 0.9]) b.leaf('leaf', big ? 0.4 : 0.24, 0.05, q[0], q[1], q[2], PI / 2 - a + e, 0.8, 1.7);
    }
  }
  if (s === 'modern' && big) b.tube('soil', [[0, ph - 0.05, 0], [0.03, 0.9, 0.02], [-0.02, 1.35, 0], [0.01, 1.66, 0]], 0.019, 14);
}

function vanity(b: B, s: S, w: number, d: number, v: number) {
  const h = 0.8;
  if (v === 1) b.box('stone', w, 0.08, d, 0, h - 0.06, 0, 0.012);
  else {
    if (s === 'classic') legs(b, s, w, d, 0.2, 0.05);
    const y = s === 'classic' ? 0.18 : 0.38;
    b.box('cab2', w - 0.02, h - y - 0.02, d - 0.03, 0, y, -0.01, 0.006);
    for (const q of [-1, 1]) front(b, s, 'cab2', w / 2 - 0.02, h - y - 0.05, (q * w) / 4, y + 0.015, d / 2 - 0.022, q > 0 ? -1 : 1);
    b.box('stone', w, 0.035, d, 0, h - 0.015, 0, 0.006);
  }
  const R = Math.min(w * 0.3, d * 0.4);
  b.lathe('ceramic', [[0, 0], [R * 0.6, 0], [R * 0.95, 0.07], [R, 0.115], [R * 0.93, 0.115], [R * 0.82, 0.06], [R * 0.3, 0.025], [0, 0.022]], 0, h + 0.02, 0.02, 36);
  const z = -d / 2 + 0.055;
  b.cyl('metal', 0.013, 0.016, 0.23, 0, h + 0.02, z, 14);
  b.tube('metal', [[0, h + 0.235, z], [0, h + 0.26, z + 0.04], [0, h + 0.23, z + 0.14]], 0.011, 10);
  b.cyl('ceramic', 0.026, 0.03, 0.11, w * 0.38, h + 0.02, z + 0.03, 16);
  b.cyl('metal', 0.009, 0.009, 0.045, w * 0.38, h + 0.13, z + 0.03, 8);
  if (w > 0.6) b.soft('linen', 0.2, 0.06, 0.13, -w * 0.38, h + 0.02, 0.03, 0.35);
  b.mode = 'high';
  mirror(b, s, Math.min(w, 0.75), 0.95, -d / 2 + 0.025);
  b.box('light', Math.min(w, 0.75) * 0.6, 0.02, 0.04, 0, 1.98, -d / 2 + 0.06, 0.004);
  b.mode = 'low';
}

function mirror(b: B, s: S, w: number, y: number, z = 0) {
  if (s === 'classic') {
    b.face('metal', oval(w, 0.96), 0.03, 0, y + 0.52, z - 0.012, 0.01);
    b.face('mirror', oval(w - 0.09, 0.87), 0.02, 0, y + 0.52, z + 0.012, 0.002);
    for (let k = 0; k < 5; k++) b.ball('metal', 0.025 + (k === 2 ? 0.02 : 0), (k - 2) * 0.07, y + 1 + (k === 2 ? 0.02 : -Math.abs(k - 2) * 0.008), z + 0.01);
  } else if (s === 'modern') {
    b.box('metal', w, 0.92, 0.02, 0, y + 0.06, z, 0.008);
    b.box('mirror', w - 0.024, 0.896, 0.01, 0, y + 0.072, z + 0.01, 0.003);
  } else {
    b.face('metal', oval(w, 0.98, 0.72), 0.025, 0, y + 0.52, z - 0.01, 0.006);
    b.face('mirror', oval(w - 0.03, 0.95, 0.72), 0.02, 0, y + 0.52, z + 0.002, 0.002);
  }
}

function tub(b: B, s: S, w: number, d: number) {
  const rings: [number, number, number][] = [[0.8, 0, 0.62], [0.88, 0.1, 0.5], [0.97, 0.4, 0.42], [1, 0.56, 0.4], [0.95, 0.57, 0.4], [0.88, 0.5, 0.42], [0.78, 0.22, 0.5], [0.66, 0.15, 0.6], [0.001, 0.14, 1]];
  const n = 48, pos: number[] = [], idx: number[] = [];
  for (const [k, y, p] of rings) for (let a = 0; a <= n; a++) {
    const t = (a / n) * PI * 2, f = (q: number) => Math.sign(q) * Math.abs(q) ** (s === 'classic' ? 0.8 : p);
    pos.push((f(Math.cos(t)) * w * k) / 2, y + (s === 'classic' ? 0.08 + (k > 0.9 ? Math.abs(Math.cos(t)) * 0.05 : 0) : 0), (f(Math.sin(t)) * (d - (1 - k) * 0.6)) / 2);
  }
  for (let r = 0; r < rings.length - 1; r++) for (let a = 0; a < n; a++) {
    const q = r * (n + 1) + a;
    idx.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  b.add(g, 'ceramic');
  if (s === 'classic') for (const q of [-1, 1]) for (const e of [-1, 1]) b.ball('metal', 0.05, q * w * 0.3, 0.05, e * d * 0.24);
  if (s === 'newmodern') b.plan('stone', oval(w * 0.84, d * 0.8, 0.6), 0.04, 0, 0, 0, 0.01);
  b.box('wood', 0.16, 0.022, d + 0.04, w * 0.12, 0.6, 0, 0.007);
  b.soft('linen', 0.13, 0.05, 0.2, w * 0.12, 0.62, 0.1, 0.4);
  b.cyl('ceramic', 0.024, 0.024, 0.07, w * 0.12, 0.62, -0.12, 14);
  const x = -w / 2 + 0.05;
  b.tube('metal', [[x, 0.55, 0], [x, 0.8, 0], [x + 0.06, 0.85, 0], [x + 0.16, 0.8, 0]], 0.013, 16);
  for (const q of [-1, 1]) b.cyl('metal', 0.018, 0.018, 0.045, x, 0.6, q * 0.1, 14);
}

function wc(b: B, d: number) {
  b.box('ceramic', 0.38, 0.4, 0.17, 0, 0.4, -d / 2 + 0.09, 0.03);
  b.box('ceramic', 0.39, 0.03, 0.18, 0, 0.79, -d / 2 + 0.09, 0.012);
  b.cyl('metal', 0.022, 0.022, 0.012, 0, 0.82, -d / 2 + 0.09, 16);
  b.plan('ceramic', oval(0.25, 0.46, 0.8), 0.34, 0, 0, 0.03, 0.03);
  b.plan('ceramic', oval(0.37, 0.48, 0.86), 0.09, 0, 0.32, 0.06, 0.03);
  b.plan('ceramic', oval(0.36, 0.46, 0.86), 0.025, 0, 0.415, 0.06, 0.01);
}

function pendant(b: B, s: S, w: number, v: number) {
  b.mode = 'high';
  if (v === 1) {
    if (s === 'classic') {
      b.cyl('metal', 0.06, 0.06, 0.03, 0, 2.85, 0);
      b.lathe('shade', [[0.03, 0], [0.16, 0.03], [0.21, 0.12], [0.2, 0.17]], 0, 2.66, 0, 32);
      b.ring('metal', 0.205, 0.011, 0, 2.82, 0);
    } else if (s === 'modern') b.cyl('shade', w * 0.4, w * 0.4, 0.1, 0, 2.78, 0, 40);
    else { b.cyl('metal', w * 0.36, w * 0.36, 0.035, 0, 2.85, 0, 40); b.cyl('light', w * 0.31, w * 0.31, 0.03, 0, 2.825, 0, 40); }
    b.mode = 'low';
    return;
  }
  b.cyl('metal', 0.06, 0.06, 0.025, 0, 2.87, 0);
  b.cyl('metal', 0.007, 0.007, 0.8, 0, 2.08, 0, 8);
  if (s === 'classic') {
    b.lathe('metal', turned(0.42, 0.055), 0, 1.84, 0);
    b.ball('metal', 0.06, 0, 1.85, 0);
    for (let k = 0; k < 8; k++) {
      const a = (k * PI) / 4, R = w * 0.42, c = Math.cos(a), q = Math.sin(a);
      b.tube('metal', [[0, 1.98, 0], [c * R * 0.45, 1.83, q * R * 0.45], [c * R * 0.9, 1.86, q * R * 0.9], [c * R, 1.98, q * R]], 0.012, 18);
      b.cyl('metal', 0.04, 0.018, 0.03, c * R, 1.97, q * R, 14);
      b.cyl('paper', 0.013, 0.013, 0.08, c * R, 2.0, q * R, 10);
      b.ball('light', 0.019, c * R, 2.105, q * R, 1.7);
      for (let n = 0; n < 3; n++) b.ball('glass', 0.018, c * R * (0.4 + n * 0.25), 1.79, q * R * (0.4 + n * 0.25), 1.8);
    }
  } else if (s === 'modern') {
    b.lathe('shade', [[0.04, 0.24], [w * 0.2, 0.22], [w * 0.38, 0.12], [w * 0.42, 0]], 0, 1.86, 0, 48);
    b.ball('light', 0.055, 0, 1.94, 0);
  } else {
    for (const [R, y, o] of [[0.42, 1.92, 0], [0.31, 2.08, 0.07], [0.2, 2.22, -0.05]]) {
      b.ring('metal', w * R, 0.016, o, y, 0);
      b.ring('light', w * R - 0.017, 0.008, o, y, 0);
    }
  }
  b.mode = 'low';
}

function stairs(b: B, w: number, d: number) {
  // Local frame: entrance landing at -z; first flight rises away on +x, second returns on -x.
  const fw = 1.12, z0 = -d / 2 + 1.35, n = 9, run = (d - 2.55) / n, rise = 2.9 / 20;
  for (let k = 0; k < n; k++) {
    const top = rise * (k + 1);
    b.cutBox('floorCore', w / 2 - fw, w / 2, 0, top, z0 + k * run, z0 + (k + 1) * run);
    const t2 = 1.45 + rise * (k + 1), zb = z0 + (n - k) * run;
    b.cutBox('floorCore', -w / 2, -w / 2 + fw, t2 - 0.26, t2, zb - run, zb);
  }
  b.cutBox('floorCore', -w / 2, w / 2, 1.27, 1.45, z0 + n * run, d / 2);
  for (let k = 0; k <= n; k += 1) {
    const z = z0 + k * run, y = rise * (k + 0.5);
    b.cyl('metal', 0.011, 0.011, 0.88, w / 2 - fw - 0.05, y, z, 8);
  }
  const za = z0, zb = z0 + n * run;
  b.tube('metal', [[w / 2 - fw - 0.05, 0.95, za], [w / 2 - fw - 0.05, 0.95 + rise * n * 0.5, (za + zb) / 2], [w / 2 - fw - 0.05, 0.95 + rise * n, zb]], 0.024, 6);
}

export function placeFurniture(b: B, s: S, items: Item[]) {
  for (const o of items) {
    const { k, w, d, v } = o;
    if (!['rug', 'pendant', 'art', 'mirror', 'kitchen', 'stairs', 'towels'].includes(k)) {
      b.at(o.x, o.z, o.r, () => {
        const g = new THREE.PlaneGeometry(w + 0.42, d + 0.42).rotateX(-PI / 2).translate(0, 0.03, 0);
        b.add(g, 'contact', 'keep');
      });
    }
    b.at(o.x, o.z, o.r, () => {
      switch (k) {
        case 'kitchen': kitchen(b, s); break;
        case 'sofa': sofa(b, s, w, d, v); break;
        case 'armchair': armchair(b, s, w, d, v); break;
        case 'coffee': coffee(b, s, w, d, v); break;
        case 'chair': chair(b, s, w, d, v); break;
        case 'dining': dining(b, s, w, d); break;
        case 'bed': bed(b, s, w, d, v); break;
        case 'plant': plant(b, s, w, v); break;
        case 'vanity': vanity(b, s, w, d, v); break;
        case 'tub': tub(b, s, w, d); break;
        case 'wc': wc(b, d); break;
        case 'pendant': pendant(b, s, w, v); break;
        case 'stairs': stairs(b, w, d); break;
        case 'side': case 'terraceTable':
          b.cyl(s === 'modern' ? 'wood' : 'stone', w / 2, w / 2, 0.028, 0, 0.5, 0, 36);
          if (s === 'classic') b.lathe('wood', turned(0.5, 0.055), 0, 0, 0);
          else b.cyl(s === 'modern' ? 'wood' : 'metal', 0.022, 0.022, 0.5, 0, 0, 0, 14);
          b.cyl(s === 'modern' ? 'wood' : 'metal', w * 0.32, w * 0.34, 0.02, 0, 0, 0, 32);
          if (k === 'side') { tableLamp(b, s, 0, 0.528, -0.03); } else {
            b.cyl('ceramic', 0.034, 0.026, 0.06, 0.07, 0.528, 0.05, 18);
            b.cyl('ceramic', 0.034, 0.026, 0.06, -0.08, 0.528, -0.04, 18);
          }
          break;
        case 'console':
          if (s === 'classic') { legs(b, s, w, d, 0.76, 0.05); b.box('wood', w - 0.04, 0.09, d - 0.03, 0, 0.68, 0, 0.01); b.box('metal', w - 0.03, 0.012, d - 0.02, 0, 0.7, 0, 0.003); }
          else if (s === 'modern') for (const q of [-1, 1]) b.box('wood', 0.04, 0.78, d, q * (w / 2 - 0.02), 0, 0, 0.012);
          else for (const q of [-1, 1]) { b.cyl('stone', 0.09, 0.09, 0.76, q * w * 0.3, 0.02, 0, 32); b.cyl('metal', 0.1, 0.1, 0.02, q * w * 0.3, 0, 0, 32); }
          b.box(s === 'modern' ? 'wood' : 'stone', w, 0.035, d, 0, 0.77, 0, 0.012);
          tableLamp(b, s, -w * 0.34, 0.805, 0);
          vase(b, 'ceramic', 0.22, w * 0.3, 0.805, 0, 8);
          books(b, 3, 0.05, 0.805, 0);
          break;
        case 'media':
          cabinet(b, s, w, d, 0.48, 4);
          b.box('screen', w * 0.6, w * 0.34, 0.03, 0, 0.6, -d / 2 + 0.08, 0.006);
          b.box('black', w * 0.24, 0.1, 0.14, 0, 0.505, -d / 2 + 0.1, 0.006);
          vase(b, 'ceramic', 0.2, -w * 0.41, 0.505, 0, 6);
          books(b, 4, w * 0.41, 0.505, 0.02);
          break;
        case 'feature':
          // Hearth wall: stone surround, live ember glow, chimney breast above
          b.box('stone', w, 0.09, d + 0.12, 0, 0, 0.04, 0.012);
          b.cutBox(s === 'newmodern' ? 'stone' : s === 'classic' ? 'trim' : 'wall', -w / 2 + 0.3, w / 2 - 0.3, 1.16, 2.9, -d / 2, d / 2 - 0.1);
          for (const q of [-1, 1]) {
            b.box(s === 'modern' ? 'wood' : 'stone', 0.42, 1.03, d, q * (w / 2 - 0.27), 0.09, 0, 0.012);
            if (s === 'classic') { b.lathe('trim', turned(0.98, 0.075), q * (w / 2 - 0.2), 0.1, d / 2 + 0.03); b.box('metal', 0.26, 0.012, 0.012, q * (w / 2 - 0.27), 0.82, d / 2 + 0.002, 0.002); }
            for (let n = 0; n < 3; n++) b.box(n % 2 ? 'wood2' : 'wood', 0.09, 0.09, 0.2, q * 0.13 * n * 0.6, 0.12 + (n === 1 ? 0.07 : 0), 0, 0.03, 0, 0.7 * q);
          }
          b.box('stone', w - 0.96, 0.32, d, 0, 0.8, 0, 0.01);
          b.box('black', w - 0.96, 0.71, 0.05, 0, 0.09, -d / 2 + 0.05, 0.003);
          for (let n = 0; n < 7; n++) b.soft('light', 0.09, 0.17 + b.rnd() * 0.16, 0.05, (n - 3) * 0.085, 0.19, 0.02 * (n % 2), 1);
          b.box(s === 'modern' ? 'wood' : s === 'classic' ? 'trim' : 'metal', w + 0.08, 0.05, d + 0.1, 0, 1.12, 0.03, 0.012);
          vase(b, 'ceramic', 0.22, -w * 0.38, 1.17, 0.02, 9);
          books(b, 3, w * 0.35, 1.17, 0.03);
          b.mode = 'high';
          mirror(b, s, 0.95, 1.4, d / 2 - 0.08);
          b.mode = 'low';
          break;
        case 'sideboard':
          cabinet(b, s, w, d, 0.78, 3);
          tableLamp(b, s, -w * 0.36, 0.805, 0);
          vase(b, 'ceramic', 0.24, w * 0.34, 0.805, 0, 9);
          b.lathe(s === 'modern' ? 'wood2' : 'metal', [[0, 0], [0.05, 0], [0.15, 0.05], [0.155, 0.06], [0.05, 0.015], [0, 0.012]], 0.04, 0.805, 0);
          break;
        case 'night':
          cabinet(b, s, w, d, 0.5, 1);
          tableLamp(b, s, -0.05, 0.525, -0.04);
          books(b, 2, 0.09, 0.525, 0.09);
          break;
        case 'wardrobe': {
          b.mode = 'tall';
          const h = 2.35, n = Math.round(w / 0.5);
          b.box('cab2', w, h, d - 0.03, 0, 0, -0.015, 0.006);
          for (let q = 0; q < n; q++) front(b, s, s === 'classic' ? 'wood' : 'cab', w / n - 0.012, h - 0.12, (q - (n - 1) / 2) * (w / n), 0.08, d / 2 - 0.032, q % 2 ? -1 : 1, true);
          if (s === 'classic') { b.box('wood', w + 0.07, 0.05, d + 0.05, 0, h, 0, 0.018); b.box('metal', w + 0.03, 0.015, d + 0.02, 0, h - 0.02, 0, 0.004); }
          b.mode = 'low';
          tallCore(b, w, d, h);
          break;
        }
        case 'closet': {
          b.mode = 'tall';
          const h = 2.4, bays = w > 1.5 ? 3 : 2;
          b.box('wood', w, h, 0.02, 0, 0, -d / 2 + 0.01, 0.002);
          for (let q = 0; q <= bays; q++) b.box('wood', 0.025, h, d, -w / 2 + 0.0125 + (q * (w - 0.025)) / bays, 0, 0, 0.004);
          for (const y of [0.06, 0.32, 1.95, 2.36]) b.box('wood', w - 0.02, 0.025, d - 0.01, 0, y, 0, 0.004);
          for (let q = 0; q < bays; q++) {
            const x = -w / 2 + ((q + 0.5) * w) / bays;
            b.soft('linen', 0.26, 0.1, 0.3, x, 0.34, 0, 0.3);
            b.box(q % 2 ? 'leather' : 'paper', 0.34, 0.19, 0.3, x, 1.98, 0, 0.02);
            b.box('light', w / bays - 0.08, 0.008, 0.012, x, 1.938, d / 2 - 0.04, 0.002);
            for (const e of [-0.09, 0.09]) b.soft('leather', 0.08, 0.09, 0.25, x + e, 0.085, 0.05, 0.6);
          }
          b.mode = 'low';
          b.shift(-w / 2 + w / bays / 2, w / bays, bays, () => hangers(b, w / bays - 0.05, 1.5, 0));
          break;
        }
        case 'desk':
          if (s === 'newmodern') for (const q of [-1, 1]) b.cyl('metal', 0.018, 0.018, 0.72, q * (w / 2 - 0.08), 0, 0, 12);
          else legs(b, s, w, d, 0.72, 0.05);
          b.box('wood', w, 0.035, d, 0, 0.72, 0, 0.012);
          b.box('wood', w - 0.12, 0.09, d - 0.08, 0, 0.635, -0.02, 0.008);
          b.box('steel', 0.32, 0.014, 0.22, 0, 0.755, 0.03, 0.005);
          b.box('screen', 0.32, 0.2, 0.01, 0, 0.765, -0.1, 0.004, -0.2);
          tableLamp(b, s, -w * 0.38, 0.755, -0.08);
          books(b, 3, w * 0.34, 0.755, 0);
          break;
        case 'bookcase': {
          b.mode = 'tall';
          const h = 2.0;
          b.box('wood', w, h, 0.015, 0, 0, -d / 2 + 0.01, 0.002);
          for (const q of [-1, 1]) b.box(s === 'newmodern' ? 'metal' : 'wood', 0.025, h, d, q * (w / 2 - 0.012), 0, 0, 0.004);
          for (let y = 0; y < 6; y++) {
            b.box('wood', w - 0.03, 0.025, d, 0, 0.05 + y * 0.38, 0, 0.004);
            if (y < 5) {
              books(b, 9 + (y % 3) * 3, -w / 2 + 0.05, 0.076 + y * 0.38, 0.02, false);
              if (y % 2) vase(b, 'ceramic', 0.16, w * 0.32, 0.076 + y * 0.38, 0.02);
              else books(b, 3, w * 0.28, 0.076 + y * 0.38, 0.02);
            }
          }
          b.mode = 'low';
          break;
        }
        case 'bench':
          legs(b, s, w, d, 0.36, 0.06);
          b.box('wood', w, 0.045, d, 0, 0.34, 0, 0.012);
          b.soft('fabric2', w - 0.02, 0.11, d - 0.01, 0, 0.375, 0, 0.18);
          if (s === 'classic') for (let q = 0; q < 12; q++) b.ball('metal', 0.007, (q - 5.5) * (w / 12.5), 0.38, d / 2 + 0.003);
          break;
        case 'pouf':
          b.cyl(s === 'modern' ? 'wood' : 'metal', w * 0.38, w * 0.38, 0.05, 0, 0, 0, 32);
          b.soft('fabric3', w, 0.38, w, 0, 0.04, 0, 1);
          if (s === 'classic') b.ball('metal', 0.018, 0, 0.42, 0);
          break;
        case 'rug': {
          b.box('paper', w, 0.014, d, 0, 0.003, 0, 0.002);
          b.add(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2).translate(0, 0.0185, 0), v === 0 ? 'rug0' : v === 1 ? 'rug1' : 'rug2', 'keep');
          if (s === 'classic') for (let q = 0; q < d / 0.035; q++) for (const e of [-1, 1]) b.box('paper', 0.055, 0.004, 0.012, e * (w / 2 + 0.024), 0.004, -d / 2 + 0.02 + q * 0.035, 0);
          break;
        }
        case 'lamp':
          b.cyl(s === 'newmodern' ? 'stone' : 'metal', 0.14, 0.15, 0.03, 0, 0, 0, 36);
          if (s === 'modern') {
            for (let q = 0; q < 3; q++) b.cyl('wood', 0.011, 0.014, 1.32, Math.cos(q * 2.1) * 0.09, 0, Math.sin(q * 2.1) * 0.09, 10, -Math.sin(q * 2.1) * 0.13, 0, Math.cos(q * 2.1) * 0.13);
            b.cyl('shade', 0.17, 0.21, 0.27, 0, 1.3, 0, 40);
          } else if (s === 'classic') {
            b.lathe('metal', turned(1.35, 0.045), 0, 0.02, 0);
            b.lathe('shade', [[0.25, 0], [0.2, 0.07], [0.15, 0.22], [0.13, 0.29]], 0, 1.33, 0, 40);
            b.ring('metal', 0.25, 0.007, 0, 1.33, 0);
          } else {
            b.tube('metal', [[0, 0, 0], [0, 1.2, 0], [-0.1, 1.55, 0], [-0.35, 1.6, 0], [-0.48, 1.46, 0]], 0.013, 28);
            b.ball('light', 0.12, -0.48, 1.35, 0);
          }
          break;
        case 'terraceChair':
          legs(b, s, w, d, 0.36, 0.05, s === 'modern' ? 'wood' : 'metal');
          b.box(s === 'modern' ? 'wood' : 'metal', w, 0.03, d, 0, 0.33, 0, 0.01);
          b.soft('linen', w - 0.06, 0.13, d - 0.08, 0, 0.35, 0.02, 0.26);
          b.soft(s === 'classic' ? 'fabric3' : 'linen', w - 0.1, 0.42, 0.14, 0, 0.44, -d / 2 + 0.12, 0.28, -0.22);
          b.tube(s === 'modern' ? 'wood' : 'metal', [[-w / 2 + 0.02, 0.56, d / 2 - 0.05], [-w / 2 + 0.02, 0.6, -0.05], [-w / 2 + 0.08, 0.76, -d / 2 + 0.04], [0, 0.86, -d / 2], [w / 2 - 0.08, 0.76, -d / 2 + 0.04], [w / 2 - 0.02, 0.6, -0.05], [w / 2 - 0.02, 0.56, d / 2 - 0.05]], 0.015, 36);
          for (const q of [-1, 1]) b.cyl(s === 'modern' ? 'wood' : 'metal', 0.013, 0.013, 0.24, q * (w / 2 - 0.02), 0.34, d / 2 - 0.05, 10);
          break;
        case 'planter':
          b.box('pot', w, 0.36, d, 0, 0, 0, 0.02);
          b.box('soil', w - 0.04, 0.012, d - 0.04, 0, 0.352, 0, 0.002);
          for (let q = 0; q < w * 64; q++) b.leaf(q % 11 === 0 ? 'fabric3' : 'leaf', 0.2 + b.rnd() * 0.24, 0.045, (b.rnd() - 0.5) * (w - 0.1), 0.35, (b.rnd() - 0.5) * (d - 0.08), b.rnd() * 6.3, 1.35, 0.7 + b.rnd() * 0.7);
          break;
        case 'art': {
          b.mode = 'high';
          const h = 0.76;
          b.box(s === 'classic' ? 'metal' : 'frame', w, h, 0.03, 0, 1.22, 0, 0.007);
          b.box('paper', w - 0.045, h - 0.045, 0.01, 0, 1.2425, 0.013, 0.001);
          const g = new THREE.PlaneGeometry(w - 0.16, h - 0.16).translate(0, 1.6, 0.0195);
          const uv = g.getAttribute('uv');
          for (let q = 0; q < uv.count; q++) uv.setX(q, (uv.getX(q) + v) / 3);
          b.add(g, 'art', 'keep');
          b.mode = 'low';
          break;
        }
        case 'mirror': b.mode = 'high'; mirror(b, s, w, 0.98); b.mode = 'low'; break;
        case 'towels':
          b.cyl('metal', 0.011, 0.011, w, 0, 1.15 - w / 2, 0.05, 10, 0, 0, PI / 2);
          b.box('linen', w * 0.42, 0.52, 0.035, -w * 0.23, 0.65, 0.05, 0.012);
          b.box('fabric2', w * 0.42, 0.42, 0.035, w * 0.23, 0.75, 0.05, 0.012);
          break;
        case 'lift': {
          b.mode = 'tall';
          b.box('steel', w, 2.4, 0.03, 0, 0, d / 2 - 0.03, 0.004);
          for (const q of [-1, 1]) {
            b.box('steel', 0.03, 2.4, d, q * (w / 2 - 0.02), 0, 0, 0.004);
            b.box('steel', w * 0.36, 2.1, 0.03, q * w * 0.185, 0.02, -d / 2 + 0.05, 0.004);
          }
          b.box('mirror', w - 0.2, 1.1, 0.01, 0, 0.95, d / 2 - 0.055, 0.002);
          b.mode = 'low';
          b.cyl('metal', 0.018, 0.018, w - 0.2, 0, 0.88 - (w - 0.2) / 2, d / 2 - 0.1, 12, 0, 0, PI / 2);
          b.box('floorCore', w - 0.06, 0.02, d - 0.06, 0, 0, 0, 0.002);
          break;
        }
      }
    });
  }
}
