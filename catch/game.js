// Мандаринопад: Legends — wave-based catcher with hero levels (1–30), Q/W/E/R skills, shop + random artifacts, buffs and anomalies.
const x = OG.canvas("c");
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const MAX_LVL = 30, INV = 6, SHOP_T = 15;
const xpNeed = l => Math.round(10 + 6 * l + .6 * l * l);
let S = null, H = null, D = {}, last = 0;
const snow = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.2, v: .02 + Math.random() * .05 }));

// ---------- heroes ----------
const HERO_KEY = "og_catch_hero";
function setHero(id) { HERO = HEROES[id] || HEROES.orange; SKILLS = HERO.skills; SPEAKERS.hero.por = HERO.icon; document.querySelectorAll("#scene .me").forEach(e => e.textContent = HERO.icon); try { localStorage.setItem(HERO_KEY, HERO.id); } catch (e) {} }
function savedHero() { try { return localStorage.getItem(HERO_KEY) || "orange"; } catch (e) { return "orange"; } }
const bw = () => D.width * (H.wideT > 0 ? H.wideMul : 1);
const inv = () => H.invT > 0;

// ---------- state ----------
function newRun() {
  S = { phase: "intro", wave: 0, waveT: 0, waveLen: 30, items: [], fx: [], txt: [], score: 0, gold: 0, spawnT: 0, combo: 0,
        buffs: {}, anom: null, anomT: 0, boss: null, shopT: 0, offers: [], rerolls: 0, tab: "shop", paused: false,
        stats: { caught: 0, dyn: 0, bosses: 0, anoms: 0 }, fly: [], clock: 0, roflT: 40, hole: null, wind: 0, sellArm: null, msg: [], chapter: 1, story: {}, en: [], bul: [], pud: [], enT: 0 };
  H = { x: OG.W() / 2, tx: OG.W() / 2, lvl: 1, xp: 0, sp: 1, stp: 0, pts: { spd: 0, width: 0, magnet: 0, armor: 0, luck: 0, vit: 0 },
        sk: { q: 0, w: 0, e: 0, r: 0 }, cd: { q: 0, w: 0, e: 0, r: 0 }, hp: 100, mana: 100, inv: [],
        shield: 0, shieldT: 0, vortexT: 0, vortexR: 0, slowT: 0, slowAmt: 0, x2T: 0, olivier: 0,
        wcd: { ice: 0, fire: 0 }, heat: 0, overheat: 0, firing: { ice: false, fire: false },
        t: {}, te: {}, tog: {}, hold: {}, mash: {}, mashT: {}, acc: {}, log: [], echo: 0,
        hero: HERO.id, invT: 0, cloneT: 0, autoT: 0, wideT: 0, wideMul: 1, magT: 0, fortT: 0, fortDmg: 0 };
  derive(); H.hp = D.maxHp; H.mana = D.maxMana;
}
function mods() {
  const m = {};
  for (const a of H.inv) for (const k in a.mods) m[k] = (m[k] || 0) + a.mods[k];
  return m;
}
function derive() {
  const m = mods(), p = H.pts, b = S.buffs, B = HERO.base;
  for (const s of SKILLS) { const l = H.sk[s.k]; if (l && s.pmods && (s.mode === "passive" || (s.mode === "toggle" && H.tog && H.tog[s.k]))) { const pm = s.pmods(l); for (const k in pm) m[k] = (m[k] || 0) + pm[k]; } }
  D = {
    spd: B.spd * Math.max(.4, 1 + .06 * p.spd + (m.spd || 0)) * (b.haste ? 1.5 : 1),
    width: Math.min(OG.W() * .45, B.width * (1 + .04 * p.width + (m.width || 0)) * (b.wide ? 1.5 : 1)),
    magnet: 12 * p.magnet + (m.magnet || 0),
    armorRed: clamp((p.armor + (m.armor || 0) + (B.armor || 0)) * .05, -.3, .7),
    luck: 3 * p.luck + (m.luck || 0) + (B.luck || 0),
    maxHp: Math.round(Math.max(30, B.hp + 10 * p.vit + (m.hp || 0))),
    maxMana: Math.round(B.mana + (m.mana || 0) + 2 * (H.lvl - 1)),
    regen: (m.regen || 0) + (b.hreg ? 3 : 0) + (B.regen || 0),
    mregen: Math.max(0, 2 + H.lvl * .1 + (m.mregen || 0)) + (b.mreg ? 4 : 0) + (B.mregen || 0), dodge: B.dodge || 0,
    cdr: clamp(m.cdr || 0, 0, .5), ultcdr: clamp(m.ultcdr || 0, 0, .5),
    xpMul: 1 + (m.xp || 0), goldMul: 1 + (m.gold || 0) + (B.gold || 0),
    sparkle: m.sparkle || 0, defuse: clamp(m.defuse || 0, 0, .8), olivier: m.olivier || 0, anomMul: 1 + (m.anom || 0), anomRed: clamp(m.anomRed || 0, 0, .9)
  };
  H.hp = Math.min(H.hp, D.maxHp); H.mana = Math.min(H.mana, D.maxMana);
}
const basketY = () => OG.H() - 132;

// ---------- floating text / fx ----------
function float(t, px, py, col = "#ffb347", size = 22) { S.txt.push({ t, x: px, y: py, col, size, a: 0 }); }
function burst(px, py, col, n = 10) { for (let i = 0; i < n; i++) S.fx.push({ x: px, y: py, vx: (Math.random() - .5) * 280, vy: -Math.random() * 280, a: 0, col }); }
function banner(t, col = "#fff") { S.msg.push({ t, col, a: 0 }); if (S.msg.length > 3) S.msg.shift(); }

// ---------- XP / levels ----------
function gainXP(n) {
  if (H.lvl >= MAX_LVL) return;
  H.xp += n * D.xpMul;
  while (H.lvl < MAX_LVL && H.xp >= xpNeed(H.lvl)) {
    H.xp -= xpNeed(H.lvl); H.lvl++; H.stp += 2;
    if (skillsMaxed()) H.stp += 1; else H.sp += 1;
    derive(); H.hp = Math.min(D.maxHp, H.hp + 15); H.mana = Math.min(D.maxMana, H.mana + 25);
    banner(`⬆️ Рівень ${H.lvl}!` + (H.lvl === MAX_LVL ? " МАКСИМУМ 👑" : ""), "#7CFC9A"); burst(H.x, basketY(), "#7CFC9A", 18); OG.vibe(30);
  }
  if (H.lvl >= MAX_LVL) H.xp = 0;
}
const sealed = k => S.chapter >= 2 && (k === "w" || k === "e");
const skillsMaxed = () => SKILLS.every(s => H.sk[s.k] >= s.max);
function canLearn(k) {
  const s = SKILLS.find(s => s.k === k), l = H.sk[k];
  if (H.sp <= 0 || l >= s.max || sealed(k)) return false;
  return s.ult ? H.lvl >= ULT_LVL[l] : H.lvl >= 2 * l + 1;
}
function learn(k) { if (!canLearn(k)) return; H.sk[k]++; H.sp--; banner(`✨ ${SKILLS.find(s => s.k === k).name} → рівень ${H.sk[k]}`, "#ffd84a"); renderSkills(); if (S.phase === "shop") renderShop(); }

