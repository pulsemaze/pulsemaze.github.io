import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/inter-tight';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import './site.css';
import { gsap, ScrollTrigger, useGSAP, revealLines, scrubWords, countUp, reducedMotion } from './anim';
import { SECTIONS, WORLDS, IDENTITY, STATS, ABILITIES, EVAL } from './content';
import { scroll, setActive, onActive, CHANNEL } from './store';
import { hasWebGL, useReducedMotion, useInView } from '../shared/hooks';
import { FallbackMaze } from '../shared/FallbackMaze';
import { RLLoop, RL_STEPS, Pipeline, Bridge, EvalDots } from './diagrams';
import CharacterSpin from './CharacterSpin';

const World3D = lazy(() => import('./scene/World3D'));
const SCENE = ['title', 'intro', 'loop', 'enemies', 'rl', 'end'];
const media = (p: string) => `${import.meta.env.BASE_URL}media/${p}`;
const idx = (id: string) => SECTIONS.findIndex((s) => s.id === id);

function setTheme(bg: string, tone: 'dark' | 'light') {
  const root = document.documentElement;
  gsap.to(root, { '--bg': bg, duration: reducedMotion() ? 0 : 0.9, ease: 'power2.out', overwrite: 'auto' });
  root.dataset.tone = tone;
}

// ------------------------------------------------------------------ header
function Header() {
  const [active, setA] = useState(scroll.active);
  const [full, setFull] = useState(false);
  useEffect(() => onActive(setA), []);
  useEffect(() => { const on = () => setFull(!!document.fullscreenElement); document.addEventListener('fullscreenchange', on); return () => document.removeEventListener('fullscreenchange', on); }, []);
  const i = idx(active);
  const toggle = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());
  return (
    <header className="hd">
      <a className="hd-brand" href="#title" onClick={(e) => { e.preventDefault(); gsap.to(window, { scrollTo: 0, duration: reducedMotion() ? 0 : 1.2, ease: 'power3.inOut' }); }}>
        <span className="hd-dot" aria-hidden />Pulse Maze
      </a>
      <div className="hd-chapter" aria-live="polite">
        <span className="hd-n">{String(i + 1).padStart(2, '0')}</span><span className="hd-sep">/</span><span className="hd-n dim">{SECTIONS.length}</span>
        <span className="hd-label" key={active}>{SECTIONS[i]?.label}</span>
      </div>
      <button className="hd-btn" onClick={toggle} aria-pressed={full} aria-label={full ? 'Exit fullscreen' : 'Enter fullscreen'}>
        <svg viewBox="0 0 20 20" aria-hidden>{full
          ? <path d="M7 2v5H2M13 2v5h5M7 18v-5H2M13 18v-5h5" />
          : <path d="M2 7V2h5M18 7V2h-5M2 13v5h5M18 13v5h-5" />}</svg>
        <span>{full ? 'Exit' : 'Fullscreen'}</span>
      </button>
    </header>
  );
}

// ------------------------------------------------------------------ sections
function Title() {
  return (
    <section id="title" data-section className="sc sc-title">
      <h1 className="t-mark" aria-label="Pulse Maze">
        <span className="t-line"><span className="t-word">Pulse</span></span>
        <span className="t-line"><span className="t-word">Maze</span></span>
      </h1>
      <p className="t-tag" aria-label="Escape. Adapt. Survive.">
        {IDENTITY.tagline.map((w) => <span key={w} className="t-tagw"><span>{w}</span></span>)}
      </p>
      <div className="t-foot">
        <p className="t-sub">A 3D puzzle-adventure for Android, with a Hunter trained by reinforcement learning.</p>
        <p className="t-by mono">Designed &amp; developed by {IDENTITY.developer}</p>
      </div>
      <div className="t-cue mono" aria-hidden><span />Scroll</div>
      <p className="tag3d mono">Illustrative 3D · not game footage</p>
    </section>
  );
}

function Intro() {
  const ref = useRef<HTMLElement>(null);
  useGSAP(() => {
    const el = ref.current!.querySelector<HTMLElement>('.i-statement')!;
    scrubWords(el, el, 'top 80%', 'bottom 40%');
  }, { scope: ref });
  return (
    <section id="intro" data-section className="sc sc-intro" ref={ref}>
      <p className="eyebrow mono" data-reveal>Motivation</p>
      <p className="i-statement">Most mazes stand still. This one watches back. Guide Lumi through five worlds, solve puzzles, and outthink guardians that only see what is fair to see.</p>
      <div className="i-three">
        {[['Game design', 'Unity · C#'], ['Android engineering', 'Kotlin'], ['Applied machine learning', 'PPO · ONNX']].map(([a, b]) => (
          <div key={a}><p className="i-h" data-reveal>{a}</p><p className="mono dim" data-reveal data-delay="0.1">{b}</p></div>
        ))}
      </div>
    </section>
  );
}

