// Мандаринопад: Арена — top-down survivor. 10-minute run, auto weapons, level-up cards, evolutions, elites, final boss, meta upgrades.
const x = OG.canvas("c");
const $ = id => document.getElementById(id);
const WORLD = 2600, CELL = 56;
let G = null, last = 0, HERO = HEROES[0];

// ---------- sprite cache (emoji -> offscreen canvas) ----------
const SPR = {};
function spr(e, s) {
  const k = e + "|" + s; let c = SPR[k];
  if (!c) { c = document.createElement("canvas"); const d = Math.ceil(s * 1.45); c.width = c.height = d * 2; const g = c.getContext("2d");
    g.scale(2, 2); g.font = s + "px serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(e, d / 2, d / 2 + s * .06); c._d = d; SPR[k] = c; }
  return c;
}
function dspr(e, px, py, s) { const c = spr(e, s); x.drawImage(c, px - c._d / 2, py - c._d / 2, c._d, c._d); }

// ---------- meta progress ----------
const META_KEY = "og_arena_meta_v1";
function meta() { try { return JSON.parse(localStorage.getItem(META_KEY)) || { gold: 0, p: {}, runs: 0, best: 0, wins: 0 }; } catch (e) { return { gold: 0, p: {}, runs: 0, best: 0, wins: 0 }; } }
function saveMeta(m) { try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch (e) {} }
const ml = id => meta().p[id] || 0;
const metaCost = (m, l) => Math.round(m.base * (1 + l * .9));

// ---------- run state ----------
function newRun() {
  const M = meta().p;
  G = { t: 0, en: [], pr: [], ep: [], gems: [], drops: [], fx: [], txt: [], fly: [], booms: [], beams: [], bolts: [], pud: [], obs: [], msg: [],
        kills: 0, gold: 0, bosses: 0, elites: 0, pend: 0, modal: false, paused: false, over: false, spawnAcc: 0, evI: 0, ult: 0, qcd: 0,
        rerolls: M.reroll || 0, revives: (M.rev || 0) + (HERO.pm.revive || 0), slowAll: 0, frzAll: 0, roflT: rnd(70, 100), shake: 0, storm: 0, flameT: 0, log: [], won: false,
        joy: null, keys: {}, aim: { x: 0, y: -1 } };
  G.H = { x: WORLD / 2, y: WORLD / 2, hp: 1, lvl: 1, xp: 0, inv: 0, b: {}, sh: 0, rew: 0 };
  G.W = [{ id: HERO.w, l: 1, evo: false, t: 0, dd: 0 }]; G.P = {};
  for (let i = 0; i < 46; i++) { let ox, oy; do { ox = rnd(80, WORLD - 80); oy = rnd(80, WORLD - 80); } while (Math.hypot(ox - WORLD / 2, oy - WORLD / 2) < 320);
    G.obs.push({ x: ox, y: oy, r: rnd(22, 38), e: pick(["🛢️", "📦", "🌲", "🪨", "🧪", "🗄️"]) }); }
  calc(); G.H.hp = S.maxHp;
}
let S = {};
function calc() {
  const P = G.P, m = HERO.pm, M = meta().p;
  const amt = l => (l >= 1 ? 1 : 0) + (l >= 4 ? 1 : 0);
  S = { dmg: 1.2 + .1 * (P.dmg || 0) + .05 * (M.pow || 0) + (m.dmg || 0), cd: Math.max(.4, 1 - .07 * (P.cd || 0) - (m.cd || 0)), area: 1 + .1 * (P.area || 0) + (m.area || 0),
        spd: HERO.spd * (1 + .08 * (P.spd || 0) + .04 * (M.spd || 0) + (m.spd || 0)), maxHp: Math.round(HERO.hp + 20 * (P.hp || 0) + 10 * (M.vit || 0) + (m.hp || 0)),
        regen: .3 + .2 * (P.hp || 0) + (m.regen || 0), magnet: 95 * (1 + .25 * (P.magnet || 0) + .1 * (M.mag || 0) + (m.magnet || 0)), crit: .05 * (P.luck || 0) + (m.crit || 0),
        xp: 1 + .1 * (P.xp || 0) + .05 * (M.xp || 0) + (m.xp || 0), dur: 1 + .12 * (P.dur || 0), amount: amt(P.amount || 0), armor: Math.min(.6, m.armor || 0),
        gold: 1 + .1 * (M.greed || 0) + (m.gold || 0), reflect: m.reflect || 0, lifesteal: m.lifesteal || 0, thorns: m.thorns || 0 };
  if (G.H) G.H.hp = Math.min(G.H.hp, S.maxHp);
}
const xpNeed = l => Math.round(5 + l * 3 + l * l * .16);
const wv = (w, k) => w.evo ? WD[w.id].E[k] : WD[w.id][k][w.l];

// ---------- helpers ----------
const cam = () => ({ x: G.H.x - OG.W() / 2, y: G.H.y - OG.H() / 2 });
function onScreen(o, pad = 40) { const c = cam(); return o.x > c.x - pad && o.x < c.x + OG.W() + pad && o.y > c.y - pad && o.y < c.y + OG.H() + pad; }
function float(t, px, py, col = "#fff", size = 16) { if (G.txt.length > 70) G.txt.shift(); G.txt.push({ t, x: px, y: py, col, size, a: 0 }); }
function burst(px, py, col, n = 8, sp = 200) { for (let i = 0; i < n && G.fx.length < 380; i++) { const a = rnd(0, TAU), v = rnd(.3, 1) * sp; G.fx.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: 0, col }); } }
function ring(px, py, r, col) { G.fx.push({ ring: 1, x: px, y: py, r, a: 0, col }); }
function banner(t, col = "#fff") { G.msg.push({ t, col, a: 0 }); if (G.msg.length > 3) G.msg.shift(); }
let grid = new Map();
function buildGrid() { grid = new Map(); for (const e of G.en) { if (e.dead) continue; const k = (e.x / CELL | 0) * 1000 + (e.y / CELL | 0); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(e); } }
function near(px, py, r) { const out = [], c0 = (px - r) / CELL | 0, c1 = (px + r) / CELL | 0, r0 = (py - r) / CELL | 0, r1 = (py + r) / CELL | 0;
  for (let cx = c0; cx <= c1; cx++) for (let cy = r0; cy <= r1; cy++) { const a = grid.get(cx * 1000 + cy); if (a) for (const e of a) if (!e.dead && Math.hypot(e.x - px, e.y - py) < r + e.r) out.push(e); } return out; }
function nearest(px, py, k = 1, maxR = 700) { return G.en.filter(e => !e.dead && Math.abs(e.x - px) < maxR && Math.abs(e.y - py) < maxR).sort((a, b) => Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py)).slice(0, k); }
const screenEn = () => G.en.filter(e => !e.dead && onScreen(e));