// ---------- skills ----------
function cast(k) {
  if (S.phase !== "wave" || S.paused) return;
  const s = SKILLS.find(s => s.k === k), l = H.sk[k];
  if (sealed(k)) { banner("🔒 Ця навичка поки запечатана", "#ff8a80"); return; }
  if (!l) { if (canLearn(k)) learn(k); else banner("Навичку ще не вивчено", "#ff8a80"); return; }
  const mode = s.mode || "active";
  if (mode === "passive") { float("✨ пасивна — працює сама", H.x, basketY() - 70, "#b2ebf2", 15); return; }
  if (mode === "hold") return;
  if (mode === "toggle") {
    if (!H.tog[k] && H.mana < s.drain[l]) { banner("Не вистачає мани 💧", "#80d8ff"); return; }
    H.tog[k] = !H.tog[k]; derive(); banner(`${s.icon} ${s.name}: ${H.tog[k] ? "УВІМК" : "ВИМК"}`, H.tog[k] ? "#7CFC9A" : "#aaa"); hud(); return;
  }
  if (H.cd[k] > 0) return;
  if (mode === "mash") {
    if (s.tapCost) { if (H.mana < s.tapCost) { banner("Не вистачає мани 💧", "#80d8ff"); return; } H.mana -= s.tapCost; }
    H.mash[k] = (H.mash[k] || 0) + 1; H.mashT[k] = .7; s.tap && s.tap(l);
    if (H.mash[k] < s.need[l]) { hud(); return; }
    H.mash[k] = 0;
  }
  const cost = s.mana[l]; if (H.mana < cost) { banner("Не вистачає мани 💧", "#80d8ff"); return; }
  H.mana -= cost; H.cd[k] = s.cd[l] * (1 - D.cdr) * (s.ult ? 1 - D.ultcdr : 1);
  const by = basketY(), T = s.type;
  if (s.on) s.on(l);
  if (s.quote) banner(pickOne(s.quote), "#fff59d");
  if (T === "vortex") { H.vortexT = s.dur[l]; H.vortexR = s.rad[l]; burst(H.x, by, "#ffb347", 16); }
  if (T === "shield") { H.shield = s.blocks[l]; H.shieldT = s.dur[l]; burst(H.x, by, "#80d8ff", 16); }
  if (T === "slow") { H.slowT = s.dur[l]; H.slowAmt = s.amt[l]; banner("⏳ Час сповільнився", "#b3e5fc"); }
  if (T === "dash") {
    const t = S.items.filter(o => !o.bad && !o.done && o.y < by).sort((a, b) => b.y - a.y)[0];
    burst(H.x, by, "#bcaaa4", 12); if (t) { H.x = H.tx = clamp(t.x, D.width / 2, OG.W() - D.width / 2); }
    H.invT = Math.max(H.invT, s.ifr[l]); burst(H.x, by, "#ffd84a", 14);
  }
  if (T === "clone") { H.cloneT = s.dur[l]; banner("👥 Клон-кошик!", "#d7ccc8"); }
  if (T === "gold") { H.x2T = s.dur[l]; S.buffs.xp2 = Math.max(S.buffs.xp2 || 0, s.dur[l]); banner("🍀 Золото й досвід ×2", "#7CFC9A"); }
  if (T === "stampede") { H.autoT = s.dur[l]; H.invT = Math.max(H.invT, s.dur[l]); banner("🦌 РІЗДВЯНА СТАМПІДА!", "#ffd84a"); OG.vibe(60); }
  if (T === "freezeAll") { S.buffs.freeze = Math.max(S.buffs.freeze || 0, s.dur[l]); for (const e of S.en) e.fzT = Math.max(e.fzT, s.dur[l]); banner("🌬️ Все замерзло", "#b3e5fc"); }
  if (T === "convert") {
    let n = 0; for (const o of S.items) if ((o.bad || o.anomDmg) && !o.done) { Object.assign(o, { kind: "man", ...ITEMS.man, bad: 0, anomDmg: 0, puddle: 0 }); n++; S.gold += s.gold[l]; burst(o.x, o.y, "#ffb347", 8); }
    banner(`✨ Перетворення: ${n} → 🍊`, "#ffb347");
  }
  if (T === "blizzardSlow") { H.slowT = s.dur[l]; H.slowAmt = s.amt[l]; H.magT = s.dur[l]; banner("🌨️ Хуртовина", "#b3e5fc"); }
  if (T === "winter") {
    S.buffs.freeze = Math.max(S.buffs.freeze || 0, s.dur[l]);
    for (const o of S.items) if ((o.bad || o.anomDmg) && !o.done) { Object.assign(o, { kind: "star", ...ITEMS.star, bad: 0, anomDmg: 0, puddle: 0 }); burst(o.x, o.y, "#e1f5fe", 8); }
    if (S.boss) hitBoss(s.dmg[l]);
    for (const e of S.en) { e.fzT = Math.max(e.fzT, s.dur[l]); hurtEnemy(e, s.dmg[l], "#b3e5fc"); }
    banner("❄️ ВІЧНА ЗИМА", "#e1f5fe"); OG.vibe(60);
  }
  if (T === "widen") { H.wideT = s.dur[l]; H.wideMul = s.mul[l]; banner("🎒 Великий мішок!", "#ffcc80"); }
  if (T === "heal") { const h = Math.round(D.maxHp * s.pct[l]); H.hp = Math.min(D.maxHp, H.hp + h); S.buffs.hreg = Math.max(S.buffs.hreg || 0, 5); derive(); float("☕ +" + h + " HP", H.x, by - 40, "#7CFC9A"); }
  if (T === "fortress") { H.fortT = s.dur[l]; H.fortDmg = s.dmg[l]; H.invT = Math.max(H.invT, s.dur[l]); banner("🏰 ФОРТЕЦЯ САНТИ", "#ffd84a"); OG.vibe(60); }
  if (T === "firework") {
    let n = 0;
    for (const o of S.items) if (o.bad && !o.done) { o.done = true; n++; S.gold += 3; burst(o.x, o.y, "#ffd84a", 14); }
    if (S.boss) hitBoss(s.boss[l]);
    for (const e of S.en) { e.fzT = Math.max(e.fzT, 3); hurtEnemy(e, s.boss[l] * 2, "#ffd84a"); }
    for (let i = 0; i < s.rain[l]; i++) spawn("man", { x: 30 + Math.random() * (OG.W() - 60), y: -30 - Math.random() * 260, vy: 170, rain: true });
    H.x2T = s.x2[l]; banner(`🎆 ФЕЄРВЕРК! ${n ? n + " динаміт(ів) → 💰" : ""}`, "#ffd84a"); OG.vibe(60);
  }
  renderSkills();
}

// ---------- spawning ----------
function weights() {
  const w = S.wave, L = D.luck;
  if (S.chapter >= 2) return [["man", 55], ["star", 6 + w * .3], ["apple", 6], ["peach", 5], ["gift", 3 + L * .05], ["crys", 1],
    ["buff", 2 + L * .04], ["anom", (1.5 + (w - 8) * .2) * D.anomMul]];
  return [["man", 60], ["star", 5 + w * .4], ["gift", 3 + L * .05], ["heal", 2.2], ["crys", 2], ["buff", 2.5 + L * .04],
          ["anom", w >= 2 ? (2 + w * .25) * D.anomMul : 0], ["dyn", 12 + w * 2], ["bomb", w >= 4 ? 1 + w * .8 : 0]];
}
function pick() {
  if (S.anom === "storm") return Math.random() < .85 ? "man" : S.chapter >= 2 ? "flask" : "dyn";
  const ws = weights(); let r = Math.random() * ws.reduce((a, b) => a + b[1], 0);
  for (const [k, v] of ws) if ((r -= v) < 0) return k;
  return "man";
}
function spawn(kind, o = {}) {
  if (S.anom === "pest" && ITEMS[kind].good && kind !== "buff" && Math.random() < .4) kind = "pfruit";
  const T = ITEMS[kind], W = OG.W();
  const it = { kind, ...T, x: o.x ?? 26 + Math.random() * (W - 52), y: o.y ?? -36, vx: 0,
               vy: o.vy ?? (150 + S.wave * 14 + Math.random() * 70) * (T.bad ? 1.08 : 1), rot: Math.random() * 6, vr: (Math.random() - .5) * 4, rain: o.rain };
  if (kind === "buff") { it.b = pickOne(RANDOM_BUFFS); it.e = BUFFS[it.b].e; }
  S.items.push(it); return it;
}

// ---------- waves ----------
function startWave() {
  S.wave++; S.phase = "wave"; S.waveT = 0; S.items = []; S.spawnT = .5; S.combo = 0; S.en = []; S.bul = []; S.pud = []; S.enT = 1.5;
  S.waveLen = S.wave % 5 === 0 ? 45 : 24 + Math.min(16, S.wave);
  S.script = {}; S.defence = false; S.fly = []; H.tog = {}; H.hold = {}; H.mash = {}; H.t = {}; H.te = {}; H.log = []; derive();
  const ch2 = S.chapter === 2;
  if (ch2 && S.wave === 14 && !S.story.suit) { S.waveLen = 42; S.script.cata = true; S.script.noDie = true; }
  if (ch2 && S.wave >= 15 && !S.story.ri) { S.waveLen = 55; S.script.gate = true; }
  S.boss = S.wave % 5 === 0 && S.chapter < 2 ? { x: OG.W() / 2, dir: 1, hp: 25 + S.wave * 5, max: 25 + S.wave * 5, vol: 2 } : null;
  $("shop").style.display = "none"; OG.hide();
  if (S.script.cata) banner("☣️ ХІМІЧНА КАТАСТРОФА", "#9ccc65");
  else if (S.script.gate) banner("🏭 Ворота Robotics Industrials", "#80d8ff");
  else if (S.chapter >= 2 && S.wave % 5 === 0) { spawnEnemy("boss"); banner(`🦹 Хвиля ${S.wave}: БОС — ${ENEMIES.boss.n}!`, "#ea80fc"); }
  else banner(S.boss ? `☃️ Хвиля ${S.wave}: БОС — Злий Сніговик!` : `🌊 Хвиля ${S.wave}`, S.boss ? "#ff8a80" : "#fff");
  if (S.chapter >= 2 && S.wave === 13) { startAnom(pickOne(CHEM_ANOM)); banner("☣️ Рівень хімічної небезпеки зростає!", "#9ccc65"); }
  else if (S.wave >= 3 && !S.boss && S.wave % 5 && !S.script.cata && !S.script.gate && Math.random() < .25) { const a = anomPool(); startAnom(a, S.waveLen); banner(`🌀 Хаос-хвиля: ${ANOMALIES[a].n}`, "#ea80fc"); }
  renderSkills();
}
function endWave() {
  for (const o of S.items) if (o.bad) burst(o.x, o.y, "#999", 4);
  S.items = []; endAnom();
  if (S.boss) { banner("☃️ Сніговик утік… наступного разу!", "#ff8a80"); S.boss = null; }
  if (S.en.some(e => e.boss)) banner("🦹 Алхімік утік у лабораторію…", "#ea80fc");
  S.en = []; S.bul = []; S.pud = []; H.firing = { ice: false, fire: false }; H.heat = 0; H.overheat = 0;
  const gb = Math.round((10 + S.wave * 3) * D.goldMul); S.gold += gb; gainXP(6 * S.wave);
  H.hp = Math.min(D.maxHp, H.hp + D.maxHp * .3); H.mana = D.maxMana;
  for (const k in H.cd) H.cd[k] = 0; H.vortexT = H.shieldT = H.slowT = H.x2T = 0; H.shield = 0; S.buffs = {}; derive();
  if (!S.story.base1 && S.wave >= 7 && S.stats.bosses >= 1) { S.lastBonus = gb; enterBase(); return; }
  if (S.chapter === 2 && S.wave >= 15 && !S.story.ri) { S.lastBonus = gb; S.script = {}; enterRI(); return; }
  saveGame("shop");
  S.phase = "shop"; S.shopT = SHOP_T; S.rerolls = 0; S.tab = H.sp > 0 ? "skills" : H.stp > 0 ? "stats" : "shop";
  if (S.offers.length < 2 || S.offers.every(o => o.sold)) S.offers = [genArtifact(D.luck, S.wave), genArtifact(D.luck, S.wave)];
  S.lastBonus = gb; renderShop(); $("shop").style.display = "flex";
}
function hitBoss(n) {
  const b = S.boss; if (!b) return;
  b.hp -= n; float("−" + n, b.x, 178, "#ff8a80", 20);
  if (b.hp <= 0) { S.boss = null; bossReward("☃️ СНІГОВИКА ПЕРЕМОЖЕНО!"); }
}
function bossReward(title) {
  {
    S.stats.bosses++;
    const g = Math.round((60 + S.wave * 10) * D.goldMul); S.gold += g; gainXP(25 + S.wave * 5); S.score += 50 * S.wave;
    for (const o of S.items) if (o.bad) o.done = true;
    const art = genArtifact(D.luck + 30, S.wave, 2);
    if (H.inv.length < INV) { H.inv.push(art); derive(); banner(`🎁 Трофей: ${art.icon} ${art.name}`, RARITY[art.rarity].c); }
    else { S.gold += Math.round(art.price / 2); banner(`🎁 Трофей → +${Math.round(art.price / 2)} 💰 (повний інвентар)`, "#ffd84a"); }
    banner(`${title} +${g} 💰`, "#7CFC9A"); burst(OG.W() / 2, 150, "#ffffff", 40); OG.vibe(120);
    S.waveT = Math.max(S.waveT, S.waveLen - 3);
  }
}

