// Pre-rendered turnaround (transparent frames rendered from the in-game models) drawn on a canvas.
// Frames are fetched well before the section arrives, decoded once into ImageBitmaps scaled to the display size
// (no decoding while scrolling), and drawn only when the frame index changes. One rAF loop, only while visible.
import { useEffect, useRef, useState, type RefObject } from 'react';
import { useInView, useReducedMotion } from '../shared/hooks';

// Frame 40 faces the viewer (the render started 120° into the turn).
const FRONT = 40;
const base = (who: string, i: number) => `${import.meta.env.BASE_URL}media/chars/${who}/${String(i).padStart(2, '0')}.webp`;
type Frame = ImageBitmap | HTMLImageElement;
const release = (list: Frame[]) => list.forEach((b) => { if ('close' in b) b.close(); });

export default function CharacterSpin({ who, frames, progress, turns = 1, auto = false, alt }: {
  who: string; frames: number; progress?: RefObject<number>; turns?: number; auto?: boolean; alt: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const near = useInView(wrap, '2500px');
  const seen = useInView(wrap, '0px');
  const reduced = useReducedMotion();
  const [bitmaps, setBitmaps] = useState<Frame[] | null>(null);

  useEffect(() => {
    if (!near || bitmaps) return;
    let alive = true;
    const step = innerWidth < 820 ? 2 : 1; // phones: every other frame, half the memory
    const ids = Array.from({ length: Math.ceil(frames / step) }, (_, k) => (k * step) % frames);
    const box = wrap.current!.getBoundingClientRect();
    const targetH = Math.ceil(Math.max(240, box.height) * Math.min(2, devicePixelRatio || 1));
    (async () => {
      const out: Frame[] = [];
      for (const i of ids) {
        const im = new Image(); im.src = base(who, i);
        try { await im.decode(); } catch { continue; }
        if ('createImageBitmap' in window) {
          const h = Math.min(im.naturalHeight, targetH);
          try {
            out.push(await createImageBitmap(im, { resizeHeight: h, resizeWidth: Math.round((im.naturalWidth * h) / im.naturalHeight), resizeQuality: 'high' }));
            continue;
          } catch { /* fall back to the decoded image */ }
        }
        out.push(im);
      }
      if (alive) setBitmaps(out); else release(out);
    })();
    return () => { alive = false; };
  }, [near, bitmaps, frames, who]);

  useEffect(() => () => { if (bitmaps) release(bitmaps); }, [bitmaps]);

  useEffect(() => {
    const c = canvas.current; if (!c || !bitmaps?.length || !seen) return;
    const ctx = c.getContext('2d')!;
    const n = bitmaps.length, ratio = frames / n;
    let raf = 0, last = -1;
    const w0 = bitmaps[0].width, h0 = bitmaps[0].height;
    const fit = () => { const r = c.getBoundingClientRect(); const d = Math.min(2, devicePixelRatio || 1); c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); last = -1; };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(c);
    const t0 = performance.now();
    const draw = () => {
      let f: number;
      if (reduced) f = FRONT;
      else if (auto) f = FRONT + frames + Math.round(Math.sin(((performance.now() - t0) / 1000) * 0.9) * 8);
      else f = FRONT + Math.floor((progress?.current ?? 0) * turns * frames);
      const k = Math.round((((f % frames) + frames) % frames) / ratio) % n;
      if (k !== last) {
        last = k;
        const s = Math.min(c.width / w0, c.height / h0);
        const dw = w0 * s, dh = h0 * s;
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.drawImage(bitmaps[k], (c.width - dw) / 2, c.height - dh, dw, dh);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [bitmaps, seen, reduced, auto, frames, progress, turns]);

  return (
    <div ref={wrap} className="cs">
      {!bitmaps && <img className="cs-poster" src={base(who, FRONT)} alt="" aria-hidden loading="lazy" />}
      <canvas ref={canvas} className="cs-canvas" role="img" aria-label={alt} />
    </div>
  );
}
