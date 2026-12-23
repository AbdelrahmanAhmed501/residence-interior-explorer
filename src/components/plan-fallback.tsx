import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { floors, rooms, walls } from '../plan';
import { LAYOUT, labelPoint, zoneNameAt, type Item } from '../scene/layout';
import type { StyleMeta, ViewMode } from '../scene/styles';

export interface ModelApi {
  zoom: (dir: number) => void;
  turn: (angle: number) => void;
  walk: (f: number, s: number) => void;
  reset: () => void;
}

const HIDDEN: Item['k'][] = ['pendant', 'art', 'mirror', 'towels'];

function Piece({ o, meta }: { o: Item; meta: StyleMeta }) {
  const { w, d, k } = o;
  const c = meta.plan;
  const box = (x: number, y: number, bw: number, bh: number, fill = c.furniture, r = 0.05) => (
    <rect x={x} y={y} width={bw} height={bh} rx={r} fill={fill} stroke={c.wall} strokeOpacity={0.55} strokeWidth={0.02} />
  );
  const round = (r: number, fill = c.furniture, x = 0, y = 0) => <circle cx={x} cy={y} r={r} fill={fill} stroke={c.wall} strokeOpacity={0.55} strokeWidth={0.02} />;
  let art;
  if (k === 'rug') art = <><rect x={-w / 2} y={-d / 2} width={w} height={d} fill={c.accent} opacity={0.5} /><rect x={-w / 2 + 0.12} y={-d / 2 + 0.12} width={w - 0.24} height={d - 0.24} fill="none" stroke={c.furniture} strokeWidth={0.03} /></>;
  else if (k === 'bed') art = <>{box(-w / 2, -d / 2, w, d)}{box(-w / 2 + 0.08, -d / 2 + 0.12, w / 2 - 0.12, 0.42)}{box(0.04, -d / 2 + 0.12, w / 2 - 0.12, 0.42)}{box(-w / 2, d / 2 - 0.75, w, 0.55, c.accent)}</>;
  else if (k === 'sofa') art = <>{box(-w / 2, -d / 2, w, d)}{box(-w / 2, -d / 2, w, 0.22)}{box(-w / 2 + 0.18, -d / 2 + 0.22, w / 2 - 0.18, d - 0.24)}{box(0, -d / 2 + 0.22, w / 2 - 0.18, d - 0.24)}</>;
  else if (k === 'armchair' || k === 'terraceChair') art = <>{box(-w / 2, -d / 2, w, d, c.accent, 0.14)}{box(-w / 2 + 0.12, -d / 2 + 0.2, w - 0.24, d - 0.22)}</>;
  else if (k === 'chair') art = <>{box(-w / 2, -d / 2, w, d)}{box(-w / 2, -d / 2, w, 0.09, c.accent)}</>;
  else if (k === 'plant' || k === 'planter') art = Array.from({ length: 7 }, (_, n) => <ellipse key={n} rx={0.07} ry={w * 0.3} cy={-w * 0.2} transform={`rotate(${n * 51.4})`} fill="#6d7d53" stroke={c.wall} strokeWidth={0.012} />);
  else if (k === 'pouf' || k === 'side' || k === 'lamp' || k === 'terraceTable') art = round(w / 2, k === 'lamp' ? '#f1cf8b' : c.furniture);
  else if (k === 'tub') art = <>{box(-w / 2, -d / 2, w, d, '#f6f2ea', 0.18)}{box(-w / 2 + 0.1, -d / 2 + 0.1, w - 0.2, d - 0.2, '#dbe4e2', 0.2)}</>;
  else if (k === 'wc') art = <>{box(-w / 2, -d / 2, w, 0.2, '#f6f2ea')}<ellipse cy={0.06} rx={0.18} ry={0.25} fill="#f6f2ea" stroke={c.wall} strokeWidth={0.02} /></>;
  else if (k === 'vanity') art = <>{box(-w / 2, -d / 2, w, d)}{round(Math.min(w, d) * 0.33, '#dbe4e2')}</>;
  else if (k === 'kitchen') {
    art = (
      <g transform="translate(-8.8 -2.15)">
        {box(7.18, 0.12, 0.6, 2.25)}{box(7.18, 0.12, 3.24, 0.6)}{box(9.82, 0.12, 0.6, 3.1)}
        {box(7.18, 2.38, 0.68, 0.74, c.accent)}{box(7.18, 3.14, 0.68, 0.74, c.accent)}{box(9.82, 3.24, 0.6, 0.92, c.accent)}
        {box(8.45, 0.22, 0.66, 0.4, '#dbe4e2')}{box(9.87, 1.5, 0.5, 0.8, c.wall)}
        {[1.68, 2.12].map((y) => [10.0, 10.24].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r={0.09} fill="none" stroke={c.furniture} strokeWidth={0.025} />))}
        {box(8.02, 3.9, 0.66, 0.32)}
      </g>
    );
  } else if (k === 'stairs') art = <>{Array.from({ length: 10 }, (_, n) => <path key={n} d={`M${-w / 2} ${-1.4 + n * 0.33}h1.12M${w / 2} ${-1.4 + n * 0.33}h-1.12`} stroke={c.wall} strokeWidth={0.025} />)}</>;
  else if (k === 'lift') art = <>{box(-w / 2, -d / 2, w, d)}<path d={`M${-w / 2} ${-d / 2}L${w / 2} ${d / 2}M${w / 2} ${-d / 2}L${-w / 2} ${d / 2}`} stroke={c.wall} strokeWidth={0.02} /></>;
  else art = box(-w / 2, -d / 2, w, d, k === 'dining' || k === 'coffee' ? c.accent : c.furniture, k === 'dining' ? 0.25 : 0.04);
  return <g transform={`translate(${o.x} ${o.z}) rotate(${-o.r})`}>{art}</g>;
}