// ---------- buffs / anomalies ----------
function addBuff(k) {
  const B = BUFFS[k]; if (!B) return;
  if (k === "reset") { for (const c in H.cd) H.cd[c] = 0; H.mana = Math.min(D.maxMana, H.mana + 50); banner("🔮 Навички оновлено, +50 мани", "#ea80fc"); return; }
  const had = S.buffs[k]; S.buffs[k] = B.d; derive(); if (!had) banner(`${B.e} ${B.n} (${B.d} с)`, "#7CFC9A");
}
const chemTime = () => S.chapter >= 2 && S.wave >= 13;
function anomPool() { return pickOne(chemTime() && Math.random() < .7 ? CHEM_ANOM : BASIC_ANOM); }
function damageAnom(n, px) {
  if (H.fortT > 0) { fortHit(px ?? H.x); return; }
  if (inv()) return;
  let d = Math.max(1, Math.round(n * (1 + S.wave * .03) * (S.story.suit ? .05 : 1) * (1 - D.anomRed) * (S.script && S.script.cata && !S.story.suit ? 1.6 : 1)));
  d = Math.round(skillHit(d, px ?? H.x)); if (d <= 0) return; H.log.push({ t: S.clock, d });
  H.hp -= d; float((S.story.suit ? "🦾 " : "☣️ ") + "−" + d, px ?? H.x, basketY() - 40, S.story.suit ? "#80d8ff" : "#9ccc65", 16);
  if (S.script && S.script.noDie) H.hp = Math.max(1, H.hp);
  if (H.hp <= 0) die();
}
function startAnom(k, dur) {
  endAnom(); S.anom = k; S.anomT = dur || ANOMALIES[k].d; S.stats.anoms++;
  if (k === "wind") S.wind = (Math.random() < .5 ? -1 : 1) * (90 + S.wave * 6);
  if (k === "hole") S.hole = { x: 60 + Math.random() * (OG.W() - 120), y: OG.H() * .42, a: 0 };
  if (k === "gas") S.gas = { x: Math.random() < .5 ? -60 : OG.W() + 60, vx: 0, w: 170 + S.wave * 3, tick: 0 };
  if (k === "pest") for (const o of S.items) if (o.good && !o.done && !o.buff) Object.assign(o, { kind: "pfruit", ...ITEMS.pfruit, good: 0 });
  banner(`🌀 Аномалія: ${ANOMALIES[k].e} ${ANOMALIES[k].n}`, "#ea80fc"); OG.vibe(40);
}
function endAnom() { S.anom = null; S.anomT = 0; S.wind = 0; S.hole = null; S.gas = null; }

// ---------- catching / damage ----------
function skillHit(d, px) {
  for (const s of SKILLS) { const l = H.sk[s.k]; if (l && s.hit && d > 0) d = s.hit(d, px, l); }
  return d;
}
function die() {
  if (H.hp > 0) return;
  for (const s of SKILLS) { const l = H.sk[s.k]; if (l && s.save && s.save(l)) return; }
  gameOver();
}
function fortHit(px) {
  S.gold += 4; float("🏰 +4💰", px, basketY() - 30, "#ffd84a", 18); burst(px, basketY(), "#ffd84a", 10);
  if (S.boss) hitBoss(Math.round(H.fortDmg / 5));
  const t = S.en.slice().sort((a, b) => b.y - a.y)[0]; if (t) hurtEnemy(t, H.fortDmg, "#ffd84a");
}
function damage(base, px) {
  if (H.fortT > 0) { fortHit(px); return; }
  if (inv()) { float("✨ невразливий", px, basketY() - 30, "#ffd84a", 15); return; }
  if (D.dodge && Math.random() < D.dodge) { float("💨 ухилився", px, basketY() - 30, "#d7ccc8", 16); return; }
  if (H.shield > 0) { H.shield--; S.gold += 3; float("🛡 +3💰", px, basketY() - 30, "#80d8ff"); burst(px, basketY(), "#80d8ff", 12); return; }
  if (Math.random() < D.defuse) { S.gold += 5; float("🧤 знешкоджено +5💰", px, basketY() - 30, "#ffd84a", 18); return; }
  const dmg = Math.round(skillHit(base * (1 + S.wave * .04) * (1 - D.armorRed), px)); if (dmg <= 0) return;
  H.log.push({ t: S.clock, d: dmg }); if (H.log.length > 40) H.log.shift();
  H.hp -= dmg; if (S.script && S.script.noDie) H.hp = Math.max(1, H.hp); S.combo = 0; S.shake = 12; OG.vibe(140); float("−" + dmg + " HP", px, basketY() - 30, "#ff5a3c", 24); burst(px, basketY(), "#ff5a3c", 16);
  if (H.hp <= 0) die();
}
const comboMul = () => Math.min(3, 1 + Math.floor(S.combo / 8) * .25);
function caught(o) {
  o.done = true; const by = basketY();
  if (!o.bad && !o.anomDmg) for (const s of SKILLS) { const l = H.sk[s.k]; if (l && s.catchFx) s.catchFx(o, l); }
  if (o.anomDmg) { damageAnom(o.anomDmg, o.x); burst(o.x, by, "#9ccc65", 10); return; }
  if (o.bad) { S.stats.dyn++; damage(o.dmg, o.x); return; }
  if (o.anom) { gainXP(5 + S.wave); S.gold += 2; float("🌀 стабілізовано", o.x, by - 30, "#ea80fc", 18); return; }
  if (o.heal) { H.hp = Math.min(D.maxHp, H.hp + o.heal); float("+" + o.heal + " HP", o.x, by - 30, "#7CFC9A"); if (o.hb) addBuff(o.hb); return; }
  if (o.mana) { H.mana = Math.min(D.maxMana, H.mana + o.mana); float("+" + o.mana + " мани", o.x, by - 30, "#80d8ff"); if (o.hb) addBuff(o.hb); return; }
  if (o.buff) { addBuff(o.b); return; }
  if (o.gift) {
    const r = Math.random();
    if (r < .45) { const g = Math.round((10 + S.wave * 2 + Math.random() * 15) * D.goldMul); S.gold += g; float("🎁 +" + g + " 💰", o.x, by - 30, "#ffd84a"); }
    else if (r < .75) { gainXP(12 + S.wave * 3); float("🎁 +досвід", o.x, by - 30, "#7CFC9A"); }
    else addBuff(pickOne(RANDOM_BUFFS));
    return;
  }
  S.combo++; S.stats.caught++;
  const mul = comboMul() * (S.buffs.x2 ? 2 : 1) * (H.x2T > 0 ? 2 : 1);
  const p = Math.round(o.pts * mul); S.score += p;
  let g = o.gold * D.goldMul * (S.buffs.luck ? 2 : 1); if (Math.random() < D.luck / 200) { g *= 2; float("крит 💰", o.x + 30, by - 50, "#ffd84a", 16); }
  S.gold += g; gainXP(o.xp * (1 + S.wave * .12) * (S.chapter >= 2 ? comboMul() : 1) * (S.buffs.xp2 ? 2 : 1));
  if (S.chapter >= 2 && o.kind === "star") addBuff("xp2");
  if (S.boss && o.boss) hitBoss(o.boss);
  if (D.olivier && o.kind === "man" && ++H.olivier % 4 === 0) H.hp = Math.min(D.maxHp, H.hp + D.olivier);
  if (D.sparkle && Math.random() < D.sparkle) {
    const t = S.items.filter(i => i.bad && !i.done).sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0];
    if (t) { t.done = true; burst(t.x, t.y, "#ffd84a", 14); float("🎇", t.x, t.y, "#ffd84a"); }
  }
  float("+" + p, o.x, by - 30, o.pts > 1 ? "#ffd84a" : "#ffb347"); OG.vibe(10);
}

