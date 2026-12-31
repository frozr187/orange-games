// Мандаринопад: story — locations, NPC dialogues and the base hub (D.BILL's hangar).
const SPEAKERS = {
  bill: { name: "Д.БІЛЛ", por: "👨‍🔧", col: "#ffb347" },
  hero: { name: "ТИ", por: "🤖", col: "#80d8ff" },
  nar: { name: "", por: "", col: "#cfd8dc" },
  xyu: { name: "ROBOT XYU", por: "🦾", col: "#80d8ff" },
  sgt: { name: "СЕРЖАНТ DEFENCE", por: "🪖", col: "#9ccc65" },
  trader: { name: "ТРЕЙДЕР", por: "🧔", col: "#ffd54f" }
};
const CHAPTERS = [
  { n: 1, name: "Сніжна рівнина", sky: ["#081429", "#173564"] },
  { n: 2, name: "Околиці Мандаринового королівства", sky: ["#1a0f2e", "#6b3a1f"] },
  { n: 3, name: "Землі POISON", sky: ["#0d1f14", "#3d5a1e"] }
];
const STORY = {
  xyu: [
    { s: "nar", t: "☣️ Хімічний шторм накриває все навколо. Повітря пече, датчики верещать…" },
    { s: "xyu", t: "Гей, кошику! Тримайся! Я — Robot Xyu, Robotics Industrials. Д.Білл попереджав, що ти прийдеш." },
    { s: "xyu", t: "Без захисту ти тут і хвилини не протягнеш. Хапай — роботичний костюм RI-95. Наша розробка." },
    { choice: [
      { t: "Дякую! Що він уміє?", next: [{ s: "hero", t: "Дякую! Що він уміє?" }, { s: "xyu", t: "Фільтрує отруту й гасить аномалії. 95% шкоди — повз тебе." }] },
      { t: "Звідки ти взявся?", next: [{ s: "hero", t: "Звідки ти взявся?!" }, { s: "xyu", t: "З бази на сході. Ми давно стежимо за POISON. Пояснення потім!" }] }
    ] },
    { s: "nar", t: "🦾 Отримано: роботичний костюм RI-95 — блокує 95% шкоди від аномалій." },
    { s: "xyu", t: "А тепер тримайся. POISON тебе помітили — іде штурмова група!" },
    { s: "xyu", t: "Пробивайся на схід, до нашої бази. Прикриємо, як зможемо." }
  ],
  w15: [
    { s: "nar", t: "Попереду — бетонні стіни бази Robotics Industrials. А з півночі суне колона бронетехніки з емблемою DEFENCE." },
    { s: "xyu", t: "DEFENCE? Ха. Нарешті прийшли повертати борги." },
    { s: "nar", t: "І саме зараз з-за пагорба вивалюється величезний озброєний загін POISON. Їх десятки." },
    { s: "xyu", t: "Всі до воріт! DEFENCE прикриє вогнем — а ти тримай середину!" }
  ],
  ri: [
    { s: "xyu", t: "Ми вистояли! Ласкаво просимо на базу Robotics Industrials." },
    { s: "xyu", t: "Це тобі не ангар Д.Білла — тут ціле містечко. Ворогів нема, ходи, знайомся." },
    { choice: [
      { t: "Що тут робить DEFENCE?", next: [
        { s: "hero", t: "А що тут робить DEFENCE?" },
        { s: "xyu", t: "DEFENCE — воєнізована структура. За ними уряд, гроші й армія. Заводи, контракти, торгівля зброєю — і офіційна, і… не дуже." },
        { s: "xyu", t: "Колись вони дуже поспішали й попросили в нас одну послугу. Тепер повертають борг — близько двох мільйонів місцевих." } ] },
      { t: "Хто ви взагалі такі?", next: [
        { s: "hero", t: "Хто ви взагалі такі?" },
        { s: "xyu", t: "Robotics Industrials. Інженери, роботи, костюми. Друзі Д.Білла." },
        { s: "xyu", t: "Ми теж шукаємо, звідки взялася катастрофа. І дещо вже знаємо…" } ] }
    ] },
    { s: "xyu", t: "Відпочинь у капсулі, загляни до трейдера. Сержант DEFENCE біля воріт — може, щось розповість. Хоча навряд." },
    { s: "nar", t: "📍 Нова локація: база Robotics Industrials. Торкнись екрана, куди йти, і підходь до людей." }
  ],
  sgt1: [
    { s: "sgt", t: "Стій. А, це ти — той, що проліз крізь хімічний шторм. Респект, боєць." },
    { choice: [
      { t: "Що DEFENCE тут робить?", next: [{ s: "hero", t: "Що DEFENCE тут робить?" }] },
      { t: "Яка у вас місія?", next: [{ s: "hero", t: "Яка у вас місія?" }] }
    ] },
    { s: "sgt", t: "Охороняємо об'єкт. Допомагаємо Robotics закрити їхню справу." },
    { s: "sgt", t: "Борг є борг. DEFENCE свої борги повертає. Завжди." },
    { choice: [
      { t: "А що за послуга була?", next: [{ s: "hero", t: "А що то за послуга була?" }, { s: "sgt", t: "…" }] },
      { t: "Два мільйони — немало.", next: [{ s: "hero", t: "Два мільйони — немало." }, { s: "sgt", t: "Звідки ти… А. Xyu. Балакучий робот." }] }
    ] },
    { s: "sgt", t: "Слухай, я й так забагато сказав. Не тут і не зараз. Вільно." }
  ],
  sgt2: [{ s: "sgt", t: "Без коментарів, боєць. Тримай стрій." }],
  trader: [
    { s: "trader", t: "О, клієнт! Заходь, у мене є все — від батарейок до… ну, майже все." },
    { choice: [
      { t: "🛒 Показати товар", next: [], act: "shop" },
      { t: "Як тут живеться?", next: [{ s: "hero", t: "Як тут живеться?" }, { s: "trader", t: "Стіни товсті, кава гаряча, роботи не крадуть. Жити можна." }] },
      { t: "Що думаєш про DEFENCE?", next: [
        { s: "hero", t: "А що ти думаєш про DEFENCE?" },
        { s: "trader", t: "Не люблю я їх. Гроші, зброя, мовчанка…" },
        { s: "trader", t: "А головне — вони як магніт для покидьків POISON. Відколи DEFENCE тут — штурм за штурмом." },
        { s: "trader", t: "Але платять вчасно. Тож я тримаю язика за зубами. Майже." } ] },
      { t: "Бувай", next: [] }
    ] }
  ],
  xyuBase: [
    { s: "xyu", t: "Готовий до наступної операції? Поки що треба зачистити Землі POISON навколо бази." },
    { choice: [
      { t: "⚔️ Вирушити на Землі POISON", next: [{ s: "xyu", t: "Костюм заряджений. Повертайся живим, кошику." }], act: "go" },
      { t: "Ще ні", next: [{ s: "xyu", t: "Без поспіху. База нікуди не дінеться." }] }
    ] }
  ],
  base1: [
    { s: "nar", t: "Хвилі стихли. Крізь снігову завісу видно вогник — старий ангар на околиці Мандаринового королівства." },
    { s: "bill", t: "Ого! Живий кошик! Заходь швидше, поки згори знову не посипалось." },
    { s: "bill", t: "Я — Д.Білл. Інженер. Колись обслуговував тут Мандаринову фабрику погоди." },
    { choice: [
      { t: "Що тут взагалі відбувається?", next: [{ s: "hero", t: "Що тут взагалі відбувається?" }] },
      { t: "Чому з неба падають мандарини?", next: [{ s: "hero", t: "Чому з неба падають мандарини?! І динаміт?!" }] }
    ] },
    { s: "bill", t: "Техногенна катастрофа, друже. Три тижні тому на фабриці щось бахнуло — і відтоді мандарини падають без зупинки." },
    { s: "bill", t: "А разом з ними — динаміт. Не питай звідки. Я сам хотів би знати." },
    { s: "bill", t: "Королівство тоне в цитрусах. Сніговики подуріли й кидаються вибухівкою. Сам я не вигребу." },
    { s: "bill", t: "Мені потрібен хтось спритний, хто дістанеться до Помело — місцевого старожила. Він єдиний знає, де ховається Кавун." },
    { choice: [
      { t: "Хто такий Кавун?", next: [
        { s: "hero", t: "Кавун? Хто це?" },
        { s: "bill", t: "Колишній головний інженер фабрики. Зник у ніч аварії. Кажуть, він знає, чому все пішло шкереберть…" },
        { s: "bill", t: "…і як це зупинити." } ] },
      { t: "А мені це навіщо?", next: [
        { s: "hero", t: "А мені це навіщо?" },
        { s: "bill", t: "Бо якщо це не зупинити, мандарини засиплють і твій світ. А ще я нагодую тебе олів'є." },
        { s: "bill", t: "Справжнім. З горошком. Домовились?" } ] }
    ] },
    { s: "hero", t: "Гаразд. Знайду Помело, а через нього — Кавуна." },
    { s: "bill", t: "От і чудово! Дорога небезпечна, але бачу, ти вже дечого навчився." },
    { s: "bill", t: "А зараз — іди в кімнату й відпочинь. Там тепло, павербанк заряджений. Крамниця й майстерня теж тут." },
    { s: "bill", t: "Коли будеш готовий — підходь, поговоримо про дорогу." },
    { s: "nar", t: "📍 Нова локація: База Д.Білла. Тут можна відпочити (повне ❤️ і 💧), купити артефакти й прокачатися. Щоб вирушити далі — поговори з Д.Біллом." }
  ],
  early: [
    { s: "bill", t: "Ти ледве на ногах стоїш. Кімната — праворуч, ліжко застелене." },
    { choice: [
      { t: "🛏 Гаразд, піду відпочину", next: [], act: "stay" },
      { t: "⚔️ Все одно вирушаю", next: [{ s: "bill", t: "Ех, молодь… Тримай курс на схід. І не лови динаміт!" }], act: "go" }
    ] }
  ],
  ready: [
    { s: "bill", t: "Виспався? От і добре. Дорога на Околиці королівства відкрита." },
    { s: "bill", t: "Але слухай уважно. Там уже не просто падає динаміт. Там господарює POISON." },
    { choice: [
      { t: "Що за POISON?", next: [{ s: "hero", t: "POISON? Хто це?" }] },
      { t: "Звучить погано…", next: [{ s: "hero", t: "Звучить… не дуже." }] }
    ] },
    { s: "bill", t: "Напіврелігійний культ божевільних хіміків. Варять отрути, пестициди, усяку гидоту, що нищить їжу." },
    { s: "bill", t: "Вони кидаються отруйними колбами. А ще виростили в лабораторіях отруєних сніговичків. Ті повзуть донизу й вибухають отрутою." },
    { s: "bill", t: "Зате там ростуть яблука й персики. 🍎 Яблука лікують і запускають регенерацію. 🍑 Персики дають ману." },
    { s: "bill", t: "І ще одне. Отрута POISON глушить частину твоїх навичок. Щит і Зимова мить там не працюватимуть — поки що." },
    { s: "bill", t: "Тому тримай. ❄️ Заморожувальний пістолет: перший постріл морозить на мить, другий довше, третій — намертво, ще й б'є." },
    { s: "bill", t: "І 🔥 вогнемет. Вогняні кулі — те, що треба проти отруєних сніговичків. Тільки не перегрій." },
    { s: "nar", t: "🔫 Отримано: ❄️ Заморожувальний пістолет і 🔥 Вогнемет. Затисни кнопку зброї — вона стріляє, кулі самі наводяться на ворога над тобою." },
    { s: "bill", t: "Помело живе десь за кількома хвилями звідси. Тримайся — і хай мандарини будуть з тобою." },
    { choice: [
      { t: "⚔️ Вирушаємо!", next: [{ s: "bill", t: "Удачі! І пам'ятай: ловиш мандарини — обходиш петарди." }], act: "go" },
      { t: "Ще трохи підготуюсь", next: [{ s: "bill", t: "Звісно. Крамниця працює, я нікуди не поспішаю. На відміну від мандаринів." }], act: "stay" }
    ] }
  ]
};

