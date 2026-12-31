// Мандаринопад: Legends — wave-based catcher with hero levels (1–30), Q/W/E/R skills, shop + random artifacts, buffs and anomalies.
const x = OG.canvas("c");
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const MAX_LVL = 30, INV = 6, SHOP_T = 15;
const xpNeed = l => Math.round(10 + 6 * l + .6 * l * l);
let S = null, H = null, D = {}, last = 0;
const snow = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.2, v: .02 + Math.random() * .05 }));

// ---------- state ----------
function newRun() {
  S = { phase: "intro", wave: 0, waveT: 0, waveLen: 30, items: [], fx: [], txt: [], score: 0, gold: 0, spawnT: 0, combo: 0,
        buffs: {}, anom: null, anomT: 0, boss: null, shopT: 0, offers: [], rerolls: 0, tab: "shop", paused: false,
        stats: { caught: 0, dyn: 0, bosses: 0, anoms: 0 }, hole: null, wind: 0, sellArm: null, msg: [], chapter: 1, story: {} };
  H = { x: OG.W() / 2, tx: OG.W() / 2, lvl: 1, xp: 0, sp: 1, stp: 0, pts: { spd: 0, width: 0, magnet: 0, armor: 0, luck: 0, vit: 0 },
        sk: { q: 0, w: 0, e: 0, r: 0 }, cd: { q: 0, w: 0, e: 0, r: 0 }, hp: 100, mana: 100, inv: [],
        shield: 0, shieldT: 0, vortexT: 0, vortexR: 0, slowT: 0, slowAmt: 0, x2T: 0, olivier: 0 };
  derive(); H.hp = D.maxHp; H.mana = D.maxMana;
}
function mods() {
  const m = {};
  for (const a of H.inv) for (const k in a.mods) m[k] = (m[k] || 0) + a.mods[k];
  return m;
}
function derive() {
  const m = mods(), p = H.pts, b = S.buffs;
  D = {
    spd: 700 * Math.max(.4, 1 + .06 * p.spd + (m.spd || 0)) * (b.haste ? 1.5 : 1),
    width: Math.min(OG.W() * .45, 96 * (1 + .04 * p.width + (m.width || 0)) * (b.wide ? 1.5 : 1)),
    magnet: 12 * p.magnet + (m.magnet || 0),
    armorRed: clamp((p.armor + (m.armor || 0)) * .05, -.3, .7),
    luck: 3 * p.luck + (m.luck || 0),
    maxHp: Math.round(Math.max(30, 100 + 10 * p.vit + (m.hp || 0))),
    maxMana: Math.round(100 + (m.mana || 0)),
    regen: m.regen || 0,
    mregen: Math.max(0, 2 + H.lvl * .1 + (m.mregen || 0)),
    cdr: clamp(m.cdr || 0, 0, .5), ultcdr: clamp(m.ultcdr || 0, 0, .5),
    xpMul: 1 + (m.xp || 0), goldMul: 1 + (m.gold || 0),
    sparkle: m.sparkle || 0, defuse: clamp(m.defuse || 0, 0, .8), olivier: m.olivier || 0, anomMul: 1 + (m.anom || 0)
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
const skillsMaxed = () => SKILLS.every(s => H.sk[s.k] >= s.max);
function canLearn(k) {
  const s = SKILLS.find(s => s.k === k), l = H.sk[k];
  if (H.sp <= 0 || l >= s.max) return false;
  return s.ult ? H.lvl >= ULT_LVL[l] : H.lvl >= 2 * l + 1;
}
function learn(k) { if (!canLearn(k)) return; H.sk[k]++; H.sp--; banner(`✨ ${SKILLS.find(s => s.k === k).name} → рівень ${H.sk[k]}`, "#ffd84a"); renderSkills(); if (S.phase === "shop") renderShop(); }

// ---------- skills ----------
function cast(k) {
  if (S.phase !== "wave" || S.paused) return;
  const s = SKILLS.find(s => s.k === k), l = H.sk[k];
  if (!l) { if (canLearn(k)) learn(k); else banner("Навичку ще не вивчено", "#ff8a80"); return; }
  if (H.cd[k] > 0) return;
  const cost = s.mana[l]; if (H.mana < cost) { banner("Не вистачає мани 💧", "#80d8ff"); return; }
  H.mana -= cost; H.cd[k] = s.cd[l] * (1 - D.cdr) * (s.ult ? 1 - D.ultcdr : 1);
  const by = basketY();
  if (k === "q") { H.vortexT = s.dur[l]; H.vortexR = s.rad[l]; burst(H.x, by, "#ffb347", 16); }
  if (k === "w") { H.shield = s.blocks[l]; H.shieldT = s.dur[l]; burst(H.x, by, "#80d8ff", 16); }
  if (k === "e") { H.slowT = s.dur[l]; H.slowAmt = s.amt[l]; banner("⏳ Час сповільнився", "#b3e5fc"); }
  if (k === "r") {
    let n = 0;
    for (const o of S.items) if (o.bad && !o.done) { o.done = true; n++; S.gold += 3; burst(o.x, o.y, "#ffd84a", 14); }
    if (S.boss) hitBoss(s.boss[l]);
    for (let i = 0; i < s.rain[l]; i++) spawn("man", { x: 30 + Math.random() * (OG.W() - 60), y: -30 - Math.random() * 260, vy: 170, rain: true });
    H.x2T = s.x2[l]; banner(`🎆 ФЕЄРВЕРК! ${n ? n + " динаміт(ів) → 💰" : ""}`, "#ffd84a"); OG.vibe(60);
  }
  renderSkills();
}

// ---------- spawning ----------
function weights() {
  const w = S.wave, L = D.luck;
  return [["man", 60], ["star", 5 + w * .4], ["gift", 3 + L * .05], ["heal", 2.2], ["crys", 2], ["buff", 2.5 + L * .04],
          ["anom", w >= 2 ? (2 + w * .25) * D.anomMul : 0], ["dyn", 12 + w * 2], ["bomb", w >= 4 ? 1 + w * .8 : 0]];
}
function pick() {
  if (S.anom === "storm") return Math.random() < .85 ? "man" : "dyn";
  const ws = weights(); let r = Math.random() * ws.reduce((a, b) => a + b[1], 0);
  for (const [k, v] of ws) if ((r -= v) < 0) return k;
  return "man";
}
function spawn(kind, o = {}) {
  const T = ITEMS[kind], W = OG.W();
  const it = { kind, ...T, x: o.x ?? 26 + Math.random() * (W - 52), y: o.y ?? -36, vx: 0,
               vy: o.vy ?? (150 + S.wave * 14 + Math.random() * 70) * (T.bad ? 1.08 : 1), rot: Math.random() * 6, vr: (Math.random() - .5) * 4, rain: o.rain };
  if (kind === "buff") { it.b = pickOne(Object.keys(BUFFS)); it.e = BUFFS[it.b].e; }
  S.items.push(it); return it;
}

// ---------- waves ----------
function startWave() {
  S.wave++; S.phase = "wave"; S.waveT = 0; S.items = []; S.spawnT = .5; S.combo = 0;
  S.waveLen = S.wave % 5 === 0 ? 45 : 24 + Math.min(16, S.wave);
  S.boss = S.wave % 5 === 0 ? { x: OG.W() / 2, dir: 1, hp: 25 + S.wave * 5, max: 25 + S.wave * 5, vol: 2 } : null;
  $("shop").style.display = "none"; OG.hide();
  banner(S.boss ? `☃️ Хвиля ${S.wave}: БОС — Злий Сніговик!` : `🌊 Хвиля ${S.wave}`, S.boss ? "#ff8a80" : "#fff");
  if (S.wave >= 3 && !S.boss && Math.random() < .25) { const a = pickOne(Object.keys(ANOMALIES)); startAnom(a, S.waveLen); banner(`🌀 Хаос-хвиля: ${ANOMALIES[a].n}`, "#ea80fc"); }
  renderSkills();
}
function endWave() {
  for (const o of S.items) if (o.bad) burst(o.x, o.y, "#999", 4);
  S.items = []; endAnom();
  if (S.boss) { banner("☃️ Сніговик утік… наступного разу!", "#ff8a80"); S.boss = null; }
  const gb = Math.round((10 + S.wave * 3) * D.goldMul); S.gold += gb; gainXP(6 * S.wave);
  H.hp = Math.min(D.maxHp, H.hp + D.maxHp * .3); H.mana = D.maxMana;
  for (const k in H.cd) H.cd[k] = 0; H.vortexT = H.shieldT = H.slowT = H.x2T = 0; H.shield = 0; S.buffs = {}; derive();
  if (!S.story.base1 && S.wave >= 7 && S.stats.bosses >= 1) { S.lastBonus = gb; enterBase(); return; }
  S.phase = "shop"; S.shopT = SHOP_T; S.rerolls = 0; S.tab = H.sp > 0 ? "skills" : H.stp > 0 ? "stats" : "shop";
  if (S.offers.length < 2 || S.offers.every(o => o.sold)) S.offers = [genArtifact(D.luck, S.wave), genArtifact(D.luck, S.wave)];
  S.lastBonus = gb; renderShop(); $("shop").style.display = "flex";
}
function hitBoss(n) {
  const b = S.boss; if (!b) return;
  b.hp -= n; float("−" + n, b.x, 178, "#ff8a80", 20);
  if (b.hp <= 0) {
    S.boss = null; S.stats.bosses++;
    const g = Math.round((60 + S.wave * 10) * D.goldMul); S.gold += g; gainXP(25 + S.wave * 5); S.score += 50 * S.wave;
    for (const o of S.items) if (o.bad) o.done = true;
    const art = genArtifact(D.luck + 30, S.wave, 2);
    if (H.inv.length < INV) { H.inv.push(art); derive(); banner(`🎁 Трофей: ${art.icon} ${art.name}`, RARITY[art.rarity].c); }
    else { S.gold += Math.round(art.price / 2); banner(`🎁 Трофей → +${Math.round(art.price / 2)} 💰 (повний інвентар)`, "#ffd84a"); }
    banner(`☃️ СНІГОВИКА ПЕРЕМОЖЕНО! +${g} 💰`, "#7CFC9A"); burst(OG.W() / 2, 150, "#ffffff", 40); OG.vibe(120);
    S.waveT = Math.max(S.waveT, S.waveLen - 3);
  }
}

// ---------- buffs / anomalies ----------
function addBuff(k) {
  const B = BUFFS[k];
  if (k === "reset") { for (const c in H.cd) H.cd[c] = 0; H.mana = Math.min(D.maxMana, H.mana + 50); banner("🔮 Навички оновлено, +50 мани", "#ea80fc"); return; }
  S.buffs[k] = B.d; derive(); banner(`${B.e} ${B.n} (${B.d} с)`, "#7CFC9A");
}
function startAnom(k, dur) {
  endAnom(); S.anom = k; S.anomT = dur || ANOMALIES[k].d; S.stats.anoms++;
  if (k === "wind") S.wind = (Math.random() < .5 ? -1 : 1) * (90 + S.wave * 6);
  if (k === "hole") S.hole = { x: 60 + Math.random() * (OG.W() - 120), y: OG.H() * .42, a: 0 };
  banner(`🌀 Аномалія: ${ANOMALIES[k].e} ${ANOMALIES[k].n}`, "#ea80fc"); OG.vibe(40);
}
function endAnom() { S.anom = null; S.anomT = 0; S.wind = 0; S.hole = null; }

// ---------- catching / damage ----------
function damage(base, px) {
  if (H.shield > 0) { H.shield--; S.gold += 3; float("🛡 +3💰", px, basketY() - 30, "#80d8ff"); burst(px, basketY(), "#80d8ff", 12); return; }
  if (Math.random() < D.defuse) { S.gold += 5; float("🧤 знешкоджено +5💰", px, basketY() - 30, "#ffd84a", 18); return; }
  const dmg = Math.round(base * (1 + S.wave * .04) * (1 - D.armorRed));
  H.hp -= dmg; S.combo = 0; S.shake = 12; OG.vibe(140); float("−" + dmg + " HP", px, basketY() - 30, "#ff5a3c", 24); burst(px, basketY(), "#ff5a3c", 16);
  if (H.hp <= 0) gameOver();
}
const comboMul = () => Math.min(3, 1 + Math.floor(S.combo / 8) * .25);
function caught(o) {
  o.done = true; const by = basketY();
  if (o.bad) { S.stats.dyn++; damage(o.dmg, o.x); return; }
  if (o.anom) { gainXP(5 + S.wave); S.gold += 2; float("🌀 стабілізовано", o.x, by - 30, "#ea80fc", 18); return; }
  if (o.heal) { H.hp = Math.min(D.maxHp, H.hp + o.heal); float("+" + o.heal + " HP", o.x, by - 30, "#7CFC9A"); return; }
  if (o.mana) { H.mana = Math.min(D.maxMana, H.mana + o.mana); float("+" + o.mana + " мани", o.x, by - 30, "#80d8ff"); return; }
  if (o.buff) { addBuff(o.b); return; }
  if (o.gift) {
    const r = Math.random();
    if (r < .45) { const g = Math.round((10 + S.wave * 2 + Math.random() * 15) * D.goldMul); S.gold += g; float("🎁 +" + g + " 💰", o.x, by - 30, "#ffd84a"); }
    else if (r < .75) { gainXP(12 + S.wave * 3); float("🎁 +досвід", o.x, by - 30, "#7CFC9A"); }
    else addBuff(pickOne(Object.keys(BUFFS)));
    return;
  }
  S.combo++; S.stats.caught++;
  const mul = comboMul() * (S.buffs.x2 ? 2 : 1) * (H.x2T > 0 ? 2 : 1);
  const p = Math.round(o.pts * mul); S.score += p;
  let g = o.gold * D.goldMul * (S.buffs.luck ? 2 : 1); if (Math.random() < D.luck / 200) { g *= 2; float("крит 💰", o.x + 30, by - 50, "#ffd84a", 16); }
  S.gold += g; gainXP(o.xp * (1 + S.wave * .12));
  if (S.boss && o.boss) hitBoss(o.boss);
  if (D.olivier && o.kind === "man" && ++H.olivier % 4 === 0) H.hp = Math.min(D.maxHp, H.hp + D.olivier);
  if (D.sparkle && Math.random() < D.sparkle) {
    const t = S.items.filter(i => i.bad && !i.done).sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0];
    if (t) { t.done = true; burst(t.x, t.y, "#ffd84a", 14); float("🎇", t.x, t.y, "#ffd84a"); }
  }
  float("+" + p, o.x, by - 30, o.pts > 1 ? "#ffd84a" : "#ffb347"); OG.vibe(10);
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
  if (S.phase === "shop") { S.shopT -= dt; $("sh-t").textContent = Math.max(0, Math.ceil(S.shopT)); if (S.shopT <= 0) startWave(); return; }
  if (S.phase !== "wave" || S.paused) return;

  S.waveT += dt;
  // timers
  for (const k in H.cd) H.cd[k] = Math.max(0, H.cd[k] - dt);
  let changed = false;
  for (const k in S.buffs) { S.buffs[k] -= dt; if (S.buffs[k] <= 0) { delete S.buffs[k]; changed = true; } }
  if (changed) derive();
  H.vortexT = Math.max(0, H.vortexT - dt); H.slowT = Math.max(0, H.slowT - dt); H.x2T = Math.max(0, H.x2T - dt);
  if ((H.shieldT -= dt) <= 0) H.shield = 0;
  if (S.anom && (S.anomT -= dt) <= 0) { banner(`✅ Аномалія ${ANOMALIES[S.anom].n} минула`, "#ccc"); endAnom(); }
  H.hp = Math.min(D.maxHp, H.hp + D.regen * dt); H.mana = Math.min(D.maxMana, H.mana + D.mregen * dt);

  // hero movement
  const target = S.anom === "invert" ? W - H.tx : H.tx, dx = target - H.x;
  H.x += Math.sign(dx) * Math.min(Math.abs(dx), D.spd * dt); H.x = clamp(H.x, D.width / 2, W - D.width / 2);

  // spawning
  S.spawnT -= dt;
  if (S.spawnT <= 0 && S.waveT < S.waveLen - 1.5) {
    spawn(pick()); S.spawnT = Math.max(.18, .8 - S.wave * .035) * (S.anom === "storm" ? .3 : 1);
  }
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
  const half = D.width / 2;
  for (const o of S.items) {
    if (o.done) continue;
    let vx = 0;
    const ddx = H.x - o.x, ddy = by - o.y, dist = Math.hypot(ddx, ddy);
    if (!o.bad) {
      if (H.vortexT > 0 && dist < H.vortexR) { vx += Math.sign(ddx) * Math.min(Math.abs(ddx) / dt, 520); o.y += 120 * dt; }
      else if (D.magnet && dist < D.magnet + 40) vx += Math.sign(ddx) * Math.min(Math.abs(ddx) / dt, 170);
    }
    if (S.wind) vx += S.wind;
    if (S.hole) {
      const hx = S.hole.x - o.x, hy = S.hole.y - o.y, hd = Math.hypot(hx, hy);
      if (hd < 240) { o.x += hx / hd * 210 * dt; o.y += hy / hd * 120 * dt; }
      if (hd < 24) { o.done = true; burst(o.x, o.y, "#9575cd", 8); continue; }
    }
    o.x = clamp(o.x + vx * dt, 14, W - 14); o.y += o.vy * dt * freeze * slow * (o.rain ? 1 : 1); o.rot += o.vr * dt;
    const reach = 18 * giant;
    if (o.y > by - reach - 6 && o.y < by + reach && Math.abs(o.x - H.x) < half + 8 * giant) { caught(o); continue; }
    if (o.y > Hh - 70) {
      o.done = true;
      if (o.anom) startAnom(pickOne(Object.keys(ANOMALIES)));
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
    const bw = D.width;
    if (H.vortexT > 0) { x.strokeStyle = "#ffb34766"; x.lineWidth = 2; x.setLineDash([6, 8]); x.beginPath(); x.arc(H.x, by, H.vortexR, Math.PI, 2 * Math.PI); x.stroke(); x.setLineDash([]); }
    else if (D.magnet) { x.strokeStyle = "#80d8ff22"; x.beginPath(); x.arc(H.x, by, D.magnet + 40, Math.PI, 2 * Math.PI); x.stroke(); }
    if (H.shield > 0) { x.strokeStyle = "#80d8ffcc"; x.lineWidth = 4; x.beginPath(); x.ellipse(H.x, by - 4, bw / 2 + 18, 44, 0, Math.PI, 2 * Math.PI); x.stroke(); x.font = "16px system-ui"; x.fillStyle = "#80d8ff"; x.fillText("🛡×" + H.shield, H.x, by - 58); }
    x.fillStyle = "#8b4a1c"; x.beginPath(); x.moveTo(H.x - bw / 2, by - 12); x.lineTo(H.x + bw / 2, by - 12); x.lineTo(H.x + bw / 2 - 12, by + 26); x.lineTo(H.x - bw / 2 + 12, by + 26); x.closePath(); x.fill();
    x.strokeStyle = "#c97a3a"; x.lineWidth = 3; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(H.x - bw / 2 + 6, by - 12 + i * 9); x.lineTo(H.x + bw / 2 - 6, by - 12 + i * 9); x.stroke(); }
    x.fillStyle = S.buffs.wide ? "#ffd84a" : "#e53935"; x.fillRect(H.x - bw / 2 - 4, by - 18, bw + 8, 8);
    x.font = "26px serif"; x.fillText("🤖", H.x, by - 28);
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
  $("h-wave").textContent = S.phase === "wave" ? `Хвиля ${S.wave} · ${Math.max(0, Math.ceil(S.waveLen - S.waveT))} с` : S.phase === "shop" ? `Перерва` : S.phase === "base" ? "📍 База Д.Білла" : "";
  $("b-hp").style.width = (100 * H.hp / D.maxHp) + "%"; $("t-hp").textContent = `${Math.ceil(H.hp)} / ${D.maxHp}`;
  $("b-mp").style.width = (100 * H.mana / D.maxMana) + "%"; $("t-mp").textContent = `${Math.floor(H.mana)} / ${D.maxMana}`;
  $("h-lvl").textContent = H.lvl; $("b-xp").style.width = (H.lvl >= MAX_LVL ? 100 : 100 * H.xp / xpNeed(H.lvl)) + "%";
  const chips = [];
  for (const k in S.buffs) chips.push(`<span class="chip">${BUFFS[k].e} ${Math.ceil(S.buffs[k])}</span>`);
  if (S.anom) chips.push(`<span class="chip an">${ANOMALIES[S.anom].e} ${ANOMALIES[S.anom].n} ${Math.ceil(S.anomT)}</span>`);
  if (S.combo >= 8) chips.push(`<span class="chip cb">🔥 ×${comboMul()}</span>`);
  $("chips").innerHTML = chips.join("");
  for (const s of SKILLS) {
    const b = document.querySelector(`.sk[data-k="${s.k}"]`), l = H.sk[s.k], cd = H.cd[s.k], full = s.cd[l] || 1;
    b.classList.toggle("off", !l || H.mana < s.mana[l]); b.classList.toggle("can", canLearn(s.k));
    b.querySelector(".cdv").style.background = cd > 0 ? `conic-gradient(#000a ${360 * cd / (full * (1 - D.cdr))}deg, transparent 0)` : "none";
    b.querySelector(".cdn").textContent = cd > 0 ? Math.ceil(cd) : "";
  }
}
function renderSkills() {
  $("skills").innerHTML = SKILLS.map(s => {
    const l = H.sk[s.k];
    return `<button class="sk" data-k="${s.k}"><span class="ic">${s.icon}</span><span class="key">${s.key}</span>
      <span class="mc">${l ? s.mana[l] : ""}</span><span class="pips">${"●".repeat(l)}${"○".repeat(s.max - l)}</span>
      <span class="cdv"></span><span class="cdn"></span><span class="up">+</span></button>`;
  }).join("");
  document.querySelectorAll(".sk").forEach(b => {
    b.addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); const k = b.dataset.k; if (canLearn(k) && (e.target.classList.contains("up") || !H.sk[k])) learn(k); else cast(k); });
  });
}