// ---------- chapter 2: enemies, weapons, puddles ----------
function spawnEnemy(type, o = {}) {
  const d = ENEMIES[type], sc = 1 + Math.max(0, S.wave - 8) * .12, hp = Math.round(d.hp * sc * (d.boss ? 1 + S.wave * .05 : 1));
  const e = { type, ...d, x: o.x ?? 40 + Math.random() * (OG.W() - 80), y: o.y ?? -40, ty: d.lane ? rnd(d.lane[0], d.lane[1]) : 0,
              hp, max: hp, dir: Math.random() < .5 ? -1 : 1, tt: (d.throwT || 3) * rnd(.6, 1.1), sum: 5, fz: 0, fzT: 0, fzLast: -9, flash: 0 };
  S.en.push(e); return e;
}
function hurtEnemy(e, n, col = "#ff7043") {
  if (e.dead) return;
  n = Math.round(n); e.hp -= n; e.flash = .12; float("−" + n, e.x, e.y - 30, col, 16);
  if (e.hp <= 0) {
    e.dead = true; burst(e.x, e.y, e.mini ? "#9ccc65" : "#ea80fc", e.boss ? 40 : 14);
    S.score += Math.round(e.pts * comboMul()); S.gold += e.gold * D.goldMul; gainXP(e.xp * (1 + S.wave * .1) * (S.buffs.xp2 ? 2 : 1));
    S.stats.kills = (S.stats.kills || 0) + 1;
    if (e.boss) { for (const q of S.en) if (!q.boss) { q.dead = true; burst(q.x, q.y, "#9ccc65", 8); } bossReward("🦹 АЛХІМІКА ПЕРЕМОЖЕНО!"); }
  }
}
function freezeHit(e) {
  const now = S.waveT; e.fz = now - e.fzLast < 4 ? e.fz + 1 : 1; e.fzLast = now;
  const k = e.boss ? .5 : 1;
  if (e.fz === 1) e.fzT = Math.max(e.fzT, .5 * k);
  else if (e.fz === 2) e.fzT = Math.max(e.fzT, 1.5 * k);
  else { e.fzT = Math.max(e.fzT, 5 * k); e.fz = 0; hurtEnemy(e, 25 + H.lvl * 2, "#80d8ff"); burst(e.x, e.y, "#80d8ff", 16); }
  hurtEnemy(e, 2, "#80d8ff");
}
function fire(w) {
  const by = basketY();
  if (w === "fire") { if (H.overheat > 0) return; H.heat += WEAPONS.fire.heat; if (H.heat >= 100) { H.heat = 100; H.overheat = 1.6; banner("🔥 Вогнемет перегрівся!", "#ff7043"); } }
  S.bul.push({ x: H.x, y: by - 34, vx: 0, w }); H.wcd[w] = WEAPONS[w].rate;
}
function stepCh2(dt) {
  const W = OG.W(), by = basketY(), sc = S.script || {};
  // scripted: chemical catastrophe (wave 14) -> Robot Xyu + RI-95 suit -> strike group
  if (sc.cata && !S.story.suit) {
    if (!S.anom) startAnom(pickOne(CHEM_ANOM), 5);
    if (!sc.met && (S.waveT > 12 || H.hp < D.maxHp * .3)) {
      sc.met = true;
      fieldDialog(STORY.xyu, () => {
        S.story.suit = true; sc.noDie = false; endAnom(); S.items = S.items.filter(o => o.kind !== "acid"); H.hp = Math.max(H.hp, D.maxHp * .5);
        banner("🦾 Костюм RI-95: −95% шкоди від аномалій", "#80d8ff"); banner("⚠️ ШТУРМОВА ГРУПА POISON!", "#ff8a80");
        for (let i = 0; i < 5; i++) spawnEnemy(i % 2 ? "cult" : "sci", { y: -40 - i * 30 });
        for (let i = 0; i < 4; i++) spawnEnemy("mini", { y: -30 - i * 50 });
      });
    }
  }
  // scripted: battle at the RI gates (wave 15) with DEFENCE support
  if (sc.gate) {
    if (!sc.intro && S.waveT > .6) {
      sc.intro = true;
      fieldDialog(STORY.w15, () => {
        S.defence = true; S.defT = 2; spawnEnemy("boss");
        for (let i = 0; i < 6; i++) spawnEnemy(i % 2 ? "cult" : "sci", { y: -40 - i * 25 });
        banner("🚁 DEFENCE: вогнева підтримка!", "#ffd54f");
      });
    }
    if (S.defence && (S.defT -= dt) <= 0 && S.en.length) {
      S.defT = 3.2; const t = pickOne(S.en);
      (S.strikes = S.strikes || []).push({ x: t.x, y: t.y, t: .4 }); hurtEnemy(t, t.boss ? 40 : 70, "#ffd54f"); burst(t.x, t.y, "#ffd54f", 18);
    }
  }
  for (const k of (S.strikes || [])) k.t -= dt;
  if (S.strikes) S.strikes = S.strikes.filter(k => k.t > 0);
  // chemical anomalies
  const cata = sc.cata && !S.story.suit;
  if (cata && !S.gas) S.gas = { x: Math.random() < .5 ? -60 : OG.W() + 60, vx: 0, w: 210, tick: 0 };
  if (S.anom === "acid" || cata) { S.acidT = (S.acidT || 0) - dt; if (S.acidT <= 0) { S.acidT = cata ? .1 : .14; spawn("acid", { vy: 260 + S.wave * 6 }); } }
  if (S.gas) {
    const g = S.gas; g.vx += Math.sign(H.x - g.x) * 40 * dt; g.vx = clamp(g.vx, -70, 70); g.x += g.vx * dt;
    if (Math.abs(g.x - H.x) < g.w / 2 && (g.tick -= dt) <= 0) { g.tick = .5; damageAnom(7, H.x); }
  }
  // weapons
  for (const w of ["ice", "fire"]) { H.wcd[w] = Math.max(0, H.wcd[w] - dt); if (H.firing[w] && H.wcd[w] <= 0) fire(w); }
  if (H.overheat > 0) { H.overheat -= dt; if (H.overheat <= 0) H.heat = 40; } else H.heat = Math.max(0, H.heat - 30 * dt);
  // enemy spawning
  S.enT -= dt;
  const maxC = Math.min(7, 3 + Math.floor((S.wave - 8) / 2));
  if (S.enT <= 0 && S.waveT < S.waveLen - 3 && S.en.filter(e => !e.boss).length < maxC) {
    const r = Math.random();
    if (r < .25) { const n = 2 + (Math.random() < .4 ? 1 : 0); for (let i = 0; i < n; i++) spawnEnemy("mini", { y: -30 - i * 40 }); }
    else spawnEnemy(r < .65 ? "sci" : "cult");
    S.enT = Math.max(1.3, 3.4 - (S.wave - 8) * .2) * (S.en.some(e => e.boss) ? 1.6 : 1);
  }
  // enemies
  for (const e of S.en) {
    if (e.dead) continue;
    e.flash = Math.max(0, e.flash - dt);
    if (e.fzT > 0) { e.fzT -= dt; continue; }
    if (e.mini) {
      e.y += e.fall * (1 + (S.wave - 8) * .04) * dt; e.x += Math.sign(H.x - e.x) * 22 * dt;
      if (e.y >= by - 24) {
        e.dead = true;
        if (Math.abs(e.x - H.x) < D.width / 2 + 30) damage(e.dmg, e.x); else S.pud.push({ x: e.x, w: 80, t: 3.5 });
        burst(e.x, by, "#9ccc65", 18);
      }
      continue;
    }
    if (e.y < e.ty) e.y += 90 * dt;
    else { e.x += e.dir * e.spd * (1 + (S.wave - 8) * .03) * dt; if (e.x < 30 || e.x > W - 30) { e.dir *= -1; e.x = clamp(e.x, 30, W - 30); } }
    if ((e.tt -= dt) <= 0 && e.y >= e.ty - 5) {
      e.tt = e.throwT * rnd(.8, 1.2) * Math.max(.6, 1 - (S.wave - 8) * .03);
      const n = e.boss ? 3 : 1;
      for (let i = 0; i < n; i++) spawn("flask", { x: clamp(e.x + (i - (n - 1) / 2) * 60, 20, W - 20), y: e.y + 24, vy: 190 + S.wave * 6 });
    }
    if (e.boss && (e.sum -= dt) <= 0) { e.sum = 6; spawnEnemy("mini", { x: e.x - 50, y: e.y }); spawnEnemy("mini", { x: e.x + 50, y: e.y }); }
  }
  S.en = S.en.filter(e => !e.dead);
  // bullets
  for (const b of S.bul) {
    const t = S.en.filter(e => e.y < b.y && Math.abs(e.x - b.x) < 90).sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x))[0];
    if (t) b.vx += clamp((t.x - b.x) * 8, -1400, 1400) * dt;
    b.x += b.vx * dt; b.y -= 900 * dt;
    for (const e of S.en) {
      if (e.dead) continue;
      if (Math.hypot(e.x - b.x, e.y - b.y) < (e.boss ? 46 : 26)) {
        b.done = true;
        if (b.w === "ice") freezeHit(e);
        else hurtEnemy(e, (6 + H.lvl * .5) * (e.mini ? 3 : 1) * (e.fzT > 0 ? 1.2 : 1));
        break;
      }
    }
    if (b.y < -20) b.done = true;
  }
  S.bul = S.bul.filter(b => !b.done);
  S.en = S.en.filter(e => !e.dead);
  // puddles
  for (const p of S.pud) {
    p.t -= dt;
    if (Math.abs(p.x - H.x) < p.w / 2 + D.width * .3) {
      p.tick = (p.tick || 0) - dt;
      if (p.tick <= 0 && !inv()) { p.tick = .5; const d = Math.round(5 * (1 + S.wave * .03) * (1 - D.armorRed)); H.hp -= d; if (S.script && S.script.noDie) H.hp = Math.max(1, H.hp); float("☠️ −" + d, H.x, by - 40, "#9ccc65", 16); if (H.hp <= 0) die(); }
    }
  }
  S.pud = S.pud.filter(p => p.t > 0);
}
function drawCh2() {
  const Hh = OG.H();
  if (S.gas) { const g = S.gas, gr = x.createRadialGradient(g.x, Hh - 120, 10, g.x, Hh - 120, g.w * .6);
    gr.addColorStop(0, "rgba(156,204,101,.55)"); gr.addColorStop(1, "rgba(156,204,101,0)"); x.fillStyle = gr; x.fillRect(g.x - g.w, Hh - 260, g.w * 2, 240);
    x.font = "28px serif"; x.fillText("☁️", g.x - 30, Hh - 170); x.fillText("☠️", g.x + 20, Hh - 150); }
  for (const k of (S.strikes || [])) { x.strokeStyle = `rgba(255,213,79,${k.t * 2})`; x.lineWidth = 3; x.beginPath(); x.moveTo(OG.W() + 10, 40); x.lineTo(k.x, k.y); x.stroke(); x.font = "30px serif"; x.fillText("💥", k.x, k.y); }
  for (const p of S.pud) {
    x.globalAlpha = Math.min(1, p.t) * .7; x.fillStyle = "#7cb342"; x.beginPath(); x.ellipse(p.x, Hh - 72, p.w / 2, 9, 0, 0, 7); x.fill();
    x.fillStyle = "#c5e1a5"; x.beginPath(); x.arc(p.x - 15 + Math.sin(p.t * 6) * 8, Hh - 76, 3, 0, 7); x.fill();
  }
  x.globalAlpha = 1;
  for (const e of S.en) {
    x.save(); x.translate(e.x, e.y);
    const sz = e.boss ? 68 : e.mini ? 34 : 40;
    if (e.mini) { x.shadowColor = "#76ff03"; x.shadowBlur = 16; }
    if (e.boss) { x.shadowColor = "#ea80fc"; x.shadowBlur = 24; }
    x.font = sz + "px serif"; x.globalAlpha = e.flash > 0 ? .5 : 1; x.fillText(e.e, 0, 0); x.shadowBlur = 0; x.globalAlpha = 1;
    if (e.mini) { x.font = "14px serif"; x.fillText("☠️", 12, -14); }
    if (e.fzT > 0) { x.fillStyle = "rgba(128,216,255,.35)"; x.beginPath(); x.arc(0, 0, sz * .62, 0, 7); x.fill(); x.font = "16px serif"; x.fillText("🧊", sz * .45, -sz * .4); }
    if (e.fz > 0) { x.font = "11px system-ui"; x.fillStyle = "#80d8ff"; x.fillText("❄".repeat(e.fz), 0, sz * .55); }
    const bw = e.boss ? 120 : 40; x.fillStyle = "#0009"; x.fillRect(-bw / 2, -sz * .62 - 8, bw, 5); x.fillStyle = e.boss ? "#ea80fc" : "#ff5a3c";
    x.fillRect(-bw / 2, -sz * .62 - 8, bw * Math.max(0, e.hp / e.max), 5);
    x.restore();
  }
  for (const b of S.bul) {
    if (b.w === "ice") { x.fillStyle = "#b3e5fc"; x.shadowColor = "#80d8ff"; } else { x.fillStyle = "#ffab40"; x.shadowColor = "#ff3d00"; }
    x.shadowBlur = 12; x.beginPath(); x.arc(b.x, b.y, b.w === "ice" ? 6 : 5, 0, 7); x.fill(); x.shadowBlur = 0;
  }
}

