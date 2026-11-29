// The demo desktop: the bar, the workspaces with their windows, the popups
// (popups.js), the keys (Alt stands in for Super) and the lock screen.
import { state, h, esc, icon, drawIcons, toast, watch, changed, clock, popups } from "./core.js";
import { BUILDERS, nextWallpaper } from "./popups.js";
import { WALLPAPERS } from "./data.js";

const $ = id => document.getElementById(id);
const WORKSPACES = 4;

// Bar ------------------------------------------------------------------------

function bar() {
  const c = clock();
  const connected = state.bluetooth.filter(d => d.connected).length;
  const volume = state.outputMuted ? icon("volume-x", "red") : `${icon("volume-2")} ${state.volume}%`;
  const ws = Array.from({ length: WORKSPACES }, (_, i) => i + 1).map(n => {
    const glyph = { 1: "terminal", 2: "globe", 3: "code" }[n] || "circle";
    const cls = n === state.ws ? "active" : WINDOWS[n] ? "" : "empty";
    return `<button class="bar-btn ws ${cls}" data-ws="${n}" title="Workspace ${n}">${icon(glyph)}</button>`;
  }).join("");
  $("bar").innerHTML = `
    <div class="bar-side">
      <button class="bar-btn" data-open="launcher" title="Launcher">${icon("layout-grid")}</button>
      <span class="bar-sep"></span>${ws}
      ${state.recording ? `<span class="bar-sep"></span><span class="rec-dot" title="Recording"></span>` : ""}
    </div>
    <div class="bar-clock" data-open="daypanel" title="Day panel"><span class="date">${c.date}</span><span class="time">${c.time}</span></div>
    <div class="bar-side right">
      <button class="bar-btn hide-narrow" data-open="quickactions" title="Quick actions">${icon("wifi")}</button>
      ${state.micMuted ? `<button class="bar-btn hide-narrow" data-open="sound" title="Microphone muted">${icon("mic-off", "red")}</button>` : ""}
      <button class="bar-btn hide-narrow" data-open="clipboard" title="Clipboard">${icon("clipboard")}</button>
      ${state.awake ? `<button class="bar-btn" data-open="daypanel" title="Staying awake">${icon("coffee", "accent")}</button>` : ""}
      <span class="bar-sep"></span>
      <button class="bar-btn" data-open="bluetooth" title="Bluetooth">${icon("bluetooth", "accent")} ${connected || ""}</button>
      <button class="bar-btn" data-open="daypanel" title="Notifications">${icon(state.quiet ? "bell-off" : "bell")}${state.notifications.length ? ` ${state.notifications.length}` : ""}</button>
      <span class="bar-sep"></span>
      <button class="bar-btn" data-open="sound" title="Sound">${volume}</button>
      <button class="bar-btn" data-open="power" title="Power">${icon("battery-charging", "green")} <span class="green">${state.battery}%</span></button>
    </div>`;
  $("bar").querySelectorAll("[data-open]").forEach(b => b.onclick = e => { e.stopPropagation(); popups.open(b.dataset.open); });
  $("bar").querySelectorAll("[data-ws]").forEach(b => b.onclick = () => workspace(+b.dataset.ws));
}

// Workspaces -----------------------------------------------------------------

const FASTFETCH = `<span class="prompt">~</span> fastfetch
<span class="label">OS</span>        Fedora Linux (Nobara)
<span class="label">WM</span>        Hyprland, Lua config
<span class="label">Shell UI</span>  Quickshell: bar, launcher, popups, notifications
<span class="label">Settings</span>  native app (Rust, iced)
<span class="label">Terminal</span>  kitty · fish
<span class="label">Theme</span>     Tailwind Stone, orange accent
<span class="label">Font</span>      Iosevka Nerd Font

<span class="swatch" style="background:#1c1917"></span><span class="swatch" style="background:#292524"></span><span class="swatch" style="background:#ff7a1a"></span><span class="swatch" style="background:#2ee59d"></span><span class="swatch" style="background:#ffc531"></span><span class="swatch" style="background:#ff4d5e"></span><span class="swatch" style="background:#4c9aff"></span><span class="swatch" style="background:#b57bff"></span>

<span class="prompt">~</span> <span class="sub">try Alt+R, or click anything on the bar</span>`;

