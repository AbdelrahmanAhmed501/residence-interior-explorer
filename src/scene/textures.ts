import * as THREE from 'three';
import { rng } from './builder';

type Ctx = CanvasRenderingContext2D;

function canvas(w: number, h: number, draw: (c: Ctx, w: number, h: number) => void) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  const c = el.getContext('2d');
  if (!c) throw new Error('Canvas drawing is unavailable');
  draw(c, w, h);
  return el;
}

function texture(el: HTMLCanvasElement, mw = 1, mh = 1, color = true) {
  const t = new THREE.CanvasTexture(el);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / mw, 1 / mh);
  t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const shade = (hex: string, amt: number) => {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl, THREE.SRGBColorSpace);
  return `#${c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l + amt)), THREE.SRGBColorSpace).getHexString()}`;
};

function board(c: Ctx, x: number, y: number, w: number, h: number, hex: string, r: () => number, lines = 26) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = shade(hex, (r() - 0.5) * 0.085);
  c.fillRect(x, y, w, h);
  const bow = (r() - 0.5) * h * 0.7;
  for (let k = 0; k < lines; k++) {
    const yy = y + r() * h;
    c.strokeStyle = r() > 0.35 ? shade(hex, -0.14) : shade(hex, 0.09);
    c.globalAlpha = 0.07 + r() * 0.2;
    c.lineWidth = 0.6 + r() * 1.8;
    c.beginPath();
    c.moveTo(x, yy);
    c.bezierCurveTo(x + w * 0.3, yy + bow * r(), x + w * 0.65, yy - bow * r(), x + w, yy + (r() - 0.5) * 5);
    c.stroke();
  }
  if (r() > 0.72) {
    const kx = x + r() * w;
    const ky = y + h * (0.3 + r() * 0.4);
    c.strokeStyle = shade(hex, -0.2);
    for (let k = 1; k < 5; k++) {
      c.globalAlpha = 0.18;
      c.beginPath();
      c.ellipse(kx, ky, k * 5, k * 2, 0, 0, 7);
      c.stroke();
    }
  }
  c.restore();
}

export const grain = (hex: string) =>
  texture(canvas(1024, 512, (c, w, h) => board(c, 0, 0, w, h, hex, rng(5), 210)), 1.6, 0.8);

export function planks(hex: string, seed = 2) {
  return texture(canvas(2048, 2048, (c, w, h) => {
    const r = rng(seed);
    const rows = 14;
    const rh = h / rows;
    for (let y = 0; y < rows; y++) {
      const off = r() * w;
      const len = [0.42, 0.25, 0.33];
      let x = off - w;
      for (const l of [...len, ...len]) {
        board(c, x, y * rh, l * w, rh, hex, r);
        c.fillStyle = shade(hex, -0.24);
        c.globalAlpha = 0.6;
        c.fillRect(x, y * rh, 2, rh);
        c.globalAlpha = 1;
        x += l * w;
      }
      c.fillStyle = shade(hex, -0.24);
      c.globalAlpha = 0.6;
      c.fillRect(0, y * rh, w, 2.2);
      c.globalAlpha = 1;
    }
  }), 2.6, 2.6);
}

export function herringbone(hex: string) {
  const n = 5;
  const t = texture(canvas(1500, 1500, (c, w) => {
    const u = w / (2 * n);
    for (let k = 0; k < 2 * n; k++) {
      for (const [bx, by, bw, bh] of [[k, k, n, 1], [k, k + 1, 1, n]]) {
        const seed = k * 7 + bw;
        for (const ox of [-2 * n, 0]) for (const oy of [-2 * n, 0]) {
          c.save();
          c.translate((bx + ox) * u, (by + oy) * u);
          if (bh > bw) { c.translate(u, 0); c.rotate(Math.PI / 2); }
          board(c, 0, 0, n * u, u, hex, rng(seed), 22);
          c.strokeStyle = shade(hex, -0.26);
          c.globalAlpha = 0.65;
          c.lineWidth = 2;
          c.strokeRect(0, 0, n * u, u);
          c.restore();
        }
      }
    }
  }), 1.2, 1.2);
  t.rotation = Math.PI / 4;
  return t;
}