// ---------- main step ----------
function step(dt) {
  const W = OG.W(), Hh = OG.H(), by = basketY();
  S.shake = Math.max(0, (S.shake || 0) - dt * 30);
  for (const f of S.fx) { f.a += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 600 * dt; }
  S.fx = S.fx.filter(f => f.a < .6);
  for (const t of S.txt) { t.a += dt; t.y -= 45 * dt; }
  S.txt = S.txt.filter(t => t.a < 1);
  for (const m of S.msg) m.a += dt;
  S.msg = S.msg.filter(m => m.a < 2.6);
  if (S.phase === "ribase") { stepRI(dt); return; }
  if (S.phase === "shop") { S.shopT -= dt; $("sh-t").textContent = Math.max(0, Math.ceil(S.shopT)); if (S.shopT <= 0) startWave(); return; }
  if (S.phase !== "wave" || S.paused) return;

  S.waveT += dt;
  // timers
  for (const k in H.cd) H.cd[k] = Math.max(0, H.cd[k] - dt);
  let changed = false;
  for (const k in S.buffs) { S.buffs[k] -= dt; if (S.buffs[k] <= 0) { delete S.buffs[k]; changed = true; } }
  if (changed) derive();
  S.clock += dt;
  for (const k in H.t) if (H.t[k] > 0 && (H.t[k] -= dt) <= 0) { H.t[k] = 0; const f = H.te[k]; delete H.te[k]; f && f(); }
  for (const s of SKILLS) {
    const l = H.sk[s.k]; if (!l) continue; const m = s.mode, sl = sealed(s.k);
    if (m === "toggle") { if (H.tog[s.k]) { if (sl || H.mana < s.drain[l] * dt) { H.tog[s.k] = false; derive(); banner(`${s.icon} ${s.name}: ВИМК (мана)`, "#aaa"); } else { H.mana -= s.drain[l] * dt; s.tick && s.tick(dt, l); } } continue; }
    if (m === "hold") { if (H.hold[s.k] && !sl && H.mana >= s.drain[l] * dt) { H.mana -= s.drain[l] * dt; s.tick && s.tick(dt, l); } continue; }
    if (m === "mash" && H.mash[s.k] > 0 && (H.mashT[s.k] -= dt) <= 0) H.mash[s.k] = Math.max(0, H.mash[s.k] - 4 * dt);
    if (s.tick && (m === "passive" || !sl)) s.tick(dt, l);
  }
  for (const f of S.fly) {
    f.t -= dt;
    if (f.orbit) { f.a += dt * 4; f.x = H.x + Math.cos(f.a) * f.R; f.y = by - 70 + Math.sin(f.a) * f.R * .55; } else { f.x += f.vx * dt; f.y += f.vy * dt; }
    for (const o of S.items) if (!o.done && (o.bad || o.anomDmg) && Math.hypot(o.x - f.x, o.y - f.y) < f.r) { o.done = true; S.gold += 1; burst(o.x, o.y, "#ffd84a", 8); }
    if (f.dmg) { for (const e of S.en) if (!f.hit.has(e) && Math.hypot(e.x - f.x, e.y - f.y) < f.r + 20) { f.hit.add(e); hurtEnemy(e, f.dmg, "#ffd84a"); }
      if (S.boss && !f.hit.has("boss") && Math.hypot(S.boss.x - f.x, 138 - f.y) < f.r + 40) { f.hit.add("boss"); hitBoss(Math.round(f.dmg * .4)); } }
  }
  S.fly = S.fly.filter(f => f.t > 0 && f.y < Hh + 80 && f.x > -200 && f.x < W + 260);
  if (!S.inDialog && !(S.script && (S.script.cata || S.script.gate)) && (S.roflT -= dt) <= 0) { S.roflT = rnd(40, 70); const [t, f] = pickOne(ROFL); banner(t, "#fff59d"); f(); }
  for (const k of ["invT", "cloneT", "autoT", "wideT", "magT", "fortT"]) H[k] = Math.max(0, H[k] - dt);
  if (H.autoT > 0) { const t = S.items.filter(o => !o.bad && !o.anomDmg && !o.done).sort((a, b) => b.y - a.y)[0]; if (t) H.tx = t.x; }
  H.vortexT = Math.max(0, H.vortexT - dt); H.slowT = Math.max(0, H.slowT - dt); H.x2T = Math.max(0, H.x2T - dt);
  if ((H.shieldT -= dt) <= 0) H.shield = 0;
  if (S.anom && (S.anomT -= dt) <= 0) { banner(`✅ Аномалія ${ANOMALIES[S.anom].n} минула`, "#ccc"); endAnom(); }
  H.hp = Math.min(D.maxHp, H.hp + D.regen * dt); H.mana = Math.min(D.maxMana, H.mana + D.mregen * dt);

  // hero movement
  const target = S.anom === "invert" ? W - H.tx : H.tx, dx = target - H.x;
  if (!(H.t.root > 0)) H.x += Math.sign(dx) * Math.min(Math.abs(dx), D.spd * (H.autoT > 0 ? 1.6 : 1) * dt); H.x = clamp(H.x, bw() / 2, W - bw() / 2);

  // spawning
  S.spawnT -= dt;
  if (S.spawnT <= 0 && S.waveT < S.waveLen - 1.5) {
    spawn(pick()); S.spawnT = Math.max(.18, .8 - S.wave * .035) * (S.anom === "storm" ? .3 : 1);
  }
  if (S.chapter >= 2) stepCh2(dt);
  // boss
  if (S.boss) {
    const b = S.boss; b.x += b.dir * (70 + S.wave * 4) * dt; if (b.x < 50 || b.x > W - 50) b.dir *= -1;
    if ((b.vol -= dt) <= 0) {
      b.vol = Math.max(1.1, 2.4 - S.wave * .03); const n = 3 + Math.floor(S.wave / 10);
      for (let i = 0; i < n; i++) spawn(Math.random() < .25 ? "bomb" : "dyn", { x: clamp(b.x + (i - (n - 1) / 2) * 55, 26, W - 26), y: 165, vy: 170 + S.wave * 8 });
      if (Math.random() < .6) spawn("star", { x: 30 + Math.random() * (W - 60) });
    }
  }
  // items
  const freeze = S.buffs.freeze ? 0 : 1, slow = H.slowT > 0 ? 1 - H.slowAmt : 1, giant = S.anom === "giant" ? 1.8 : 1;
  const half = bw() / 2, mag = D.magnet + (H.magT > 0 ? 120 : 0), cx = W - H.x;
  for (const o of S.items) {
    if (o.done) continue;
    let vx = 0;
    const ddx = H.x - o.x, ddy = by - o.y, dist = Math.hypot(ddx, ddy);
    if (!o.bad) {
      if (H.vortexT > 0 && dist < H.vortexR) { vx += Math.sign(ddx) * Math.min(Math.abs(ddx) / dt, 520); o.y += 120 * dt; }
      else if (mag && dist < mag + 40) vx += Math.sign(ddx) * Math.min(Math.abs(ddx) / dt, 170);
    }
    if (S.wind) vx += S.wind;
    if (S.hole) {
      const hx = S.hole.x - o.x, hy = S.hole.y - o.y, hd = Math.hypot(hx, hy);
      if (hd < 240) { o.x += hx / hd * 210 * dt; o.y += hy / hd * 120 * dt; }
      if (hd < 24) { o.done = true; burst(o.x, o.y, "#9575cd", 8); continue; }
    }
    o.x = clamp(o.x + vx * dt, 14, W - 14); o.y += o.vy * dt * freeze * slow * (o.rain ? 1 : 1); o.rot += o.vr * dt;
    const reach = 18 * giant;
    if (o.y > by - reach - 6 && o.y < by + reach && (Math.abs(o.x - H.x) < half + 8 * giant || (H.cloneT > 0 && !o.bad && !o.anomDmg && Math.abs(o.x - cx) < half + 8 * giant))) { caught(o); continue; }
    if (o.y > Hh - 70) {
      o.done = true;
      if (o.anom) startAnom(anomPool());
      else if (o.puddle) { S.pud.push({ x: o.x, w: 70, t: 3 }); burst(o.x, Hh - 70, "#9ccc65", 10); }
      else if (o.kind === "bomb") { burst(o.x, Hh - 70, "#ff7043", 18); if (Math.abs(o.x - H.x) < 95) damage(o.dmg * .5, H.x); }
      else if (o.kind === "man") S.combo = 0;
    }
  }
  S.items = S.items.filter(o => !o.done);
  if (S.waveT >= S.waveLen && !(S.boss && S.waveT < S.waveLen)) endWave();
}