// ---------- dialogue engine ----------
const SC = { queue: [], typing: null, full: "", done: null, act: null, root: null };
function sceneEl() { return SC.root || document.getElementById("scene"); }
function playDialog(nodes, done, root) {
  SC.root = root || document.getElementById("scene");
  SC.queue = nodes.slice(); SC.done = done; SC.act = null;
  sceneEl().classList.add("talk"); nextLine();
}
function nextLine() {
  const dl = sceneEl().querySelector(".dlg"), ch = dl.querySelector(".ch");
  ch.innerHTML = "";
  const n = SC.queue.shift();
  if (!n) { sceneEl().classList.remove("talk"); const d = SC.done; SC.done = null; d && d(SC.act); return; }
  if (n.choice) {
    dl.querySelector(".nx").style.display = "none";
    ch.innerHTML = n.choice.map((c, i) => `<button data-c="${i}">${c.t}</button>`).join("");
    ch.querySelectorAll("button").forEach(b => b.onclick = e => {
      e.stopPropagation(); const c = n.choice[+b.dataset.c]; if (c.act) SC.act = c.act;
      SC.queue = c.next.concat(SC.queue); nextLine();
    });
    return;
  }
  const sp = SPEAKERS[n.s];
  dl.querySelector(".who").textContent = sp.name; dl.querySelector(".who").style.color = sp.col;
  dl.classList.toggle("nar", n.s === "nar");
  const npc = sceneEl().querySelector(".npc");
  if (n.s !== "hero" && n.s !== "nar") { npc.querySelector(".por").textContent = sp.por; npc.querySelector(".nm").textContent = sp.name; }
  npc.classList.toggle("dim", n.s === "hero" || n.s === "nar");
  sceneEl().querySelector(".me").classList.toggle("on", n.s === "hero");
  dl.querySelector(".nx").style.display = "block";
  const t = dl.querySelector(".txt"); SC.full = n.t; let i = 0; t.textContent = "";
  clearInterval(SC.typing);
  SC.typing = setInterval(() => { i += 2; t.textContent = SC.full.slice(0, i); if (i >= SC.full.length) { clearInterval(SC.typing); SC.typing = null; } }, 22);
}
function tapDialog() {
  if (!sceneEl().classList.contains("talk")) return;
  if (sceneEl().querySelector(".ch").children.length) return;
  if (SC.typing) { clearInterval(SC.typing); SC.typing = null; sceneEl().querySelector(".txt").textContent = SC.full; return; }
  nextLine();
}

