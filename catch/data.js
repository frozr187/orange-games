// Мандаринопад: game data — skills, stats, items, buffs, anomalies, artifacts and the random artifact generator.
let SKILLS = [
  { k: "q", key: "Q", icon: "🌀", name: "Мандариновий вихор", max: 4, type: "vortex",
    cd: [0, 10, 9, 8, 7], mana: [0, 30, 30, 35, 35], rad: [0, 150, 190, 230, 270], dur: [0, 2, 2.5, 3, 3.5],
    desc: l => `Притягує все корисне в радіусі ${SKILLS[0].rad[l]} px на ${SKILLS[0].dur[l]} с` },
  { k: "w", key: "W", icon: "🛡", name: "Щит Діда Мороза", max: 4, type: "shield",
    cd: [0, 14, 13, 12, 11], mana: [0, 40, 40, 45, 45], blocks: [0, 1, 2, 3, 4], dur: [0, 5, 5.5, 6, 6.5],
    desc: l => `Блокує ${SKILLS[1].blocks[l]} вибух(и) протягом ${SKILLS[1].dur[l]} с. Заблокований динаміт = +3 💰` },
  { k: "e", key: "E", icon: "⏳", name: "Зимова мить", max: 4, type: "slow",
    cd: [0, 16, 15, 14, 13], mana: [0, 45, 45, 50, 50], amt: [0, .5, .55, .6, .65], dur: [0, 3, 3.5, 4, 4.5],
    desc: l => `Сповільнює все, що падає, на ${Math.round(SKILLS[2].amt[l] * 100)}% на ${SKILLS[2].dur[l]} с` },
  { k: "r", key: "R", icon: "🎆", name: "Новорічний феєрверк", max: 3, ult: true, type: "firework",
    cd: [0, 60, 50, 40], mana: [0, 100, 110, 120], rain: [0, 12, 18, 26], x2: [0, 4, 6, 8], boss: [0, 15, 25, 40],
    desc: l => `Весь динаміт і отрута на екрані → золото, потім золотий дощ із ${SKILLS[3].rain[l]} мандаринів і очки ×2 на ${SKILLS[3].x2[l]} с. Боса б'є на ${SKILLS[3].boss[l]}; ворогів POISON заморожує на 3 с і б'є на ${SKILLS[3].boss[l] * 2}` }
];
const ULT_LVL = [6, 12, 18];

const STATS = [
  { k: "spd", icon: "💨", name: "Швидкість", per: "+6% швидкості руху" },
  { k: "width", icon: "📏", name: "Ширина кошика", per: "+4% ширини" },
  { k: "magnet", icon: "🧲", name: "Магніт", per: "+12 px радіус притягування" },
  { k: "armor", icon: "🛡", name: "Броня", per: "−5% шкоди від вибухів (макс. 70%)" },
  { k: "luck", icon: "🍀", name: "Удача", per: "+3 удачі: більше бонусів і крит-золота" },
  { k: "vit", icon: "❤️", name: "Витривалість", per: "+10 макс. HP" }
];

const ITEMS = {
  man: { e: "🍊", good: 1, pts: 1, xp: 2, gold: 1, boss: 1 },
  star: { e: "⭐", good: 1, pts: 3, xp: 5, gold: 3, boss: 4 },
  gift: { e: "🎁", good: 1, gift: 1 },
  heal: { e: "🔋", good: 1, heal: 25 },
  crys: { e: "💎", good: 1, mana: 40 },
  buff: { e: "✨", good: 1, buff: 1 },
  anom: { e: "🌀", anom: 1 },
  dyn: { e: "🧨", bad: 1, dmg: 18 },
  bomb: { e: "💣", bad: 1, dmg: 30, aoe: 1 }
};

const BUFFS = {
  luck: { e: "🍀", n: "Золото ×2", d: 8 },
  haste: { e: "⚡", n: "Прискорення", d: 8 },
  x2: { e: "🌈", n: "Очки ×2", d: 8 },
  wide: { e: "🧺", n: "Широкий кошик", d: 8 },
  freeze: { e: "🧊", n: "Заморозка", d: 2.5 },
  reset: { e: "🔮", n: "Навички оновлено", d: 0 }
};

const ANOMALIES = {
  wind: { e: "🌬", n: "Вітер", d: 7 },
  invert: { e: "🙃", n: "Інверсія керування", d: 6 },
  fog: { e: "🌫", n: "Туман", d: 7 },
  storm: { e: "🌧", n: "Мандариновий шторм", d: 6 },
  hole: { e: "🕳", n: "Чорна діра", d: 7 },
  giant: { e: "🔍", n: "Гігантизм", d: 7 }
};

