// Plate calculator screen: photo on top, one end of the bar in 3D, target weight, bar and the plates the gym has.
// Self-contained: adds its own screen, styles and hooks to the app (login.html loads it with one <script> tag).
const CSS = `
#s-plates { background: linear-gradient(180deg, #28282b 0%, #202023 40%, #19191b 72%, #121213 100%); }
#s-plates .back { background: linear-gradient(180deg, rgba(255,255,255,.16), rgba(255,255,255,.06)); border: 1px solid rgba(255,255,255,.16); box-shadow: inset 0 1px 0 rgba(255,255,255,.18), 0 4px 16px rgba(0,0,0,.25); -webkit-backdrop-filter: blur(18px) saturate(150%); backdrop-filter: blur(18px) saturate(150%); }
#s-plates .day-hero { height: max(410px, calc(100% - 330px)); -webkit-mask-image: linear-gradient(180deg, #000 0%, #000 76%, transparent 100%); mask-image: linear-gradient(180deg, #000 0%, #000 76%, transparent 100%); }
#s-plates .day-hero::after { background: linear-gradient(180deg, rgba(12,12,14,.97) 0%, rgba(12,12,14,.82) 18%, rgba(12,12,14,.45) 34%, rgba(14,14,16,.12) 50%, rgba(18,18,20,.15) 75%, rgba(32,32,35,.6) 100%); }
#s-plates .day-hero img { object-position: 50% 100%; filter: brightness(.85) saturate(.6); }
.pl-nav { justify-content: flex-start; gap: 12px; position: relative; z-index: 3; }
.pl-title { position: absolute; left: 70px; right: 70px; bottom: 0; height: 46px; display: grid; place-items: center; pointer-events: none; margin: 0; font: 600 22px/1.1 var(--display); letter-spacing: -0.03em; color: var(--fg); white-space: nowrap; }
.pl-page { padding-top: 10px; gap: 20px; }
@media (max-width: 500px) { .pl-page { padding-top: calc(6px + var(--sat)); } }
/* the 3D stage takes the spare height, so the controls sit at the bottom, within thumb reach */
.pl-stage { position: relative; flex: 1 0 300px; margin: -2px -16px -40px; }
.pl-3d { position: absolute; inset: 0; }
.pl-3d canvas { display: block; width: 100%; height: 100%; touch-action: pan-y; }
.pl-total { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 4px; }
.pl-total > button { flex: none; width: 52px; height: 52px; border-radius: 50%; border: 1px solid rgba(255,255,255,.1); background: #1f1f21; color: var(--fg); display: grid; place-items: center; padding: 0; cursor: pointer; }
.pl-total > button svg { width: 20px; height: 20px; }
.pl-total > button:disabled { opacity: .35; cursor: default; }
.pl-num { display: flex; align-items: baseline; justify-content: center; gap: 6px; min-width: 0; cursor: text; }
.pl-num input {  min-width: 0; padding: 0; border: 0; outline: 0; background: transparent; color: var(--fg); text-align: center; font: 600 52px/1 var(--display); letter-spacing: -0.04em; font-variant-numeric: tabular-nums; }
.pl-num small { color: var(--muted); font: 500 18px var(--sys); }
.pl-sum { margin: -8px 4px 0; text-align: center; color: var(--muted); font-size: 14px; text-wrap: balance; }
.pl-sum.warn { color: #d1d1d6; }
.pl-side { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; min-height: 36px; }
.pl-side .chip b { font-weight: 600; color: var(--fg); }
.pl-blk { display: grid; gap: 12px; }
.pl-seg.seg.wide.stats-seg { grid-template-columns: repeat(var(--n), 1fr); }
.pl-seg.seg.wide.stats-seg button { padding: 10px 0; font-variant-numeric: tabular-nums; }
.pl-own { padding: 2px 16px; border-radius: 20px; }
.pl-own[hidden] { display: none; }
.pl-gym { display: flex; align-items: center; gap: 10px; width: 100%; padding: 16px 16px 16px 18px; border-radius: 20px; color: var(--fg); font: 500 16px var(--sys); text-align: left; cursor: pointer; }
.pl-gym span { flex: 1; }
.pl-gym output { color: var(--muted); font-size: 15px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.pl-gym svg { width: 16px; height: 16px; color: var(--muted); flex: none; }
#pl-sheet .lang-list { display: block; }
`;
const I = {
  back: '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 17L12.237 15.2527C10.8311 13.8592 10.1281 13.1625 10.0199 12.3133C9.99337 12.1053 9.99337 11.8947 10.0199 11.6867C10.1281 10.8375 10.8311 10.1408 12.237 8.74731L14 7"/></svg>',
  minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12H20"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 7L11.763 8.74731C13.1689 10.1408 13.8719 10.8375 13.9801 11.6867C14.0066 11.8947 14.0066 12.1053 13.9801 12.3133C13.8719 13.1625 13.1689 13.8592 11.763 15.2527L10 17"/></svg>',
  check: '<svg class="check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 7L14.6093 13.4688C12.4732 16.0322 11.4051 17.3139 10 17.3139C8.59488 17.3139 7.52681 16.0322 5.39067 13.4688L4 11.8"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12H20M12 20V4"/></svg>',
};
const HTML = `
  <div class="day-hero" aria-hidden="true"><img src="img/plates-gym.jpg" alt=""></div>
  <div class="top-nav pl-nav"><button type="button" class="back" id="back-plates">${I.back}</button><h1 class="pl-title" id="pl-title"></h1></div>
  <div class="page pl-page">
    <div class="pl-stage"><div class="pl-3d" id="pl-3d"></div></div>
    <div class="pl-total">
      <button type="button" id="pl-minus" aria-label="−">${I.minus}</button>
      <label class="pl-num"><input id="pl-w" inputmode="decimal" autocomplete="off"><small id="pl-kg"></small></label>
      <button type="button" id="pl-plus" aria-label="+">${I.plus}</button>
    </div>
    <p class="pl-sum" id="pl-sum" role="status"></p>
    <div class="pl-side" id="pl-side"></div>
    <section class="blk pl-blk">
      <div class="blk-head"><h2 id="pl-bar-t"></h2></div>
      <div class="seg wide glass stats-seg pl-seg" role="radiogroup" id="pl-bars" style="--n:4"></div>
      <div class="plan glass pl-own" id="pl-own" hidden><div class="step-row"><span id="pl-own-l"></span><div class="stepper"><button type="button" id="pl-own-m" aria-label="−">${I.minus}</button><input id="pl-own-v" inputmode="decimal" autocomplete="off"><button type="button" id="pl-own-p" aria-label="+">${I.plus}</button></div></div></div>
    </section>
    <button type="button" class="glass pl-gym" id="pl-gym"><span id="pl-gym-l"></span><output id="pl-gym-v"></output>${I.chev}</button>
  </div>`;
