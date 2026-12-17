import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin, SplitText, useGSAP);
ScrollTrigger.config({ ignoreMobileResize: true });

export { gsap, ScrollTrigger, SplitText, useGSAP };

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Masked line reveal for every [data-reveal] element inside `scope`. Plays when it enters, reverses when the
 * visitor scrolls back above it. Lines are split once; under Reduced Motion the text simply appears.
 */
export function revealLines(scope: Element) {
  const els = scope.querySelectorAll<HTMLElement>('[data-reveal]');
  els.forEach((el) => {
    if (reducedMotion()) { gsap.set(el, { autoAlpha: 1 }); return; }
    const split = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'ln' });
    gsap.set(el, { autoAlpha: 1 });
    gsap.from(split.lines, {
      yPercent: 110, duration: 1.05, ease: 'expo.out', stagger: 0.08,
      delay: Number(el.dataset.delay ?? 0),
      scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none reverse' },
    });
  });
}

/** Apple-style statement: words brighten one by one, scrubbed by scroll (reversible). */
export function scrubWords(el: HTMLElement, trigger: Element, start = 'top 75%', end = 'bottom 45%') {
  if (reducedMotion()) return;
  const split = SplitText.create(el, { type: 'words', wordsClass: 'wd' });
  gsap.fromTo(split.words, { opacity: 0.14 }, {
    opacity: 1, stagger: 0.1, ease: 'none',
    scrollTrigger: { trigger, start, end, scrub: 0.6 },
  });
}

/** Counts a number up when it enters (reversible). */
export function countUp(el: HTMLElement, to: number, decimals = 0) {
  const o = { v: 0 };
  const fmt = (v: number) => v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  if (reducedMotion()) { el.textContent = fmt(to); return; }
  el.textContent = fmt(0);
  gsap.to(o, {
    v: to, duration: 1.6, ease: 'power3.out', onUpdate: () => { el.textContent = fmt(o.v); },
    scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none reverse' },
  });
}