// Fixed shop artifacts. mods are added to the hero's modifier sheet.
const ARTIFACTS = [
  { id: "boots", icon: "🥾", name: "Валянки швидкості", price: 60, mods: { spd: .25 }, desc: "+25% швидкості руху" },
  { id: "basket", icon: "🧺", name: "Великий кошик", price: 80, mods: { width: .2 }, desc: "+20% ширини кошика" },
  { id: "magnet", icon: "🧲", name: "Бабусин магніт", price: 90, mods: { magnet: 60 }, desc: "+60 px радіус магніту" },
  { id: "coat", icon: "🧥", name: "Кожух", price: 70, mods: { armor: 3 }, desc: "+3 броні" },
  { id: "shoe", icon: "🍀", name: "Підкова", price: 75, mods: { luck: 15 }, desc: "+15 удачі" },
  { id: "bank", icon: "🔋", name: "Павербанк", price: 100, mods: { hp: 40, regen: 1 }, desc: "+40 макс. HP, +1 HP/с" },
  { id: "crys", icon: "💠", name: "Кришталь мани", price: 100, mods: { mana: 50, mregen: 1 }, desc: "+50 мани, +1 мана/с" },
  { id: "clock", icon: "⏱", name: "Годинник-куранти", price: 150, mods: { cdr: .15 }, desc: "−15% перезарядки навичок" },
  { id: "spark", icon: "🎇", name: "Бенгальський вогонь", price: 160, mods: { sparkle: .12 }, desc: "12%: спіймана здобич підриває найближчий динаміт" },
  { id: "glove", icon: "🧤", name: "Рукавиці сапера", price: 140, mods: { defuse: .25 }, desc: "25%: спійманий динаміт знешкоджено (+5 💰)" },
  { id: "olivier", icon: "🥗", name: "Тазик олів'є", price: 120, mods: { olivier: 1 }, desc: "+1 HP за кожні 4 мандарини" },
  { id: "crown", icon: "👑", name: "Корона Діда Мороза", price: 300, mods: { xp: .15, gold: .15, ultcdr: .2 }, desc: "+15% досвіду й золота, −20% перезарядки ульти" }
];

// Random artifact generator
const RARITY = [
  { n: "Звичайний", c: "#cfd8dc", m: 1, a: 2 },
  { n: "Рідкісний", c: "#4fc3f7", m: 1.4, a: 2 },
  { n: "Епічний", c: "#ce93d8", m: 1.9, a: 3 },
  { n: "Легендарний", c: "#ffb300", m: 2.6, a: 4 }
];
const AFFIX = [
  { k: "spd", min: .08, max: .16, cost: 220, f: v => `+${Math.round(v * 100)}% швидкості`, suf: "вітру" },
  { k: "width", min: .06, max: .12, cost: 380, f: v => `+${Math.round(v * 100)}% ширини`, suf: "достатку" },
  { k: "magnet", min: 20, max: 40, cost: 1.4, f: v => `+${Math.round(v)} px магніту`, suf: "тяжіння" },
  { k: "armor", min: 1, max: 2.5, cost: 22, f: v => `+${v.toFixed(1)} броні`, suf: "криги" },
  { k: "luck", min: 5, max: 10, cost: 4.5, f: v => `+${Math.round(v)} удачі`, suf: "фортуни" },
  { k: "hp", min: 15, max: 30, cost: 2, f: v => `+${Math.round(v)} макс. HP`, suf: "здоров'я" },
  { k: "regen", min: .3, max: .8, cost: 60, f: v => `+${v.toFixed(1)} HP/с`, suf: "зцілення" },
  { k: "mana", min: 15, max: 35, cost: 1.6, f: v => `+${Math.round(v)} мани`, suf: "зірок" },
  { k: "mregen", min: .4, max: 1, cost: 55, f: v => `+${v.toFixed(1)} мана/с`, suf: "сяйва" },
  { k: "cdr", min: .04, max: .09, cost: 800, f: v => `−${Math.round(v * 100)}% перезарядки`, suf: "курантів" },
  { k: "gold", min: .06, max: .14, cost: 450, f: v => `+${Math.round(v * 100)}% золота`, suf: "скарбів" },
  { k: "xp", min: .06, max: .14, cost: 400, f: v => `+${Math.round(v * 100)}% досвіду`, suf: "мудрості" },
  { k: "sparkle", min: .04, max: .08, cost: 900, f: v => `${Math.round(v * 100)}%: підрив найближчого динаміту`, suf: "вогнів" },
  { k: "defuse", min: .06, max: .12, cost: 600, f: v => `${Math.round(v * 100)}%: знешкодити динаміт`, suf: "сапера" }
];
const CURSES = [
  { mods: { hp: -35 }, txt: "−35 макс. HP" },
  { mods: { anom: 1 }, txt: "аномалії вдвічі частіше" },
  { mods: { spd: -.15 }, txt: "−15% швидкості" },
  { mods: { armor: -3 }, txt: "−3 броні" },
  { mods: { mregen: -1 }, txt: "−1 мана/с" }
];
const BASES = [["📿", "Амулет"], ["🧣", "Шарф"], ["🔔", "Дзвіночок"], ["🧤", "Рукавиця"], ["🏮", "Ліхтарик"], ["🪬", "Оберіг"], ["❄️", "Сніжинка"], ["🍪", "Пряник"], ["🕯", "Свічка"], ["🎐", "Підвіска"]];
const EPITHETS = ["Хуртовина", "Північне сяйво", "Опівнічний", "Бабусин скарб", "Останній мандарин", "Куранти", "Зоряний пил", "Тиха ніч", "Крижаний трон", "Феєрверк"];
const rnd = (a, b) => a + Math.random() * (b - a);
const pickOne = a => a[Math.floor(Math.random() * a.length)];