// ---------- drawing ----------
function draw() {
  const W = OG.W(), Hh = OG.H(), by = basketY();
  const g = x.createLinearGradient(0, 0, 0, Hh);
  const tint = S.anom ? "#2a1846" : H && H.slowT > 0 ? "#1d3557" : "#173564";
  const sky = CHAPTERS[(S.chapter || 1) - 1].sky;
  g.addColorStop(0, sky[0]); g.addColorStop(1, S.anom || (H && H.slowT > 0) ? tint : sky[1]); x.fillStyle = g; x.fillRect(0, 0, W, Hh);
  x.fillStyle = "#ffffffcc";
  for (const s of snow) { s.y += s.v / 60; s.x += (S.wind || 0) / 60000; if (s.y > 1) { s.y = 0; s.x = Math.random(); } if (s.x > 1) s.x = 0; if (s.x < 0) s.x = 1; x.beginPath(); x.arc(s.x * W, s.y * Hh, s.r, 0, 7); x.fill(); }
  x.fillStyle = "#e8f1ff"; x.beginPath(); x.moveTo(0, Hh - 70);
  for (let i = 0; i <= 10; i++) x.quadraticCurveTo(W * (i - .5) / 10, Hh - 82, W * i / 10, Hh - 70);
  x.lineTo(W, Hh); x.lineTo(0, Hh); x.fill();
  x.save(); if (S.shake) x.translate((Math.random() - .5) * S.shake, (Math.random() - .5) * S.shake);
  x.textAlign = "center"; x.textBaseline = "middle";
  // black hole
  if (S.hole) {
    S.hole.a += .05; const h = S.hole;
    for (let i = 0; i < 4; i++) { x.strokeStyle = `rgba(149,117,205,${.5 - i * .1})`; x.lineWidth = 3; x.beginPath(); x.arc(h.x, h.y, 22 + i * 18, h.a + i, h.a + i + 4); x.stroke(); }
    x.fillStyle = "#000"; x.beginPath(); x.arc(h.x, h.y, 20, 0, 7); x.fill();
  }
  // boss
  if (S.boss) {
    const b = S.boss; x.font = "64px serif"; x.fillText("☃️", b.x, 138 + Math.sin(performance.now() / 300) * 6);
    x.fillStyle = "#0008"; x.fillRect(W / 2 - 110, 180, 220, 10); x.fillStyle = "#ff5a3c"; x.fillRect(W / 2 - 110, 180, 220 * Math.max(0, b.hp / b.max), 10);
  }
  if (S.chapter >= 2) drawCh2();
  const giant = S.anom === "giant" ? 1.8 : 1;
  for (const o of S.items) {
    x.save(); x.translate(o.x, o.y); x.rotate(o.bad ? Math.sin(o.rot) * .3 : o.rot * .2);
    x.font = Math.round((o.bad ? 38 : 34) * giant) + "px serif";
    if (o.anom) { x.shadowColor = "#ea80fc"; x.shadowBlur = 18; }
    if (o.buff || o.gift) { x.shadowColor = "#ffd84a"; x.shadowBlur = 14; }
    x.fillText(o.e, 0, 0); x.restore();
  }
  // hero
  if (H) {
    const bw = D.width * (H.wideT > 0 ? H.wideMul : 1);
    if (H.t.laser > 0) { const gl = x.createLinearGradient(H.x - 14, 0, H.x + 14, 0); gl.addColorStop(0, "#00e5ff00"); gl.addColorStop(.5, "#e0ffffee"); gl.addColorStop(1, "#00e5ff00");
      x.fillStyle = gl; x.fillRect(H.x - 14, 0, 28, by - 20); x.fillStyle = "#00e5ff55"; x.fillRect(H.x - 30, 0, 60, by - 20); }
    if (H.t.spoon > 0) { x.font = "30px serif"; x.fillText("🥄", H.x + bw / 2 + 14, by - 40 + Math.sin(S.clock * 40) * 8); }
    if (H.t.mirror > 0 || H.t.moon > 0 || H.t.eternal > 0) { x.strokeStyle = H.t.moon > 0 ? "#ef5350aa" : "#cfd8dcaa"; x.lineWidth = 3; x.setLineDash([4, 6]); x.beginPath(); x.arc(H.x, by - 10, bw / 2 + 34, Math.PI, 2 * Math.PI); x.stroke(); x.setLineDash([]); }
    for (const f of S.fly) { x.save(); x.translate(f.x, f.y); if (f.orbit) x.rotate(S.clock * 8); x.font = f.size + "px serif"; x.fillText(f.e, 0, 0); x.restore(); }
    if (H.cloneT > 0) { const c = OG.W() - H.x; x.globalAlpha = .45; x.fillStyle = "#8b4a1c"; x.fillRect(c - bw / 2 + 6, by - 12, bw - 12, 36); x.font = "26px serif"; x.fillText(HERO.icon, c, by - 28); x.globalAlpha = 1; }
    if (H.invT > 0 || H.fortT > 0) { x.strokeStyle = H.fortT > 0 ? "#ffd84acc" : "#fff8"; x.lineWidth = 3; x.beginPath(); x.arc(H.x, by - 10, bw / 2 + 24, Math.PI, 2 * Math.PI); x.stroke(); }
    if (H.vortexT > 0) { x.strokeStyle = "#ffb34766"; x.lineWidth = 2; x.setLineDash([6, 8]); x.beginPath(); x.arc(H.x, by, H.vortexR, Math.PI, 2 * Math.PI); x.stroke(); x.setLineDash([]); }
    else if (D.magnet || H.magT > 0) { x.strokeStyle = H.magT > 0 ? "#80d8ff66" : "#80d8ff22"; x.beginPath(); x.arc(H.x, by, D.magnet + (H.magT > 0 ? 120 : 0) + 40, Math.PI, 2 * Math.PI); x.stroke(); }
    if (H.shield > 0) { x.strokeStyle = "#80d8ffcc"; x.lineWidth = 4; x.beginPath(); x.ellipse(H.x, by - 4, bw / 2 + 18, 44, 0, Math.PI, 2 * Math.PI); x.stroke(); x.font = "16px system-ui"; x.fillStyle = "#80d8ff"; x.fillText("🛡×" + H.shield, H.x, by - 58); }
    x.fillStyle = "#8b4a1c"; x.beginPath(); x.moveTo(H.x - bw / 2, by - 12); x.lineTo(H.x + bw / 2, by - 12); x.lineTo(H.x + bw / 2 - 12, by + 26); x.lineTo(H.x - bw / 2 + 12, by + 26); x.closePath(); x.fill();
    x.strokeStyle = "#c97a3a"; x.lineWidth = 3; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(H.x - bw / 2 + 6, by - 12 + i * 9); x.lineTo(H.x + bw / 2 - 6, by - 12 + i * 9); x.stroke(); }
    x.fillStyle = S.buffs.wide ? "#ffd84a" : HERO.col; x.fillRect(H.x - bw / 2 - 4, by - 18, bw + 8, 8);
    x.font = "26px serif"; x.fillText(HERO.icon, H.x, by - 28);
    if (H.x2T > 0 || S.buffs.x2) { x.font = "bold 14px system-ui"; x.fillStyle = "#ffd84a"; x.fillText("×2", H.x + bw / 2 + 12, by - 20); }
  }
  for (const f of S.fx) { x.globalAlpha = 1 - f.a / .6; x.fillStyle = f.col; x.fillRect(f.x, f.y, 4, 4); }
  for (const t of S.txt) { x.globalAlpha = 1 - t.a; x.fillStyle = t.col; x.font = `bold ${t.size}px system-ui`; x.fillText(t.t, t.x, t.y); }
  x.globalAlpha = 1;
  if (S.anom === "fog" && H) {
    const r = x.createRadialGradient(H.x, by, 80, H.x, by, 260); r.addColorStop(0, "rgba(8,12,24,0)"); r.addColorStop(1, "rgba(8,12,24,.93)");
    x.fillStyle = r; x.fillRect(0, 0, W, Hh);
  }
  // banners
  S.msg.forEach((m, i) => { x.globalAlpha = Math.min(1, 2.6 - m.a); let fs = 19; x.font = `bold ${fs}px system-ui`; while (fs > 11 && x.measureText(m.t).width > W - 16) { fs--; x.font = `bold ${fs}px system-ui`; } x.fillStyle = "#000a"; x.fillText(m.t, W / 2 + 1, 222 + i * 28 + 1); x.fillStyle = m.col; x.fillText(m.t, W / 2, 222 + i * 28); });
  x.globalAlpha = 1; x.restore();
}

// ---------- HUD ----------
let hudT = 0;
function hud() {
  $("h-score").textContent = `🍊 ${S.score}`; $("h-gold").textContent = `💰 ${Math.floor(S.gold)}`;
  $("h-wave").textContent = S.phase === "wave" ? `Хвиля ${S.wave} · ${Math.max(0, Math.ceil(S.waveLen - S.waveT))} с` : S.phase === "shop" ? `Перерва` : S.phase === "base" ? "📍 База Д.Білла" : S.phase === "ribase" ? "📍 База RI" : "";
  $("b-hp").style.width = (100 * H.hp / D.maxHp) + "%"; $("t-hp").textContent = `${Math.ceil(H.hp)} / ${D.maxHp}`;
  $("b-mp").style.width = (100 * H.mana / D.maxMana) + "%"; $("t-mp").textContent = `${Math.floor(H.mana)} / ${D.maxMana}`;
  $("h-lvl").textContent = H.lvl; $("b-xp").style.width = (H.lvl >= MAX_LVL ? 100 : 100 * H.xp / xpNeed(H.lvl)) + "%";
  const chips = [];
  for (const k in S.buffs) chips.push(`<span class="chip">${BUFFS[k].e} ${Math.ceil(S.buffs[k])}</span>`);
  if (S.anom) chips.push(`<span class="chip an">${ANOMALIES[S.anom].e} ${ANOMALIES[S.anom].n} ${Math.ceil(S.anomT)}</span>`);
  if (S.combo >= 8) chips.push(`<span class="chip cb">🔥 ×${comboMul()}</span>`);
  $("chips").innerHTML = chips.join("");
  for (const w in WEAPONS) {
    const b = document.querySelector(`.sk[data-w="${w}"]`); if (!b) continue;
    const hot = w === "fire" ? H.heat : 0; b.querySelector(".heat i").style.width = hot + "%";
    b.classList.toggle("over", w === "fire" && H.overheat > 0); b.querySelector(".cdn").textContent = w === "fire" && H.overheat > 0 ? "🥵" : "";
  }
  for (const s of SKILLS) {
    const b = document.querySelector(`.sk[data-k="${s.k}"]`); if (!b) continue;
    const l = H.sk[s.k], cd = H.cd[s.k], full = s.cd[l] || 1, m = s.mode;
    b.classList.toggle("off", !l || (m === "toggle" || m === "hold" ? H.mana < (s.drain[l] || 0) * .2 : m !== "passive" && H.mana < s.mana[l])); b.classList.toggle("can", canLearn(s.k));
    b.classList.toggle("ton", !!H.tog[s.k]); b.classList.toggle("hold", !!H.hold[s.k]);
    if (m === "mash") b.querySelector(".heat i").style.width = (l ? 100 * (H.mash[s.k] || 0) / s.need[l] : 0) + "%";
    b.querySelector(".cdv").style.background = cd > 0 ? `conic-gradient(#000a ${360 * cd / (full * (1 - D.cdr))}deg, transparent 0)` : "none";
    b.querySelector(".cdn").textContent = cd > 0 ? Math.ceil(cd) : "";
  }
}
const slots = () => S.chapter >= 2 ? [{ w: "ice" }, { w: "fire" }, { k: "q" }, { k: "r" }] : SKILLS.map(s => ({ k: s.k }));
function renderSkills() {
  $("skills").innerHTML = slots().map(sl => {
    if (sl.w) { const W = WEAPONS[sl.w]; return `<button class="sk wp" data-w="${sl.w}"><span class="ic">${W.icon}</span><span class="key">${W.key}</span>
      <span class="heat"><i></i></span><span class="cdv"></span><span class="cdn"></span></button>`; }
    const s = SKILLS.find(q => q.k === sl.k), l = H.sk[s.k];
    const m = s.mode, mc = !l ? "" : m === "passive" ? "" : m === "toggle" || m === "hold" ? s.drain[l] + "/с" : s.mana[l];
    return `<button class="sk m-${m}" data-k="${s.k}"><span class="ic">${s.icon}</span><span class="key">${s.key}</span>${MODE_TAG[m] ? `<span class="tag">${MODE_TAG[m]}</span>` : ""}
      ${m === "mash" ? `<span class="heat"><i></i></span>` : ""}<span class="mc">${mc}</span><span class="pips">${"●".repeat(l)}${"○".repeat(s.max - l)}</span>
      <span class="cdv"></span><span class="cdn"></span><span class="up">+</span></button>`;
  }).join("");
  document.querySelectorAll(".sk[data-k]").forEach(b => {
    const k = b.dataset.k, s = SKILLS.find(q => q.k === k);
    b.addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault();
      if (canLearn(k) && (e.target.classList.contains("up") || !H.sk[k])) { learn(k); return; }
      if (s.mode === "hold") { if (!H.sk[k] || sealed(k) || S.phase !== "wave") return; try { b.setPointerCapture(e.pointerId); } catch (_) {} H.hold[k] = true; return; }
      cast(k); });
    if (s.mode === "hold") ["pointerup", "pointercancel", "lostpointercapture"].forEach(ev => b.addEventListener(ev, () => { H.hold[k] = false; }));
  });
  document.querySelectorAll(".sk[data-w]").forEach(b => {
    const w = b.dataset.w, stop = e => { H.firing[w] = false; b.classList.remove("hold"); };
    b.addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {} if (S.phase === "wave" && !S.paused) { H.firing[w] = true; b.classList.add("hold"); } });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(ev => b.addEventListener(ev, stop));
  });
}

