// The demo's apps, each a function that builds a window's body:
// { title, body (element), focus? }. They are pretend: nothing runs and
// nothing is saved, and they say so when asked to.
import { h, esc, icon, toast, popups, demoOnly, state, changed } from "./core.js";
import { PROCESSES } from "./data.js";
import { run, complete, lookup, resolve, shortPath, HOME } from "./shell.js";
import { arithmetic } from "./calc.js";

const WELCOME = `Welcome to the hyprland-dots demo terminal (fish).
Type <span class="accent">help</span> for the commands, Tab to complete, ↑ for history.
`;

// Terminal: a shell on the made-up file system (shell.js).
export function terminal(wm) {
  const env = { cwd: HOME, history: [] };
  let back = 0;
  const body = h(`<div class="body term-app"><div class="scroll"><div class="lines">${WELCOME}</div>
    <div class="input-line"><span class="prompt"></span><input spellcheck="false" autocomplete="off" aria-label="Command"></div></div></div>`);
  const lines = body.querySelector(".lines"), input = body.querySelector("input"), prompt = body.querySelector(".prompt");
  const drawPrompt = () => { prompt.innerHTML = `<span class="accent">user@demo</span> <span class="sub">${esc(shortPath(env.cwd))}</span> <span class="accent">❯</span> `; };
  drawPrompt();
  const print = (html) => { lines.insertAdjacentHTML("beforeend", html); body.querySelector(".scroll").scrollTop = 1e9; };
  input.onkeydown = e => {
    if (e.key === "Tab") { e.preventDefault(); input.value = complete(input.value, env); return; }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      back = Math.max(0, Math.min(env.history.length, back + (e.key === "ArrowUp" ? 1 : -1)));
      input.value = back ? env.history[env.history.length - back] : "";
      return;
    }
    if (e.key === "l" && e.ctrlKey) { e.preventDefault(); lines.innerHTML = ""; return; }
    if (e.key !== "Enter") return;
    back = 0;
    const line = input.value;
    input.value = "";
    print(`${prompt.innerHTML}${esc(line)}\n`);
    const r = run(line, env);
    if (r.clear) lines.innerHTML = "";
    if (r.out) print(esc(r.out) + "\n");
    drawPrompt();
    if (r.exit) { wm.close(body.closest(".window")); return; }
    if (r.open?.app === "settings") popups.settings(r.open.panel);
    else if (r.open?.popup === "sysmon") wm.open("btop");
    else if (r.open?.app) wm.open(r.open.app, { file: r.open.file });
    else if (r.open?.popup) popups.open(r.open.popup);
    else if (r.open?.workspace) wm.workspace(r.open.workspace);
  };
  body.onclick = () => input.focus();
  return { title: "kitty — fish", body, focus: input, cls: "term" };
}

// Files: browse the made-up file system; a file opens in the editor.
export function files(wm) {
  let cwd = HOME;
  const body = h(`<div class="body files-app"><div class="files-side"></div><div class="files-main"><div class="crumbs"></div><div class="grid"></div></div></div>`);
  const places = [["Home", HOME, "house"], ["Documents", `${HOME}/Documents`, "file-text"], ["Pictures", `${HOME}/Pictures`, "image"], ["Music", `${HOME}/Music`, "music"], ["dotfiles", `${HOME}/dotfiles`, "folder-git-2"]];
  const draw = () => {
    body.querySelector(".files-side").innerHTML = places.map(([n, p, ic]) => `<button class="place ${p === cwd ? "on" : ""}" data-path="${esc(p)}">${icon(ic)} ${esc(n)}</button>`).join("") +
      `<button class="place" data-demo="Trash">${icon("trash-2")} Trash</button>`;
    body.querySelector(".crumbs").innerHTML = `${cwd !== HOME ? `<button data-path="${esc(resolve(cwd, ".."))}">${icon("arrow-left")}</button>` : ""} ${esc(shortPath(cwd))}`;
    const node = lookup(cwd) || {};
    const names = Object.keys(node).sort((a, b) => (typeof node[b] === "object") - (typeof node[a] === "object") || a.localeCompare(b));
    body.querySelector(".grid").innerHTML = names.length ? names.map(n => {
      const dir = typeof node[n] === "object";
      return `<button class="file" data-name="${esc(n)}" title="${dir ? "Open" : "Open in Text Editor"}">${icon(dir ? "folder" : "file-text", dir ? "accent" : "")}<span>${esc(n)}</span></button>`;
    }).join("") : `<p class="sub">This folder is empty.</p>`;
    body.querySelectorAll("[data-path]").forEach(b => b.onclick = () => { cwd = b.dataset.path; draw(); });
    body.querySelectorAll("[data-demo]").forEach(b => b.onclick = () => demoOnly(b.dataset.demo));
    body.querySelectorAll(".file").forEach(b => b.ondblclick = b.onclick = () => {
      const path = resolve(cwd, b.dataset.name);
      if (typeof lookup(path) === "object") { cwd = path; draw(); } else wm.open("editor", { file: path });
    });
    wm.icons();
  };
  draw();
  return { title: "Files", body };
}

