// Calorie reference: a list of popular foods with photos, search and filter pills; a tap opens the food card
// (photo, kcal per 100 g and per portion, protein / fat / carbs). Nothing is logged or synced: only the
// «Нещодавно переглянуті» row remembers the last foods opened, on this device (localStorage).
// Self-contained like plates-screen.js and timer-screen.js (login.html loads it with one <script> tag).
// Values per 100 g are rounded averages from USDA FoodData Central (public domain); Ukrainian dishes
// (борщ, вареники, сирники) are worked out from a typical recipe and marked as approximate.
const CSS = `
#s-food, #s-food-item { background: linear-gradient(180deg, #28282b 0%, #1f1f22 40%, #18181a 72%, #121213 100%); }
.fd-nav { display: grid; grid-template-columns: 46px 1fr 46px; align-items: center; gap: 8px; position: relative; z-index: 3; }
.fd-nav h1 { margin: 0; text-align: center; font: 600 22px/1.1 var(--display); letter-spacing: -0.03em; color: var(--fg); white-space: nowrap; }
.fd-page { padding-top: 0; gap: 22px; }
.fd-page > * { flex: none; }
/* frosted header panel (same as Progress / Programs): back, title, search and pills stay pinned,
   the list scrolls under it and shows through blurred; its own air at the bottom */
.fd-hdr.panel-hdr { padding: 58px 16px 16px; gap: 14px; background: linear-gradient(180deg, rgba(255,255,255,.07) 0%, rgba(255,255,255,.03) 100%), rgba(34,34,37,.52); -webkit-backdrop-filter: blur(22px) saturate(160%); backdrop-filter: blur(22px) saturate(160%); }
@media (max-width: 500px) { .fd-hdr.panel-hdr { padding-top: calc(10px + var(--sat)); } }
.fd-hdr .lib-search { margin: 0; }
.fd-hdr .lib-chips { margin: 0 -16px; padding: 0 16px; }
.fd-hdr .back { background: #1f1f21; border: 1px solid rgba(255,255,255,.08); color: var(--fg); }
.fd-hdr .back svg { margin: 0; }
/* colour per nutrient: soft, low-saturation tints (same family as the Home tool icons) */
.fd-ic { --c: #d1d1d6; display: inline-grid; place-items: center; flex: none; color: var(--c); }
.fd-ic { font-size: 13px; line-height: 1; }
.fd-ic svg { width: 1em; height: 1em; display: block; stroke-width: 2; }
.fi-stats .fd-ic svg { stroke-width: 1.75; }
.fd-ic.k { --c: #E9B98F; } .fd-ic.p { --c: #E8A096; } .fd-ic.f { --c: #E3C67F; } .fd-ic.c { --c: #A6C0DF; } .fd-ic.fi { --c: #AFCB9E; }
/* photo with a tinted fallback (a plain tile with the food's first letter) while a photo is missing */
.fd-ph { position: relative; flex: none; overflow: hidden; background: linear-gradient(145deg, rgba(255,255,255,.14), rgba(255,255,255,.05)); border: 1px solid rgba(255,255,255,.08); display: grid; place-items: center; color: rgba(255,255,255,.5); font: 600 20px var(--display); }
.fd-ph img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
/* recently viewed: a sideways row of small tiles */
.fd-recent { display: flex; gap: 12px; overflow-x: auto; scrollbar-width: none; margin: 0 -16px; padding: 0 16px 2px; }
.fd-recent::-webkit-scrollbar { display: none; }
.fd-tile { flex: none; width: 104px; display: grid; gap: 7px; border: 0; background: none; padding: 0; color: var(--fg); text-align: left; cursor: pointer; font: inherit; }
.fd-tile .fd-ph { width: 104px; height: 104px; border-radius: 22px; }
.fd-tile b { font: 500 14px/1.25 var(--sys); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.fd-tile small { display: flex; align-items: center; gap: 4px; margin-top: -3px; color: var(--muted); font: 500 13px var(--sys); }
.fd-tile small .fd-ic { font-size: 12px; }
/* popular: frosted cards like the references (photo left, kcal, three nutrients with coloured icons) */
.fd-cards { display: grid; gap: 10px; }
.fd-card { display: flex; align-items: center; gap: 14px; padding: 10px 14px 10px 10px; border-radius: 24px; color: var(--fg); text-align: left; cursor: pointer; font: inherit; width: 100%; }
.fd-card .fd-ph { width: 78px; height: 78px; border-radius: 18px; }
.fd-card > span:not(.fd-ph) { flex: 1; min-width: 0; display: grid; gap: 6px; }
.fd-card b { font: 600 16px/1.2 var(--sys); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fd-kcal { display: flex; align-items: center; gap: 6px; font: 600 15px var(--sys); color: var(--fg); }
.fd-kcal .fd-ic { font-size: 14px; }
.fd-kcal small { color: var(--muted); font-weight: 500; font-size: 13px; }
.fd-mac { display: flex; gap: 12px; color: #d1d1d6; font: 500 13px var(--sys); font-variant-numeric: tabular-nums; }
.fd-mac > span { white-space: nowrap; display: inline-flex; align-items: center; gap: 4px; }
/* nutrients in a row: a coloured letter badge (Б / Ж / В) reads at once; icons alone did not (owner, 04.12.2026) */
.fd-mac .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.fd-mac > span { gap: 4px; }
.fd-mac .fd-ic { font-size: 12px; }
/* all foods / search results: hairline rows */
.fd-rows { list-style: none; margin: 0; padding: 0 14px; border-radius: 24px; }
.fd-row { display: flex; align-items: center; gap: 12px; width: 100%; padding: 10px 0; border: 0; border-top: 1px solid rgba(255,255,255,.07); background: none; color: var(--fg); text-align: left; cursor: pointer; font: inherit; }
.fd-rows li:first-child .fd-row { border-top: 0; }
.fd-row .fd-ph { width: 48px; height: 48px; border-radius: 14px; font-size: 16px; }
.fd-row > span:not(.fd-ph) { flex: 1; min-width: 0; display: grid; gap: 2px; }
.fd-row b { font: 500 15.5px/1.25 var(--sys); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fd-row small { color: var(--muted); font-size: 13px; }
.fd-row output { display: inline-flex; align-items: center; gap: 5px; color: var(--fg); font: 600 15px var(--sys); font-variant-numeric: tabular-nums; white-space: nowrap; }
.fd-row output .fd-ic { font-size: 13px; }
.fd-none { margin: 4px 4px 0; color: var(--muted); font-size: 15px; }
/* food card */
#s-food-item .day-hero { height: 360px; }
#s-food-item .day-hero img { object-position: 50% 50%; filter: brightness(.92) saturate(.95); }
#s-food-item .back { background: linear-gradient(180deg, rgba(255,255,255,.16), rgba(255,255,255,.06)); border: 1px solid rgba(255,255,255,.16); box-shadow: inset 0 1px 0 rgba(255,255,255,.18), 0 4px 16px rgba(0,0,0,.25); -webkit-backdrop-filter: blur(18px) saturate(150%); backdrop-filter: blur(18px) saturate(150%); }
.fi-page { padding-top: 0; gap: 20px; }
.fi-page > * { flex: none; }
.fi-head { display: grid; gap: 6px; margin-top: 178px; padding: 0 4px; }
.fi-head h2 { margin: 0; font: 600 30px/1.1 var(--display); letter-spacing: -0.03em; color: var(--fg); text-wrap: balance; }
.fi-head p { margin: 0; color: var(--muted); font-size: 15px; }
.fi-stats { display: grid; grid-template-columns: repeat(4, 1fr); padding: 16px 4px; border-radius: 24px; }
.fi-stats > div { display: grid; justify-items: center; gap: 6px; text-align: center; border-left: 1px solid rgba(255,255,255,.08); }
.fi-stats > div:first-child { border-left: 0; }
.fi-stats .fd-ic { width: 38px; height: 38px; font-size: 18px; border-radius: 50%; background: color-mix(in srgb, var(--c) 16%, transparent); }
.fi-stats b { font: 600 20px/1 var(--display); letter-spacing: -0.02em; color: var(--fg); font-variant-numeric: tabular-nums; }
.fi-stats small { color: var(--muted); font-size: 12.5px; }
.fi-seg.seg.wide.stats-seg { grid-template-columns: 1fr 1fr; }
.fi-seg.seg.wide.stats-seg button { font-variant-numeric: tabular-nums; white-space: nowrap; padding: 10px 6px; overflow: hidden; text-overflow: ellipsis; }
.fi-bar { display: flex; height: 10px; border-radius: 999px; overflow: hidden; gap: 3px; }
.fi-bar i { display: block; border-radius: 999px; min-width: 4px; }
.fi-legend { display: flex; justify-content: space-between; gap: 8px; color: #d1d1d6; font: 500 13px var(--sys); }
.fi-legend span { display: inline-flex; align-items: center; gap: 6px; }
.fi-legend i { width: 8px; height: 8px; border-radius: 50%; }
.fi-ratio { display: grid; gap: 12px; padding: 16px; border-radius: 24px; }
.fi-rows { list-style: none; margin: 0; padding: 2px 16px; border-radius: 24px; }
.fi-rows li { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 13px 0; border-top: 1px solid rgba(255,255,255,.07); font-size: 15px; }
.fi-rows li:first-child { border-top: 0; }
.fi-rows li > span { display: inline-flex; align-items: center; gap: 10px; color: #d1d1d6; }
.fi-rows li > span .fd-ic { font-size: 17px; }
.fi-rows output { color: var(--fg); font-weight: 500; font-variant-numeric: tabular-nums; text-align: right; }
.fi-note { margin: -6px 4px 0; color: var(--faint, #636366); font-size: 13px; hyphens: auto; text-wrap: pretty; }
`;
const I = {
  back: '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 17L12.237 15.2527C10.8311 13.8592 10.1281 13.1625 10.0199 12.3133C9.99337 12.1053 9.99337 11.8947 10.0199 11.6867C10.1281 10.8375 10.8311 10.1408 12.237 8.74731L14 7"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19.0001 18.0001L23 22M9.21779 4.06155C7.07833 4.40041 5.40038 6.07836 5.06152 8.21782M11 19C6.02944 19 2 14.9706 2 10C2 5.02944 6.02944 1 11 1C15.9706 1 20 5.02944 20 10C20 14.9706 15.9706 19 11 19Z"/></svg>',
  clear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5L19 19M5 19L19 5"/></svg>',
  // nutrient icons: Lucide (ISC licence) line icons, tinted per nutrient. Calm and readable without labels;
  // rejected by the owner (04.12.2026): own drawings (drumstick, wheat), letters Б / Ж / В, emoji (too playful)
  k: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>',
  p: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12.5" cy="8.5" r="2.5"/><path d="M12.5 2a6.5 6.5 0 0 0-6.22 4.6c-1.1 3.13-.78 3.9-3.18 6.08A3 3 0 0 0 5 18c4 0 8.4-1.8 11.4-4.3A6.5 6.5 0 0 0 12.5 2Z"/><path d="m18.5 6 2.19 4.5a6.48 6.48 0 0 1 .31 2 6.49 6.49 0 0 1-2.6 5.2C15.4 20.2 11 22 7 22a3 3 0 0 1-2.68-1.66L2.4 16.5"/></svg>',
  f: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13.3968C4 10.5296 6.90945 6.25038 9.21921 3.30499C10.4242 1.76833 11.0268 1 12 1C12.9732 1 13.5758 1.76833 14.7808 3.30499C17.0905 6.25038 20 10.5296 20 13.3968C20 18.1512 16.4183 22.0055 12 22.0055C7.58172 22.0055 4 18.1512 4 13.3968Z"/></svg>',
  c: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 22 16 8"/><path d="M3.47 12.53 5 11l1.53 1.53a3.5 3.5 0 0 1 0 4.94L5 19l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z"/><path d="M7.47 8.53 9 7l1.53 1.53a3.5 3.5 0 0 1 0 4.94L9 15l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z"/><path d="M11.47 4.53 13 3l1.53 1.53a3.5 3.5 0 0 1 0 4.94L13 11l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z"/><path d="M20 2h2v2a4 4 0 0 1-4 4h-2V6a4 4 0 0 1 4-4Z"/><path d="M11.47 17.47 13 19l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L5 19l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z"/><path d="M15.47 13.47 17 15l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L9 15l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z"/><path d="M19.47 9.47 21 11l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L13 11l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z"/></svg>',
  fi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>',
  portion: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>',
};
const ic = k => `<span class="fd-ic ${k}" aria-hidden="true">${I[k]}</span>`;
const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);

