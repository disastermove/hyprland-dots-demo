// The popups, each a function that builds it: { el, keys(e) -> handled,
// focus, place: "center" | "right" | "left" | "middle" }.
import { state, h, esc, icon, toast, changed, popups, clock } from "./core.js";
import { APPS, CLIPBOARD, EVENTS, PROCESSES, WALLPAPERS } from "./data.js";
import { sorted } from "./rank.js";

/** The value of an arithmetic expression (+ - * / % and brackets), or
 * null when it is not one. Parsed here, never run as code. */
export function arithmetic(text) {
  const tokens = String(text).match(/\d+(?:\.\d+)?|[-+*/%()]|\S/g) || [];
  let i = 0;
  const peek = () => tokens[i];
  const number = () => {
    const t = tokens[i++];
    if (t === "-") { const v = number(); return v === null ? null : -v; }
    if (t === "(") { const v = sum(); if (tokens[i++] !== ")") return null; return v; }
    return /^\d/.test(t || "") ? parseFloat(t) : null;
  };
  const product = () => {
    let v = number();
    while (v !== null && ["*", "/", "%"].includes(peek())) {
      const op = tokens[i++], r = number();
      if (r === null) return null;
      v = op === "*" ? v * r : op === "/" ? v / r : v % r;
    }
    return v;
  };
  const sum = () => {
    let v = product();
    while (v !== null && ["+", "-"].includes(peek())) {
      const op = tokens[i++], r = product();
      if (r === null) return null;
      v = op === "+" ? v + r : v - r;
    }
    return v;
  };
  if (!tokens.length) return null;
  const v = sum();
  return v !== null && i === tokens.length && Number.isFinite(v) ? v : null;
}

/** A list the arrows move through and Enter picks from. */
function listKeys(get, set, count, pick) {
  return e => {
    if (e.key === "ArrowDown") { set((get() + 1) % Math.max(count(), 1)); return true; }
    if (e.key === "ArrowUp") { set((get() - 1 + count()) % Math.max(count(), 1)); return true; }
    if (e.key === "Enter") { pick(get()); return true; }
    return false;
  };
}

// Launcher: typing ranks the apps as the real one does (rank.js), "=" sums.
export function launcher() {
  const el = h(`<div class="popup center launcher">
    <div class="search">${icon("search", "accent")}<input placeholder="Search apps, actions, or type = to calculate" aria-label="Search"><span class="sub"></span></div>
    <div class="list"></div>
    <div class="footer-keys">↑↓ navigate · ↵ launch · Esc close · point at an app to see its command</div></div>`);
  const input = el.querySelector("input");
  const list = el.querySelector(".list");
  let sel = 0;
  let shown = [];
  const calc = q => {
    if (!q.startsWith("=")) return null;
    const v = arithmetic(q.slice(1));
    return v === null ? null : String(+v.toFixed(10));
  };
  const draw = () => {
    const q = input.value;
    const sum = calc(q);
    shown = sum !== null ? [] : sorted(APPS, q);
    el.querySelector(".search .sub").textContent = sum !== null ? "" : shown.length;
    list.innerHTML = sum !== null
      ? `<div class="row sel"><div class="app-icon" style="background:var(--accent)">${icon("equal")}</div><div class="grow"><strong>${esc(sum)}</strong><div class="sub">Enter copies the answer</div></div></div>`
      : `<p class="section-label">Applications · ${shown.length}</p>` + shown.map((a, i) => `
        <div class="row click ${i === sel ? "sel" : ""}" data-i="${i}">
          <div class="app-icon" style="background:${a.color}">${icon(a.icon)}</div>
          <div class="grow"><strong class="ellipsis">${esc(a.name)}</strong><div class="sub ellipsis" data-cmd="${esc(a.command.join(" "))}">${esc(a.comment)}</div></div>
          ${i === sel ? `<span class="accent">↵</span>` : ""}</div>`).join("");
    list.querySelectorAll(".row.click").forEach(r => {
      const sub = r.querySelector(".sub");
      const comment = sub.textContent;
      r.onmouseenter = () => { sub.textContent = sub.dataset.cmd; sub.classList.add("cmd"); };
      r.onmouseleave = () => { sub.textContent = comment; sub.classList.remove("cmd"); };
      r.onclick = () => launch(+r.dataset.i);
    });
    changed();
  };
  const launch = i => {
    const sum = calc(input.value);
    if (sum !== null) { navigator.clipboard?.writeText(sum); toast("Copied", sum, "Launcher"); popups.close(); return; }
    const app = shown[i];
    if (!app) return;
    popups.close();
    if (app.name === "Settings") { popups.settings(); return; }
    toast(`Opening ${app.name}`, "In the demo nothing runs; on your desktop it would start now.", "Launcher");
  };
  input.oninput = () => { sel = 0; draw(); };
  draw();
  const move = listKeys(() => sel, v => { sel = v; draw(); }, () => shown.length, launch);
  return { el, place: "center", focus: input, keys: e => (calc(input.value) !== null && e.key === "Enter" ? (launch(0), true) : move(e)) };
}

