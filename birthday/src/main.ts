import './style.css';
import { FX, reducedMotion } from './fx';
import { Music } from './audio';
import { Portrait } from './portrait';
import { initPhone, nextFrom, phoneStart, haptic } from './phone';
import { BALLOON_WISHES, BIRTH, LETTER, SIGNED } from './content';

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector(sel) as T;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

// Starry sky: three layers of tiny stars that twinkle at different speeds
(['#sky1', '#sky2', '#sky3'] as const).forEach((id, i) => {
  const n = [140, 70, 28][i];
  const size = [1, 1.6, 2.4][i];
  const pts: string[] = [];
  for (let k = 0; k < n; k++) {
    const x = (Math.random() * 100).toFixed(2);
    const y = (Math.random() * 100).toFixed(2);
    const warm = Math.random() < 0.25;
    pts.push(`${x}vw ${y}vh 0 ${Math.random() < 0.5 ? 0 : 0.3}px ${warm ? 'rgba(255,230,190,.9)' : 'rgba(230,240,255,.9)'}`);
  }
  const el = $(id);
  el.style.width = el.style.height = size + 'px';
  el.style.boxShadow = pts.join(',');
});

const fx = new FX($<HTMLCanvasElement>('#fx'));
queueMicrotask(() => initPhone(fx, comic));
const music = new Music();
let soundOn = false;
const soundBtn = $('#sound');
const sfx = (fn: () => void) => { if (soundOn) fn(); };

/* ---------- Comic word pop ---------- */
const WORDS = ['POW!', 'BOOM!', 'WOW!', 'YAY!', 'ZAP!', 'BAM!'];
function comic(x: number, y: number, word = WORDS[(Math.random() * WORDS.length) | 0]) {
  return; // comic words switched off for the realistic look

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
  powerUpRun().catch((e) => { started = false; console.error(e); }); // if anything fails, the next tap tries again
}
async function powerUpRun() {
  core.classList.add('charging');
  // tilt + shake permission (iPhone asks once) and keep the screen awake; never allowed to stop the power-up
  try { phoneStart(); } catch (e) { console.warn('phone extras unavailable', e); }
  $('#intro-cta').style.visibility = 'hidden';
  $('.charge').classList.add('on');
  const bar = $('#charge-bar');
  const txt = $('#charge-text');
  const dur = reducedMotion ? 600 : 2200;
  // Sound starts with this first tap (browsers only allow audio after a tap); the button mutes it.
  try { music.charge(dur / 1000); soundOn = true; music.start(); } catch (e) { console.warn('sound unavailable', e); }
  soundBtn.textContent = 'Sound on';
  soundBtn.setAttribute('aria-label', 'Turn sound off');
  const t0 = performance.now();
  await new Promise<void>((done) => {
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = k * k;
      bar.style.width = e * 100 + '%';
      const pct = Math.round(e * 3000);
      txt.textContent = pct < 100 ? `Charging… ${pct}%` : pct < 3000 ? `Power level: ${pct}%` : 'Power level: 3000%';
      k < 1 ? requestAnimationFrame(step) : done();
    };
    requestAnimationFrame(step);
  });
  await sleep(350);
  $('#intro').classList.add('gone');
  await midnightCountdown();
  flash();
  await sleep(120);
  $('#countdown').hidden = true;
  $('#app').hidden = false;
  $('#sound').hidden = false;
  startHero();
}
function flash() {
  const f = $('#flash');
  f.classList.remove('go');
  void f.offsetWidth;
  f.classList.add('go');
}

