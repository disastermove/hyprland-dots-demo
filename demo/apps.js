// The demo's apps, each a function that builds a window's body:
// { title, body (element), focus? }. They are pretend: nothing runs and
// nothing is saved, and they say so when asked to.
import { h, esc, icon, toast, popups, demoOnly } from "./core.js";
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

export const APPS = { terminal, files, firefox, editor, calculator };

/** What a launcher app opens: a demo app, or a notice. */
export const LAUNCHABLE = {
  kitty: "terminal", Files: "files", Firefox: "firefox", "Text Editor": "editor", Calculator: "calculator",
  "Visual Studio Code": "editor", btop: "sysmon",
};

export function launch(wm, name) {
  const what = LAUNCHABLE[name];
  if (name === "Settings") return popups.settings();
  if (what === "sysmon") return popups.open("sysmon");
  if (what) return wm.open(what);
  toast(`Visual demo: ${name}`, `${name} is not in the demo; on your desktop it would open now.`, "Launcher");
}
