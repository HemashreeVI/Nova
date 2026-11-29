import './style.css';
import { FX, reducedMotion } from './fx';
import { Music } from './audio';
import { BALLOON_WISHES, LETTER, PROJECTS, SIGNED, STATS } from './content';

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector(sel) as T;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

const fx = new FX($<HTMLCanvasElement>('#fx'));
const music = new Music();
let soundOn = false;
const sfx = (fn: () => void) => { if (soundOn) fn(); };

/* ---------- Comic word pop ---------- */
const WORDS = ['POW!', 'BOOM!', 'WOW!', 'YAY!', 'ZAP!', 'BAM!'];
function comic(x: number, y: number, word = WORDS[(Math.random() * WORDS.length) | 0]) {
  const el = document.createElement('div');
  el.className = 'comic-pop';
  el.textContent = word;
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  el.style.rotate = `${(Math.random() - 0.5) * 20}deg`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

/* ---------- 1. Intro ---------- */
const core = $('#core');
let started = false;
async function powerUp() {
  if (started) return;
  started = true;
  core.classList.add('charging');
  $('#intro-cta').style.visibility = 'hidden';
  $('.charge').classList.add('on');
  const bar = $('#charge-bar');
  const txt = $('#charge-text');
  const dur = reducedMotion ? 600 : 2200;
  music.charge(dur / 1000); // unlocks audio on iOS, plays only a whoosh
  const t0 = performance.now();
  await new Promise<void>((done) => {
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = k * k;
      bar.style.width = e * 100 + '%';
      const pct = Math.round(e * 3000);
      txt.textContent = pct < 100 ? `Charging… ${pct}%` : pct < 3000 ? `Power level: ${pct}%` : 'Power level: 3000% ⚡';
      k < 1 ? requestAnimationFrame(step) : done();
    };
    requestAnimationFrame(step);
  });
  await sleep(350);
  $('#flash').classList.add('go');
  await sleep(120);
  $('#intro').classList.add('gone');
  $('#app').hidden = false;
  $('#sound').hidden = false;
  startHero();
}
core.addEventListener('click', powerUp);
$('#intro').addEventListener('click', (e) => { if (e.target !== core) powerUp(); });

/* ---------- Sound toggle ---------- */
const soundBtn = $('#sound');
soundBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  soundOn = music.toggle();
  soundBtn.textContent = soundOn ? '🔊' : '🔇';
  soundBtn.setAttribute('aria-label', soundOn ? 'Turn sound off' : 'Turn sound on');
});

/* ---------- 2. Hero ---------- */
function splitWord(sel: string, text: string) {
  const el = $(sel);
  el.innerHTML = '';
  Array.from(text).forEach((c) => {
    const s = document.createElement('span');
    s.className = 'ch';
    s.textContent = c;
    s.addEventListener('click', (e) => {
      e.stopPropagation();
      s.classList.remove('drop', 'wiggle');
      void s.offsetWidth;
      s.classList.add('wiggle');
      sfx(() => music.blip(600 + Math.random() * 600, 0.15, 'triangle', 0.3));
    });
    el.appendChild(s);
  });
}
splitWord('.happy', 'HAPPY');
splitWord('.birthday', 'BIRTHDAY');

async function startHero() {
  fx.cannons();
  const chars = Array.from(document.querySelectorAll<HTMLElement>('.title .ch'));
  for (const c of chars) {
    c.classList.add('drop');
    await sleep(reducedMotion ? 0 : 70);
  }
  await sleep(450);
  const name = $('#name');
  name.classList.add('show');
  const r = name.getBoundingClientRect();
  await sleep(250);
  comic(r.left + r.width / 2, r.top, 'BOOM!');
  fx.burst(r.left + r.width / 2, r.top + r.height / 2, '#f5c542', 120);
  fx.confetti(window.innerWidth / 2, r.top, 160);
  sfx(() => music.pop());
  fx.show(6);
  fx.autoFireworks = true;
  document.querySelectorAll('.hero .reveal').forEach((el, i) => setTimeout(() => el.classList.add('in'), 300 + i * 250));
}

// Fireworks only while the hero (or the end) is on screen
const heroObs = new IntersectionObserver(([e]) => { if (started) fx.autoFireworks = e.isIntersecting && !letterOpen; }, { threshold: 0.35 });
heroObs.observe($('.hero'));