// ---------- damage ----------
function hurt(e, d, w, o = {}) {
  if (e.dead) return;
  let c = Math.random() < S.crit; d = d * S.dmg * (c ? 2 : 1);
  e.hp -= d; e.fl = .1; if (w) w.dd += d;
  if (S.lifesteal || G.H.b.bite > 0) heal(d * (S.lifesteal + (G.H.b.bite > 0 ? .15 : 0)), true);
  if (o.kb && !e.boss) { const a = Math.atan2(e.y - (o.fy ?? G.H.y), e.x - (o.fx ?? G.H.x)); e.kx = Math.cos(a) * o.kb; e.ky = Math.sin(a) * o.kb; }
  if (o.slow) { e.slowT = 2 * S.dur; } if (o.frz && !e.boss) e.frzT = Math.max(e.frzT || 0, o.frz * S.dur); if (o.stun && !e.boss) e.frzT = Math.max(e.frzT || 0, o.stun);
  if (Math.random() < .45 || c || d > 30) float(Math.round(d) + (c ? "!" : ""), e.x + rnd(-8, 8), e.y - e.r, c ? "#ffd740" : "#fff", c ? 17 : 13);
  if (e.hp <= 0) kill(e);
}
function kill(e) {
  e.dead = true; G.kills++; G.ult = Math.min(HERO.r.need, G.ult + (e.elite ? 10 : 1)); burst(e.x, e.y, e.elite ? "#ea80fc" : "#9ccc65", e.elite ? 30 : 6);
  if (e.xp) dropGem(e.x, e.y, e.xp);
  const r = Math.random();
  if (r < .012) G.drops.push({ x: e.x, y: e.y, k: "apple" }); else if (r < .016) G.drops.push({ x: e.x, y: e.y, k: "magnet" }); else if (r < .019) G.drops.push({ x: e.x, y: e.y, k: "bomb" });
  else if (r < .06) G.drops.push({ x: e.x, y: e.y, k: "coin" });
  if (e.split) for (let i = 0; i < 2; i++) spawnEnemy("mslime", e.x + rnd(-14, 14), e.y + rnd(-14, 14));
  if (e.elite) { G.elites++; G.drops.push({ x: e.x, y: e.y, k: "chest" }); banner("🎁 Алхімік упустив скриню!", "#ffd740"); }
  if (e.boss) { G.bosses++; victory(); }
}
function dropGem(px, py, v) {
  if (G.gems.length > 420) { const g = pick(G.gems); g.v += v; return; }
  G.gems.push({ x: px + rnd(-6, 6), y: py + rnd(-6, 6), v, mv: false });
}
function heal(n, silent) { const h = G.H, b = h.hp; h.hp = Math.min(S.maxHp, h.hp + n); if (!silent && h.hp - b >= 1) float("+" + Math.round(h.hp - b), h.x, h.y - 40, "#69f0ae", 15); }
function hurtHero(d, src) {
  const h = G.H, b = h.b;
  if (h.inv > 0 || b.fort > 0 || b.stamp > 0) { if (src && b.fort > 0 && !src.boss) hurt(src, 25, null, { kb: 320 }); return; }
  if (b.mirror > 0) { if (src) hurt(src, d * 3, null); float("🪞", h.x, h.y - 40, "#cfd8dc", 20); return; }
  if (b.moon > 0) { heal(d); return; }
  if (h.sh > 0) { h.sh--; float("🍪 блок", h.x, h.y - 40, "#ffcc80", 15); h.inv = .3; return; }
  d *= 1 - S.armor;
  if (src && S.reflect) hurt(src, d * S.reflect * 4, null);
  if (src && S.thorns) hurt(src, S.thorns, null);
  h.hp -= d; h.inv = .55; G.shake = 8; G.log.push({ t: G.t, d }); if (G.log.length > 60) G.log.shift(); OG.vibe(40);
  float("−" + Math.round(d), h.x, h.y - 36, "#ff5252", 18);
  if (h.hp <= 0) {
    if (b.eternal > 0) { h.hp = 1; return; }
    if (G.revives > 0) { G.revives--; h.hp = S.maxHp * .5; h.inv = 3; nova(h.x, h.y, 260, 60, { kb: 400 }); banner("🔁 Друге дихання!", "#69f0ae"); return; }
    gameOver();
  }
}
function nova(px, py, r, d, o = {}) { for (const e of near(px, py, r)) hurt(e, d, o.w || null, { ...o, fx: px, fy: py }); ring(px, py, r, o.col || "#fff"); }
function boom(px, py, r, d, delay = 0, w = null, col = "#ffab40") { G.booms.push({ x: px, y: py, r, d, t: delay, w, col }); }
function fly(e, px, py, vx, vy, o = {}) { G.fly.push({ e, x: px, y: py, vx, vy, t: o.t || 3, r: o.r || 40, d: o.d || 30, size: o.size || 34, orbit: o.orbit, a: o.a || 0, R: o.R || 100, ret: o.ret, hit: new Map() }); }
function vacuum() { for (const g of G.gems) g.mv = true; }
function dash(dist, dmg) {
  const h = G.H, a = G.aim, steps = 10; h.inv = Math.max(h.inv, .4);
  for (let i = 0; i < steps; i++) { h.x = clamp(h.x + a.x * dist / steps, 20, WORLD - 20); h.y = clamp(h.y + a.y * dist / steps, 20, WORLD - 20); burst(h.x, h.y, HERO.col, 2, 60); if (dmg) for (const e of near(h.x, h.y, 34)) hurt(e, dmg / 3, null); }
}

// ---------- hero Q / R ----------
const HQ = {
  orange: () => { vacuum(); nova(G.H.x, G.H.y, 200, 15, { kb: 260, col: "#ffb347" }); },
  deer: () => dash(170),
  snow: () => nova(G.H.x, G.H.y, 210, 10, { frz: 2.5, col: "#b3e5fc" }),
  santa: () => { G.H.sh = 3; G.H.b.shT = 8; },
  tornado: () => { G.H.b.mirror = 3 * S.dur; },
  sysadmin: () => { const t0 = G.t - 5; let s = 0; G.log = G.log.filter(l => { if (l.t >= t0) { s += l.d; return false; } return true; }); if (s) heal(s); else float("Нічого скасовувати 🤷", G.H.x, G.H.y - 50, "#80cbc4"); },
  cat: () => { if (Math.random() < .5) { G.H.inv = 2.5; banner("📦 Кіт у коробці. Живий. Мабуть", "#ce93d8"); } else { const a = rnd(0, TAU); G.H.x = clamp(G.H.x + Math.cos(a) * 260, 30, WORLD - 30); G.H.y = clamp(G.H.y + Math.sin(a) * 260, 30, WORLD - 30); G.gold += 10; banner("📦 Кота нема. Є +10 💰", "#ce93d8"); } },
  granny: () => { heal(S.maxHp * .3); nova(G.H.x, G.H.y, 160, 10, { kb: 220, col: "#f48fb1" }); },
  goose: () => { nova(G.H.x, G.H.y, 230, 12, { stun: 1.2, kb: 280, col: "#fff176" }); float("ГА-ГА-ГА!", G.H.x, G.H.y - 60, "#fff176", 20); },
  ninja: () => dash(190, 40),
  astro: () => { vacuum(); nova(G.H.x, G.H.y, 250, 8, { stun: 1.5, col: "#9fa8da" }); },
  vamp: () => { G.H.b.bite = 5 * S.dur; },
  jock: () => { G.H.inv = 2; G.H.b.root = 2; G.H.b.flex = 2; },
  tax: () => { for (const e of near(G.H.x, G.H.y, 230)) { if (!e.elite && !e.boss && e.hp < 60) { e.xp = 0; kill(e); G.gold += 1; float("📋💰", e.x, e.y, "#ffd740", 14); } else hurt(e, 20, null); } ring(G.H.x, G.H.y, 230, "#bcaaa4"); }
};
const HR = {
  orange: () => { for (let i = 0; i < 12; i++) boom(G.H.x + rnd(-260, 260), G.H.y + rnd(-320, 320), 95, 70, i * .08); },
  deer: () => { G.H.b.stamp = 5 * S.dur; },
  snow: () => { for (const e of screenEn()) { hurt(e, 40, null); if (!e.boss) e.frzT = 4 * S.dur; } G.frzAll = .4; },
  santa: () => { G.H.b.fort = 5 * S.dur; },
  tornado: () => { G.H.rew = G.H.hp; G.H.b.eternal = 7; for (let i = 0; i < 6; i++) fly("🌪️", 0, 0, 0, 0, { orbit: 1, a: i * TAU / 6, R: 120, t: 7, d: 30, r: 46, size: 46 }); },
  sysadmin: () => { let n = 0; for (const e of screenEn()) { if (e.elite || e.boss) hurt(e, e.max * .15 / S.dmg, null); else { kill(e); n++; } } banner(`💻 Видалено процесів: ${n}`, "#80cbc4"); },
  cat: () => { heal(S.maxHp); G.H.inv = 3; nova(G.H.x, G.H.y, 220, 50, { kb: 300, col: "#ce93d8" }); },
  granny: () => { for (let i = 0; i < 10; i++) { const a = i * TAU / 10; G.drops.push({ x: G.H.x + Math.cos(a) * 120, y: G.H.y + Math.sin(a) * 120, k: "apple" }); } G.slowAll = 6 * S.dur; },
  goose: () => { const c = cam(); for (let i = 0; i < 8; i++) fly("🦆", c.x - 60 - i * 40, c.y + 80 + (OG.H() - 160) * i / 7, 560, 0, { t: 3, d: 60, r: 50 }); },
  ninja: () => { for (const e of screenEn()) { hurt(e, 50, null); if (!e.boss) e.frzT = 4; } G.frzAll = .3; },
  astro: () => { const c = cam(); for (let i = 0; i < 14; i++) boom(c.x + rnd(30, OG.W() - 30), c.y + rnd(60, OG.H() - 60), 90, 80, .3 + i * .12, null, "#7986cb"); },
  vamp: () => { G.H.b.moon = 6 * S.dur; nova(G.H.x, G.H.y, 260, 40, { col: "#ef5350" }); },
  jock: () => { const a = G.aim; fly("🧺", G.H.x, G.H.y, a.x * 620, a.y * 620, { t: 2.2, d: 120, r: 70, size: 70, ret: 1 }); G.shake = 12; },
  tax: () => { for (const e of screenEn()) hurt(e, e.hp * (e.elite || e.boss ? .15 : .4) / S.dmg, null); banner("🧾 Все списано!", "#bcaaa4"); }
};
const QUOTES = { orange: "🎆 З Новим роком, POISON!", deer: "🦌 Різдвяна стампіда!", snow: "❄️ Зима близько. Дуже близько", santa: "🏰 Хо-хо-хо, не пройдете!", tornado: "🌪️ Все, що було — повернеться",
  sysadmin: "💻 Permission granted. На жаль", cat: "😼 Мінус одне життя. Але це не точно", granny: "🍽️ Ніхто не піде голодним!", goose: "🪶 Прилетіли родичі. Злі", ninja: "⚡ Помилка 404: вороги не знайдені",
  astro: "☄️ Хьюстон, у нас мандарини", vamp: "🌕 Бла-бла-бла!", jock: "🧺 Олімпійський рекорд з метання кошика", tax: "🧾 Ваші витрати не відповідають доходам" };
