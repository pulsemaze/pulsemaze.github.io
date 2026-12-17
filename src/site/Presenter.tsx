// Presenter view (#/presenter): open in a second window on the laptop. Shows the current section's notes, the next
// section, a timer and a jump list. It only moves the audience page when the presenter clicks a section.
import { useEffect, useRef, useState } from 'react';
import '@fontsource-variable/inter-tight';
import '@fontsource/jetbrains-mono/400.css';
import { SECTIONS, TOTAL_SECONDS } from './content';
import { CHANNEL } from './store';

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export default function Presenter() {
  const [active, setActive] = useState('title');
  const [t0, setT0] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const ch = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    document.title = 'Pulse Maze — Presenter';
    if (!('BroadcastChannel' in window)) return;
    const c = new BroadcastChannel(CHANNEL); ch.current = c;
    c.onmessage = (e) => { if (e.data?.type === 'active') setActive(e.data.id); };
    c.postMessage({ type: 'hello' });
    return () => c.close();
  }, []);
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(i); }, []);

  const i = Math.max(0, SECTIONS.findIndex((s) => s.id === active));
  const cur = SECTIONS[i], next = SECTIONS[i + 1];
  const planned = SECTIONS.slice(0, i).reduce((a, s) => a + s.seconds, 0);
  const elapsed = t0 ? (now - t0) / 1000 : 0;

  return (
    <div className="pr">
      <style>{css}</style>
      <header className="pr-top">
        <span className="pr-brand">Pulse Maze · Presenter</span>
        <span className="pr-time">{fmt(elapsed)} <small>/ planned {fmt(TOTAL_SECONDS)} · at this section {fmt(planned)}</small></span>
        <button onClick={() => setT0(t0 ? null : Date.now())}>{t0 ? 'Reset timer' : 'Start timer'}</button>
      </header>
      <main className="pr-main">
        <section className="pr-cur">
          <p className="pr-k">{String(i + 1).padStart(2, '0')} / {SECTIONS.length} · {cur.label} · ~{cur.seconds}s</p>
          {cur.notes.map((n, k) => <p key={k} className="pr-note">{n}</p>)}
          {next && <p className="pr-next">Next → {next.label}</p>}
        </section>
        <nav className="pr-list" aria-label="Sections">
          {SECTIONS.map((s, k) => (
            <button key={s.id} className={s.id === active ? 'on' : ''} onClick={() => ch.current?.postMessage({ type: 'goto', id: s.id })}>
              <span>{String(k + 1).padStart(2, '0')}</span>{s.label}<small>{s.seconds}s</small>
            </button>
          ))}
        </nav>
      </main>
      <p className="pr-help">Open the main page in another window. Scroll there as usual; this view follows. Click a section to jump. Keys on the main page: J / K, F.</p>
    </div>
  );
}

const css = `
body{margin:0;background:#111214;color:#EEEBE4;font-family:'Inter Tight Variable',system-ui,sans-serif}
.pr{min-height:100vh;display:flex;flex-direction:column;padding:20px 28px;box-sizing:border-box;gap:18px}
.pr-top{display:flex;gap:24px;align-items:center;font-family:'JetBrains Mono',monospace;font-size:14px;text-transform:uppercase;letter-spacing:.06em}
.pr-brand{color:#FF4B2B}
.pr-time{font-size:28px;margin-left:auto}.pr-time small{font-size:13px;opacity:.6}
.pr button{background:none;border:1px solid #444;color:inherit;padding:8px 12px;font:inherit;cursor:pointer}
.pr-main{display:grid;grid-template-columns:1fr 320px;gap:28px;flex:1}
.pr-k{font-family:'JetBrains Mono',monospace;color:#FF4B2B;text-transform:uppercase;letter-spacing:.06em;font-size:14px}
.pr-note{font-size:clamp(22px,2vw,32px);line-height:1.4;max-width:46ch;margin:0 0 18px}
.pr-next{opacity:.55;font-size:18px;margin-top:30px}
.pr-list{display:flex;flex-direction:column;gap:2px;overflow:auto}
.pr-list button{text-align:left;display:grid;grid-template-columns:34px 1fr auto;border:0;border-bottom:1px solid #2a2a2e;font-size:16px;padding:9px 6px}
.pr-list button span,.pr-list small{font-family:'JetBrains Mono',monospace;opacity:.55}
.pr-list button.on{background:#FF4B2B;color:#fff}.pr-list button.on span,.pr-list button.on small{opacity:.9}
.pr-help{opacity:.5;font-size:13px;margin:0}
@media(max-width:800px){.pr-main{grid-template-columns:1fr}}
`;
