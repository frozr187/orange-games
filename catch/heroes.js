// Мандаринопад: 10 extra heroes. Skill modes: active (default), passive, toggle, hold, mash.
// Hooks (all optional): on(l) cast · tick(dt,l) per frame · pmods(l) stat mods · hit(dmg,px,l)->dmg · catchFx(o,l) · save(l)->bool · tap(l) mash tap
const HX = {
  bad: () => S.items.filter(o => (o.bad || o.anomDmg) && !o.done),
  kill(o, g = 2) { o.done = true; S.gold += g; burst(o.x, o.y, "#ffd84a", 10); },
  near(x0, y0, r) { return HX.bad().filter(o => Math.hypot(o.x - x0, o.y - y0) < r).sort((a, b) => Math.hypot(a.x - x0, a.y - y0) - Math.hypot(b.x - x0, b.y - y0))[0]; },
  hitAll(n, col = "#ffd84a") { n = Math.round(n); if (n <= 0) return; if (S.boss) hitBoss(Math.max(1, Math.round(n * .4))); for (const e of S.en.slice()) hurtEnemy(e, n, col); },
  hitNear(n, col) { const e = S.en.filter(q => !q.dead).sort((a, b) => b.y - a.y)[0]; if (e) hurtEnemy(e, n, col); else if (S.boss) hitBoss(Math.max(1, Math.round(n * .4))); },
  heal(n, txt) { n = Math.max(0, Math.round(n)); if (!n) return; H.hp = Math.min(D.maxHp, H.hp + n); float((txt || "+") + n + " HP", H.x, basketY() - 50, "#7CFC9A", 16); },
  fly(e, x0, y0, vx, vy, o = {}) { S.fly.push({ e, x: x0, y: y0, vx, vy, t: o.t || 4, r: o.r || 40, dmg: o.dmg || 0, size: o.size || 30, orbit: o.orbit, a: o.a || 0, R: o.R || 70, hit: new Set() }); },
  t(name, dur, end) { H.t[name] = dur; if (end) H.te[name] = end; },
  on: name => (H.t[name] || 0) > 0,
  acc(k, dt, every) { H.acc[k] = (H.acc[k] || 0) + dt; if (H.acc[k] >= every) { H.acc[k] = 0; return true; } return false; },
  by: () => basketY()
};
const Z = n => Array(n).fill(0);
const L4 = (...a) => [0, ...a];

