// Phone-only touches: tilt parallax, shake for fireworks, haptics, screen kept awake,
// glide to the next section when one is finished, and story-style progress dots.
import type { FX } from './fx';
import { reducedMotion } from './fx';

type Comic = (x: number, y: number, word?: string) => void;
let fx: FX; let comic: Comic;
const coarse = window.matchMedia('(pointer: coarse)').matches;

export const haptic = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* not supported (iPhone) */ } };

/* ---------- screen stays on while the surprise plays ---------- */
let wakeWanted = false;
async function keepAwake() {
  if (!wakeWanted || document.visibilityState !== 'visible') return;
  try { await (navigator as any).wakeLock?.request('screen'); } catch { /* low battery or unsupported */ }
}
document.addEventListener('visibilitychange', keepAwake);

/* ---------- tilt: the scene leans with the phone ---------- */
let tx = 0, ty = 0, gx = 0, gy = 0, base: { b: number; g: number } | null = null, tiltRaf = 0;
function onOrient(e: DeviceOrientationEvent) {
  if (e.beta == null || e.gamma == null) return;
  if (!base) { // first real reading: this phone has motion, so mention the shake
    const hint = document.querySelector('.hero .hint');
    if (hint && coarse) hint.textContent = 'Tip: tap to shoot webs · shake your phone for fireworks';
  }
  base ??= { b: e.beta, g: e.gamma };
  base.b += (e.beta - base.b) * 0.004; // slowly follow how the phone is being held
  base.g += (e.gamma - base.g) * 0.004;
  gx = Math.max(-1, Math.min(1, (e.gamma - base.g) / 25));
  gy = Math.max(-1, Math.min(1, (e.beta - base.b) / 25));
  if (!tiltRaf) tiltRaf = requestAnimationFrame(tiltFrame);
}
function tiltFrame() {
  tiltRaf = 0;
  tx += (gx - tx) * 0.15; ty += (gy - ty) * 0.15;
  const r = document.documentElement.style;
  r.setProperty('--tx', tx.toFixed(3)); r.setProperty('--ty', ty.toFixed(3));
  if (Math.abs(gx - tx) > 0.002 || Math.abs(gy - ty) > 0.002) tiltRaf = requestAnimationFrame(tiltFrame);
}

/* ---------- shake: fireworks ---------- */
let last = 0, peaks = 0, cool = 0;
function onMotion(e: DeviceMotionEvent) {
  const a = e.accelerationIncludingGravity; if (!a || a.x == null || a.y == null || a.z == null) return;
  const m = Math.hypot(a.x, a.y, a.z); const now = performance.now();
  if (m > 24) { peaks = now - last < 700 ? peaks + 1 : 1; last = now; }
  if (peaks >= 3 && now > cool && !document.querySelector('#app')?.hasAttribute('hidden')) {
    peaks = 0; cool = now + 1800;
    const w = innerWidth, h = innerHeight;
    fx.confetti(w / 2, h * 0.45, 180);
    fx.burst(w * 0.3, h * 0.35, '#f5c542', 60); fx.burst(w * 0.7, h * 0.4, '#ff5a6e', 60);
    comic(w / 2, h * 0.32, 'WOOHOO!');
    haptic([40, 30, 40, 30, 90]);
  }
}
let motionOn = false;
function listenMotion() {
  if (motionOn) return; motionOn = true;
  window.addEventListener('deviceorientation', onOrient);
  window.addEventListener('devicemotion', onMotion);
}

/** Call from the first tap (power-up): iPhones only allow motion access from a tap. */
export function phoneStart() {
  const D: any = (window as any).DeviceOrientationEvent, M: any = (window as any).DeviceMotionEvent;
  // iPhones (and some browsers) ask first; either way we listen, and events simply don't come if it was refused.
  // Every step is guarded: a browser that throws here must not stop the birthday page.
  const ask = (E: any) => { try { return typeof E?.requestPermission === 'function' ? Promise.resolve(E.requestPermission()).catch(() => 'denied') : Promise.resolve('n/a'); } catch { return Promise.resolve('denied'); } };
  Promise.all([ask(D), ask(M)]).then(() => { try { if (D || M) listenMotion(); } catch { /* no motion */ } });
  wakeWanted = true; keepAwake().catch(() => {});
}

/* ---------- glide to the next section once one is done ---------- */
const sections = () => [...document.querySelectorAll<HTMLElement>('#app > section')].filter(s => !s.hidden);
const nudged = new Set<string>();
export function nextFrom(sel: string, delay = 1900) {
  if (nudged.has(sel)) return; nudged.add(sel);
  const from = document.querySelector<HTMLElement>(sel); if (!from) return;
  setTimeout(() => {
    const r = from.getBoundingClientRect();
    if (r.bottom < innerHeight * 0.35 || r.top > innerHeight * 0.65) return; // they've already moved on
    const list = sections(); const next = list[list.indexOf(from) + 1]; if (!next) return;
    haptic(12);
    next.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  }, delay);
}

/* ---------- progress dots ---------- */
function buildDots() {
  const app = document.querySelector('#app')!; let nav = document.querySelector<HTMLElement>('#dots');
  if (!nav) { nav = document.createElement('nav'); nav.id = 'dots'; nav.className = 'dots'; nav.setAttribute('aria-label', 'Sections'); document.body.appendChild(nav); }
  nav.innerHTML = '';
  const list = sections();
  list.forEach((s, i) => {
    const b = document.createElement('button'); b.setAttribute('aria-label', `Go to part ${i + 1}`);
    b.addEventListener('click', () => { haptic(8); s.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' }); });
    nav!.appendChild(b);
  });
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return; const i = list.indexOf(en.target as HTMLElement);
    nav!.querySelectorAll('button').forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('seen', k < i); });
  }), { threshold: 0.55 });
  list.forEach(s => io.observe(s));
  nav.classList.toggle('show', !app.hasAttribute('hidden'));
}

export function initPhone(f: FX, c: Comic) {
  fx = f; comic = c;
  document.documentElement.classList.toggle('touch', coarse);
  // a light tick under the finger on everything tappable
  document.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    if ((e.target as Element).closest('button, [role=button], .balloon, .candle, #scratch, .core')) haptic(8);
  }, { passive: true });
  // dots appear with the main page, and again when the lantern section shows up
  const app = document.querySelector('#app')!;
  new MutationObserver(buildDots).observe(app, { attributes: true, attributeFilter: ['hidden'] });
  const lantern = document.querySelector('#lantern-sec');
  if (lantern) new MutationObserver(buildDots).observe(lantern, { attributes: true, attributeFilter: ['hidden'] });
}