// gym plates picker: a bottom sheet with a check per plate (several can be on)
const SHEET = `
  <div class="sheet" id="pl-sheet" role="dialog" aria-modal="true" aria-labelledby="pl-sheet-t">
    <div class="grip"></div>
    <h3 id="pl-sheet-t"></h3>
    <div class="lang-list" id="pl-sheet-list"></div>
    <button type="button" class="btn secondary" id="pl-sheet-done"></button>
  </div>`;

const PLT = {
  uk: { title: 'Калькулятор дисків', cap: 'Один бік грифа', kg: 'кг', bar: 'Гриф', own: 'Свій', ownL: 'Вага грифа', set: 'Диски в залі', all: 'Усі', done: 'Готово', onlyBar: 'Лише гриф, без дисків', sum: b => `Гриф ${b} кг, на кожен бік:`, under: b => `Менше за гриф. Почніть від ${b} кг`, near: v => `Точно не складеться. Вийде ${v} кг`, noFit: 'Стільки не вміститься на гриф', none: 'Оберіть хоча б один диск', back: 'Назад' },
  en: { title: 'Plate calculator', cap: 'One side of the bar', kg: 'kg', bar: 'Bar', own: 'Custom', ownL: 'Bar weight', set: 'Plates at your gym', all: 'All', done: 'Done', onlyBar: 'Just the bar, no plates', sum: b => `Bar ${b} kg, on each side:`, under: b => `Less than the bar. Start from ${b} kg`, near: v => `Can't load it exactly. You'll get ${v} kg`, noFit: "That won't fit on the bar", none: 'Pick at least one plate', back: 'Back' },
};
const PLATES = [25, 20, 15, 10, 5, 2.5];
const pl = { w: 60, bar: 20, own: false, ownW: 15, set: new Set(PLATES), m: null, loading: null };
const T = () => PLT[lang] || PLT.uk, el = id => document.getElementById(id);
const fmtP = v => String(+(+v).toFixed(2)).replace('.', lang === 'uk' ? ',' : '.');
const barW = () => (pl.own ? pl.ownW : pl.bar);
const step = () => 2 * Math.min(...PLATES.filter(p => pl.set.has(p)));

