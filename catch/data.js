// Мандаринопад: game data — skills, stats, items, buffs, anomalies, artifacts and the random artifact generator.
const SKILLS = [
  { k: "q", key: "Q", icon: "🌀", name: "Мандариновий вихор", max: 4,
    cd: [0, 10, 9, 8, 7], mana: [0, 30, 30, 35, 35], rad: [0, 150, 190, 230, 270], dur: [0, 2, 2.5, 3, 3.5],
    desc: l => `Притягує все корисне в радіусі ${SKILLS[0].rad[l]} px на ${SKILLS[0].dur[l]} с` },
  { k: "w", key: "W", icon: "🛡", name: "Щит Діда Мороза", max: 4,
    cd: [0, 14, 13, 12, 11], mana: [0, 40, 40, 45, 45], blocks: [0, 1, 2, 3, 4], dur: [0, 5, 5.5, 6, 6.5],
    desc: l => `Блокує ${SKILLS[1].blocks[l]} вибух(и) протягом ${SKILLS[1].dur[l]} с. Заблокований динаміт = +3 💰` },
  { k: "e", key: "E", icon: "⏳", name: "Зимова мить", max: 4,
    cd: [0, 16, 15, 14, 13], mana: [0, 45, 45, 50, 50], amt: [0, .5, .55, .6, .65], dur: [0, 3, 3.5, 4, 4.5],
    desc: l => `Сповільнює все, що падає, на ${Math.round(SKILLS[2].amt[l] * 100)}% на ${SKILLS[2].dur[l]} с` },
  { k: "r", key: "R", icon: "🎆", name: "Новорічний феєрверк", max: 3, ult: true,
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