/* ---------- Web shooter (tap anywhere) ---------- */
let lastWeb = 0;
document.addEventListener('pointerdown', (e) => {
  if (!started) return;
  const t = e.target as HTMLElement;
  if (t.closest('button, .card, .balloon, .letter, a')) return;
  const now = performance.now();
  if (now - lastWeb < 120) return;
  lastWeb = now;
  fx.web(e.clientX, e.clientY);
  if (Math.random() < 0.6) setTimeout(() => comic(e.clientX, e.clientY - 30, 'THWIP!'), 110);
  sfx(() => music.thwip());
});

/* ---------- Scroll reveals ---------- */
const revealObs = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (en.isIntersecting && !en.target.closest('.hero')) {
      en.target.classList.add('in');
      revealObs.unobserve(en.target);
    }
  });
}, { threshold: 0.2 });
document.querySelectorAll('.reveal').forEach((el) => revealObs.observe(el));

/* ---------- 3. Cake ---------- */
const candleWrap = $('#candles');
const CANDLES = 5;
let litCount = CANDLES;
for (let i = 0; i < CANDLES; i++) {
  const c = document.createElement('button');
  c.className = 'candle';
  c.setAttribute('aria-label', `Blow out candle ${i + 1}`);
  c.innerHTML = '<span class="flame"></span>';
  c.addEventListener('click', () => blow(c));
  candleWrap.appendChild(c);
}
function blow(c: HTMLElement) {
  if (c.classList.contains('out')) return;
  c.classList.add('out');
  const smoke = document.createElement('span');
  smoke.className = 'smoke';
  c.appendChild(smoke);
  sfx(() => music.blip(300, 0.25, 'sine', 0.2));
  litCount--;
  if (litCount === 0) cakeDone();
}
function cakeDone() {
  stopMic();
  $('#mic').style.visibility = 'hidden';
  const r = $('.cake').getBoundingClientRect();
  fx.confetti(r.left + r.width / 2, r.top + 40, 180);
  comic(r.left + r.width / 2, r.top, 'YAY!');
  sfx(() => music.pop());
  setTimeout(() => $('#cake-done').classList.add('show'), 300);
}

let micStream: MediaStream | null = null;
let micRaf = 0;
$('#mic').addEventListener('click', async () => {
  const btn = $('#mic');
  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    btn.textContent = '🌬️ Blow now…';
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const an = ctx.createAnalyser();
    an.fftSize = 512;
    ctx.createMediaStreamSource(micStream).connect(an);
    const data = new Uint8Array(an.fftSize);
    let loud = 0;
    let cooldown = 0;
    const tick = () => {
      an.getByteTimeDomainData(data);
      let sum = 0;
      for (const v of data) sum += ((v - 128) / 128) ** 2;
      const rms = Math.sqrt(sum / data.length);
      loud = rms > 0.16 ? loud + 1 : 0;
      if (cooldown > 0) cooldown--;
      if (loud > 3 && cooldown === 0) {
        const next = candleWrap.querySelector<HTMLElement>('.candle:not(.out)');
        if (next) blow(next);
        cooldown = 8;
      }
      if (litCount > 0) micRaf = requestAnimationFrame(tick);
      else void ctx.close();
    };
    tick();
  } catch {
    btn.textContent = 'Mic not available, just tap the candles 🙂';
  }
});
function stopMic() {
  cancelAnimationFrame(micRaf);
  micStream?.getTracks().forEach((t) => t.stop());
  micStream = null;
}

/* ---------- 4. Balloons ---------- */
const balloonWrap = $('#balloons');
const wishList = $('#wish-list');
const COLORS = ['#e23636', '#f5c542', '#3aa0ff'];
const POS = [[12, 30], [40, 8], [68, 34]];
let popped = 0;
BALLOON_WISHES.forEach((wish, i) => {
  const b = document.createElement('button');
  b.className = 'balloon';
  b.setAttribute('aria-label', 'Pop balloon');
  b.style.background = COLORS[i % COLORS.length];
  b.style.color = COLORS[i % COLORS.length];
  b.style.left = POS[i % POS.length][0] + '%';
  b.style.top = POS[i % POS.length][1] + 'px';
  b.style.animationDelay = `${i * -1.3}s`;
  b.innerHTML = '<span></span>';
  b.addEventListener('click', () => {
    const r = b.getBoundingClientRect();
    b.classList.add('popped');
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    fx.burst(cx, cy, COLORS[i % COLORS.length], 60);
    fx.confetti(cx, cy, 40);
    comic(cx, cy - 20, 'POP!');
    sfx(() => music.pop());
    popped++;
    $('#pop-count').textContent = `${popped} / ${BALLOON_WISHES.length} popped`;
    const li = document.createElement('li');
    li.innerHTML = `<b>🎈</b><span></span>`;
    li.querySelector('span')!.textContent = wish;
    wishList.appendChild(li);
    if (popped === BALLOON_WISHES.length) {
      setTimeout(() => {
        $('#balloon-done').classList.add('show');
        balloonWrap.style.height = '0';
        fx.cannons();
      }, 400);
    }
  });
  balloonWrap.appendChild(b);
});

