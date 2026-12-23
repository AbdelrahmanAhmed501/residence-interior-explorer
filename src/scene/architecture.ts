import * as THREE from 'three';
import { floors, rooms, walls } from '../plan';
import type { Builder } from './builder';
import type { StyleId } from './styles';
import { SOLIDS } from './layout';
import { CEILING, HEIGHTS } from './heights';

type Wall = (typeof walls)[number];
const lengthOf = (w: Wall) => Math.hypot(w.endX - w.x, w.endZ - w.z);

/** Chooses the hinge and swing that keep a leaf off furniture and out of sightlines. */
function swing(px: number, pz: number, along: boolean, width: number) {
  let best = { end: 1, side: 1, cost: Infinity };
  for (const end of [-1, 1]) for (const side of [-1, 1]) {
    let cost = 0;
    for (let k = 1; k <= 6; k++) {
      const q = (k / 6) * width;
      const x = along ? px + (end * width) / 2 : px + side * q;
      const z = along ? pz + side * q : pz + (end * width) / 2;
      for (const s of SOLIDS) if (x > s.x0 - 0.02 && x < s.x1 + 0.02 && z > s.z0 - 0.02 && z < s.z1 + 0.02) cost += 2;
      for (const r of rooms) for (let t = 0; t < 0.6; t += 0.1) {
        if (Math.hypot(x - r.x - (r.tx - r.x) * t, z - r.z - (r.tz - r.z) * t) < 0.3) cost += 1;
      }
      for (const w of walls) {
        const ox = Math.max(Math.min(w.x, w.endX) - x, 0, x - Math.max(w.x, w.endX));
        const oz = Math.max(Math.min(w.z, w.endZ) - z, 0, z - Math.max(w.z, w.endZ));
        if (k > 2 && Math.hypot(ox, oz) < 0.09) cost += 2;
      }
    }
    if (cost < best.cost) best = { end, side, cost };
  }
  return best;
}