// cat: meat | dairy | grain | veg | fruit | nuts | dish | sweet. pop: shown under «Популярні».
// k / p / f / c / fi per 100 g; por: [grams, uk label, en label]; ap: approximate (dish from a typical recipe)
const FOODS = [
  { id: 'chicken-breast', cat: 'meat', pop: 1, uk: 'Куряча грудка', en: 'Chicken breast', duk: 'запечена, без шкіри', den: 'roasted, skinless', k: 165, p: 31, f: 3.6, c: 0, fi: 0, por: [150, 'порція', 'serving'] },
  { id: 'salmon', cat: 'meat', pop: 1, uk: 'Лосось', en: 'Salmon', duk: 'сирий', den: 'raw', k: 208, p: 20, f: 13, c: 0, fi: 0, por: [150, 'стейк', 'steak'] },
  { id: 'beef', cat: 'meat', uk: 'Яловичина', en: 'Beef', duk: 'пісна, приготована', den: 'lean, cooked', k: 217, p: 26, f: 12, c: 0, fi: 0, por: [150, 'порція', 'serving'] },
  { id: 'tuna', cat: 'meat', uk: 'Тунець консервований', en: 'Canned tuna', duk: 'у власному соку', den: 'in water', k: 116, p: 26, f: 1, c: 0, fi: 0, por: [120, 'банка', 'can'] },
  { id: 'turkey', cat: 'meat', uk: 'Індичка, філе', en: 'Turkey breast', duk: 'приготоване', den: 'cooked', k: 147, p: 30, f: 2, c: 0, fi: 0, por: [150, 'порція', 'serving'] },
  { id: 'egg', cat: 'dairy', pop: 1, uk: 'Яйце куряче', en: 'Egg', duk: 'варене', den: 'boiled', k: 155, p: 12.6, f: 10.6, c: 1.1, fi: 0, por: [55, '1 шт', '1 egg'] },
  { id: 'cottage-cheese', cat: 'dairy', pop: 1, uk: 'Сир кисломолочний 5%', en: 'Cottage cheese 5%', duk: '', den: '', k: 121, p: 17, f: 5, c: 1.8, fi: 0, por: [200, 'пачка', 'pack'] },
  { id: 'greek-yogurt', cat: 'dairy', uk: 'Грецький йогурт 2%', en: 'Greek yogurt 2%', duk: 'без цукру', den: 'plain', k: 73, p: 10, f: 2, c: 3.9, fi: 0, por: [150, 'стаканчик', 'cup'] },
  { id: 'milk', cat: 'dairy', uk: 'Молоко 2,5%', en: 'Milk 2.5%', duk: '', den: '', k: 52, p: 2.8, f: 2.5, c: 4.7, fi: 0, por: [250, 'склянка', 'glass'] },
  { id: 'oatmeal', cat: 'grain', pop: 1, uk: 'Вівсянка', en: 'Oats', duk: 'суха', den: 'dry', k: 379, p: 13, f: 6.5, c: 68, fi: 10, por: [50, 'порція', 'serving'] },
  { id: 'buckwheat', cat: 'grain', pop: 1, uk: 'Гречка', en: 'Buckwheat', duk: 'суха', den: 'dry', k: 343, p: 13, f: 3.4, c: 72, fi: 10, por: [70, 'порція', 'serving'] },
  { id: 'rice', cat: 'grain', uk: 'Рис білий', en: 'White rice', duk: 'варений', den: 'cooked', k: 130, p: 2.7, f: 0.3, c: 28, fi: 0.4, por: [200, 'тарілка', 'plate'] },
  { id: 'pasta', cat: 'grain', uk: 'Макарони', en: 'Pasta', duk: 'варені', den: 'cooked', k: 158, p: 5.8, f: 0.9, c: 31, fi: 1.8, por: [200, 'тарілка', 'plate'] },
  { id: 'bread', cat: 'grain', uk: 'Хліб цільнозерновий', en: 'Wholegrain bread', duk: '', den: '', k: 247, p: 13, f: 3.4, c: 41, fi: 7, por: [30, 'скибка', 'slice'] },
  { id: 'potato', cat: 'veg', uk: 'Картопля', en: 'Potato', duk: 'варена', den: 'boiled', k: 87, p: 1.9, f: 0.1, c: 20, fi: 1.8, por: [150, '1 шт', '1 potato'] },
  { id: 'broccoli', cat: 'veg', uk: 'Броколі', en: 'Broccoli', duk: '', den: '', k: 34, p: 2.8, f: 0.4, c: 7, fi: 2.6, por: [100, 'порція', 'serving'] },
  { id: 'tomato', cat: 'veg', uk: 'Помідор', en: 'Tomato', duk: '', den: '', k: 18, p: 0.9, f: 0.2, c: 3.9, fi: 1.2, por: [120, '1 шт', '1 tomato'] },
  { id: 'cucumber', cat: 'veg', uk: 'Огірок', en: 'Cucumber', duk: '', den: '', k: 15, p: 0.7, f: 0.1, c: 3.6, fi: 0.5, por: [120, '1 шт', '1 cucumber'] },
  { id: 'avocado', cat: 'fruit', pop: 1, uk: 'Авокадо', en: 'Avocado', duk: '', den: '', k: 160, p: 2, f: 14.7, c: 8.5, fi: 6.7, por: [70, 'половинка', 'half'] },
  { id: 'banana', cat: 'fruit', pop: 1, uk: 'Банан', en: 'Banana', duk: '', den: '', k: 89, p: 1.1, f: 0.3, c: 23, fi: 2.6, por: [120, '1 шт', '1 banana'] },
  { id: 'apple', cat: 'fruit', uk: 'Яблуко', en: 'Apple', duk: '', den: '', k: 52, p: 0.3, f: 0.2, c: 14, fi: 2.4, por: [180, '1 шт', '1 apple'] },
  { id: 'almonds', cat: 'nuts', uk: 'Мигдаль', en: 'Almonds', duk: '', den: '', k: 579, p: 21, f: 50, c: 22, fi: 12.5, por: [30, 'жменя', 'handful'] },
  { id: 'peanut-butter', cat: 'nuts', uk: 'Арахісова паста', en: 'Peanut butter', duk: '', den: '', k: 588, p: 25, f: 50, c: 20, fi: 6, por: [16, 'ложка', 'tablespoon'] },
  { id: 'borscht', cat: 'dish', pop: 1, ap: 1, uk: 'Борщ', en: 'Borscht', duk: 'з м\'ясом', den: 'with meat', k: 57, p: 3, f: 2.5, c: 5.5, fi: 1.5, por: [300, 'тарілка', 'bowl'] },
  { id: 'varenyky', cat: 'dish', ap: 1, uk: 'Вареники з картоплею', en: 'Potato varenyky', duk: '', den: '', k: 165, p: 4.5, f: 3.5, c: 28, fi: 1.5, por: [200, 'порція', 'serving'] },
  { id: 'syrnyky', cat: 'dish', ap: 1, uk: 'Сирники', en: 'Syrnyky', duk: 'смажені', den: 'pan-fried', k: 220, p: 13, f: 10, c: 19, fi: 0.3, por: [120, '2 шт', '2 pieces'] },
  { id: 'dark-chocolate', cat: 'sweet', uk: 'Чорний шоколад 70%', en: 'Dark chocolate 70%', duk: '', den: '', k: 598, p: 7.8, f: 43, c: 46, fi: 11, por: [20, '2 дольки', '2 squares'] },
  { id: 'honey', cat: 'sweet', uk: 'Мед', en: 'Honey', duk: '', den: '', k: 304, p: 0.3, f: 0, c: 82, fi: 0.2, por: [21, 'ложка', 'tablespoon'] },
];
const CATS = ['all', 'meat', 'dairy', 'grain', 'veg', 'fruit', 'nuts', 'dish', 'sweet'];
const TT = {
  uk: { title: 'Калорійність', back: 'Назад', search: 'Пошук продукту', clear: 'Очистити', recent: 'Нещодавно переглянуті', popular: 'Популярні', all: 'Усі продукти', found: 'Знайдено', nothing: 'Нічого не знайдено. Спробуйте іншу назву.',
    cats: { all: 'Усі', meat: 'М\'ясо й риба', dairy: 'Молочне та яйця', grain: 'Крупи й хліб', veg: 'Овочі', fruit: 'Фрукти', nuts: 'Горіхи', dish: 'Страви', sweet: 'Солодке' },
    kcal: 'ккал', g: 'г', per100: 'на 100 г', p: 'Білки', f: 'Жири', c: 'Вуглеводи', k: 'Калорії', fi: 'Клітковина', g100: '100 г', ratio: 'Звідки калорії', portion: 'Порція', foodsN: n => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'продукт' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'продукти' : 'продуктів'}`,
    note: 'Середні значення за базою USDA FoodData Central. У різних виробників цифри трохи відрізняються.', noteAp: 'Страву пораховано за типовим рецептом, тож цифри орієнтовні.' },
  en: { title: 'Calories', back: 'Back', search: 'Search food', clear: 'Clear', recent: 'Recently viewed', popular: 'Popular', all: 'All foods', found: 'Found', nothing: 'Nothing found. Try another name.',
    cats: { all: 'All', meat: 'Meat & fish', dairy: 'Dairy & eggs', grain: 'Grains & bread', veg: 'Vegetables', fruit: 'Fruit', nuts: 'Nuts', dish: 'Dishes', sweet: 'Sweets' },
    kcal: 'kcal', g: 'g', per100: 'per 100 g', p: 'Protein', f: 'Fat', c: 'Carbs', k: 'Calories', fi: 'Fibre', g100: '100 g', ratio: 'Where the calories come from', portion: 'Portion', foodsN: n => `${n} ${n === 1 ? 'food' : 'foods'}`,
    note: 'Average values from USDA FoodData Central. Brands differ a little.', noteAp: 'Worked out from a typical recipe, so the numbers are approximate.' },
};
const KEY = 'tl-food-recent';
const fd = { q: '', cat: 'all', cur: null, per: 'portion', recent: [] };
try { fd.recent = JSON.parse(localStorage.getItem(KEY) || '[]').filter(id => FOODS.some(x => x.id === id)); } catch {}
const T = () => TT[lang] || TT.uk, el = id => document.getElementById(id);
const nm = x => (lang === 'en' ? x.en : x.uk);
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const num = v => { const r = v >= 100 ? Math.round(v) : Math.round(v * 10) / 10; return lang === 'en' ? String(r) : String(r).replace('.', ','); };
// photo, or a tinted tile with the first letter until the photo file exists
const ph = x => `<span class="fd-ph" aria-hidden="true">${esc(nm(x)[0])}<img src="img/food/${x.id}.jpg" alt="" loading="lazy" decoding="async" onerror="this.remove()"></span>`;
const mac = x => `<span class="fd-mac">${['p', 'f', 'c'].map(k => `<span title="${T()[k]}">${ic(k)}<span class="sr">${T()[k]}</span>${num(x[k])} ${T().g}</span>`).join('')}</span>`;

function paintList() {
  const t = T();
  el('fd-title').textContent = t.title; el('back-food').setAttribute('aria-label', t.back);
  el('fd-q').placeholder = t.search; el('fd-clear').setAttribute('aria-label', t.clear); el('fd-clear').hidden = !fd.q;
  el('fd-chips').innerHTML = CATS.map(c => `<button type="button" class="chip" data-cat="${c}" aria-pressed="${fd.cat === c}">${t.cats[c]}</button>`).join('');
  const q = fd.q.trim().toLowerCase();
  const hits = FOODS.filter(x => (fd.cat === 'all' || x.cat === fd.cat) && (!q || x.uk.toLowerCase().includes(q) || x.en.toLowerCase().includes(q)));
  const row = x => `<li><button type="button" class="fd-row" data-food="${x.id}">${ph(x)}<span><b>${esc(nm(x))}</b><small>${t.cats[x.cat]}</small></span><output>${ic('k')}${x.k}</output></button></li>`;
  let html = '';
  if (!q && fd.cat === 'all') {
    if (fd.recent.length) html += `<section class="blk"><div class="blk-head"><h2>${t.recent}</h2></div><div class="fd-recent">${fd.recent.map(id => FOODS.find(x => x.id === id)).map(x => `<button type="button" class="fd-tile" data-food="${x.id}">${ph(x)}<b>${esc(nm(x))}</b><small>${ic('k')}${x.k} ${t.kcal}</small></button>`).join('')}</div></section>`;
    html += `<section class="blk"><div class="blk-head"><h2>${t.popular}</h2><span>${t.per100}</span></div><div class="fd-cards">${FOODS.filter(x => x.pop).map(x => `<button type="button" class="fd-card glass" data-food="${x.id}">${ph(x)}<span><b>${esc(nm(x))}</b><span class="fd-kcal">${ic('k')}${x.k} ${t.kcal}</span>${mac(x)}</span></button>`).join('')}</div></section>`;
    html += `<section class="blk"><div class="blk-head"><h2>${t.all}</h2><span>${t.foodsN(FOODS.length)}</span></div><ul class="fd-rows glass">${FOODS.map(row).join('')}</ul></section>`;
  } else {
    html += `<section class="blk"><div class="blk-head"><h2>${q ? t.found : t.cats[fd.cat]}</h2><span>${t.foodsN(hits.length)}</span></div>${hits.length ? `<ul class="fd-rows glass">${hits.map(row).join('')}</ul>` : `<p class="fd-none">${t.nothing}</p>`}</section>`;
  }
  el('fd-body').innerHTML = html;
  chipFade();
}
// pill row fades softly at the edge where more pills are hidden
function chipFade() { const r = el('fd-chips'); r.classList.toggle('fade-l', r.scrollLeft > 4); r.classList.toggle('fade-r', r.scrollLeft + r.clientWidth < r.scrollWidth - 4); }

function paintItem() {
  const t = T(), x = FOODS.find(f => f.id === fd.cur); if (!x) return;
  const [pg, puk, pen] = x.por, m = fd.per === 'portion' ? pg / 100 : 1;
  el('fi-img').src = `img/food/${x.id}.jpg`; el('fi-img').hidden = false;
  el('back-food-item').setAttribute('aria-label', t.back);
  const sub = lang === 'en' ? x.den : x.duk;
  el('fi-name').textContent = nm(x); el('fi-sub').textContent = sub ? sub[0].toUpperCase() + sub.slice(1) : t.cats[x.cat];
  const plabel = `${cap(lang === 'en' ? pen : puk)} · ${pg} ${t.g}`;
  el('fi-per').innerHTML = `<button type="button" role="radio" data-per="100" aria-checked="${fd.per !== 'portion'}">${t.g100}</button><button type="button" role="radio" data-per="portion" aria-checked="${fd.per === 'portion'}">${esc(plabel)}</button>`;
  const cell = (k, v, label) => `<div>${ic(k)}<b>${v}</b><small>${label}</small></div>`;
  el('fi-stats').innerHTML = cell('k', Math.round(x.k * m), t.kcal) + cell('p', num(x.p * m), `${t.p}, ${t.g}`) + cell('f', num(x.f * m), `${t.f}, ${t.g}`) + cell('c', num(x.c * m), `${t.c}, ${t.g}`);
  // share of calories: protein and carbs 4 kcal/g, fat 9 kcal/g
  const e = { p: x.p * 4, f: x.f * 9, c: x.c * 4 }, sum = e.p + e.f + e.c || 1, pct = k => Math.round(e[k] / sum * 100);
  const col = { p: '#E8A096', f: '#E3C67F', c: '#A6C0DF' };
  el('fi-ratio-t').textContent = t.ratio;
  el('fi-bar').innerHTML = ['p', 'f', 'c'].filter(k => e[k] > 0).map(k => `<i style="flex:${e[k]};background:${col[k]}"></i>`).join('');
  el('fi-legend').innerHTML = ['p', 'f', 'c'].map(k => `<span><i style="background:${col[k]}"></i>${t[k]} ${pct(k)}%</span>`).join('');
  el('fi-rows').innerHTML = `<li><span>${ic('portion')}${t.portion}</span><output>${esc(cap(lang === 'en' ? pen : puk))} ≈ ${pg} ${t.g} · ${Math.round(x.k * pg / 100)} ${t.kcal}</output></li>`
    + `<li><span>${ic('fi')}${t.fi}</span><output>${num(x.fi * m)} ${t.g}</output></li>`;
  el('fi-note').textContent = x.ap ? `${t.noteAp} ${t.note}` : t.note;
}

function openFood() { paintList(); el('fd-page').scrollTop = 0; show('food'); }
function openItem(id) {
  fd.cur = id; fd.per = 'portion';
  fd.recent = [id, ...fd.recent.filter(r => r !== id)].slice(0, 8);
  try { localStorage.setItem(KEY, JSON.stringify(fd.recent)); } catch {}
  paintItem(); el('fi-page').scrollTop = 0; show('food-item');
  setTimeout(paintList, 520); // the recent row updates behind the card, after the push
}

const HTML_LIST = `
  <div class="page fd-page" id="fd-page">
    <header class="panel-hdr fd-hdr">
      <div class="fd-nav"><button type="button" class="back" id="back-food">${I.back}</button><h1 id="fd-title"></h1><span></span></div>
      <label class="field lib-search">${I.search}<input id="fd-q" type="search" autocomplete="off" spellcheck="false"><button type="button" class="lib-clear" id="fd-clear" hidden>${I.clear}</button></label>
      <div class="lib-chips" id="fd-chips"></div>
    </header>
    <div id="fd-body" style="display:grid;gap:26px"></div>
  </div>`;
const HTML_ITEM = `
  <div class="day-hero" aria-hidden="true"><img id="fi-img" alt="" onerror="this.hidden=true"></div>
  <div class="top-nav fd-nav"><button type="button" class="back" id="back-food-item">${I.back}</button><span></span><span></span></div>
  <div class="page fi-page" id="fi-page">
    <div class="fi-head"><h2 id="fi-name"></h2><p id="fi-sub"></p></div>
    <div class="seg wide glass stats-seg fi-seg" role="radiogroup" id="fi-per"></div>
    <div class="fi-stats glass" id="fi-stats"></div>
    <div class="fi-ratio glass"><div class="blk-head" style="padding:0"><h2 id="fi-ratio-t" style="font-size:16px"></h2></div><div class="fi-bar" id="fi-bar"></div><div class="fi-legend" id="fi-legend"></div></div>
    <ul class="fi-rows glass" id="fi-rows"></ul>
    <p class="fi-note" id="fi-note" lang="uk"></p>
  </div>`;

// ---- wire into the app ----
document.head.insertAdjacentHTML('beforeend', `<style>${CSS}</style>`);
const s1 = document.createElement('section'); s1.className = 'screen off-right'; s1.id = 's-food'; s1.innerHTML = HTML_LIST;
const s2 = document.createElement('section'); s2.className = 'screen off-right'; s2.id = 's-food-item'; s2.innerHTML = HTML_ITEM;
document.getElementById('s-day').after(s1, s2);
ORDER.push('food', 'food-item');
el('back-food').onclick = () => show('home');
el('back-food-item').onclick = () => show('food');
el('fd-q').oninput = () => { fd.q = el('fd-q').value; paintList(); };
el('fd-clear').onclick = () => { fd.q = ''; el('fd-q').value = ''; paintList(); el('fd-q').focus(); };
el('fd-chips').onclick = e => { const b = e.target.closest('[data-cat]'); if (!b) return; fd.cat = fd.cat === b.dataset.cat && b.dataset.cat !== 'all' ? 'all' : b.dataset.cat; paintList(); };
el('fd-chips').onscroll = chipFade;
el('fd-body').onclick = e => { const b = e.target.closest('[data-food]'); if (b) openItem(b.dataset.food); };
el('fi-per').onclick = e => { const b = e.target.closest('[data-per]'); if (!b) return; fd.per = b.dataset.per; paintItem(); };
// Home → «Калорійність»
document.querySelectorAll('.tool[data-tool="food"]').forEach(b => b.onclick = openFood);
// repaint on language switch
const render0 = window.render; window.render = (...a) => { const r = render0(...a); if (curScreen === 'food') paintList(); if (curScreen === 'food-item') paintItem(); return r; };
// prototype panel: a «Калорії» button after «Таймер»
const nav = el('proto-nav'), after = nav?.querySelector('[data-tm-go]') || nav?.querySelector('[data-pl-go]');
if (after) {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Калорії'; b.dataset.fdGo = '1'; after.after(b);
  b.onclick = () => {
    const app = document.querySelector('.app'); closeSheet(); app.classList.add('instant'); setTimeout(() => app.classList.remove('instant'), 60);
    home.hasProgram = true; progs = []; activeId = null; prog = blankProg(); seedPrograms(); paintHome(); show('home'); openFood();
    nav.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); nav.classList.remove('open'); el('proto-menu')?.setAttribute('aria-expanded', 'false');
  };
}
window.openFood = openFood;