// Quick actions: tiles that do the demo's version of each action.
export function quickActions() {
  const tiles = [
    ["mic-off", "Microphone", () => { state.micMuted = !state.micMuted; return state.micMuted ? "Microphone muted" : "Microphone on"; }, () => state.micMuted],
    ["monitor", "Screenshot", () => { flash(); return "Screenshot saved to Pictures (not in the demo)"; }],
    ["video", "Record", () => { state.recording = !state.recording; return state.recording ? "Recording: a red dot shows in the bar" : "Recording stopped"; }, () => state.recording],
    ["pipette", "Color picker", () => { navigator.clipboard?.writeText("#ff7a1a"); return "Picked #ff7a1a and copied it"; }],
    ["settings", "Settings", () => { popups.close(); popups.settings(); return null; }],
    ["keyboard", "Keybinds", () => { popups.open("keys"); return null; }],
    ["coffee", "Stay awake", () => { state.awake = !state.awake; return state.awake ? "The screen stays on" : "Idle again"; }, () => state.awake],
    ["moon", "Do not disturb", () => { state.quiet = !state.quiet; return state.quiet ? "Notifications held" : "Notifications on"; }, () => state.quiet],
    ["palette", "Wallpaper", () => { nextWallpaper(); return "New wallpaper"; }],
  ];
  const el = h(`<div class="popup" style="right:12px;top:8px;width:360px"><h3>Quick actions</h3>
    <div class="card"><p class="section-label">Actions</p><div class="grid3"></div><p class="footer-keys status"></p></div>
    <div class="footer-keys">click a tile · Esc close</div></div>`);
  const grid = el.querySelector(".grid3");
  const draw = text => {
    grid.innerHTML = tiles.map(([ic, label, , on], i) => `<button class="tile ${on && on() ? "on" : ""}" data-i="${i}">${icon(ic)}<span>${label}</span></button>`).join("");
    if (text) el.querySelector(".status").textContent = text;
    grid.querySelectorAll(".tile").forEach(b => b.onclick = () => { const t = tiles[+b.dataset.i][2](); if (t) draw(t); changed(); });
    changed();
  };
  draw("Microphone muted");
  return { el, place: "right" };
}

function flash() {
  const d = document.getElementById("dim");
  d.style.background = "#fff"; d.style.opacity = ".7";
  setTimeout(() => { d.style.opacity = "0"; setTimeout(() => (d.style.background = "#000"), 200); }, 90);
}

export function nextWallpaper() {
  state.wallpaper = (state.wallpaper + 1) % WALLPAPERS.length;
  document.getElementById("wallpaper").style.background = WALLPAPERS[state.wallpaper];
}