function castQ() { if (!G || G.modal || G.paused || G.over || G.qcd > 0) return; HQ[HERO.id](); G.qcd = HERO.q.cd * S.cd; burst(G.H.x, G.H.y, HERO.col, 14); hud(); }
function castR() { if (!G || G.modal || G.paused || G.over || G.ult < HERO.r.need) return; G.ult = 0; HR[HERO.id](); banner(QUOTES[HERO.id], "#fff59d"); OG.vibe(80); hud(); }

// ---------- spawning ----------
function spawnEnemy(type, px, py) {
  const d = ED[type], sc = 1 + G.t / 160 + (G.t > 420 ? (G.t - 420) / 120 : 0);
  const hp = Math.round(d.hp * (d.boss ? 1 + G.H.lvl * .03 : sc) * (d.elite ? 1 + G.t / 200 : 1));
  const e = { type, ...d, x: px, y: py, hp, max: hp, kx: 0, ky: 0, fl: 0, frzT: 0, slowT: 0, cd: rnd(1, 3), ph: 0, oh: 0 };
  G.en.push(e); return e;
}
function edgePos() { const c = cam(), a = rnd(0, TAU), R = Math.hypot(OG.W(), OG.H()) / 2 + 60; return [clamp(G.H.x + Math.cos(a) * R, 20, WORLD - 20), clamp(G.H.y + Math.sin(a) * R, 20, WORLD - 20)]; }
function director(dt) {
  while (G.evI < EVENTS.length && G.t >= EVENTS[G.evI][0]) { const [, k, msg] = EVENTS[G.evI++]; banner(msg, "#ff8a80"); event(k); }
  if (G.t >= RUN_T) return;
  let ph = TL[0]; for (const p of TL) if (G.t >= p[0]) ph = p;
  G.spawnAcc += dt * ph[1] * (1 + G.t / 900);
  const alive = G.en.length;
  while (G.spawnAcc >= 1) { G.spawnAcc--; if (alive > 280) continue; const [px, py] = edgePos(); spawnEnemy(pick(ph[2]), px, py); }
}
function event(k) {
  const h = G.H;
  if (k === "swarm") { const t = G.t > 500 ? "rat" : "bat"; const a0 = rnd(0, TAU); for (let i = 0; i < 26; i++) { const a = a0 + rnd(-.4, .4); spawnEnemy(t, clamp(h.x + Math.cos(a) * 560 + rnd(-40, 40), 20, WORLD - 20), clamp(h.y + Math.sin(a) * 560 + rnd(-40, 40), 20, WORLD - 20)); } }
  if (k === "ring") for (let i = 0; i < 22; i++) { const a = i * TAU / 22; spawnEnemy("snow", clamp(h.x + Math.cos(a) * 480, 20, WORLD - 20), clamp(h.y + Math.sin(a) * 480, 20, WORLD - 20)); }
  if (k === "elite" || k === "elite2") for (let i = 0; i < (k === "elite2" ? 2 : 1); i++) { const [px, py] = edgePos(); spawnEnemy("elite", px, py); }
  if (k === "storm") G.storm = 25;
  if (k === "boss") { for (const e of G.en) if (!e.elite) { e.dead = true; burst(e.x, e.y, "#9ccc65", 4); } const [px, py] = edgePos(); G.boss = spawnEnemy("boss", px, py); }
}
function rofl() {
  const [t, k] = pick(ROFL); banner(t, "#fff59d");
  if (k === "freeze") for (const e of screenEn()) if (!e.boss) e.frzT = 2.5;
  if (k === "ufo") { const s = screenEn().filter(e => !e.elite && !e.boss); for (let i = 0; i < Math.min(20, s.length); i++) { s[i].dead = true; burst(s[i].x, s[i].y, "#b2ff59", 6); } }
  if (k === "chest") { const a = rnd(0, TAU); G.drops.push({ x: G.H.x + Math.cos(a) * 160, y: G.H.y + Math.sin(a) * 160, k: "chest" }); }
  if (k === "push") nova(G.H.x, G.H.y, 400, 5, { kb: 420, col: "#fff59d" });
  if (k === "slow") G.slowAll = 5;
  if (k === "gold") G.gold += 30;
}

// ---------- weapons ----------
function shoot(e, px, py, tx, ty, sp, o) { const a = Math.atan2(ty - py, tx - px); G.pr.push({ e, x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1.6, hit: new Map(), ...o }); }
function fireWeapon(w, dt) {
  const h = G.H, id = w.id, A = S.area;
  if (id === "orbit") {
    const n = wv(w, "n") + S.amount, R = wv(w, "R") * A, sp = wv(w, "spd"); w.ang = (w.ang || 0) + sp * dt;
    w.pos = []; for (let i = 0; i < n; i++) { const a = w.ang + i * TAU / n, ox = h.x + Math.cos(a) * R, oy = h.y + Math.sin(a) * R; w.pos.push([ox, oy]);
      for (const e of near(ox, oy, 20 * A)) if (G.t >= (e["o" + id] || 0)) { e["o" + id] = G.t + .45; hurt(e, wv(w, "dmg"), w, { kb: 80, fx: h.x, fy: h.y }); }
      if (w.evo) for (const e of near(ox, oy, 120)) if (!e.boss) { e.x += (ox - e.x) * dt * 1.2; e.y += (oy - e.y) * dt * 1.2; } }
    return;
  }
  if ((w.t -= dt) > 0) return;
  w.t = wv(w, "cd") * (id === "aura" || id === "flame" ? 1 : S.cd);
  if (id === "blaster") { const n = wv(w, "n") + S.amount, ts = nearest(h.x, h.y, n); ts.forEach((t, i) => shoot("🍊", h.x, h.y, t.x, t.y, 560, { d: wv(w, "dmg"), pierce: wv(w, "pierce"), r: 10, w, size: 20, boom: w.evo ? 45 * A : 0 }));
    if (!ts.length) return; }
  if (id === "ice") { const n = wv(w, "n") + S.amount, ts = nearest(h.x, h.y, 6); for (let i = 0; i < n && ts.length; i++) { const t = pick(ts); shoot("❄️", h.x, h.y, t.x + rnd(-10, 10), t.y + rnd(-10, 10), 480, { d: wv(w, "dmg"), pierce: 1, r: 10, w, size: 20, slow: 1, frz: Math.random() < wv(w, "frz") ? 1 : 0 }); }
    if (w.evo) { w.nt = (w.nt || 0) - wv(w, "cd"); if (w.nt <= 0) { w.nt = 2.5; nova(h.x, h.y, 180 * A, 30, { frz: 2, col: "#b3e5fc", w }); } } }
  if (id === "flame") { const rg = wv(w, "range") * A, ang = wv(w, "ang"), a0 = Math.atan2(G.aim.y, G.aim.x); G.flameT = .2; G.flame = { rg, ang, a0 };
    for (const e of near(h.x, h.y, rg)) { let da = Math.abs(((Math.atan2(e.y - h.y, e.x - h.x) - a0) + Math.PI * 3) % TAU - Math.PI); if (da < ang) hurt(e, wv(w, "dmg"), w); } }
  if (id === "laser") { const t = nearest(h.x, h.y, 1)[0]; if (!t && !w.evo) return; w.rot = (w.rot || 0) + .5;
    const base = t ? Math.atan2(t.y - h.y, t.x - h.x) : w.rot, angs = w.evo ? [0, 1, 2, 3].map(k => w.rot + k * Math.PI / 2) : [base];
    for (const a of angs) { const len = 520, wd = wv(w, "wd") * A, ex = h.x + Math.cos(a) * len, ey = h.y + Math.sin(a) * len; G.beams.push({ x: h.x, y: h.y, ex, ey, wd, t: .25 });
      for (const e of G.en) { if (e.dead) continue; const px = e.x - h.x, py = e.y - h.y, pr = px * Math.cos(a) + py * Math.sin(a); if (pr < 0 || pr > len) continue;
        if (Math.abs(-px * Math.sin(a) + py * Math.cos(a)) < wd / 2 + e.r) hurt(e, wv(w, "dmg"), w); } } }
  if (id === "goose") { const n = wv(w, "n") + S.amount; for (let i = 0; i < n; i++) { const a = rnd(0, TAU); G.pr.push({ e: "🦆", x: h.x, y: h.y, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, life: 3, home: 1, d: wv(w, "dmg"), pierce: wv(w, "pierce"), r: 14, w, size: 26, hit: new Map() }); } }
  if (id === "firework") { const s = screenEn(), n = wv(w, "n") + S.amount; for (let i = 0; i < n && s.length; i++) { const t = pick(s); boom(t.x, t.y, wv(w, "r") * A, wv(w, "dmg"), .2 + i * .07, w, pick(["#ff4081", "#ffd740", "#40c4ff", "#69f0ae"])); } }
  if (id === "aura") { const r = wv(w, "r") * A, es = near(h.x, h.y, r); for (const e of es) hurt(e, wv(w, "dmg"), w); if (w.evo && es.length) heal(Math.min(4, es.length * .5), true); }
  if (id === "boom") { const n = wv(w, "n") + S.amount, a0 = Math.atan2(G.aim.y, G.aim.x); for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * (w.evo ? TAU / n : .35);
      G.pr.push({ e: "🧺", x: h.x, y: h.y, vx: Math.cos(a) * 440, vy: Math.sin(a) * 440, life: 3, ret: .55, d: wv(w, "dmg"), pierce: 999, r: 18 * A, w, size: 30, hit: new Map(), spin: 1, spiral: w.evo }); } }
  if (id === "bolt") { const s = nearest(h.x, h.y, 12, 520), n = wv(w, "n") + S.amount, ch = wv(w, "chain");
    for (let i = 0; i < n && s.length; i++) { let t = s.splice(Math.floor(Math.random() * s.length), 1)[0], px = h.x, py = h.y - 300, hitS = new Set();
      for (let c = 0; c <= ch && t; c++) { G.bolts.push({ x: px, y: py, ex: t.x, ey: t.y, t: .18 }); hurt(t, wv(w, "dmg") * (c ? .7 : 1), w); hitS.add(t); px = t.x; py = t.y;
        t = near(px, py, 160).filter(q => !hitS.has(q))[0]; } } }
}