export function buildArchitecture(b: Builder, s: StyleId) {
  for (const w of walls) {
    const along = w.z === w.endZ;
    const len = lengthOf(w), th = w.thickness;
    // Wall frame: local +x runs along the wall, local z crosses it.
    const deg = along ? 0 : -90;
    const outer = Math.min(w.x, w.endX) <= 0.36 && !along ? 1 : !along && w.x >= 16.9 ? -1 : along && w.z === 0 ? 1 : along && w.z > 11.3 ? -1 : 0;
    // With deg -90, local +z maps to world -x.
    const inside = along ? outer : -outer;
    b.at(w.x, w.z, deg, () => {
      const sorted = [...w.openings].sort((p, q) => p.at - q.at);
      const skirt = s === 'classic' ? 0.17 : s === 'modern' ? 0.075 : 0.1;
      const solid = (x0: number, x1: number) => {
        if (x1 - x0 < 0.01) return;
        b.cutBox('wall', x0, x1, 0, CEILING, -th / 2, th / 2);
        b.cutBox('trim', x0, x1, 0, skirt, -th / 2 - 0.014, th / 2 + 0.014);
        if (s === 'classic') {
          b.cutBox('trim', x0, x1, 0.91, 0.955, -th / 2 - 0.02, th / 2 + 0.02);
          b.cutBox('trim', x0, x1, 0.2, 0.225, -th / 2 - 0.02, th / 2 + 0.02);
        }
      };
      const occlude = (x0: number, x1: number) => {
        // Soft occlusion where the wall meets the floor
        if (x1 - x0 < 0.05) return;
        b.add(new THREE.PlaneGeometry(x1 - x0 + 0.12, th + 0.62).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0.026, 0), 'contact', 'keep');
      };
      let from = -th / 2, shadowFrom = 0;
      for (const o of sorted) {
        const x0 = o.at - o.width / 2, x1 = o.at + o.width / 2;
        solid(from, x0);
        from = x1;
        const { sill, head } = HEIGHTS[o.kind];
        if (sill === 0) { occlude(shadowFrom, x0); shadowFrom = x1; }
        if (sill > 0) {
          b.cutBox('wall', x0, x1, 0, sill, -th / 2, th / 2);
          b.cutBox('trim', x0, x1, 0, skirt, -th / 2 - 0.014, th / 2 + 0.014);
          b.cutBox(s === 'modern' ? 'trim' : 'stone', x0 - 0.05, x1 + 0.05, sill - 0.025, sill + 0.012, -th / 2 - 0.05, th / 2 + 0.05);
        }
        b.cutBox('wall', x0, x1, head, CEILING, -th / 2, th / 2);
        opening(o, x0, x1, sill, head);
      }
      solid(from, len + th / 2);
      occlude(shadowFrom, len);
      if (s === 'classic') {
        b.cutBox('trim', 0, len, 2.76, 2.83, -th / 2 - 0.035, th / 2 + 0.035);
        b.cutBox('trim', 0, len, 2.83, CEILING, -th / 2 - 0.085, th / 2 + 0.085);
      }

      function opening(o: (typeof sorted)[number], x0: number, x1: number, sill: number, head: number) {
        const f = o.kind === 'window' || o.kind === 'high' || o.kind === 'balcony' ? 'frame' : s === 'newmodern' ? 'frame' : 'trim';
        const fw = s === 'classic' ? 0.055 : 0.032;
        const reveal = th / 2 + (s === 'classic' ? 0.03 : 0.008);
        b.cutBox(f, x0, x0 + fw, sill, head, -reveal, reveal);
        b.cutBox(f, x1 - fw, x1, sill, head, -reveal, reveal);
        b.cutBox(f, x0, x1, head - fw, head, -reveal, reveal);
        if (s === 'classic' && sill === 0) for (const [a, c] of [[x0 - 0.075, x0], [x1, x1 + 0.075]]) b.cutBox('trim', a, c, 0, head + 0.07, -reveal, reveal);

        if (o.kind === 'window' || o.kind === 'high' || o.kind === 'balcony') {
          b.cutBox('frame', x0, x1, sill, sill + 0.045, -0.035, 0.035);
          const panes = o.kind === 'high' ? 1 : o.width > 1.9 ? (s === 'newmodern' ? 3 : 4) : 2;
          for (let k = 0; k <= panes; k++) {
            const x = x0 + fw + (k * (o.width - fw * 2)) / panes;
            b.cutBox('frame', x - 0.018, x + 0.018, sill, head, -0.028, 0.028);
          }
          if (s === 'classic') for (const t of o.kind === 'high' ? [0.5] : [0.36, 0.7]) {
            const y = sill + (head - sill) * t;
            b.cutBox('frame', x0, x1, y - 0.011, y + 0.011, -0.02, 0.02);
          }
          b.cutBox('glass', x0 + fw, x1 - fw, sill + 0.04, head - fw, -0.005, 0.005, false);
          const kitchenWall = along && w.z === 0 && o.at > 7.1 && o.at < 10.5;
          const stairWall = along && w.z > 11 && o.at > 10.4 && o.at < 13.2;
          if (inside && o.kind !== 'high' && !kitchenWall && !stairWall) {
            const cw = o.width > 1.9 ? 0.46 : 0.34;
            for (const x of [x0 - cw * 0.3, x1 + cw * 0.3]) {
              const g = new THREE.PlaneGeometry(cw, 1, 64, 1).translate(0, 0.5, 0);
              const p = g.getAttribute('position');
              for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin((p.getX(k) / cw) * 44) * 0.034 + Math.sin((p.getX(k) / cw) * 13) * 0.012);
              g.computeVertexNormals();
              b.cutMesh(new THREE.Mesh(g, b.mats.curtain), x, inside * (th / 2 + 0.085), 0.02, 2.6);
            }
            b.mode = 'high';
            const rl = o.width + cw * 1.8;
            b.cyl('metal', 0.013, 0.013, rl, o.at, 2.61 - rl / 2, inside * (th / 2 + 0.085), 12, 0, 0, Math.PI / 2);
            for (const q of [-1, 1]) b.ball('metal', 0.028, o.at + (q * rl) / 2, 2.61, inside * (th / 2 + 0.085));
            b.mode = 'low';
          }
          return;
        }

        const leaf = (cx: number, width: number, cross: number, z0: number, z1: number, knob: number) => {
          // cross 0: closed leaf along the wall. cross 1: leaf standing open, spanning z0 to z1.
          if (cross) {
            b.cutBox('door', cx - 0.02, cx + 0.02, 0.01, head - fw - 0.01, z0, z1);
            const len2 = z1 - z0;
            for (const [a, c] of [[0.18, 0.88], [1.0, 1.9]]) b.cutBox(s === 'newmodern' ? 'metal' : 'door', cx - 0.027, cx + 0.027, a, s === 'newmodern' ? a + 0.012 : c, z0 + len2 * 0.16, z1 - len2 * 0.16);
            for (const q of [-1, 1]) b.ball('metal', 0.026, cx + q * 0.055, 1.0, knob);
          } else {
            b.cutBox('door', cx - width / 2, cx + width / 2, 0.01, head - fw - 0.01, z0, z1);
            for (const [a, c] of [[0.18, 0.88], [1.0, 1.95]]) b.cutBox(s === 'newmodern' ? 'metal' : 'door', cx - width * 0.36, cx + width * 0.36, a, s === 'newmodern' ? a + 0.012 : c, z0 - 0.008, z1 + 0.008);
            for (const q of [z0 - 0.035, z1 + 0.035]) b.ball('metal', 0.026, knob, 1.0, q);
          }
        };
        if (o.kind === 'door') {
          const wx = along ? w.x + o.at : w.x, wz = along ? w.z : w.z + o.at;
          const { end, side } = swing(wx, wz, along, o.width);
          const local = along ? side : -side;
          const cx = end > 0 ? x1 - fw - 0.022 : x0 + fw + 0.022;
          const a = local * (th / 2), c = local * (th / 2 + o.width - 0.09);
          leaf(cx, 0, 1, Math.min(a, c), Math.max(a, c), local * (th / 2 + o.width - 0.17));
        } else if (o.kind === 'double') {
          leaf(o.at - o.width / 4 + 0.015, o.width / 2 - 0.045, 0, -0.022, 0.022, o.at - 0.07);
          leaf(o.at + o.width / 4 - 0.015, o.width / 2 - 0.045, 0, -0.022, 0.022, o.at + 0.07);
        } else {
          // Pocket slider standing two thirds open, on the kitchen side
          const z = -th / 2 - 0.045;
          leaf(o.at - o.width * 0.72, o.width, 0, z - 0.018, z + 0.018, o.at - o.width * 0.32);
          b.mode = 'high';
          b.box('metal', o.width * 2.1, 0.045, 0.03, o.at - o.width * 0.4, head + 0.01, z, 0.004);
          b.mode = 'low';
        }
      }
    });
  }

  b.at(0, 0, 0, () => {
    // Under-floor so thresholds read as continuous boards
    const under = new THREE.PlaneGeometry(16.6, 11.2).rotateX(-Math.PI / 2).translate(8.7, -0.006, 5.7);
    b.add(under, 'floorWood', 'floor');
    floors.forEach((f) => {
      const cx = f.x + f.w / 2, cz = f.z + f.d / 2;
      const mat = f.kind === 'wood' ? 'floorWood' : f.kind === 'tile' ? 'floorTile' : f.kind === 'core' ? 'floorCore' : 'floorTerrace';
      if (f.kind !== 'terrace') b.add(new THREE.PlaneGeometry(f.w, f.d).rotateX(-Math.PI / 2).translate(cx, 0, cz), mat, 'floor');
      if (f.kind !== 'terrace') {
        b.add(new THREE.PlaneGeometry(f.w, f.d).rotateX(Math.PI / 2).translate(cx, CEILING, cz), 'ceiling');
      } else rail(b, s, f);
    });
    for (const r of rooms) {
      if (/terrace/i.test(r.name)) continue;
      for (const t of [0.35, 1]) {
        const x = r.x + (r.tx - r.x) * t, z = r.z + (r.tz - r.z) * t;
        b.mode = 'high';
        b.cyl('trim', 0.055, 0.055, 0.012, x, CEILING - 0.012, z, 24);
        b.cyl('light', 0.04, 0.04, 0.006, x, CEILING - 0.017, z, 24);
        b.mode = 'low';
      }
    }
  });
}

