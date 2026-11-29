// The settings app in the browser. Panels, sections and settings come from
// the app itself (`settings schema`, saved as demo/schema.js); the parts that read
// the system (Wi-Fi, devices, monitors…) show sample data (settings-parts.js).
// Changes are kept in this browser only.
import { partCards, showsSettings, notify, demoOnly } from "./settings-parts.js";
import SCHEMA from "./schema.js";

const STORE = "hyprland-dots-demo-settings";
const OUTLINE_FOR = 4000;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const FOLD = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m16 15-3-3 3-3"/></svg>`;
const FOLDER = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>`;
const LIST = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12h.01M3 18h.01M3 6h.01M8 12h13M8 18h13M8 6h13"/></svg>`;
const FONTS = ["Iosevka Nerd Font", "Adwaita Sans", "Inter", "JetBrains Mono", "Noto Sans", "Fira Sans"];

let schema = { panels: [] };
let values = JSON.parse(localStorage.getItem(STORE) || "{}");
let current = 0;
let query = "";
let outlined = null;

const save = () => localStorage.setItem(STORE, JSON.stringify(values));
const settingsOf = p => p.sections.flatMap(s => s.settings);
const valueOf = s => (s.file in values ? values[s.file] : s.default);
const changedFrom = s => s.default !== null && s.file in values && JSON.stringify(values[s.file]) !== JSON.stringify(s.default);

let told = false;
function set(file, value) {
  values[file] = value;
  save();
  render();
  // Once: changes here change nothing on a desktop.
  if (!told) { told = true; notify("Saved in this browser", "This is a visual demo: the setting changes here, not on any desktop."); }
}

// Controls -------------------------------------------------------------------

/** A slider's value as the app shows it: "5 %", "1.25×", "+20%". */
function rangeText(c, v) {
  return c.kind === "number" ? `${v}${c.unit ? " " + c.unit : ""}`
    : c.percent ? `${c.signed && v > 0 ? "+" : ""}${Math.round(v * 100)}%` : `${(+v).toFixed(2)}×`;
}

function number(s, v) {
  const c = s.control;
  const shown = rangeText(c, v);
  return `<input type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${v}" data-file="${esc(s.file)}" data-kind="range"><span class="value">${esc(shown)}</span>`;
}

function checks(s, items) {
  const on = items.filter(i => i.on);
  const summary = on.length === items.length ? "All" : on.length ? on.map(i => i.label).join(", ") : "None";
  return `<details class="checks"><summary>${esc(summary)}</summary><div class="menu">${items.map(i =>
    `<label><input type="checkbox" data-check="${esc(i.key)}" data-file="${esc(s.file)}" ${i.on ? "checked" : ""}> ${esc(i.label)}</label>`).join("")}</div></details>`;
}