/* ---------- 5. Project cards ---------- */
const cards = $('#cards');
PROJECTS.forEach((p, i) => {
  const c = document.createElement('div');
  c.className = 'card reveal';
  c.style.transitionDelay = `${(i % 3) * 90}ms`;
  c.setAttribute('role', 'button');
  c.tabIndex = 0;
  c.innerHTML = `
    <div class="card-in">
      <div class="face front"><div class="emo"></div><h4></h4><div class="tag"></div><div class="tap">TAP TO FLIP</div></div>
      <div class="face back"><h4></h4><p></p></div>
    </div>`;
  c.querySelector('.emo')!.textContent = p.emoji;
  c.querySelectorAll('h4').forEach((h) => (h.textContent = p.name));
  c.querySelector('.tag')!.textContent = p.tag;
  c.querySelector('.back p')!.textContent = p.note;
  const flip = () => {
    c.classList.toggle('flipped');
    sfx(() => music.blip(520, 0.12, 'triangle', 0.25));
  };
  c.addEventListener('click', flip);
  c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
  cards.appendChild(c);
  revealObs.observe(c);
});

/* ---------- 6. Stats ---------- */
const statsEl = $('#stats');
STATS.forEach((s) => {
  const d = document.createElement('div');
  d.className = 'stat reveal';
  d.innerHTML = `<div class="num">0${s.suffix}</div><div class="lbl"></div>`;
  d.querySelector('.lbl')!.textContent = s.label;
  statsEl.appendChild(d);
  revealObs.observe(d);
  const countObs = new IntersectionObserver(([en]) => {
    if (!en.isIntersecting) return;
    countObs.disconnect();
    const num = d.querySelector('.num')!;
    const t0 = performance.now();
    const dur = 1600;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      num.textContent = Math.round(s.value * e).toLocaleString('en-IN') + s.suffix;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, { threshold: 0.6 });
  countObs.observe(d);
});

/* ---------- 7. Gift + letter ---------- */
let letterOpen = false;
let skipTyping = false;
const gift = $('#gift');
gift.addEventListener('click', async () => {
  if (letterOpen) return;
  letterOpen = true;
  fx.autoFireworks = false;
  gift.classList.add('open');
  const r = gift.getBoundingClientRect();
  sfx(() => music.pop());
  fx.burst(r.left + r.width / 2, r.top + 40, '#ffe7a3', 120);
  fx.confetti(r.left + r.width / 2, r.top + 40, 160);
  comic(r.left + r.width / 2, r.top, 'SURPRISE!');
  await sleep(900);
  gift.classList.add('gone');
  const letter = $('#letter');
  letter.hidden = false;
  letter.scrollIntoView({ behavior: 'smooth', block: 'start' });
  await typeLetter();
});
$('#letter').addEventListener('click', () => (skipTyping = true));

async function typeLetter() {
  const body = $('#letter-body');
  const caret = document.createElement('span');
  caret.className = 'caret';
  for (const para of LETTER) {
    const p = document.createElement('p');
    body.appendChild(p);
    const chars = Array.from(para);
    let shown = '';
    for (const ch of chars) {
      if (skipTyping) break;
      shown += ch;
      p.textContent = shown;
      p.appendChild(caret);
      await sleep(ch === '.' || ch === ',' ? 120 : 24);
    }
    p.textContent = para;
    if (!skipTyping) await sleep(380);
  }
  caret.remove();
  $('#skip').remove();
  const sign = $('#letter-sign');
  sign.textContent = `— ${SIGNED}`;
  sign.classList.add('show');
  await sleep(600);
  $('#end-btns').classList.add('show');
  fx.show(8);
}

$('#sky').addEventListener('click', () => {
  fx.show(14);
  fx.cannons();
  comic(window.innerWidth / 2, window.innerHeight / 3, 'HAPPY BIRTHDAY!');
  sfx(() => music.pop());
});
$('#replay').addEventListener('click', () => {
  window.scrollTo(0, 0);
  location.reload();
});
