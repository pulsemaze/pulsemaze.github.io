// Continuously animated technical diagrams. Animations run only while visible and stop under Reduced Motion.
import { useEffect, useRef, type ReactNode } from 'react';
import { useInView, useReducedMotion } from '../shared/hooks';
import { EVAL } from './content';

function useLive<T extends Element>() {
  const ref = useRef<T>(null);
  const seen = useInView(ref, '80px');
  const reduced = useReducedMotion();
  const live = seen && !reduced;
  useEffect(() => {
    const el = ref.current as unknown as SVGSVGElement | null;
    el?.querySelectorAll('svg').forEach((s) => (live ? s.unpauseAnimations() : s.pauseAnimations()));
    if (el instanceof SVGSVGElement) { if (live) el.unpauseAnimations(); else el.pauseAnimations(); }
  }, [live]);
  return { ref, live, reduced };
}

function Wrap({ children, className = '', label }: { children: (live: boolean) => ReactNode; className?: string; label: string }) {
  const { ref, live } = useLive<HTMLDivElement>();
  return <div ref={ref} className={`dg ${className} ${live ? 'is-live' : 'is-paused'}`} role="img" aria-label={label}>{children(live)}</div>;
}

/** Observe → Decide → Act → Outcome → Update, a ring with a travelling pulse and sequential node highlight. */
export function RLLoop() {
  const steps = [
    { t: 'Observe', d: 'Sight, last-known position, walls, routes' },
    { t: 'Decide', d: 'Policy network (PPO)' },
    { t: 'Act', d: 'Pursue · Intercept · Search · Explore · Guard' },
    { t: 'Outcome', d: 'Capture, escape, time' },
    { t: 'Update', d: 'Reward shapes the next policy' },
  ];
  const R = 200, C = 260;
  const pos = steps.map((_, i) => { const a = -Math.PI / 2 + (i / steps.length) * Math.PI * 2; return [C + R * Math.cos(a), C + R * Math.sin(a), a] as const; });
  const dur = 7.5;
  return (
    <Wrap className="dg-rl" label="Reinforcement learning loop: observe, decide, act, outcome, update">
      {() => (
        <svg viewBox="0 0 520 520">
          <circle cx={C} cy={C} r={R} className="dg-track" />
          <circle cx={C} cy={C} r={R} className="dg-flow" pathLength={100} />
          <path id="rl-ring" d={`M ${C} ${C - R} a ${R} ${R} 0 1 1 -0.01 0`} fill="none" />
          {[0, 1, 2].map((k) => (
            <circle key={k} r={k === 0 ? 7 : 4} className={k === 0 ? 'dg-pulse' : 'dg-pulse dim'}>
              <animateMotion dur={`${dur}s`} begin={`${-k * 0.22}s`} repeatCount="indefinite"><mpath href="#rl-ring" /></animateMotion>
            </circle>
          ))}
          {pos.map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <circle r={30} className="dg-node">
                <animate attributeName="class" dur={`${dur}s`} repeatCount="indefinite" begin={`${(i / steps.length) * dur - 0.2}s`}
                  values="dg-node on;dg-node;dg-node" keyTimes="0;0.2;1" />
              </circle>
              <text className="dg-num" dy="6" textAnchor="middle">{String(i + 1).padStart(2, '0')}</text>
            </g>
          ))}
          <text x={C} y={C - 10} textAnchor="middle" className="dg-center">PPO</text>
          <text x={C} y={C + 22} textAnchor="middle" className="dg-sub">2.5 M steps · V6</text>
        </svg>
      )}
    </Wrap>
  );
}
export const RL_STEPS = ['Observe', 'Decide', 'Act', 'Outcome', 'Update'];

/** Train → evaluate → export → run on device, with packets moving left to right. */
export function Pipeline() {
  const nodes = [
    { t: 'Train', s: ['PPO · PyTorch', 'ML-Agents'] },
    { t: 'Evaluate', s: ['Held-out mazes', '1,200 episodes'] },
    { t: 'Export', s: ['ONNX', 'model'] },
    { t: 'Infer', s: ['On device', 'offline'] },
  ];
  const W = 1200, y = 90, xs = nodes.map((_, i) => 150 + i * ((W - 300) / (nodes.length - 1)));
  const dur = 5;
  return (
    <Wrap className="dg-pipe" label="Model pipeline: train, evaluate, export to ONNX, on-device inference">
      {() => (
        <svg viewBox={`0 0 ${W} 220`} preserveAspectRatio="xMidYMid meet">
          <path id="pipe-line" d={`M ${xs[0]} ${y} H ${xs[xs.length - 1]}`} className="dg-track" />
          <path d={`M ${xs[0]} ${y} H ${xs[xs.length - 1]}`} className="dg-flow" pathLength={100} />
          {[0, 1, 2, 3].map((k) => (
            <rect key={k} width="18" height="6" x="-9" y="-3" className="dg-packet">
              <animateMotion dur={`${dur}s`} begin={`${-k * (dur / 4)}s`} repeatCount="indefinite"><mpath href="#pipe-line" /></animateMotion>
            </rect>
          ))}
          {nodes.map((n, i) => (
            <g key={i} transform={`translate(${xs[i]} ${y})`}>
              <rect x="-15" y="-15" width="30" height="30" className="dg-node sq">
                <animate attributeName="class" dur={`${dur}s`} repeatCount="indefinite" begin={`${(i / (nodes.length - 1)) * dur * 0.96 - 0.15}s`}
                  values="dg-node sq on;dg-node sq;dg-node sq" keyTimes="0;0.22;1" />
              </rect>
              <text y="-34" textAnchor="middle" className="dg-label">{n.t}</text>
              {n.s.map((line, k) => <text key={k} y={56 + k * 24} textAnchor="middle" className="dg-sub lg">{line}</text>)}
            </g>
          ))}
        </svg>
      )}
    </Wrap>
  );
}