// Sound: output and input with their volumes; the bar follows.
export function sound() {
  const el = h(`<div class="popup" style="right:120px;top:8px;width:min(560px,94vw)"><h3>Sound</h3>
    <div class="card"><p class="section-label">Output</p>
      <div class="row">${icon("speaker", "accent")}<div class="grow"><strong>Built-in Audio</strong><div class="sub">Speakers · Stereo</div></div></div>
      <div class="row"><button class="pill out-mute">${icon("volume-2")}</button><input type="range" class="out" min="0" max="100"><span class="out-v" style="width:44px;text-align:right"></span></div></div>
    <div class="card"><p class="section-label">Input</p>
      <div class="row">${icon("mic", "accent")}<div class="grow"><strong>Built-in Microphone</strong><div class="sub">Mono</div></div></div>
      <div class="row"><button class="pill in-mute">${icon("mic")}</button><input type="range" class="in" min="0" max="100"><span class="in-v" style="width:44px;text-align:right"></span></div></div>
    <div class="card"><p class="section-label">Apps</p><div class="sub">Nothing is playing</div></div>
    <div class="footer-keys">drag a slider · click the symbol to mute · Esc close</div></div>`);
  const out = el.querySelector(".out"), inp = el.querySelector(".in");
  const draw = () => {
    out.value = state.volume; inp.value = state.mic;
    el.querySelector(".out-v").textContent = state.outputMuted ? "Muted" : state.volume + "%";
    el.querySelector(".in-v").textContent = state.micMuted ? "Muted" : state.mic + "%";
    el.querySelector(".out-v").className = "out-v " + (state.outputMuted ? "red" : "");
    el.querySelector(".in-v").className = "in-v " + (state.micMuted ? "red" : "");
    changed();
  };
  out.oninput = () => { state.volume = +out.value; state.outputMuted = false; draw(); };
  inp.oninput = () => { state.mic = +inp.value; state.micMuted = false; draw(); };
  el.querySelector(".out-mute").onclick = () => { state.outputMuted = !state.outputMuted; draw(); };
  el.querySelector(".in-mute").onclick = () => { state.micMuted = !state.micMuted; draw(); };
  draw();
  return { el, place: "right" };
}

// Power: battery, profile, backlights (the screen one dims the demo), session.
export function power() {
  const el = h(`<div class="popup" style="right:12px;top:8px;width:380px"><h3>Power</h3>
    <div class="card" style="display:flex;gap:16px;align-items:center"><div class="ring" style="--p:${state.battery}"><span>${state.battery}%</span></div>
      <div><span class="pill green" style="cursor:default">● Plugged in</span><div class="sub" style="margin-top:8px">Energy 30.3 / 37.9 Wh<br>Health 66% of 57.0 Wh new</div></div></div>
    <div class="card"><p class="section-label">Power profile</p><div class="profiles"></div><div class="sub profile-help" style="margin-top:8px"></div></div>
    <div class="card"><p class="section-label">Backlight</p>
      <div class="row">${icon("sun")}<span style="width:70px">Screen</span><input type="range" class="screen" min="20" max="100"></div>
      <div class="row">${icon("keyboard")}<span style="width:70px">Keyboard</span><input type="range" class="kbd" min="0" max="100"></div></div>
    <div class="session">
      <button data-a="sleep">${icon("moon")}Sleep</button><button data-a="logout">${icon("log-out")}Logout</button>
      <button data-a="reboot">${icon("rotate-ccw")}Reboot</button><button data-a="off" class="danger">${icon("power")}Shutdown</button></div>
    <div class="footer-keys">Esc close</div></div>`);
  const help = { Performance: "Maximum speed. Runs hotter and drains the battery.", Balanced: "Speed when needed, quiet otherwise.", Saver: "Longest battery life.", Cool: "Fans and heat kept low." };
  const draw = () => {
    el.querySelector(".profiles").innerHTML = Object.keys(help).map(p => `<button class="${p === state.profile ? "on" : ""}">${p}</button>`).join("");
    el.querySelectorAll(".profiles button").forEach(b => b.onclick = () => { state.profile = b.textContent; draw(); });
    el.querySelector(".profile-help").textContent = help[state.profile];
    changed();
  };
  const screen = el.querySelector(".screen"), kbd = el.querySelector(".kbd");
  screen.value = state.screen; kbd.value = state.keyboard;
  screen.oninput = () => { state.screen = +screen.value; document.getElementById("dim").style.opacity = String((100 - state.screen) / 130); };
  kbd.oninput = () => { state.keyboard = +kbd.value; };
  el.querySelectorAll(".session button").forEach(b => b.onclick = () => {
    popups.close();
    if (b.dataset.a === "sleep" || b.dataset.a === "logout") popups.open("lock");
    else blackout(b.dataset.a === "reboot");
  });
  draw();
  return { el, place: "right" };
}

function blackout(reboot) {
  const d = document.getElementById("dim");
  d.style.opacity = "1"; d.style.pointerEvents = "auto";
  d.innerHTML = reboot ? "" : `<div style="display:grid;place-items:center;height:100%;color:#78716c">Off. Click to start again.</div>`;
  const on = () => { d.style.opacity = "0"; d.style.pointerEvents = "none"; d.innerHTML = ""; d.onclick = null; };
  if (reboot) setTimeout(on, 1400); else d.onclick = on;
}