function rail(b: Builder, s: StyleId, f: { x: number; z: number; w: number; d: number }) {
  const west = f.x < 0;
  const edge = west ? f.x + 0.06 : f.x + f.w - 0.06;
  // The apartment itself closes the sides as far as its outer wall line.
  const inner = west ? -0.1 : 18.1;
  const z0 = f.z + 0.06, z1 = f.z + f.d - 0.06;
  const H = 1.05;
  const run = (ax: number, az: number, bx: number, bz: number) => {
    const L = Math.hypot(bx - ax, bz - az), angle = Math.atan2(az - bz, bx - ax);
    const cx = (ax + bx) / 2, cz = (az + bz) / 2;
    const lay = (m: 'metal' | 'wood' | 'glass' | 'stone' | 'trim', y: number, h: number, t: number, short = 0) =>
      b.box(m, L - short, h, t, cx, y, cz, 0.004, 0, angle);
    lay('stone', 0, 0.09, 0.14);
    if (s === 'classic') {
      lay('trim', H - 0.06, 0.07, 0.14);
      const n = Math.max(1, Math.round(L / 0.17));
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        b.lathe('trim', [[0.03, 0], [0.045, 0], [0.045, 0.06], [0.024, 0.12], [0.055, 0.32], [0.05, 0.4], [0.022, 0.68], [0.045, 0.8], [0.045, 0.9]], ax + (bx - ax) * t, 0.09, az + (bz - az) * t, 14);
      }
    } else if (s === 'modern') {
      lay('glass', 0.12, 0.88, 0.014, 0.03);
      lay('wood', H - 0.05, 0.045, 0.065);
      const n = Math.max(1, Math.round(L / 1.2));
      for (let k = 0; k <= n; k++) b.box('metal', 0.03, H - 0.1, 0.03, ax + ((bx - ax) * k) / n, 0.07, az + ((bz - az) * k) / n, 0.003);
    } else {
      lay('metal', H - 0.045, 0.035, 0.06);
      lay('metal', 0.13, 0.02, 0.03);
      const n = Math.max(1, Math.round(L / 0.095));
      for (let k = 0; k <= n; k++) b.box('metal', 0.013, H - 0.18, 0.013, ax + ((bx - ax) * k) / n, 0.14, az + ((bz - az) * k) / n, 0);
    }
  };
  const outline = west ? [[edge+.35,z0],[edge,z0+.35],[edge,z1-.35],[edge+.35,z1]] :
    Array.from({length:13},(_,i)=>[edge-.24*Math.pow(i/6-1,2),z0+(z1-z0)*i/12]);
  const line = [[inner,z0],...outline,[inner,z1]];
  const shape = new THREE.Shape();
  const start = west ? f.x+f.w : f.x;
  shape.moveTo(start,-f.z);
  for (let i=0;i<line.length;i++) {
    const [x,z]=line[i];
    shape.lineTo(x,-z);
    if(i && Math.hypot(x-line[i-1][0],z-line[i-1][1]) > .04) run(line[i-1][0],line[i-1][1],x,z);
  }
  shape.lineTo(start,-f.z-f.d);
  shape.closePath();
  b.add(new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2),'floorTerrace','floor');
}

