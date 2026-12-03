/* ---------- Kochmodus: Rezept Schritt für Schritt ----------
   Eigene Datei, damit sie die wöchentlich neu gebaute index.html überlebt (wie kochen.js).
   Die Seite braucht nur <script src="schritte.js" defer></script> (in einkauf/: ../schritte.js)
   und die übliche const DAYS mit id, title, color, portions, ingredients, steps.
   Hängt an jede Rezeptkarte (article.day) einen ▶-Button. Der öffnet eine Vollbildansicht:
   erst die Zutaten, dann immer nur einen Schritt mit Zurück/Weiter (Tippen, Wischen, Pfeiltasten).
   Zu jedem Schritt stehen die passenden Zutaten mit Menge darunter (automatisch über die Namen gefunden;
   wer es genau will, gibt in DAYS optional stepIngredients: [[[Menge, Name], …], …] pro Schritt an).
   Bildschirm bleibt an (Wake Lock), Minutenangaben bekommen einen Timer, der Fortschritt bleibt pro Gerät gespeichert. */
(() => {
  let days;
  try { days = DAYS; } catch (e) { return; }
  if (!Array.isArray(days)) return;
  const KEY = "schritte-stand";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } };
  const store = (k, v) => { try { const s = load(); if (v == null) delete s[k]; else s[k] = v; localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };

  // Falls die Seite mit geladenem schritte.js gerendert wurde: alte Reste entfernen
  document.querySelectorAll("#schritte-css, body > .sm, .step-play").forEach(n => n.remove());
  const css = document.createElement("style");
  css.id = "schritte-css";
  css.textContent = `
.step-play { align-self: flex-start; display: inline-flex; align-items: center; gap: 8px; font: inherit; font-weight: 600; font-size: 0.86rem;
  color: var(--ink); background: var(--tile-day, var(--tile)); border: 1px solid transparent; border-radius: 999px; padding: 5px 14px 5px 5px; cursor: pointer; }
.step-play .pi { width: 28px; height: 28px; border-radius: 50%; background: var(--acc, var(--basil)); color: var(--acc-ink, #fff); display: grid; place-items: center; font-size: 0.8rem; padding-left: 2px; }
.step-play:hover { border-color: var(--acc, var(--basil)); }
.step-play:focus-visible { outline: 2px solid var(--acc, var(--basil)); outline-offset: 2px; }
.step-play small { color: var(--muted); font-weight: 500; }
body.sm-open { overflow: hidden; }
.sm { position: fixed; inset: 0; z-index: 1000; background: var(--bg); color: var(--ink); display: flex; flex-direction: column;
  padding: max(12px, env(safe-area-inset-top, 0px)) max(16px, env(safe-area-inset-right, 0px)) max(14px, env(safe-area-inset-bottom, 0px)) max(16px, env(safe-area-inset-left, 0px)); }
.sm[hidden] { display: none; }
.sm-top { display: flex; align-items: center; gap: 10px; }
.sm-top h2 { flex: 1; min-width: 0; font-size: 1.05rem; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sm-x, .sm-ing-btn, .sm-timer { font: inherit; border: 1px solid var(--line); background: var(--surface); color: var(--ink); border-radius: 999px; cursor: pointer; }
.sm-x { width: 40px; height: 40px; font-size: 1.1rem; flex: none; }
.sm-ing-btn { padding: 7px 12px; font-size: 0.85rem; font-weight: 600; flex: none; }
.sm-bar { display: flex; gap: 4px; margin: 12px 0 4px; }
.sm-bar span { flex: 1; height: 5px; border-radius: 3px; background: var(--line); }
.sm-bar span.on { background: var(--acc, var(--basil)); }
.sm-count { font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.09em; color: var(--muted); font-weight: 600; }
.sm-stage { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; justify-content: center; padding: 12px 2px; touch-action: pan-y; }
.sm-text { font-family: var(--font-display); font-size: clamp(1.35rem, 5.2vw, 2rem); line-height: 1.35; font-weight: 600; margin: 0; max-width: 34ch; text-wrap: pretty; }
.sm-text b { color: var(--acc, var(--basil)); }
.sm-ing { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; font-size: 1.08rem; }
.sm-ing li { padding: 8px 0; border-bottom: 1px solid var(--line); display: flex; gap: 10px; }
.sm-ing .q { font-family: var(--font-mono); font-size: 0.92rem; min-width: 7.5em; color: var(--muted); padding-top: 1px; }
.sm-hint { color: var(--muted); font-size: 0.9rem; margin: 0 0 12px; }
.sm-need { margin-top: 20px; padding: 12px 14px; background: var(--surface); border: 1px solid var(--line); border-left: 4px solid var(--acc, var(--basil)); border-radius: 12px; max-width: 34rem; }
.sm-need h4 { margin: 0 0 6px; }
.sm-need ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; font-size: 1.05rem; }
.sm-need li { display: flex; gap: 10px; }
.sm-need .q { font-family: var(--font-mono); font-size: 0.92rem; min-width: 6.5em; color: var(--acc, var(--basil)); font-weight: 600; padding-top: 1px; }
.sm-timers { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 18px; }
.sm-timer { padding: 8px 14px; font-weight: 600; font-variant-numeric: tabular-nums; }
.sm-timer.run { background: var(--acc, var(--basil)); color: var(--acc-ink, #fff); border-color: transparent; }
.sm-timer.ring { animation: sm-ring 0.5s ease-in-out infinite alternate; }
@keyframes sm-ring { to { transform: scale(1.08); } }
.sm-nav { display: grid; grid-template-columns: 1fr 2fr; gap: 10px; }
.sm-nav button { font: inherit; font-weight: 700; font-size: 1.05rem; min-height: 56px; border-radius: 14px; cursor: pointer; border: 1px solid var(--line); background: var(--surface); color: var(--ink); }
.sm-nav .sm-next { background: var(--acc, var(--basil)); color: var(--acc-ink, #fff); border-color: transparent; }
.sm-nav button:disabled { opacity: 0.35; cursor: default; }
.sm-sheet { position: absolute; inset: auto 0 0 0; max-height: 75%; overflow-y: auto; background: var(--surface); border-top: 1px solid var(--line);
  border-radius: 18px 18px 0 0; box-shadow: 0 -10px 30px rgba(0,0,0,0.15); padding: 16px max(16px, env(safe-area-inset-right, 0px)) max(16px, env(safe-area-inset-bottom, 0px)) max(16px, env(safe-area-inset-left, 0px)); }
.sm-sheet[hidden] { display: none; }
.sm-sheet .sm-top { margin-bottom: 6px; }
@media (prefers-reduced-motion: reduce) { .sm-timer.ring { animation: none; } }
`;
  document.head.appendChild(css);

  // ---------- Overlay ----------
  const sm = document.createElement("div");
  sm.className = "sm"; sm.hidden = true;
  sm.setAttribute("role", "dialog"); sm.setAttribute("aria-modal", "true");
  sm.innerHTML = `
    <div class="sm-top"><h2 id="sm-title"></h2><button type="button" class="sm-ing-btn">Zutaten</button><button type="button" class="sm-x" aria-label="Kochmodus schließen">✕</button></div>
    <div class="sm-bar" aria-hidden="true"></div>
    <div class="sm-count" aria-live="polite"></div>
    <div class="sm-stage"></div>
    <div class="sm-nav"><button type="button" class="sm-prev">← Zurück</button><button type="button" class="sm-next">Weiter →</button></div>
    <div class="sm-sheet" hidden><div class="sm-top"><h2>Zutaten</h2><button type="button" class="sm-x sm-sheet-x" aria-label="Zutaten schließen">✕</button></div><ul class="sm-ing"></ul></div>`;
  sm.setAttribute("aria-labelledby", "sm-title");
  document.body.appendChild(sm);
  const $ = s => sm.querySelector(s);
  const stage = $(".sm-stage"), prevB = $(".sm-prev"), nextB = $(".sm-next"), sheet = $(".sm-sheet");

  let cur = null, idx = 0, lock = null, opener = null;
  const timers = {}; // key -> {end, int, btn}

  const ingList = d => d.ingredients.map(([q, n]) => `<li><span class="q">${esc(q || "")}</span><span>${n}</span></li>`).join("");
  // Minutenangaben hervorheben und als Timer anbieten (bei „10–12 Minuten“ die kleinere Zahl)
  const MIN_RE = /(?:ca\.\s*|etwa\s*)?(\d+)(?:\s*[–-]\s*(\d+))?\s*(Minuten|Min\.?|Stunden?)/g;
  function decorate(text) {
    const found = [];
    const html = text.replace(MIN_RE, (m, a, b, unit) => {
      const mins = Number(a) * (/^Stunde/.test(unit) ? 60 : 1);
      if (mins > 0 && mins <= 240 && !found.includes(mins)) found.push(mins);
      return `<b>${m}</b>`;
    });
    return { html, found };
  }
  // Zutaten, die in einem Schritt vorkommen, samt Menge (damit man nicht zurückblättern muss)
  const SKIP = new Set("frisch frische frischer gerieben geriebener mittelgroße mittelgroßer große großer kleine kleiner rote roter rotes grüne grüner gelbe gelber weiße weißer italienische passierte natur extra rest reste vorrat gehackt gehackte getrocknet getrocknete tiefgekühlt tiefgekühlte scheiben dose dosen packung beutel stück stiele zweige etwas optional nach belieben geschmack oder und aus von für zum zur dazu wasser form braten wenden garnieren servieren".split(" "));
  const strip = w => { w = w.toLowerCase(); for (const suf of ["en", "n", "e", "s"]) if (w.endsWith(suf) && w.length - suf.length >= 4) return w.slice(0, -suf.length); return w; };
  function needs(d, text) {
    const t = text.replace(/<[^>]+>/g, " ").toLowerCase();
    const all = t.split(/[^\p{L}]+/u), tw = all.filter(w => w.length >= 5 && !SKIP.has(w));
    return d.ingredients.filter(([q, n]) => {
      if (!q) return false;
      const words = String(n).replace(/\([^)]*\)/g, " ").replace(/<[^>]+>/g, " ").split(/[^\p{L}]+/u).filter(w => w.length >= 2 && !SKIP.has(w.toLowerCase()));
      // auch Teilwörter: „Bohnen“ findet „Kidneybohnen“, „Brühe“ findet „Gemüsebrühe“
      return words.some(w => { const st = strip(w), lw = w.toLowerCase(); if (lw.length < 4) return lw !== "je" && all.includes(lw); return (st.length >= 4 && t.includes(st)) || tw.some(x => lw.length > x.length && lw.includes(x)); });
    });
  }
  const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  function timerBtn(mins) {
    const key = `${cur.id}-${idx}-${mins}`;
    const b = document.createElement("button");
    b.type = "button"; b.className = "sm-timer"; b.dataset.key = key;
    const t = timers[key];
    if (t) { t.btn = b; paint(key); } else b.textContent = `⏱ ${mins} Min Timer`;
    b.addEventListener("click", () => {
      const t = timers[key];
      if (t) { clearInterval(t.int); delete timers[key]; b.className = "sm-timer"; b.textContent = `⏱ ${mins} Min Timer`; return; }
      timers[key] = { end: Date.now() + mins * 60000, btn: b, mins };
      timers[key].int = setInterval(() => paint(key), 1000);
      paint(key);
    });
    return b;
  }
  function paint(key) {
    const t = timers[key]; if (!t) return;
    const left = Math.max(0, Math.round((t.end - Date.now()) / 1000));
    const b = t.btn;
    if (left > 0) { b.className = "sm-timer run"; b.textContent = `⏱ ${fmt(left)} · stoppen`; return; }
    b.className = "sm-timer run ring"; b.textContent = "⏰ Zeit ist um! (tippen)";
    if (!t.rang) { t.rang = true; try { navigator.vibrate && navigator.vibrate([400, 200, 400, 200, 400]); } catch (e) {} beep(); }
  }
  function beep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.45, 0.9].forEach(off => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
        g.gain.setValueAtTime(0.25, ctx.currentTime + off); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + off + 0.35);
        o.start(ctx.currentTime + off); o.stop(ctx.currentTime + off + 0.4);
      });
    } catch (e) {}
  }

  function show() {
    const d = cur, n = d.steps.length, total = n + 1; // Seite 0 = Zutaten bereitlegen
    $(".sm-bar").innerHTML = Array.from({ length: total }, (_, i) => `<span class="${i <= idx ? "on" : ""}"></span>`).join("");
    $(".sm-ing-btn").hidden = idx === 0;
    if (idx === 0) {
      $(".sm-count").textContent = `Vorbereitung · ${d.portions}`;
      stage.innerHTML = `<p class="sm-hint">Erst alles bereitlegen, dann geht’s los.</p><ul class="sm-ing">${ingList(d)}</ul>`;
      stage.style.justifyContent = "flex-start";
    } else {
      $(".sm-count").textContent = `Schritt ${idx} von ${n}`;
      const { html, found } = decorate(d.steps[idx - 1]);
      const need = Array.isArray(d.stepIngredients) && Array.isArray(d.stepIngredients[idx - 1])
        ? d.stepIngredients[idx - 1] : needs(d, d.steps[idx - 1]);
      stage.innerHTML = `<p class="sm-text">${html}</p>` + (need.length ? `<div class="sm-need"><h4>Dafür brauchst du</h4><ul>${need.map(([q, n]) => `<li><span class="q">${esc(q || "")}</span><span>${n}</span></li>`).join("")}</ul></div>` : "");
      stage.style.justifyContent = "center";
      if (found.length) { const w = document.createElement("div"); w.className = "sm-timers"; found.forEach(m => w.appendChild(timerBtn(m))); stage.appendChild(w); }
    }
    stage.scrollTop = 0;
    prevB.disabled = idx === 0;
    nextB.textContent = idx === 0 ? "Los geht’s →" : idx === n ? "Fertig ✓" : "Weiter →";
    store(d.id + "|" + d.title, idx || null);
  }
  const go = delta => {
    if (sheet.hidden === false) { sheet.hidden = true; return; }
    const n = cur.steps.length;
    if (delta > 0 && idx === n) { store(cur.id + "|" + cur.title, null); close(); return; }
    idx = Math.max(0, Math.min(n, idx + delta)); show();
  };
  async function wake() { try { if ("wakeLock" in navigator) lock = await navigator.wakeLock.request("screen"); } catch (e) {} }
  document.addEventListener("visibilitychange", () => { if (!sm.hidden && document.visibilityState === "visible") wake(); });

  function open(d, btn) {
    cur = d; opener = btn;
    const saved = load()[d.id + "|" + d.title];
    idx = Number.isInteger(saved) && saved <= d.steps.length ? saved : 0;
    sm.className = `sm c-${d.color || "green"}`;
    $("#sm-title").innerHTML = d.title;
    $(".sm-ing").innerHTML = ingList(d);
    sheet.hidden = true; sm.hidden = false;
    document.body.classList.add("sm-open");
    show(); wake(); nextB.focus();
  }
  function close() {
    sm.hidden = true; document.body.classList.remove("sm-open");
    Object.keys(timers).forEach(k => { clearInterval(timers[k].int); delete timers[k]; });
    try { lock && lock.release(); } catch (e) {} lock = null;
    document.querySelectorAll(".step-play").forEach(b => b.remove()); addButtons();
    const again = cur && document.querySelector(`#${CSS.escape(cur.id)} .step-play`);
    (again || opener) && (again || opener).focus();
  }
  prevB.addEventListener("click", () => go(-1));
  nextB.addEventListener("click", () => go(1));
  $(".sm-x").addEventListener("click", close);
  $(".sm-ing-btn").addEventListener("click", () => { sheet.hidden = false; });
  $(".sm-sheet-x").addEventListener("click", () => { sheet.hidden = true; });
  document.addEventListener("keydown", e => {
    if (sm.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); sheet.hidden ? close() : (sheet.hidden = true); }
    else if (e.key === "ArrowRight" || (e.key === " " && e.target.tagName !== "BUTTON")) { e.preventDefault(); go(1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
  });
  // Wischen: nach links = weiter, nach rechts = zurück
  let sx = null, sy = 0;
  stage.addEventListener("touchstart", e => { if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, { passive: true });
  stage.addEventListener("touchend", e => {
    if (sx == null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  }, { passive: true });

  // ---------- Buttons an die Rezeptkarten ----------
  function addButtons() {
    days.forEach(d => {
      if (!d || !d.id || !Array.isArray(d.steps) || !d.steps.length) return;
      const card = document.getElementById(d.id);
      if (!card || card.querySelector(".step-play")) return;
      const anchor = card.querySelector("details.recipe");
      if (!anchor) return;
      const b = document.createElement("button");
      b.type = "button"; b.className = "step-play";
      const saved = load()[d.id + "|" + d.title];
      b.innerHTML = `<span class="pi" aria-hidden="true">▶</span>Schritt für Schritt kochen${Number.isInteger(saved) && saved > 0 ? ` <small>· weiter bei ${saved}</small>` : ""}`;
      b.addEventListener("click", () => open(d, b));
      anchor.parentNode.insertBefore(b, anchor);
    });
  }
  addButtons();
  const host = document.getElementById("days");
  if (host) new MutationObserver(addButtons).observe(host, { childList: true });
})();