// per side, heaviest first; any number of pairs of each plate
function solve() {
  const side = []; let rest = Math.round(((pl.w - barW()) / 2) * 1000) / 1000;
  PLATES.filter(p => pl.set.has(p)).forEach(p => { while (rest >= p - 1e-9) { side.push(p); rest = Math.round((rest - p) * 1000) / 1000; } });
  return { side, got: barW() + 2 * side.reduce((a, b) => a + b, 0), exact: rest < 1e-6 };
}

// the number field is as wide as the number, so «60 кг» sits centred between − and +
// sized in ch (digits are tabular, so one digit = 1ch): needs no layout, so it is right even while the screen
// is hidden (a measured span reads 0 there and the number got clipped) and before the web font loads
function fitNum() { const i = el('pl-w'); const v = i.value || '0'; const digits = v.replace(/[^0-9]/g, '').length, other = v.length - digits; i.style.width = `calc(${Math.max(digits, 1) * 1.1}ch + ${other * 0.4}em + 8px)`; }
document.fonts?.ready.then(() => el('pl-w') && fitNum());
function paint(animate = true) {
  const t = T(), bar = barW();
  el('pl-title').textContent = t.title; el('pl-kg').textContent = t.kg;
  el('pl-bar-t').textContent = t.bar; el('pl-own-l').textContent = t.ownL;
  el('pl-gym-l').textContent = t.set; const on = PLATES.filter(p => pl.set.has(p));
  // all plates (the default) → «Усі»; otherwise the first two and «+N» for the rest
  el('pl-gym-v').textContent = on.length === PLATES.length ? t.all : !on.length ? '—' : on.slice(0, 2).map(fmtP).join(' · ') + (on.length > 2 ? ` +${on.length - 2}` : '');
  el('pl-sheet-t').textContent = t.set; el('pl-sheet-done').textContent = t.done;
  el('pl-sheet-list').innerHTML = PLATES.map(p => `<button type="button" class="lang-opt" role="checkbox" data-pl="${p}" aria-checked="${pl.set.has(p)}"><span class="name">${fmtP(p)} ${t.kg}</span>${I.check}</button>`).join('');
  el('back-plates').setAttribute('aria-label', t.back);
  if (document.activeElement !== el('pl-w')) el('pl-w').value = fmtP(pl.w);
  fitNum();
  el('pl-minus').disabled = pl.w <= bar;
  el('pl-bars').innerHTML = [20, 15, 10].map(b => `<button type="button" role="radio" data-bar="${b}" aria-checked="${!pl.own && pl.bar === b}">${fmtP(b)} ${t.kg}</button>`).join('')
    + `<button type="button" role="radio" data-bar="own" aria-checked="${pl.own}">${t.own}</button>`;
  el('pl-own').hidden = !pl.own; if (document.activeElement !== el("pl-own-v")) el("pl-own-v").value = fmtP(pl.ownW); el('pl-own-m').disabled = pl.ownW <= 0;
  const { side, got, exact } = pl.set.size && pl.w >= bar ? solve() : { side: [], got: bar, exact: true };
  const fits = !pl.m || pl.m.fits(side);
  let msg, warn = true;
  if (!pl.set.size) msg = t.none;
  else if (pl.w < bar) msg = t.under(fmtP(bar));
  else if (!fits) msg = t.noFit;
  else if (!exact) msg = t.near(fmtP(got));
  else { warn = false; msg = side.length ? t.sum(fmtP(bar)) : t.onlyBar; }
  el('pl-sum').textContent = msg; el('pl-sum').classList.toggle('warn', warn);
  const groups = []; side.forEach(p => { const g = groups.find(x => x.p === p); if (g) g.n++; else groups.push({ p, n: 1 }); });
  el('pl-side').innerHTML = groups.map(g => `<span class="chip">${g.n > 1 ? `${g.n} × ` : ''}<b>${fmtP(g.p)}</b> ${t.kg}</span>`).join('');
  if (pl.m) pl.m.set(side, animate);
}