// ---------- base hub ----------
function enterBase() {
  S.phase = "base"; S.story.base1 = true; S.story.rested = false; S.items = []; endAnom(); saveGame("base");
  $("shop").style.display = "none";
  const el = sceneEl(); el.style.display = "flex"; el.classList.add("fadein");
  renderHub();
  setTimeout(() => { if (S.phase === "base" && !sceneEl().classList.contains("talk")) playDialog(STORY.base1, () => renderHub()); }, 600);
}
function renderHub() {
  sceneEl().querySelector(".hub").innerHTML = `
    <div class="loc">📍 База Д.Білла <small>Розділ ${S.chapter} пройдено</small></div>
    <div class="hstat">❤️ ${Math.ceil(H.hp)}/${D.maxHp} · 💧 ${Math.floor(H.mana)}/${D.maxMana} · 💰 ${Math.floor(S.gold)} · 🎚 ${H.lvl}</div>
    <button data-h="rest">🛏 Відпочити в кімнаті${S.story.rested ? " ✅" : ""}</button>
    <button data-h="shop">🛒 Крамниця й прокачка${H.sp + H.stp ? ` <span class="badge">${H.sp + H.stp}</span>` : ""}</button>
    <button data-h="talk" class="alt">💬 Поговорити з Д.Біллом</button>`;
}
function hubAction(a) {
  if (sceneEl().classList.contains("talk")) return;
  if (a === "rest") {
    const el = sceneEl(); el.classList.add("sleep");
    el.querySelector(".zzz").textContent = "💤";
    setTimeout(() => {
      H.hp = D.maxHp; H.mana = D.maxMana; for (const k in H.cd) H.cd[k] = 0; S.story.rested = true; saveGame("base");
      el.querySelector(".zzz").textContent = "☀️ Ти прокинувся бадьорим. ❤️ і 💧 відновлено повністю";
      setTimeout(() => { el.classList.remove("sleep"); renderHub(); hud(); }, 1600);
    }, 1400);
  }
  if (a === "shop") { S.tab = H.sp > 0 ? "skills" : H.stp > 0 ? "stats" : "shop"; if (!S.offers.length || S.offers.every(o => o.sold)) S.offers = [genArtifact(D.luck, S.wave), genArtifact(D.luck, S.wave)]; renderShop(); $("shop").style.display = "flex"; }
  if (a === "talk") {
    playDialog(S.story.rested ? STORY.ready : STORY.early, act => {
      if (act === "go") leaveBase(); else renderHub();
    });
  }
}
function leaveBase() {
  const el = sceneEl(); el.style.display = "none"; el.classList.remove("fadein");
  S.chapter = 2; S.story.ch2 = true; renderSkills();
  startWave();
  banner(`🗺 Розділ 2: ${CHAPTERS[1].name}`, "#ffb347"); banner("🎯 Знайти Помело · стережись POISON", "#9ccc65");
}
function resumeBase() {
  S.phase = "base"; S.items = []; $("shop").style.display = "none";
  const el = sceneEl(); el.style.display = "flex"; renderHub();
}
document.addEventListener("DOMContentLoaded", () => {});