function genArtifact(luck, wave, minRarity = 0) {
  const roll = Math.random() * 100;
  let r = roll < 3 + luck * .12 + wave * .25 ? 3 : roll < 14 + luck * .25 + wave * .5 ? 2 : roll < 42 + luck * .3 ? 1 : 0;
  r = Math.max(r, minRarity);
  const R = RARITY[r], pool = AFFIX.slice().sort(() => Math.random() - .5).slice(0, R.a), mods = {}, lines = [];
  let price = 0;
  for (const a of pool) {
    let v = rnd(a.min, a.max) * R.m; if (a.k === "armor") v = Math.round(v * 2) / 2;
    mods[a.k] = (mods[a.k] || 0) + v; lines.push(a.f(v)); price += v * a.cost;
  }
  let chaos = null;
  if (Math.random() < .22) {
    chaos = pickOne(CURSES);
    for (const k in chaos.mods) mods[k] = (mods[k] || 0) + chaos.mods[k];
    // chaotic items get one extra strong affix as compensation
    const extra = pickOne(AFFIX.filter(a => !pool.includes(a)));
    const v = rnd(extra.min, extra.max) * R.m * 1.6; mods[extra.k] = (mods[extra.k] || 0) + v; lines.push(extra.f(v)); price += v * extra.cost * .6;
    lines.push("⚠️ " + chaos.txt);
  }
  const [icon, base] = pickOne(BASES);
  const name = `${base} ${pool[0].suf}` + (r >= 3 ? ` «${pickOne(EPITHETS)}»` : "");
  return { id: "rnd" + Math.random().toString(36).slice(2, 8), icon, name, price: Math.max(40, Math.round(price * (1 + wave * .02) / 5) * 5),
           mods, desc: lines.join(" · "), rarity: r, chaos: !!chaos, random: true };
}

// ---------- chapter 2: POISON ----------
Object.assign(ITEMS, {
  apple: { e: "🍎", good: 1, heal: 15, hb: "hreg" },
  peach: { e: "🍑", good: 1, mana: 20, hb: "mreg" },
  flask: { e: "🧪", bad: 1, dmg: 14, puddle: 1 }
});
Object.assign(BUFFS, {
  xp2: { e: "📚", n: "Досвід ×2", d: 8 },
  hreg: { e: "🍎", n: "Регенерація +3 HP/с", d: 6 },
  mreg: { e: "🍑", n: "Регенерація мани +4/с", d: 6 }
});
const RANDOM_BUFFS = ["luck", "haste", "x2", "wide", "freeze", "reset", "xp2"];
const WEAPONS = {
  ice: { icon: "❄️", name: "Заморожувальний пістолет", rate: .45, col: "#80d8ff", key: "A",
         desc: "1-ше влучання — заморозка 0.5 с, 2-ге — ще 1.5 с, 3-тє — 5 с і шкода" },
  fire: { icon: "🔥", name: "Вогнемет", rate: .16, col: "#ff7043", key: "S", heat: 9,
          desc: "Вогняні кулі. Проти отруєних сніговичків ×3 шкоди. Перегрівається" }
};
const ENEMIES = {
  sci: { e: "🧑‍🔬", n: "Хімік POISON", hp: 38, spd: 55, throwT: 2.8, xp: 14, gold: 6, pts: 10, lane: [170, 250] },
  cult: { e: "🧙", n: "Культист POISON", hp: 26, spd: 85, throwT: 2.1, xp: 11, gold: 5, pts: 8, lane: [150, 230] },
  mini: { e: "☃️", n: "Отруєний сніговичок", hp: 16, spd: 0, fall: 42, xp: 8, gold: 3, pts: 6, mini: 1, dmg: 20 },
  boss: { e: "🦹", n: "Верховний алхімік POISON", hp: 260, spd: 60, throwT: 1.8, xp: 120, gold: 120, pts: 300, boss: 1, lane: [170, 170] }
};