// Firefox: one page about the dots, its links real.
export function firefox() {
  const body = h(`<div class="body web-app"><div class="urlbar">${icon("lock")} <span>github.com/Gren-95/hyprland-dots</span></div>
    <div class="page"><h2>hyprland-dots</h2><p>A Hyprland desktop with a Quickshell bar, launcher, notifications and popups in the Tailwind Stone palette, and a native settings app for all of it.</p>
    <p><a href="https://github.com/Gren-95/hyprland-dots" target="_blank" rel="noopener">Get the dots on GitHub ↗</a> · <a href="gallery.html" target="_blank">Pictures of the real desktop ↗</a></p>
    <pre>bash &lt;(curl -fsSL https://raw.githubusercontent.com/Gren-95/hyprland-dots/main/dots.sh) install</pre>
    <p class="sub">In the demo this window is a picture of a browser: only the links above work.</p>
    <button class="pill" data-demo="Browsing">Search the web</button></div></div>`);
  body.querySelector("[data-demo]").onclick = () => demoOnly("Browsing the web");
  return { title: "Firefox — hyprland-dots", body };
}

// Text Editor: edit a file of the made-up file system; saving is pretend.
export function editor(wm, opts = {}) {
  const text = opts.file ? lookup(opts.file) : "";
  const name = opts.file ? opts.file.split("/").pop() : "Untitled";
  const body = h(`<div class="body editor-app"><div class="toolbar"><span class="sub">${esc(opts.file ? shortPath(opts.file) : "New file")}</span><button class="pill">${icon("save")} Save</button></div><textarea spellcheck="false"></textarea></div>`);
  const area = body.querySelector("textarea");
  area.value = typeof text === "string" ? text : "";
  const save = () => demoOnly(`Saving ${name}`, "The text stays in this window until you close it.");
  body.querySelector("button").onclick = save;
  area.onkeydown = e => { if (e.ctrlKey && e.key === "s") { e.preventDefault(); save(); } };
  return { title: `Text Editor — ${name}`, body, focus: area };
}

// Calculator: buttons and typing, worked out by the launcher's parser.
export function calculator() {
  const keys = ["7", "8", "9", "/", "4", "5", "6", "*", "1", "2", "3", "-", "0", ".", "=", "+", "(", ")", "%", "C"];
  const body = h(`<div class="body calc-app"><input class="display" value="" aria-label="Sum"><div class="keys">${keys.map(k => `<button data-k="${k}">${k}</button>`).join("")}</div></div>`);
  const display = body.querySelector(".display");
  const equals = () => { const v = arithmetic(display.value); display.value = v === null ? "Error" : String(+v.toFixed(10)); };
  body.querySelectorAll("[data-k]").forEach(b => b.onclick = () => {
    const k = b.dataset.k;
    if (display.value === "Error") display.value = "";
    if (k === "=") equals(); else if (k === "C") display.value = ""; else display.value += k;
  });
  display.onkeydown = e => { if (e.key === "Enter") equals(); };
  return { title: "Calculator", body, focus: display, small: true };
}

// Settings: the settings page (settings.html) in a tiled window.
export function settings(wm, opts = {}) {
  const body = h(`<div class="body frame-app"><iframe src="settings.html?embed${opts.panel ? "#" + esc(opts.panel) : ""}" title="Settings"></iframe></div>`);
  return { title: "Settings", body, app: "settings" };
}

/** Run `tick` every `ms` while its window is on the shown workspace;
 * stopped for good by the returned function. */
function every(body, ms, tick) {
  const timer = setInterval(() => { if (body.isConnected && body.closest(".workspace")?.dataset.n == state.ws) tick(); }, ms);
  return () => clearInterval(timer);
}

const BARS = "▁▂▃▄▅▆▇█";
const spark = list => list.map(v => BARS[Math.min(7, Math.max(0, Math.round(v / 100 * 7)))]).join("");
const meter = (v, width = 24) => "█".repeat(Math.round(v / 100 * width)).padEnd(width, "·");