// 11:59:50 PM -> 12:00:00 AM, like the clock striking midnight
async function midnightCountdown() {
  const cd = $('#countdown');
  const clock = $('#cd-clock');
  const num = $('#cd-num');
  const date = $('#cd-date');
  cd.hidden = false;
  const N = reducedMotion ? 3 : 10;
  for (let i = N; i >= 1; i--) {
    clock.textContent = `11:59:${String(60 - i).padStart(2, '0')} PM`;
    num.textContent = String(i);
    num.classList.toggle('hot', i <= 3);
    num.classList.remove('pop');
    void num.offsetWidth;
    num.classList.add('pop');
    sfx(() => music.tick(i <= 3));
    if (navigator.vibrate && i <= 3) navigator.vibrate(30);
    await sleep(1000);
  }
  clock.textContent = '12:00:00 AM';
  date.textContent = '2 December';
  date.classList.add('today');
  num.textContent = "IT'S 12!";
  num.classList.remove('hot', 'pop');
  num.classList.add('zero');
  sfx(() => music.boom());
  fx.show(5);
  fx.confetti(window.innerWidth / 2, window.innerHeight / 2, 200);
  await sleep(1500);
}

/* ---------- Lock until 12:00 AM on 2 Dec (add ?preview to skip) ---------- */
(() => {
  const today = new Date();
  const unlockAt = new Date(today.getFullYear(), 11, 2, 0, 0, 0);
  const lockFrom = new Date(today.getFullYear(), 10, 1); // only lock during 1 Nov – 1 Dec
  const preview = new URLSearchParams(location.search).has('preview') || location.hash === '#preview';
  if (preview || Date.now() >= +unlockAt || Date.now() < +lockFrom) return;
  const lock = $('#lock');
  const out = $('#lock-time');
  lock.hidden = false;
  const tick = () => {
    const ms = +unlockAt - Date.now();
    if (ms <= 0) {
      lock.classList.add('gone');
      setTimeout(() => (lock.hidden = true), 800);
      return;
    }
    const s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400);
    const hh = String(Math.floor((s % 86400) / 3600)).padStart(2, '0');
    const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    out.textContent = (d > 0 ? `${d}d ` : '') + `${hh}:${mm}:${ss}`;
    setTimeout(tick, 250);
  };
  tick();
})();

core.addEventListener('click', powerUp);
$('#intro').addEventListener('click', (e) => { if (e.target !== core) powerUp(); });
// some in-app browsers drop the click after a touch; the end of the touch starts it too
$('#intro').addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') powerUp(); });

/* ---------- Sound toggle ---------- */
soundBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  soundOn = music.toggle();
  soundBtn.textContent = soundOn ? 'Sound on' : 'Sound off';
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
  if (t.closest('button, .balloon, .letter, .scratch, .blast-wrap, .portrait, .lantern, .envelope, .bounty, .katkat, a')) return;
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
// Candle spots on the top of the cake, as % of the cake image (left, bottom-edge top)
const SPOTS: [number, number][] = [[23, 25.6], [31.5, 27.6], [68.5, 27.6], [77, 25.6]];
const CANDLES = SPOTS.length;
let litCount = CANDLES;
for (let i = 0; i < CANDLES; i++) {
  const c = document.createElement('button');
  c.className = 'candle';
  c.style.left = SPOTS[i][0] + '%';
  c.style.top = SPOTS[i][1] + '%';
  c.style.setProperty('--d', `${-i * 0.37}s`);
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
  $('#cake-glow').style.opacity = String(litCount / CANDLES);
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
  haptic([30, 40, 60]);
  nextFrom('.cake-sec', 2600);
}

