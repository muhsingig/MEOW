# Generates the HTML pages (shared header/footer layout) and the
# placeholder SVG artwork for each project. Run: python _build.py
import os, math, random

ROOT = os.path.dirname(os.path.abspath(__file__))

PROJECTS = [
    ("nekobyte",         "Nekobyte",                          ["#0c1430", "#30b8ff", "#f0ede8"]),
    ("frost-parlor",     "Frost Parlor — Factory Tour",       ["#1a0f24", "#ff7ab8", "#9fe8ff"]),
    ("ronin-ramen",      "Ronin Ramen",                       ["#240f0f", "#ff5a3c", "#ffd23c"]),
    ("neon-drift",       "NEON DRIFT",                        ["#0f0524", "#a45cff", "#30ffd2"]),
    ("atelier-komorebi", "ATELIER KOMOREBI",                  ["#13200f", "#9bd45c", "#f0ede8"]),
    ("portfolio-2023",   "PORTFOLIO 2023",                    ["#0c0c0c", "#30b8ff", "#585551"]),
]

# ---------------------------------------------------------------- svg art
def art(slug, name, palette, seed, w=800, h=560):
    rnd = random.Random(slug + str(seed))
    bg, a, b = palette
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" '
        f'preserveAspectRatio="xMidYMid slice">',
        f'<rect width="{w}" height="{h}" fill="{bg}"/>',
        f'<defs><radialGradient id="g{seed}" cx="{rnd.uniform(0.2,0.8):.2f}" cy="{rnd.uniform(0.2,0.8):.2f}" r="0.9">'
        f'<stop offset="0" stop-color="{a}" stop-opacity="0.65"/>'
        f'<stop offset="1" stop-color="{bg}" stop-opacity="0"/></radialGradient></defs>',
        f'<rect width="{w}" height="{h}" fill="url(#g{seed})"/>',
    ]
    # flowing arcs
    for i in range(7):
        x0 = rnd.uniform(-100, w)
        y0 = rnd.uniform(0, h)
        x1 = x0 + rnd.uniform(200, 700)
        y1 = rnd.uniform(0, h)
        cx = (x0 + x1) / 2 + rnd.uniform(-250, 250)
        cy = (y0 + y1) / 2 + rnd.uniform(-250, 250)
        col = a if i % 2 else b
        op = rnd.uniform(0.25, 0.8)
        sw = rnd.uniform(1, 5)
        parts.append(
            f'<path d="M{x0:.0f} {y0:.0f} Q{cx:.0f} {cy:.0f} {x1:.0f} {y1:.0f}" '
            f'stroke="{col}" stroke-width="{sw:.1f}" fill="none" opacity="{op:.2f}"/>'
        )
    # dots
    for i in range(26):
        parts.append(
            f'<circle cx="{rnd.uniform(0,w):.0f}" cy="{rnd.uniform(0,h):.0f}" '
            f'r="{rnd.uniform(1.2,5):.1f}" fill="{b if i%3 else a}" opacity="{rnd.uniform(0.3,0.95):.2f}"/>'
        )
    # one bold ring
    parts.append(
        f'<circle cx="{rnd.uniform(w*0.25,w*0.75):.0f}" cy="{rnd.uniform(h*0.25,h*0.75):.0f}" '
        f'r="{rnd.uniform(60,150):.0f}" stroke="{a}" stroke-width="1.5" fill="none" opacity="0.7"/>'
    )
    # caption strip
    parts.append(
        f'<text x="24" y="{h-22}" font-family="monospace" font-size="13" letter-spacing="3" '
        f'fill="{b}" opacity="0.85">{name.upper()} — {seed:02d}</text>'
    )
    parts.append("</svg>")
    return "".join(parts)

for slug, name, palette in PROJECTS:
    d = os.path.join(ROOT, "img", "projects", slug)
    os.makedirs(d, exist_ok=True)
    with open(os.path.join(d, "thumb.svg"), "w", encoding="utf-8") as f:
        f.write(art(slug, name, palette, 0))
    for n in (1, 2, 3):
        with open(os.path.join(d, f"pict{n}.svg"), "w", encoding="utf-8") as f:
            f.write(art(slug, name, palette, n))