// ---------- shop ----------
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
    ARTIFACTS.forEach((a, i) => { body += artCard(a, `<button class="buy" data-fa="${i}" ${S.gold < a.price || H.inv.length >= INV ? "disabled" : ""}>${a.price} 💰</button>`); });
  } else if (S.tab === "stats") {
    body += `<div class="hint2">Очки характеристик: <b>${H.stp}</b> (+2 за рівень)</div>`;
    for (const s of STATS) body += `<div class="row"><span class="ri">${s.icon}</span><span class="rd"><b>${s.name}</b> <i>${H.pts[s.k]}</i><small>${s.per} · зараз: ${statVal(s.k)}</small></span>
      <button class="plus" data-st="${s.k}" ${H.stp ? "" : "disabled"}>+</button></div>`;
  } else {
    body += `<div class="hint2">Очки навичок: <b>${H.sp}</b>. Рівень навички L доступний з рівня героя 2L−1, ульта — з 6 / 12 / 18</div>`;
    for (const s of SKILLS) {
      const l = H.sk[s.k], nxt = Math.min(s.max, l + 1);
      body += `<div class="row"><span class="ri">${s.icon}</span><span class="rd"><b>${s.key} · ${s.name}</b> <i>${"●".repeat(l)}${"○".repeat(s.max - l)}</i>
        <small>${l < s.max ? (l ? "Далі: " : "") + s.desc(nxt) : s.desc(l)} · мана ${s.mana[nxt]}, перезарядка ${s.cd[nxt]} с</small></span>
        <button class="plus" data-sk="${s.k}" ${canLearn(s.k) ? "" : "disabled"}>+</button></div>`;
    }
  }
  const base = S.phase === "base";
  $("shop").innerHTML = `<div class="sp"><div class="sh-h">${base ? `<div><b>🛠 Майстерня Д.Білла</b><small>Тут час не тисне — готуйся спокійно</small></div>`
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
  else if (d.back) { $("shop").style.display = "none"; renderHub(); hud(); return; }
  else if (d.st && H.stp > 0) { H.pts[d.st]++; H.stp--; const hp = D.maxHp; derive(); if (d.st === "vit") H.hp += D.maxHp - hp; }
  else if (d.sk) learn(d.sk);
  else if (d.fa != null || d.ro != null) {
    const a = d.fa != null ? ARTIFACTS[+d.fa] : S.offers[+d.ro];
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

// ---------- game over / loop / input ----------
function gameOver() {
  if (S.phase === "over") return;
  S.phase = "over"; H.hp = 0;
  const extra = `<div class="sub">Розділ ${S.chapter} · хвиля ${S.wave} · рівень ${H.lvl} · спіймано ${S.stats.caught} · босів ${S.stats.bosses}</div>`;
  setTimeout(() => OG.gameOver("catch", "🍊 Мандаринопад", S.score + (S.wave - 1) * 25, extra, () => { newRun(); renderSkills(); startWave(); }), 700);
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
  if (map[k]) cast(map[k]);
  if (e.key === "ArrowLeft") move(H.x - 80); if (e.key === "ArrowRight") move(H.x + 80);
  if (e.key === "Escape") togglePause();
});
function togglePause() {
  if (S.phase !== "wave") return;
  S.paused = !S.paused;
  if (S.paused) {
    const o = OG.overlay(`<div class="card"><h2>⏸ Пауза</h2><p>Хвиля ${S.wave} · рівень ${H.lvl}</p><button id="res">▶️ Продовжити</button><button id="quit" class="alt">🏳️ Завершити гру</button></div>`);
    o.querySelector("#res").onclick = e => { e.stopPropagation(); togglePause(); };
    o.querySelector("#quit").onclick = e => { e.stopPropagation(); S.paused = false; OG.hide(); gameOver(); };
  } else OG.hide();
}
$("h-pause").addEventListener("pointerdown", e => { e.stopPropagation(); togglePause(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && S && S.phase === "wave" && !S.paused) togglePause(); });

newRun(); renderSkills(); hud();
$("scene").addEventListener("pointerdown", e => e.stopPropagation());
$("scene").addEventListener("click", e => { const b = e.target.closest("[data-h]"); if (b) hubAction(b.dataset.h); else tapDialog(); });
OG.overlay(`<div class="card wide"><h1>🍊 Мандаринопад</h1><h3>Legends</h3>
<p>Лови мандарини кошиком (веди пальцем), качай героя до <b>30 рівня</b> і виживай хвилями.</p>
<p class="l">🌀 <b>Q</b> вихор · 🛡 <b>W</b> щит · ⏳ <b>E</b> сповільнення · 🎆 <b>R</b> ульта (з 6 рівня)<br>
🍊 досвід і 💰 · ⭐ більше · 🎁 сюрприз · 🔋 HP · 💎 мана · ✨ бафи<br>
🧨💣 — шкода! · 🌀 спіймай аномалію, бо як впаде — буде хаос<br>
Між хвилями 15 с: крамниця, артефакти, характеристики. Кожна 5-та хвиля — бос ☃️</p>
<button id="go">▶️ Почати</button></div>`).querySelector("#go").onclick = e => { e.stopPropagation(); startWave(); };
requestAnimationFrame(loop);
