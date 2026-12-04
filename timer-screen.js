// Rest timer screen: photo on top, a big 3D stopwatch (tap it to start / pause), the time under it, presets and one main button.
// Self-contained like plates-screen.js: adds its own screen, styles and hooks (login.html loads it with one <script> tag).
// Time is worked out from timestamps (end time), not by counting ticks, so it stays right after the screen locks.
const CSS = `
#s-timer { background: linear-gradient(180deg, #28282b 0%, #202023 40%, #19191b 72%, #121213 100%); }
#s-timer .back { background: linear-gradient(180deg, rgba(255,255,255,.16), rgba(255,255,255,.06)); border: 1px solid rgba(255,255,255,.16); box-shadow: inset 0 1px 0 rgba(255,255,255,.18), 0 4px 16px rgba(0,0,0,.25); -webkit-backdrop-filter: blur(18px) saturate(150%); backdrop-filter: blur(18px) saturate(150%); }
#s-timer .day-hero { height: max(410px, calc(100% - 300px)); -webkit-mask-image: linear-gradient(180deg, #000 0%, #000 70%, transparent 100%); mask-image: linear-gradient(180deg, #000 0%, #000 70%, transparent 100%); }
#s-timer .day-hero::after { background: linear-gradient(180deg, rgba(12,12,14,.97) 0%, rgba(12,12,14,.82) 18%, rgba(12,12,14,.6) 40%, rgba(18,18,20,.55) 75%, rgba(32,32,35,.7) 100%); }
#s-timer .day-hero img { object-position: 50% 40%; filter: brightness(.8) saturate(.6); }
.tm-page { padding-top: 6px; gap: 20px; }
/* the watch and the time sit up top; the spare height goes above the controls, which stay at the bottom within thumb reach */
.tm-stage { position: relative; flex: none; height: 390px; margin: -60px -16px 0; }
.tm-3d { position: absolute; inset: 0; }
.tm-3d canvas { display: block; width: 100%; height: 100%; }
.tm-read { display: grid; justify-items: center; gap: 6px; margin-top: -14px; }
.tm-time { font: 600 80px/1 var(--display); letter-spacing: -0.04em; font-variant-numeric: tabular-nums; color: var(--fg); text-shadow: 0 2px 18px rgba(0,0,0,.5); }
.tm-note { min-height: 18px; display: inline-flex; align-items: center; gap: 6px; color: var(--muted); font: 500 15px var(--sys); }
.tm-note svg { width: 14px; height: 14px; }
.tm-blk { display: grid; gap: 12px; margin-top: auto; }
.tm-seg.seg.wide.stats-seg { grid-template-columns: repeat(4, 1fr); }
.tm-seg.seg.wide.stats-seg button { padding: 10px 0; font-variant-numeric: tabular-nums; }
.tm-own { padding: 2px 16px; border-radius: 20px; }
.tm-own[hidden] { display: none; }
.tm-own output { min-width: 64px; }
.tm-own input { width: 64px; }
.tm-go { display: flex; gap: 12px; }
.tm-go .btn { flex: 1; }
.tm-reset { flex: none; width: 54px; height: 54px; border-radius: 50%; border: 1px solid rgba(255,255,255,.1); background: #1f1f21; color: var(--fg); display: grid; place-items: center; padding: 0; cursor: pointer; }
.tm-reset svg { width: 20px; height: 20px; }
.tm-reset[hidden] { display: none; }
`;
const I = {
  back: '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 17L12.237 15.2527C10.8311 13.8592 10.1281 13.1625 10.0199 12.3133C9.99337 12.1053 9.99337 11.8947 10.0199 11.6867C10.1281 10.8375 10.8311 10.1408 12.237 8.74731L14 7"/></svg>',
  minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12H20"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12H20M12 20V4"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21L9 3M15 21L15 3"/></svg>',
  reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C9.74835 2 7.67051 2.74418 5.99903 4C5.24217 4.56864 4.56864 5.24217 4 5.99903L3.87508 6.13636M3.2627 1L3.25384 2.98571C3.24677 4.56928 3.24324 5.36106 3.66238 5.90267C3.72702 5.98619 3.79815 6.06432 3.87508 6.13636M8.91955 6.65685L6.93384 6.66571H6.93383C5.35027 6.67278 4.55848 6.67631 4.01688 6.25717C3.9677 6.2191 3.92039 6.17879 3.87508 6.13636"/></svg>',
};
const HTML = `
  <div class="day-hero" aria-hidden="true"><img src="img/cov/general-2.jpg" alt=""></div>
  <div class="top-nav pl-nav"><button type="button" class="back" id="back-timer">${I.back}</button><h1 class="pl-title" id="tm-title"></h1></div>
  <div class="page tm-page">
    <div class="tm-stage"><div class="tm-3d" id="tm-3d"></div></div>
    <div class="tm-read" role="timer" aria-live="off"><span class="tm-time" id="tm-time"></span><span class="tm-note" id="tm-note" role="status"></span></div>
    <section class="blk tm-blk">
      <div class="seg wide glass stats-seg tm-seg" role="radiogroup" id="tm-pre"></div>
      <div class="plan glass tm-own" id="tm-own" hidden><div class="step-row"><span id="tm-own-l"></span><div class="stepper"><button type="button" id="tm-own-m" aria-label="−">${I.minus}</button><input id="tm-own-v" inputmode="decimal" autocomplete="off"><button type="button" id="tm-own-p" aria-label="+">${I.plus}</button></div></div></div>
    </section>
    <div class="tm-go"><button type="button" class="tm-reset" id="tm-reset" hidden>${I.reset}</button><button type="button" class="btn primary" id="tm-main"></button></div>
  </div>`;

