// Shared scroll state read by the persistent 3D scene every frame (no React re-renders).
export const scroll = {
  /** id of the section whose middle is closest to the viewport centre */
  active: 'title',
  /** 0..1 progress of each section through the viewport (top enters bottom -> bottom leaves top) */
  progress: {} as Record<string, number>,
  /** smoothed absolute scroll velocity in px/s, for shader effects */
  velocity: 0,
  /** true while the 3D layer is visible */
  scene: true,
};

type Listener = (id: string) => void;
const listeners = new Set<Listener>();
export function onActive(fn: Listener) { listeners.add(fn); return () => { listeners.delete(fn); }; }
export function setActive(id: string) {
  if (scroll.active === id) return;
  scroll.active = id;
  listeners.forEach((l) => l(id));
}

// Presenter sync: the audience window announces its section; the presenter window can ask it to scroll.
export const CHANNEL = 'pulsemaze-presenter';