// ---------- level up / cards ----------
function cards() {
  const out = [], W = G.W, P = G.P;
  for (const w of W) if (w.l === 5 && !w.evo && P[WD[w.id].pas]) out.push({ k: "evo", id: w.id, wgt: 99 });
  for (const w of W) if (!w.evo && w.l < 5) out.push({ k: "wup", id: w.id, wgt: 3 });
  if (W.length < 6) for (const id in WD) if (!W.find(w => w.id === id)) out.push({ k: "wnew", id, wgt: 1.4 });
  for (const id in P) if (P[id] < 5) out.push({ k: "pup", id, wgt: 2 });
  if (Object.keys(P).length < 6) for (const id in PD) if (!P[id]) out.push({ k: "pnew", id, wgt: 1.2 });
  const res = [];
  const ev = out.filter(o => o.k === "evo"); if (ev.length) res.push(ev[0]);
  const rest = out.filter(o => o.k !== "evo");
  while (res.length < 3 && rest.length) { let tot = rest.reduce((a, o) => a + o.wgt, 0), r = Math.random() * tot, i = 0; for (; i < rest.length; i++) if ((r -= rest[i].wgt) < 0) break; res.push(rest.splice(Math.min(i, rest.length - 1), 1)[0]); }
  while (res.length < 3) res.push(res.find(o => o.k === "heal") ? { k: "gold" } : { k: "heal" });
  return res;
}
function cardHtml(c, i) {
  let icon, name, lv, desc, tag;
  if (c.k === "evo") { const d = WD[c.id]; icon = d.icon; name = d.evo; lv = "★"; desc = d.edesc; tag = "ЕВОЛЮЦІЯ"; }
  else if (c.k === "wup" || c.k === "wnew") { const d = WD[c.id], w = G.W.find(q => q.id === c.id); icon = d.icon; name = d.name; lv = c.k === "wnew" ? 1 : w.l + 1; desc = c.k === "wnew" ? d.desc : wDesc(c.id, w.l + 1); tag = c.k === "wnew" ? "НОВА ЗБРОЯ" : "ЗБРОЯ"; }
  else if (c.k === "pup" || c.k === "pnew") { const d = PD[c.id]; icon = d.icon; name = d.name; lv = (G.P[c.id] || 0) + 1; desc = d.desc + (WDpas(c.id) ? ` · еволюціонує ${WDpas(c.id)}` : ""); tag = c.k === "pnew" ? "НОВЕ ВМІННЯ" : "ВМІННЯ"; }
  else if (c.k === "heal") { icon = "🍎"; name = "Яблуко"; lv = ""; desc = "Лікує 40 HP"; tag = "БОНУС"; }
  else { icon = "💰"; name = "Скарбничка"; lv = ""; desc = "+30 золота"; tag = "БОНУС"; }
  return `<button class="cardx k-${c.k}" data-c="${i}"><span class="ct">${tag}</span><span class="ci">${icon}</span><b>${name}</b>${lv !== "" ? `<i>${lv === "★" ? "★ EVO" : "РІВ " + lv}</i>` : ""}<small>${desc}</small></button>`;
}
const WDpas = pid => Object.values(WD).filter(d => d.pas === pid).map(d => d.icon).join(" ");
function wDesc(id, l) {
  const d = WD[id], parts = [];
  for (const k of ["dmg", "n", "cd", "r", "R", "pierce", "chain", "frz", "range"]) if (d[k] && d[k][l] !== d[k][l - 1]) {
    const nm = { dmg: "шкода", n: "кількість", cd: "перезарядка", r: "радіус", R: "радіус", pierce: "пробиття", chain: "ланцюг", frz: "заморозка", range: "дальність" }[k];
    parts.push(`${nm} ${k === "frz" ? Math.round(d[k][l - 1] * 100) + "→" + Math.round(d[k][l] * 100) + "%" : d[k][l - 1] + "→" + d[k][l]}`); }
  return parts.join(", ") + (l === 5 ? ` · на 5-му рівні + ${PD[d.pas].icon} = еволюція` : "");
}
function applyCard(c) {
  if (c.k === "evo") { const w = G.W.find(q => q.id === c.id); w.evo = true; banner(`★ ${WD[c.id].evo}!`, "#ffd740"); }
  if (c.k === "wup") G.W.find(q => q.id === c.id).l++;
  if (c.k === "wnew") G.W.push({ id: c.id, l: 1, evo: false, t: 0, dd: 0 });
  if (c.k === "pup" || c.k === "pnew") { G.P[c.id] = (G.P[c.id] || 0) + 1; const before = S.maxHp; calc(); if (S.maxHp > before) G.H.hp += S.maxHp - before; }
  if (c.k === "heal") heal(40);
  if (c.k === "gold") G.gold += 30;
  calc(); hud();
}
function openLevel() {
  G.modal = true; const cs = cards();
  const o = $("lv"); o.style.display = "flex";
  o.innerHTML = `<div class="lvp"><div class="lvh">// РІВЕНЬ ${G.H.lvl}<small>обери покращення</small></div><div class="cards">${cs.map(cardHtml).join("")}</div>
    <div class="lvb">${G.rerolls > 0 ? `<button class="mini" id="rr">🎲 Перекинути (${G.rerolls})</button>` : ""}<button class="mini" id="skp">Пропустити · +10 💰</button></div></div>`;
  o.querySelectorAll("[data-c]").forEach(b => b.onclick = e => { e.stopPropagation(); applyCard(cs[+b.dataset.c]); closeLevel(); });
  const rr = o.querySelector("#rr"); if (rr) rr.onclick = e => { e.stopPropagation(); G.rerolls--; openLevel(); };
  o.querySelector("#skp").onclick = e => { e.stopPropagation(); G.gold += 10; closeLevel(); };
}
function closeLevel() { $("lv").style.display = "none"; G.modal = false; G.pend--; if (G.pend > 0) setTimeout(openLevel, 120); }
function openChest() {
  G.modal = true; const n = Math.random() < .2 ? 3 : Math.random() < .5 ? 2 : 1, got = [];
  for (let i = 0; i < n; i++) { const c = cards().filter(q => q.k !== "heal" && q.k !== "gold"); const ch = c.find(q => q.k === "evo") || c.find(q => q.k === "wup" || q.k === "pup") || c[0]; if (!ch) break; applyCard(ch); got.push(ch); }
  const g = Math.round(rnd(20, 50) * S.gold); G.gold += g;
  const o = $("lv"); o.style.display = "flex";
  o.innerHTML = `<div class="lvp"><div class="lvh">// 🎁 СКРИНЯ<small>+${g} 💰</small></div><div class="cards">${got.map(cardHtml).join("") || "<p>Усе вже прокачано 💪</p>"}</div><button id="cok">Забрати</button></div>`;
  o.querySelectorAll(".cardx").forEach(b => b.disabled = true);
  o.querySelector("#cok").onclick = e => { e.stopPropagation(); o.style.display = "none"; G.modal = false; if (G.pend > 0) openLevel(); };
}