// ---------- chemical anomalies, RI suit, chapter 3 ----------
Object.assign(ANOMALIES, {
  acid: { e: "🟢", n: "Кислотний дощ", d: 7, chem: 1 },
  gas: { e: "☁️", n: "Газова хмара", d: 8, chem: 1 },
  pest: { e: "🦠", n: "Пестицидна хвиля", d: 6, chem: 1 }
});
const BASIC_ANOM = ["wind", "invert", "fog", "storm", "hole", "giant"], CHEM_ANOM = ["acid", "gas", "pest"];
Object.assign(ITEMS, {
  acid: { e: "🟢", bad: 1, anomDmg: 8 },
  pfruit: { e: "🦠", bad: 1, anomDmg: 10 }
});
const ARTIFACTS_RI = [
  { id: "reactor", icon: "⚛️", name: "Реактор RI", price: 220, mods: { mana: 60, mregen: 2 }, desc: "+60 мани, +2 мана/с" },
  { id: "servo", icon: "🦿", name: "Сервоприводи", price: 180, mods: { spd: .3 }, desc: "+30% швидкості" },
  { id: "radar", icon: "📡", name: "Радар DEFENCE", price: 240, mods: { magnet: 80, luck: 10 }, desc: "+80 px магніту, +10 удачі" },
  { id: "plate", icon: "🛡️", name: "Композитна броня", price: 260, mods: { armor: 5, hp: 30 }, desc: "+5 броні, +30 HP" }
];


