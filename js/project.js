/* Project detail page: renders from PROJECTS data (body[data-slug])
   plus scroll effects: reveals, parallax, next-project auto-advance. */
(function () {
  "use strict";

  const slug = document.body.dataset.slug;
  const idx = PROJECTS.findIndex((p) => p.slug === slug);
  const proj = PROJECTS[idx];
  const next = PROJECTS[(idx + 1) % PROJECTS.length];
  if (!proj) return;

  document.title = proj.title + " — " + SITE.name;

  /* ---------- render ---------- */
  const root = document.querySelector(".l-project");
  root.innerHTML = `
    <div class="titleWrap">
      <div class="titleMeta">
        <span class="titleMeta__year">${proj.year}</span>
        <div class="titleMeta__role">${proj.role}</div>
      </div>
      <h1 class="p-title ${proj.bigSize}">${proj.bigTitle}</h1>
      <div class="scroller">
        <span class="scroller__label">Scroll</span>
        <div class="scroller__inner"><div class="bar"></div></div>
      </div>
    </div>
    <div class="imageWrap">
      <div class="image"><img src="${thumbPath(proj.slug)}" alt="${proj.title}"></div>
    </div>
    <div class="flex">
      <div class="flex__left">
        <div class="flex__overview">Project Overview</div>
        <div class="flex__name">${proj.title}</div>
      </div>
      <div class="detail">
        <div class="detail__item" style="--d:0"><div class="detail__label">• ROLE</div><p class="detail__val">${proj.role}</p></div>
        <div class="detail__item" style="--d:90"><div class="detail__label">• YEAR</div><p class="detail__val">${proj.year}</p></div>
        <div class="detail__item" style="--d:180"><div class="detail__label">• AWARDS</div><p class="detail__val">${proj.awards}</p></div>
        <div class="detail__item" style="--d:270"><div class="detail__label">• NOTE</div><p class="detail__val">${proj.note}</p></div>
        <div class="detail__launch">
          <a href="${proj.url}" target="_blank" rel="noopener" class="arrow-sweep">Launch Website <span>↗</span></a>
        </div>
      </div>
    </div>
    <div class="subImage">
      <div class="image"><img src="${pictPath(proj.slug, 1)}" alt=""></div>
      <div class="image"><img src="${pictPath(proj.slug, 2)}" alt=""></div>
      <div class="image"><img src="${pictPath(proj.slug, 3)}" alt=""></div>
    </div>
    <div class="nextWrap">
      <a href="${projectHref(next)}">
        <div class="nextWrap__topbar">
          <span class="nextWrap__topbar-label">
            <span class="nextWrap__topbar-dash"></span><span>Next Project</span>
          </span>
          <span class="nextWrap__topbar-index">
            <span class="cur">${next.no}</span><span class="sep">/</span><span class="total">0${PROJECTS.length}</span>
          </span>
        </div>
        <div class="nextWrap__inner">
          <div class="nextWrap__row">
            <div class="nextWrap__circle" aria-hidden="true">
              <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48"></circle></svg>
              <div class="nextWrap__counter"><span class="num">000</span><span class="unit">%</span></div>
            </div>
            <div class="nextWrap__textwrap">
              <p class="nextWrap__text">Up next</p>
              <p class="nextWrap__project">${next.nextTitle}</p>
            </div>
          </div>
        </div>
      </a>
    </div>`;

  /* ---------- scroll effects ---------- */
  const main = document.querySelector(".l-main");

  main.addEventListener("scroll", () => {
    document.body.classList.toggle("is-scrolled", main.scrollTop > 40);
    document.body.classList.toggle("is-past-title", main.scrollTop > innerHeight * 1.6);
    // giant fixed title drifts up slightly as you scroll
    const t = document.querySelector(".p-title");
    t.style.transform =
      "translate(-50%, calc(-50% - " + main.scrollTop * 0.12 + "px))";
    // sub-image parallax
    document.querySelectorAll(".subImage .image img").forEach((img) => {
      const r = img.parentElement.getBoundingClientRect();
      const k = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      img.style.transform = "scale(1.08) translateY(" + k * -28 + "px)";
    });
  }, { passive: true });

  /* reveals */
  const io = new IntersectionObserver(
    (es) => es.forEach((e) => e.isIntersecting && e.target.classList.add("is-visible")),
    { root: main, threshold: 0.2 }
  );
  document.querySelectorAll(".detail__item").forEach((el) => io.observe(el));

  /* next-project circular countdown: fills while in view, navigates at 100% */
  const nextWrap = document.querySelector(".nextWrap");
  const circle = nextWrap.querySelector("circle");
  const num = nextWrap.querySelector(".num");
  const nextTitle = nextWrap.querySelector(".nextWrap__project");
  const DASH = 302;
  let progress = 0;
  let inView = false;
  let navigated = false;

  new IntersectionObserver(
    (es) => es.forEach((e) => {
      inView = e.isIntersecting;
      if (e.isIntersecting) nextTitle.classList.add("is-visible");
    }),
    { root: main, threshold: 0.5 }
  ).observe(nextWrap);

  function tick() {
    if (inView && !navigated) progress = Math.min(100, progress + 0.45);
    else progress = Math.max(0, progress - 1.5);
    circle.style.strokeDashoffset = DASH - (DASH * progress) / 100;
    num.textContent = String(Math.round(progress)).padStart(3, "0");
    if (progress >= 100 && !navigated) {
      navigated = true;
      document.body.classList.add("is-exiting");
      setTimeout(() => (window.location.href = projectHref(next)), 420);
      return;
    }
    requestAnimationFrame(tick);
  }
  tick();
})();