// btop: the resource monitor in kitty, as text, with made-up numbers.
export function btop() {
  const cores = Array.from({ length: 8 }, () => Array.from({ length: 28 }, () => 10 + Math.random() * 20));
  const body = h(`<div class="body btop-app"><pre></pre></div>`);
  const pre = body.querySelector("pre");
  let mem = 41;
  const tick = () => {
    cores.forEach(c => { c.push(Math.max(2, Math.min(98, c[c.length - 1] + (Math.random() - .5) * 26 + (state.playing ? 3 : 0)))); c.shift(); });
    mem = Math.max(35, Math.min(60, mem + (Math.random() - .5) * 2));
    const total = cores.reduce((a, c) => a + c[c.length - 1], 0) / cores.length;
    const procs = PROCESSES.map((n, i) => [n, Math.max(0, 9 / (i + 1) + (Math.random() - .5) * 3)]).sort((a, b) => b[1] - a[1]).slice(0, 7);
    pre.innerHTML = `<span class="accent">┌─ cpu ─────────────────────────────────── ${total.toFixed(0).padStart(3)}% ┐</span>
${cores.map((c, i) => `  C${i}  <span class="green">${spark(c)}</span> ${c[c.length - 1].toFixed(0).padStart(3)}%`).join("\n")}
<span class="accent">├─ mem ──────────────────────────────────────────┤</span>
  Used   <span class="green">${meter(mem)}</span> ${(mem * 0.16).toFixed(1)} GB
  Cache  <span class="accent">${meter(30)}</span> 4.8 GB
<span class="accent">├─ proc ─────────────────────────────── cpu% ────┤</span>
${procs.map(([n, c], i) => `  ${String(1200 + i * 211).padEnd(6)} ${n.padEnd(22)} ${c.toFixed(1).padStart(5)}%`).join("\n")}
<span class="accent">└────────────────────────────────────────────────┘</span>`;
  };
  tick();
  return { title: "kitty — btop", body, cls: "term", closed: every(body, 700, tick) };
}

// cava: an audio visualizer; quiet while the player is paused.
export function cava() {
  const body = h(`<div class="body cava-app"><canvas></canvas></div>`);
  const canvas = body.querySelector("canvas");
  const bars = Array.from({ length: 48 }, () => 0);
  let t = 0;
  const tick = () => {
    const w = canvas.width = canvas.clientWidth, hgt = canvas.height = canvas.clientHeight;
    const c = canvas.getContext("2d");
    t += 0.12;
    const bw = w / bars.length;
    const grad = c.createLinearGradient(0, hgt, 0, 0);
    grad.addColorStop(0, "#7c2d12"); grad.addColorStop(.6, "#ff7a1a"); grad.addColorStop(1, "#ffc531");
    c.fillStyle = grad;
    bars.forEach((v, i) => {
      const target = state.playing ? (Math.sin(t + i * .35) * .5 + .5) * (0.35 + Math.random() * .65) * (1 - i / bars.length * .5) : 0.02;
      bars[i] = v + (target - v) * .35;
      const bh = Math.max(2, bars[i] * hgt * .92);
      c.fillRect(i * bw + 1.5, hgt - bh, bw - 3, bh);
    });
  };
  return { title: "kitty — cava", body, cls: "term", closed: every(body, 50, tick) };
}

// Music player: a made-up track; play and pause drive cava, no sound plays.
export function player() {
  const body = h(`<div class="body player-app"><div class="cover"></div><div class="info">
    <strong>Embers</strong><span class="sub">Demo Artist · Warm Stone</span>
    <div class="progress"><div></div></div><div class="times sub"><span class="now">0:00</span><span>3:42</span></div>
    <div class="buttons"><button data-act="prev" title="Previous">${icon("skip-back")}</button><button data-act="play" class="play" title="Play or pause"></button><button data-act="next" title="Next">${icon("skip-forward")}</button></div>
  </div></div>`);
  let pos = 38;
  const draw = () => {
    body.querySelector(".play").innerHTML = icon(state.playing ? "pause" : "play");
    body.querySelector(".progress div").style.width = (pos / 222 * 100) + "%";
    body.querySelector(".now").textContent = `${Math.floor(pos / 60)}:${String(Math.floor(pos % 60)).padStart(2, "0")}`;
    body.querySelector(".cover").classList.toggle("spin", state.playing);
    changed();
  };
  body.querySelectorAll("[data-act]").forEach(b => b.onclick = () => {
    if (b.dataset.act === "play") {
      state.playing = !state.playing;
      if (state.playing) demoOnly("Playing music", "The visualizer moves, but no sound plays.");
    } else { pos = 0; demoOnly(b.dataset.act === "next" ? "The next track" : "The previous track", "There is only one made-up track."); }
    draw();
  });
  draw();
  return { title: "mpv — Embers", body, closed: every(body, 1000, () => { if (state.playing) { pos = (pos + 1) % 222; draw(); } }) };
}

export const APPS = { terminal, files, firefox, editor, calculator, settings, btop, cava, player };

/** What a launcher app opens: a demo app, or a notice. */
export const LAUNCHABLE = {
  kitty: "terminal", Files: "files", Firefox: "firefox", "Text Editor": "editor", Calculator: "calculator",
  "Visual Studio Code": "editor", btop: "btop", "mpv Media Player": "player",
};

export function launch(wm, name) {
  const what = LAUNCHABLE[name];
  if (name === "Settings") return popups.settings();
  if (what) return wm.open(what);
  toast(`Visual demo: ${name}`, `${name} is not in the demo; on your desktop it would open now.`, "Launcher");
}