function control(s) {
  const c = s.control, v = valueOf(s), f = esc(s.file);
  switch (c.kind) {
    case "toggle": return `<button class="switch ${v ? "on" : ""}" data-file="${f}" data-kind="toggle" aria-pressed="${!!v}" aria-label="${esc(s.label)}"></button>`;
    case "number": case "scale": return number(s, v ?? c.min);
    case "choice": case "numberChoice":
      return `<select data-file="${f}" data-kind="${c.kind}">${c.choices.map(o => `<option value="${esc(o.value)}" ${String(o.value) === String(v) ? "selected" : ""}>${esc(o.label)}</option>`).join("")}</select>`;
    case "entry": return `<input class="field wide" data-file="${f}" data-kind="text" placeholder="${esc(c.placeholder)}" value="${esc(v)}">`;
    case "folder": return `<input class="field wide" data-file="${f}" data-kind="text" placeholder="${esc(c.placeholder)}" value="${esc(v)}"><button class="iconbtn" title="Choose" data-demo="Choosing a ${c.picture ? "picture" : "folder"}">${FOLDER}</button>`;
    case "font": return `<select data-file="${f}" data-kind="choice">${[...new Set([v, ...FONTS])].map(o => `<option ${o === v ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
    case "toggles": return checks(s, c.toggles.map(t => ({ key: t.file, label: t.label, on: valueOf({ file: t.file, default: t.default }) })));
    case "flags": return checks(s, c.choices.map(o => ({ key: o.value, label: o.label, on: (v || {})[o.value] !== false })));
    case "pair": {
      const both = v === c.both, on = k => both || v === k;
      return checks(s, c.choices.map(o => ({ key: o.value, label: o.label, on: on(o.value) })));
    }
    case "pills": return `<input class="field" data-file="${f}" data-kind="pill" placeholder="${esc(c.placeholder)}">`;
    default: return "";
  }
}

function row(s, panelIndex) {
  const reset = changedFrom(s) ? `<button class="reset" data-reset="${esc(s.file)}" title="Reset to default">↺</button>` : "";
  const pills = s.control.kind === "pills"
    ? `<div class="pills">${(valueOf(s) || []).map((p, i) => `<span class="pill">${esc(p)}<button data-unpill="${i}" data-file="${esc(s.file)}">×</button></span>`).join("")}</div>` : "";
  const isOutlined = outlined && outlined.kind === "setting" && outlined.file === s.file && outlined.panel === panelIndex;
  return `<div class="row ${isOutlined ? "outlined" : ""}" id="setting-${esc(s.file)}">
    <span class="icon">${s.icon || ""}</span>
    <div class="text"><div class="label">${esc(s.label)}${s.file.startsWith("hypr:") ? ` <span class="badge">Hyprland</span>` : ""}${reset}</div>${s.help ? `<div class="help">${esc(s.help)}</div>` : ""}</div>
    <div class="control">${control(s)}</div></div>${pills}`;
}

function section(title, inner, panelIndex) {
  const isOutlined = outlined && outlined.kind === "section" && outlined.title === title && outlined.panel === panelIndex;
  return `<div class="section-title" id="section-${esc(title)}">${esc(title)}</div><div class="card ${isOutlined ? "outlined" : ""}">${inner}</div>`;
}

// Page and sidebar ---------------------------------------------------------------

function renderPage() {
  const p = schema.panels[current];
  if (!p) return;
  let html = `<div class="column"><h1>${esc(p.title)}</h1>`;
  for (const [title, inner] of partCards(p, values, set)) html += section(title, inner, current);
  const own = showsSettings(p);
  if (own) for (const s of p.sections) html += section(s.title, s.settings.map(x => row(x, current)).join(""), current);
  const resettable = own && settingsOf(p).some(changedFrom);
  if (resettable) html += section("Defaults", `<div class="row"><span class="icon">↺</span><div class="text"><div class="label">Reset this panel</div><div class="help">All settings here back to default</div></div><div class="control"><button class="action" data-reset-panel>Reset</button></div></div>`, current);
  $("#page").innerHTML = html + "</div>";
}

function renderSidebar() {
  const head = `<div class="head"><strong>Settings</strong><button class="fold" title="Icons only" data-fold>${FOLD}</button></div>
    <input type="search" placeholder="Search" value="${esc(query)}" aria-label="Search settings">`;
  let list = "";
  if (query.trim()) {
    const hits = search(query);
    list = hits.length ? hits.map(h => h.kind === "panel"
      ? entry(h.panel)
      : `<button class="entry sub" data-go="${h.kind}" data-panel="${h.panel}" data-key="${esc(h.key)}">${h.kind === "section" ? `<span class="icon" style="width:13px">${LIST}</span>` : ""}<span>${esc(h.label)}</span></button>`).join("")
      : `<div class="note">No results</div>`;
  } else {
    let group = "";
    schema.panels.forEach((p, i) => {
      if (p.group !== group) { group = p.group; list += `<div class="group">${esc(group.toUpperCase())}</div>`; }
      list += entry(i);
    });
  }
  const sidebar = $("#sidebar");
  const hadFocus = document.activeElement?.type === "search";
  sidebar.innerHTML = head + `<div class="list">${list}</div>`;
  if (hadFocus) { const f = sidebar.querySelector("input"); f.focus(); f.setSelectionRange(f.value.length, f.value.length); }
}

function entry(i) {
  const p = schema.panels[i];
  return `<button class="entry ${i === current ? "on" : ""}" data-panel-open="${i}" title="${esc(p.title)}"><span class="icon">${p.icon}</span><span>${esc(p.title)}</span></button>`;
}

function render() { renderSidebar(); renderPage(); }

// Search: panels, sections and settings whose words match ----------------------------

function matches(text, q) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const t = String(text).toLowerCase();
  return words.every(w => t.includes(w));
}