const TT = {
  uk: { title: 'Таймер відпочинку', own: 'Свій', ownL: 'Свій час', start: 'Старт', pause: 'Пауза', resume: 'Продовжити', again: 'Ще раз', paused: 'На паузі', done: 'Час на підхід', reset: 'Скинути', back: 'Назад' },
  en: { title: 'Rest timer', own: 'Custom', ownL: 'Custom time', start: 'Start', pause: 'Pause', resume: 'Resume', again: 'Again', paused: 'Paused', done: 'Time for your set', reset: 'Reset', back: 'Back' },
};
const PRESETS = [60, 90, 120];
// st: idle | run | pause | done. run keeps the end time; pause keeps what was left
const KEY = 'tl-timer';
const tm = { dur: 90, own: false, ownDur: 150, st: 'idle', end: 0, left: 90, m: null, loading: null, raf: 0 };
try { Object.assign(tm, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
const save = () => { try { const { m, loading, raf, ...keep } = tm; localStorage.setItem(KEY, JSON.stringify(keep)); } catch {} };
const T = () => TT[lang] || TT.uk, el = id => document.getElementById(id);
const fmtT = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const dur = () => (tm.own ? tm.ownDur : tm.dur);
const leftNow = () => (tm.st === 'run' ? Math.max(0, (tm.end - Date.now()) / 1000) : tm.st === 'done' ? 0 : tm.left);

function paint(animate = false) {
  const t = T();
  el('tm-title').textContent = t.title; el('back-timer').setAttribute('aria-label', t.back);
  el('tm-own-l').textContent = t.ownL; el('tm-reset').setAttribute('aria-label', t.reset);
  el('tm-pre').innerHTML = PRESETS.map(s => `<button type="button" role="radio" data-s="${s}" aria-checked="${!tm.own && tm.dur === s}">${fmtT(s)}</button>`).join('')
    + `<button type="button" role="radio" data-s="own" aria-checked="${tm.own}">${t.own}</button>`;
  el('tm-own').hidden = !tm.own; if (document.activeElement !== el("tm-own-v")) el("tm-own-v").value = fmtT(tm.ownDur);
  el('tm-own-m').disabled = tm.ownDur <= 15; el('tm-own-p').disabled = tm.ownDur >= 600;
  el('tm-main').textContent = { idle: t.start, run: t.pause, pause: t.resume, done: t.again }[tm.st];
  el('tm-reset').hidden = tm.st === 'idle';
  el('tm-note').innerHTML = tm.st === 'pause' ? `${I.pause}${t.paused}` : tm.st === 'done' ? t.done : '';
  frame(animate);
}

// one frame: the number and the ring from the clock; keeps itself going while the timer runs
function frame(animate = false) {
  cancelAnimationFrame(tm.raf); tm.raf = 0;
  if (tm.st === 'run' && Date.now() >= tm.end) { finish(); return; }
  const left = leftNow();
  el('tm-time').textContent = fmtT(left);
  tm.m?.set(left / dur(), animate);
  if (tm.st === 'run' && curScreen === 'timer') tm.raf = requestAnimationFrame(() => frame());
}
// sound when the time is up: three short soft tones made in the page (no sound file). Safari only lets a page play
// sound after a tap, so the Start tap wakes the audio up. It plays while the app is open and the screen is on;
// with the screen locked or the app in the background iPhone keeps web apps silent, and the silent switch mutes it.
let actx = null;
function wakeAudio() {
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const s = actx.createBufferSource(); s.buffer = actx.createBuffer(1, 1, 22050); s.connect(actx.destination); s.start(0);
  } catch {}
}
function chime() {
  if (!actx) return;
  try {
    actx.resume?.();
    const t0 = actx.currentTime + 0.03;
    [[0, 880], [0.3, 880], [0.6, 1175]].forEach(([d, f]) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + d);
      g.gain.exponentialRampToValueAtTime(0.45, t0 + d + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + (d === 0.6 ? 0.5 : 0.22));
      o.connect(g).connect(actx.destination); o.start(t0 + d); o.stop(t0 + d + 0.55);
    });
  } catch {}
}
function finish() {
  clearTimeout(tm.to);
  const late = Date.now() - tm.end > 3000; // reopened long after the end: no sound out of the blue
  tm.st = 'done'; tm.left = 0; save();
  if (!late) { chime(); try { navigator.vibrate?.([200, 100, 200]); } catch {} }
  if (!late && curScreen !== 'timer') toast(T().done);
  paint();
}
// the end is caught even when another screen is open (the frame loop runs only on the timer screen)
function watchEnd() {
  clearTimeout(tm.to);
  if (tm.st === 'run') tm.to = setTimeout(() => { if (tm.st === 'run' && Date.now() >= tm.end - 50) finish(); else watchEnd(); }, Math.max(0, tm.end - Date.now()) + 30);
}
// on the way back (screen unlocked, app reopened) the clock decides what happened meanwhile
document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (curScreen === 'timer') frame(); else if (tm.st === 'run' && Date.now() >= tm.end) finish(); else watchEnd(); });