export function marble(base: string, vein: string, seed = 4, tiles = 0, grout = '#bdb5a8') {
  return texture(canvas(1024, 1024, (c, w, h) => {
    const r = rng(seed);
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    for (let k = 0; k < 90; k++) {
      const x = r() * w, y = r() * h, s = 60 + r() * 210;
      const g = c.createRadialGradient(x, y, 0, x, y, s);
      g.addColorStop(0, shade(base, (r() - 0.5) * 0.1));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = 0.28;
      c.fillStyle = g;
      c.fillRect(x - s, y - s, s * 2, s * 2);
    }
    for (let k = 0; k < 20; k++) {
      let x = r() * w * 1.2 - w * 0.2, y = -20;
      const lean = 0.5 + r() * 0.8;
      c.strokeStyle = vein;
      c.lineWidth = k < 6 ? 2 + r() * 3.5 : 0.5 + r();
      c.globalAlpha = k < 6 ? 0.38 : 0.26;
      c.beginPath();
      c.moveTo(x, y);
      while (y < h + 20) {
        x += (r() - 0.5) * 70 + lean * 26;
        y += 18 + r() * 30;
        c.lineTo(x, y);
      }
      c.stroke();
    }
    c.globalAlpha = 1;
    if (tiles) {
      c.strokeStyle = grout;
      c.lineWidth = 4;
      for (let k = 0; k <= tiles; k++) {
        c.beginPath();
        c.moveTo((k * w) / tiles, 0); c.lineTo((k * w) / tiles, h);
        c.moveTo(0, (k * h) / tiles); c.lineTo(w, (k * h) / tiles);
        c.stroke();
      }
    }
  }), 1.2, 1.2);
}

export function terrazzo(base: string, chips: string[], tiles: number) {
  return texture(canvas(1024, 1024, (c, w, h) => {
    const r = rng(8);
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    for (let k = 0; k < 2100; k++) {
      c.fillStyle = chips[Math.floor(r() * chips.length)];
      c.globalAlpha = 0.65;
      const x = r() * w, y = r() * h, s = 1.5 + r() * 6;
      c.beginPath();
      for (let a = 0; a < 5; a++) c.lineTo(x + Math.cos(a * 1.25 + k) * s * (0.6 + r() * 0.6), y + Math.sin(a * 1.25 + k) * s);
      c.fill();
    }
    c.globalAlpha = 1;
    c.strokeStyle = shade(base, -0.13);
    c.lineWidth = 3;
    for (let k = 0; k <= tiles; k++) {
      c.strokeRect((k * w) / tiles, -5, w / tiles, h + 10);
      c.strokeRect(-5, (k * h) / tiles, w + 10, h / tiles);
    }
  }), 1.2, 1.2);
}

export function weave(kind: 'linen' | 'boucle' | 'velvet' | 'damask') {
  const size = kind === 'damask' ? 0.32 : kind === 'boucle' ? 0.24 : 0.12;
  return texture(canvas(512, 512, (c, w, h) => {
    const r = rng(3);
    c.fillStyle = '#e8e8e8';
    c.fillRect(0, 0, w, h);
    if (kind === 'boucle') {
      for (let k = 0; k < 4200; k++) {
        c.strokeStyle = r() > 0.5 ? '#ffffff' : '#b9b9b9';
        c.globalAlpha = 0.5;
        c.lineWidth = 3;
        c.beginPath();
        c.arc(r() * w, r() * h, 3 + r() * 6, r() * 6, r() * 6 + 4);
        c.stroke();
      }
    } else {
      for (let k = 0; k < 128; k++) {
        c.globalAlpha = kind === 'velvet' ? 0.08 : 0.25;
        c.fillStyle = k % 2 ? '#ffffff' : '#a5a5a5';
        c.fillRect(k * 4, 0, 2.5, h);
        c.fillStyle = k % 2 ? '#b0b0b0' : '#ffffff';
        c.fillRect(0, k * 4, w, 2.5);
      }
    }
    if (kind === 'damask') {
      c.strokeStyle = '#ffffff';
      c.fillStyle = '#ffffff';
      for (const [x, y] of [[128, 128], [384, 384]]) {
        c.globalAlpha = 0.6;
        for (let a = 0; a < 8; a++) {
          c.save();
          c.translate(x, y);
          c.rotate((a * Math.PI) / 4);
          c.beginPath();
          c.ellipse(0, -52, a % 2 ? 12 : 19, 38, 0, 0, 7);
          c.fill();
          c.restore();
        }
        c.lineWidth = 6;
        c.beginPath();
        c.ellipse(x, y, 112, 120, 0, 0, 7);
        c.stroke();
      }
    }
  }), size, size);
}