// ---------- step ----------
function step(dt) {
  for (const f of G.fx) { f.a += dt; if (!f.ring) { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= .92; f.vy *= .92; } }
  G.fx = G.fx.filter(f => f.a < (f.ring ? .35 : .5));
  for (const t of G.txt) { t.a += dt; t.y -= 40 * dt; } G.txt = G.txt.filter(t => t.a < .8);
  for (const m of G.msg) m.a += dt; G.msg = G.msg.filter(m => m.a < 3);
  if (G.modal || G.paused || G.over) return;
  const h = G.H, b = h.b; G.t += dt; G.shake = Math.max(0, G.shake - dt * 30);
  for (const k in b) if (b[k] > 0) { b[k] -= dt; if (b[k] <= 0) { b[k] = 0; if (k === "eternal" && h.hp < h.rew) { float("⏪ +" + Math.round(h.rew - h.hp), h.x, h.y - 50, "#cfd8dc", 22); h.hp = h.rew; } if (k === "flex") nova(h.x, h.y, 210, 45, { kb: 280, col: "#ffab91" }); if (k === "shT") h.sh = 0; } }
  h.inv = Math.max(0, h.inv - dt); G.qcd = Math.max(0, G.qcd - dt); G.slowAll = Math.max(0, G.slowAll - dt); G.frzAll = Math.max(0, G.frzAll - dt);
  heal(S.regen * dt, true);
  // movement
  let mx = 0, my = 0; const K = G.keys;
  if (K.a || K.arrowleft || K["ф"]) mx--; if (K.d || K.arrowright || K["в"]) mx++; if (K.w || K.arrowup || K["ц"]) my--; if (K.s || K.arrowdown || K["і"] || K["ы"]) my++;
  if (G.joy && (G.joy.dx || G.joy.dy)) { mx = G.joy.dx / 55; my = G.joy.dy / 55; }
  const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
  if (ml > .05) { G.aim = { x: mx / Math.max(ml, 1e-6) * Math.min(1, ml) / Math.min(1, ml), y: my / Math.max(ml, 1e-6) }; const al = Math.hypot(G.aim.x, G.aim.y); G.aim.x /= al; G.aim.y /= al; }
  const spd = S.spd * (b.stamp > 0 ? 1.8 : 1) * (b.root > 0 ? 0 : 1);
  h.x = clamp(h.x + mx * spd * dt, 18, WORLD - 18); h.y = clamp(h.y + my * spd * dt, 18, WORLD - 18);
  for (const o of G.obs) { const d = Math.hypot(h.x - o.x, h.y - o.y), m = o.r + 16; if (d < m && d > 0) { h.x = o.x + (h.x - o.x) / d * m; h.y = o.y + (h.y - o.y) / d * m; } }
  director(dt);
  if ((G.roflT -= dt) <= 0) { G.roflT = rnd(75, 110); rofl(); }
  if (G.storm > 0) { G.storm -= dt; if (Math.random() < dt * 1.6) G.pud.push({ x: h.x + rnd(-260, 260), y: h.y + rnd(-320, 320), r: rnd(40, 70), t: 6, warn: .8 }); }
  for (const p of G.pud) { p.t -= dt; p.warn -= dt; if (p.warn <= 0 && Math.hypot(h.x - p.x, h.y - p.y) < p.r && h.inv <= 0) hurtHero(6 + G.t / 120, null); }
  G.pud = G.pud.filter(p => p.t > 0);
  buildGrid();
  // weapons
  for (const w of G.W) fireWeapon(w, dt);
  // projectiles
  for (const p of G.pr) {
    p.life -= dt;
    if (p.home) { const t = nearest(p.x, p.y, 1, 400)[0]; if (t) { const a = Math.atan2(t.y - p.y, t.x - p.x), cur = Math.atan2(p.vy, p.vx); let da = ((a - cur) + Math.PI * 3) % TAU - Math.PI; const na = cur + clamp(da, -6 * dt, 6 * dt); p.vx = Math.cos(na) * 340; p.vy = Math.sin(na) * 340; } }
    if (p.ret !== undefined) { p.ret -= dt; if (p.ret <= 0) { const a = Math.atan2(h.y - p.y, h.x - p.x), sp = 520; p.vx += (Math.cos(a) * sp - p.vx) * Math.min(1, dt * 6); p.vy += (Math.sin(a) * sp - p.vy) * Math.min(1, dt * 6); if (Math.hypot(h.x - p.x, h.y - p.y) < 24) p.life = 0; }
      else if (p.spiral) { const a = Math.atan2(p.vy, p.vx) + dt * 3; const sp = Math.hypot(p.vx, p.vy); p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp; } }
    p.x += p.vx * dt; p.y += p.vy * dt;
    for (const e of near(p.x, p.y, p.r)) {
      if (p.pierce <= 0) break; const ht = p.hit.get(e); if (ht !== undefined && (p.ret === undefined || G.t - ht < .4)) continue;
      p.hit.set(e, G.t); hurt(e, p.d, p.w, { slow: p.slow, frz: p.frz, kb: 60, fx: p.x - p.vx, fy: p.y - p.vy }); p.pierce--;
      if (p.boom) { boom(p.x, p.y, p.boom, p.d * .5, 0, p.w); }
    }
    if (p.pierce <= 0) p.life = 0;
  }
  G.pr = G.pr.filter(p => p.life > 0 && p.x > -50 && p.y > -50 && p.x < WORLD + 50 && p.y < WORLD + 50);
  // hero fly objects (ults)
  for (const f of G.fly) {
    f.t -= dt;
    if (f.orbit) { f.a += dt * 3.5; f.x = h.x + Math.cos(f.a) * f.R; f.y = h.y + Math.sin(f.a) * f.R; }
    else { if (f.ret && f.t < 1.1) { const a = Math.atan2(h.y - f.y, h.x - f.x); f.vx = Math.cos(a) * 640; f.vy = Math.sin(a) * 640; } f.x += f.vx * dt; f.y += f.vy * dt; }
    for (const e of near(f.x, f.y, f.r)) { const ht = f.hit.get(e); if (ht !== undefined && G.t - ht < .5) continue; f.hit.set(e, G.t); hurt(e, f.d, null, { kb: 160, fx: f.x, fy: f.y }); }
  }
  G.fly = G.fly.filter(f => f.t > 0);
  for (const bm of G.booms) { bm.t -= dt; if (bm.t <= 0 && !bm.done) { bm.done = true; nova(bm.x, bm.y, bm.r, bm.d, { w: bm.w, col: bm.col }); burst(bm.x, bm.y, bm.col, 14, 260); } }
  G.booms = G.booms.filter(bm => !bm.done || bm.t > -.3);
  for (const bm of G.beams) bm.t -= dt; G.beams = G.beams.filter(bm => bm.t > 0);
  for (const bl of G.bolts) bl.t -= dt; G.bolts = G.bolts.filter(bl => bl.t > 0);
  G.flameT = Math.max(0, G.flameT - dt);
  // enemies
  const gslow = G.slowAll > 0 ? .5 : 1;
  for (const e of G.en) {
    if (e.dead) continue;
    e.fl = Math.max(0, e.fl - dt); e.slowT = Math.max(0, e.slowT - dt);
    if (e.kx || e.ky) { e.x += e.kx * dt; e.y += e.ky * dt; e.kx *= .86; e.ky *= .86; if (Math.abs(e.kx) + Math.abs(e.ky) < 8) e.kx = e.ky = 0; }
    if (e.frzT > 0) { e.frzT -= dt; continue; }
    const dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy) || 1;
    let sp = e.spd * (e.slowT > 0 ? .55 : 1) * gslow, vx = dx / d, vy = dy / d;
    if (e.ranged && d < 230) { vx = -vx * .6; vy = -vy * .6; }
    if (e.boss && e.ph > 0) { e.ph -= dt; sp = 380; vx = e.cx; vy = e.cy; }
    e.x += vx * sp * dt; e.y += vy * sp * dt;
    // ranged / elite / boss attacks
    if (e.ranged || e.elite || e.boss) { e.cd -= dt;
      if (e.cd <= 0) {
        if (e.ranged) { e.cd = rnd(2.6, 3.6); if (d < 520) G.ep.push({ x: e.x, y: e.y, vx: dx / d * 185, vy: dy / d * 185, d: 5 + G.t / 120, life: 3.2, e: "🧪" }); }
        if (e.elite) { e.cd = 2.6; const a0 = Math.atan2(dy, dx); for (let i = -2; i <= 2; i++) { const a = a0 + i * .22; G.ep.push({ x: e.x, y: e.y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, d: 8 + G.t / 100, life: 3.2, e: "🧪" }); } }
        if (e.boss) { const p2 = e.hp < e.max / 2; e.cd = p2 ? 2.4 : 3.4; e.atk = ((e.atk || 0) + 1) % 3;
          if (e.atk === 0) { const n = p2 ? 26 : 18; for (let i = 0; i < n; i++) { const a = i * TAU / n + rnd(0, .2); G.ep.push({ x: e.x, y: e.y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, d: 16, life: 4, e: "🧪" }); } }
          if (e.atk === 1) { for (let i = 0; i < (p2 ? 12 : 8); i++) spawnEnemy(pick(["cult", "slime", "rat"]), e.x + rnd(-60, 60), e.y + rnd(-60, 60)); banner("👹 «Мої учні, до мене!»", "#ea80fc"); }
          if (e.atk === 2) { e.ph = .9; e.cx = dx / d; e.cy = dy / d; banner("👹 Хімік таранить!", "#ff8a80"); } } } }
    if (d < e.r + 16) hurtHero(e.dmg * (1 + G.t / 300), e);
  }
  // separation + obstacles
  for (const a of grid.values()) for (let i = 0; i < a.length; i++) { const e = a[i];
    for (let j = i + 1; j < Math.min(a.length, i + 6); j++) { const q = a[j], dx = e.x - q.x, dy = e.y - q.y, d = Math.hypot(dx, dy) || .1, m = (e.r + q.r) * .8; if (d < m) { const f = (m - d) / d * .5; e.x += dx * f; e.y += dy * f; q.x -= dx * f; q.y -= dy * f; } } }
  for (const e of G.en) { if (e.dead || e.boss) continue; for (const o of G.obs) { const dx = e.x - o.x, dy = e.y - o.y; if (Math.abs(dx) > 60 || Math.abs(dy) > 60) continue; const d = Math.hypot(dx, dy) || .1, m = o.r + e.r * .7; if (d < m) { e.x = o.x + dx / d * m; e.y = o.y + dy / d * m; } }
    e.x = clamp(e.x, 10, WORLD - 10); e.y = clamp(e.y, 10, WORLD - 10); }
  G.en = G.en.filter(e => !e.dead && !(Math.hypot(e.x - h.x, e.y - h.y) > 1500 && !e.elite && !e.boss));
  // enemy projectiles
  for (const p of G.ep) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (Math.hypot(p.x - h.x, p.y - h.y) < 18) { p.life = 0; hurtHero(p.d, null); if (G.H.b.mirror > 0) { const t = nearest(h.x, h.y, 1)[0]; if (t) hurt(t, p.d * 3, null); } } }
  G.ep = G.ep.filter(p => p.life > 0);
  // gems + drops
  const mg = S.magnet;
  for (const g of G.gems) { const dx = h.x - g.x, dy = h.y - g.y, d = Math.hypot(dx, dy);
    if (g.mv || d < mg) { g.mv = true; const sp = 520 + (g.sp = (g.sp || 0) + dt * 600); g.x += dx / d * sp * dt; g.y += dy / d * sp * dt; }
    if (d < 20) { g.got = true; gainXP(g.v); } }
  G.gems = G.gems.filter(g => !g.got);
  for (const dr of G.drops) { const d = Math.hypot(h.x - dr.x, h.y - dr.y); if (d < mg * .6 && dr.k !== "chest") { dr.x += (h.x - dr.x) * dt * 6; dr.y += (h.y - dr.y) * dt * 6; }
    if (d < 26) { dr.got = true;
      if (dr.k === "apple") heal(30); if (dr.k === "magnet") { vacuum(); banner("🧲 Усі мандарини до мене!", "#80d8ff"); }
      if (dr.k === "bomb") { for (const e of screenEn()) if (!e.elite && !e.boss) kill(e); G.shake = 20; banner("💣 БАХ!", "#ff8a80"); }
      if (dr.k === "coin") { const g = Math.max(1, Math.round(rnd(1, 3) * S.gold)); G.gold += g; float("+" + g + "💰", h.x, h.y - 40, "#ffd740", 13); }
      if (dr.k === "chest") openChest(); } }
  G.drops = G.drops.filter(d => !d.got);
}
function gainXP(v) {
  const h = G.H; h.xp += v * S.xp;
  while (h.xp >= xpNeed(h.lvl)) { h.xp -= xpNeed(h.lvl); h.lvl++; G.pend++; burst(h.x, h.y, "#69f0ae", 20); }
  if (G.pend > 0 && !G.modal) openLevel();
}

