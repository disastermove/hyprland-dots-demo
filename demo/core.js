// What every part of the demo shares: its state, building elements, icons,
// toasts, and opening and closing popups (set up by main.js).
import { BLUETOOTH } from "./data.js";

export const state = {
  ws: 1,
  volume: 36,
  outputMuted: false,
  mic: 100,
  micMuted: true,
  battery: 80,
  plugged: true,
  profile: "Balanced",
  screen: 100,
  keyboard: 60,
  bluetooth: BLUETOOTH.map(d => ({ ...d })),
  quiet: false,
  awake: false,
  recording: false,
  notifications: [],
  wallpaper: 0,
  popup: null,
  // The music player on workspace 3 (apps.js): playing or paused.
  playing: true,
};

const watchers = [];
/** Call `f` after every change of the state. */
export function watch(f) { watchers.push(f); }
/** The state changed: redraw what shows it. */
export function changed() { watchers.forEach(f => f()); drawIcons(); }

/** One element from HTML text. */
export function h(html) {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/** A lucide icon, drawn by drawIcons(). */
export const icon = (name, cls = "") => `<i data-lucide="${name}" class="${cls}"></i>`;
export function drawIcons() { if (window.lucide) window.lucide.createIcons(); }

/** A notification: a toast for a few seconds, then in the day panel. */
export function toast(title, body = "", app = "Hyprland dots") {
  state.notifications.unshift({ title, body, app, time: clock().time });
  changed();
  if (state.quiet) return;
  const el = h(`<div class="toast">${icon("info", "accent")}<div><strong>${esc(title)}</strong>
    <div class="app">${esc(app)}</div><div>${esc(body)}</div></div></div>`);
  document.getElementById("toasts").prepend(el);
  drawIcons();
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 300); }, 3200);
}

/** A button that cannot do its job in the demo says so. */
export function demoOnly(what, extra = "") {
  toast(`Visual demo: ${what}`, `This is a visual demo, so ${what.charAt(0).toLowerCase() + what.slice(1)} does nothing here.${extra ? " " + extra : ""}`, "Demo");
}

/** The time and date as the bar shows them. */
export function clock(now = new Date()) {
  return {
    time: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }),
    date: now.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" }),
  };
}

/** Opening and closing popups, and the settings window; main.js fills these in. */
export const popups = { open: () => {}, close: () => {}, settings: () => {} };