let micStream: MediaStream | null = null;
let micRaf = 0;
const micOk = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && window.isSecureContext && !/FBAN|FBAV|Instagram|WhatsApp|Line\//i.test(navigator.userAgent);
if (micOk) $('.cake-sec .sec-sub').textContent = 'Then tap the candles to blow them out. Or blow into your mic.';
else $('#mic').remove();
$('#mic')?.addEventListener('click', async () => {
  const btn = $('#mic');
  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    btn.textContent = 'Blow now…';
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
    btn.remove();
    $('.cake-sec .sec-sub').textContent = 'Just tap the candles to blow them out.';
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
const COLORS = ['#a3142a', '#d9a43a', '#efe6d2'];
const BALLOON_IMG = ['red', 'gold', 'ivory'];
const POS = [[12, 30], [40, 8], [68, 34]];
let popped = 0;
BALLOON_WISHES.forEach((wish, i) => {
  const b = document.createElement('button');
  b.className = 'balloon';
  b.setAttribute('aria-label', 'Pop balloon');

  b.style.left = POS[i % POS.length][0] + '%';
  b.style.top = POS[i % POS.length][1] + 'px';
  b.style.animationDelay = `${i * -1.3}s`;
  b.innerHTML = `<img src="${import.meta.env.BASE_URL}balloon-${BALLOON_IMG[i % 3]}.webp" alt="" draggable="false" />`;
  b.addEventListener('click', () => {
    const r = b.getBoundingClientRect();
    b.classList.add('popped');
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    fx.shreds(cx, cy, COLORS[i % COLORS.length]);
    fx.burst(cx, cy, '#fff3d6', 24);
    comic(cx, cy - 20, 'POP!');
    sfx(() => music.pop());
    popped++;
    $('#pop-count').textContent = `${popped} / ${BALLOON_WISHES.length} popped`;
    const li = document.createElement('li');
    li.innerHTML = `<b></b><span></span>`;
    li.querySelector('span')!.textContent = wish;
    wishList.appendChild(li);
    if (popped === BALLOON_WISHES.length) {
      setTimeout(() => {
        $('#balloon-done').classList.add('show');
        balloonWrap.style.height = '0';
        fx.cannons();
        haptic([30, 40, 60]);
        nextFrom('.balloon-sec', 3200);
      }, 400);
    }
  });
  balloonWrap.appendChild(b);
});

/* ---------- Age + date-aware intro ---------- */
const now = new Date();
const bdayThisYear = new Date(now.getFullYear(), 11, 2);
const bdayLastYear = new Date(now.getFullYear() - 1, 11, 2);
// Pick the birthday closest to today (so Jan opens still count as "late")
const nearest = Math.abs(+now - +bdayThisYear) < Math.abs(+now - +bdayLastYear) ? bdayThisYear : bdayLastYear;
const AGE = nearest.getFullYear() - BIRTH.getFullYear();
const dayMs = 86400000;
const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
const diffDays = Math.round((+nearest - +startOfToday) / dayMs);
$('#big-age').textContent = String(AGE);
$('#lvl').textContent = `Level ${AGE} unlocked`;
$('.scratch-big').textContent = String(AGE);
$('#who-age').textContent = String(AGE);
const introSub = $('#intro-sub');
if (diffDays > 0) introSub.textContent = `It's not the 2nd yet${diffDays <= 7 ? ` (${diffDays} day${diffDays > 1 ? 's' : ''} to go)` : ''}, but here's your surprise early…`;
else if (diffDays < 0) introSub.textContent = 'A little late, but the wishes are still fresh…';

/* ---------- Sparkle trail ---------- */
let lastTrail = 0;
document.addEventListener('pointermove', (e) => {
  if (!started) return;
  const t = performance.now();
  if (t - lastTrail < 28) return;
  lastTrail = t;
  fx.trail(e.clientX, e.clientY);
});

/* ---------- 5. Life counter (live) ---------- */
const lifeEl = $('#life');
const UNITS: [string, (ms: number) => number][] = [
  ['days', (ms) => ms / dayMs],
  ['hours', (ms) => ms / 3600000],
  ['minutes', (ms) => ms / 60000],
  ['seconds', (ms) => ms / 1000],
  ['heartbeats (about)', (ms) => (ms / 60000) * 75],
];
const lifeNums = UNITS.map(([label]) => {
  const d = document.createElement('div');
  d.className = 'life-row';
  d.innerHTML = '<span class="life-num">0</span><span class="life-lbl"></span>';
  d.querySelector('.life-lbl')!.textContent = label;
  lifeEl.appendChild(d);
  return d.querySelector<HTMLElement>('.life-num')!;
});
let lifeStart = 0;
const lifeObs = new IntersectionObserver(([en]) => {
  if (!en.isIntersecting || lifeStart) return;
  lifeStart = performance.now();
  const tick = (t: number) => {
    const ms = Date.now() - +BIRTH;
    const k = Math.min(1, (t - lifeStart) / 1800); // count-up for the first 1.8s, then live
    const e = 1 - Math.pow(1 - k, 3);
    UNITS.forEach(([, f], i) => {
      lifeNums[i].textContent = Math.floor(f(ms) * e).toLocaleString('en-IN');
    });
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}, { threshold: 0.4 });
lifeObs.observe(lifeEl);

/* ---------- 6. Power blast (press and hold) ---------- */
const blastBtn = $('#blast');
const blastProg = document.getElementById('blast-progress') as unknown as SVGCircleElement;
const blastMsg = $('#blast-msg');
const CIRC = 2 * Math.PI * 54;
blastProg.style.strokeDasharray = String(CIRC);
blastProg.style.strokeDashoffset = String(CIRC);
let charge = 0;
let charging = false;
let chargeRaf = 0;
let chargeOsc: { stop: () => void } | null = null;
const CHARGE_MS = 1400;

function chargeLoop(t0: number) {
  const step = (t: number) => {
    if (!charging) return;
    charge = Math.min(1, (t - t0) / CHARGE_MS);
    blastProg.style.strokeDashoffset = String(CIRC * (1 - charge));
    blastBtn.style.setProperty('--c', String(charge));
    blastBtn.classList.toggle('full', charge >= 1);
    blastMsg.textContent = charge >= 1 ? 'Fully charged. Let go.' : `Charging… ${Math.round(charge * 100)}%`;
    if (navigator.vibrate && charge < 1 && Math.random() < 0.05) navigator.vibrate(8);
    chargeRaf = requestAnimationFrame(step);
  };
  chargeRaf = requestAnimationFrame(step);
}
blastBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  blastBtn.setPointerCapture(e.pointerId);
  charging = true;
  charge = 0;
  blastBtn.classList.add('charging');
  if (soundOn) chargeOsc = music.hum();
  chargeLoop(performance.now());
});
const release = () => {
  if (!charging) return;
  charging = false;
  cancelAnimationFrame(chargeRaf);
  chargeOsc?.stop();
  chargeOsc = null;
  blastBtn.classList.remove('charging', 'full');
  blastProg.style.strokeDashoffset = String(CIRC);
  if (charge < 1) {
    blastMsg.textContent = 'Not enough power yet. Hold it longer.';
    return;
  }
  const r = blastBtn.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  fx.shockwave(cx, cy);
  fx.burst(cx, cy, '#bdf0ff', 160);
  fx.confetti(cx, cy, 200);
  comic(cx, cy - 90, 'BLAST!');
  document.body.classList.remove('shake');
  void document.body.offsetWidth;
  document.body.classList.add('shake');
  if (navigator.vibrate) navigator.vibrate([60, 40, 120]);
  sfx(() => music.boom());
  blastMsg.textContent = 'Now that’s power. Try it again.';
  nextFrom('.blast-sec', 3000);
};
blastBtn.addEventListener('pointerup', release);
blastBtn.addEventListener('pointercancel', release);
blastBtn.addEventListener('contextmenu', (e) => e.preventDefault());

/* ---------- 7. Scratch card ---------- */
const scratch = $<HTMLCanvasElement>('#scratch');
const sctx = scratch.getContext('2d')!;
let scratched = false;
function paintFoil() {
  const r = scratch.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  scratch.width = r.width * dpr;
  scratch.height = r.height * dpr;
  sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = sctx.createLinearGradient(0, 0, r.width, r.height);
  g.addColorStop(0, '#b8862b');
  g.addColorStop(0.3, '#f5d77a');
  g.addColorStop(0.5, '#fff1c1');
  g.addColorStop(0.7, '#e5b84a');
  g.addColorStop(1, '#9c6f1e');
  sctx.globalCompositeOperation = 'source-over';
  sctx.fillStyle = g;
  sctx.fillRect(0, 0, r.width, r.height);
  // tiny sparkle texture
  for (let i = 0; i < 260; i++) {
    sctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.35})`;
    sctx.fillRect(Math.random() * r.width, Math.random() * r.height, 1.5, 1.5);
  }
  sctx.fillStyle = 'rgba(80,50,10,0.75)';
  sctx.font = '600 20px Outfit, system-ui, sans-serif';
  sctx.textAlign = 'center';
  sctx.fillText('SCRATCH HERE', r.width / 2, r.height / 2 + 7);
}
let scratchSeen = false;
new IntersectionObserver(([en]) => {
  if (en.isIntersecting && !scratchSeen) { scratchSeen = true; paintFoil(); }
}, { threshold: 0.1 }).observe(scratch);

let scratching = false;
let lastPt: [number, number] | null = null;
let scratchCount = 0;
function scratchAt(e: PointerEvent) {
  const r = scratch.getBoundingClientRect();
  const x = e.clientX - r.left;
  const y = e.clientY - r.top;
  sctx.globalCompositeOperation = 'destination-out';
  sctx.lineWidth = 42;
  sctx.lineCap = 'round';
  sctx.beginPath();
  sctx.moveTo(...(lastPt ?? [x, y]));
  sctx.lineTo(x, y);
  sctx.stroke();
  lastPt = [x, y];
  if (++scratchCount % 8 === 0) checkScratch();
}
function checkScratch() {
  if (scratched) return;
  const { width, height } = scratch;
  const data = sctx.getImageData(0, 0, width, height).data;
  let clear = 0;
  let total = 0;
  for (let i = 3; i < data.length; i += 64) { total++; if (data[i] === 0) clear++; }
  if (clear / total > 0.5) {
    scratched = true;
    scratch.classList.add('done');
    const r = scratch.getBoundingClientRect();
    fx.confetti(r.left + r.width / 2, r.top + r.height / 2, 160);
    comic(r.left + r.width / 2, r.top, 'WOW!');
    sfx(() => music.pop());
    haptic([30, 40, 60]);
    nextFrom('.scratch-sec', 3400);
  }
}
scratch.addEventListener('pointerdown', (e) => {
  scratching = true;
  lastPt = null;
  scratch.setPointerCapture(e.pointerId);
  scratchAt(e);
});
scratch.addEventListener('pointermove', (e) => { if (scratching) scratchAt(e); });
const endScratch = () => { scratching = false; lastPt = null; checkScratch(); };
scratch.addEventListener('pointerup', endScratch);
scratch.addEventListener('pointercancel', endScratch);

/* ---------- 7. Gift + letter ---------- */
let letterOpen = false;
let skipTyping = false;
const envelope = $('#envelope');
const envPaper = $('#env-paper');
let envStage = 0; // 0 sealed, 1 open (paper peeking), 2 letter out
$('#seal').addEventListener('click', async (e) => {
  e.stopPropagation();
  if (envStage !== 0) return;
  envStage = 1;
  fx.autoFireworks = false;
  const r = $('#seal').getBoundingClientRect();
  fx.burst(r.left + r.width / 2, r.top + r.height / 2, '#b3122a', 50);
  sfx(() => music.blip(220, 0.18, 'square', 0.25));
  envelope.classList.add('open');
  $('#env-sub').textContent = 'Now pull the letter up.';
  if (navigator.vibrate) navigator.vibrate(25);
});
let pullY: number | null = null;
envPaper.addEventListener('pointerdown', (e) => {
  if (envStage !== 1) return;
  pullY = e.clientY;
  envPaper.setPointerCapture(e.pointerId);
});
envPaper.addEventListener('pointermove', (e) => {
  if (pullY === null || envStage !== 1) return;
  const dy = Math.min(0, e.clientY - pullY);
  envPaper.style.setProperty('--pull', `${dy}px`);
  if (dy < -70) takeLetterOut();
});
envPaper.addEventListener('pointerup', (e) => {
  if (envStage !== 1) return;
  const dy = pullY === null ? 0 : e.clientY - pullY;
  pullY = null;
  if (dy < -20 || Math.abs(dy) < 6) takeLetterOut();
  else envPaper.style.setProperty('--pull', '0px');
});
envPaper.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') takeLetterOut(); });

async function takeLetterOut() {
  if (envStage !== 1) return;
  envStage = 2;
  letterOpen = true;
  envelope.classList.add('out');
  sfx(() => music.blip(700, 0.25, 'triangle', 0.15));
  await sleep(900);
  envelope.hidden = true;
  $('#env-sub').textContent = '';
  const letter = $('#letter');
  letter.hidden = false;
  letter.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const r = letter.getBoundingClientRect();
  fx.confetti(window.innerWidth / 2, Math.max(60, r.top), 90);
  await typeLetter();
}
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
  fx.show(6);
  await sleep(700);
  $('#fold').classList.add('show');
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

/* ---------- Portrait ---------- */
const portraitCanvas = $<HTMLCanvasElement>('#portrait');
const portrait = new Portrait(portraitCanvas, `${import.meta.env.BASE_URL}fawaz.png`);
// Real photo (optional): put it at public/fawaz-photo.jpg. Particles build him, then melt into the photo.
const photo = $<HTMLImageElement>('#photo');
let photoOk = false;
photo.onload = () => (photoOk = true);
photo.onerror = () => photo.remove();
photo.src = `${import.meta.env.BASE_URL}fawaz-photo.jpg`;
let firstBuild = true;
portrait.onAssembled = () => {
  const r = portraitCanvas.getBoundingClientRect();
  if (firstBuild) fx.confetti(r.left + r.width / 2, r.top + r.height * 0.3, 90);
  firstBuild = false;
  if (photoOk) setTimeout(() => {
    photo.classList.add('show');
    portraitCanvas.classList.add('faded');
  }, 900);
};
photo.addEventListener('click', (e) => {
  photo.classList.remove('show');
  portraitCanvas.classList.remove('faded');
  portrait.scatter();
  comic(e.clientX, e.clientY - 30, 'BOOM!');
  sfx(() => music.pop());
});
new IntersectionObserver(([en]) => { if (en.isIntersecting) void portrait.start(); }, { threshold: 0.3 }).observe(portraitCanvas);
portraitCanvas.addEventListener('click', (e) => {
  portrait.scatter();
  comic(e.clientX, e.clientY - 30, 'BOOM!');
  sfx(() => music.pop());
});

/* ---------- Shooting stars (title screen) ---------- */
const starWrap = $('#stars');
let heroVisible = true;
new IntersectionObserver(([en]) => (heroVisible = en.isIntersecting), { threshold: 0.2 }).observe($('.hero'));
function spawnStar() {
  if (started && heroVisible && document.visibilityState === 'visible') {
    const s = document.createElement('button');
    s.className = 'shooting';
    s.setAttribute('aria-label', 'Catch the shooting star');
    const fromLeft = Math.random() < 0.5;
    const y = 6 + Math.random() * 38;
    s.style.top = y + '%';
    s.style.setProperty('--dir', fromLeft ? '1' : '-1');
    s.style.left = fromLeft ? '-12%' : '112%';
    s.style.animationDuration = 2.4 + Math.random() * 1.4 + 's';
    s.innerHTML = '<span class="tail"></span><span class="head"></span>';
    s.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const r = s.getBoundingClientRect();
      const cx = r.left + r.width * (fromLeft ? 0.85 : 0.15);
      const cy = r.top + r.height / 2;
      fx.burst(cx, cy, '#ffe7a3', 90);
      fx.confetti(cx, cy, 30);
      wishPop(cx, cy);
      sfx(() => music.blip(1400, 0.3, 'sine', 0.3));
      s.remove();
    });
    s.addEventListener('animationend', () => s.remove());
    starWrap.appendChild(s);
  }
  setTimeout(spawnStar, 1800 + Math.random() * 2200);
}
function wishPop(x: number, y: number) {
  const el = document.createElement('div');
  el.className = 'wish-pop';
  el.textContent = 'Wish granted';
  el.style.left = Math.min(window.innerWidth - 90, Math.max(90, x)) + 'px';
  el.style.top = y + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1800);
}
setTimeout(spawnStar, 2500);

/* ---------- Paper plane ending ---------- */
const PLANE_SRC = `${import.meta.env.BASE_URL}plane.webp`;
const planePre = new Image();
planePre.src = PLANE_SRC;
const PLANE_SVG = `<img src="${PLANE_SRC}" width="130" alt="" />`;
$('#fold').addEventListener('click', async () => {
  const letter = $('#letter');
  const btn = $('#fold');
  btn.classList.remove('show');
  letter.scrollIntoView({ behavior: 'smooth', block: 'center' });
  await sleep(500);
  letter.classList.add('folding');
  sfx(() => music.blip(500, 0.25, 'triangle', 0.2));
  await sleep(1100);
  const r = letter.getBoundingClientRect();
  const sx = r.left + r.width / 2;
  const sy = r.top + r.height / 2;
  letter.hidden = true;
  letter.classList.remove('folding');
  const veil = document.createElement('div');
  veil.className = 'veil';
  document.body.appendChild(veil);
  requestAnimationFrame(() => veil.classList.add('on'));
  await flyPlane(sx, sy);
  fx.spell('FAWAZ', window.innerHeight * 0.42);
  sfx(() => music.boom());
  await sleep(600);
  fx.show(4);
  await sleep(3800);
  veil.classList.remove('on');
  setTimeout(() => veil.remove(), 900);
  const ls = $('#lantern-sec');
  ls.hidden = false;
  ls.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

function flyPlane(sx: number, sy: number) {
  return new Promise<void>((done) => {
    const p = document.createElement('div');
    p.className = 'plane';
    p.innerHTML = PLANE_SVG;
    document.body.appendChild(p);
    const w = window.innerWidth;
    const h = window.innerHeight;
    // cubic bezier: swoop down-left, loop up, exit top-right
    const P = [[sx, sy], [sx - w * 0.55, sy + h * 0.25], [sx + w * 0.1, -h * 0.15], [w + 120, -80]];
    const bez = (t: number, i: 0 | 1) => {
      const u = 1 - t;
      return u * u * u * P[0][i] + 3 * u * u * t * P[1][i] + 3 * u * t * t * P[2][i] + t * t * t * P[3][i];
    };
    const T = reducedMotion ? 400 : 3400;
    const t0 = performance.now();
    let last = [sx, sy];
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / T);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const x = bez(e, 0);
      const y = bez(e, 1);
      const ang = Math.atan2(y - last[1], x - last[0]);
      p.style.transform = `translate(${x - 65}px, ${y - 28}px) rotate(${ang}rad) scale(${0.6 + 0.6 * Math.min(1, k * 3)})`;
      if (k > 0.05) fx.trail(x, y);
      last = [x, y];
      if (k < 1) requestAnimationFrame(step);
      else { p.remove(); done(); }
    };
    sfx(() => music.blip(900, 0.5, 'sine', 0.15));
    requestAnimationFrame(step);
  });
}

/* ---------- Sky lantern ---------- */
const lantern = $('#lantern');
let dragY: number | null = null;
let released = false;
lantern.addEventListener('pointerdown', (e) => {
  if (released) return;
  dragY = e.clientY;
  lantern.setPointerCapture(e.pointerId);
});
lantern.addEventListener('pointermove', (e) => {
  if (dragY === null || released) return;
  const dy = Math.min(0, e.clientY - dragY);
  lantern.style.transform = `translateY(${dy}px)`;
  if (dy < -60) releaseLantern();
});
lantern.addEventListener('pointerup', (e) => {
  if (released) return;
  const dy = dragY === null ? 0 : e.clientY - dragY;
  dragY = null;
  if (dy < -25 || Math.abs(dy) < 6) releaseLantern(); // swipe up, or a simple tap
  else lantern.style.transform = '';
});
lantern.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') releaseLantern(); });

function releaseLantern() {
  if (released) return;
  released = true;
  dragY = null;
  lantern.style.transform = '';
  lantern.classList.add('fly');
  $('#swipe-hint').remove();
  $('#lantern-sub').textContent = 'There it goes…';
  sfx(() => music.blip(660, 0.6, 'sine', 0.2));
  // more lanterns rise across the whole screen
  const layer = document.createElement('div');
  layer.className = 'lantern-layer';
  document.body.appendChild(layer);
  const n = reducedMotion ? 6 : window.innerWidth < 600 ? 14 : 22;
  for (let i = 0; i < n; i++) {
    const l = document.createElement('div');
    l.className = 'mini-lantern';
    const size = 14 + Math.random() * 22;
    l.style.left = Math.random() * 100 + '%';
    l.style.width = size + 'px';
    l.style.height = size * 1.25 + 'px';
    l.style.animationDuration = 9 + Math.random() * 7 + 's';
    l.style.animationDelay = 0.8 + Math.random() * 5 + 's';
    l.style.opacity = String(0.55 + Math.random() * 0.45);
    layer.appendChild(l);
  }
  setTimeout(() => layer.remove(), 24000);
  setTimeout(() => {
    $('#lantern-done').classList.add('show');
    $('#end-btns').classList.add('show');
  }, 2600);
}

$('#reread').addEventListener('click', () => {
  const letter = $('#letter');
  letter.hidden = false;
  letter.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

/* ---------- Bounty: swipe to tear the wrapper ---------- */
const bounty = $('#bounty');
let bStart: number | null = null;
let bOpened = false;
bounty.addEventListener('pointerdown', (e) => {
  if (bOpened) return;
  bStart = e.clientX;
  bounty.setPointerCapture(e.pointerId);
});
bounty.addEventListener('pointermove', (e) => {
  if (bStart === null || bOpened) return;
  const dx = Math.abs(e.clientX - bStart);
  bounty.style.setProperty('--tear', String(Math.min(1, dx / 90)));
  if (dx > 90) openBounty();
});
bounty.addEventListener('pointerup', (e) => {
  if (bOpened) return;
  const dx = bStart === null ? 0 : Math.abs(e.clientX - bStart);
  bStart = null;
  if (dx > 35 || dx < 6) openBounty(); // a real swipe, or a simple tap
  else bounty.style.setProperty('--tear', '0');
});
bounty.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') openBounty(); });

function openBounty() {
  if (bOpened) return;
  bOpened = true;
  bStart = null;
  bounty.classList.add('opened');
  const r = bounty.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  fx.shreds(cx, cy, '#f7f4ee'); // coconut flakes
  fx.burst(cx, cy, '#ffe7c2', 40);
  sfx(() => music.pop());
  if (navigator.vibrate) navigator.vibrate(30);
  $('#bounty-sub').textContent = 'There you go.';
  setTimeout(() => $('#bounty-done').classList.add('show'), 700);
  setTimeout(() => $('#katkat-wrap').classList.add('show'), 1800);
}

const katkat = $('#katkat');
katkat.addEventListener('click', () => {
  katkat.classList.remove('bounce');
  void katkat.offsetWidth;
  katkat.classList.add('bounce');
  const r = katkat.getBoundingClientRect();
  fx.burst(r.left + r.width / 2, r.top + r.height / 2, '#ffd75e', 60);
  fx.confetti(r.left + r.width / 2, r.top + r.height / 2, 40);
  sfx(() => music.blip(880, 0.2, 'triangle', 0.25));
  if (navigator.vibrate) navigator.vibrate(20);
  $('#katkat-done').classList.add('show');
  nextFrom('.bounty-sec', 2600);
});
