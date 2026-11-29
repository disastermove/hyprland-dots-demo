// The demo desktop: the bar, the workspaces with their windows (wm.js,
// apps.js), the popups (popups.js), the keys (Alt stands in for Super) and
// the lock screen.
import { state, h, icon, drawIcons, toast, watch, changed, clock, popups } from "./core.js";
import { BUILDERS, nextWallpaper } from "./popups.js";
import { WALLPAPERS } from "./data.js";
import { wm } from "./wm.js";

const $ = id => document.getElementById(id);

// Bar ------------------------------------------------------------------------

function bar() {
  const c = clock();
  const connected = state.bluetooth.filter(d => d.connected).length;
  const volume = state.outputMuted ? icon("volume-x", "red") : `${icon("volume-2")} ${state.volume}%`;
  const ws = Array.from({ length: wm.count }, (_, i) => i + 1).map(n => {
    const glyph = { 1: "terminal", 2: "settings", 3: "music", 4: "globe" }[n] || "circle";
    const cls = n === state.ws ? "active" : wm.spaces[n].length ? "" : "empty";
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
  $("bar").querySelectorAll("[data-ws]").forEach(b => b.onclick = () => wm.workspace(+b.dataset.ws));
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

// The settings app lives on workspace 2: Alt+I, the launcher and `settings`
// go there (and to a panel), or open it again where you are once closed.
popups.settings = (panel = "") => {
  popups.close();
  const found = wm.find("settings");
  if (!found) { wm.open("settings", { panel }); return; }
  wm.workspace(found.n);
  wm.focus(found.el);
  if (panel) found.el.querySelector("iframe").contentWindow.location.hash = panel;
};

// The settings page in its window sends its demo notices here.
window.addEventListener("message", e => {
  if (e.origin !== location.origin || e.data?.dotsDemo !== "toast") return;
  toast(String(e.data.title), String(e.data.body), "Settings");
});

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
    if (/^[1-9]$/.test(k)) { wm.workspace(+k); e.preventDefault(); return; }
    // Window keys as on the desktop: terminal, files, close, fullscreen.
    if (k === "t" || k === "Enter") { popups.close(); wm.open("terminal"); e.preventDefault(); return; }
    if (k === "e" && !e.shiftKey) { popups.close(); wm.open("files"); e.preventDefault(); return; }
    if (k === "q") { wm.closeFocused(); e.preventDefault(); return; }
    if (k === "f") { wm.fullscreenFocused(); e.preventDefault(); return; }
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
// The windows the desktop starts with: a terminal on 1, the settings app on
// 2, a riced music corner on 3 (btop, cava, the player), the browser and the
// key binds in the editor on 4.
wm.open("terminal");
state.ws = 2; wm.open("settings");
state.ws = 3; wm.open("btop"); wm.open("cava"); wm.open("player");
state.ws = 4; wm.open("firefox"); wm.open("editor", { file: "/home/user/dotfiles/config/hypr/modules/keys.lua" });
state.ws = 1; wm.layout();
changed();
setTimeout(() => document.querySelector(".window.focused input")?.focus(), 50);
// The clock: a full change, so the icons are drawn again with the bar.
setInterval(changed, 15000);
$("hint-close").onclick = () => $("hint").remove();
// A link can open a popup, an app or a workspace: #launcher, #lock, #files, #ws3 …
function fromHash() {
  const name = location.hash.slice(1);
  if (name === "settings") popups.settings();
  else if (/^ws[1-4]$/.test(name)) wm.workspace(+name.slice(2));
  else if (["terminal", "files", "firefox", "editor", "calculator", "btop", "player"].includes(name)) wm.open(name);
  else if (name === "lock" || BUILDERS[name]) popups.open(name);
}
window.addEventListener("hashchange", fromHash);
fromHash();
window.addEventListener("load", () => {
  drawIcons();
  if (!location.hash) setTimeout(() => toast("Welcome to the demo", "Type help in the terminal, click the bar, or press Alt+R. It is a visual demo: nothing touches your computer."), 600);
});
