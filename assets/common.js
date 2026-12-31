// Shared helpers for Orange games: canvas setup, overlays, best score, score submit to the Telegram bot.
const OG = (() => {
  const q = new URLSearchParams(location.search);
  const nonce = (q.get("n") || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 12);
  const bot = (q.get("b") || "").replace(/[^A-Za-z0-9_]/g, "");
  function canvas(id) {
    const c = document.getElementById(id), x = c.getContext("2d");
    const fit = () => { const d = Math.min(window.devicePixelRatio || 1, 2); c.width = innerWidth * d; c.height = innerHeight * d;
      c.style.width = innerWidth + "px"; c.style.height = innerHeight + "px"; x.setTransform(d, 0, 0, d, 0, 0); };
    addEventListener("resize", fit); fit(); return x;
  }
  const W = () => innerWidth, H = () => innerHeight;
  function best(key, v) { const k = "og_best_" + key, b = +localStorage.getItem(k) || 0; if (v > b) { localStorage.setItem(k, v); return v; } return b; }
  function overlay(html) { let o = document.getElementById("ov"); o.innerHTML = html; o.style.display = "flex"; return o; }
  function hide() { document.getElementById("ov").style.display = "none"; }
  function gameOver(key, title, score, extra, restart) {
    const b = best(key, score), rec = score >= b && score > 0;
    const o = overlay(`<div class="card"><h2>${title}</h2><div class="big">${score}</div>
      <div class="sub">${rec ? "🏆 Новий особистий рекорд!" : "Рекорд: " + b}</div>${extra || ""}
      <button id="again">🔁 Ще раз</button>
      ${window.TelegramGameProxy ? `<button id="share" class="alt">📣 Поділитися</button>` : ""}
      ${nonce && bot ? `<button id="send" class="alt">📤 Зарахувати в чат</button><div class="hint">Відкриється бот — натисни «Start», і результат з'явиться в таблиці групи</div>`
              : `<div class="hint">Запускай гру з чату через бота, щоб результат потрапив у таблицю</div>`}</div>`);
    o.querySelector("#again").onclick = (e) => { e.stopPropagation(); hide(); restart(); };
    const sh = o.querySelector("#share");
    if (sh) sh.onclick = (e) => { e.stopPropagation(); try { TelegramGameProxy.shareScore(); } catch (err) {} };
    const s = o.querySelector("#send");
    if (s) s.onclick = (e) => { e.stopPropagation(); location.href = `https://t.me/${bot}?start=g${nonce}_${Math.max(0, Math.floor(score))}`; };
  }
  function vibe(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} }
  return { canvas, W, H, overlay, hide, gameOver, vibe, nonce };
})();