function search(q) {
  const hits = [];
  schema.panels.forEach((p, i) => {
    const own = matches(`${p.title} ${p.id} ${p.keywords}`, q);
    const sections = p.sections.filter(s => matches(s.title, q)).map(s => s.title)
      .concat(p.parts.filter(part => matches(`${part.title} ${part.words}`, q)).map(part => part.title));
    const settings = settingsOf(p).filter(s => matches(`${s.label} ${s.help} ${JSON.stringify(s.control.choices || s.control.toggles || "")}`, q));
    if (!own && !sections.length && !settings.length) return;
    hits.push({ kind: "panel", panel: i, label: p.title });
    sections.forEach(t => hits.push({ kind: "section", panel: i, key: t, label: t }));
    settings.forEach(s => hits.push({ kind: "setting", panel: i, key: s.file, label: s.label }));
  });
  return hits;
}

function go(kind, panel, key) {
  current = panel;
  history.replaceState(null, "", "#" + schema.panels[panel].id);
  outlined = kind === "panel" ? null : { kind, panel, title: key, file: key };
  render();
  const target = kind === "section" ? document.getElementById("section-" + key) : kind === "setting" ? document.getElementById("setting-" + key) : null;
  (target || $("#page")).scrollIntoView?.({ block: "center", behavior: "smooth" });
  if (kind === "panel") $("#page").scrollTop = 0;
  if (outlined) { const mark = outlined; setTimeout(() => { if (outlined === mark) { outlined = null; renderPage(); } }, OUTLINE_FOR); }
}

// Quick jump (Ctrl+L or Ctrl+R) -------------------------------------------------------

let paletteSel = 0;
function palette(open) {
  const el = $("#palette");
  el.hidden = !open;
  if (!open) return;
  paletteSel = 0;
  el.innerHTML = `<div class="box"><input placeholder="Go to a panel or setting" aria-label="Go to"><div class="hits"></div></div>`;
  const input = el.querySelector("input");
  const draw = () => {
    const hits = input.value.trim() ? search(input.value) : schema.panels.map((p, i) => ({ kind: "panel", panel: i, label: p.title }));
    const shown = hits.slice(0, 10);
    paletteSel = Math.min(paletteSel, Math.max(shown.length - 1, 0));
    el.querySelector(".hits").innerHTML = shown.map((h, i) => `<button class="entry ${i === paletteSel ? "on" : ""}" data-i="${i}"><span class="icon">${h.kind === "section" ? LIST : schema.panels[h.panel].icon}</span><span>${esc(h.label)}${h.kind !== "panel" ? ` <span class="help" style="color:var(--muted-deep)">· ${esc(schema.panels[h.panel].title)}</span>` : ""}</span></button>`).join("") || `<div class="note">Nothing found</div>`;
    el.querySelectorAll(".hits .entry").forEach(b => b.onclick = () => pick(shown[+b.dataset.i]));
    el._shown = shown;
  };
  const pick = h => { if (!h) return; palette(false); go(h.kind, h.panel, h.key); };
  input.oninput = () => { paletteSel = 0; draw(); };
  input.onkeydown = e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { paletteSel = (paletteSel + (e.key === "ArrowDown" ? 1 : -1) + el._shown.length) % Math.max(el._shown.length, 1); draw(); e.preventDefault(); }
    if (e.key === "Enter") pick(el._shown[paletteSel]);
  };
  el.onclick = e => { if (e.target === el) palette(false); };
  draw();
  input.focus();
}