const WINDOWS = {
  1: [{ title: "kitty — fish", cls: "term", body: FASTFETCH }],
  2: [
    { title: "Firefox — hyprland-dots", cls: "", body: `<strong>hyprland-dots</strong>\n\nA Hyprland desktop with a Quickshell bar, launcher,\nnotifications and popups in the Tailwind Stone palette,\nand a native settings app for all of it.\n\n<a style="color:var(--accent)" href="https://github.com/Gren-95/hyprland-dots">github.com/Gren-95/hyprland-dots</a>\n<a style="color:var(--accent)" href="gallery.html">Pictures of the real thing</a>` },
    { title: "kitty — install", cls: "term", body: `<span class="prompt">~</span> bash &lt;(curl -fsSL https://raw.githubusercontent.com/\\\n    Gren-95/hyprland-dots/main/dots.sh) install\n\n<span class="sub">clones to ~/dotfiles, installs the packages,\nlinks the configs and starts the services</span>` },
  ],
  3: [{ title: "Visual Studio Code — keys.lua", cls: "term", body: `<span class="sub">-- config/hypr/modules/keys.lua</span>\nhl.bind(var_mainMod .. " + R", hl.dsp.global("quickshell:spotlight"))\nhl.bind(var_mainMod .. " + V", hl.dsp.global("quickshell:clipboard"))\nhl.bind(var_mainMod .. " + A", hl.dsp.global("quickshell:quickactions"))\nhl.bind(var_mainMod .. " + S", hl.dsp.global("quickshell:audiopower"))\nhl.bind(var_mainMod .. " + D", hl.dsp.global("quickshell:calendar"))\nhl.bind(var_mainMod .. " + M", hl.dsp.global("quickshell:sysmon"))` }],
};

function workspaces() {
  $("desktop").innerHTML = "";
  for (let n = 1; n <= WORKSPACES; n++) {
    const wins = WINDOWS[n] || [];
    const el = h(`<section class="workspace ${wins.length > 1 ? "cols-2" : ""}" data-n="${n}"></section>`);
    if (!wins.length) el.append(h(`<div class="empty-ws"><p>Workspace ${n} is empty.<br><span class="sub">Alt+R opens the launcher.</span></p></div>`));
    wins.forEach((w, i) => el.append(h(`<div class="window ${w.cls} ${i === 0 ? "focused" : ""}"><div class="title">${esc(w.title)}</div><div class="body">${w.body}</div></div>`)));
    $("desktop").append(el);
  }
  place();
}

function place() {
  document.querySelectorAll(".workspace").forEach(el => {
    const d = +el.dataset.n - state.ws;
    el.style.transform = `translateX(${d * 100}%)`;
    el.style.opacity = d === 0 ? "1" : "0";
    el.style.pointerEvents = d === 0 ? "auto" : "none";
  });
}

function workspace(n) {
  if (n < 1 || n > WORKSPACES || n === state.ws) return;
  state.ws = n;
  place();
  changed();
}

// Popups ---------------------------------------------------------------------

let open = null;

popups.close = () => {
  if (!open) return;
  open.closed?.();
  $("popups").innerHTML = "";
  open = null;
  state.popup = null;
  changed();
};

popups.open = name => {
  if (name === "lock") { popups.close(); lock(); return; }
  if (state.popup === name) { popups.close(); return; }
  popups.close();
  const built = BUILDERS[name]();
  const scrim = h(`<div class="scrim"></div>`);
  scrim.onclick = popups.close;
  $("popups").append(scrim, built.el);
  open = built;
  state.popup = name;
  drawIcons();
  built.focus?.focus();
};