// ---------- shop ----------
const shopList = () => S.story.ri ? ARTIFACTS_RI.concat(ARTIFACTS) : ARTIFACTS;
function statVal(k) {
  return { spd: Math.round(D.spd) + " px/с", width: Math.round(D.width) + " px", magnet: Math.round(D.magnet) + " px", armor: Math.round(D.armorRed * 100) + "% захисту",
           luck: Math.round(D.luck), vit: D.maxHp + " HP" }[k];
}
function artCard(a, act) {
  const col = a.random ? RARITY[a.rarity].c : "#ffffff22";
  return `<div class="art" style="border-color:${col}"><div class="ai">${a.icon}</div><div class="ad"><b style="color:${a.random ? col : "#fff"}">${a.name}</b>
    ${a.random ? `<i style="color:${col}">${RARITY[a.rarity].n}${a.chaos ? " · хаотичний" : ""}</i>` : ""}<small>${a.desc}</small></div>${act}</div>`;
}
function renderShop() {
  const tabs = [["shop", "🛒 Крамниця"], ["stats", `📊 Атрибути${H.stp ? " (" + H.stp + ")" : ""}`], ["skills", `✨ Навички${H.sp ? " (" + H.sp + ")" : ""}`]];
  let body = "";
  if (S.tab === "shop") {
    const inv = Array.from({ length: INV }, (_, i) => H.inv[i]);
    body += `<div class="inv">${inv.map((a, i) => a ? `<button class="slot ${S.sellArm === i ? "arm" : ""}" data-sell="${i}" title="${a.name}">${a.icon}${S.sellArm === i ? `<em>продати +${Math.round(a.price / 2)}</em>` : ""}</button>` : `<div class="slot empty"></div>`).join("")}</div>
      <div class="hint2">Торкнись предмета в інвентарі двічі, щоб продати за 50%</div>
      <h4>🎲 Випадкові артефакти <button class="mini" data-reroll="1">🔄 ${15 + S.rerolls * 10} 💰</button></h4>`;
    S.offers.forEach((a, i) => { body += a.sold ? `<div class="art sold">Продано ✅</div>` : artCard(a, `<button class="buy" data-ro="${i}" ${S.gold < a.price || H.inv.length >= INV ? "disabled" : ""}>${a.price} 💰</button>`); });
    body += `<h4>🏪 Артефакти</h4>`;
    if (S.story.ri) body += `<h4>🦾 Технології RI та DEFENCE</h4>`;
    shopList().forEach((a, i) => { if (S.story.ri && i === ARTIFACTS.length) body += `<h4>🏪 Класика</h4>`; body += artCard(a, `<button class="buy" data-fa="${i}" ${S.gold < a.price || H.inv.length >= INV ? "disabled" : ""}>${a.price} 💰</button>`); });
  } else if (S.tab === "stats") {
    body += `<div class="hint2">Очки характеристик: <b>${H.stp}</b> (+2 за рівень)</div>`;
    for (const s of STATS) body += `<div class="row"><span class="ri">${s.icon}</span><span class="rd"><b>${s.name}</b> <i>${H.pts[s.k]}</i><small>${s.per} · зараз: ${statVal(s.k)}</small></span>
      <button class="plus" data-st="${s.k}" ${H.stp ? "" : "disabled"}>+</button></div>`;
  } else {
    body += `<div class="hint2">Очки навичок: <b>${H.sp}</b>. Рівень навички L доступний з рівня героя 2L−1, ульта — з 6 / 12 / 18</div>`;
    if (S.chapter >= 2) body += `<h4>🔫 Зброя (від Д.Білла)</h4>` + Object.values(WEAPONS).map(W => `<div class="row"><span class="ri">${W.icon}</span><span class="rd"><b>${W.name}</b><small>${W.desc}. Затисни кнопку — стріляє, кулі самонаводяться</small></span></div>`).join("") + `<h4>✨ Навички</h4>`;
    for (const s of SKILLS) {
      const l = H.sk[s.k], nxt = Math.min(s.max, l + 1);
      if (sealed(s.k)) { body += `<div class="row" style="opacity:.55"><span class="ri">${s.icon}</span><span class="rd"><b>${s.key} · ${s.name}</b> <i>🔒</i><small>Запечатано: повернеться в наступному розділі (рівень ${l} збережено)</small></span></div>`; continue; }
      body += `<div class="row"><span class="ri">${s.icon}</span><span class="rd"><b>${s.key} · ${s.name}</b> <i>${"●".repeat(l)}${"○".repeat(s.max - l)}</i>
        <small><em class="mt mt-${s.mode}">${MODE_UA[s.mode]}</em> ${l < s.max ? (l ? "Далі: " : "") + s.desc(nxt) : s.desc(l)}${s.mode === "passive" ? "" : s.mode === "toggle" || s.mode === "hold" ? ` · ${s.drain[nxt]} мани/с` : ` · мана ${s.mana[nxt]}, перезарядка ${s.cd[nxt]} с`}</small></span>
        <button class="plus" data-sk="${s.k}" ${canLearn(s.k) ? "" : "disabled"}>+</button></div>`;
    }
  }
  const base = S.phase === "base" || S.phase === "ribase";
  $("shop").innerHTML = `<div class="sp"><div class="sh-h">${base ? `<div><b>${S.phase === "ribase" ? "🏪 Крамниця бази Robotics Industrials" : "🛠 Майстерня Д.Білла"}</b><small>Тут час не тисне — готуйся спокійно</small></div>`
    : `<div><b>✅ Хвиля ${S.wave} пройдена</b><small>+${S.lastBonus} 💰 бонус · HP +30% · мана повна</small></div>
    <div class="sh-t">⏱ <span id="sh-t">${Math.ceil(S.shopT)}</span></div>`}</div>
    <div class="sh-s">💰 <b>${Math.floor(S.gold)}</b> · ❤️ ${Math.ceil(H.hp)}/${D.maxHp} · 🎚 рівень ${H.lvl}</div>
    <div class="tabs">${tabs.map(([k, n]) => `<button data-tab="${k}" class="${S.tab === k ? "on" : ""}">${n}</button>`).join("")}</div>
    <div class="sb">${body}</div>${base ? `<button class="go" data-back="1">⬅️ Назад на базу</button>` : `<button class="go" data-go="1">⚔️ До бою (хвиля ${S.wave + 1})</button>`}</div>`;
}
$("shop").addEventListener("pointerdown", e => e.stopPropagation());
$("shop").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if (d.tab) { S.tab = d.tab; S.sellArm = null; }
  else if (d.go) { startWave(); return; }
  else if (d.back) { $("shop").style.display = "none"; if (S.phase === "ribase") riHud(); else renderHub(); hud(); return; }
  else if (d.st && H.stp > 0) { H.pts[d.st]++; H.stp--; const hp = D.maxHp; derive(); if (d.st === "vit") H.hp += D.maxHp - hp; }
  else if (d.sk) learn(d.sk);
  else if (d.fa != null || d.ro != null) {
    const a = d.fa != null ? shopList()[+d.fa] : S.offers[+d.ro];
    if (S.gold >= a.price && H.inv.length < INV && !a.sold) {
      S.gold -= a.price; H.inv.push({ ...a }); if (d.ro != null) a.sold = true;
      const hp = D.maxHp; derive(); if (a.mods.hp > 0) H.hp += D.maxHp - hp; OG.vibe(15);
    }
  }
  else if (d.reroll) { const c = 15 + S.rerolls * 10; if (S.gold >= c) { S.gold -= c; S.rerolls++; S.offers = [genArtifact(D.luck, S.wave), genArtifact(D.luck, S.wave)]; } }
  else if (d.sell != null) {
    const i = +d.sell;
    if (S.sellArm === i) { const a = H.inv.splice(i, 1)[0]; S.gold += Math.round(a.price / 2); S.sellArm = null; derive(); }
    else S.sellArm = i;
  }
  renderShop(); hud();
});

