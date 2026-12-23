import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { rooms } from '../plan';
import { Builder, type Built } from './builder';
import { makeMaterials, type Materials } from './materials';
import { placeFurniture } from './furniture';
import { BARRIERS, buildArchitecture, buildStand } from './architecture';
import { CEILING } from './heights';
import { LAYOUT, SOLIDS, labelPoint, zoneNameAt } from './layout';
import type { StyleId, ViewMode } from './styles';

interface Bundle { arch: Built; furn: Built; mats: Materials }
interface Pose { p: THREE.Vector3; t: THREE.Vector3; fov: number }
export interface ViewerEvents {
  onRoom?: (index: number) => void;
  onTouched?: () => void;
  onLost?: () => void;
}

const EYE = 1.55;
const CENTRE = new THREE.Vector3(8.7, 0.2, 5.7);
const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const damp = (a: number, b: number, k: number, dt: number) => b + (a - b) * Math.exp(-k * dt);

export class ResidenceViewer {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.5, 240);
  private orbit: OrbitControls;
  private sun = new THREE.DirectionalLight('#fff', 2.5);
  private sky = new THREE.HemisphereLight('#fff6e6', '#b48a6c', 0.7);
  private lamp = new THREE.PointLight('#ffd9a6', 0, 9, 1.6);
  private clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1.5);
  private ground: THREE.Mesh<THREE.CircleGeometry, THREE.ShadowMaterial>;
  private env: THREE.WebGLRenderTarget;
  private bundles = new Map<StyleId, Bundle>();
  private current: Bundle | null = null;
  private swap: { next: Bundle; t: number; changed: boolean } | null = null;
  private mode: ViewMode = 'model';
  private room = 0;
  private cut = 1.5;
  private cutGoal = 1.5;
  private userCut = 1.5;
  private inside = 0;
  private flight: { a: Pose; b: Pose; t: number; time: number; lift: number; inside0: number } | null = null;
  private look = { yaw: 0, pitch: 0, yawGoal: 0, pitchGoal: 0, fov: 66 };
  private walking = { f: 0, s: 0 };
  private velocity = new THREE.Vector2();
  private keys = new Set<string>();
  private pins: (HTMLElement | null)[] = [];
  private raf = 0;
  private last = 0;
  private idle = 0;
  private dirty = 8;
  private lampAt = new THREE.Vector3();
  private reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  private resizer: ResizeObserver;
  private drag: { id: number; x: number; y: number } | null = null;
  private gone = false;

  constructor(private host: HTMLElement, private events: ViewerEvents) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    const r = this.renderer;
    const small = Math.min(window.innerWidth, window.innerHeight) < 700;
    r.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.75 : 2));
    r.setClearAlpha(0);
    r.toneMapping = THREE.NeutralToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false;
    r.localClippingEnabled = true;
    r.domElement.className = 'viewer-canvas';
    r.domElement.tabIndex = 0;
    r.domElement.setAttribute('aria-label', 'Furnished 3D model of the residence. Drag to turn it, scroll to zoom. Inside a room, use the arrow keys to walk.');
    r.domElement.setAttribute('role', 'application');
    r.domElement.dataset.testid = 'canvas-model';
    host.appendChild(r.domElement);

    const pm = new THREE.PMREMGenerator(r);
    const studio = new RoomEnvironment();
    this.env = pm.fromScene(studio, 0.04);
    studio.dispose();
    pm.dispose();
    this.scene.environment = this.env.texture;

    const size = small ? 2048 : 4096;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(size, size);
    this.sun.shadow.radius = 3.5;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.022;
    Object.assign(this.sun.shadow.camera, { left: -14, right: 14, top: 11.5, bottom: -11.5, near: 1, far: 70 });
    this.sun.target.position.copy(CENTRE);
    this.scene.add(this.sun, this.sun.target, this.sky, this.lamp);

    this.ground = new THREE.Mesh(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#2a0b08', opacity: 0.4 }));
    this.ground.position.y = -0.625;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);

    this.orbit = new OrbitControls(this.camera, r.domElement);
    Object.assign(this.orbit, { enableDamping: true, dampingFactor: 0.055, rotateSpeed: 0.62, zoomSpeed: 0.75, panSpeed: 0.7, maxPolarAngle: 1.42, minPolarAngle: 0.12, minDistance: 5, zoomToCursor: true });
    this.orbit.target.copy(CENTRE);
    this.orbit.addEventListener('change', () => this.wake());
    this.orbit.addEventListener('start', () => { this.idle = -1; events.onTouched?.(); });

    this.setSun(15);
    this.resizer = new ResizeObserver(() => this.resize());
    this.resizer.observe(host);
    r.domElement.addEventListener('pointerdown', this.down);
    r.domElement.addEventListener('pointermove', this.move);
    r.domElement.addEventListener('pointerup', this.up);
    r.domElement.addEventListener('pointercancel', this.up);
    r.domElement.addEventListener('wheel', this.wheel, { passive: false });
    r.domElement.addEventListener('keydown', this.keydown);
    window.addEventListener('keyup', this.keyup);
    window.addEventListener('blur', this.release);
    r.domElement.addEventListener('webglcontextlost', this.lost);
    this.resize();
  }

  /** Builds the first interior and brings the model in. */
  start(style: StyleId) {
    this.current = this.bundle(style);
    this.show(this.current);
    const end = this.pose('model');
    const a: Pose = { p: end.p.clone().sub(CENTRE).applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.75).multiplyScalar(1.22).add(CENTRE), t: end.t.clone(), fov: end.fov };
    a.p.y += 3;
    this.fly(a, end, 2.9, 0);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  private bundle(style: StyleId): Bundle {
    const have = this.bundles.get(style);
    if (have) return have;
    const mats = makeMaterials(style);
    const a = new Builder(mats);
    buildArchitecture(a, style);
    buildStand(a);
    const f = new Builder(mats);
    placeFurniture(f, style, LAYOUT);
    const made = { arch: a.finish(this.clip), furn: f.finish(this.clip), mats };
    this.bundles.set(style, made);
    return made;
  }

  private show(b: Bundle) {
    this.scene.add(b.arch.group, b.furn.group);
    this.applyCut(b);
  }

  private applyCut(b: Bundle) {
    for (const part of [b.arch, b.furn]) {
      part.high.visible = this.cut > 2.62;
      for (const c of part.cuts) {
        const h = Math.min(c.y1, this.cut) - c.y0;
        c.o.visible = h > 0.004;
        c.o.scale.y = Math.max(h, 0.004);
        c.o.position.y = c.y0;
      }
    }
    this.clip.constant = this.cut >= CEILING - 0.01 ? 20 : this.cut;
    this.shadows();
  }

  private shadows() {
    this.renderer.shadowMap.needsUpdate = true;
    this.wake();
  }
  private wake() { this.dirty = Math.max(this.dirty, 3); }

  setStyle(style: StyleId) {
    const next = this.bundle(style);
    if (next === this.current && !this.swap) return;
    if (this.swap?.changed && this.current) this.current.furn.group.scale.y = 1;
    if (this.reduce.matches) {
      if (this.current) { this.scene.remove(this.current.arch.group, this.current.furn.group); this.current.furn.group.scale.y = 1; }
      this.swap = null;
      this.current = next;
      next.furn.group.scale.y = 1;
      this.show(next);
    } else this.swap = { next, t: 0, changed: false };
    this.wake();
  }

  setCut(v: number) {
    this.userCut = v;
    if (this.mode !== 'inside') this.cutGoal = v;
    this.wake();
  }

  setSun(hour: number) {
    const day = (hour - 6) / 13;
    const az = Math.PI * (-0.06 + day * 1.12);
    const alt = 0.3 + Math.sin(Math.PI * day) * 0.68;
    this.sun.position.set(Math.cos(az) * Math.cos(alt), Math.sin(alt), Math.sin(az) * Math.cos(alt)).multiplyScalar(34).add(CENTRE);
    const low = 1 - Math.max(0, Math.min(1, (alt - 0.3) / 0.45));
    this.sun.color.set('#fff3df').lerp(new THREE.Color(hour < 12 ? '#ffcfa0' : '#ffae70'), low);
    this.shadows();
  }

  setView(mode: ViewMode, room = this.room) {
    const from = this.mode;
    this.mode = mode;
    this.room = room;
    this.release();
    const target = this.pose(mode, room);
    this.cutGoal = mode === 'inside' ? CEILING : this.userCut;
    const now: Pose = { p: this.camera.position.clone(), t: this.aim(), fov: this.camera.fov };
    this.fly(now, target, from === 'inside' && mode === 'inside' ? 2.1 : 1.9, from === 'inside' && mode === 'inside' ? 5.4 : 0);
    if (mode === 'inside') this.renderer.domElement.focus({ preventScroll: true });
  }

  reset() { this.setView(this.mode, this.room); }

  private aim() {
    if (this.inside > 0.5 && !this.flight) return this.camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(3).add(this.camera.position);
    if (this.flight) return this.camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(8).add(this.camera.position);
    return this.orbit.target.clone();
  }

  private pose(mode: ViewMode, index = 0): Pose {
    const aspect = this.camera.aspect;
    const tall = aspect < 0.85;
    if (mode === 'inside') {
      const r = rooms[index];
      return { p: new THREE.Vector3(r.x, EYE, r.z), t: new THREE.Vector3(r.tx, 1.12, r.tz), fov: tall ? 80 : 66 };
    }
    const tan = Math.tan((15 * Math.PI) / 180);
    if (mode === 'overhead') {
      const d = Math.max(10.6 / (tan * aspect), 7.7 / tan);
      return { p: new THREE.Vector3(CENTRE.x, d, CENTRE.z + 0.01), t: CENTRE.clone(), fov: 30 };
    }
    const az = tall ? 1.12 : 0.42;
    const half = tall ? 8.6 : 11.6;
    const d = Math.max(half / (tan * aspect), 7.9 / tan);
    const polar = tall ? 0.72 : 0.84;
    return {
      p: new THREE.Vector3(Math.sin(az) * Math.sin(polar), Math.cos(polar), Math.cos(az) * Math.sin(polar)).multiplyScalar(d).add(CENTRE),
      t: CENTRE.clone(), fov: 30,
    };
  }

  private fly(a: Pose, b: Pose, time: number, lift: number) {
    this.orbit.enabled = false;
    this.idle = -1;
    this.flight = { a, b, t: 0, time: this.reduce.matches ? 0.001 : time, lift: this.reduce.matches ? 0 : lift, inside0: this.inside };
    this.wake();
  }

  private land() {
    const f = this.flight!;
    this.flight = null;
    if (this.mode === 'inside') {
      const d = f.b.t.clone().sub(f.b.p).normalize();
      this.look.yaw = this.look.yawGoal = Math.atan2(-d.x, -d.z);
      this.look.pitch = this.look.pitchGoal = Math.asin(d.y);
      this.look.fov = f.b.fov;
      return;
    }
    const top = this.mode === 'overhead';
    this.orbit.target.copy(f.b.t);
    this.orbit.minPolarAngle = top ? 0 : 0.12;
    this.orbit.maxPolarAngle = top ? 0.001 : 1.42;
    this.orbit.minAzimuthAngle = top ? 0 : -Infinity;
    this.orbit.maxAzimuthAngle = top ? 0 : Infinity;
    this.orbit.enableRotate = !top;
    this.orbit.screenSpacePanning = top;
    const pan = top ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
    this.orbit.mouseButtons = { LEFT: pan, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
    this.orbit.touches = { ONE: top ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    this.orbit.maxDistance = f.b.p.distanceTo(f.b.t) * 1.35;
    this.orbit.enabled = true;
    this.orbit.update();
    if (!top && !this.reduce.matches) this.idle = 0;
  }

  /** dir > 0 moves closer. */
  zoom(dir: number) {
    this.idle = -1;
    if (this.mode === 'inside') {
      this.look.fov = THREE.MathUtils.clamp(this.look.fov - dir * 8, 32, 88);
      this.wake();
    } else if (!this.flight) {
      const off = this.camera.position.clone().sub(this.orbit.target);
      const d = THREE.MathUtils.clamp(off.length() * (dir > 0 ? 0.8 : 1.25), this.orbit.minDistance, this.orbit.maxDistance);
      const end = this.orbit.target.clone().add(off.setLength(d));
      const max = this.orbit.maxDistance;
      const t = this.orbit.target.clone();
      this.fly({ p: this.camera.position.clone(), t, fov: 30 }, { p: end, t: t.clone(), fov: 30 }, 0.45, 0);
      this.keepMax = max;
    }
  }
  private keepMax = 0;

  /** Turns the model a step, for the on-screen buttons and keyboard. */
  turn(angle: number) {
    this.idle = -1;
    if (this.mode === 'inside') { this.look.yawGoal += angle; this.wake(); return; }
    if (this.mode !== 'model' || this.flight) return;
    const end = this.camera.position.clone().sub(this.orbit.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), angle).add(this.orbit.target);
    this.camera.position.copy(end);
    this.orbit.update();
    this.wake();
  }

  walk(f: number, s: number) { this.walking = { f, s }; this.wake(); }

  setPins(els: (HTMLElement | null)[]) { this.pins = els; this.wake(); }

  private resize() {
    const w = Math.max(1, this.host.clientWidth), h = Math.max(1, this.host.clientHeight);
    this.renderer.setSize(w, h);
    const turned = this.current && this.mode !== 'inside' && Math.abs(this.camera.aspect - w / h) > 0.25;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.frameOffset();
    this.wake();
    if (turned) this.setView(this.mode, this.room);
  }

  /** Keeps the model centred in the space the controls leave free. */
  private frameOffset() {
    const w = this.host.clientWidth, h = this.host.clientHeight, k = 1 - this.inside;
    const wide = w >= 1024;
    const ox = wide ? -92 * k : 0, oy = (wide ? 40 : 62) * k;
    if (w && h) this.camera.setViewOffset(w, h, ox, oy, w, h);
  }

  private down = (e: PointerEvent) => {
    this.events.onTouched?.();
    if (this.mode !== 'inside' || this.flight) return;
    this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    this.renderer.domElement.setPointerCapture(e.pointerId);
  };
  private move = (e: PointerEvent) => {
    if (!this.drag || this.drag.id !== e.pointerId) return;
    const k = (this.camera.fov / 66) * 0.0036;
    this.look.yawGoal += (e.clientX - this.drag.x) * k;
    this.look.pitchGoal = THREE.MathUtils.clamp(this.look.pitchGoal + (e.clientY - this.drag.y) * k, -1.1, 0.85);
    this.drag.x = e.clientX;
    this.drag.y = e.clientY;
    this.wake();
  };
  private up = () => { this.drag = null; };
  private wheel = (e: WheelEvent) => {
    if (this.mode !== 'inside') return;
    e.preventDefault();
    this.look.fov = THREE.MathUtils.clamp(this.look.fov + e.deltaY * 0.03, 32, 88);
    this.wake();
  };
  private keydown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (k === '+' || k === '=') return this.zoom(1);
    if (k === '-') return this.zoom(-1);
    if (!['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', 'q', 'e'].includes(k)) return;
    e.preventDefault();
    if (this.mode === 'inside') { this.keys.add(k); this.events.onTouched?.(); this.wake(); }
    else if (k === 'arrowleft' || k === 'arrowright') this.turn(k === 'arrowleft' ? -0.12 : 0.12);
  };
  private keyup = (e: KeyboardEvent) => { this.keys.delete(e.key.toLowerCase()); };
  private release = () => { this.keys.clear(); this.walking = { f: 0, s: 0 }; this.velocity.set(0, 0); this.drag = null; };
  private lost = (e: Event) => { e.preventDefault(); if (!this.gone) this.events.onLost?.(); };

  private blocked(x: number, z: number) {
    const near = (o: { x0: number; x1: number; z0: number; z1: number }, r: number) => {
      const dx = Math.max(o.x0 - x, 0, x - o.x1), dz = Math.max(o.z0 - z, 0, z - o.z1);
      return dx * dx + dz * dz < r * r;
    };
    if (x < -0.85 || x > 18.2 || z < 0.2 || z > 11.2) return true;
    return BARRIERS.some((o) => near(o, 0.17)) || SOLIDS.some((o) => near(o, 0.04));
  }

  private roam(dt: number) {
    const has = (...k: string[]) => (k.some((q) => this.keys.has(q)) ? 1 : 0);
    const f = this.walking.f + has('w', 'arrowup') - has('s', 'arrowdown');
    const s = this.walking.s + has('d') - has('a');
    const turn = has('arrowleft', 'q') - has('arrowright', 'e');
    const L = this.look;
    L.yawGoal += turn * dt * 1.7;
    this.velocity.x = damp(this.velocity.x, s * 1.5, 9, dt);
    this.velocity.y = damp(this.velocity.y, f * 1.7, 9, dt);
    if (this.velocity.length() > 0.01) {
      const c = Math.cos(L.yaw), n = Math.sin(L.yaw), p = this.camera.position;
      const dx = (-n * this.velocity.y + c * this.velocity.x) * dt;
      const dz = (-c * this.velocity.y - n * this.velocity.x) * dt;
      const stuck = this.blocked(p.x, p.z);
      if (stuck || !this.blocked(p.x + dx, p.z)) p.x += dx;
      if (stuck || !this.blocked(p.x, p.z + dz)) p.z += dz;
      const name = zoneNameAt(p.x, p.z);
      const at = rooms.findIndex((r) => r.name === name);
      if (at >= 0 && at !== this.room) { this.room = at; this.events.onRoom?.(at); }
      this.wake();
    }
    const smoothing = this.reduce.matches ? 60 : 14;
    L.yaw = damp(L.yaw, L.yawGoal, smoothing, dt);
    L.pitch = damp(L.pitch, L.pitchGoal, smoothing, dt);
    if (Math.abs(L.yaw - L.yawGoal) > 0.0005 || Math.abs(L.pitch - L.pitchGoal) > 0.0005) this.wake();
    if (Math.abs(this.camera.fov - L.fov) > 0.02) {
      this.camera.fov = damp(this.camera.fov, L.fov, 9, dt);
      this.camera.updateProjectionMatrix();
      this.wake();
    }
    this.camera.rotation.set(L.pitch, L.yaw, 0, 'YXZ');
  }

  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;

    if (this.flight) {
      const f = this.flight;
      f.t = Math.min(1, f.t + dt / f.time);
      const e = smooth(f.t);
      this.camera.position.lerpVectors(f.a.p, f.b.p, e);
      this.camera.position.y += Math.sin(Math.PI * e) * f.lift;
      const t = new THREE.Vector3().lerpVectors(f.a.t, f.b.t, e);
      this.camera.up.set(0, 1, 0);
      this.camera.lookAt(t);
      this.camera.fov = THREE.MathUtils.lerp(f.a.fov, f.b.fov, e);
      this.inside = THREE.MathUtils.lerp(f.inside0, this.mode === 'inside' ? 1 : 0, e);
      this.camera.near = this.camera.position.y > 5 ? 1 : 0.06;
      this.camera.updateProjectionMatrix();
      this.frameOffset();
      this.wake();
      if (f.t >= 1) {
        this.land();
        if (this.keepMax) { this.idle = -1; this.orbit.maxDistance = this.keepMax; this.keepMax = 0; }
      }
    } else if (this.mode === 'inside') this.roam(dt);
    else {
      // A slow turn on arrival, given up as soon as someone takes hold
      if (this.idle >= 0 && this.mode === 'model') {
        this.idle += dt;
        const speed = Math.min(1, this.idle / 2.5) * Math.max(0, 1 - Math.max(0, this.idle - 22) / 4) * 0.035;
        if (speed > 0) {
          this.camera.position.sub(this.orbit.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), speed * dt).add(this.orbit.target);
          this.wake();
        } else this.idle = -1;
      }
      this.orbit.update();
      this.orbit.target.x = THREE.MathUtils.clamp(this.orbit.target.x, -2, 20);
      this.orbit.target.z = THREE.MathUtils.clamp(this.orbit.target.z, -2, 14);
      this.orbit.target.y = THREE.MathUtils.clamp(this.orbit.target.y, -0.4, 2);
      const near = this.camera.position.y > 5 ? 1 : 0.06;
      if (near !== this.camera.near) { this.camera.near = near; this.camera.updateProjectionMatrix(); }
    }

    if (Math.abs(this.cut - this.cutGoal) > 0.001 && this.current) {
      const next = this.reduce.matches ? this.cutGoal : damp(this.cut, this.cutGoal, this.flight ? 3.4 : 11, dt);
      this.cut = Math.abs(next - this.cutGoal) < 0.004 ? this.cutGoal : next;
      this.applyCut(this.current);
    }

    if (this.swap && this.current) {
      const s = this.swap;
      s.t += dt;
      if (!s.changed) {
        const k = Math.min(1, s.t / 0.34);
        this.current.furn.group.scale.y = Math.max(0.004, 1 - k * k * k);
        if (k >= 1) {
          this.scene.remove(this.current.arch.group, this.current.furn.group);
          this.current.furn.group.scale.y = 1;
          this.current = s.next;
          this.current.furn.group.scale.y = 0.004;
          this.show(this.current);
          s.changed = true;
          s.t = 0;
        }
      } else {
        const k = Math.min(1, s.t / 0.85), q = k - 1;
        this.current.furn.group.scale.y = Math.max(0.004, 1 + 2.1 * q * q * q + 1.1 * q * q);
        if (k >= 1) { this.current.furn.group.scale.y = 1; this.swap = null; }
      }
      this.shadows();
    }

    if (this.dirty > 0) {
      this.dirty--;
      this.light(dt);
      this.renderer.render(this.scene, this.camera);
      this.placePins();
    }
  };

  private light(dt: number) {
    const k = this.inside;
    this.scene.environmentIntensity = 0.32 + k * 0.3;
    this.sky.intensity = 0.62 + k * 0.85;
    this.sun.intensity = 2.45 + k * 1.5;
    this.ground.material.opacity = 0.42 * (1 - k * 0.6);
    const p = this.camera.position;
    this.lampAt.set(THREE.MathUtils.clamp(p.x, 0.6, 17), 2.35, THREE.MathUtils.clamp(p.z, 0.6, 10.8));
    if (k > 0.5 && this.lamp.intensity > 0.1) this.lamp.position.lerp(this.lampAt, 1 - Math.exp(-3 * dt));
    else this.lamp.position.copy(this.lampAt);
    this.lamp.intensity = 5 * Math.max(0, k * 2 - 1);
    // Close the roof to the sun only when standing under it
    const roof = k > 0.6;
    if (this.current && Boolean(this.current.mats.ceiling.userData.roof) !== roof) {
      this.current.arch.group.traverse((o) => {
        if (o instanceof THREE.Mesh && o.material === this.current!.mats.ceiling) o.castShadow = roof;
      });
      this.current.mats.ceiling.userData.roof = roof;
      this.renderer.shadowMap.needsUpdate = true;
    }
  }

  private pinPoint = new THREE.Vector3();
  private placePins() {
    if (!this.pins.length) return;
    const w = this.host.clientWidth, h = this.host.clientHeight;
    rooms.forEach((r, i) => {
      const el = this.pins[i];
      if (!el) return;
      const at = labelPoint(r);
      this.pinPoint.set(at.x, Math.min(this.cut, 1.5) + 0.15, at.z).project(this.camera);
      const off = this.inside > 0.12 || this.pinPoint.z > 1;
      el.style.visibility = off ? 'hidden' : 'visible';
      if (!off) el.style.transform = `translate3d(${((this.pinPoint.x + 1) * w) / 2}px, ${((1 - this.pinPoint.y) * h) / 2}px, 0)`;
    });
  }

  dispose() {
    this.gone = true;
    cancelAnimationFrame(this.raf);
    this.resizer.disconnect();
    window.removeEventListener('keyup', this.keyup);
    window.removeEventListener('blur', this.release);
    this.orbit.dispose();
    for (const b of this.bundles.values()) {
      for (const g of [b.arch.group, b.furn.group]) g.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
      for (const m of Object.values(b.mats)) { m.map?.dispose(); m.dispose(); }
    }
    this.ground.geometry.dispose();
    this.ground.material.dispose();
    this.env.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