# ---------------------------------------------------------------- layout
LOGO = (
    '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">'
    '<path d="M14 90 L14 22 Q14 6 24 14 L38 26 Q50 20 62 26 L76 14 Q86 6 86 22 L86 90 Z '
    'M35 58 A5 5 0 1 0 35.1 58 Z M65 58 A5 5 0 1 0 65.1 58 Z"/>'
    "</svg>"
)

X_ICON = ('<svg viewBox="0 0 24 24" aria-label="X"><path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3'
          'l-4.9-6.4L6.4 22H3.2l7.3-8.3L1 2h6.4l4.4 5.9L18.9 2zm-1.1 18h1.7L7.1 3.9H5.3L17.8 20z"/></svg>')
IG_ICON = ('<svg viewBox="0 0 24 24" aria-label="Instagram"><path d="M12 2.2c3.2 0 3.6 0 4.8.1 '
           '1.2.1 1.9.2 2.3.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1.1.4 2.3.1 1.2.1 1.6.1 4.8s0 '
           '3.6-.1 4.8c-.1 1.2-.2 1.9-.4 2.3-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1.1.4-2.3.4-1.2.1'
           '-1.6.1-4.8.1s-3.6 0-4.8-.1c-1.2-.1-1.9-.2-2.3-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2'
           '-.4-.4-1.1-.4-2.3-.1-1.2-.1-1.6-.1-4.8s0-3.6.1-4.8c.1-1.2.2-1.9.4-2.3.2-.6.5-1 .9-1.4.4'
           '-.4.8-.7 1.4-.9.4-.2 1.1-.4 2.3-.4 1.2-.1 1.6-.1 4.8-.1zm0 2c-3.1 0-3.5 0-4.7.1-1.1.1-1.7'
           '.2-2.1.4-.5.2-.9.4-1.2.8-.4.4-.6.7-.8 1.2-.1.4-.3 1-.4 2.1-.1 1.2-.1 1.6-.1 4.7s0 3.5.1 '
           '4.7c.1 1.1.2 1.7.4 2.1.2.5.4.9.8 1.2.4.4.7.6 1.2.8.4.1 1 .3 2.1.4 1.2.1 1.6.1 4.7.1s3.5 0 '
           '4.7-.1c1.1-.1 1.7-.2 2.1-.4.5-.2.9-.4 1.2-.8.4-.4.6-.7.8-1.2.1-.4.3-1 .4-2.1.1-1.2.1-1.6.1'
           '-4.7s0-3.5-.1-4.7c-.1-1.1-.2-1.7-.4-2.1-.2-.5-.4-.9-.8-1.2-.4-.4-.7-.6-1.2-.8-.4-.1-1-.3'
           '-2.1-.4-1.2-.1-1.6-.1-4.7-.1zm0 3.4a5.4 5.4 0 1 1 0 10.8 5.4 5.4 0 0 1 0-10.8zm0 2a3.4 '
           '3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8zm5.6-3.5a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6z"/></svg>')


def header():
    return f'''<header class="l-header">
  <div class="l-header__inner">
    <nav class="l-header__nav l-header__nav--left">
      <div class="nav-item"><a href="projects.html" class="nav-item__link">PROJECTS</a></div>
      <div class="nav-item"><a href="about.html" class="nav-item__link">ABOUT</a></div>
    </nav>
    <div class="l-header__logo">
      <div class="logo"><a href="index.html" aria-label="Home">{LOGO}</a></div>
    </div>
    <nav class="l-header__nav l-header__nav--right">
      <div class="nav-item"><a href="playground.html" class="nav-item__link">PLAYGROUND</a></div>
      <div class="nav-item">
        <button class="nav-item__link" type="button" data-dropdown-toggle>CONTACT</button>
        <div class="dropdown dropdown--right">
          <div class="dropdown__item"><a href="https://x.com/" target="_blank" rel="noopener">X</a></div>
          <div class="dropdown__item"><a href="https://www.instagram.com/" target="_blank" rel="noopener">INSTAGRAM</a></div>
        </div>
      </div>
    </nav>
    <div class="l-header__menu-sp">
      <div class="nav-item">
        <button class="nav-item__link" type="button" data-dropdown-toggle>MENU</button>
        <div class="dropdown dropdown--right">
          <div class="dropdown__item"><a href="about.html">ABOUT</a></div>
          <div class="dropdown__item"><a href="projects.html">PROJECTS</a></div>
          <div class="dropdown__item"><a href="playground.html">PLAYGROUND</a></div>
        </div>
      </div>
    </div>
  </div>
</header>'''


