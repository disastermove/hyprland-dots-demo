// The parts of a settings panel that the app reads from the system (Wi-Fi,
// devices, monitors, services…), with sample data. Each is a card under the
// title the app gives it (schema "parts"); a part not drawn here gets a note.

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const svg = d => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  wifi: svg('<path d="M12 20h.01"/><path d="M2 8.82a15 15 0 0 1 20 0"/><path d="M5 12.86a10 10 0 0 1 14 0"/><path d="M8.5 16.43a5 5 0 0 1 7 0"/>'),
  lock: svg('<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'),
  plug: svg('<path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>'),
  shield: svg('<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>'),
  plane: svg('<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>'),
  bt: svg('<path d="m7 7 10 10-5 5V2l5 5L7 17"/>'),
  mouse: svg('<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>'),
  head: svg('<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>'),
  speaker: svg('<rect width="16" height="20" x="4" y="2" rx="2"/><circle cx="12" cy="14" r="4"/><path d="M12 6h.01"/>'),
  mic: svg('<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/>'),
  laptop: svg('<path d="M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z"/>'),
  webcam: svg('<circle cx="12" cy="10" r="8"/><circle cx="12" cy="10" r="3"/><path d="M7 22h10"/><path d="M12 22v-4"/>'),
  key: svg('<rect width="20" height="16" x="2" y="4" rx="2"/><path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h10"/>'),
  server: svg('<rect width="20" height="8" x="2" y="2" rx="2"/><rect width="20" height="8" x="2" y="14" rx="2"/><path d="M6 6h.01M6 18h.01"/>'),
  info: svg('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>'),
  cpu: svg('<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/>'),
};

// What the sample parts remember while the page is open.
const st = {
  wifi: true, airplane: false, hotspot: false, bluetooth: true,
  connected: "Home-5G", devices: [["Wireless Mouse", I.mouse, true], ["Earbuds Pro", I.head, true], ["Keyboard K380", I.key, false]],
  volume: 36, mic: 80, listening: false, level: 0, testing: false, tab: 0, camera: false, mirror: true, size: "Automatic",
  resolution: "1920 × 1200", rate: "60 Hz", scale: "100%", rotation: "Normal",
  svc1: true, svc2: true, svc3: true, svc4: false, svc5: false, svc6: false, svc7: false, svc8: true, svc9: false,
};
let redraw = () => {};

/** A demo notice: in the desktop demo's settings window it shows as a
 * desktop notification, on its own as a toast on this page. */
export function notify(title, body) {
  if (window.parent !== window) { window.parent.postMessage({ dotsDemo: "toast", title, body }, location.origin); return; }
  const el = document.createElement("div");
  el.className = "page-toast";
  el.innerHTML = `<strong>${esc(title)}</strong><div>${esc(body)}</div>`;
  document.body.append(el);
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 300); }, 3200);
}

/** A button the demo cannot carry out. */
export const demoOnly = what => notify(`Visual demo: ${what}`, `This is a visual demo, so ${what.charAt(0).toLowerCase() + what.slice(1)} does nothing here; the app does it on your desktop.`);

const row = (icon, label, help, control = "") =>
  `<div class="row"><span class="icon">${icon}</span><div class="text"><div class="label">${esc(label)}</div>${help ? `<div class="help">${esc(help)}</div>` : ""}</div><div class="control">${control}</div></div>`;
const thing = (icon, label, help, control = "") =>
  `<div class="row thing"><span class="tile">${icon}</span><div class="text"><div class="label">${esc(label)}</div><div class="help">${esc(help)}</div></div><div class="control">${control}</div></div>`;
