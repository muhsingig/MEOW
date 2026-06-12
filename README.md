# MEOW — interactive portfolio

A dark, playful portfolio site inspired by the structure and interaction style of
[yutaabe.com](https://yutaabe.com/), rebuilt from scratch with original code and
placeholder content.

## Run it

Any static server works:

```
python -m http.server 8347
```

then open http://localhost:8347/ — or just double-click `index.html`
(everything uses relative paths, no build step).

## Pages

| File | What it is |
|---|---|
| `index.html` | Home — 3D halftone-dot cat head with floating objects (donut, coffee cup, controller, orb), pixel-glitch name, MEOW MEOW loader, 000→100 intro counter. Scroll/wheel switches the head to wireframe mode |
| `projects.html` | Giant numbered project list with wheel-driven movement + grayscale thumbnail strip |
| `project-*.html` | 6 project detail pages (huge fixed title, detail rows, parallax images, next-project auto-advance) |
| `about.html` | Sticky hero over a wireframe 3D cat (with pixel glasses), big blue pixel-art cat section, intro, Current / Awards sections, giant email marquee footer with copy-to-clipboard |
| `playground.html` | Generative cellular-automaton sketch with live stats HUD (click/drag to spray cells) |

## Features

- **Lights-out reaction game** — press `Shift` (or the toggle bottom-left) on the
  home page: F1-style red lights come on, wait for lights out, hit Shift.
  Jump starts get a penalty. `Esc` exits.
- Live local-time HUD clock (left edge) with blinking colon.
- CONTACT / mobile MENU dropdowns, page fade transitions, copy-email toast.
- Hover a row in About → Awards and the project thumbnail follows your cursor.
- On a project page, scroll to the bottom and the circular counter fills to 100%
  then automatically opens the next project.

## Make it yours

- **Name, email, city/timezone, socials** → edit `js/data.js` (`SITE`).
- **Projects** (titles, roles, years, notes, links) → edit `js/data.js` (`PROJECTS`).
- **Images** → replace the generated SVGs in `img/projects/<slug>/`
  (`thumb.svg`, `pict1–3.svg`) with your own images, and update the
  `thumbPath` / `pictPath` helpers in `js/data.js` if you switch to `.jpg/.webp`.
- **About page text / awards** and the hero name are in `about.html`.
- `_build.py` regenerates all HTML pages and the placeholder artwork
  (`python _build.py`) — handy if you change the shared header/footer.

## Stack

Hand-rolled HTML/CSS/JS. Three.js (r128, CDN) renders the 3D cat scenes with a
custom halftone-dot shader; canvas 2D drives the pixel-name overlay, pixel cat
and playground. Google Fonts (Syne, Space Mono, Anton). The 3D scene adapts
quality automatically on slow machines.