// ---------- heroes ----------
const DEER_SK = [
  { k: "q", key: "Q", icon: "💨", name: "Ривок", max: 4, type: "dash", cd: [0, 6, 5.5, 5, 4.5], mana: [0, 20, 20, 25, 25], ifr: [0, .4, .5, .6, .7],
    desc: l => `Миттєво стрибає до найближчої здобичі. Невразливість ${DEER_SK[0].ifr[l]} с` },
  { k: "w", key: "W", icon: "👥", name: "Копитний клон", max: 4, type: "clone", cd: [0, 16, 15, 14, 13], mana: [0, 40, 40, 45, 45], dur: [0, 3, 4, 5, 6],
    desc: l => `Дзеркальний клон-кошик ловить разом з тобою ${DEER_SK[1].dur[l]} с` },
  { k: "e", key: "E", icon: "🍀", name: "Удача оленя", max: 4, type: "gold", cd: [0, 18, 17, 16, 15], mana: [0, 40, 40, 45, 45], dur: [0, 4, 5, 6, 7],
    desc: l => `Золото й досвід ×2 на ${DEER_SK[2].dur[l]} с` },
  { k: "r", key: "R", icon: "🦌", name: "Різдвяна стампіда", max: 3, ult: true, type: "stampede", cd: [0, 70, 60, 50], mana: [0, 100, 110, 120], dur: [0, 5, 7, 9],
    desc: l => `Автопілот: олень сам носиться за здобиччю на швидкості ×1.6, невразливий ${DEER_SK[3].dur[l]} с` }
];
const SNOW_SK = [
  { k: "q", key: "Q", icon: "🌬️", name: "Крижаний подих", max: 4, type: "freezeAll", cd: [0, 12, 11, 10, 9], mana: [0, 35, 35, 40, 40], dur: [0, 1.5, 2, 2.5, 3],
    desc: l => `Заморожує все, що падає, і ворогів на ${SNOW_SK[0].dur[l]} с` },
  { k: "w", key: "W", icon: "✨", name: "Перетворення", max: 4, type: "convert", cd: [0, 18, 17, 15, 14], mana: [0, 50, 50, 55, 55], gold: [0, 1, 2, 3, 4],
    desc: l => `Увесь динаміт і отрута на екрані → мандарини (+${SNOW_SK[1].gold[l]} 💰 за кожен)` },
  { k: "e", key: "E", icon: "🌨️", name: "Хуртовина", max: 4, type: "blizzardSlow", cd: [0, 16, 15, 14, 13], mana: [0, 45, 45, 50, 50], amt: [0, .55, .6, .65, .7], dur: [0, 3, 3.5, 4, 4.5],
    desc: l => `Сповільнення ${Math.round(SNOW_SK[2].amt[l] * 100)}% і супермагніт +120 px на ${SNOW_SK[2].dur[l]} с` },
  { k: "r", key: "R", icon: "❄️", name: "Вічна зима", max: 3, ult: true, type: "winter", cd: [0, 65, 55, 45], mana: [0, 120, 130, 140], dur: [0, 4, 5, 6], dmg: [0, 30, 50, 80],
    desc: l => `Заморожує все на ${SNOW_SK[3].dur[l]} с, небезпеки → ⭐, ворогам і босу ${SNOW_SK[3].dmg[l]} шкоди` }
];
const SANTA_SK = [
  { k: "q", key: "Q", icon: "🎒", name: "Великий мішок", max: 4, type: "widen", cd: [0, 12, 11, 10, 9], mana: [0, 30, 30, 35, 35], mul: [0, 1.6, 1.8, 2, 2.2], dur: [0, 4, 4.5, 5, 5.5],
    desc: l => `Кошик ×${SANTA_SK[0].mul[l]} ширше на ${SANTA_SK[0].dur[l]} с` },
  { k: "w", key: "W", icon: "🍪", name: "Пряникова броня", max: 4, type: "shield", cd: [0, 16, 15, 14, 13], mana: [0, 40, 40, 45, 45], blocks: [0, 2, 3, 4, 5], dur: [0, 7, 7, 7.5, 8],
    desc: l => `Блокує ${SANTA_SK[1].blocks[l]} вибух(и) протягом ${SANTA_SK[1].dur[l]} с` },
  { k: "e", key: "E", icon: "☕", name: "Гаряче какао", max: 4, type: "heal", cd: [0, 20, 19, 17, 16], mana: [0, 45, 45, 50, 50], pct: [0, .15, .2, .25, .3],
    desc: l => `Лікує ${Math.round(SANTA_SK[2].pct[l] * 100)}% HP і дає регенерацію` },
  { k: "r", key: "R", icon: "🏰", name: "Фортеця Санти", max: 3, ult: true, type: "fortress", cd: [0, 70, 60, 50], mana: [0, 90, 100, 110], dur: [0, 5, 6, 7], dmg: [0, 25, 40, 60],
    desc: l => `Невразливість ${SANTA_SK[3].dur[l]} с: кожна спіймана небезпека → +4 💰 і ${SANTA_SK[3].dmg[l]} шкоди ворогу/босу` }
];
const HEROES = {
  orange: { id: "orange", icon: "🤖", name: "Orange-бот", role: "Збалансований", col: "#e53935", skills: SKILLS,
            base: { hp: 100, spd: 700, width: 96, mana: 100, gold: .05 }, passive: "+5% золота" },
  deer: { id: "deer", icon: "🦌", name: "Олень-спринтер", role: "Швидкість і спритність", col: "#6d4c41", skills: DEER_SK,
          base: { hp: 80, spd: 950, width: 80, mana: 90, luck: 10, dodge: .1 }, passive: "10% шанс ухилитися від вибуху, +10 удачі" },
  snow: { id: "snow", icon: "🧝‍♀️", name: "Снігова чарівниця", role: "Контроль і мана", col: "#4fc3f7", skills: SNOW_SK,
          base: { hp: 85, spd: 680, width: 90, mana: 150, mregen: 1 }, passive: "+1 мана/с, 150 мани на старті" },
  santa: { id: "santa", icon: "🎅", name: "Санта-броненосець", role: "Танк", col: "#c62828", skills: SANTA_SK,
           base: { hp: 160, spd: 560, width: 120, mana: 80, armor: 3, regen: .5 }, passive: "+3 броні, +0.5 HP/с, широкий кошик" }
};
let HERO = HEROES.orange;
