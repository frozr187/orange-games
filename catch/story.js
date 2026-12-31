// Мандаринопад: story — locations, NPC dialogues and the base hub (D.BILL's hangar).
const SPEAKERS = {
  bill: { name: "Д.БІЛЛ", por: "👨‍🔧", col: "#ffb347" },
  hero: { name: "ТИ", por: "🤖", col: "#80d8ff" },
  nar: { name: "", por: "", col: "#cfd8dc" }
};
const CHAPTERS = [
  { n: 1, name: "Сніжна рівнина", sky: ["#081429", "#173564"] },
  { n: 2, name: "Околиці Мандаринового королівства", sky: ["#1a0f2e", "#6b3a1f"] }
];
const STORY = {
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
const SC = { queue: [], typing: null, full: "", done: null, act: null };
function sceneEl() { return document.getElementById("scene"); }
function playDialog(nodes, done) {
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
  sceneEl().querySelector(".npc").classList.toggle("dim", n.s !== "bill");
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
  setTimeout(() => playDialog(STORY.base1, () => renderHub()), 600);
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