// Bluetooth: devices to connect and disconnect.
export function bluetooth() {
  const el = h(`<div class="popup" style="right:200px;top:8px;width:380px"><h3>Bluetooth</h3>
    <div class="card"><div class="row"><div class="app-icon" style="background:var(--accent)">${icon("bluetooth")}</div><div class="grow"><strong>this-pc</strong><div class="sub count"></div></div><button class="pill scan">${icon("rotate-cw")} Scan</button></div></div>
    <div class="card"><p class="section-label">My devices</p><div class="devices"></div></div>
    <div class="footer-keys">click a device to connect or disconnect · Esc close</div></div>`);
  const draw = () => {
    const on = state.bluetooth.filter(d => d.connected).length;
    el.querySelector(".count").textContent = on ? `On, ${on} connected` : "On, nothing connected";
    el.querySelector(".devices").innerHTML = state.bluetooth.map((d, i) => `<div class="row click" data-i="${i}">${icon(d.icon, d.connected ? "accent" : "")}<div class="grow"><strong>${esc(d.name)}</strong><div class="sub">${d.connected ? "Connected" : "Paired"}</div></div>${icon("settings")}</div>`).join("");
    el.querySelectorAll(".devices .row").forEach(r => r.onclick = () => {
      const d = state.bluetooth[+r.dataset.i];
      r.querySelector(".sub").textContent = d.connected ? "Disconnecting…" : "Connecting…";
      setTimeout(() => { d.connected = !d.connected; draw(); toast(d.connected ? "Connected" : "Disconnected", d.name, "Bluetooth"); }, 700);
    });
    changed();
  };
  el.querySelector(".scan").onclick = () => toast("Scanning", "Nothing new nearby in the demo", "Bluetooth");
  draw();
  return { el, place: "right" };
}

// Clipboard: the history, searchable; Enter copies.
export function clipboard() {
  const el = h(`<div class="popup center" style="width:min(560px,94vw)"><h3>Clipboard</h3>
    <div class="search card" style="display:flex;gap:10px;align-items:center;border-color:var(--accent)">${icon("clipboard")}<input style="flex:1;background:none;border:0;outline:none;color:var(--fg);font:15px var(--font)" placeholder="Search clipboard history"></div>
    <div class="list card" style="max-height:50vh;overflow:auto"></div>
    <div class="footer-keys">↑↓ navigate · ↵ copy · Esc close</div></div>`);
  const input = el.querySelector("input");
  let sel = 0, shown = [];
  const draw = () => {
    shown = CLIPBOARD.filter(t => t.toLowerCase().includes(input.value.toLowerCase()));
    el.querySelector(".list").innerHTML = `<p class="section-label">History · ${shown.length}</p>` + shown.map((t, i) => `<div class="row click ${i === sel ? "sel" : ""}" data-i="${i}">
      <span class="sub" style="width:34px">${4979 - CLIPBOARD.indexOf(t)}</span>${/^#[0-9a-f]{6}$/i.test(t) ? `<span style="width:28px;height:28px;border-radius:6px;background:${t}"></span>` : ""}<span class="grow ellipsis">${esc(t)}</span></div>`).join("");
    el.querySelectorAll(".list .row").forEach(r => r.onclick = () => copy(+r.dataset.i));
  };
  const copy = i => { if (!shown[i]) return; navigator.clipboard?.writeText(shown[i]); popups.close(); toast("Copied", shown[i], "Clipboard"); };
  input.oninput = () => { sel = 0; draw(); };
  draw();
  return { el, place: "center", focus: input, keys: listKeys(() => sel, v => { sel = v; draw(); }, () => shown.length, copy) };
}

