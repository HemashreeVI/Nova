// Particle portrait: thousands of dots fly in and build his face.
// Move a finger over it to push dots away; tap to scatter and rebuild.

type Dot = { x: number; y: number; tx: number; ty: number; vx: number; vy: number; b: number; d: number };

export class Portrait {
  private ctx: CanvasRenderingContext2D;
  private dots: Dot[] = [];
  private w = 0;
  private h = 0;
  private started = false;
  private t0 = 0;
  private pointer: { x: number; y: number } | null = null;
  private img = new Image();
  private ready: Promise<void>;
  onAssembled?: () => void;
  private assembledFired = false;

  constructor(private canvas: HTMLCanvasElement, src: string) {
    this.ctx = canvas.getContext('2d')!;
    this.ready = new Promise((res) => {
      this.img.onload = () => res();
      this.img.src = src;
    });
    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
    });
    canvas.addEventListener('pointerleave', () => (this.pointer = null));
    canvas.addEventListener('pointerup', (e) => {
      if (e.pointerType !== 'mouse') this.pointer = null;
    });
  }

  async start() {
    if (this.started) return;
    this.started = true;
    await this.ready;
    this.build();
    window.addEventListener('resize', () => this.build(true));
    this.t0 = performance.now();
    requestAnimationFrame(this.frame);
  }

  private build(keep = false) {
    const r = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = r.width;
    this.h = r.height;
    this.canvas.width = r.width * dpr;
    this.canvas.height = r.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Sample the photo
    const sw = 240;
    const sh = Math.round((sw * this.img.height) / this.img.width);
    const off = document.createElement('canvas');
    off.width = sw;
    off.height = sh;
    const oc = off.getContext('2d', { willReadFrequently: true })!;
    oc.drawImage(this.img, 0, 0, sw, sh);
    const data = oc.getImageData(0, 0, sw, sh).data;

    const scale = Math.min(this.w / sw, this.h / sh);
    const ox = (this.w - sw * scale) / 2;
    const oy = (this.h - sh * scale) / 2;
    const target = this.w < 500 ? 7000 : 11000;
    const pts: { x: number; y: number; b: number }[] = [];
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const b = data[(y * sw + x) * 4] / 255;
        if (b < 0.28) continue;
        pts.push({ x, y, b });
      }
    }
    // Shuffle and keep a fixed budget
    for (let i = pts.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [pts[i], pts[j]] = [pts[j], pts[i]];
    }
    const chosen = pts.slice(0, target);
    const old = this.dots;
    this.dots = chosen.map((p, i) => {
      const tx = ox + (p.x + Math.random()) * scale;
      const ty = oy + (p.y + Math.random()) * scale;
      if (keep && old[i]) return { ...old[i], tx, ty };
      const a = Math.random() * Math.PI * 2;
      const rad = Math.max(this.w, this.h) * (0.6 + Math.random() * 0.8);
      return {
        x: this.w / 2 + Math.cos(a) * rad, y: this.h / 2 + Math.sin(a) * rad,
        tx, ty, vx: 0, vy: 0, b: p.b, d: Math.random() * 900,
      };
    });
  }

  scatter() {
    this.assembledFired = false;
    for (const d of this.dots) {
      const a = Math.atan2(d.y - this.h / 2, d.x - this.w / 2) + (Math.random() - 0.5) * 0.8;
      const sp = 8 + Math.random() * 16;
      d.vx += Math.cos(a) * sp;
      d.vy += Math.sin(a) * sp;
    }
  }

  private frame = (now: number) => {
    const ctx = this.ctx;
    const t = now - this.t0;
    ctx.clearRect(0, 0, this.w, this.h);

    // Orbit rings behind him
    this.drawOrbits(now / 1000);

    const p = this.pointer;
    let settled = 0;
    for (const d of this.dots) {
      if (t < d.d) {
        // waiting to fly in
      } else {
        const ax = (d.tx - d.x) * 0.045;
        const ay = (d.ty - d.y) * 0.045;
        d.vx = (d.vx + ax) * 0.84;
        d.vy = (d.vy + ay) * 0.84;
        if (p) {
          const dx = d.x - p.x;
          const dy = d.y - p.y;
          const dist2 = dx * dx + dy * dy;
          if (dist2 < 3600) {
            const f = (1 - dist2 / 3600) * 3.2;
            const dist = Math.sqrt(dist2) || 1;
            d.vx += (dx / dist) * f;
            d.vy += (dy / dist) * f;
          }
        }
        d.x += d.vx;
        d.y += d.vy;
        if (Math.abs(d.tx - d.x) < 1 && Math.abs(d.ty - d.y) < 1) settled++;
      }
      const shimmer = 0.75 + 0.25 * Math.sin(now / 400 + d.d);
      const a = Math.min(1, d.b * 1.15) * shimmer;
      ctx.fillStyle = d.b > 0.85 ? `rgba(255,236,190,${a})` : `rgba(235,232,222,${a})`;
      ctx.fillRect(d.x, d.y, 1.7, 1.7);
    }
    if (!this.assembledFired && settled > this.dots.length * 0.85) {
      this.assembledFired = true;
      this.onAssembled?.();
    }
    requestAnimationFrame(this.frame);
  };

  private drawOrbits(s: number) {
    const ctx = this.ctx;
    const cx = this.w / 2;
    const cy = this.h * 0.55;
    const rx = this.w * 0.48;
    const ry = this.h * 0.2;
    [-0.18, 0.3].forEach((tilt, i) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      ctx.strokeStyle = 'rgba(245,197,66,0.22)';
      ctx.setLineDash([2, 6]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      const a = s * (i ? -0.7 : 0.5) + i * 2;
      const x = Math.cos(a) * rx;
      const y = Math.sin(a) * ry;
      ctx.fillStyle = i ? '#4dc3ff' : '#f5c542';
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }
}
