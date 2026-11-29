// The demo terminal's shell: a few commands on a made-up file system. Plain
// functions with no DOM, so tests/shell.test.js runs them under node.
// run(line, env) gives { out, clear, exit, open } for the window to show
// and do; env holds the working folder and the history.

export const HOME = "/home/user";

/** The made-up file system: folders are objects, files are strings. */
export const FILES = {
  "README.txt": "Welcome to the hyprland-dots demo.\nEverything here is pretend: nothing runs on your computer.\nTry: ls, cd dotfiles, cat README.md, fastfetch, git log, settings, btop",
  Documents: { "notes.md": "# Notes\n\n- ship the new theme on Friday\n- try the launcher ranking with `code`", "todo.txt": "[x] rounded corners\n[ ] retake the gallery pictures" },
  Downloads: {},
  Music: {},
  Pictures: { Screenshots: {}, wallpapers: { "ember.png": "(a picture)", "ring.png": "(a picture)" } },
  dotfiles: {
    "README.md": "# hyprland-dots\n\nA Hyprland desktop with a Quickshell bar, launcher, notifications and popups\nin the Tailwind Stone palette, and a native settings app for all of it.\n\n    ./dots.sh setup",
    "dots.sh": "#!/bin/bash\n# Installs and manages the dots: setup, status, backup, fix, undo",
    "KEYBINDS.md": "Super+R launcher · Super+T terminal · Super+E files · Super+Q close\nSuper+A quick actions · Super+S sound · Super+V clipboard · Super+M monitor",
    apps: { settings: { "Cargo.toml": "[package]\nname = \"settings\"\n\n[dependencies]\niced = \"0.14\"" } },
    config: {
      hypr: {
        "hyprland.lua": "require(\"modules.general\")\nrequire(\"modules.keys\")\nrequire(\"modules.appearance\")",
        modules: {
          "keys.lua": "hl.bind(var_mainMod .. \" + R\", hl.dsp.global(\"quickshell:spotlight\"))\nhl.bind(var_mainMod .. \" + T\", hl.dsp.exec_cmd(\"kitty\"))\nhl.bind(var_mainMod .. \" + Q\", hl.dsp.window.close())",
          "general.lua": "var_mainMod = \"SUPER\"\nhl.config({ general = { gaps_in = 5, gaps_out = 10, border_size = 2 } })",
          "appearance.lua": "hl.config({ decoration = { rounding = 12, blur = { enabled = true } } })",
        },
      },
      quickshell: { "shell.qml": "// The bar, launcher, notifications and every popup", "Theme.qml": "readonly property color bg: \"#1c1917\"\nreadonly property color accent: \"#ff7a1a\"" },
      kitty: { "kitty.conf": "font_family Iosevka Nerd Font\nbackground #1c1917" },
      fish: { "config.fish": "set -g fish_greeting ''" },
    },
  },
};

const COMMANDS = ["help", "ls", "cd", "pwd", "cat", "echo", "clear", "whoami", "hostname", "date", "uname", "fastfetch", "neofetch",
  "history", "which", "git", "dots.sh", "./dots.sh", "settings", "hyprctl", "btop", "htop", "top", "firefox", "nautilus", "code",
  "kitty", "nano", "vim", "nvim", "calc", "ping", "curl", "sudo", "rm", "exit", "man", "touch", "mkdir"];
const OPENS = { firefox: "firefox", nautilus: "files", code: "editor", nano: "editor", vim: "editor", nvim: "editor", kitty: "terminal", calc: "calculator" };

/** The folder at `path` (absolute, "~" for home), or the file text, or undefined. */
export function lookup(path) {
  const rel = path === HOME ? "" : path.startsWith(HOME + "/") ? path.slice(HOME.length + 1) : null;
  if (rel === null) return undefined;
  let node = FILES;
  for (const part of rel.split("/").filter(Boolean)) {
    if (typeof node !== "object" || !(part in node)) return undefined;
    node = node[part];
  }
  return node;
}