// ---------- save / load ----------
const SAVE_KEY = "og_catch_save_v1";
const CP_KEY = "og_catch_cp_v1";
function snapshot(where) {
  return { v: 1, t: Date.now(), where,
    S: { wave: S.wave, score: S.score, gold: S.gold, chapter: S.chapter, story: S.story, stats: S.stats, offers: S.offers, lastBonus: S.lastBonus || 0 },
    H: { hero: HERO.id, lvl: H.lvl, xp: H.xp, sp: H.sp, stp: H.stp, pts: H.pts, sk: H.sk, hp: H.hp, mana: H.mana, inv: H.inv } };
}
function saveGame(where) {
  try {
    const snap = snapshot(where);
    localStorage.setItem(SAVE_KEY, JSON.stringify(snap));
    let cp = false;
    if (S.wave % 3 === 0 || where !== "shop") {
      const all = loadCps(); all[`${String(S.wave).padStart(3, "0")}-${where}`] = snap;
      const keys = Object.keys(all).sort(); while (keys.length > 15) delete all[keys.shift()];
      localStorage.setItem(CP_KEY, JSON.stringify(all)); cp = true;
    }
    float(cp ? "📍 Контрольна точка" : "💾", OG.W() - (cp ? 90 : 24), 70, "#7CFC9A", cp ? 15 : 18);
  } catch (e) {}
}
function loadCps() { try { return JSON.parse(localStorage.getItem(CP_KEY)) || {}; } catch (e) { return {}; } }
function cpButtons(max) {
  const all = loadCps(), keys = Object.keys(all).sort().reverse().slice(0, max);
  if (!keys.length) return "";
  return `<div class="cps"><div class="cph">📍 Контрольні точки</div>${keys.map(k => `<button class="cpb" data-cp="${k}">${all[k].where === "base" ? "🛠 " : all[k].where === "ribase" ? "🦾 " : "🌊 "}${saveLabel(all[k])}</button>`).join("")}</div>`;
}
function bindCps(root) {
  root.querySelectorAll("[data-cp]").forEach(b => b.onclick = e => { e.stopPropagation(); const sv = loadCps()[b.dataset.cp]; if (sv) { localStorage.setItem(SAVE_KEY, JSON.stringify(sv)); resume(sv); } });
}
function loadSave() { try { const v = JSON.parse(localStorage.getItem(SAVE_KEY)); return v && v.v === 1 ? v : null; } catch (e) { return null; } }
function saveLabel(sv) { return `${(HEROES[sv.H.hero] || HEROES.orange).icon} розділ ${sv.S.chapter} · хвиля ${sv.S.wave} · рівень ${sv.H.lvl}${sv.where === "base" ? " · база Д.Білла" : sv.where === "ribase" ? " · база Robotics Industrials" : ""}`; }
function resume(sv) {
  setHero(sv.H.hero || "orange"); newRun(); Object.assign(S, sv.S); Object.assign(H, sv.H); derive(); H.hp = Math.min(H.hp, D.maxHp);
  OG.hide(); renderSkills();
  if (sv.where === "base") resumeBase();
  else if (sv.where === "ribase") resumeRI();
  else { S.phase = "shop"; S.shopT = SHOP_T; S.tab = H.sp > 0 && slots().some(q => q.k && canLearn(q.k)) ? "skills" : H.stp > 0 ? "stats" : "shop"; if (!S.offers.length) S.offers = [genArtifact(D.luck, S.wave), genArtifact(D.luck, S.wave)]; renderShop(); $("shop").style.display = "flex"; }
  banner("💾 Гру завантажено", "#7CFC9A"); hud();
}

// ---------- game over / loop / input ----------
function gameOver() {
  if (S.phase === "over") return;
  S.phase = "over"; H.hp = 0;
  const extra = `<div class="sub">Розділ ${S.chapter} · хвиля ${S.wave} · рівень ${H.lvl} · спіймано ${S.stats.caught} · босів ${S.stats.bosses}</div>`;
  const sv = loadSave();
  const cont = sv ? `<button id="cont" class="alt">↩️ З останнього збереження<br><small style="font-weight:400">${saveLabel(sv)}</small></button>` : "";
  setTimeout(() => {
    OG.gameOver("catch", "🍊 Мандаринопад", S.score + (S.wave - 1) * 25, extra + cont + cpButtons(4), () => showStart());
    const c = document.getElementById("cont"); if (c) c.onclick = e => { e.stopPropagation(); resume(sv); };
    const ag = document.getElementById("again"); if (ag) { ag.textContent = "🆕 Нова гра з нуля"; ag.classList.add("ghost"); }
    bindCps($("ov"));
  }, 700);
}
function loop(t) {
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
  step(dt); draw();
  if ((hudT -= dt) <= 0) { hudT = .1; hud(); }
  requestAnimationFrame(loop);
}
function move(cx) { if (H) H.tx = cx; }
$("c").addEventListener("pointermove", e => move(e.clientX));
$("c").addEventListener("pointerdown", e => move(e.clientX));
addEventListener("keydown", e => {
  const k = e.key.toLowerCase(), map = { q: "q", w: "w", e: "e", r: "r", "й": "q", "ц": "w", "у": "e", "к": "r" };
  if (map[k] && !(S.chapter >= 2 && sealed(map[k]))) { const sk = SKILLS.find(q => q.k === map[k]);
    if (sk.mode === "hold") { if (H.sk[map[k]] && S.phase === "wave") H.hold[map[k]] = true; } else if (!(e.repeat && (sk.mode === "mash" || sk.mode === "toggle"))) cast(map[k]); }
  const wk = { a: "ice", "ф": "ice", s: "fire", "і": "fire", "ы": "fire" }[k];
  if (wk && S.chapter >= 2 && S.phase === "wave") H.firing[wk] = true;
  if (e.key === "ArrowLeft") move(H.x - 80); if (e.key === "ArrowRight") move(H.x + 80);
  if (e.key === "Escape") togglePause();
});
addEventListener("keyup", e => { const hk = { q: "q", w: "w", e: "e", r: "r", "й": "q", "ц": "w", "у": "e", "к": "r" }[e.key.toLowerCase()]; if (hk && H) H.hold[hk] = false; const wk = { a: "ice", "ф": "ice", s: "fire", "і": "fire", "ы": "fire" }[e.key.toLowerCase()]; if (wk) H.firing[wk] = false; });
function togglePause() {
  if (S.phase !== "wave" || S.inDialog) return;
  S.paused = !S.paused;
  if (S.paused) {
    const o = OG.overlay(`<div class="card"><h2>⏸ Пауза</h2><p>Хвиля ${S.wave} · рівень ${H.lvl}</p><button id="res">▶️ Продовжити</button><button id="quit" class="alt">🏳️ Завершити гру</button></div>`);
    o.querySelector("#res").onclick = e => { e.stopPropagation(); togglePause(); };
    o.querySelector("#quit").onclick = e => { e.stopPropagation(); S.paused = false; OG.hide(); gameOver(); };
  } else OG.hide();
}
$("h-pause").addEventListener("pointerdown", e => { e.stopPropagation(); togglePause(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && S && S.phase === "wave" && !S.paused) togglePause(); });

setHero(savedHero()); newRun(); renderSkills(); hud();
$("scene").addEventListener("pointerdown", e => e.stopPropagation());
$("field").addEventListener("pointerdown", e => e.stopPropagation());
$("field").addEventListener("click", () => tapDialog());
$("ri").addEventListener("pointerdown", e => {
  e.stopPropagation();
  if ($("ri").classList.contains("talk")) return;
  if (e.target.closest(".riact")) { riAction(); return; }
  RI.tx = clamp(RI.cam + e.clientX, 40, RI.w - 40);
});
$("ri").addEventListener("click", e => { if ($("ri").classList.contains("talk")) tapDialog(); });
$("scene").addEventListener("click", e => { const b = e.target.closest("[data-h]"); if (b) hubAction(b.dataset.h); else tapDialog(); });
function heroCard(h, on) { return `<button class="hero ${on ? "on" : ""}" data-hero="${h.id}"><span class="hi">${h.icon}</span><b>${h.name.split(" ")[0]}</b></button>`; }
function heroInfo(h) {
  const bar = (n, v, max, c) => `<div class="st"><span>${n}</span><div class="sb2"><i style="width:${Math.min(100, 100 * v / max)}%;background:${c}"></i></div><em>${v}</em></div>`;
  return `<div class="hinfo"><div class="hh"><span class="hbig">${h.icon}</span><div><b>${h.name}</b><small>${h.role}</small><small class="pv">◆ ${h.passive}</small></div></div>
  ${bar("HP", h.base.hp, 160, "#ff5a6e")}${bar("MANA", h.base.mana, 150, "#40c4ff")}${bar("SPD", h.base.spd, 950, "#69f0ae")}${bar("BASKET", h.base.width, 120, "#ffd740")}
  <div class="hsk">${h.skills.map(q => `<div class="hsr"><span class="hsi">${q.icon}</span><div><b>${q.key} · ${q.name}</b> <em class="mt mt-${q.mode}">${MODE_UA[q.mode]}${q.ult ? " · ульта" : ""}</em><small>${q.desc(1)}</small></div></div>`).join("")}</div></div>`;
}
function showStart() {
  let sel = savedHero(); setHero(sel); newRun(); renderSkills(); hud();
  const sv = loadSave();
  const o = OG.overlay(`<div class="card wide"><h1>🍊 Мандаринопад</h1><h3>Legends</h3>
<p class="tagline">Лови мандарини кошиком, качай героя до <b>30 рівня</b>, виживай хвилями. Навички: <em class="mt mt-active">активна</em> <em class="mt mt-passive">пасивна</em> <em class="mt mt-toggle">перемикач</em> <em class="mt mt-hold">затиснути</em> <em class="mt mt-mash">клікер</em></p>
${sv ? `<button id="cont">▶️ Продовжити<br><small style="font-weight:400">${saveLabel(sv)}</small></button>` : ""}
<div class="cph">// ОБЕРИ ГЕРОЯ · ${Object.keys(HEROES).length} доступно</div><div class="heroes">${Object.values(HEROES).map(h => heroCard(h, h.id === sel)).join("")}</div><div id="hinfo">${heroInfo(HERO)}</div>
<button id="go" class="${sv ? "alt" : ""}">🆕 Нова гра: ${HERO.icon} ${HERO.name}</button>
<a href="../arena/${location.search}" style="text-decoration:none"><button class="arena-btn">🏟 АРЕНА · новий режим<br><small style="font-weight:400">виживання 10 хв · еволюції зброї · Великий Хімік</small></button></a>
${cpButtons(6)}<div class="hint">💾 Гра зберігається після кожної хвилі · 📍 контрольна точка кожні 3 хвилі · сюжет однаковий для всіх героїв</div></div>`);
  o.querySelectorAll("[data-hero]").forEach(b => b.onclick = e => {
    e.stopPropagation(); sel = b.dataset.hero; setHero(sel);
    o.querySelectorAll("[data-hero]").forEach(q => q.classList.toggle("on", q === b));
    o.querySelector("#go").textContent = `🆕 Нова гра: ${HERO.icon} ${HERO.name}`;
    o.querySelector("#hinfo").innerHTML = heroInfo(HERO);
  });
  bindCps(o);
  o.querySelector("#go").onclick = e => { e.stopPropagation(); setHero(sel); newRun(); renderSkills(); startWave(); };
  if (o.querySelector("#cont")) o.querySelector("#cont").onclick = e => { e.stopPropagation(); resume(loadSave()); };
}
showStart();
requestAnimationFrame(loop);