/** The stand the model is mounted on. */
export function buildStand(b: Builder) {
  const slab = (m: 'plinth' | 'trim' | 'metal', grow: number, y: number, h: number, r: number) =>
    b.box(m, 19.45 + 0.5 + grow * 2, h, 11.4 + 0.9 + grow * 2, 8.675, y, 5.7, r);
  b.at(0, 0, 0, () => {
    slab('trim', -0.14, -0.2, 0.19, 0.012);
    slab('metal', -0.1, -0.235, 0.035, 0.006);
    slab('plinth', 0.12, -0.62, 0.39, 0.05);
  });
}

/** Plan walls with their doorways removed, for walking. */
export const BARRIERS = walls.flatMap((w) => {
  const along = w.z === w.endZ, len = lengthOf(w), out: { x0: number; x1: number; z0: number; z1: number }[] = [];
  const push = (a: number, c: number) => {
    if (c - a < 0.02) return;
    const t = w.thickness / 2;
    out.push(along ? { x0: w.x + a, x1: w.x + c, z0: w.z - t, z1: w.z + t } : { x0: w.x - t, x1: w.x + t, z0: w.z + a, z1: w.z + c });
  };
  let from = 0;
  for (const o of [...w.openings].sort((p, q) => p.at - q.at)) {
    if (HEIGHTS[o.kind].sill > 0 || o.kind === 'double') continue;
    push(from, o.at - o.width / 2);
    from = o.at + o.width / 2;
  }
  push(from, len);
  return out;
});
