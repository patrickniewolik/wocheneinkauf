/* ---------- Gratis testen: Geld-zurück-Aktionen und Produkttests (Wunsch vom 4.12.2026) ----------
   Eigene Datei, damit sie die wöchentlich neu gebaute index.html überlebt (wie kochen.js / schritte.js).
   Die Seite braucht nur <script src="gratis.js" defer></script> (in einkauf/: ../gratis.js).
   Liest gratis.json (wird täglich vom Suchlauf aktualisiert), blendet abgelaufene Aktionen aus,
   sortiert nach Ablaufdatum und hängt den Abschnitt #gratis vor „Was ist da?“ ein, dazu einen Link in nav.jump.
   „Erledigt“ merkt sich jedes Gerät selbst (localStorage). */
(() => {
  const base = document.currentScript && document.currentScript.src ? new URL(".", document.currentScript.src) : new URL("./", location.href);
  const KEY = "gratis-erledigt";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } };
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
  const day = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const diff = s => Math.round((day(s) - today) / 864e5);
  const fmt = s => { const d = day(s); return d.getDate() + "." + (d.getMonth() + 1) + "."; };
  const ORDER = ["Lebensmittel", "Produkttest", "Drogerie & Haushalt"];
  const LABEL = { "Lebensmittel": "Lebensmittel & Getränke", "Produkttest": "Produkttests (Bewerbung)", "Drogerie & Haushalt": "Drogerie & Haushalt" };

  const css = document.createElement("style");
  css.id = "gratis-css";
  css.textContent = `
#gratis { margin-top: 40px; }
#gratis .g-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px 16px; }
#gratis .g-stand { color: var(--muted); font-size: 0.85rem; }
#gratis .g-intro { color: var(--muted); margin: 6px 0 14px; line-height: 1.55; }
#gratis details.g-cat { border-top: 1px solid var(--line); padding: 10px 0; }
#gratis details.g-cat > summary { cursor: pointer; list-style: none; display: flex; justify-content: space-between; align-items: baseline; gap: 12px;
  font-weight: 500; letter-spacing: 0.16em; text-transform: uppercase; font-size: 0.76rem; padding: 6px 0; }
#gratis details.g-cat > summary::-webkit-details-marker { display: none; }
#gratis details.g-cat > summary::after { content: "+"; color: var(--gold, var(--basil)); font-size: 1.1rem; letter-spacing: 0; }
#gratis details.g-cat[open] > summary::after { content: "–"; }
#gratis .g-cat .cnt { color: var(--muted); letter-spacing: 0.04em; text-transform: none; font-size: 0.85rem; margin-left: auto; }
#gratis ul { list-style: none; margin: 6px 0 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
#gratis li { background: var(--surface); border: 1px solid var(--line); border-radius: 4px; padding: 12px 14px; display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; }
#gratis li.done { opacity: 0.5; }
#gratis li.done .g-t { text-decoration: line-through; }
#gratis .g-t { font-weight: 600; line-height: 1.3; }
#gratis .g-m { grid-column: 1 / -1; color: var(--muted); font-size: 0.86rem; line-height: 1.45; }
#gratis .g-due { font-size: 0.8rem; white-space: nowrap; color: var(--muted); text-align: right; }
#gratis .g-due.soon { color: var(--rewe, #b00); font-weight: 600; }
#gratis .g-due.later { color: var(--gold, var(--basil)); }
#gratis .g-act { grid-column: 1 / -1; display: flex; gap: 14px; align-items: center; margin-top: 4px; font-size: 0.86rem; }
#gratis .g-act a { color: var(--ink); font-weight: 600; text-underline-offset: 3px; }
#gratis .g-act label { display: inline-flex; gap: 6px; align-items: center; color: var(--muted); cursor: pointer; }
#gratis .g-new { display: inline-block; margin-left: 6px; vertical-align: 2px; font-size: 0.62rem; letter-spacing: 0.14em; text-transform: uppercase;
  background: var(--new, #111); color: var(--new-ink, #fff); padding: 2px 6px; border-radius: 2px; font-weight: 600; }
#gratis .g-w { grid-column: 1 / -1; display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 6px; font-size: 0.84rem; color: var(--muted); }
#gratis .g-w a { color: var(--ink); text-decoration: none; border: 1px solid var(--line); border-radius: 999px; padding: 1px 9px; }
#gratis .g-w a.mine { border-color: var(--gold, var(--basil)); color: var(--gold, var(--basil)); font-weight: 600; }
#gratis .g-w a.mine::before { content: "★ "; }
#gratis .g-w small { flex-basis: 100%; font-size: 0.76rem; }
#gratis .g-track { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin: 10px 0 4px; padding: 14px 16px;
  background: var(--ink); color: var(--bg); text-decoration: none; border-radius: 2px; }
#gratis .g-track span:first-child { display: flex; flex-direction: column; gap: 2px; }
#gratis .g-track small { opacity: 0.75; font-size: 0.82rem; }
#gratis .g-track span[aria-hidden] { font-size: 1.3rem; }
#gratis .g-src { color: var(--muted); font-size: 0.8rem; margin-top: 12px; }
#gratis .g-src a { color: inherit; }
nav.jump a .g-badge { display: inline-block; min-width: 1.4em; margin-left: 4px; padding: 0 5px; border-radius: 999px; background: var(--new, #111); color: var(--new-ink, #fff); font-size: 0.7rem; letter-spacing: 0; text-align: center; }
`;
  document.head.appendChild(css);

  fetch(new URL("gratis.json", base).href + "?t=" + Date.now(), { cache: "no-store" })
    .then(r => r.ok ? r.json() : Promise.reject(r.status))
    .then(render)
    .catch(() => {});

  function render(data) {
    document.getElementById("gratis")?.remove();
    const start = data.start || "";
    const done = load();
    const MINE = (data.meine_laeden || ["Lidl", "REWE", "Aldi"]).map(x => x.toLowerCase());
    const mine = l => MINE.some(m => String(l).toLowerCase().startsWith(m)) ? 1 : 0;
    const items = (data.aktionen || []).filter(a => !a.bis || diff(a.bis) >= 0);
    const isNew = a => a.gefunden && a.gefunden > start && diff(a.gefunden) >= -3;
    const newCount = items.filter(a => isNew(a) && !done[a.id]).length;

    const sortKey = a => (a.ab && diff(a.ab) > 0 ? 2e6 + diff(a.ab) : 0) + (a.bis ? diff(a.bis) : 1e6);
    const due = a => {
      if (a.ab && diff(a.ab) > 0) return `<span class="g-due later">ab ${fmt(a.ab)}</span>`;
      if (!a.bis) return `<span class="g-due">ohne Enddatum</span>`;
      const n = diff(a.bis);
      const txt = n === 0 ? "nur noch heute" : n === 1 ? "bis morgen" : n <= 7 ? `noch ${n} Tage` : `bis ${fmt(a.bis)}`;
      return `<span class="g-due${n <= 3 ? " soon" : ""}">${txt}</span>`;
    };
    const li = a => {
      const meta = [a.art, a.wo, a.erstattung && "Erstattung " + a.erstattung, a.hinweis].filter(Boolean).map(esc).join(" · ");
      const shops = (a.laeden || []).slice().sort((x, y) => mine(y) - mine(x));
      const where = shops.length
        ? `<span class="g-w">Gibt's bei: ${shops.map(l => `<a class="${mine(l) ? "mine" : ""}" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l)}" target="_blank" rel="noopener">${esc(l)}</a>`).join("")}${a.laeden_info ? `<small>${esc(a.laeden_info)}</small>` : ""}</span>`
        : (a.laeden_info ? `<span class="g-w"><small>${esc(a.laeden_info)}</small></span>` : "");
      return `<li data-id="${esc(a.id)}"${done[a.id] ? ' class="done"' : ""}>
        <span class="g-t">${esc(a.titel)}${isNew(a) ? '<span class="g-new">Neu</span>' : ""}</span>${due(a)}
        <span class="g-m">${meta}</span>${where}
        <span class="g-act"><a href="${esc(a.link)}" target="_blank" rel="noopener">Zur Aktion ↗</a>
        <a href="${esc(new URL("gratis-belege.html?add=" + encodeURIComponent(a.id), base).href)}">＋ Gekauft</a>
        <label><input type="checkbox"${done[a.id] ? " checked" : ""}> erledigt</label></span></li>`;
    };

    const cats = ORDER.concat([...new Set(items.map(a => a.kategorie))].filter(k => !ORDER.includes(k)));
    const blocks = cats.map((k, i) => {
      const list = items.filter(a => a.kategorie === k)
        .sort((x, y) => (done[x.id] ? 1 : 0) - (done[y.id] ? 1 : 0) || sortKey(x) - sortKey(y));
      if (!list.length) return "";
      const nNew = list.filter(a => isNew(a)).length;
      return `<details class="g-cat"${i === 0 || nNew ? " open" : ""}><summary>${esc(LABEL[k] || k)}<span class="cnt">${list.length}${nNew ? ` · ${nNew} neu` : ""}</span></summary><ul>${list.map(li).join("")}</ul></details>`;
    }).join("");

    function trackTxt() {
      let b = {}; try { b = JSON.parse(localStorage.getItem("gratis-belege") || "{}"); } catch (e) {}
      const l = Object.values(b).filter(x => !x.del);
      if (!l.length) return "Gekaufte Artikel eintragen, Einreichen und Geld zurück abhaken";
      const saved = l.filter(x => x.erhalten).reduce((s, x) => s + (x.betrag != null ? x.betrag : x.preis || 0), 0);
      const todo = l.filter(x => !x.eingereicht).length;
      return (saved / 100).toLocaleString("de-DE", { minimumFractionDigits: 2 }) + " € gespart" + (todo ? ` · ${todo} noch einreichen` : "");
    }
    const stand = data.stand ? new Date(data.stand) : null;
    const standTxt = stand && !isNaN(stand) ? `Stand ${stand.getDate()}.${stand.getMonth() + 1}., ${String(stand.getHours()).padStart(2, "0")}:${String(stand.getMinutes()).padStart(2, "0")} Uhr` : "";
    const src = (data.quellen || []).map(q => `<a href="${esc(q.url)}" target="_blank" rel="noopener">${esc(q.name)}</a>`).join(" · ");

    const sec = document.createElement("section");
    sec.id = "gratis";
    sec.setAttribute("aria-labelledby", "gratis-h");
    sec.innerHTML = `<div class="g-head"><h2 id="gratis-h">Gratis testen</h2><span class="g-stand">${standTxt}</span></div>
      <a class="g-track" href="${esc(new URL("gratis-belege.html", base).href)}"><span><b>Meine Gratis-Einkäufe</b><small>${trackTxt()}</small></span><span aria-hidden="true">→</span></a>
      <p class="g-intro">Kaufen, Kassenbon hochladen, Geld zurück. Aktionen aus allen Läden, nur Vegetarisches. Die dringendsten stehen oben. ★ = deine Läden; ein Tipp auf einen Laden zeigt die nächste Filiale in Google Maps. „Erledigt“ merkt sich dieses Gerät.</p>
      ${blocks || "<p>Gerade keine laufenden Aktionen.</p>"}
      <p class="g-src">Quellen: ${src}. Bedingungen immer auf der Aktionsseite prüfen.</p>`;

    sec.addEventListener("change", e => {
      const box = e.target.closest("input[type=checkbox]"); if (!box) return;
      const row = box.closest("li"); const id = row.dataset.id; const s = load();
      if (box.checked) s[id] = new Date().toISOString().slice(0, 10); else delete s[id];
      save(s); row.classList.toggle("done", box.checked); updateBadge();
    });

    const anchor = document.getElementById("kochen");
    const wrap = document.querySelector(".wrap") || document.body;
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(sec, anchor); else wrap.appendChild(sec);

    const nav = document.querySelector("nav.jump");
    let link = nav && nav.querySelector('a[href="#gratis"]');
    if (nav && !link) {
      link = document.createElement("a"); link.href = "#gratis";
      const kochen = nav.querySelector('a[href="#kochen"]');
      nav.insertBefore(link, kochen || null);
    }
    function updateBadge() {
      if (!link) return;
      const d = load();
      const n = items.filter(a => isNew(a) && !d[a.id]).length;
      link.innerHTML = "Gratis" + (n ? `<span class="g-badge">${n}</span>` : "");
    }
    updateBadge();
  }
})();