// ---------- draw ----------
function draw() {
  const W = OG.W(), Hh = OG.H(), c = cam(), h = G.H;
  x.fillStyle = "#07101f"; x.fillRect(0, 0, W, Hh);
  x.save(); if (G.shake) x.translate(rnd(-1, 1) * G.shake, rnd(-1, 1) * G.shake);
  x.translate(-c.x, -c.y);
  // floor: tech grid
  const gs = 64, x0 = Math.floor(c.x / gs) * gs, y0 = Math.floor(c.y / gs) * gs;
  x.fillStyle = "#0b1a30"; x.fillRect(Math.max(0, c.x), Math.max(0, c.y), Math.min(WORLD, c.x + W) - Math.max(0, c.x), Math.min(WORLD, c.y + Hh) - Math.max(0, c.y));
  x.strokeStyle = "#00e5ff14"; x.lineWidth = 1; x.beginPath();
  for (let gx = x0; gx < c.x + W + gs; gx += gs) if (gx >= 0 && gx <= WORLD) { x.moveTo(gx, Math.max(0, c.y)); x.lineTo(gx, Math.min(WORLD, c.y + Hh)); }
  for (let gy = y0; gy < c.y + Hh + gs; gy += gs) if (gy >= 0 && gy <= WORLD) { x.moveTo(Math.max(0, c.x), gy); x.lineTo(Math.min(WORLD, c.x + W), gy); }
  x.stroke();
  x.fillStyle = "#00e5ff22"; for (let gx = x0; gx < c.x + W + gs; gx += gs * 4) for (let gy = y0; gy < c.y + Hh + gs; gy += gs * 4) if (gx >= 0 && gy >= 0) x.fillRect(gx - 2, gy - 2, 4, 4);
  x.strokeStyle = "#00e5ff"; x.lineWidth = 4; x.shadowColor = "#00e5ff"; x.shadowBlur = 16; x.strokeRect(0, 0, WORLD, WORLD); x.shadowBlur = 0;
  // puddles
  for (const p of G.pud) { if (!onScreen(p, 80)) continue; x.fillStyle = p.warn > 0 ? `rgba(156,204,101,${.15 + .15 * Math.sin(G.t * 20)})` : "rgba(118,255,3,.32)"; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill(); }
  // aura / flame
  for (const w of G.W) if (w.id === "aura") { const r = wv(w, "r") * S.area, gr = x.createRadialGradient(h.x, h.y, r * .3, h.x, h.y, r); gr.addColorStop(0, "#f48fb100"); gr.addColorStop(1, w.evo ? "#ffd74055" : "#f48fb144"); x.fillStyle = gr; x.beginPath(); x.arc(h.x, h.y, r, 0, TAU); x.fill(); }
  if (G.flameT > 0 && G.flame) { const f = G.flame; x.fillStyle = "rgba(255,112,67,.28)"; x.beginPath(); x.moveTo(h.x, h.y); x.arc(h.x, h.y, f.rg, f.a0 - f.ang, f.a0 + f.ang); x.closePath(); x.fill(); }
  // obstacles, gems, drops
  for (const o of G.obs) if (onScreen(o, 60)) { x.fillStyle = "#0006"; x.beginPath(); x.ellipse(o.x, o.y + o.r * .6, o.r, o.r * .35, 0, 0, TAU); x.fill(); dspr(o.e, o.x, o.y, o.r * 1.6); }
  for (const g of G.gems) if (onScreen(g, 20)) dspr(g.v >= 20 ? "💎" : g.v >= 5 ? "🍊" : "🟠", g.x, g.y, g.v >= 20 ? 20 : g.v >= 5 ? 16 : 10);
  for (const d of G.drops) if (onScreen(d, 30)) dspr({ apple: "🍎", magnet: "🧲", bomb: "💣", coin: "💰", chest: "🎁" }[d.k], d.x, d.y + Math.sin(G.t * 4 + d.x) * 3, d.k === "chest" ? 34 : 22);
  // enemies
  for (const e of G.en) { if (e.dead || !onScreen(e, 60)) continue;
    if (e.frzT > 0) { x.fillStyle = "#b3e5fc55"; x.beginPath(); x.arc(e.x, e.y, e.r + 4, 0, TAU); x.fill(); }
    if (e.elite || e.boss) { x.strokeStyle = e.boss ? "#ff1744" : "#ea80fc"; x.lineWidth = 3; x.beginPath(); x.arc(e.x, e.y, e.r + 6 + Math.sin(G.t * 6) * 2, 0, TAU); x.stroke(); }
    x.globalAlpha = e.fl > 0 ? .55 : 1; dspr(e.e, e.x, e.y, e.size); x.globalAlpha = 1;
    if (e.elite || (e.hp < e.max && e.max >= 30)) { const bw = e.r * 2; x.fillStyle = "#000a"; x.fillRect(e.x - bw / 2, e.y - e.r - 10, bw, 4); x.fillStyle = e.elite ? "#ea80fc" : "#ff5252"; x.fillRect(e.x - bw / 2, e.y - e.r - 10, bw * Math.max(0, e.hp / e.max), 4); } }
  // projectiles
  for (const p of G.pr) if (onScreen(p, 20)) { if (p.spin) { x.save(); x.translate(p.x, p.y); x.rotate(G.t * 12); dspr(p.e, 0, 0, p.size); x.restore(); } else dspr(p.e, p.x, p.y, p.size); }
  for (const p of G.ep) if (onScreen(p, 20)) dspr(p.e, p.x, p.y, 20);
  for (const w of G.W) if (w.id === "orbit" && w.pos) for (const [ox, oy] of w.pos) { x.save(); x.translate(ox, oy); x.rotate(G.t * 10); dspr("🌪️", 0, 0, w.evo ? 34 : 28); x.restore(); }
  for (const f of G.fly) { x.save(); x.translate(f.x, f.y); if (f.orbit || f.ret) x.rotate(G.t * 10); dspr(f.e, 0, 0, f.size); x.restore(); }
  for (const bm of G.beams) { x.strokeStyle = `rgba(224,255,255,${bm.t * 4})`; x.lineWidth = bm.wd; x.shadowColor = "#00e5ff"; x.shadowBlur = 20; x.beginPath(); x.moveTo(bm.x, bm.y); x.lineTo(bm.ex, bm.ey); x.stroke(); x.shadowBlur = 0; }
  for (const bl of G.bolts) { x.strokeStyle = `rgba(255,255,140,${bl.t * 5})`; x.lineWidth = 3; x.beginPath(); x.moveTo(bl.x, bl.y); for (let i = 1; i < 6; i++) x.lineTo(bl.x + (bl.ex - bl.x) * i / 6 + rnd(-12, 12), bl.y + (bl.ey - bl.y) * i / 6 + rnd(-12, 12)); x.lineTo(bl.ex, bl.ey); x.stroke(); }
  for (const bm of G.booms) if (!bm.done) { x.strokeStyle = bm.col + "88"; x.lineWidth = 2; x.setLineDash([5, 5]); x.beginPath(); x.arc(bm.x, bm.y, bm.r * (1 - bm.t), 0, TAU); x.stroke(); x.setLineDash([]); }
  // hero
  const b = h.b;
  if (b.mirror > 0 || b.moon > 0 || b.fort > 0 || b.eternal > 0) { x.strokeStyle = b.moon > 0 ? "#ef5350" : b.fort > 0 ? "#ffd740" : "#cfd8dc"; x.lineWidth = 3; x.beginPath(); x.arc(h.x, h.y, 30 + Math.sin(G.t * 8) * 3, 0, TAU); x.stroke(); }
  if (h.sh > 0) { x.strokeStyle = "#ffcc80"; x.lineWidth = 3; for (let i = 0; i < h.sh; i++) { x.beginPath(); x.arc(h.x, h.y, 34 + i * 5, 0, TAU); x.stroke(); } }
  x.fillStyle = "#0008"; x.beginPath(); x.ellipse(h.x, h.y + 16, 16, 6, 0, 0, TAU); x.fill();
  x.strokeStyle = HERO.col; x.lineWidth = 2; x.beginPath(); x.arc(h.x, h.y, 22, Math.atan2(G.aim.y, G.aim.x) - .4, Math.atan2(G.aim.y, G.aim.x) + .4); x.stroke();
  x.globalAlpha = h.inv > 0 && Math.floor(G.t * 20) % 2 ? .5 : 1; dspr(HERO.icon, h.x, h.y, 36); x.globalAlpha = 1;
  x.fillStyle = "#000a"; x.fillRect(h.x - 20, h.y + 22, 40, 5); x.fillStyle = "#ff5252"; x.fillRect(h.x - 20, h.y + 22, 40 * Math.max(0, h.hp / S.maxHp), 5);
  // fx
  for (const f of G.fx) { if (f.ring) { x.strokeStyle = f.col; x.globalAlpha = 1 - f.a / .35; x.lineWidth = 3; x.beginPath(); x.arc(f.x, f.y, f.r * (.4 + f.a / .35 * .6), 0, TAU); x.stroke(); } else { x.globalAlpha = 1 - f.a / .5; x.fillStyle = f.col; x.fillRect(f.x - 2, f.y - 2, 4, 4); } }
  x.globalAlpha = 1; x.textAlign = "center"; x.textBaseline = "middle";
  for (const t of G.txt) { x.globalAlpha = 1 - t.a / .8; x.font = `800 ${t.size}px ui-monospace,monospace`; x.fillStyle = "#000"; x.fillText(t.t, t.x + 1, t.y + 1); x.fillStyle = t.col; x.fillText(t.t, t.x, t.y); }
  x.globalAlpha = 1; x.restore();
  // boss bar
  if (G.boss && !G.boss.dead) { const bw = W - 40; x.fillStyle = "#000a"; x.fillRect(20, 96, bw, 12); x.fillStyle = "#ff1744"; x.fillRect(20, 96, bw * G.boss.hp / G.boss.max, 12); x.font = "800 11px ui-monospace,monospace"; x.fillStyle = "#fff"; x.textAlign = "center"; x.fillText("👹 ВЕЛИКИЙ ХІМІК", W / 2, 90); }
  // offscreen elite arrows
  for (const e of G.en) if ((e.elite || e.boss) && !e.dead && !onScreen(e, 0)) { const a = Math.atan2(e.y - h.y, e.x - h.x), r = Math.min(W, Hh) / 2 - 30; dspr(e.boss ? "🔺" : "🔻", W / 2 + Math.cos(a) * r, Hh / 2 + Math.sin(a) * r * 1.3, 18); }
  for (const d of G.drops) if (d.k === "chest" && !onScreen(d, 0)) { const a = Math.atan2(d.y - h.y, d.x - h.x), r = Math.min(W, Hh) / 2 - 40; dspr("🎁", W / 2 + Math.cos(a) * r, Hh / 2 + Math.sin(a) * r * 1.3, 18); }
  // minimap
  const mm = 84, mx0 = W - mm - 10, my0 = 108, sc = mm / WORLD;
  x.fillStyle = "#020a18cc"; x.fillRect(mx0, my0, mm, mm); x.strokeStyle = "#00e5ff66"; x.lineWidth = 1; x.strokeRect(mx0, my0, mm, mm);
  x.fillStyle = "#ff525299"; for (const e of G.en) if (!e.dead && !e.elite && !e.boss) x.fillRect(mx0 + e.x * sc, my0 + e.y * sc, 1.5, 1.5);
  x.fillStyle = "#ea80fc"; for (const e of G.en) if (e.elite || e.boss) x.fillRect(mx0 + e.x * sc - 2, my0 + e.y * sc - 2, 4, 4);
  x.fillStyle = "#ffd740"; for (const d of G.drops) if (d.k === "chest") x.fillRect(mx0 + d.x * sc - 2, my0 + d.y * sc - 2, 4, 4);
  x.fillStyle = "#18ffff"; x.fillRect(mx0 + h.x * sc - 2, my0 + h.y * sc - 2, 4, 4);
  x.strokeStyle = "#18ffff55"; x.strokeRect(mx0 + c.x * sc, my0 + c.y * sc, W * sc, Hh * sc);
  // banners
  G.msg.forEach((m, i) => { x.globalAlpha = Math.min(1, 3 - m.a); let fs = 17; x.font = `800 ${fs}px system-ui`; while (fs > 11 && x.measureText(m.t).width > W - 24) { fs--; x.font = `800 ${fs}px system-ui`; } x.textAlign = "center"; x.fillStyle = "#000c"; x.fillText(m.t, W / 2 + 1, Hh * .3 + i * 26 + 1); x.fillStyle = m.col; x.fillText(m.t, W / 2, Hh * .3 + i * 26); });
  x.globalAlpha = 1;
  // joystick
  if (G.joy) { x.strokeStyle = "#00e5ff66"; x.lineWidth = 2; x.beginPath(); x.arc(G.joy.ox, G.joy.oy, 55, 0, TAU); x.stroke(); x.fillStyle = "#00e5ff55"; x.beginPath(); x.arc(G.joy.ox + G.joy.dx, G.joy.oy + G.joy.dy, 22, 0, TAU); x.fill(); }
}