const sw = (key, on) => `<button class="switch ${on ? "on" : ""}" data-part="${key}" aria-pressed="${on}"></button>`;
const sel = (key, list, v) => `<select data-part-select="${key}">${list.map(o => `<option ${o === v ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
const btn = (key, label, primary, what = label) => `<button class="action ${primary ? "primary" : ""}" data-part="${key}" data-what="${esc(what)}">${esc(label)}</button>`;

// Lower resolutions are worked out the way the app does (resolutions.rs).
const RESOLUTIONS = ["1920 × 1200", "1680 × 1050", "1600 × 1000", "1536 × 960", "1440 × 900", "1280 × 800", "1200 × 750", "1152 × 720", "960 × 600"];

const SERVICE_TABS = [
  ["At login", "Apps at login", () => row(I.info, "Add an app", "Start an installed app when you log in", btn("noop", "Add", false, "Adding an app at login"))],
  ["Default apps", "Default apps", () => [["Web browser", "Opens links", "Firefox"], ["Mail", "Opens email links", "Thunderbird"], ["Terminal", "Super+T and the terminal in the launcher", "kitty"], ["Files", "Super+E and opening folders", "Files"]]
    .map(([l, h, v]) => row(I.info, l, h, sel("default-app", [v, "Other…"], v))).join("")],
  ["Background", "Background services", () => [["Battery notifications", "battery-notify.service", "svc1"], ["Power profile on plug", "power-auto.service", "svc2"], ["Dotwatch", "keeps the config links in place", "svc3"]]
    .map(([l, h, k]) => row(I.server, l, h, sw(k, st[k]))).join("")],
  ["On demand", "On demand", () => row(I.server, "Windows VM", "Started only when you open it", sw("svc4", st.svc4)) + row(I.server, "Games browser", "Started only when you open it", sw("svc5", st.svc5))],
  ["Sync", "Syncs", () => row(I.info, "Immich sync", "Photos, every hour", sw("svc6", st.svc6)) + row(I.info, "Jellyfin sync", "Music, every day", sw("svc7", st.svc7))],
  ["System", "System services", () => row(I.server, "Bluetooth", "bluetooth.service", sw("svc8", st.svc8)) + row(I.server, "Printing", "cups.service", sw("svc9", st.svc9))],
];

const PARTS = {
  network: {
    "Wi-Fi": () => row(I.wifi, "Wi-Fi", st.wifi ? `Connected to ${st.connected}` : "Off", sw("wifi", st.wifi)) + (st.wifi
      ? ["Home-5G", "Cafe Guest", "Neighbour"].map(n => `<div class="row" style="padding-left:52px"><div class="text"><div class="label">${esc(n)}${n === st.connected ? ' <span class="badge">Connected</span>' : ""}</div><div class="help">${n === "Cafe Guest" ? "Open" : "Secured"}</div></div><div class="control">${n === st.connected ? "" : `<button class="action" data-part="join:${esc(n)}">Connect</button>`}</div></div>`).join("") : ""),
    "Wired": () => row(I.plug, "Wired", "Cable unplugged"),
    "VPN": () => row(I.shield, "VPN", "None set up", btn("noop", "Add", false, "Setting up a VPN")),
    "Airplane mode and hotspot": () => row(I.plane, "Airplane mode", "Turns off Wi-Fi and Bluetooth", sw("airplane", st.airplane)) + row(I.wifi, "Hotspot", "Share this computer's connection", sw("hotspot", st.hotspot)),
  },
  bluetooth: {
    "Bluetooth": () => row(I.bt, "Bluetooth", st.bluetooth ? "On, visible as this-pc" : "Off", sw("bluetooth", st.bluetooth)),
    "Paired devices": () => st.devices.map(([n, ic, on], i) => thing(ic, n, on ? "Connected" : "Paired", `<button class="action ${on ? "" : "primary"}" data-part="dev:${i}">${on ? "Disconnect" : "Connect"}</button>`)).join(""),
    "Add a device": () => row(I.bt, "Add a device", "Scans for devices nearby", btn("noop", "Scan", true, "Scanning for devices")),
  },
  sound: {
    "Output": () => thing(I.speaker, "Built-in Audio Analog Stereo", "Built-in · Stereo", btn("noop", "Test", true, "Playing the speaker test")) +
      row("", "Volume", "", `<input type="range" min="0" max="100" value="${st.volume}" data-part-range="volume"><span class="value">${st.volume}%</span>`),
    "Input": () => thing(I.mic, "Built-in Microphone", "Built-in · Mono", btn("listen", st.listening ? "Stop" : "Test", !st.listening)) +
      row("", "Volume", "", `<input type="range" min="0" max="100" value="${st.mic}" data-part-range="mic"><span class="value">${st.mic}%</span>`) +
      (st.listening ? `<div class="meter"><div style="width:${st.level}%"></div></div><div class="help" style="margin:0 14px 10px 52px;color:var(--muted-deep);font-size:12px">The demo makes up a level; the app uses your microphone</div>` : ""),
    "Apps": () => `<div class="note">Nothing is playing</div>`,
  },
  displays: {
    "Monitors": () => `<div class="layout"><div class="mon">${I.laptop}<strong>Built-in</strong><div class="help">${esc(st.resolution)}</div></div></div>` +
      thing(I.laptop, "Built-in display", "eDP-1 · 15.9 inch") +
      row("", "Resolution", st.resolution !== RESOLUTIONS[0] ? "Scaled up to fill 1920 × 1200" : "", sel("resolution", RESOLUTIONS, st.resolution)) +
      row("", "Refresh rate", "", sel("rate", ["60 Hz", "48 Hz"], st.rate)) +
      row("", "Scale", "", sel("scale", ["100%", "125%", "150%", "175%", "200%"], st.scale)) +
      row("", "Rotation", "", sel("rotation", ["Normal", "90°", "180°", "270°"], st.rotation)),
  },
  camera: {
    "Cameras": () => thing(I.webcam, "Built-in Front Camera", "Faces you · Up to 1920 × 1080", btn("camera", st.camera ? "Stop" : "Test", !st.camera)) +
      (st.camera ? `<div class="preview">The app shows your camera here; the demo does not use it</div>` : "") +
      row("", "Mirror", "Show the picture turned, as in a mirror", sw("mirror", st.mirror)) +
      row("", "Picture size", "What the test asks the camera for", sel("size", ["Automatic", "1920 × 1080", "1280 × 720", "640 × 480"], st.size)),
  },
  keyboard: {
    "Layouts": () => row(I.key, "English (US)", "us", btn("noop", "Remove", false, "Removing a layout")) + row(I.key, "Estonian", "ee · no dead keys", btn("noop", "Remove", false, "Removing a layout")),
    "Shortcuts": () => row(I.key, "Key binds", "Search, run and change every key bind", btn("noop", "Open", true, "The key binds page")),
  },
  appearance: {
    "Themes": () => row(I.info, "Icon theme", "Papirus-Dark", btn("noop", "Change", false, "Changing the icon theme")) + row(I.info, "Cursor theme", "Adwaita", btn("noop", "Change", false, "Changing the cursor theme")),
  },
  about: {
    "This system": () => thing(I.cpu, "Fedora Linux 44", "A laptop · up 3 h 20 min") + row(I.cpu, "Processor", "13th Gen Intel Core i5, 12 threads") + row(I.cpu, "Memory", "16 GB"),
  },
};

/** Whether panel `p` shows its own settings now: on Services they are the
 * Sync tab's, as in the app. */
export function showsSettings(p) {
  return p.id !== "services" || SERVICE_TABS[st.tab][0] === "Sync";
}

/** The part cards of panel `p`: [title, inner HTML] each. */
export function partCards(p, values, refresh) {
  redraw = refresh;
  if (p.id === "services") {
    const [, title, body] = SERVICE_TABS[st.tab];
    const tabs = `<div class="tabs">${SERVICE_TABS.map(([label], i) => `<button class="${i === st.tab ? "on" : ""}" data-part="tab:${i}">${esc(label)}</button>`).join("")}</div>`;
    return [["Services", `<div style="padding:4px 8px 8px">${tabs}</div>`], [title, body()]];
  }
  const own = PARTS[p.id] || {};
  const titles = p.parts.map(part => part.title);
  if (p.id === "camera") titles.push("Cameras");
  return titles.map(t => [t, own[t] ? own[t]() : `<div class="note">${esc(t)}: in the app this part reads your system. This is a visual demo, so it is left out here.</div>`]);
}

let meter = null;
document.addEventListener("click", e => {
  const b = e.target.closest("[data-part]");
  if (!b) return;
  const k = b.dataset.part;
  if (k === "noop") { demoOnly(b.dataset.what || b.textContent.trim()); return; }
  if (k.startsWith("tab:")) st.tab = +k.slice(4);
  else if (k.startsWith("join:")) st.connected = k.slice(5);
  else if (k.startsWith("dev:")) { const d = st.devices[+k.slice(4)]; d[2] = !d[2]; }
  else if (k === "listen") {
    st.listening = !st.listening;
    clearInterval(meter);
    if (st.listening) meter = setInterval(() => { st.level = Math.max(4, Math.min(96, st.level + (Math.random() - .45) * 30)); const m = document.querySelector(".meter div"); if (m) m.style.width = st.level + "%"; }, 120);
  }
  else if (k === "camera") { st.camera = !st.camera; if (st.camera) notify("Visual demo: camera test", "The app shows your camera live; the demo never turns it on."); }
  else if (k in st) {
    st[k] = !st[k];
    if (k.startsWith("svc")) notify("Visual demo: services", "The switch moves, but no service starts or stops here.");
  }
  redraw();
});
document.addEventListener("change", e => {
  const k = e.target.dataset.partSelect;
  if (k) { st[k] = e.target.value; redraw(); }
});
document.addEventListener("input", e => {
  const k = e.target.dataset.partRange;
  if (k) { st[k] = +e.target.value; e.target.nextElementSibling.textContent = st[k] + "%"; }
});