function Loop() {
  const steps = ['Explore', 'Collect', 'Solve', 'Evade', 'Escape'];
  const details = ['Find routes through an authored maze', 'Mandatory crystals open the exit', 'Gates, symbols, sequences, bridges', 'Break line of sight from guardians', 'Reach the exit — earn up to three stars'];
  return (
    <section id="loop" data-section className="sc sc-loop">
      <div className="lp-head">
        <p className="eyebrow mono" data-reveal>Core gameplay</p>
        <h2 className="h2" data-reveal>One loop.<br />Twenty-five ways<br />to play it.</h2>
      </div>
      <ol className="lp-steps">
        {steps.map((s, i) => (
          <li key={s} style={{ ['--i' as string]: i }}>
            <span className="mono lp-n">{String(i + 1).padStart(2, '0')}</span>
            <span className="lp-t" data-reveal>{s}</span>
            <span className="lp-d" data-reveal data-delay="0.08">{details[i]}</span>
          </li>
        ))}
      </ol>
      <p className="lp-note mono" data-reveal>Unlimited retries · checkpoints · stars for objectives, never for time</p>
    </section>
  );
}

function WorldBlock({ w, i }: { w: (typeof WORLDS)[number]; i: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const root = ref.current!;
    const q = gsap.utils.selector(root);
    ScrollTrigger.create({
      trigger: root, start: 'top 55%', end: 'bottom 45%',
      onToggle: (self) => { if (self.isActive) setTheme(w.bg, w.tone); },
    });
    if (reducedMotion()) return;
    gsap.timeline({ scrollTrigger: { trigger: root, start: 'top 72%', toggleActions: 'play none none reverse' } })
      .fromTo(q('.wb-tw'), { yPercent: 108, '--w': 62 }, { yPercent: 0, '--w': 125, duration: 1.3, stagger: 0.09, ease: 'expo.out' })
      .fromTo(q('.wb-num, .wb-line, .wb-levels'), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.06, ease: 'power3.out' }, 0.25);
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: root, start: 'top bottom', end: 'bottom bottom', scrub: 0.5 } });
    // 0 → 0.25: the block slides in and the diorama rises; 0.25 → 1: pinned stage
    tl.fromTo(q('.wb-dio'), { yPercent: 30, rotateX: 50, scale: 0.7, autoAlpha: 0 }, { yPercent: 0, rotateX: 0, scale: 1, autoAlpha: 1, duration: 0.26, ease: 'power2.out' }, 0.04)
      .to(q('.wb-dio'), { scale: 2.8, autoAlpha: 0, duration: 0.2, ease: 'power2.in' }, 0.4)
      .to(q('.wb-head'), { yPercent: -30, autoAlpha: 0, duration: 0.14 }, 0.42)
      .fromTo(q('.wb-cine'), { clipPath: 'inset(50% 50% 50% 50%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.2, ease: 'power2.inOut' }, 0.44)
      .fromTo(q('.wb-cine img'), { scale: 1.45 }, { scale: 1.0, duration: 0.5 }, 0.44)
      .fromTo(q('.wb-d1'), { xPercent: -60, autoAlpha: 0 }, { xPercent: 0, autoAlpha: 1, duration: 0.12, ease: 'power2.out' }, 0.64)
      .fromTo(q('.wb-d2'), { xPercent: 60, autoAlpha: 0 }, { xPercent: 0, autoAlpha: 1, duration: 0.12, ease: 'power2.out' }, 0.68)
      .fromTo(q('.wb-cap'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.06 }, 0.62)
      .to(q('.wb-d1, .wb-d2, .wb-cap'), { autoAlpha: 0, duration: 0.05 }, 0.93)
      .to(q('.wb-cine'), { clipPath: 'inset(50% 0% 50% 0%)', duration: 0.07, ease: 'power2.in' }, 0.93);
  }, { scope: ref });
  return (
    <div className="wb" ref={ref} data-tone={w.tone} style={{ ['--acc' as string]: w.accent }}>
      <div className="wb-stage">
        <div className="wb-cine" aria-hidden={false}>
          <img src={media(`env/${w.id}-cinematic.webp`)} alt={`${w.name}: ${w.finale}, captured in Unity`} loading="eager" decoding="async" />
        </div>
        <div className="wb-head">
          <p className="wb-num mono">World {w.n}</p>
          <h3 className="wb-title">
            {w.name.split(' ').map((word, wi) => <span key={wi} className="wb-tl"><span className="wb-tw">{word}</span></span>)}
          </h3>
          <p className="wb-line">{w.line}</p>
          <p className="wb-levels mono">Levels {w.levels}</p>
        </div>
        <img className="wb-dio" src={media(`env/${w.id}-diorama.webp`)} alt={`${w.finale}: complete maze overview, rendered from the Unity scene`} loading="eager" decoding="async" />
        <figure className="wb-d1"><img src={media(`env/${w.id}-detail-1.webp`)} alt="" loading="lazy" decoding="async" /></figure>
        <figure className="wb-d2"><img src={media(`env/${w.id}-detail-2.webp`)} alt="" loading="lazy" decoding="async" /></figure>
        <p className="wb-cap mono"><span className="wb-capn">{w.finale}</span> Unity capture · presentation camera · characters and HUD hidden</p>
      </div>
    </div>
  );
}

