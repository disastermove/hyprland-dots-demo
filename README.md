# hyprland-dots gallery

Pictures of [hyprland-dots](https://github.com/Gren-95/hyprland-dots), served
with GitHub Pages at <https://gren-95.github.io/hyprland-dots-gallery/>. They
live here so the dots repo stays free of images: its README links to them by
URL.

- `index.html`: the gallery page.
- `images/`: the pictures; the dots repo's README uses them by these names.

## Retaking pictures

Clone this repo next to the dots repo (both in the same folder), so the dots
scripts find it:

```bash
git clone https://github.com/Gren-95/hyprland-dots-gallery.git
```

- Shell popups: `config/scripts/gallery-shots.sh` in the dots repo writes to
  `images/` here (or to `$GALLERY_DIR`).
- Settings app panels: `apps/settings/scripts/screenshot.sh <panel> <out.png>`.
- The desktop, bar, wallpaper deck and lock screen are taken by hand; see the
  dots repo's `retake-gallery-shots` skill.

Check every picture for personal content (device names, clipboard, calendar
and notification text, paths with a user name) before committing it.
