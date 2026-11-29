// A soft music-box "Happy Birthday" made with the Web Audio API (no audio files needed).

const N: Record<string, number> = {
  G4: 392.0, A4: 440.0, B4: 493.88, C5: 523.25, D5: 587.33,
  E5: 659.25, F5: 698.46, G5: 783.99,
};

const SONG: [string, number][] = [
  ['G4', 0.75], ['G4', 0.25], ['A4', 1], ['G4', 1], ['C5', 1], ['B4', 2],
  ['G4', 0.75], ['G4', 0.25], ['A4', 1], ['G4', 1], ['D5', 1], ['C5', 2],
  ['G4', 0.75], ['G4', 0.25], ['G5', 1], ['E5', 1], ['C5', 1], ['B4', 1], ['A4', 2],
  ['F5', 0.75], ['F5', 0.25], ['E5', 1], ['C5', 1], ['D5', 1], ['C5', 3],
];

const BEAT = 0.42;

export class Music {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer: number | undefined;
  playing = false;

  private ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private note(freq: number, t: number, dur: number) {
    const ctx = this.ctx!;
    [1, 2, 3].forEach((h, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = i === 0 ? 'triangle' : 'sine';
      o.frequency.value = freq * h;
      const peak = [0.9, 0.25, 0.08][i];
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.5, dur * 1.6));
      o.connect(g).connect(this.master!);
      o.start(t);
      o.stop(t + dur * 1.7 + 0.1);
    });
  }

  private loop = () => {
    if (!this.playing || !this.ctx) return;
    let t = this.ctx.currentTime + 0.08;
    for (const [n, b] of SONG) {
      this.note(N[n], t, b * BEAT);
      t += b * BEAT;
    }
    const total = SONG.reduce((s, [, b]) => s + b, 0) * BEAT + 2.5;
    this.timer = window.setTimeout(this.loop, total * 1000);
  };

  start() {
    const ctx = this.ensure();
    void ctx.resume();
    if (this.playing) return;
    this.playing = true;
    this.loop();
  }

  stop() {
    this.playing = false;
    clearTimeout(this.timer);
  }

  toggle() {
    this.playing ? this.stop() : this.start();
    return this.playing;
  }

  // Short sound effects
  blip(freq = 880, dur = 0.12, type: OscillatorType = 'sine', vol = 0.5) {
    try {
      const ctx = this.ensure();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      const t = ctx.currentTime;
      o.frequency.setValueAtTime(freq, t);
      o.frequency.exponentialRampToValueAtTime(freq * 0.5, t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(this.master!);
      o.start(t);
      o.stop(t + dur + 0.05);
    } catch { /* audio not available */ }
  }

  pop() {
    try {
      const ctx = this.ensure();
      const len = Math.floor(ctx.sampleRate * 0.12);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const s = ctx.createBufferSource();
      const g = ctx.createGain();
      g.gain.value = 1.4;
      s.buffer = buf;
      s.connect(g).connect(this.master!);
      s.start();
    } catch { /* audio not available */ }
  }

  tick(high = false) {
    this.blip(high ? 1320 : 880, 0.08, 'square', 0.15);
  }

  boom() {
    try {
      const ctx = this.ensure();
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(140, t);
      o.frequency.exponentialRampToValueAtTime(35, t + 0.6);
      g.gain.setValueAtTime(0.9, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      o.connect(g).connect(this.master!);
      o.start(t);
      o.stop(t + 0.75);
      this.pop();
    } catch { /* audio not available */ }
  }

  // Rising hum while charging; returns a handle to stop it
  hum() {
    try {
      const ctx = this.ensure();
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(90, t);
      o.frequency.exponentialRampToValueAtTime(900, t + 1.4);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.08, t + 0.3);
      o.connect(g).connect(this.master!);
      o.start(t);
      return { stop: () => { try { g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03); o.stop(ctx.currentTime + 0.2); } catch { /* already stopped */ } } };
    } catch {
      return null;
    }
  }

  thwip() {
    this.blip(1800, 0.09, 'sawtooth', 0.12);
  }

  charge(seconds: number) {
    try {
      const ctx = this.ensure();
      void ctx.resume();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime;
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(80, t);
      o.frequency.exponentialRampToValueAtTime(1200, t + seconds);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + seconds * 0.8);
      g.gain.exponentialRampToValueAtTime(0.0001, t + seconds + 0.1);
      o.connect(g).connect(this.master!);
      o.start(t);
      o.stop(t + seconds + 0.2);
    } catch { /* audio not available */ }
  }
}