// Events ------------------------------------------------------------------------------

document.addEventListener("click", e => {
  const t = e.target.closest("button, [data-kind]");
  if (!t) return;
  if (t.dataset.panelOpen !== undefined) { $("#sidebar").classList.remove("open"); query = ""; go("panel", +t.dataset.panelOpen); }
  else if (t.dataset.go) { $("#sidebar").classList.remove("open"); go(t.dataset.go, +t.dataset.panel, t.dataset.key); }
  else if (t.dataset.kind === "toggle") set(t.dataset.file, !valueOf(findSetting(t.dataset.file)));
  else if (t.dataset.reset !== undefined) { delete values[t.dataset.reset]; save(); render(); }
  else if (t.dataset.resetPanel !== undefined) { settingsOf(schema.panels[current]).forEach(s => delete values[s.file]); save(); render(); }
  else if (t.dataset.unpill !== undefined) { const list = [...(valueOf(findSetting(t.dataset.file)) || [])]; list.splice(+t.dataset.unpill, 1); set(t.dataset.file, list); }
  else if (t.dataset.fold !== undefined) $("#sidebar").classList.toggle("open");
  else if (t.dataset.demo) demoOnly(t.dataset.demo);
});

document.addEventListener("input", e => {
  const t = e.target;
  if (t.type === "search") { query = t.value; renderSidebar(); return; }
  if (t.dataset.kind === "range") {
    values[t.dataset.file] = +t.value;
    save();
    t.nextElementSibling.textContent = rangeText(findSetting(t.dataset.file).control, +t.value);
  }
});
document.addEventListener("change", e => {
  const t = e.target;
  if (t.dataset.kind === "range") render();
  if (t.dataset.kind === "choice") set(t.dataset.file, t.value);
  if (t.dataset.kind === "numberChoice") set(t.dataset.file, +t.value);
  if (t.dataset.check !== undefined) {
    const s = findSetting(t.dataset.file);
    const c = s.control;
    if (c.kind === "toggles") set(t.dataset.check, t.checked);
    else if (c.kind === "flags") set(s.file, { ...(valueOf(s) || {}), [t.dataset.check]: t.checked });
    else if (c.kind === "pair") {
      const on = [...t.closest(".menu").querySelectorAll("input")].map(i => i.checked);
      set(s.file, on[0] && on[1] ? c.both : on[0] ? c.choices[0].value : on[1] ? c.choices[1].value : c.none);
    }
  }
});
document.addEventListener("keydown", e => {
  const t = e.target;
  if (e.key === "Enter" && t.dataset?.kind === "text") set(t.dataset.file, t.value);
  if (e.key === "Enter" && t.dataset?.kind === "pill" && t.value.trim()) { set(t.dataset.file, [...(valueOf(findSetting(t.dataset.file)) || []), t.value.trim()]); }
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === "l" || e.key === "r")) { e.preventDefault(); palette(true); }
  if ((e.ctrlKey || e.metaKey) && e.key === "f") { e.preventDefault(); $("#sidebar input")?.focus(); }
  if (e.key === "Escape") { if (!$("#palette").hidden) palette(false); else if (query) { query = ""; renderSidebar(); } }
});

function findSetting(file) {
  for (const p of schema.panels) for (const s of settingsOf(p)) {
    if (s.file === file) return s;
    if (s.control.kind === "toggles") { const t = s.control.toggles.find(x => x.file === file); if (t) return { file: t.file, default: t.default, control: { kind: "toggle" } }; }
  }
  return { file, default: null, control: {} };
}

// Start -------------------------------------------------------------------------------

if (new URLSearchParams(location.search).has("embed")) document.body.classList.add("embed");
schema = SCHEMA;
const panelOf = id => schema.panels.findIndex(p => p.id === id);
window.addEventListener("hashchange", () => {
  const i = panelOf(location.hash.slice(1));
  if (i >= 0) { current = i; render(); }
});
const start = panelOf(location.hash.slice(1));
current = start >= 0 ? start : panelOf("appearance");
render();