export function rug(style: string, v: number) {
  const el = canvas(1024, 1024, (c, w, h) => {
    const r = rng(20 + v);
    if (style === 'classic') {
      const ground = ['#7c2530', '#1f3b3a', '#8a3328'][v];
      const gold = '#c9a05a';
      const cream = '#e8d5ae';
      c.fillStyle = ground; c.fillRect(0, 0, w, h);
      const band = (inset: number, size: number, col: string) => {
        c.strokeStyle = col; c.lineWidth = size;
        c.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
      };
      band(75, 105, v === 1 ? '#7c2530' : '#22343a');
      band(20, 8, cream); band(136, 9, gold); band(152, 3, cream);
      const flower = (x: number, y: number, s: number) => {
        for (let a = 0; a < 8; a++) {
          c.fillStyle = a % 2 ? gold : cream;
          c.beginPath();
          c.ellipse(x + Math.cos(a * 0.785) * s * 0.62, y + Math.sin(a * 0.785) * s * 0.62, s * 0.42, s * 0.18, a * 0.785, 0, 7);
          c.fill();
        }
        c.fillStyle = ground;
        c.beginPath(); c.arc(x, y, s * 0.22, 0, 7); c.fill();
      };
      for (let k = 0; k < 13; k++) {
        const p = 75 + (k * (w - 150)) / 12;
        flower(p, 76, 27); flower(p, h - 76, 27); flower(76, p, 27); flower(w - 76, p, 27);
      }
      for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) {
        c.fillStyle = gold;
        c.beginPath();
        c.arc(200 + x * 52 + (y % 2) * 26, 200 + y * 52, 5, 0, 7);
        if (200 + x * 52 + (y % 2) * 26 < 840) c.fill();
      }
      for (const [s, col] of [[260, '#22343a'], [228, cream], [214, ground]] as [number, string][]) {
        c.fillStyle = col;
        c.beginPath();
        for (let a = 0; a <= 120; a++) {
          const t = (a / 120) * Math.PI * 2;
          const q = s * (1 + 0.09 * Math.cos(t * 12));
          c.lineTo(512 + Math.cos(t) * q * 0.86, 512 + Math.sin(t) * q);
        }
        c.fill();
      }
      for (let a = 0; a < 12; a++) flower(512 + Math.cos(a * 0.5236) * 145, 512 + Math.sin(a * 0.5236) * 165, 34);
      flower(512, 512, 88);
    } else if (style === 'modern') {
      const base = ['#d9cfbd', '#e6dfd1', '#bfb19b'][v];
      c.fillStyle = base; c.fillRect(0, 0, w, h);
      c.strokeStyle = ['#a7987f', '#b98a6b', '#eee6d8'][v];
      c.lineWidth = 7;
      c.globalAlpha = 0.75;
      for (let k = 0; k < 7; k++) {
        c.beginPath();
        if (v === 0) { c.arc(180, 820, 120 + k * 105, 0, 7); }
        else if (v === 1) { c.moveTo(0, 120 + k * 130); c.lineTo(w, 120 + k * 130); }
        else { c.moveTo(k * 170, 0); c.lineTo(k * 170 + 90, h / 2); c.lineTo(k * 170, h); }
        c.stroke();
      }
    } else {
      const base = ['#c9beae', '#40585a', '#a89a86'][v];
      c.fillStyle = base; c.fillRect(0, 0, w, h);
      const inks = [['#29585c', '#a5683d', '#e5dccd'], ['#c7b695', '#1f4347', '#8f5a38'], ['#5e4a3a', '#2c5a5d', '#d9cfbf']][v];
      inks.forEach((ink, n) => {
        c.fillStyle = ink;
        c.globalAlpha = 0.86;
        c.beginPath();
        const cx = [250, 760, 540][n], cy = [330, 700, 850][n], s = [300, 270, 170][n];
        for (let a = 0; a < 7; a++) {
          const t = (a / 6) * Math.PI * 2;
          const q = s * (0.7 + 0.5 * ((a * 37 + n * 11) % 7) / 7);
          if (a === 0) c.moveTo(cx + q, cy);
          else c.quadraticCurveTo(cx + Math.cos(t - 0.52) * s * 1.45, cy + Math.sin(t - 0.52) * s * 1.45, cx + Math.cos(t) * (a === 6 ? s * 0.7 : q), cy + Math.sin(t) * q);
        }
        c.fill();
      });
      c.globalAlpha = 0.8; c.strokeStyle = '#d2ad6e'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(0, 700); c.bezierCurveTo(350, 380, 620, 900, 1024, 330); c.stroke();
    }
    // Pile
    for (let k = 0; k < 26000; k++) {
      c.globalAlpha = 0.1;
      c.fillStyle = r() > 0.5 ? '#fff4e0' : '#1d120c';
      c.fillRect(r() * w, r() * h, 2, 4);
    }
  });
  return texture(el);
}