function Worlds() {
  return (
    <section id="worlds" data-section className="sc sc-worlds" data-own-theme>
      <div className="w-intro">
        <p className="eyebrow mono" data-reveal>Campaign</p>
        <h2 className="h1x" data-reveal>Five worlds.<br />Twenty-five mazes.</h2>
        <p className="w-introp" data-reveal>Each world finale, rendered from the actual Unity scene. No two layouts are alike.</p>
      </div>
      {WORLDS.map((w, i) => <WorldBlock key={w.id} w={w} i={i} />)}
    </section>
  );
}

function Progress() {
  const ref = useRef<HTMLElement>(null);
  useGSAP(() => {
    ref.current!.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => countUp(el, Number(el.dataset.count)));
    if (reducedMotion()) return;
    gsap.fromTo('.ab-line i', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.ab', start: 'top 80%', end: 'bottom 50%', scrub: 0.5 } });
  }, { scope: ref });
  const big = [[STATS.levels, 'levels'], [STATS.stars, 'stars'], [STATS.fragments, 'secret fragments'], [STATS.challenges, 'third-star challenges']] as const;
  return (
    <section id="progress" data-section className="sc sc-progress" ref={ref}>
      <p className="eyebrow mono" data-reveal>Progression</p>
      <div className="pg-grid">
        {big.map(([n, l]) => (
          <div key={l} className="pg-stat"><span className="pg-n" data-count={n}>{n}</span><span className="pg-l">{l}</span></div>
        ))}
      </div>
      <div className="ab">
        <p className="ab-h" data-reveal>Four abilities unlock along the way.</p>
        <div className="ab-line"><i /></div>
        <ol className="ab-list">
          {ABILITIES.map((a) => (
            <li key={a.name} style={{ ['--x' as string]: `${((a.level - 1) / 24) * 100}%` }}>
              <span className="mono ab-l">L{a.level}</span><span className="ab-n">{a.name}</span><span className="ab-d">{a.detail}</span>
            </li>
          ))}
        </ol>
        <p className="mono dim ab-note" data-reveal>Stars reward objectives and never lock a world or level.</p>
      </div>
    </section>
  );
}