// ---------- HUD ----------
function fmt(t) { t = Math.max(0, Math.floor(t)); return String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0"); }
function hud() {
  if (!G) return; const h = G.H;
  $("h-time").textContent = G.t >= RUN_T ? "👹 БОС" : fmt(RUN_T - G.t);
  $("h-kills").textContent = "💀 " + G.kills; $("h-gold").textContent = "💰 " + G.gold; $("h-lvl").textContent = "LV " + h.lvl;
  $("b-xp").style.width = (100 * h.xp / xpNeed(h.lvl)) + "%"; $("b-hp").style.width = (100 * Math.max(0, h.hp) / S.maxHp) + "%"; $("t-hp").textContent = `${Math.ceil(Math.max(0, h.hp))}/${S.maxHp}`;
  $("inv").innerHTML = G.W.map(w => `<span class="sl ${w.evo ? "evo" : ""}">${WD[w.id].icon}<i>${w.evo ? "★" : w.l}</i></span>`).join("") + `<span class="sep"></span>` + Object.entries(G.P).map(([k, l]) => `<span class="sl ps">${PD[k].icon}<i>${l}</i></span>`).join("");
  const q = $("bq"), r = $("br");
  q.querySelector(".cdv").style.background = G.qcd > 0 ? `conic-gradient(#000b ${360 * G.qcd / (HERO.q.cd * S.cd)}deg, transparent 0)` : "none"; q.querySelector(".cdn").textContent = G.qcd > 0 ? Math.ceil(G.qcd) : "";
  const pr = G.ult / HERO.r.need; r.querySelector(".cdv").style.background = pr < 1 ? `conic-gradient(transparent ${360 * pr}deg, #000b 0)` : "none"; r.classList.toggle("ready", pr >= 1);
}

// ---------- flow ----------
function begin() { OG.hide(); newRun(); $("bq").querySelector(".ic").textContent = HERO.q.icon; $("br").querySelector(".ic").textContent = HERO.r.icon; $("ui").style.display = "block"; banner(`${HERO.icon} ${HERO.name}: виживи 10 хвилин`, "#18ffff"); hud(); }
function score() { return G.kills + Math.floor(Math.min(G.t, RUN_T)) * 2 + G.H.lvl * 25 + G.elites * 300 + (G.won ? 5000 : 0); }
function finish(title) {
  G.over = true; $("ui").style.display = "none"; $("lv").style.display = "none";
  const m = meta(), g = G.gold; m.gold += g; m.runs++; m.best = Math.max(m.best, score()); if (G.won) m.wins = (m.wins || 0) + 1; saveMeta(m);
  const rows = G.W.slice().sort((a, b) => b.dd - a.dd).map(w => `<tr><td>${WD[w.id].icon} ${w.evo ? WD[w.id].evo : WD[w.id].name}</td><td>${w.evo ? "★" : w.l}</td><td>${Math.round(w.dd)}</td></tr>`).join("");
  const extra = `<div class="sub">${HERO.icon} ${HERO.name} · ${fmt(G.t)} · рівень ${G.H.lvl} · 💀 ${G.kills} · еліта ${G.elites}</div>
    <table class="dmg"><tr><th>Зброя</th><th>Рів</th><th>Шкода</th></tr>${rows}</table><div class="sub">+${g} 💰 у Майстерню (усього ${m.gold})</div>`;
  setTimeout(() => { OG.gameOver("arena", title, score(), extra, showStart); const a = $("again"); if (a) a.textContent = "🏟 До меню арени"; }, 600);
}
function gameOver() { if (G.over) return; finish("💀 Арена перемогла"); }
function victory() { G.won = true; banner("🏆 ВЕЛИКОГО ХІМІКА ПЕРЕМОЖЕНО!", "#ffd740"); setTimeout(() => finish("🏆 Перемога!"), 1500); G.modal = true; }

function heroInfo(hh) {
  const w = WD[hh.w];
  return `<div class="hh"><span class="hbig">${hh.icon}</span><div><b>${hh.name}</b><small>❤️ ${hh.hp} · 🏃 ${hh.spd}</small><small class="pv">◆ ${hh.pas}</small></div></div>
  <div class="hsr"><span class="hsi">${w.icon}</span><div><b>${w.name}</b> <em class="mt mt-active">стартова зброя</em><small>${w.desc}</small></div></div>
  <div class="hsr"><span class="hsi">${hh.q.icon}</span><div><b>Q · ${hh.q.name}</b> <em class="mt mt-hold">${hh.q.cd} с</em><small>${hh.q.desc}</small></div></div>
  <div class="hsr"><span class="hsi">${hh.r.icon}</span><div><b>R · ${hh.r.name}</b> <em class="mt mt-mash">${hh.r.need} вбивств</em><small>${hh.r.desc}</small></div></div>`;
}
function showStart() {
  $("ui").style.display = "none"; G = null;
  let sel = localStorage.getItem("og_arena_hero") || "orange"; HERO = HEROES.find(q => q.id === sel) || HEROES[0];
  const m = meta();
  const o = OG.overlay(`<div class="card wide"><h1>🍊 Мандаринопад</h1><h3>АРЕНА</h3>
  <p class="tagline">🦾 Robot Xyu: «Землі POISON кишать їхніми бійцями. Протримайся <b>10 хвилин</b>, збирай 🍊 досвід, обирай покращення й еволюціонуй зброю. О 10:00 прийде <b>Великий Хімік</b>».</p>
  <div class="cph">// ОБЕРИ ГЕРОЯ</div><div class="heroes">${HEROES.map(hh => `<button class="hero ${hh.id === HERO.id ? "on" : ""}" data-hero="${hh.id}"><span class="hi">${hh.icon}</span><b>${hh.name.split(" ")[0]}</b></button>`).join("")}</div>
  <div id="hinfo" class="hinfo">${heroInfo(HERO)}</div>
  <button id="go">⚔️ В бій: ${HERO.icon} ${HERO.name}</button>
  <button id="shop" class="alt">🛠 Майстерня · ${m.gold} 💰</button>
  <a class="back" href="../catch/${location.search}">← Класичний Мандаринопад</a>
  <div class="hint">Рекорд: ${m.best} · забігів ${m.runs} · перемог ${m.wins || 0} · керування: тягни пальцем / WASD, Q і R — навички</div></div>`);
  o.querySelectorAll("[data-hero]").forEach(b => b.onclick = e => { e.stopPropagation(); HERO = HEROES.find(q => q.id === b.dataset.hero); localStorage.setItem("og_arena_hero", HERO.id);
    o.querySelectorAll("[data-hero]").forEach(q => q.classList.toggle("on", q === b)); o.querySelector("#hinfo").innerHTML = heroInfo(HERO); o.querySelector("#go").textContent = `⚔️ В бій: ${HERO.icon} ${HERO.name}`; });
  o.querySelector("#go").onclick = e => { e.stopPropagation(); begin(); };
  o.querySelector("#shop").onclick = e => { e.stopPropagation(); showMeta(); };
}
function showMeta() {
  const m = meta();
  const o = OG.overlay(`<div class="card wide"><h2>🛠 Майстерня Robotics Industrials</h2><div class="sub">💰 ${m.gold} · покращення діють у всіх забігах</div>
  ${META.map(p => { const l = m.p[p.id] || 0, c = metaCost(p, l); return `<div class="row"><span class="ri">${p.icon}</span><span class="rd"><b>${p.name}</b> <i>${"●".repeat(l)}${"○".repeat(p.max - l)}</i><small>${p.desc}</small></span>
    <button class="buy" data-m="${p.id}" ${l >= p.max || m.gold < c ? "disabled" : ""}>${l >= p.max ? "MAX" : c + " 💰"}</button></div>`; }).join("")}
  <button id="mb">⬅️ Назад</button></div>`);
  o.querySelectorAll("[data-m]").forEach(b => b.onclick = e => { e.stopPropagation(); const mm = meta(), p = META.find(q => q.id === b.dataset.m), l = mm.p[p.id] || 0, c = metaCost(p, l);
    if (l < p.max && mm.gold >= c) { mm.gold -= c; mm.p[p.id] = l + 1; saveMeta(mm); } showMeta(); });
  o.querySelector("#mb").onclick = e => { e.stopPropagation(); showStart(); };
}
function togglePause() {
  if (!G || G.over || G.modal) return; G.paused = !G.paused;
  if (G.paused) { const o = OG.overlay(`<div class="card"><h2>⏸ Пауза</h2><p>${fmt(G.t)} · рівень ${G.H.lvl} · 💀 ${G.kills}</p><button id="res">▶️ Продовжити</button><button id="quit" class="alt">🏳️ Здатися</button></div>`);
    o.querySelector("#res").onclick = e => { e.stopPropagation(); togglePause(); }; o.querySelector("#quit").onclick = e => { e.stopPropagation(); G.paused = false; OG.hide(); gameOver(); }; }
  else OG.hide();
}

// ---------- input ----------
const cv = $("c");
cv.addEventListener("pointerdown", e => { if (!G || G.over) return; if (!G.joy) G.joy = { id: e.pointerId, ox: e.clientX, oy: e.clientY, dx: 0, dy: 0 }; });
addEventListener("pointermove", e => { if (G && G.joy && e.pointerId === G.joy.id) { let dx = e.clientX - G.joy.ox, dy = e.clientY - G.joy.oy; const l = Math.hypot(dx, dy); if (l > 55) { G.joy.ox += dx - dx / l * 55; G.joy.oy += dy - dy / l * 55; dx = dx / l * 55; dy = dy / l * 55; } G.joy.dx = dx; G.joy.dy = dy; } });
["pointerup", "pointercancel"].forEach(ev => addEventListener(ev, e => { if (G && G.joy && e.pointerId === G.joy.id) G.joy = null; }));
$("bq").addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); castQ(); });
$("br").addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); castR(); });
$("hp-pause").addEventListener("pointerdown", e => { e.stopPropagation(); togglePause(); });
addEventListener("keydown", e => { if (!G) return; const k = e.key.toLowerCase(); G.keys[k] = true; if (k === "q" || k === "й" || k === " ") castQ(); if (k === "r" || k === "к" || k === "e" || k === "у") castR(); if (k === "escape" || k === "p") togglePause(); });
addEventListener("keyup", e => { if (G) G.keys[e.key.toLowerCase()] = false; });
document.addEventListener("visibilitychange", () => { if (document.hidden && G && !G.paused && !G.over && !G.modal) togglePause(); });
let hudT = 0;
function loop(t) { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (G) { step(dt); draw(); if ((hudT -= dt) <= 0) { hudT = .12; hud(); } } else { x.fillStyle = "#07101f"; x.fillRect(0, 0, OG.W(), OG.H()); } requestAnimationFrame(loop); }
showStart(); requestAnimationFrame(loop);
