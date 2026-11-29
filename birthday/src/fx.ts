// One full-screen canvas for confetti, fireworks, sparks and web shots.

type Particle = {
  x: number; y: number; vx: number; vy: number;
  life: number; max: number; size: number; color: string;
  shape: 'rect' | 'circle' | 'spark' | 'shred';
  rot: number; vr: number; g: number; drag: number;
};

type Rocket = { x: number; y: number; vx: number; vy: number; ty: number; color: string };

type Glyph = { x: number; y: number; sx: number; sy: number; tx: number; ty: number; t: number; c: string; vy: number };

type Wave = { x: number; y: number; t: number };

type Web = { x0: number; y0: number; x: number; y: number; t: number; seed: number };

const CONFETTI = ['#f6d77e', '#d9a43a', '#fff6dc', '#b9862b', '#a3142a', '#efe6d2'];
const FIRE = ['#ffd98a', '#fff3d6', '#f6c453', '#ff9f5a', '#ffe7c2', '#d9a43a'];

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export class FX {
  private ctx: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private parts: Particle[] = [];
  private rockets: Rocket[] = [];
  private webs: Web[] = [];
  private waves: Wave[] = [];
  private glyphs: Glyph[] = [];
  private last = performance.now();
  private auto = 0;
  autoFireworks = false;

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    requestAnimationFrame(this.frame);
  }

  private resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = this.w * this.dpr;
    this.canvas.height = this.h * this.dpr;
    this.canvas.style.width = this.w + 'px';
    this.canvas.style.height = this.h + 'px';
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  private get budget() {
    return reducedMotion ? 0.35 : this.w < 600 ? 0.65 : 1;
  }

  confetti(x = this.w / 2, y = this.h / 2, count = 140, spread = Math.PI * 2, angle = -Math.PI / 2) {
    const n = Math.floor(count * this.budget);
    for (let i = 0; i < n; i++) {
      const a = angle + (Math.random() - 0.5) * spread;
      const sp = 4 + Math.random() * 9;
      this.parts.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0, max: 140 + Math.random() * 90,
        size: 5 + Math.random() * 6,
        color: CONFETTI[(Math.random() * CONFETTI.length) | 0],
        shape: Math.random() < 0.7 ? 'rect' : 'circle',
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
        g: 0.16, drag: 0.985,
      });
    }
  }

  // Confetti cannons from both bottom corners
  cannons() {
    this.confetti(0, this.h, 110, 0.9, -Math.PI / 3);
    this.confetti(this.w, this.h, 110, 0.9, (-2 * Math.PI) / 3);
  }

  burst(x: number, y: number, color?: string, count = 70) {
    const n = Math.floor(count * this.budget);
    const c = color ?? FIRE[(Math.random() * FIRE.length) | 0];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.2;
      const sp = 1.5 + Math.random() * 4.5;
      this.parts.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0, max: 60 + Math.random() * 40, size: 2 + Math.random() * 1.6,
        color: Math.random() < 0.2 ? '#ffffff' : c, shape: 'spark',
        rot: 0, vr: 0, g: 0.05, drag: 0.97,
      });
    }
  }

  firework(x = this.w * (0.15 + Math.random() * 0.7), ty = this.h * (0.12 + Math.random() * 0.35)) {
    this.rockets.push({
      x, y: this.h + 10, vx: (Math.random() - 0.5) * 1.2,
      vy: -(9 + Math.random() * 4), ty,
      color: FIRE[(Math.random() * FIRE.length) | 0],
    });
  }

  show(n = 8) {
    for (let i = 0; i < n; i++) setTimeout(() => this.firework(), i * 260);
  }

  // Torn rubber pieces when a balloon pops
  shreds(x: number, y: number, color: string) {
    const n = reducedMotion ? 6 : 16;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 3 + Math.random() * 7;
      this.parts.push({
        x: x + Math.cos(a) * 20, y: y + Math.sin(a) * 26, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2,
        life: 0, max: 70 + Math.random() * 40, size: 7 + Math.random() * 10, color, shape: 'shred',
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.5, g: 0.28, drag: 0.95,
      });
    }
  }

  trail(x: number, y: number) {
    if (reducedMotion) return;
    const colors = ['#ffe7a3', '#ffffff', '#bdf0ff', '#f5c542'];
    for (let i = 0; i < 2; i++) {
      this.parts.push({
        x, y, vx: (Math.random() - 0.5) * 1.2, vy: (Math.random() - 0.5) * 1.2 - 0.3,
        life: 0, max: 26 + Math.random() * 16, size: 1.2 + Math.random() * 1.6,
        color: colors[(Math.random() * colors.length) | 0], shape: 'spark',
        rot: 0, vr: 0, g: 0.02, drag: 0.96,
      });
    }
  }

  // Sparks fly up from below and form a word, hold, then fall like embers
  spell(word: string, cy = this.h * 0.4) {
    const off = document.createElement('canvas');
    const size = Math.min(this.w * 0.24, 170);
    off.width = Math.ceil(this.w);
    off.height = Math.ceil(size * 1.4);
    const oc = off.getContext('2d')!;
    oc.font = `900 ${size * 0.78}px Cinzel, 'Times New Roman', serif`;
    oc.textAlign = 'center';
    oc.textBaseline = 'middle';
    oc.fillStyle = '#fff';
    oc.fillText(word, off.width / 2, off.height / 2);
    const d = oc.getImageData(0, 0, off.width, off.height).data;
    const step = this.w < 600 ? 3 : 4;
    const colors = ['#ffe7a3', '#f6d77e', '#ffffff', '#f2c75c', '#fff3c4'];
    for (let y = 0; y < off.height; y += step) {
      for (let x = 0; x < off.width; x += step) {
        if (d[(y * off.width + x) * 4 + 3] < 128) continue;
        const sx = this.w / 2 + (Math.random() - 0.5) * 120;
        this.glyphs.push({
          x: sx, y: this.h + 20, sx, sy: this.h + 20,
          tx: x, ty: cy - off.height / 2 + y,
          t: -Math.random() * 25, c: colors[(Math.random() * colors.length) | 0], vy: 0,
        });
      }
    }
  }

  shockwave(x: number, y: number) {
    this.waves.push({ x, y, t: 0 }, { x, y, t: -6 }, { x, y, t: -12 });
  }

  web(x: number, y: number) {
    this.webs.push({ x0: this.w / 2, y0: this.h + 10, x, y, t: 0, seed: Math.random() * 10 });
  }

  private frame = (now: number) => {
    const dt = Math.min(2.5, (now - this.last) / 16.67);
    this.last = now;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    if (this.autoFireworks && !reducedMotion) {
      this.auto -= dt;
      if (this.auto <= 0) {
        this.firework();
        this.auto = 55 + Math.random() * 60;
      }
    }

    // Rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.vy += 0.12 * dt;
      ctx.fillStyle = r.color;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.4, 0, Math.PI * 2);
      ctx.fill();
      this.parts.push({
        x: r.x, y: r.y, vx: (Math.random() - 0.5) * 0.5, vy: 1, life: 0, max: 22,
        size: 1.4, color: '#ffd98a', shape: 'spark', rot: 0, vr: 0, g: 0, drag: 0.95,
      });
      if (r.y <= r.ty || r.vy >= 0) {
        this.burst(r.x, r.y, r.color, 90);
        this.rockets.splice(i, 1);
      }
    }

    // Particles
    ctx.globalCompositeOperation = 'lighter';
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.life += dt;
      if (p.life > p.max || p.y > this.h + 40) {
        this.parts.splice(i, 1);
        continue;
      }
      p.vx *= Math.pow(p.drag, dt);
      p.vy = p.vy * Math.pow(p.drag, dt) + p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      const alpha = Math.max(0, 1 - p.life / p.max);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.shape === 'spark') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'shred') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.cos(p.life * 0.12));
        ctx.beginPath();
        const s = p.size;
        ctx.moveTo(-s * 0.5, -s * 0.2);
        ctx.quadraticCurveTo(-s * 0.1, -s * 0.6, s * 0.45, -s * 0.25);
        ctx.lineTo(s * 0.3, s * 0.15);
        ctx.quadraticCurveTo(0, s * 0.4, -s * 0.4, s * 0.25);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(-s * 0.2, -s * 0.25, s * 0.25, s * 0.08);
        ctx.restore();
        ctx.globalCompositeOperation = 'lighter';
      } else {
        if (p.shape === 'rect') ctx.globalCompositeOperation = 'source-over';
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        if (p.shape === 'rect') {
          ctx.scale(1, Math.cos(p.life * 0.15));
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        ctx.globalCompositeOperation = 'lighter';
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;

    // Spelled word
    if (this.glyphs.length) {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = this.glyphs.length - 1; i >= 0; i--) {
        const g = this.glyphs[i];
        g.t += dt;
        if (g.t < 0) continue;
        if (g.t < 55) {
          const k = g.t / 55;
          const e = 1 - Math.pow(1 - k, 3);
          g.x = g.sx + (g.tx - g.sx) * e;
          g.y = g.sy + (g.ty - g.sy) * e;
        } else if (g.t < 200) {
          g.x = g.tx + Math.sin(g.t * 0.2 + g.tx) * 0.6;
          g.y = g.ty;
        } else {
          g.vy += 0.06 * dt;
          g.y += g.vy * dt;
        }
        const a = g.t < 200 ? 1 : Math.max(0, 1 - (g.t - 200) / 70);
        if (a <= 0) { this.glyphs.splice(i, 1); continue; }
        const tw = g.t > 55 && g.t < 200 ? 0.7 + 0.3 * Math.sin(g.t * 0.5 + g.tx) : 1;
        ctx.globalAlpha = a * tw;
        ctx.fillStyle = g.c;
        ctx.beginPath();
        ctx.arc(g.x, g.y, this.w < 600 ? 1.3 : 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    // Shockwaves
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const wv = this.waves[i];
      wv.t += dt;
      if (wv.t < 0) continue;
      if (wv.t > 50) { this.waves.splice(i, 1); continue; }
      const k = wv.t / 50;
      const rad = (1 - Math.pow(1 - k, 3)) * Math.max(this.w, this.h) * 0.8;
      ctx.strokeStyle = `rgba(189,240,255,${(1 - k) * 0.9})`;
      ctx.lineWidth = 14 * (1 - k) + 1;
      ctx.shadowColor = '#4dc3ff';
      ctx.shadowBlur = 30;
      ctx.beginPath();
      ctx.arc(wv.x, wv.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Webs
    for (let i = this.webs.length - 1; i >= 0; i--) {
      const wb = this.webs[i];
      wb.t += dt;
      if (wb.t > 90) {
        this.webs.splice(i, 1);
        continue;
      }
      this.drawWeb(wb);
    }

    requestAnimationFrame(this.frame);
  };

  private drawWeb(wb: Web) {
    const ctx = this.ctx;
    const shoot = Math.min(1, wb.t / 7);
    const fade = wb.t < 50 ? 1 : 1 - (wb.t - 50) / 40;
    ctx.strokeStyle = `rgba(255,255,255,${0.85 * fade})`;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';

    const ex = wb.x0 + (wb.x - wb.x0) * shoot;
    const ey = wb.y0 + (wb.y - wb.y0) * shoot;
    ctx.beginPath();
    ctx.moveTo(wb.x0, wb.y0);
    const mx = (wb.x0 + ex) / 2 + Math.sin(wb.seed) * 12;
    const my = (wb.y0 + ey) / 2;
    ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.stroke();
    if (shoot < 1) return;

    // Splat: spokes + rings
    const grow = Math.min(1, (wb.t - 7) / 8);
    const spokes = 9;
    const R = 46 * grow;
    const pts: [number, number][][] = [];
    for (let s = 0; s < spokes; s++) {
      const a = (s / spokes) * Math.PI * 2 + wb.seed;
      const len = R * (0.8 + 0.4 * Math.abs(Math.sin(wb.seed * 3 + s)));
      ctx.beginPath();
      ctx.moveTo(wb.x, wb.y);
      ctx.lineTo(wb.x + Math.cos(a) * len, wb.y + Math.sin(a) * len);
      ctx.stroke();
      const ring: [number, number][] = [];
      for (let k = 1; k <= 3; k++) ring.push([wb.x + Math.cos(a) * len * (k / 3.3), wb.y + Math.sin(a) * len * (k / 3.3)]);
      pts.push(ring);
    }
    ctx.lineWidth = 1;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      for (let s = 0; s <= spokes; s++) {
        const [px, py] = pts[s % spokes][k];
        const [qx, qy] = pts[(s + spokes - 1) % spokes][k];
        if (s === 0) ctx.moveTo(px, py);
        else ctx.quadraticCurveTo((px + qx) / 2 + (wb.x - (px + qx) / 2) * 0.15, (py + qy) / 2 + (wb.y - (py + qy) / 2) * 0.15, px, py);
      }
      ctx.stroke();
    }
  }
}