/** Unity (C#) ↔ JNI ↔ Kotlin library: requests go down, tagged lifecycle events are polled back up. */
export function Bridge() {
  const dur = 4.2;
  return (
    <Wrap className="dg-bridge" label="Unity to Kotlin bridge: JNI calls down, polled lifecycle events up">
      {() => (
        <svg viewBox="0 0 900 540">
          <g className="dg-box"><rect x="40" y="30" width="820" height="120" /><text x="70" y="80" className="dg-label">Unity · C#</text><text x="70" y="114" className="dg-sub">Gameplay · pause coordinator · haptic cues</text></g>
          <g className="dg-box mid"><rect x="330" y="226" width="240" height="72" /><text x="450" y="271" textAnchor="middle" className="dg-label">JNI</text></g>
          <g className="dg-box"><rect x="40" y="374" width="820" height="120" /><text x="70" y="424" className="dg-label">Kotlin · Android library</text><text x="70" y="458" className="dg-sub">Lifecycle tracking · haptics</text></g>
          <path id="br-d" d="M 230 150 V 374" fill="none" />
          <path id="br-u" d="M 670 374 V 150" fill="none" />
          <path d="M 230 150 V 374" className="dg-track" />
          <path d="M 670 374 V 150" className="dg-track" />
          <path d="M 230 150 V 374" className="dg-flow" pathLength={100} />
          <path d="M 670 374 V 150" className="dg-flow alt" pathLength={100} />
          <path d="M 230 262 H 330 M 570 262 H 670" className="dg-track" />
          {[0, 1].map((k) => (
            <circle key={k} r="7" className="dg-pulse"><animateMotion dur={`${dur}s`} begin={`${-k * dur / 2}s`} repeatCount="indefinite"><mpath href="#br-d" /></animateMotion></circle>
          ))}
          {['ACTUAL', 'INFERRED', 'SIMULATED'].map((t, k) => (
            <g key={t}>
              <animateMotion dur={`${dur * 1.5}s`} begin={`${-k * dur / 2}s`} repeatCount="indefinite"><mpath href="#br-u" /></animateMotion>
              <rect x="-54" y="-13" width="108" height="26" className="dg-tag" /><text textAnchor="middle" dy="5" className="dg-tagt">{t}</text>
            </g>
          ))}
          <text x="210" y="200" textAnchor="end" className="dg-sub">calls</text>
          <text x="210" y="226" textAnchor="end" className="dg-sub">↓ vibrate</text>
          <text x="740" y="200" className="dg-sub">events</text>
          <text x="740" y="226" className="dg-sub">↑ polled</text>
        </svg>
      )}
    </Wrap>
  );
}

/** 1,200 evaluation episodes as dots: one column of 240 per controller, captures filled. */
export function EvalDots() {
  const cols = 12, rows = 20, gap = 11, colW = cols * gap, sep = 62;
  const W = EVAL.length * colW + (EVAL.length - 1) * sep;
  const H = rows * gap;
  return (
    <Wrap className="dg-eval" label="Held-out evaluation: 240 episodes per controller, captures filled">
      {(live) => (
        <svg viewBox={`-6 -6 ${W + 12} ${H + 12}`} className={live ? 'run' : ''}>
          {EVAL.map((e, c) => (
            <g key={e.label} transform={`translate(${c * (colW + sep)} 0)`} className={e.key ? 'key' : ''}>
              {Array.from({ length: 240 }, (_, i) => {
                const x = (i % cols) * gap, yy = H - gap - Math.floor(i / cols) * gap;
                const hit = i < e.captures;
                return <circle key={i} cx={x + 4} cy={yy + 4} r={3.6} className={hit ? 'hit' : 'miss'} style={{ animationDelay: `${(i / 240) * 1.4 + c * 0.12}s` }} />;
              })}
              <rect className="scan" x="-4" width={colW + 4} height="14" y={H} style={{ animationDelay: `${c * 0.35}s` }} />
            </g>
          ))}
        </svg>
      )}
    </Wrap>
  );
}