/** `arg` made absolute from the folder `cwd`, with ~, . and .. worked out. */
export function resolve(cwd, arg = "~") {
  const start = arg.startsWith("~") ? HOME + arg.slice(1) : arg.startsWith("/") ? arg : `${cwd}/${arg}`;
  const parts = [];
  for (const p of start.split("/")) {
    if (!p || p === ".") continue;
    if (p === "..") parts.pop(); else parts.push(p);
  }
  return "/" + parts.join("/");
}

/** The prompt's folder: ~ for home. */
export const shortPath = path => (path === HOME ? "~" : path.startsWith(HOME + "/") ? "~" + path.slice(HOME.length) : path);

function ls(env, args) {
  const long = args.some(a => a.startsWith("-") && a.includes("l"));
  const target = resolve(env.cwd, args.find(a => !a.startsWith("-")) || ".");
  const node = lookup(target);
  if (node === undefined) return `ls: cannot access '${args.find(a => !a.startsWith("-"))}': No such file or directory`;
  if (typeof node === "string") return target.split("/").pop();
  const names = Object.keys(node).sort();
  if (!long) return names.map(n => (typeof node[n] === "object" ? n + "/" : n)).join("  ");
  return names.map(n => {
    const dir = typeof node[n] === "object";
    const size = dir ? 4096 : node[n].length;
    return `${dir ? "drwxr-xr-x" : "-rw-r--r--"} user user ${String(size).padStart(5)} Nov 29 12:00 ${n}${dir ? "/" : ""}`;
  }).join("\n");
}

const FASTFETCH = `user@demo
---------
OS: Fedora Linux (Nobara)
WM: Hyprland (Lua config)
Shell UI: Quickshell
Settings: native app (Rust, iced)
Terminal: kitty
Shell: fish
Theme: Tailwind Stone, orange accent
Font: Iosevka Nerd Font`;

const GIT_LOG = `b79d858 As a user the launcher ranks the app I mean first
303900e As a user a search result outlines the section or setting it opens
b01babc As a user I jump to any setting with Ctrl+L
918a12a Fix: The camera and microphone tests no longer break when restarted`;

