// The window manager: each workspace's windows, tiled the way Hyprland's
// dwindle layout looks (one fills the workspace, two side by side, more
// split the right side), with focus, closing and fullscreen.
import { h, esc, drawIcons, changed, state } from "./core.js";
import { APPS } from "./apps.js";

const WORKSPACES = 4;
const desktop = () => document.getElementById("desktop");

export const wm = {
  /** Workspace number to its windows, focused first. */
  spaces: Object.fromEntries(Array.from({ length: WORKSPACES }, (_, i) => [i + 1, []])),
  count: WORKSPACES,

  icons: drawIcons,

  /** Open app `name` on the current workspace and focus it. */
  open(name, opts = {}) {
    const app = APPS[name](wm, opts);
    const el = h(`<div class="window ${app.cls || ""}"><div class="title"><span>${esc(app.title)}</span>
      <span class="title-btns"><button data-act="full" title="Fullscreen (Alt+F)">⤢</button><button data-act="close" title="Close (Alt+Q)">✕</button></span></div></div>`);
    el.append(app.body);
    el._app = app;
    el.dataset.small = app.small ? "1" : "";
    el.onmousedown = () => wm.focus(el);
    el.querySelector('[data-act="close"]').onclick = e => { e.stopPropagation(); wm.close(el); };
    el.querySelector('[data-act="full"]').onclick = e => { e.stopPropagation(); el.classList.toggle("full"); };
    wm.spaces[state.ws].unshift(el);
    wm.layout();
    wm.focus(el);
    app.focus?.focus();
    drawIcons();
    changed();
    return el;
  },

  close(el) {
    const list = wm.spaces[state.ws];
    const i = list.indexOf(el);
    if (i < 0) return;
    list.splice(i, 1);
    el._app?.closed?.();
    el.remove();
    wm.layout();
    if (list[0]) wm.focus(list[0]);
    changed();
  },

  closeFocused() { const el = wm.spaces[state.ws][0]; if (el) wm.close(el); },
  fullscreenFocused() { wm.spaces[state.ws][0]?.classList.toggle("full"); },

  focus(el) {
    const list = wm.spaces[state.ws];
    const i = list.indexOf(el);
    if (i > 0) { list.splice(i, 1); list.unshift(el); }
    list.forEach(w => w.classList.toggle("focused", w === el));
    const input = el.querySelector("input, textarea");
    if (input && document.activeElement?.closest(".window") !== el) input.focus({ preventScroll: true });
  },

  /** The first open window of app `name`, on any workspace, with its workspace. */
  find(name) {
    for (const [n, list] of Object.entries(wm.spaces)) {
      const el = list.find(w => w._app?.app === name);
      if (el) return { el, n: +n };
    }
    return null;
  },

  workspace(n) {
    if (n < 1 || n > WORKSPACES || n === state.ws) return;
    state.ws = n;
    wm.layout();
    changed();
  },

  /** Place every workspace's windows: tiled in opening order. */
  layout() {
    for (let n = 1; n <= WORKSPACES; n++) {
      let space = desktop().querySelector(`.workspace[data-n="${n}"]`);
      if (!space) { space = h(`<section class="workspace" data-n="${n}"></section>`); desktop().append(space); }
      const list = [...wm.spaces[n]].reverse();
      space.querySelector(".empty-ws")?.remove();
      if (!list.length) space.append(h(`<div class="empty-ws"><p>Workspace ${n} is empty.<br><span class="sub">Alt+T opens a terminal, Alt+R the launcher.</span></p></div>`));
      // Dwindle-like: the first window on the left, the rest split the right.
      list.forEach((w, i) => {
        if (w.parentElement !== space) space.append(w);
        const rest = list.length - 1;
        let box;
        if (list.length === 1) box = [0, 0, 100, 100];
        else if (i === 0) box = [0, 0, 50, 100];
        else box = [50, ((i - 1) / rest) * 100, 50, 100 / rest];
        w.style.left = `calc(${box[0]}% + 5px)`; w.style.top = `calc(${box[1]}% + 5px)`;
        w.style.width = `calc(${box[2]}% - 10px)`; w.style.height = `calc(${box[3]}% - 10px)`;
      });
      const d = n - state.ws;
      space.style.transform = `translateX(${d * 100}%)`;
      space.style.opacity = d === 0 ? "1" : "0";
      space.style.pointerEvents = d === 0 ? "auto" : "none";
    }
  },
};
