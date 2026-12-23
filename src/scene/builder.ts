import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { MatKey, Materials } from './materials';

/** low: always shown. high: only with full walls. tall: sliced by the section plane. */
export type Bucket = 'low' | 'high' | 'tall';
export interface Cut { o: THREE.Object3D; y0: number; y1: number }
export type P2 = [number, number];
export type P3 = [number, number, number];

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Lays texture coordinates in metres, with the grain following the longest side. */
function projectUV(g: THREE.BufferGeometry, ou: number, ov: number) {
  g.computeBoundingBox();
  const s = g.boundingBox!.getSize(new THREE.Vector3()).toArray();
  const long = s.indexOf(Math.max(...s));
  const p = g.getAttribute('position').array;
  const uv = new Float32Array((p.length / 3) * 2);
  for (let t = 0; t < p.length; t += 9) {
    const ax = p[t + 3] - p[t], ay = p[t + 4] - p[t + 1], az = p[t + 5] - p[t + 2];
    const bx = p[t + 6] - p[t], by = p[t + 7] - p[t + 1], bz = p[t + 8] - p[t + 2];
    const n = [Math.abs(ay * bz - az * by), Math.abs(az * bx - ax * bz), Math.abs(ax * by - ay * bx)];
    const face = n[0] >= n[1] && n[0] >= n[2] ? 0 : n[1] >= n[2] ? 1 : 2;
    const rest = [0, 1, 2].filter((a) => a !== face);
    const u = rest.includes(long) ? long : rest[0];
    const v = rest[0] === u ? rest[1] : rest[0];
    for (let k = 0; k < 3; k++) {
      uv[(t / 3 + k) * 2] = p[t + k * 3 + u] + ou;
      uv[(t / 3 + k) * 2 + 1] = p[t + k * 3 + v] + ov;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

const rad = Math.PI / 180;

export class Builder {
  mode: Bucket = 'low';
  rnd = rng(17);
  cuts: Cut[] = [];
  group = new THREE.Group();
  private matrix = new THREE.Matrix4();
  private parts = new Map<string, THREE.BufferGeometry[]>();
  constructor(public mats: Materials) {}

  at(x: number, z: number, deg: number, fn: () => void, y = 0) {
    const old = this.matrix;
    this.matrix = new THREE.Matrix4().makeRotationY(deg * rad).setPosition(x, y, z);
    fn();
    this.matrix = old;
  }

  /** Repeats a part along the current item's own width. */
  shift(x0: number, step: number, n: number, fn: () => void) {
    const old = this.matrix;
    for (let k = 0; k < n; k++) {
      this.matrix = old.clone().multiply(new THREE.Matrix4().makeTranslation(x0 + k * step, 0, 0));
      fn();
    }
    this.matrix = old;
  }

  add(geo: THREE.BufferGeometry, mat: MatKey, uv: 'metres' | 'floor' | 'keep' = 'metres') {
    const g = geo.index ? geo.toNonIndexed() : geo;
    for (const name of Object.keys(g.attributes)) {
      if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
    }
    if (uv === 'metres') projectUV(g, this.rnd() * 3, this.rnd() * 3);
    g.applyMatrix4(this.matrix);
    if (uv === 'floor') projectUV(g, 0, 0);
    const key = `${this.mode}|${mat}`;
    const list = this.parts.get(key);
    if (list) list.push(g);
    else this.parts.set(key, [g]);
  }

  private set(g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
    if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
    g.translate(x, y, z);
    return g;
  }

  /** y is the underside of the box. Rotation is about its centre. */
  box(m: MatKey, w: number, h: number, d: number, x: number, y: number, z: number, r = 0.008, rx = 0, ry = 0, rz = 0) {
    const rr = Math.min(r, w * 0.48, h * 0.48, d * 0.48);
    const g = rr > 0.003 ? new RoundedBoxGeometry(w, h, d, rr > 0.03 ? 4 : 1, rr) : new THREE.BoxGeometry(w, h, d);
    this.add(this.set(g, x, y + h / 2, z, rx, ry, rz), m);
  }

  cyl(m: MatKey, top: number, bottom: number, h: number, x: number, y: number, z: number, seg = 18, rx = 0, ry = 0, rz = 0) {
    this.add(this.set(new THREE.CylinderGeometry(top, bottom, h, seg), x, y + h / 2, z, rx, ry, rz), m);
  }

  ball(m: MatKey, r: number, x: number, y: number, z: number, sy = 1) {
    this.add(this.set(new THREE.SphereGeometry(r, 18, 12).scale(1, sy, 1), x, y, z), m);
  }

  ring(m: MatKey, R: number, r: number, x: number, y: number, z: number, rx = Math.PI / 2, ry = 0) {
    this.add(this.set(new THREE.TorusGeometry(R, r, 8, 40), x, y, z, rx, ry), m);
  }

  lathe(m: MatKey, pts: P2[], x: number, y: number, z: number, seg = 24) {
    this.add(this.set(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg), x, y, z), m);
  }

  tube(m: MatKey, pts: P3[], r: number, seg = 16) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    this.add(new THREE.TubeGeometry(curve, seg, r, 8), m);
  }

  /** Upholstered cushion: a superellipsoid, so it crowns instead of looking cut from foam. */
  soft(m: MatKey, w: number, h: number, d: number, x: number, y: number, z: number, e = 0.32, rx = 0, ry = 0, rz = 0) {
    const g = new THREE.SphereGeometry(1, 32, 16);
    const p = g.getAttribute('position');
    const pw = (v: number, k: number) => Math.sign(v) * Math.abs(v) ** k;
    for (let k = 0; k < p.count; k++) {
      const py = Math.max(-1, Math.min(1, p.getY(k)));
      const c = Math.sqrt(Math.max(0, 1 - py * py));
      const cx = c > 1e-5 ? p.getX(k) / c : 0;
      const cz = c > 1e-5 ? p.getZ(k) / c : 0;
      const ce = c ** 0.55;
      p.setXYZ(k, ce * pw(cx, e) * w * 0.5, pw(py, 0.62) * h * 0.5, ce * pw(cz, e) * d * 0.5);
    }
    g.computeVertexNormals();
    this.add(this.set(g, x, y + h / 2, z, rx, ry, rz), m);
  }

  /** Extrudes a plan outline (x, z) upward by h, with a rounded edge. */
  plan(m: MatKey, shape: THREE.Shape, h: number, x: number, y: number, z: number, bevel = 0.02) {
    const b = Math.min(bevel, h * 0.49);
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: h - b * 2, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b,
      bevelSegments: 4, curveSegments: 28,
    });
    g.translate(0, 0, b).rotateX(-Math.PI / 2);
    this.add(this.set(g, x, y, z), m);
  }

  /** Extrudes an elevation outline (x, y) toward +z by d. */
  face(m: MatKey, shape: THREE.Shape, d: number, x: number, y: number, z: number, bevel = 0.01) {
    const b = Math.min(bevel, d * 0.49);
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: d - b * 2, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b,
      bevelSegments: 3, curveSegments: 24,
    });
    this.add(this.set(g, x, y, z + b), m);
  }

  /** Cloth laid over a bed: falls over both sides and the foot with loose folds. */
  drape(m: MatKey, w: number, d: number, top: number, z0: number, fall: number, fold = 0.012, foot = true) {
    const sw = w + fall * 2;
    const sd = d + (foot ? fall : 0);
    const g = new THREE.PlaneGeometry(sw, sd, 56, 48).rotateX(-Math.PI / 2);
    const p = g.getAttribute('position');
    const ph = this.rnd() * 9;
    for (let k = 0; k < p.count; k++) {
      const s = p.getX(k);
      const t = p.getZ(k) + sd / 2;
      const a = Math.max(0, Math.abs(s) - w / 2);
      const b = foot ? Math.max(0, t - d) : 0;
      const ripple = Math.sin(t * 17 + ph) * 0.5 + Math.sin(t * 9.3 + s * 4 + ph) * 0.5;
      const ripple2 = Math.sin(s * 15 + ph) * 0.6 + Math.sin(s * 8.1 + 2) * 0.4;
      const x = Math.sign(s) * (Math.min(Math.abs(s), w / 2) + (a ? 0.02 + (ripple + 1) * 0.016 * Math.min(1, a * 6) : 0));
      const z = Math.min(t, d) + (b ? 0.02 + (ripple2 + 1) * 0.016 * Math.min(1, b * 6) : 0);
      const edge = Math.min(1, (w / 2 - Math.min(Math.abs(s), w / 2)) * 9);
      const crown = (Math.sin(s * 7 + t * 3.1 + ph) * Math.sin(t * 5.3 - s * 2) + 1) * fold * edge;
      p.setXYZ(k, x, top + crown - 0.018 * (1 - edge) - Math.max(a, b), z0 + z);
    }
    g.computeVertexNormals();
    this.add(g, m);
  }

  leaf(m: MatKey, len: number, wid: number, x: number, y: number, z: number, yaw: number, lift: number, droop: number) {
    const g = new THREE.PlaneGeometry(1, 1, 2, 7);
    const p = g.getAttribute('position');
    for (let k = 0; k < p.count; k++) {
      const t = p.getY(k) + 0.5;
      const half = Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.05)) ** 0.8 * wid;
      const a = lift - droop * t;
      p.setXYZ(k, p.getX(k) * half, Math.sin(a) * len * t + Math.abs(p.getX(k)) * half * 0.35, Math.cos(a) * len * t);
    }
    g.computeVertexNormals();
    this.add(this.set(g, x, y, z, 0, yaw), m);
  }

  /** A box that is shortened by the section plane, keeping a drawn cut face. */
  cutBox(m: MatKey, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, cast = true) {
    const g = new THREE.BoxGeometry(x1 - x0, 1, z1 - z0).translate(0, 0.5, 0);
    const side = this.mats[m];
    const mesh = new THREE.Mesh(g, cast ? [side, side, this.mats.cap, side, side, side] : side);
    return this.cutMesh(mesh, (x0 + x1) / 2, (z0 + z1) / 2, y0, y1, cast);
  }

  cutMesh(mesh: THREE.Mesh, x: number, z: number, y0: number, y1: number, cast = true) {
    mesh.applyMatrix4(new THREE.Matrix4().makeTranslation(x, 0, z).premultiply(this.matrix));
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    this.cuts.push({ o: mesh, y0, y1 });
    return mesh;
  }

  finish(clip: THREE.Plane) {
    const high = new THREE.Group();
    for (const [key, list] of this.parts) {
      const [mode, name] = key.split('|') as [Bucket, MatKey];
      const merged = mergeGeometries(list);
      list.forEach((g) => g.dispose());
      if (!merged) continue;
      let mat = this.mats[name];
      if (mode === 'tall') {
        mat = mat.clone();
        mat.clippingPlanes = [clip];
        mat.clipShadows = true;
      }
      const mesh = new THREE.Mesh(merged, mat);
      const clear = name === 'glass' || name === 'light' || name === 'shade' || name === 'contact';
      mesh.castShadow = !clear && !name.startsWith('floor');
      mesh.receiveShadow = name !== 'light' && name !== 'contact';
      (mode === 'high' ? high : this.group).add(mesh);
    }
    this.parts.clear();
    this.group.add(high);
    return { group: this.group, high, cuts: this.cuts };
  }
}
export type Built = ReturnType<Builder['finish']>;