export function art(style: string) {
  // Three panels side by side; each picture maps to one third.
  return texture(canvas(1536, 512, (c, w, h) => {
    const sets = {
      modern: { ground: '#ede6d9', a: ['#b0674a', '#2f2b28', '#c3b59d'] },
      classic: { ground: '#c7ab78', a: ['#4e5a3c', '#7b3a2c', '#e6cf9e'] },
      newmodern: { ground: '#d8cdbd', a: ['#1e5257', '#a35f35', '#26201b'] },
    }[style] ?? { ground: '#ddd', a: ['#555', '#888', '#aaa'] };
    const r = rng(12);
    for (let k = 0; k < 3; k++) {
      const x = k * 512;
      c.save();
      c.beginPath(); c.rect(x, 0, 512, h); c.clip();
      c.globalAlpha = 1;
      c.fillStyle = sets.ground; c.fillRect(x, 0, 512, h);
      if (style === 'classic') {
        const sky = c.createLinearGradient(0, 0, 0, 330);
        sky.addColorStop(0, '#7f8d85'); sky.addColorStop(1, '#ead29c');
        c.fillStyle = sky; c.fillRect(x, 0, 512, 512);
        for (let l = 0; l < 6; l++) {
          c.fillStyle = shade(sets.a[l % 2], -0.03 * l);
          c.beginPath(); c.moveTo(x, 512);
          for (let q = 0; q <= 512; q += 16) c.lineTo(x + q, 250 + l * 42 + Math.sin(q / (60 + l * 13) + k * 2 + l) * 26 + r() * 9);
          c.lineTo(x + 512, 512); c.fill();
        }
      } else {
        sets.a.forEach((ink, n) => {
          c.fillStyle = ink; c.globalAlpha = 0.92;
          c.beginPath();
          c.ellipse(x + 160 + ((n * 170 + k * 90) % 260), 140 + n * 120, 125 - n * 22, 95 + ((k + n) % 3) * 40, n + k, 0, n === 1 ? 3.6 : 7);
          c.fill();
        });
      }
      c.restore();
    }
    for (let k = 0; k < 9000; k++) {
      c.globalAlpha = 0.08; c.fillStyle = r() > 0.5 ? '#ffffff' : '#000000';
      c.fillRect(r() * w, r() * h, 5, 1.5);
    }
  }));
}

export function contact() {
  return texture(canvas(128, 128, (c) => {
    const img = c.createImageData(128, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const f = (v: number) => { const t = Math.max(0, Math.min(1, (1 - Math.abs(v / 63.5 - 1)) / 0.32)); return t * t * (3 - 2 * t); };
      const k = (y * 128 + x) * 4;
      img.data[k] = 38; img.data[k + 1] = 20; img.data[k + 2] = 12;
      img.data[k + 3] = f(x) * f(y) * 255;
    }
    c.putImageData(img, 0, 0);
  }));
}