function Characters() {
  const ref = useRef<HTMLElement>(null);
  const lumiP = useRef(0);
  useGSAP(() => {
    ScrollTrigger.create({ trigger: ref.current!, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { lumiP.current = s.progress; } });
    if (reducedMotion()) return;
    gsap.fromTo('.ch-bigname', { xPercent: 12 }, { xPercent: -18, ease: 'none', scrollTrigger: { trigger: ref.current!, start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo('.ch-pip-wrap', { yPercent: 30 }, { yPercent: -30, ease: 'none', scrollTrigger: { trigger: ref.current!, start: 'top bottom', end: 'bottom top', scrub: true } });
  }, { scope: ref });
  return (
    <section id="characters" data-section className="sc sc-chars" ref={ref}>
      <div className="ch-stage">
        <p className="ch-bigname" aria-hidden>Lumi&nbsp;&amp;&nbsp;Pip</p>
        <div className="ch-lumi"><CharacterSpin who="lumi" frames={60} progress={lumiP} turns={1} alt="Lumi, studio turnaround render of the in-game model" /></div>
        <div className="ch-pip-wrap"><div className="ch-pip"><CharacterSpin who="pip" frames={60} auto alt="Pip, studio render of the in-game model" /></div></div>
        <div className="ch-text">
          <p className="eyebrow mono" data-reveal>Characters</p>
          <div className="ch-card">
            <h3 className="ch-name" data-reveal>Lumi</h3>
            <p className="ch-role" data-reveal>The explorer you play.</p>
            <p className="mono dim" data-reveal>{STATS.lumiClips} animation clips — locomotion, abilities, reactions</p>
          </div>
          <div className="ch-card">
            <h3 className="ch-name" data-reveal>Pip</h3>
            <p className="ch-role" data-reveal>The guide. Hints that escalate, never the full answer.</p>
            <p className="mono dim" data-reveal>{STATS.pipClips} animation clips</p>
          </div>
          <p className="ch-label mono">Studio renders of the in-game models · rotation follows your scroll</p>
        </div>
      </div>
    </section>
  );
}

function Enemies() {
  const roles = [
    { n: 'Scout', d: 'Patrols, chases on sight, searches the last place it saw you.', from: 'from Level 3' },
    { n: 'Guardian', d: 'Protects a region with timed barriers and safe zones.', from: 'from Level 13' },
    { n: 'Hunter', d: 'A trained agent: pursues, intercepts, searches, explores, guards.', from: 'from Level 8' },
  ];
  return (
    <section id="enemies" data-section className="sc sc-enemies">
      <div className="en-col">
        <p className="eyebrow mono" data-reveal>Enemy intelligence</p>
        <h2 className="h2" data-reveal>Three guardians.<br />One rule:<br /><em>fair sight.</em></h2>
        <ul className="en-roles">
          {roles.map((r) => (
            <li key={r.n}><span className="en-n" data-reveal>{r.n}</span><span className="en-d" data-reveal data-delay="0.06">{r.d}</span><span className="mono dim en-f">{r.from}</span></li>
          ))}
        </ul>
        <p className="en-rule" data-reveal>No enemy reads Lumi’s hidden position. Walls block sight. A capture is a soft bubble — then a checkpoint.</p>
      </div>
      <div className="en-legend mono" aria-hidden>
        <span><i className="lg-cone" />Line of sight, blocked by walls</span>
        <span><i className="lg-seen" />Seen — the cone turns</span>
        <span><i className="lg-last" />Last-known position</span>
      </div>
      <p className="tag3d mono">Illustrative 3D · not game footage</p>
    </section>
  );
}

function RL() {
  return (
    <section id="rl" data-section className="sc sc-rl">
      <div className="rl-head">
        <p className="eyebrow mono" data-reveal>Reinforcement learning</p>
        <h2 className="h2" data-reveal>The Hunter learned to hunt.</h2>
        <p className="rl-p" data-reveal>Trained with PPO in Unity ML-Agents across parallel arenas, against simulated player strategies.</p>
      </div>
      <div className="rl-diag">
        <RLLoop />
        <ol className="rl-steps">
          {RL_STEPS.map((s, i) => <li key={s} style={{ ['--i' as string]: i }}><span className="mono">{String(i + 1).padStart(2, '0')}</span>{s}</li>)}
        </ol>
      </div>
      <div className="rl-facts">
        <div><p className="mono dim">Observes</p><p>Line of sight · last-known position · nearby walls · route layout · recent movement</p></div>
        <div><p className="mono dim">Decides (V6)</p><p>Pursue · Intercept · Search · Explore · Guard</p></div>
        <div><p className="mono dim">Trained</p><p>2.5 million steps</p></div>
      </div>
      <p className="tag3d mono">Illustrative 3D · not game footage</p>
    </section>
  );
}

function Eval() {
  const ref = useRef<HTMLElement>(null);
  useGSAP(() => { ref.current!.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => countUp(el, Number(el.dataset.count), Number(el.dataset.dec ?? 0))); }, { scope: ref });
  return (
    <section id="eval" data-section className="sc sc-eval" ref={ref}>
      <p className="eyebrow mono" data-reveal>Evaluation</p>
      <h2 className="h1x" data-reveal><span data-count="1200">1,200</span> held-out episodes.</h2>
      <p className="ev-p" data-reveal>Five controllers. 240 episodes each: 4 player strategies × 3 difficulties × 20 episodes, on mazes not used in training.</p>
      <EvalDots />
      <div className="ev-labels">
        {EVAL.map((e) => (
          <div key={e.label} className={e.key ? 'ev-l key' : 'ev-l'}>
            <span className="ev-rate"><span data-count={e.rate} data-dec="1">{e.rate.toFixed(1)}</span>%</span>
            <span className="ev-name">{e.label}</span>
            <span className="mono dim">{e.captures} / 240 captures</span>
          </div>
        ))}
      </div>
      <div className="ev-notes">
        <p data-reveal><strong>Read with care.</strong> One evaluation run. V6 leads the scripted baseline by 6 captures in 240 — on par to slightly ahead, not a proven advantage.</p>
        <p data-reveal><strong>0 unfair detections</strong> for every controller. Capture rate is not the goal: the Hunter is tuned to stay beatable.</p>
      </div>
    </section>
  );
}

function PipelineSec() {
  return (
    <section id="pipeline" data-section className="sc sc-pipeline">
      <p className="eyebrow mono" data-reveal>From training to the phone</p>
      <h2 className="h2" data-reveal>Trained once. Runs offline.</h2>
      <Pipeline />
      <p className="pl-note" data-reveal>Weights stay fixed in the shipped game. The Hunter adapts because what it observes changes — not because it learns online.</p>
    </section>
  );
}

function Stack() {
  const ref = useRef<HTMLElement>(null);
  const rows = [
    ['Unity 6.3 LTS', 'Engine · Universal Render Pipeline'],
    ['C#', 'Gameplay, enemies, UI, tools'],
    ['Kotlin', 'Native Android library'],
    ['Python · PyTorch', 'Training and evaluation'],
    ['ML-Agents · PPO', 'Reinforcement learning'],
    ['ONNX', 'Model format · on-device inference'],
    ['Blender', 'Original characters and environments'],
    ['Git', 'Version control'],
  ];
  useGSAP(() => {
    if (reducedMotion()) return;
    gsap.utils.toArray<HTMLElement>('.st-row').forEach((r) => {
      gsap.fromTo(r.querySelector('.st-t'), { '--w': 62, yPercent: 100 }, { '--w': 125, yPercent: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: r, start: 'top 90%', toggleActions: 'play none none reverse' } });
    });
  }, { scope: ref });
  return (
    <section id="stack" data-section className="sc sc-stack" ref={ref}>
      <p className="eyebrow mono" data-reveal>Technology</p>
      <ul className="st-list">
        {rows.map(([t, d]) => <li key={t} className="st-row"><span className="st-m"><span className="st-t">{t}</span></span><span className="st-d mono">{d}</span></li>)}
      </ul>
    </section>
  );
}

function Architecture() {
  const ref = useRef<HTMLElement>(null);
  const layers = [
    { n: 'Presentation', d: 'HUD · menus · 3D lobbies · mini-map' },
    { n: 'Gameplay', d: 'Player · levels · puzzles · checkpoints · stars' },
    { n: 'Intelligence', d: 'Scout · Guardian · Hunter inference · fair sensors' },
    { n: 'Services', d: 'JSON saves · settings · audio · quality tiers' },
    { n: 'Platform', d: 'Kotlin bridge · lifecycle · haptics' },
  ];
  useGSAP(() => {
    if (reducedMotion()) return;
    gsap.fromTo('.ar-layer', { '--gap': 0 }, { '--gap': 1, ease: 'none', scrollTrigger: { trigger: '.ar-stage', start: 'top 85%', end: 'center 45%', scrub: 0.6 } });
  }, { scope: ref });
  const live = useInView(ref, '0px');
  return (
    <section id="architecture" data-section className={`sc sc-arch ${live ? 'is-live' : ''}`} ref={ref}>
      <div className="ar-head">
        <p className="eyebrow mono" data-reveal>Architecture</p>
        <h2 className="h2" data-reveal>Small parts.<br />Clear layers.<br />Events in between.</h2>
        <p className="ar-p" data-reveal>No monolithic manager. The level raises events; HUD, haptics and effects listen. Enemies read only fair sensors.</p>
      </div>
      <div className="ar-stage" aria-label="Layered architecture: presentation, gameplay, intelligence, services, platform">
        {layers.map((l, i) => (
          <div key={l.n} className="ar-layer" style={{ ['--i' as string]: i }}>
            <div className="ar-plate" />
            <div className="ar-txt"><span className="ar-n">{l.n}</span><span className="ar-d mono">{l.d}</span></div>
          </div>
        ))}
        <div className="ar-bus" aria-hidden><i /><i /><i /></div>
      </div>
    </section>
  );
}

function Android() {
  return (
    <section id="android" data-section className="sc sc-android">
      <div className="an-head">
        <p className="eyebrow mono" data-reveal>Android &amp; Kotlin</p>
        <h2 className="h2" data-reveal>Native where it matters.</h2>
        <p className="an-p" data-reveal>A Kotlin library handles lifecycle and haptics. Unity calls it through JNI and polls tagged events back. Kotlin never changes gameplay state.</p>
      </div>
      <Bridge />
      <div className="an-facts mono">
        <span><i className="ok" />Incoming-call pause confirmed on an Android phone</span>
        <span><i className="pend" />On-device haptics verification pending</span>
      </div>
    </section>
  );
}

function UISec() {
  const ref = useRef<HTMLElement>(null);
  useGSAP(() => {
    if (reducedMotion()) return;
    gsap.utils.toArray<HTMLElement>('.ui-col').forEach((c, i) => {
      gsap.fromTo(c, { yPercent: i % 2 ? 6 : -2 }, { yPercent: i % 2 ? -14 : -4, ease: 'none', scrollTrigger: { trigger: '.ui-mosaic', start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    gsap.utils.toArray<HTMLElement>('.ui-shot').forEach((s) => {
      gsap.fromTo(s, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: s, start: 'top 92%', toggleActions: 'play none none reverse' } });
    });
  }, { scope: ref });
  const live = useInView(ref, '0px');
  const lobbies = ['home', 'home-w2', 'home-w3', 'home-w4', 'home-w5'];
  const shots = [
    ['worlds', 'World select'], ['levels', 'Level select'], ['settings', 'Settings'],
    ['customize-trails', 'Customize · cosmetic only'], ['pause', 'Pause'], ['capture', 'Capture — “Try a new path!”'],
  ];
  return (
    <section id="ui" data-section className={`sc sc-ui ${live ? 'is-live' : ''}`} ref={ref}>
      <div className="ui-head">
        <p className="eyebrow mono" data-reveal>Interface &amp; mini-map</p>
        <h2 className="h2" data-reveal>Built for thumbs.<br />Readable at a glance.</h2>
      </div>
      <div className="ui-hud">
        <div className="ui-hud-frame">
          <img src={media('ui/hud-local.webp')} alt="Gameplay HUD with the mini-map in Local Tracking mode" loading="lazy" />
          <img className="ui-hud-b" src={media('ui/hud-full.webp')} alt="Gameplay HUD with the mini-map in Full Map mode" loading="lazy" />
        </div>
        <div className="ui-hud-txt">
          <p className="ui-mode mono"><span className="m-a">Local Tracking</span><span className="m-b">Full Map</span></p>
          <p className="ui-hud-p" data-reveal>Two mini-map modes: one follows Lumi, one shows the whole maze. Secrets stay hidden in both.</p>
          <p className="mono dim">Level 10 · Crystal Escape</p>
        </div>
      </div>
      <div className="ui-lobby">
        <div className="ui-lobby-frame">
          {lobbies.map((l, i) => <img key={l} src={media(`ui/${l}.webp`)} alt={i === 0 ? 'Home screen over the five world lobbies' : ''} loading="lazy" style={{ ['--k' as string]: i }} />)}
        </div>
        <p className="mono dim">Home screen · each world has its own 3D lobby</p>
      </div>
      <div className="ui-mosaic">
        {[0, 1, 2].map((c) => (
          <div className="ui-col" key={c}>
            {shots.filter((_, i) => i % 3 === c).map(([f, l]) => (
              <figure className="ui-shot" key={f}><img src={media(`ui/${f}.webp`)} alt={l} loading="lazy" /><figcaption className="mono">{l}</figcaption></figure>
            ))}
          </div>
        ))}
      </div>
      <p className="ui-label mono">Captures of the current build in the Unity Editor · 1920 × 1080 · interface unedited</p>
    </section>
  );
}

function Testing() {
  const ref = useRef<HTMLElement>(null);
  useGSAP(() => { ref.current!.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => countUp(el, Number(el.dataset.count), Number(el.dataset.dec ?? 0))); }, { scope: ref });
  return (
    <section id="testing" data-section className="sc sc-testing" ref={ref}>
      <p className="eyebrow mono" data-reveal>Testing &amp; optimisation</p>
      <div className="ts-grid">
        <div className="ts-b"><p className="ts-n"><span data-count="78">78</span><span className="ts-of">/78</span></p><p className="ts-l">EditMode tests</p><p className="mono dim">Full suite · current build</p></div>
        <div className="ts-b"><p className="ts-n"><span data-count="294">294</span><span className="ts-of">/295</span></p><p className="ts-l">PlayMode tests</p><p className="mono dim">Last full regression · before the latest polish · one known intermittent test</p></div>
        <div className="ts-b"><p className="ts-n">0.000<span className="ts-of">m²</span></p><p className="ts-l">Overlapping floor geometry</p><p className="mono dim">Automated audit · all 25 levels</p></div>
        <div className="ts-b"><p className="ts-n"><span data-count="60">60</span><span className="ts-of">fps</span></p><p className="ts-l">Captured during mobile testing</p><p className="mono dim">Android device testing · real-time gameplay</p></div>
      </div>
      <ul className="ts-list">
        <li data-reveal>Combined meshes and shared materials keep draw calls low.</li>
        <li data-reveal>Low / Medium / High quality tiers; no per-frame allocation in hot paths.</li>
        <li data-reveal>Navigation, solvability and fairness validated per level, on three difficulties.</li>
      </ul>
    </section>
  );
}

function Status() {
  const done = ['25 levels in 5 worlds', 'Scout, Guardian and trained Hunter', 'Stars, fragments, challenges, rewards', 'HUD, menus, 3D lobbies, mini-map', 'Kotlin bridge for lifecycle and haptics', 'Release bundle route verified'];
  const next = ['World transitions and final GUI polish', 'Cosmetics and owner-approved audio', 'Ending sequence', 'Full regression and new builds', 'Device validation of the latest build', 'Play Store readiness items'];
  return (
    <section id="status" data-section className="sc sc-status">
      <p className="eyebrow mono" data-reveal>Status</p>
      <h2 className="h2" data-reveal>Where it stands.</h2>
      <div className="ss-cols">
        <div><p className="ss-h mono"><i className="ok" />Implemented</p><ul>{done.map((d) => <li key={d} data-reveal>{d}</li>)}</ul></div>
        <div><p className="ss-h mono"><i className="pend" />Remaining</p><ul>{next.map((d) => <li key={d} data-reveal>{d}</li>)}</ul></div>
      </div>
    </section>
  );
}

function End() {
  const ref = useRef<HTMLElement>(null);
  useGSAP(() => {
    if (reducedMotion()) return;
    gsap.fromTo('.f-mark span', { yPercent: 100, '--w': 62 }, { yPercent: 0, '--w': 125, stagger: 0.04, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.f-mark', start: 'top 95%', toggleActions: 'play none none reverse' } });
  }, { scope: ref });
  const top = () => gsap.to(window, { scrollTo: 0, duration: reducedMotion() ? 0 : 1.6, ease: 'power3.inOut' });
  return (
    <section id="end" data-section className="sc sc-end" ref={ref}>
      <div className="e-msg">
        <p className="e-line" data-reveal>Every wall, a lesson.</p>
        <p className="e-line dim" data-reveal data-delay="0.1">Every path, a choice.</p>
      </div>
      <footer className="ft">
        <p className="f-tag mono">{IDENTITY.tagline.join(' ')}</p>
        <p className="f-mark" aria-label="Pulse Maze">{'Pulse Maze'.split('').map((c, i) => <span key={i}>{c === ' ' ? ' ' : c}</span>)}</p>
        <div className="f-row">
          <p>Designed &amp; developed by <strong>{IDENTITY.developer}</strong></p>
          <p className="dim">{IDENTITY.credit}</p>
          <button className="f-top mono" onClick={top}>Back to top ↑</button>
        </div>
        <div className="f-credits mono dim">
          <span>Game captures and character renders from Pulse Maze (Unity), by the developer</span>
          <span>Illustrative 3D built for this site</span>
          <span>Type: Archivo, Inter Tight, JetBrains Mono — SIL Open Font License</span>
          <span>Keys: J / K next · previous section · F fullscreen</span>
        </div>
      </footer>
    </section>
  );
}

// ------------------------------------------------------------------ director
export default function Experience() {
  const reduced = useReducedMotion();
  const [gl] = useState(() => hasWebGL());
  const [running, setRunning] = useState(true);
  const [sceneOn, setSceneOn] = useState(true);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.title = 'Pulse Maze — Escape. Adapt. Survive.';
    document.documentElement.style.setProperty('--bg', SECTIONS[0].bg);
    document.documentElement.dataset.tone = 'dark';
  }, []);

  // 3D visibility follows the active section; the render loop stops shortly after it fades out
  useEffect(() => {
    let t: number | undefined;
    const off = onActive((id) => {
      const on = SCENE.includes(id);
      setSceneOn(on);
      window.clearTimeout(t);
      if (on) setRunning(true); else t = window.setTimeout(() => setRunning(false), 900);
    });
    const vis = () => { if (document.hidden) setRunning(false); else if (SCENE.includes(scroll.active)) setRunning(true); };
    document.addEventListener('visibilitychange', vis);
    return () => { off(); document.removeEventListener('visibilitychange', vis); window.clearTimeout(t); };
  }, []);

  // presenter sync (audience side): announce the section; scroll only when the presenter asks
  useEffect(() => {
    if (!('BroadcastChannel' in window)) return;
    const ch = new BroadcastChannel(CHANNEL);
    const off = onActive((id) => ch.postMessage({ type: 'active', id }));
    ch.onmessage = (e) => { if (e.data?.type === 'goto') goTo(e.data.id); if (e.data?.type === 'hello') ch.postMessage({ type: 'active', id: scroll.active }); };
    ch.postMessage({ type: 'active', id: scroll.active });
    return () => { off(); ch.close(); };
  }, []);

  useGSAP(() => {
    const scope = root.current!;
    revealLines(scope);
    // intro animation of the wordmark
    if (!reducedMotion()) {
      gsap.timeline({ delay: 0.15 })
        .fromTo('.t-word', { yPercent: 105, '--w': 62 }, { yPercent: 0, '--w': 125, duration: 1.5, stagger: 0.12, ease: 'expo.out' })
        .fromTo('.t-tagw span', { yPercent: 110 }, { yPercent: 0, duration: 1, stagger: 0.12, ease: 'expo.out' }, '-=0.9')
        .fromTo('.t-foot, .t-cue, .sc-title .tag3d', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8 }, '-=0.6');
      gsap.to('.t-mark', { yPercent: -18, '--w': 90, ease: 'none', scrollTrigger: { trigger: '.sc-title', start: 'top top', end: 'bottom top', scrub: true } });
    }
    gsap.utils.toArray<HTMLElement>('[data-section]').forEach((el) => {
      const s = SECTIONS.find((x) => x.id === el.id)!;
      ScrollTrigger.create({
        trigger: el, start: 'top 55%', end: 'bottom 45%',
        onToggle: (self) => { if (self.isActive) { setActive(el.id); if (!el.hasAttribute('data-own-theme')) setTheme(s.bg, s.tone); } },
      });
      ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onUpdate: (self) => { scroll.progress[el.id] = self.progress; } });
    });
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (self) => { scroll.velocity = Math.abs(self.getVelocity()); } });
  }, { scope: root });

  // lazy images change section heights: re-measure scroll positions once they settle
  useEffect(() => {
    let t: number | undefined;
    const later = () => { window.clearTimeout(t); t = window.setTimeout(() => ScrollTrigger.refresh(), 250); };
    const onLoad = (e: Event) => { if (e.target instanceof HTMLImageElement) later(); };
    document.addEventListener('load', onLoad, true);
    addEventListener('load', later);
    document.fonts?.ready.then(later);
    return () => { document.removeEventListener('load', onLoad, true); removeEventListener('load', later); window.clearTimeout(t); };
  }, []);

  // keyboard section navigation (presenter keeps control; nothing advances automatically)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || e.altKey) return;
      const i = idx(scroll.active);
      if (e.key === 'j' || e.key === 'J') goTo(SECTIONS[Math.min(SECTIONS.length - 1, i + 1)].id);
      else if (e.key === 'k' || e.key === 'K') goTo(SECTIONS[Math.max(0, i - 1)].id);
      else if (e.key === 'f' || e.key === 'F') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.(); }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);

  return (
    <div className="pm" ref={root}>
      <a className="skip" href="#intro">Skip to content</a>
      <div className={`layer3d ${sceneOn ? 'on' : ''}`} aria-hidden>
        {gl ? (
          <Suspense fallback={null}><World3D reduced={reduced} running={running} /></Suspense>
        ) : (
          <div className="fallback3d"><FallbackMaze stroke="rgba(238,235,228,.5)" accent="#FF4B2B" /></div>
        )}
      </div>
      <Header />
      <main>
        <Title /><Intro /><Loop /><Worlds /><Progress /><Characters /><Enemies /><RL /><Eval />
        <PipelineSec /><Stack /><Architecture /><Android /><UISec /><Testing /><Status /><End />
      </main>
    </div>
  );
}

function goTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  gsap.to(window, { scrollTo: { y: el, offsetY: 0 }, duration: reducedMotion() ? 0 : 1.1, ease: 'power3.inOut' });
}