function openPlates() {
  paint(false); show('plates');
  // the plates slide on once the screen has pushed in
  if (pl.m) { pl.m.set([], false); setTimeout(() => paint(true), 420); }
  else if (!pl.loading) pl.loading = import('./plates3d.js?v=5').then(m => { pl.m = m.mountPlates(el('pl-3d')); setTimeout(() => paint(true), 300); });
}

// ---- wire into the app ----
document.head.insertAdjacentHTML('beforeend', `<style>${CSS}</style>`);
const sec = document.createElement('section'); sec.className = 'screen off-right'; sec.id = 's-plates'; sec.innerHTML = HTML;
document.getElementById('s-day').after(sec);
ORDER.push('plates');
el('back-plates').onclick = () => show('home');
el('pl-minus').onclick = () => { const st = step(), b = barW(); pl.w = Math.max(b, Math.round((Math.ceil((pl.w - b) / st - 1e-9) * st - st + b) * 100) / 100); paint(); };
el('pl-plus').onclick = () => { const st = step(), b = barW(); pl.w = Math.min(600, Math.round((Math.floor((Math.max(pl.w, b) - b) / st + 1e-9) * st + st + b) * 100) / 100); paint(); };
el('pl-w').onfocus = () => el('pl-w').select();
el('pl-w').oninput = fitNum;
el('pl-w').onchange = () => { const v = parseFloat(el('pl-w').value.replace(',', '.')); if (isFinite(v) && v >= 0) pl.w = Math.min(600, Math.round(v * 100) / 100); el('pl-w').blur(); paint(); };
el('pl-w').onkeydown = e => { if (e.key === 'Enter') el('pl-w').onchange(); };
el('pl-bars').onclick = e => { const b = e.target.closest('[data-bar]'); if (!b) return; if (b.dataset.bar === 'own') pl.own = true; else { pl.own = false; pl.bar = +b.dataset.bar; } paint(); };
document.querySelector('.app').insertAdjacentHTML('beforeend', SHEET);
const plSheet = el('pl-sheet'), scrim = document.getElementById('scrim');
const closePlSheet = () => { plSheet.classList.remove('open'); scrim.classList.remove('open'); };
el('pl-gym').onclick = () => { plSheet.classList.add('open'); scrim.classList.add('open'); };
el('pl-sheet-done').onclick = closePlSheet;
scrim.addEventListener('click', () => plSheet.classList.remove('open'));
el('pl-sheet-list').onclick = e => { const b = e.target.closest('[data-pl]'); if (!b) return; const p = +b.dataset.pl; pl.set.has(p) ? pl.set.delete(p) : pl.set.add(p); paint(); };
el('pl-own-m').onclick = () => { pl.ownW = Math.max(0, Math.round((pl.ownW - 2.5) * 10) / 10); paint(); };
el('pl-own-p').onclick = () => { pl.ownW = Math.min(40, Math.round((pl.ownW + 2.5) * 10) / 10); paint(); };
// own bar weight can be typed too: 0 to 40 kg, comma or dot
el("pl-own-v").onfocus = () => el("pl-own-v").select();
el("pl-own-v").onkeydown = e => { if (e.key === "Enter") el("pl-own-v").blur(); };
el("pl-own-v").onchange = () => { const v = parseFloat(el("pl-own-v").value.replace(",", ".")); if (isFinite(v) && v >= 0) pl.ownW = Math.min(40, Math.round(v * 10) / 10); el("pl-own-v").value = fmtP(pl.ownW); paint(); };
// Home → «Калькулятор дисків»
document.querySelectorAll('.tool[data-tool="plates"]').forEach(b => b.onclick = openPlates);
// repaint on language switch
const render0 = window.render; window.render = (...a) => { const r = render0(...a); if (curScreen === 'plates') paint(false); return r; };
// prototype panel: a «Диски» button next to «Прогрес»
const nav = el('proto-nav'), after = nav?.querySelector('[data-go="stats"]');
if (after) {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Диски'; b.dataset.plGo = '1'; after.after(b);
  b.onclick = () => {
    const app = document.querySelector('.app'); closeSheet(); app.classList.add('instant'); setTimeout(() => app.classList.remove('instant'), 60);
    home.hasProgram = true; progs = []; activeId = null; prog = blankProg(); seedPrograms(); paintHome(); show('home'); openPlates();
    nav.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); nav.classList.remove('open'); el('proto-menu')?.setAttribute('aria-expanded', 'false');
  };
}
window.openPlates = openPlates;