def footer():
    return f'''<footer class="l-footer">
  <div class="l-inner">
    <div class="switcher" role="group" aria-label="LIGHTSOUT" id="js-lights-btn">
      <button class="switcher__toggle" type="button" aria-pressed="false" aria-label="Toggle lights out">
        <span class="switcher__thumb" aria-hidden="true"></span>
      </button>
      <span class="switcher__label">SHIFT</span>
    </div>
    <div class="sns">
      <div class="sns__item"><a href="https://x.com/" target="_blank" rel="noopener">{X_ICON}</a></div>
      <div class="sns__item"><a href="https://www.instagram.com/" target="_blank" rel="noopener">{IG_ICON}</a></div>
    </div>
  </div>
</footer>'''


THREE_CDN = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'


def page(title, body_attrs, heading, main_html, scripts, extra="", vendor=""):
    heading_html = "".join(f'<span class="c-heading__line">{h}</span>' for h in heading)
    script_tags = "\n".join(f'<script src="js/{s}"></script>' for s in scripts)
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="{title}">
<title>{title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Anton&family=Space+Mono:ital,wght@0,400;0,700;1,400&family=Syne:wght@400..800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/style.css">
<link rel="icon" type="image/svg+xml" href="img/favicon.svg">
</head>
<body {body_attrs}>
<div id="webgl"></div>
{header()}
<div class="c-tempo"><p class="c-tempo__text">0<span class="c-tempo__colon">:</span>00 AM<br>...</p></div>
<div class="c-heading"><p class="c-heading__text">{heading_html}</p></div>
{extra}
<main class="l-main">
  <div class="l-main__inner page-fade">
{main_html}
  </div>
</main>
{footer()}
<script src="js/data.js"></script>
{vendor}
{script_tags}
<script src="js/common.js"></script>
</body>
</html>'''


def write(name, html):
    with open(os.path.join(ROOT, name), "w", encoding="utf-8") as f:
        f.write(html)
    print("wrote", name)

# ---------------------------------------------------------------- home
home_extra = '''<div id="loader" aria-hidden="true">MEOW MEOW</div>
<div id="intro-counter" aria-hidden="true"><span id="intro-counter__num">000</span></div>'''
home_main = '''    <div class="l-wrapper">
      <h1 class="sr-only">Muhsin — Creative Developer / Interactive Design</h1>
      <div class="home-id">
        <p class="home-id__role"><span class="slash">/</span> Creative Developer — code, interactive design</p>
        <p class="home-id__name">MUH<br>SIN</p>
      </div>
      <div class="home-scroll" aria-hidden="true"><span>SCROLL</span><i></i></div>
    </div>'''
write("index.html", page("Muhsin — Code, Interactive Design", 'data-page="top" data-scene="halftone"',
                         ["CODE,", "INTERACTIVE DESIGN"], home_main,
                         ["home.js", "cat-scene.js"], home_extra, THREE_CDN))

# ---------------------------------------------------------------- projects
projects_main = '''    <div class="l-wrapper">
      <section class="l-projects">
        <h1 class="sr-only">Projects — Muhsin</h1>
        <div class="l-inner">
          <div class="p-menu-wrap">
            <ul class="p-menu is-intro"></ul>
            <ul class="p-thumbnail is-intro" aria-hidden="true"></ul>
          </div>
        </div>
      </section>
    </div>'''
write("projects.html", page("Projects — Muhsin", 'data-page="other"',
                            ["PROJECTS", "/ INDEX"], projects_main, ["projects.js"]))

# ---------------------------------------------------------------- about
about_main = '''    <div class="l-wrapper">
      <section class="l-about">
        <div class="hero">
          <div class="hero__content">
            <div class="hero__left">
              <div class="hero__tag">/ Creative Developer — code, Interactive design</div>
              <h1 class="hero__name">
                <span class="hero__name-line"><span class="hero__name-inner">MUH</span></span>
                <span class="hero__name-line"><span class="hero__name-inner"><em>SIN</em></span></span>
              </h1>
            </div>
            <div class="hero__right">
              <div class="hero__years-num">2019</div>
              <div class="hero__years-label">CODING SINCE</div>
            </div>
          </div>
          <div class="scrollHint">
            <span>Scroll</span>
            <div class="scrollHint__line"><div class="bar"></div></div>
          </div>
        </div>
        <div class="bg">
          <section class="contentSection contentSection--first"></section>
          <section class="contentSection contentSection--cat" aria-hidden="true">
            <canvas id="pixel-cat"></canvas>
          </section>
          <section class="contentSection contentSection--second">
            <div class="aboutGrid">
              <div class="aboutGrid__en reveal">
                A web dev<br><span class="aboutGrid__en-sub">fueled by <strong>cats</strong> &amp; <strong>games</strong></span>
              </div>
              <div class="aboutGrid__body">
                <span class="aboutGrid__line" style="--d:0">I build <strong>playful, interactive websites</strong> — the kind you poke at just to see what happens.</span>
                <span class="aboutGrid__line" style="--d:120">Available for freelance work: frontend development, creative coding and design for small-to-mid projects.</span>
                <span class="aboutGrid__line" style="--d:240">* For project enquiries, the fastest route is <a href="#" onclick="copyEmail();return false;">email</a>.</span>
              </div>
            </div>
          </section>
          <section class="contentSection contentSection--tight">
            <div class="sectionLabel reveal">— Current</div>
            <div class="currentGrid">
              <div class="currentItem">
                <div class="currentItem__date">2022.04 —</div>
                <div class="currentItem__title">FREELANCE</div>
                <div class="currentItem__sub">Creative Developer</div>
                <div class="currentItem__badge"><span class="badgePulse"></span> Active</div>
              </div>
              <div class="currentItem">
                <div class="currentItem__date">2024.01 —</div>
                <div class="currentItem__title">NIGHT SHIFT LAB</div>
                <div class="currentItem__sub">Experiments &amp; side quests</div>
                <div class="currentItem__badge"><span class="badgePulse"></span> Active</div>
              </div>
            </div>
          </section>
          <section class="contentSection contentSection--tight">
            <div class="sectionLabel reveal">— Awards</div>
            <div class="awardItem reveal" data-thumb="img/projects/frost-parlor/thumb.svg">
              <div class="awardItem__num">01</div>
              <div>
                <div class="awardItem__project">Frost Parlor<br>FACTORY TOUR</div>
                <div class="awardItem__badges">
                  <span class="awardItem__badge hi">FWA — SITE OF THE DAY</span>
                  <span class="awardItem__badge hi">CSSDA — WEBSITE OF THE DAY</span>
                </div>
              </div>
              <div class="awardItem__org">+2</div>
            </div>
            <div class="awardItem reveal reveal-delay-1" data-thumb="img/projects/neon-drift/thumb.svg">
              <div class="awardItem__num">02</div>
              <div>
                <div class="awardItem__project">NEON DRIFT</div>
                <div class="awardItem__badges">
                  <span class="awardItem__badge hi">WEBBY — NOMINEE "BEST VISUAL DESIGN"</span>
                  <span class="awardItem__badge hi">FWA — SITE OF THE DAY</span>
                </div>
              </div>
              <div class="awardItem__org">+3</div>
            </div>
            <div class="awardItem reveal reveal-delay-2" data-thumb="img/projects/nekobyte/thumb.svg">
              <div class="awardItem__num">03</div>
              <div>
                <div class="awardItem__project">NEKOBYTE</div>
                <div class="awardItem__badges">
                  <span class="awardItem__badge hi">AWWWARDS — HONORABLE MENTION</span>
                </div>
              </div>
              <div class="awardItem__org">+1</div>
            </div>
          </section>
          <footer class="about-footer">
            <div class="about-footer__meta">
              <div class="about-footer__meta-label">— Get in touch</div>
              <div class="about-footer__meta-info"><span class="about-footer__avail">Now accepting inquiries</span></div>
            </div>
            <div class="about-footer__marquee-wrap">
              <div class="about-footer__marquee js-footer-marquee-copy" role="button" tabindex="0" aria-label="Copy email address">
                <div class="about-footer__marquee-track js-marquee-main"></div>
              </div>
              <div class="about-footer__marquee about-footer__marquee--sub" aria-hidden="true">
                <div class="about-footer__marquee-track js-marquee-sub"></div>
              </div>
            </div>
            <div class="about-footer__actions">
              <div class="about-footer__cta-group">
                <button class="about-footer__copy js-footer-copy" type="button"><span>Copy<br>email</span></button>
                <a class="about-footer__mailto arrow-sweep" href="mailto:hello@muhsin.dev">Mail to <span>&#8599;</span></a>
              </div>
              <nav class="about-footer__social-links" aria-label="Social links">
                <a href="https://x.com/" target="_blank" rel="noopener" class="arrow-sweep">X <span>&#8599;</span></a>
                <a href="https://www.instagram.com/" target="_blank" rel="noopener" class="arrow-sweep">Instagram <span>&#8599;</span></a>
              </nav>
              <div class="about-footer__copyright">
                <div class="light">MUHSIN</div>
                <div class="light">DESIGN &amp; DEV</div>
              </div>
            </div>
          </footer>
        </div>
      </section>
    </div>'''
write("about.html", page("About — Muhsin", 'data-page="other" data-scene="wire" class="is-ready"',
                         ["ABOUT", "/ PROFILE"], about_main, ["about.js", "cat-scene.js"], "", THREE_CDN))

# ---------------------------------------------------------------- playground
pg_extra = '''<button id="pg-close-btn" aria-label="Close"><span></span><span></span></button>'''
pg_main = '''    <div class="pg-ui">
      <div class="pg-ui__corner pg-ui__corner--bl">
        <h1 class="pg-ui__brand">PLAYGROUND</h1>
        <div class="pg-ui__sub">— Visual sketches</div>
      </div>
      <div class="pg-ui__corner pg-ui__corner--br">
        <div class="pg-ui__stats">
          <span class="pg-ui__lbl">cells</span><span class="pg-ui__num" data-pg-cells>—</span>
          <span class="pg-ui__lbl">elapsed</span><span class="pg-ui__num" data-pg-elapsed>00:00</span>
          <span class="pg-ui__lbl">switches</span><span class="pg-ui__num" data-pg-switches>000</span>
        </div>
      </div>
    </div>'''
write("playground.html", page("Playground — Muhsin", 'data-page="other" class="is-playground"',
                              ["PLAYGROUND", "/ SKETCHES"], pg_main, ["playground.js"], pg_extra))

# ---------------------------------------------------------------- project pages
proj_main = '''    <div class="l-wrapper">
      <section class="l-project"></section>
    </div>'''
slugs = [p[0] for p in PROJECTS]
names = {p[0]: p[1] for p in PROJECTS}
for slug in slugs:
    write(f"project-{slug}.html",
          page(f"{names[slug]} — Muhsin", f'data-page="other" data-slug="{slug}"',
               ["PROJECT", "/ DETAIL"], proj_main, ["project.js"]))

# ---------------------------------------------------------------- favicon
os.makedirs(os.path.join(ROOT, "img"), exist_ok=True)
with open(os.path.join(ROOT, "img", "favicon.svg"), "w", encoding="utf-8") as f:
    f.write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
            '<path fill="#f0ede8" d="M14 90 L14 22 Q14 6 24 14 L38 26 Q50 20 62 26 L76 14 '
            'Q86 6 86 22 L86 90 Z M35 58 A5 5 0 1 0 35.1 58 Z M65 58 A5 5 0 1 0 65.1 58 Z"/></svg>')

print("done")