Object.assign(HEROES, {
  tornado: { id: "tornado", icon: "🌪️", name: "Торнадо Вічності", role: "Відбиття і час", col: "#90a4ae",
    base: { hp: 110, spd: 720, width: 96, mana: 110 }, passive: "Шкода повертається назад — ворогам і тобі",
    skills: [
      { k: "q", key: "Q", icon: "🪞", name: "Дзеркальний вихор", max: 4, cd: L4(14, 13, 12, 11), mana: L4(35, 35, 40, 40), dur: L4(2.5, 3, 3.5, 4),
        desc: l => `${HEROES.tornado.skills[0].dur[l]} с уся шкода відбивається ×2 у ворогів і боса, тобі — 0`,
        on(l) { HX.t("mirror", this.dur[l]); banner("🪞 Дзеркало активне", "#cfd8dc"); },
        hit(d, px) { if (!HX.on("mirror")) return d; HX.hitAll(d * 2, "#cfd8dc"); float("🪞 відбито", px, HX.by() - 40, "#cfd8dc", 18); return 0; } },
      { k: "w", key: "W", icon: "🔁", name: "Відлуння", max: 4, mode: "passive", refl: L4(.15, .25, .35, .45),
        desc: l => `Пасивно: ${Math.round(HEROES.tornado.skills[1].refl[l] * 100)}% отриманої шкоди летить назад у ворога і повільно повертається тобі як HP`,
        hit(d, px, l) { const b = d * this.refl[l]; HX.hitNear(b * 3, "#b0bec5"); H.echo = (H.echo || 0) + b; return d; },
        tick(dt) { if (H.echo > 0) { const h = Math.min(H.echo, (H.echo * .5 + 2) * dt); H.echo -= h; H.hp = Math.min(D.maxHp, H.hp + h); } } },
      { k: "e", key: "E", icon: "👁️", name: "Око бурі", max: 4, mode: "hold", drain: L4(14, 13, 12, 11),
        desc: l => `Затисни: корисне затягує до кошика, небезпеки відкидає вбік (−${HEROES.tornado.skills[2].drain[l]} мани/с)`,
        tick(dt, l) { H.vortexT = Math.max(H.vortexT, .08); H.vortexR = Math.max(H.vortexR, 200 + 40 * l); const by = HX.by();
          for (const o of HX.bad()) if (Math.abs(o.x - H.x) < 160 && o.y > by - 340) o.x += Math.sign(o.x - H.x || 1) * 420 * dt; } },
      { k: "r", key: "R", icon: "🌪️", name: "Вічний торнадо", max: 3, ult: true, cd: L4(70, 60, 50), mana: L4(100, 110, 120), dur: L4(5, 6, 7), dmg: L4(30, 45, 65),
        quote: ["🌪️ «Все, що було — повернеться»", "🌪️ Час іде по колу. Ти — в центрі", "🌪️ Вічність: тепер з турбонаддувом"],
        desc: l => `Два торнадо кружляють довкола ${HEROES.tornado.skills[3].dur[l]} с, трощать небезпеки й б'ють на ${HEROES.tornado.skills[3].dmg[l]}. В кінці HP відмотується назад, якщо впало. Під час ульти не можна померти`,
        on(l) { H.rew = H.hp; const by = HX.by();
          HX.fly("🌪️", H.x, by - 60, 0, 0, { orbit: true, t: this.dur[l], r: 55, dmg: this.dmg[l], size: 46, a: 0, R: 90 });
          HX.fly("🌪️", H.x, by - 60, 0, 0, { orbit: true, t: this.dur[l], r: 55, dmg: this.dmg[l], size: 46, a: Math.PI, R: 90 });
          HX.t("eternal", this.dur[l], () => { if (H.hp < H.rew) { float("⏪ +" + Math.round(H.rew - H.hp) + " HP", H.x, HX.by() - 60, "#cfd8dc", 22); H.hp = H.rew; } banner("⏪ Час відмотано", "#cfd8dc"); }); },
        save() { if (HX.on("eternal")) { H.hp = 1; return true; } return false; } }
    ] },
  sysadmin: { id: "sysadmin", icon: "🧑‍💻", name: "Сисадмін Петрович", role: "Техпідтримка", col: "#26a69a",
    base: { hp: 95, spd: 690, width: 96, mana: 120 }, passive: "«Ви пробували вимкнути й увімкнути?»",
    skills: [
      { k: "q", key: "Q", icon: "⌨️", name: "Ctrl+Z", max: 4, mode: "mash", need: L4(6, 6, 5, 5), cd: L4(10, 9, 8, 7), mana: L4(30, 30, 35, 35), back: L4(3, 4, 5, 6),
        desc: l => `Клацай швидко ${HEROES.sysadmin.skills[0].need[l]} разів: скасовує всю шкоду за останні ${HEROES.sysadmin.skills[0].back[l]} с`,
        tap() { float(pickOne(["Ctrl", "Z", "Ctrl+Z", "⌨️"]), H.x + rnd(-40, 40), HX.by() - 70, "#80cbc4", 14); },
        on(l) { const t0 = S.clock - this.back[l]; let s = 0; H.log = H.log.filter(h => { if (h.t >= t0) { s += h.d; return false; } return true; });
          if (s) HX.heal(s, "⌨️ Ctrl+Z +"); else float("Нічого скасовувати 🤷", H.x, HX.by() - 60, "#80cbc4", 16); } },
      { k: "w", key: "W", icon: "🧱", name: "Файрвол", max: 4, mode: "toggle", drain: L4(6, 5.5, 5, 4.5), red: L4(.4, .5, .6, .7),
        desc: l => `Перемикач: поки увімкнено, шкода −${Math.round(HEROES.sysadmin.skills[1].red[l] * 100)}% (−${HEROES.sysadmin.skills[1].drain[l]} мани/с)`,
        hit(d, px, l) { if (!H.tog.w) return d; float("🧱 заблоковано", px, HX.by() - 50, "#80cbc4", 14); return d * (1 - this.red[l]); } },
      { k: "e", key: "E", icon: "🔄", name: "Автооновлення", max: 4, mode: "passive", every: L4(30, 26, 22, 18),
        desc: l => `Пасивно: кожні ${HEROES.sysadmin.skills[2].every[l]} с ставить «оновлення» — випадковий баф. Іноді оновлення… просто оновлюється`,
        tick(dt, l) { if (S.phase !== "wave" || !HX.acc("upd", dt, this.every[l])) return;
          if (Math.random() < .15) banner(pickOne(["🔄 Встановлення оновлення 1 з 847…", "🔄 Не вимикайте комп'ютер…", "🔄 Оновлення відкладено до 03:00"]), "#80cbc4");
          else { banner(`✅ Оновлення KB${Math.floor(rnd(1e6, 9e6))} встановлено`, "#80cbc4"); addBuff(pickOne(RANDOM_BUFFS)); } } },
      { k: "r", key: "R", icon: "💻", name: "sudo rm -rf /", max: 3, ult: true, cd: L4(75, 65, 55), mana: L4(100, 110, 120), dmg: L4(40, 60, 90),
        quote: ["💻 «Ой. Здається, видалив і бухгалтерію»", "💻 Permission granted. На жаль", "💻 Хто не робив бекапів — тепер робить"],
        desc: l => `Видаляє всі небезпеки й аномалію, б'є всіх на ${HEROES.sysadmin.skills[3].dmg[l]}`,
        on(l) { const b = HX.bad(); b.forEach(o => HX.kill(o, 3)); endAnom(); HX.hitAll(this.dmg[l], "#80cbc4"); banner(`💻 Видалено загроз: ${b.length}`, "#80cbc4"); } }
    ] },
  cat: { id: "cat", icon: "🐱", name: "Кіт Шредінгера", role: "Хаос і удача", col: "#ab47bc",
    base: { hp: 85, spd: 800, width: 90, mana: 100, luck: 15 }, passive: "+15 удачі. Одночасно живий і ні",
    skills: [
      { k: "q", key: "Q", icon: "📦", name: "Коробка", max: 4, cd: L4(10, 9, 8, 7), mana: L4(25, 25, 30, 30), dur: L4(1.5, 2, 2.5, 3),
        desc: l => `50/50: або невразливість ${HEROES.cat.skills[0].dur[l]} с, або телепорт і +${10 * l} 💰`,
        on(l) { if (Math.random() < .5) { H.invT = Math.max(H.invT, this.dur[l]); banner("📦 Кіт у коробці. Живий. Мабуть", "#ce93d8"); }
          else { S.gold += 10 * l; H.x = H.tx = rnd(60, OG.W() - 60); burst(H.x, HX.by(), "#ce93d8", 16); banner(`📦 Кота нема. Є +${10 * l} 💰`, "#ce93d8"); } } },
      { k: "w", key: "W", icon: "😼", name: "Дев'ять життів", max: 4, mode: "passive", lives: L4(1, 1, 2, 2),
        desc: l => `Пасивно: замість смерті відроджується з 30% HP — ${HEROES.cat.skills[1].lives[l]} раз(и) за хвилю`,
        save(l) { if (H.l9w !== S.wave) { H.l9w = S.wave; H.l9 = 0; } if (H.l9 >= this.lives[l]) return false;
          H.l9++; H.hp = D.maxHp * .3; H.invT = 2; banner(`😼 Мінус одне життя. Ще ${9 - (H.l9tot = (H.l9tot || 0) + 1)} з 9`, "#ce93d8"); return true; } },
      { k: "e", key: "E", icon: "😻", name: "Мурчання", max: 4, mode: "mash", need: L4(8, 8, 7, 6), cd: L4(8, 8, 7, 6), mana: L4(20, 20, 25, 25),
        desc: l => `Клацай швидко: кожен клік лікує ${l} HP, повний заряд — супермагніт 3 с і +${10 * l} HP`,
        tap(l) { HX.heal(l, "мур +"); }, on(l) { H.vortexT = 3; H.vortexR = 260; HX.heal(10 * l, "😻 +"); } },
      { k: "r", key: "R", icon: "⚛️", name: "Квантова суперпозиція", max: 3, ult: true, cd: L4(60, 55, 45), mana: L4(90, 100, 110), dur: L4(5, 6, 7),
        quote: ["⚛️ Кіт і тут, і там. Мандарини в шоці", "⚛️ Подивився — і хвильова функція колапснула", "⚛️ Два коти. Одна миска. Хаос"],
        desc: l => `${HEROES.cat.skills[3].dur[l]} с: другий кошик-копія, кожен мандарин рахується двічі, половину часу — невразливість`,
        on(l) { H.cloneT = this.dur[l]; HX.t("quantum", this.dur[l]); H.invT = Math.max(H.invT, this.dur[l] / 2); },
        catchFx(o) { if (HX.on("quantum") && o.kind === "man") { S.score += o.pts; S.gold += o.gold; } } }
    ] },
  granny: { id: "granny", icon: "👵", name: "Бабуся з олів'є", role: "Лікування й годування", col: "#ec407a",
    base: { hp: 130, spd: 600, width: 110, mana: 100, regen: .3 }, passive: "+0.3 HP/с. «Ти чого такий худий?»",
    skills: [
      { k: "q", key: "Q", icon: "🥗", name: "Тазик олів'є", max: 4, cd: L4(14, 13, 12, 11), mana: L4(35, 35, 40, 40), heal: L4(20, 30, 40, 50), dur: L4(3, 3.5, 4, 4.5),
        desc: l => `+${HEROES.granny.skills[0].heal[l]} HP і кошик-тазик ×1.5 на ${HEROES.granny.skills[0].dur[l]} с`,
        on(l) { HX.heal(this.heal[l], "🥗 +"); H.wideT = this.dur[l]; H.wideMul = 1.5; } },
      { k: "w", key: "W", icon: "🥄", name: "Нагодувати всіх", max: 4, mode: "passive", ch: L4(.04, .06, .08, .1),
        desc: l => `Пасивно: ${Math.round(HEROES.granny.skills[1].ch[l] * 100)}% шанс, що за мандарином прилетить 🍎 чи 🍑 «ще ложечку»`,
        catchFx(o, l) { if (o.kind === "man" && Math.random() < this.ch[l]) { spawn(pickOne(["apple", "peach"]), { x: o.x, y: HX.by() - 300, vy: 140 }); float("🥄 Ще ложечку!", o.x, HX.by() - 60, "#f48fb1", 15); } } },
      { k: "e", key: "E", icon: "🍳", name: "Стук ложкою", max: 4, mode: "hold", drain: L4(16, 15, 14, 13), slow: L4(.4, .5, .6, .7),
        desc: l => `Затисни: вороги завмирають від страху, небезпеки падають на ${Math.round(HEROES.granny.skills[2].slow[l] * 100)}% повільніше`,
        tick(dt, l) { HX.t("spoon", .1); for (const e of S.en) e.fzT = Math.max(e.fzT, .3); for (const o of HX.bad()) o.y -= o.vy * dt * this.slow[l]; } },
      { k: "r", key: "R", icon: "🍽️", name: "Застілля", max: 3, ult: true, cd: L4(65, 55, 45), mana: L4(100, 110, 120), n: L4(10, 14, 20),
        quote: ["🍽️ Ніхто не піде голодним!", "🍽️ Холодець, олів'є, оселедець під шубою!", "🍽️ «Та я ж нічого не готувала»"],
        desc: l => `Дощ з ${HEROES.granny.skills[3].n[l]} мандаринів, яблук, персиків і зірок, очки ×2 на 6 с, +25% HP`,
        on(l) { for (let i = 0; i < this.n[l]; i++) spawn(pickOne(["man", "man", "apple", "peach", "star"]), { x: rnd(30, OG.W() - 30), y: -30 - Math.random() * 300, vy: 170 });
          H.x2T = 6; HX.heal(D.maxHp * .25, "🍽️ +"); } }
    ] },
  goose: { id: "goose", icon: "🦆", name: "Бойова гуска", role: "Агресія", col: "#fdd835",
    base: { hp: 100, spd: 760, width: 92, mana: 90 }, passive: "Не боїться нікого. Навіть боса",
    skills: [
      { k: "q", key: "Q", icon: "📢", name: "Га-га-га", max: 4, mode: "mash", tapCost: 4, need: L4(10, 9, 8, 7), cd: L4(6, 6, 5, 5), mana: L4(20, 20, 25, 25),
        desc: l => `Кожен клік (4 мани) — «ГА!», що збиває найближчу небезпеку. Повний заряд — ГА-ГА-ГА: зносить усе в радіусі й б'є ворогів на ${20 * l}`,
        tap(l) { const o = HX.near(H.x, HX.by() - 150, 200 + 30 * l); float("ГА!", H.x + rnd(-30, 30), HX.by() - 60, "#fff176", 16); if (o) HX.kill(o, 1); },
        on(l) { HX.bad().filter(o => Math.hypot(o.x - H.x, o.y - HX.by()) < 420).forEach(o => HX.kill(o, 1)); HX.hitAll(20 * l, "#fff176"); banner("📢 ГА-ГА-ГА-ГА!!!", "#fff176"); S.shake = 14; } },
      { k: "w", key: "W", icon: "🐍", name: "Шипіння", max: 4, mode: "toggle", drain: L4(8, 7, 6, 5),
        desc: l => `Перемикач: небезпеки поруч відлітають убік від страху (радіус ${130 + 20 * l})`,
        tick(dt, l) { const by = HX.by(); for (const o of HX.bad()) if (Math.abs(o.x - H.x) < 130 + 20 * l && o.y > by - 300) o.x += Math.sign(o.x - H.x || 1) * 380 * dt; } },
      { k: "e", key: "E", icon: "🦶", name: "Щипок", max: 4, mode: "passive", thorns: L4(10, 16, 24, 32),
        desc: l => `Пасивно: +${l} броні, а кожен удар по гусці — щипок найближчому ворогу на ${HEROES.goose.skills[2].thorns[l]}`,
        pmods: l => ({ armor: l }), hit(d, px, l) { HX.hitNear(this.thorns[l], "#fff176"); return d; } },
      { k: "r", key: "R", icon: "🪶", name: "Клин гусей", max: 3, ult: true, cd: L4(60, 50, 40), mana: L4(90, 100, 110), n: L4(5, 7, 9), dmg: L4(25, 40, 60),
        quote: ["🪶 Прилетіли родичі. Злі", "🪶 «Ми пролітали повз і вирішили всіх пощипати»", "🪶 Гуси-лебеді. Без лебедів"],
        desc: l => `${HEROES.goose.skills[3].n[l]} гусей пролітають через екран, трощать усе погане й щиплють ворогів на ${HEROES.goose.skills[3].dmg[l]}`,
        on(l) { const by = HX.by(); for (let i = 0; i < this.n[l]; i++) HX.fly("🦆", -40 - i * 50, 150 + (by - 230) * i / this.n[l], 480, 0, { t: 3, r: 50, dmg: this.dmg[l], size: 34 }); } }
    ] },
  ninja: { id: "ninja", icon: "🥷", name: "Кібер-ніндзя N-404", role: "Технології", col: "#00e5ff",
    base: { hp: 90, spd: 860, width: 88, mana: 130, mregen: .5 }, passive: "+0.5 мани/с. Сторінку не знайдено",
    skills: [
      { k: "q", key: "Q", icon: "🔦", name: "Лазер", max: 4, mode: "hold", drain: L4(22, 20, 18, 16), dps: L4(30, 45, 60, 80),
        desc: l => `Затисни: лазерний промінь угору спалює небезпеки над кошиком і б'є ворогів ${HEROES.ninja.skills[0].dps[l]}/с`,
        tick(dt, l) { HX.t("laser", .08); const by = HX.by();
          for (const o of HX.bad()) if (Math.abs(o.x - H.x) < 28 && o.y < by - 20) HX.kill(o, 1);
          H.lz = (H.lz || 0) + this.dps[l] * dt;
          if (H.lz >= 10) { H.lz -= 10; for (const e of S.en) if (Math.abs(e.x - H.x) < 40) hurtEnemy(e, 10, "#00e5ff"); if (S.boss && Math.abs(S.boss.x - H.x) < 60) hitBoss(4); } } },
      { k: "w", key: "W", icon: "👥", name: "Голограма", max: 4, cd: L4(16, 15, 14, 13), mana: L4(40, 40, 45, 45), dur: L4(3, 4, 5, 6),
        desc: l => `Голографічний кошик-копія ловить разом з тобою ${HEROES.ninja.skills[1].dur[l]} с`, on(l) { H.cloneT = this.dur[l]; } },
      { k: "e", key: "E", icon: "⚙️", name: "Оверклок", max: 4, mode: "toggle", drain: L4(9, 8, 7, 6),
        desc: l => `Перемикач: швидкість +${Math.round((.25 + .1 * l) * 100)}%, мандарини дають +50% очок`,
        pmods: l => ({ spd: .25 + .1 * l }), catchFx(o) { if (H.tog.e && o.kind === "man") S.score += Math.ceil(o.pts * .5); } },
      { k: "r", key: "R", icon: "⚡", name: "Перевантаження ядра", max: 3, ult: true, mode: "mash", need: L4(12, 11, 10), cd: L4(55, 48, 40), mana: L4(90, 100, 110), dmg: L4(40, 60, 90),
        quote: ["⚡ ЕМІ! Мікрохвильовки всього району вимкнулись", "⚡ Помилка 404: вороги не знайдені", "⚡ Перезавантаження світу…"],
        desc: l => `Ульта-клікер: клацни ${HEROES.ninja.skills[3].need[l]} разів — ЕМІ заморожує ворогів на 4 с, б'є на ${HEROES.ninja.skills[3].dmg[l]} і стирає небезпеки`,
        tap() { burst(H.x, HX.by() - 30, "#00e5ff", 6); },
        on(l) { for (const e of S.en) e.fzT = Math.max(e.fzT, 4); HX.hitAll(this.dmg[l], "#00e5ff"); HX.bad().forEach(o => HX.kill(o, 2)); endAnom(); } }
    ] },
  astro: { id: "astro", icon: "🧑‍🚀", name: "Космонавт Валєра", role: "Гравітація", col: "#7986cb",
    base: { hp: 105, spd: 700, width: 100, mana: 110 }, passive: "«Поїхали!» — і поїхав",
    skills: [
      { k: "q", key: "Q", icon: "🪐", name: "Антигравітація", max: 4, cd: L4(13, 12, 11, 10), mana: L4(30, 30, 35, 35), dur: L4(3, 3.5, 4, 4.5),
        desc: l => `${HEROES.astro.skills[0].dur[l]} с: небезпеки летять угору й зникають, корисне м'яко пливе до кошика`,
        on(l) { HX.t("antigrav", this.dur[l]); H.vortexT = this.dur[l]; H.vortexR = 300; },
        tick(dt) { if (!HX.on("antigrav")) return; for (const o of HX.bad()) { o.y -= o.vy * dt * 1.5; if (o.y < -40) o.done = true; } } },
      { k: "w", key: "W", icon: "🧑‍🚀", name: "Скафандр", max: 4, mode: "passive",
        desc: l => `Пасивно: +${15 * l} HP і −${12 * l}% шкоди від аномалій`, pmods: l => ({ hp: 15 * l, anomRed: .12 * l }) },
      { k: "e", key: "E", icon: "🚀", name: "Реактивний ранець", max: 4, mode: "toggle", drain: L4(10, 9, 8, 7),
        desc: l => `Перемикач: автопілот сам летить до здобичі, +${10 * l}% швидкості`,
        pmods: l => ({ spd: .1 * l }), tick() { H.autoT = Math.max(H.autoT, .08); } },
      { k: "r", key: "R", icon: "☄️", name: "Метеоритний дощ", max: 3, ult: true, cd: L4(65, 55, 45), mana: L4(100, 110, 120), n: L4(8, 11, 15), dmg: L4(25, 40, 60),
        quote: ["☄️ Хьюстон, у нас мандарини", "☄️ NASA просить пояснень", "☄️ Метеорити замовлені з доставкою"],
        desc: l => `${HEROES.astro.skills[3].n[l]} метеоритів трощать небезпеки й ворогів (${HEROES.astro.skills[3].dmg[l]}), з неба сиплються зірки`,
        on(l) { for (let i = 0; i < this.n[l]; i++) HX.fly("☄️", rnd(40, OG.W() + 120), -60 - i * 70, -90, 520, { t: 3, r: 45, dmg: this.dmg[l], size: 34 });
          for (let i = 0; i < this.n[l] / 2; i++) spawn("star", { x: rnd(30, OG.W() - 30), y: -40 - i * 60 }); } }
    ] },
  vamp: { id: "vamp", icon: "🧛", name: "Граф Мандракула", role: "Вампіризм", col: "#b71c1c",
    base: { hp: 100, spd: 720, width: 94, mana: 100 }, passive: "Боїться часнику. Його в грі нема. Пощастило",
    skills: [
      { k: "q", key: "Q", icon: "🦷", name: "Укус", max: 4, cd: L4(12, 11, 10, 9), mana: L4(25, 25, 30, 30), dur: L4(4, 5, 6, 7), heal: L4(2, 3, 4, 5),
        desc: l => `${HEROES.vamp.skills[0].dur[l]} с кожен спійманий фрукт лікує ${HEROES.vamp.skills[0].heal[l]} HP`,
        on(l) { HX.t("bite", this.dur[l]); }, catchFx(o, l) { if (HX.on("bite")) HX.heal(this.heal[l], "🦷 +"); } },
      { k: "w", key: "W", icon: "🩸", name: "Вампіризм", max: 4, mode: "passive",
        desc: l => `Пасивно: кожен мандарин лікує ${(.5 * l).toFixed(1)} HP, вороги при смерті — більше`,
        catchFx(o, l) { if (o.kind === "man") { H.hp = Math.min(D.maxHp, H.hp + .5 * l); } } },
      { k: "e", key: "E", icon: "🦇", name: "Кажани", max: 4, mode: "hold", drain: L4(15, 14, 13, 12),
        desc: l => `Затисни: супермагніт, а кажани щосекунди (і частіше з рівнем) хапають найближчу небезпеку`,
        tick(dt, l) { H.magT = Math.max(H.magT, .1); if (HX.acc("bat", dt, .7 - .1 * l)) { const o = HX.near(H.x, HX.by() - 200, 460); if (o) { float("🦇", o.x, o.y, "#ef9a9a", 22); HX.kill(o, 1); } } } },
      { k: "r", key: "R", icon: "🌕", name: "Кривавий місяць", max: 3, ult: true, cd: L4(65, 55, 45), mana: L4(100, 110, 120), dur: L4(4, 5, 6),
        quote: ["🌕 Ніч. Місяць. Мандарини тремтять", "🌕 «Я прийшов не по кров. По мандарини»", "🌕 Бла-бла-бла!"],
        desc: l => `${HEROES.vamp.skills[3].dur[l]} с уся шкода перетворюється на лікування, вороги отримують ${20 * l}`,
        on(l) { HX.t("moon", this.dur[l]); HX.hitAll(20 * l, "#ef5350"); },
        hit(d, px) { if (!HX.on("moon")) return d; HX.heal(d, "🩸 +"); return 0; } }
    ] },
  jock: { id: "jock", icon: "🏋️", name: "Качок Михалич", role: "Сила", col: "#ff7043",
    base: { hp: 150, spd: 620, width: 104, mana: 80, armor: 2 }, passive: "+2 броні. «Ти скільки жмеш?»",
    skills: [
      { k: "q", key: "Q", icon: "💪", name: "Жим лежачи", max: 4, mode: "mash", need: L4(10, 9, 8, 7), cd: L4(12, 11, 10, 9), mana: L4(25, 25, 30, 30), dur: L4(4, 5, 6, 7),
        desc: l => `Клацай ${HEROES.jock.skills[0].need[l]} разів: кошик ×1.8 і щит на 2 удари на ${HEROES.jock.skills[0].dur[l]} с`,
        tap() { float(pickOne(["💪", "РАЗ!", "ЩЕ!", "Е-е-е!", "ДАВАЙ!"]), H.x + rnd(-40, 40), HX.by() - 70, "#ffab91", 15); },
        on(l) { H.wideT = this.dur[l]; H.wideMul = 1.8; H.shield = 2; H.shieldT = this.dur[l]; banner("💪 ВЗЯВ ВАГУ!", "#ffab91"); } },
      { k: "w", key: "W", icon: "🥤", name: "Протеїн", max: 4, mode: "passive",
        desc: l => `Пасивно: +${20 * l} HP, яблука лікують на ${5 * l} більше`, pmods: l => ({ hp: 20 * l }),
        catchFx(o, l) { if (o.kind === "apple") HX.heal(5 * l, "🥤 +"); } },
      { k: "e", key: "E", icon: "🦾", name: "Напруга біцепса", max: 4, mode: "hold", drain: L4(18, 16, 14, 12),
        desc: l => `Затисни: повна невразливість, але стоїш на місці (м'язи заважають)`,
        tick() { H.invT = Math.max(H.invT, .1); HX.t("root", .1); } },
      { k: "r", key: "R", icon: "🧺", name: "Коронний кидок", max: 3, ult: true, cd: L4(60, 50, 40), mana: L4(80, 90, 100), dmg: L4(45, 70, 100),
        quote: ["🧺 Кошик полетів. Повернеться у вівторок", "🧺 «Це я ще не розім'явся»", "🧺 Олімпійський рекорд з метання кошика"],
        desc: l => `Кидає кошик угору: знищує небезпеки в широкій смузі й б'є всіх на ${HEROES.jock.skills[3].dmg[l]}`,
        on(l) { HX.bad().filter(o => Math.abs(o.x - H.x) < 160).forEach(o => HX.kill(o, 2)); HX.hitAll(this.dmg[l], "#ffab91");
          HX.fly("🧺", H.x, HX.by() - 30, 0, -800, { t: 1.4, r: 80, size: 48 }); S.shake = 16; } }
    ] },
  tax: { id: "tax", icon: "🧑‍💼", name: "Податковий інспектор", role: "Фінанси", col: "#8d6e63",
    base: { hp: 95, spd: 680, width: 96, mana: 100, gold: .15 }, passive: "+15% золота. Все задекларовано",
    skills: [
      { k: "q", key: "Q", icon: "📋", name: "Перевірка", max: 4, cd: L4(14, 13, 12, 11), mana: L4(30, 30, 35, 35), g: L4(3, 4, 5, 6),
        desc: l => `Конфіскує всі небезпеки на екрані: +${HEROES.tax.skills[0].g[l]} 💰 за кожну`,
        on(l) { const b = HX.bad(); b.forEach(o => HX.kill(o, this.g[l])); banner(`📋 Конфісковано: ${b.length}`, "#bcaaa4"); } },
      { k: "w", key: "W", icon: "🏦", name: "Відсотки на депозит", max: 4, mode: "passive", rate: L4(.01, .015, .02, .025),
        desc: l => `Пасивно: кожні 10 с +${(HEROES.tax.skills[1].rate[l] * 100).toFixed(1)}% до твого золота (до ${20 + 10 * l} за раз)`,
        tick(dt, l) { if (S.phase !== "wave" || !HX.acc("bank", dt, 10)) return; const g = Math.min(20 + 10 * l, Math.round(S.gold * this.rate[l])); if (g > 0) { S.gold += g; float("🏦 +" + g + "💰", H.x, HX.by() - 70, "#ffd84a", 15); } } },
      { k: "e", key: "E", icon: "💸", name: "Штрафи", max: 4, mode: "toggle", drain: L4(4, 4, 3, 3), rate: L4(3, 2.5, 2, 1.5),
        desc: l => `Перемикач: замість HP платиш золотом (${HEROES.tax.skills[2].rate[l]} 💰 за 1 HP)`,
        hit(d, px, l) { if (!H.tog.e) return d; const c = Math.ceil(d * this.rate[l]); if (S.gold < c) return d; S.gold -= c; float(`💸 штраф −${c}💰`, px, HX.by() - 50, "#ffd84a", 16); return 0; } },
      { k: "r", key: "R", icon: "🧾", name: "Аудит", max: 3, ult: true, cd: L4(65, 55, 45), mana: L4(100, 110, 120), dmg: L4(50, 75, 110), g: L4(40, 70, 100),
        quote: ["🧾 Ваші витрати не відповідають доходам", "🧾 Бос, а де чеки на динаміт?", "🧾 Все списано. Навіть вороги"],
        desc: l => `Вороги й бос «списуються» на ${HEROES.tax.skills[3].dmg[l]}, +${HEROES.tax.skills[3].g[l]} 💰 «повернення ПДВ»`,
        on(l) { HX.hitAll(this.dmg[l], "#bcaaa4"); S.gold += this.g[l]; float("🧾 +" + this.g[l] + "💰", H.x, HX.by() - 70, "#ffd84a", 20); } }
    ] }
});
// normalize: every skill gets mode + zero arrays where missing
for (const h of Object.values(HEROES)) for (const s of h.skills) {
  s.mode = s.mode || "active"; s.cd = s.cd || Z(s.max + 1); s.mana = s.mana || Z(s.max + 1);
}
const MODE_TAG = { active: "", passive: "PASSIVE", toggle: "TOGGLE", hold: "HOLD", mash: "MASH" };
const MODE_UA = { active: "активна", passive: "пасивна", toggle: "перемикач", hold: "затиснути", mash: "клікер" };
const ROFL = [
  ["📞 Дзвонить теща. Все завмерло з жаху", () => { S.buffs.freeze = 2; derive(); }],
  ["🐈 Кіт пройшов по клавіатурі", () => startAnom("invert", 3)],
  ["💸 Знайшов 50 у старій куртці", () => { S.gold += 50; }],
  ["📦 Нова Пошта: ваша посилка прибула", () => { for (let i = 0; i < 3; i++) spawn("gift", { x: rnd(40, OG.W() - 40) }); }],
  ["🛸 НЛО викрало весь динаміт", () => HX.bad().forEach(o => HX.kill(o, 1))],
  ["🔨 Сусід почав дрилити. 31 грудня. 9 ранку", () => { S.shake = 28; }],
  ["🍾 Хтось відкрив шампанське!", () => { for (let i = 0; i < 6; i++) spawn("star", { x: rnd(30, OG.W() - 30), y: -30 - i * 40 }); }],
  ["🎄 Ялинка впала. Нічого, підняли", () => {}],
  ["📉 Курс мандарина впав. Компенсація +10 💰", () => { S.gold += 10; }],
  ["🧦 Дід Мороз загубив шкарпетку: +досвід", () => gainXP(30 + S.wave * 5)],
  ["📺 По телеку знову «Іронія долі»", () => { H.mana = D.maxMana; float("+мана від ностальгії", H.x, basketY() - 60, "#80d8ff", 15); }],
  ["🤖 ChatGPT порадив ловити мандарини. Дякуємо, капітане", () => {}]
];
