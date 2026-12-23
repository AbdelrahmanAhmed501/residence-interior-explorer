import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Minus, Plus, RotateCcw, RotateCw, Maximize, SlidersHorizontal } from 'lucide-react';
import { rooms } from '../plan';
import { PlanFallback, type ModelApi } from '@/components/plan-fallback';
import { PlanNotes } from '@/components/plan-notes';
import { STYLES, type StyleId, type ViewMode } from '../scene/styles';
import type { ResidenceViewer } from '../scene/viewer';

const VIEWS: { id: ViewMode; label: string }[] = [
  { id: 'model', label: 'Model' }, { id: 'overhead', label: 'Overhead' }, { id: 'inside', label: 'Inside' },
];
const clock = (h: number) => {
  const whole = Math.floor(h), min = Math.round((h - whole) * 60);
  return `${((whole + 11) % 12) + 1}:${String(min).padStart(2, '0')} ${whole < 12 ? 'am' : 'pm'}`;
};

export default function Home() {
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<ResidenceViewer | null>(null);
  const flat = useRef<ModelApi | null>(null);
  const pins = useRef<(HTMLDivElement | null)[]>([]);
  const strip = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'flat'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [style, setStyle] = useState<StyleId>('modern');
  const [busy, setBusy] = useState<StyleId | null>(null);
  const [mode, setMode] = useState<ViewMode>('model');
  const [room, setRoom] = useState(0);
  const [hot, setHot] = useState(-1);
  const [cut, setCut] = useState(1.5);
  const [sun, setSun] = useState(15);
  const [touched, setTouched] = useState(false);
  const [open, setOpen] = useState(false);
  const live = useRef({ style, mode, room, cut, sun });
  live.current = { style, mode, room, cut, sun };

  useEffect(() => {
    let dead = false;
    let made: ResidenceViewer | null = null;
    const fail = (e?: unknown) => {
      if (dead) return;
      if (e) console.warn('3D view unavailable, showing the plan instead.', e);
      made?.dispose();
      made = null;
      viewer.current = null;
      setPhase('flat');
    };
    setPhase('loading');
    void import('../scene/viewer').then(async ({ ResidenceViewer: Viewer }) => {
      // Let the drawing on the loading screen paint first
      await new Promise((r) => setTimeout(r, 350));
      if (dead || !host.current) return;
      made = new Viewer(host.current, { onRoom: setRoom, onTouched: () => setTouched(true), onLost: () => fail(new Error('Graphics context lost')) });
      const now = live.current;
      made.setCut(now.cut);
      made.setSun(now.sun);
      made.setPins(pins.current);
      made.start(now.style);
      if (now.mode !== 'model') made.setView(now.mode, now.room);
      viewer.current = made;
      setPhase('ready');
    }).catch(fail);
    return () => { dead = true; made?.dispose(); viewer.current = null; };
  }, [attempt]);

  useEffect(() => {
    if (mode !== 'inside') return;
    const el = strip.current?.children[room] as HTMLElement | undefined;
    if (el && strip.current) strip.current.scrollTo({ left: el.offsetLeft - 60, behavior: 'smooth' });
  }, [room, mode]);

  const go = useCallback((next: ViewMode, index?: number) => {
    const target = index ?? live.current.room;
    setMode(next);
    setRoom(target);
    setHot(-1);
    setTouched(next !== 'model');
    viewer.current?.setView(next, target);
  }, []);

  const pick = (id: StyleId) => {
    if (id === style || busy) return;
    if (!viewer.current) { setStyle(id); return; }
    setBusy(id);
    setStyle(id);
    // Two frames, so the pressed state shows before the new interior is built
    requestAnimationFrame(() => requestAnimationFrame(() => {
      try { viewer.current?.setStyle(id); } finally { setBusy(null); }
    }));
  };

  const api = () => viewer.current ?? flat.current;
  const meta = STYLES.find((s) => s.id === style)!;
  const inside = mode === 'inside';
  const isFlat = phase === 'flat';

  const segment = (where: string) => (
    <div className="seg" role="group" aria-label="View" style={{ '--at': VIEWS.findIndex((v) => v.id === mode) } as CSSProperties}>
      {VIEWS.map((v) => (
        <button key={v.id} type="button" aria-pressed={mode === v.id} onClick={() => go(v.id)} data-testid={`button-view-${v.id}-${where}`}>{v.label}</button>
      ))}
    </div>
  );
  const hold = (f: number, s: number) => ({
    onPointerDown: () => viewer.current?.walk(f, s),
    onPointerUp: () => viewer.current?.walk(0, 0),
    onPointerLeave: () => viewer.current?.walk(0, 0),
    onPointerCancel: () => viewer.current?.walk(0, 0),
    onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
    onKeyDown: (e: { key: string }) => { if (e.key === 'Enter' || e.key === ' ') viewer.current?.walk(f, s); },
    onKeyUp: () => viewer.current?.walk(0, 0),
    onBlur: () => viewer.current?.walk(0, 0),
  });

  return (
    <main className={`residence ${isFlat ? 'flat' : ''}`} data-style={style} data-mode={mode}>
      <div className="sky" />
      <div className="stage" ref={host} />

      {isFlat && (
        <PlanFallback meta={meta} mode={mode} room={room} hot={hot} api={flat} onRoom={(i) => go('inside', i)} onHot={setHot} onRetry={() => setAttempt((n) => n + 1)} />
      )}

      <div aria-hidden={inside || isFlat} style={{ display: isFlat ? 'none' : undefined }}>
        {rooms.map((r, i) => (
          <div key={r.name} className="pin" ref={(el) => { pins.current[i] = el; }}>
            <button type="button" className={hot === i ? 'hot' : ''} aria-label={`Step into ${r.name}`} tabIndex={-1}
              onPointerEnter={() => setHot(i)} onPointerLeave={() => setHot(-1)} onClick={() => go('inside', i)} data-testid={`pin-room-${i}`}>{r.name}</button>
          </div>
        ))}
      </div>

      <header className="masthead">
        <h1>{inside ? rooms[room].name : 'Residence'}</h1>
        <p data-testid="text-context">{inside ? `Residence, ${meta.name}` : '18.0 by 11.4 m, on one floor'}</p>
      </header>

      <div className="views">{segment('top')}<PlanNotes /></div>
      {!isFlat && <p className={`hint ${touched || phase !== 'ready' ? 'gone' : ''}`}>Drag to turn it. Choose a room to step inside.</p>}

      <nav className="index" aria-label="Rooms">
        {rooms.map((r, i) => (
          <button key={r.name} type="button" className={hot === i ? 'hot' : ''} aria-current={inside && room === i} onPointerEnter={() => setHot(i)} onPointerLeave={() => setHot(-1)}
            onFocus={() => setHot(i)} onBlur={() => setHot(-1)} onClick={() => go('inside', i)} data-testid={`button-room-${i}`}><span>{r.name}</span></button>
        ))}
      </nav>

      <div className="deck">
        <div className="mobile-toggle">
          {segment('deck')}
          <button type="button" className="paper-btn" aria-label="Light and view controls" aria-expanded={open} onClick={() => setOpen(!open)} data-testid="button-toggle-controls"><SlidersHorizontal size={19} strokeWidth={1.6} /></button>
        </div>
        <div className="room-strip" ref={strip}>
          {rooms.map((r, i) => <button key={r.name} type="button" aria-current={inside && room === i} onClick={() => go('inside', i)} data-testid={`button-room-strip-${i}`}>{r.name}</button>)}
        </div>
        <div className="samples" role="group" aria-label="Interior style">
          {STYLES.map((s) => (
            <button key={s.id} type="button" className="sample" aria-pressed={style === s.id} data-busy={busy === s.id} onClick={() => pick(s.id)} data-testid={`button-style-${s.id}`}>
              <span className="chips" aria-hidden="true">{s.chips.map((c) => <i key={c} style={{ background: c }} />)}</span>
              <strong>{s.name}</strong>
              <small>{s.line}</small>
            </button>
          ))}
        </div>

        <section className="bench" data-open={open} aria-label="Light and view controls">
          {!isFlat && (
            <div className="slider sun">
              <label htmlFor="sun">Sunlight<output data-testid="text-sun">{clock(sun)}</output></label>
              <input id="sun" type="range" min={7} max={18} step={0.25} value={sun} aria-valuetext={clock(sun)} onChange={(e) => { const v = Number(e.target.value); setSun(v); viewer.current?.setSun(v); }} data-testid="input-sun" />
            </div>
          )}
          {!isFlat && !inside && (
            <div className="slider" style={{ '--fill': `${((cut - 0.6) / 2.3) * 100}%` } as CSSProperties}>
              <label htmlFor="cut">Walls cut at<output data-testid="text-cut">{cut >= 2.9 ? 'Full height' : `${cut.toFixed(2)} m`}</output></label>
              <input id="cut" type="range" min={0.6} max={2.9} step={0.05} value={cut} aria-valuetext={`${cut.toFixed(2)} metres`} onChange={(e) => { const v = Number(e.target.value); setCut(v); viewer.current?.setCut(v); }} data-testid="input-cut" />
            </div>
          )}
          {inside && !isFlat && (
            <>
              <p className="walk-hint">Drag to look around. Walk with the arrow keys or hold these.</p>
              <div className="tools">
                <button type="button" aria-label="Walk left" {...hold(0, -1)} data-testid="button-walk-left"><ArrowLeft size={20} strokeWidth={1.5} /></button>
                <button type="button" aria-label="Walk forward" {...hold(1, 0)} data-testid="button-walk-forward"><ArrowUp size={20} strokeWidth={1.5} /></button>
                <button type="button" aria-label="Walk back" {...hold(-1, 0)} data-testid="button-walk-back"><ArrowDown size={20} strokeWidth={1.5} /></button>
                <button type="button" aria-label="Walk right" {...hold(0, 1)} data-testid="button-walk-right"><ArrowRight size={20} strokeWidth={1.5} /></button>
              </div>
            </>
          )}
          <div className="tools">
            <button type="button" aria-label="Turn left" disabled={mode === 'overhead' || (isFlat && inside)} onClick={() => api()?.turn(0.4)} data-testid="button-turn-left"><RotateCcw size={19} strokeWidth={1.5} /></button>
            <button type="button" aria-label="Turn right" disabled={mode === 'overhead' || (isFlat && inside)} onClick={() => api()?.turn(-0.4)} data-testid="button-turn-right"><RotateCw size={19} strokeWidth={1.5} /></button>
            <button type="button" aria-label="Zoom out" onClick={() => api()?.zoom(-1)} data-testid="button-zoom-out"><Minus size={20} strokeWidth={1.5} /></button>
            <button type="button" aria-label="Zoom in" onClick={() => api()?.zoom(1)} data-testid="button-zoom-in"><Plus size={20} strokeWidth={1.5} /></button>
            <button type="button" aria-label="Reset view" onClick={() => api()?.reset()} data-testid="button-reset"><Maximize size={18} strokeWidth={1.5} /></button>
          </div>
        </section>
      </div>

      <div className={`loading ${phase !== 'loading' ? 'done' : ''}`} role="status" aria-hidden={phase !== 'loading'}>
        <div>
          <svg viewBox="0 0 180 114" aria-hidden="true">
            <path pathLength={1} strokeWidth={2.2} d="M0 0H180V36H170V75H180V114H0V71H3.5V34H0Z" />
            <path pathLength={1} strokeWidth={1.4} style={{ animationDelay: '0.35s' }} d="M0 34H41M51 34V0M71 0V43H88M97 43H105V0M118 0V37M38 45V71H0M51 57V68M51 83V114M71 57V114M84 57H132V114M104 57V114M87 57V74H104" />
          </svg>
          <p>Setting your home on the table</p>
        </div>
      </div>
    </main>
  );
}