// Day panel: the month with its events, quiet and awake, notifications.
export function dayPanel() {
  const now = new Date();
  let shownMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const el = h(`<div class="popup center daypanel"><div>
      <div class="card"><div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><strong class="month" style="flex:1;font-size:16px"></strong>
        <button class="pill prev">‹</button><button class="pill today">Today</button><button class="pill next">›</button></div><div class="cal"></div></div>
      <div class="card"><p class="section-label">Events</p><div class="events"></div></div></div>
    <div><div class="toggle-row"><button class="quiet"></button><button class="awake"></button></div>
      <div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><p class="section-label" style="margin:0">Notifications</p><button class="pill clear">${icon("trash-2")}</button></div><div class="notes" style="margin-top:8px"></div></div></div></div>`);
  const draw = () => {
    const y = shownMonth.getFullYear(), m = shownMonth.getMonth();
    el.querySelector(".month").textContent = shownMonth.toLocaleDateString([], { month: "long", year: "numeric" });
    const first = (new Date(y, m, 1).getDay() + 6) % 7;
    const days = new Date(y, m + 1, 0).getDate();
    let cells = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => `<div class="dow">${d}</div>`).join("");
    for (let i = 0; i < 42; i++) {
      const d = new Date(y, m, i - first + 1);
      const inMonth = d.getMonth() === m;
      const today = d.toDateString() === now.toDateString();
      const ev = inMonth ? EVENTS.filter(e => e.day === d.getDate()) : [];
      cells += `<div class="day ${inMonth ? "" : "other"} ${today ? "today" : ""}">${d.getDate()}<div class="dots">${ev.map(() => "<i></i>").join("")}</div></div>`;
    }
    el.querySelector(".cal").innerHTML = cells;
    el.querySelector(".events").innerHTML = EVENTS.map(e => `<div class="row"><span class="accent" style="width:70px">${new Date(y, m, e.day).toLocaleDateString([], { day: "numeric", month: "short" })}</span><span>${esc(e.title)}</span></div>`).join("");
    const q = el.querySelector(".quiet"), a = el.querySelector(".awake");
    q.className = "quiet " + (state.quiet ? "on" : ""); q.innerHTML = `${icon(state.quiet ? "bell-off" : "bell")} Quiet`;
    a.className = "awake " + (state.awake ? "on" : ""); a.innerHTML = `${icon("coffee")} ${state.awake ? "Awake" : "Idle allowed"}`;
    el.querySelector(".notes").innerHTML = state.notifications.length
      ? state.notifications.map(n => `<div class="toast" style="animation:none;margin-bottom:6px">${icon("info", "accent")}<div class="grow"><strong>${esc(n.title)}</strong> <span class="sub">${n.time}</span><div class="app">${esc(n.app)}</div><div>${esc(n.body)}</div></div></div>`).join("")
      : `<div class="sub">No notifications</div>`;
    changed();
  };
  el.querySelector(".prev").onclick = () => { shownMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth() - 1, 1); draw(); };
  el.querySelector(".next").onclick = () => { shownMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth() + 1, 1); draw(); };
  el.querySelector(".today").onclick = () => { shownMonth = new Date(now.getFullYear(), now.getMonth(), 1); draw(); };
  el.querySelector(".quiet").onclick = () => { state.quiet = !state.quiet; draw(); };
  el.querySelector(".awake").onclick = () => { state.awake = !state.awake; draw(); };
  el.querySelector(".clear").onclick = () => { state.notifications = []; draw(); };
  draw();
  return { el, place: "center" };
}