// ---------- field dialogues (inside a wave) ----------
function fieldDialog(nodes, done) {
  S.paused = true; S.inDialog = true; H.firing = { ice: false, fire: false };
  const f = document.getElementById("field"); f.style.display = "block";
  playDialog(nodes, act => { f.style.display = "none"; S.paused = false; S.inDialog = false; done && done(act); }, f);
}

// ---------- Robotics Industrials base: walkable hub ----------
const RI = { w: 1800, hx: 160, tx: 160, cam: 0, near: null, talking: false };
const RI_ST = [
  { id: "rest", x: 160, icon: "🛌", label: "Капсула відновлення" },
  { id: "work", x: 480, icon: "🛠️", label: "Майстерня" },
  { id: "trader", x: 830, icon: "🧔", label: "Трейдер", stall: "🏪" },
  { id: "sgt", x: 1200, icon: "🪖", label: "Сержант DEFENCE", stall: "🚛" },
  { id: "xyu", x: 1560, icon: "🦾", label: "Robot Xyu", stall: "🚧" }
];
function riEl() { return document.getElementById("ri"); }
function buildRI() {
  const W = OG.W(); RI.w = Math.max(1800, W * 3);
  const sc = RI.w / 1800;
  RI_ST.forEach(st => st.wx = st.x * sc);
  const deco = [["🏭", 60, 40, 70], ["📡", 330, 52, 46], ["🏗️", 640, 38, 64], ["🤖", 700, 18, 34], ["🚁", 1000, 66, 40], ["🪖", 1080, 14, 30], ["🛡️", 1330, 40, 40],
                ["🏭", 1420, 44, 62], ["🤖", 1700, 18, 34], ["🔋", 260, 16, 30], ["💡", 900, 70, 26], ["🚛", 1260, 16, 46]];
  riEl().querySelector(".riworld").style.width = RI.w + "px";
  riEl().querySelector(".riworld").innerHTML = `<div class="riwall"></div><div class="rifloor"></div>` +
    deco.map(([e, x, b, f]) => `<span class="rid" style="left:${x * sc}px;bottom:${b}%;font-size:${f}px">${e}</span>`).join("") +
    RI_ST.map(st => `<div class="rist" style="left:${st.wx}px">${st.stall ? `<span class="stall">${st.stall}</span>` : ""}<span class="sti">${st.icon}</span><b>${st.label}</b></div>`).join("") +
    `<div class="rihero">${HERO.icon}<small>🦾</small></div>`;
}
function riHud() {
  riEl().querySelector(".rihud").innerHTML = `<b>📍 База Robotics Industrials</b><small>Торкнись, куди йти · ❤️ ${Math.ceil(H.hp)}/${D.maxHp} · 💧 ${Math.floor(H.mana)}/${D.maxMana} · 💰 ${Math.floor(S.gold)} · 🎚 ${H.lvl}${H.sp + H.stp ? ` · ✨ ${H.sp + H.stp} очок` : ""}</small>`;
}
function stepRI(dt) {
  if (riEl().classList.contains("talk")) return;
  const W = OG.W(), d = RI.tx - RI.hx;
  RI.hx += Math.sign(d) * Math.min(Math.abs(d), 300 * dt);
  RI.cam = clamp(RI.hx - W / 2, 0, RI.w - W);
  const wd = riEl().querySelector(".riworld"); wd.style.transform = `translateX(${-RI.cam}px)`;
  const h = wd.querySelector(".rihero"); h.style.left = RI.hx + "px"; h.classList.toggle("walk", Math.abs(d) > 2); if (Math.abs(d) > 2) h.style.transform = `translateX(-50%) scaleX(${d < 0 ? -1 : 1})`;
  const near = RI_ST.find(st => Math.abs(st.wx - RI.hx) < 70) || null;
  if (near !== RI.near) {
    RI.near = near; const b = riEl().querySelector(".riact");
    b.style.display = near ? "block" : "none";
    if (near) b.innerHTML = { rest: "🛌 Відпочити в капсулі", work: "🛠️ Майстерня: навички й атрибути", trader: "💬 Поговорити з трейдером", sgt: "💬 Поговорити з сержантом", xyu: "💬 Поговорити з Robot Xyu" }[near.id];
  }
}
function riAction() {
  const st = RI.near; if (!st || riEl().classList.contains("talk")) return;
  const root = riEl();
  if (st.id === "rest") {
    root.classList.add("sleep"); root.querySelector(".zzz").textContent = "💤";
    setTimeout(() => { H.hp = D.maxHp; H.mana = D.maxMana; root.querySelector(".zzz").textContent = "☀️ Капсула відновила ❤️ і 💧 повністю"; saveGame("ribase");
      setTimeout(() => { root.classList.remove("sleep"); riHud(); }, 1500); }, 1300);
  }
  if (st.id === "work") { S.tab = H.sp > 0 ? "skills" : "stats"; renderShop(); $("shop").style.display = "flex"; }
  if (st.id === "trader") playDialog(STORY.trader, act => { if (act === "shop") { S.tab = "shop"; S.offers = S.offers.filter(o => !o.sold).length ? S.offers : [genArtifact(D.luck, S.wave), genArtifact(D.luck, S.wave)]; renderShop(); $("shop").style.display = "flex"; } }, root);
  if (st.id === "sgt") { const first = !S.story.sgt; S.story.sgt = true; playDialog(first ? STORY.sgt1 : STORY.sgt2, null, root); }
  if (st.id === "xyu") playDialog(STORY.xyuBase, act => { if (act === "go") leaveRI(); }, root);
}
function enterRI() {
  S.phase = "ribase"; S.story.ri = true; S.items = []; endAnom(); S.defence = false;
  $("shop").style.display = "none";
  const el = riEl(); el.style.display = "block"; RI.hx = RI.tx = 160; RI.near = null; buildRI(); riHud(); stepRI(0);
  saveGame("ribase");
  setTimeout(() => { if (S.phase === "ribase" && !el.classList.contains("talk")) playDialog(STORY.ri, () => riHud(), el); }, 500);
}
function resumeRI() {
  S.phase = "ribase"; S.items = []; $("shop").style.display = "none";
  const el = riEl(); el.style.display = "block"; RI.hx = RI.tx = 160; RI.near = null; buildRI(); riHud(); stepRI(0);
}
function leaveRI() {
  riEl().style.display = "none"; S.chapter = 3; renderSkills(); startWave();
  banner(`🗺 Розділ 3: ${CHAPTERS[2].name}`, "#9ccc65"); banner("🦾 Костюм RI-95 активний", "#80d8ff");
}