// The settings app: a floating window with the settings page in it ------------

popups.settings = (panel = "") => {
  document.querySelector(".window.floating")?.remove();
  const win = h(`<div class="window floating focused"><div class="title"><span>Settings</span><button aria-label="Close">✕</button></div>
    <iframe src="settings.html?embed${panel ? "#" + panel : ""}" title="Settings"></iframe></div>`);
  win.querySelector("button").onclick = () => win.remove();
  $("desktop").append(win);
};

// Lock screen ----------------------------------------------------------------

function lock() {
  const el = $("lock");
  const c = clock();
  // hyprlock shows the wallpaper, darkened, not the windows.
  el.style.background = `linear-gradient(rgba(0, 0, 0, .5), rgba(0, 0, 0, .5)), ${WALLPAPERS[state.wallpaper]}`;
  el.hidden = false;
  el.innerHTML = `<div class="clock"><div class="t">${c.time}</div><div class="d">${new Date().toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" })}</div></div>
    <div class="who"><div class="avatar">U</div><strong>user</strong><input type="password" placeholder="Password" aria-label="Password"><span class="hint">Any password works here · or touch the fingerprint reader</span></div>`;
  const input = el.querySelector("input");
  input.focus();
  input.onkeydown = e => {
    if (e.key !== "Enter") return;
    if (!input.value) { el.classList.add("shake"); setTimeout(() => el.classList.remove("shake"), 300); return; }
    el.hidden = true;
    toast("Welcome back", "Unlocked", "hyprlock");
  };
}

// Keys: Alt for Super, as the browser keeps Super for itself -------------------

const KEYS = {  r: "launcher", " ": "launcher", a: "quickactions", s: "sound", v: "clipboard", d: "daypanel", n: "daypanel", m: "sysmon", "/": "keys", F1: "keys" };

document.addEventListener("keydown", e => {
  if (!$("lock").hidden) return;
  if (e.key === "Escape" && open) { popups.close(); e.preventDefault(); return; }
  const mod = e.altKey || e.metaKey;
  if (mod) {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (e.shiftKey && k === "b") { popups.open("bluetooth"); e.preventDefault(); return; }
    if (e.shiftKey && k === "e") { popups.open("power"); e.preventDefault(); return; }
    if (k === "l") { popups.open("lock"); e.preventDefault(); return; }
    if (k === "w") { nextWallpaper(); e.preventDefault(); return; }
    if (/^[1-9]$/.test(k)) { workspace(+k); e.preventDefault(); return; }
    // Super+I opens the settings app on the real desktop too.
    if (k === "i") { popups.close(); popups.settings(); e.preventDefault(); return; }
    if (KEYS[k] || KEYS[e.key]) { popups.open(KEYS[k] || KEYS[e.key]); e.preventDefault(); return; }
  }
  if (e.key === "F1") { popups.open("keys"); e.preventDefault(); return; }
  if (open?.keys && open.keys(e)) e.preventDefault();
});

// Start ----------------------------------------------------------------------

watch(bar);
$("wallpaper").style.background = WALLPAPERS[state.wallpaper];
workspaces();
changed();
// The clock: a full change, so the icons are drawn again with the bar.
setInterval(changed, 15000);
$("hint-close").onclick = () => $("hint").remove();
// A link can open a popup: index.html#launcher, #sound, #lock …
function fromHash() {
  const name = location.hash.slice(1);
  if (name === "settings") popups.settings();
  else if (name === "lock" || BUILDERS[name]) popups.open(name);
}
window.addEventListener("hashchange", fromHash);
fromHash();
window.addEventListener("load", () => {
  drawIcons();
  if (!location.hash) setTimeout(() => toast("Welcome to the demo", "Click the bar or press Alt+R. Nothing here touches your computer."), 600);
});