// System monitor: moving graphs of made-up load.
export function sysmon() {
  const el = h(`<div class="popup center sysmon"><div>
      <div class="card"><div style="display:flex;justify-content:space-between"><p class="section-label">CPU · 12 threads</p><strong class="cpu-v green"></strong></div><canvas class="graph cpu" width="560" height="110"></canvas></div>
      <div class="card bars"><p class="section-label">Memory · 16 GB</p>
        <div class="line"><span>Used</span><div class="track"><div class="fill used" style="background:var(--green)"></div></div><span class="used-v"></span></div>
        <div class="line"><span>Cached</span><div class="track"><div class="fill cached" style="background:var(--accent)"></div></div><span>5.2 GB</span></div>
        <div class="line"><span>Swap</span><div class="track"><div class="fill" style="width:6%;background:var(--accent)"></div></div><span>0.5 GB</span></div></div>
      <div class="card"><div style="display:flex;justify-content:space-between"><p class="section-label">Network</p><span class="net-v sub"></span></div><canvas class="graph net" width="560" height="80" style="height:80px"></canvas></div></div>
    <div><div class="card"><p class="section-label">Processes by CPU</p><div class="procs"></div></div>
      <div class="card bars"><p class="section-label">Disks</p>
        <div class="line"><span>/</span><div class="track"><div class="fill" style="width:24%;background:var(--green)"></div></div><span>110 GB</span></div>
        <div class="line"><span>/home</span><div class="track"><div class="fill" style="width:51%;background:var(--yellow)"></div></div><span>720 GB</span></div></div></div>
    <div class="footer-keys" style="grid-column:1/-1">Esc close · the numbers are made up</div></div>`);
  const cpu = [], net = [];
  for (let i = 0; i < 60; i++) { cpu.push(8 + Math.random() * 10); net.push(Math.random() * 30); }
  const plot = (canvas, data, color, max) => {
    const c = canvas.getContext("2d"), w = canvas.width, hgt = canvas.height;
    c.clearRect(0, 0, w, hgt);
    c.strokeStyle = "#2a2624"; c.lineWidth = 1;
    for (let y = 0; y < hgt; y += hgt / 4) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.beginPath(); c.strokeStyle = color; c.lineWidth = 2;
    data.forEach((v, i) => { const x = (i / (data.length - 1)) * w, y = hgt - (v / max) * hgt; i ? c.lineTo(x, y) : c.moveTo(x, y); });
    c.stroke(); c.lineTo(w, hgt); c.lineTo(0, hgt); c.closePath(); c.fillStyle = color + "22"; c.fill();
  };
  const tick = () => {
    const last = cpu[cpu.length - 1];
    cpu.push(Math.max(2, Math.min(95, last + (Math.random() - .5) * 14))); cpu.shift();
    net.push(Math.max(0, Math.min(100, net[net.length - 1] + (Math.random() - .5) * 25))); net.shift();
    plot(el.querySelector(".cpu"), cpu, "#2ee59d", 100);
    plot(el.querySelector(".net"), net, "#ff7a1a", 100);
    el.querySelector(".cpu-v").textContent = Math.round(cpu[cpu.length - 1]) + "%";
    el.querySelector(".net-v").textContent = `↓ ${Math.round(net[net.length - 1] * 9)} kB/s ↑ ${Math.round(net[net.length - 1] * 2)} kB/s`;
    const used = 38 + Math.round(Math.random() * 4);
    el.querySelector(".used").style.width = used + "%"; el.querySelector(".used-v").textContent = (used * 0.16).toFixed(1) + " GB";
    el.querySelector(".cached").style.width = "32%";
    const procs = PROCESSES.map((n, i) => ({ n, pid: 1000 + i * 137, cpu: Math.max(0, (i === 0 ? 6 : 12 / (i + 1)) + (Math.random() - .5) * 3), mem: (2.5 / (i + 1)).toFixed(1) }))
      .sort((a, b) => b.cpu - a.cpu);
    el.querySelector(".procs").innerHTML = `<div class="proc head"><span>PID</span><span>Name</span><span>CPU</span><span>Mem</span></div>` +
      procs.map(p => `<div class="proc"><span class="sub">${p.pid}</span><span>${p.n}</span><span class="green">${p.cpu.toFixed(1)}%</span><span>${p.mem}%</span></div>`).join("");
  };
  tick();
  const timer = setInterval(tick, 700);
  return { el, place: "center", closed: () => clearInterval(timer) };
}

// Key binds: the real ones, with Alt standing in for Super here.
export function keys() {
  const binds = [["R", "Launcher"], ["A", "Quick actions"], ["S", "Sound"], ["V", "Clipboard"], ["D", "Day panel"], ["N", "Notifications"],
    ["M", "System monitor"], ["I", "Settings"], ["Shift B", "Bluetooth"], ["Shift E", "Power"], ["L", "Lock"], ["W", "Next wallpaper"], ["1–4", "Workspaces"], ["Esc", "Close a popup"]];
  const el = h(`<div class="popup center" style="width:min(520px,94vw)"><h3>Key binds</h3><div class="card">
    ${binds.map(([k, what]) => `<div class="row"><span class="grow">${what}</span>${(k === "Esc" ? [] : ["Alt"]).concat(k.split(" ")).map(x => `<kbd>${x}</kbd>`).join(" ")}</div>`).join("")}
    <p class="sub" style="margin-top:8px">On the desktop these are Super; the browser keeps Super for itself, so the demo uses Alt.</p></div></div>`);
  return { el, place: "center" };
}

export const BUILDERS = { launcher, quickactions: quickActions, sound, power, bluetooth, clipboard, daypanel: dayPanel, sysmon, keys };
export { clock };