function toIdle(animate = true) { tm.st = 'idle'; tm.left = dur(); save(); paint(animate); }
function openTimer() {
  if (tm.st === 'run' && Date.now() >= tm.end) { tm.st = 'done'; tm.left = 0; save(); }
  paint(); show('timer');
  if (tm.m) { tm.m.set(1); setTimeout(() => frame(true), 420); }
  else if (!tm.loading) tm.loading = import('./timer3d.js?v=4').then(m => { tm.m = m.mountTimer(el('tm-3d'), main); setTimeout(() => frame(true), 300); });
}

// ---- wire into the app ----
document.head.insertAdjacentHTML('beforeend', `<style>${CSS}</style>`);
const sec = document.createElement('section'); sec.className = 'screen off-right'; sec.id = 's-timer'; sec.innerHTML = HTML;
document.getElementById('s-day').after(sec);
ORDER.push('timer');
el('back-timer').onclick = () => { cancelAnimationFrame(tm.raf); show('home'); };
// start / pause / resume / again: the button and a tap on the stopwatch do the same
function main() {
  if (tm.st === 'idle' || tm.st === 'pause') { tm.end = Date.now() + (tm.st === 'idle' ? dur() : tm.left) * 1000; tm.st = 'run'; }
  else if (tm.st === 'run') { tm.left = Math.max(0, (tm.end - Date.now()) / 1000); tm.st = 'pause'; }
  else { tm.left = dur(); tm.end = Date.now() + dur() * 1000; tm.st = 'run'; tm.m?.set(1, true); }
  wakeAudio(); watchEnd();
  save(); paint();
}
el('tm-main').onclick = () => { tm.m?.press(); main(); };
el('tm-reset').onclick = () => toIdle();
// a new time always starts over from full
el('tm-pre').onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; if (b.dataset.s === 'own') tm.own = true; else { tm.own = false; tm.dur = +b.dataset.s; } toIdle(); };
el('tm-own-m').onclick = () => { tm.ownDur = Math.max(15, tm.ownDur - 15); toIdle(); };
el('tm-own-p').onclick = () => { tm.ownDur = Math.min(600, tm.ownDur + 15); toIdle(); };
// own time can be typed too: «1:30», «1,30» or «1.30» is minutes and seconds; a bare number up to 10 is minutes, above that seconds
el("tm-own-v").onfocus = () => el("tm-own-v").select();
el("tm-own-v").onkeydown = e => { if (e.key === "Enter") el("tm-own-v").blur(); };
el("tm-own-v").onchange = () => {
  const s = el("tm-own-v").value.trim(), m = s.match(/^(\d{1,2})\s*[:.,]\s*(\d{1,2})$/), n = /^\d{1,3}$/.test(s) ? +s : NaN;
  const v = m ? +m[1] * 60 + (m[2].length === 1 ? +m[2] * 10 : +m[2]) : n <= 10 ? n * 60 : n;
  if (isFinite(v) && v > 0) tm.ownDur = Math.min(600, Math.max(15, Math.round(v / 5) * 5));
  el("tm-own-v").value = fmtT(tm.ownDur); toIdle();
};
// Home → «Таймер відпочинку»
document.querySelectorAll('.tool[data-tool="timer"]').forEach(b => b.onclick = openTimer);
// repaint on language switch
const render0 = window.render; window.render = (...a) => { const r = render0(...a); if (curScreen === 'timer') paint(); return r; };
// prototype panel: a «Таймер» button next to «Диски»
const nav = el('proto-nav'), after = nav?.querySelector('[data-pl-go]') || nav?.querySelector('[data-go="stats"]');
if (after) {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Таймер'; b.dataset.tmGo = '1'; after.after(b);
  b.onclick = () => {
    const app = document.querySelector('.app'); closeSheet(); app.classList.add('instant'); setTimeout(() => app.classList.remove('instant'), 60);
    home.hasProgram = true; progs = []; activeId = null; prog = blankProg(); seedPrograms(); paintHome(); show('home'); openTimer();
    nav.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); nav.classList.remove('open'); el('proto-menu')?.setAttribute('aria-expanded', 'false');
  };
}
window.openTimer = openTimer;
