# hyprland-dots demo

Try [hyprland-dots](https://github.com/Gren-95/hyprland-dots) in your browser:
<https://gren-95.github.io/hyprland-dots-demo/>

- **Live demo** (`index.html`): the bar, the workspaces and the popups of the
  desktop, rebuilt for the web with sample data: the launcher (ranked as the
  real one, `demo/rank.js`), quick actions, sound, power, Bluetooth,
  clipboard, day panel, system monitor, key binds and the lock screen. Click
  the bar, or use the real key binds with Alt in place of Super (the browser
  keeps Super). A link can open a popup: `#launcher`, `#sound`, `#lock` …
  Nothing in it touches the visitor's computer.
- **Gallery** (`gallery.html`): pictures of the real desktop and settings
  app; the dots repo's README uses them from `images/`.

The demo is a copy of the look, not the real shell: when the shell's look
changes a lot, change it here too. `demo/rank.js` is a copy of the dots
repo's `config/quickshell/LauncherRank.js`; keep them the same.

## Files

- `index.html`, `demo/style.css`: the desktop and its palette (from
  `config/quickshell/Theme.qml`).
- `demo/main.js`: bar, workspaces, keys, lock screen; `demo/popups.js`: the
  popups; `demo/core.js`: shared state, toasts; `demo/data.js`: sample data.
- Icons from [lucide](https://lucide.dev) and the Iosevka font, both loaded
  from a CDN.

## Retaking pictures

Clone this repo next to the dots repo (both in the same folder), so the dots
scripts find it:

```bash
git clone https://github.com/Gren-95/hyprland-dots-demo.git
```

- Shell popups: `config/scripts/gallery-shots.sh` in the dots repo writes to
  `images/` here (or to `$GALLERY_DIR`).
- Settings app panels: `apps/settings/scripts/screenshot.sh <panel> <out.png>`.
- The desktop, bar, wallpaper deck and lock screen are taken by hand; see the
  dots repo's `retake-gallery-shots` skill.

Check every picture for personal content (device names, clipboard, calendar
and notification text, paths with a user name) before committing it.