/** Run one command line. */
export function run(line, env) {
  const text = line.trim();
  if (!text) return { out: "" };
  env.history.push(text);
  const [cmd, ...args] = text.split(/\s+/);
  const demo = what => ({ out: `${what}: this is a visual demo, so nothing really runs.` });
  switch (cmd) {
    case "help": return { out: `Commands in this demo terminal:\n  ls [-l] [dir]   cd [dir]   pwd   cat <file>   echo <text>   clear   history\n  whoami   hostname   date   uname [-a]   fastfetch   which <cmd>\n  git status|log|branch   ./dots.sh [status|help]   hyprctl version|monitors|clients|dispatch workspace <n>\n  settings [-p <panel>]   btop   firefox   nautilus   code [file]   kitty   calc   exit\nAll pretend: nothing touches your computer.` };
    case "pwd": return { out: env.cwd };
    case "ls": return { out: ls(env, args) };
    case "cd": {
      const target = resolve(env.cwd, args[0] || "~");
      const node = lookup(target);
      if (node === undefined) return { out: `cd: The directory '${args[0]}' does not exist` };
      if (typeof node === "string") return { out: `cd: '${args[0]}' is not a directory` };
      env.cwd = target;
      return { out: "" };
    }
    case "cat": {
      if (!args.length) return { out: "cat: give a file, like: cat README.txt" };
      return { out: args.map(a => {
        const node = lookup(resolve(env.cwd, a));
        return node === undefined ? `cat: ${a}: No such file or directory` : typeof node === "object" ? `cat: ${a}: Is a directory` : node;
      }).join("\n") };
    }
    case "echo": return { out: args.join(" ").replace(/\$HOME/g, HOME).replace(/\$USER/g, "user") };
    case "clear": return { out: "", clear: true };
    case "whoami": return { out: "user" };
    case "hostname": return { out: "demo" };
    case "date": return { out: new Date().toString() };
    case "uname": return { out: args.includes("-a") ? "Linux demo 7.3.4 #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux" : "Linux" };
    case "fastfetch": case "neofetch": return { out: FASTFETCH };
    case "history": return { out: env.history.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`).join("\n") };
    case "which": return { out: args.map(a => (COMMANDS.includes(a) ? `/usr/bin/${a}` : `which: no ${a} in (/usr/bin)`)).join("\n") };
    case "man": return { out: `No manual pages in the demo. Try: help` };
    case "git":
      if (!lookup(env.cwd) || !env.cwd.startsWith(HOME + "/dotfiles")) return { out: "fatal: not a git repository (try: cd ~/dotfiles)" };
      if (args[0] === "log") return { out: GIT_LOG };
      if (args[0] === "branch") return { out: "* main" };
      if (args[0] === "status" || !args[0]) return { out: "On branch main\nYour branch is up to date with 'origin/main'.\n\nnothing to commit, working tree clean" };
      return demo(`git ${args[0]}`);
    case "dots.sh": case "./dots.sh":
      if (args[0] === "status") return { out: "✓ hypr  ✓ quickshell  ✓ kitty  ✓ fish  ✓ scripts\nAll 14 links in place." };
      return { out: "Usage: dots.sh setup | status | backup | fix | undo | prune | units | install\n(the demo only answers status)" };
    case "hyprctl":
      if (args[0] === "version") return { out: "Hyprland 0.57.2 (Lua config)" };
      if (args[0] === "monitors") return { out: "Monitor eDP-1 (ID 0):\n\t1920x1200@60.00000 at 0x0\n\tscale: 1.00\n\tfocused: yes" };
      if (args[0] === "clients") return { out: "Window kitty: class kitty, workspace 1\n(the demo's windows are made up)" };
      if (args[0] === "dispatch" && args[1] === "workspace" && /^[1-4]$/.test(args[2] || "")) return { out: "ok", open: { workspace: +args[2] } };
      return { out: "hyprctl: try version, monitors, clients or dispatch workspace <1-4>" };
    case "settings": {
      const i = args.indexOf("-p");
      return { out: "", open: { app: "settings", panel: i >= 0 ? args[i + 1] || "" : "" } };
    }
    case "btop": case "htop": case "top": return { out: "", open: { popup: "sysmon" } };
    case "firefox": case "nautilus": case "kitty": case "calc": return { out: "", open: { app: OPENS[cmd] } };
    case "code": case "nano": case "vim": case "nvim": {
      const file = args[0] ? resolve(env.cwd, args[0]) : null;
      const node = file ? lookup(file) : undefined;
      return { out: "", open: { app: "editor", file: typeof node === "string" ? file : null } };
    }
    case "ping": return { out: `PING ${args[0] || "example.com"}: the demo has no network.` };
    case "curl": return demo("curl");
    case "touch": case "mkdir": return demo(cmd);
    case "sudo": return { out: "user is not in the sudoers file. This incident will be reported. (It is a demo.)" };
    case "rm": return { out: args.includes("-rf") ? "rm: nice try. Nothing here can be deleted." : demo("rm").out };
    case "exit": return { out: "", exit: true };
    default: return { out: `fish: Unknown command: ${cmd}\nType help for what the demo knows.` };
  }
}

/** Tab completion: the command, or the file or folder name, that the line
 * starts. Returns the completed line, or it unchanged. */
export function complete(line, env) {
  const parts = line.split(" ");
  const last = parts[parts.length - 1];
  if (parts.length === 1) {
    const hits = COMMANDS.filter(c => c.startsWith(last));
    return hits.length === 1 ? hits[0] + " " : line;
  }
  const slash = last.lastIndexOf("/");
  const dir = resolve(env.cwd, slash >= 0 ? last.slice(0, slash + 1) || "/" : ".");
  const node = lookup(dir);
  if (!node || typeof node !== "object") return line;
  const start = last.slice(slash + 1);
  const hits = Object.keys(node).filter(n => n.startsWith(start));
  if (hits.length !== 1) return line;
  const name = hits[0] + (typeof node[hits[0]] === "object" ? "/" : " ");
  parts[parts.length - 1] = last.slice(0, slash + 1) + name;
  return parts.join(" ");
}