/** The furnished plan as a drawing, for browsers that cannot show the 3D model. */
export function PlanFallback({ meta, mode, room, hot, api, onRoom, onHot, onRetry }: {
  meta: StyleMeta; mode: ViewMode; room: number; hot: number;
  api: RefObject<ModelApi | null>;
  onRoom: (i: number) => void; onHot: (i: number) => void; onRetry: () => void;
}) {
  const [cam, setCam] = useState({ zoom: 1, x: 0, y: 0, turn: -24 });
  const [dragging, setDragging] = useState(false);
  const grip = useRef<{ x: number; y: number; moved: number } | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const go = () => {
      if (mode !== 'inside') { setCam({ zoom: 1, x: 0, y: 0, turn: -24 }); return; }
      const p = labelPoint(rooms[room]);
      const unit = (svg.current?.clientWidth ?? 800) / 20.6;
      setCam((c) => ({ ...c, zoom: 2.5, x: -(p.x - 8.7) * unit * 2.5, y: -(p.z - 5.7) * unit * 2.5 }));
    };
    go();
    api.current = {
      zoom: (dir) => setCam((c) => { const z = Math.max(0.6, Math.min(5, c.zoom * (dir > 0 ? 1.25 : 0.8))); return { ...c, zoom: z, x: (c.x * z) / c.zoom, y: (c.y * z) / c.zoom }; }),
      turn: (a) => setCam((c) => ({ ...c, turn: c.turn - (a * 180) / Math.PI })),
      walk: () => undefined,
      reset: go,
    };
    return () => { api.current = null; };
  }, [mode, room, api]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => { e.preventDefault(); api.current?.zoom(e.deltaY < 0 ? 1 : -1); };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [api]);

  const move = (e: PointerEvent) => {
    const g = grip.current;
    if (!g) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    g.x = e.clientX; g.y = e.clientY; g.moved += Math.abs(dx) + Math.abs(dy);
    if (g.moved < 5) return;
    setDragging(true);
    setCam((c) => mode === 'model' ? { ...c, turn: c.turn + dx * 0.3 } : { ...c, x: c.x + dx, y: c.y + dy });
  };
  const end = () => { grip.current = null; setDragging(false); };
  const here = rooms[room];
  const c = meta.plan;

  return (
    <>
      <div ref={host} className={`plan2d ${dragging ? 'dragging' : ''}`} data-testid="plan-fallback"
        onPointerDown={(e) => { grip.current = { x: e.clientX, y: e.clientY, moved: 0 }; }} onPointerMove={move} onPointerUp={end} onPointerLeave={end}>
        <svg ref={svg} viewBox="-1.6 -0.5 20.6 12.4" role="group" aria-label="Furnished plan of the residence"
          style={{ transform: `translate(${cam.x}px, ${cam.y}px) ${mode === 'model' ? `rotateX(48deg) rotateZ(${cam.turn}deg)` : ''} scale(${cam.zoom})` }}>
          <rect x={-1.3} y={-0.35} width={20} height={12.1} fill="#f3ead9" />
          {floors.map((f, n) => <rect key={n} x={f.x} y={f.z} width={f.w} height={f.d} fill={f.kind === 'wood' ? c.wood : f.kind === 'tile' ? c.tile : f.kind === 'core' ? '#cfc4b3' : '#c7a182'} />)}
          {LAYOUT.filter((o) => !HIDDEN.includes(o.k)).map((o, n) => <Piece key={n} o={o} meta={meta} />)}
          {walls.map((w, n) => {
            const along = w.z === w.endZ;
            return (
              <g key={n}>
                <line x1={w.x} y1={w.z} x2={w.endX} y2={w.endZ} stroke={c.wall} strokeWidth={w.thickness} strokeLinecap="square" />
                {w.openings.map((o, m) => {
                  const a = o.at - o.width / 2, e = o.at + o.width / 2;
                  const [x1, y1, x2, y2] = along ? [w.x + a, w.z, w.x + e, w.z] : [w.x, w.z + a, w.x, w.z + e];
                  const glazed = o.kind === 'window' || o.kind === 'high' || o.kind === 'balcony';
                  return <g key={m}><line {...{ x1, y1, x2, y2 }} stroke="#f3ead9" strokeWidth={w.thickness + 0.02} />{glazed && <line {...{ x1, y1, x2, y2 }} stroke="#7ba0a3" strokeWidth={0.06} />}</g>;
                })}
              </g>
            );
          })}
          <g fill="none" stroke={c.wall} strokeWidth={0.07}><path d="M0 3.45H-1V7.05H0M18 3.65h.35v3.8H18" /></g>
          {mode === 'inside' && (
            <g transform={`translate(${here.x} ${here.z}) rotate(${(Math.atan2(here.tz - here.z, here.tx - here.x) * 180) / Math.PI})`}>
              <path d="M0 0L2.2 -1.35A2.6 2.6 0 0 1 2.2 1.35Z" fill="#f2c25f" opacity={0.42} /><circle r={0.14} fill="#9b4132" stroke="#f3ead9" strokeWidth={0.05} />
            </g>
          )}
          {floors.map((f, n) => {
            const i = rooms.findIndex((r) => r.name === zoneNameAt(f.x + f.w / 2, f.z + f.d / 2));
            if (i < 0 || f.kind === 'core') return null;
            return <rect key={n} className={`plan-room ${hot === i ? 'hot' : ''}`} x={f.x} y={f.z} width={f.w} height={f.d} onPointerEnter={() => onHot(i)} onPointerLeave={() => onHot(-1)} onClick={() => onRoom(i)} data-testid={`plan-room-${i}-${n}`}><title>{rooms[i].name}</title></rect>;
          })}
        </svg>
      </div>
      <div className="plan-note" role="status" data-testid="status-fallback">
        This browser can't show the 3D model right now, so here is the furnished plan. Drag it, zoom, and choose rooms and styles as usual.{' '}
        <button type="button" onClick={onRetry} data-testid="button-retry-3d">Try 3D again</button>
      </div>
    </>
  );
}
