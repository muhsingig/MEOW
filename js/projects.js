/* Projects index: builds the giant menu + thumbnail strip,
   wheel/touch-driven list movement, hover sync. */
(function () {
  "use strict";

  const menu = document.querySelector(".p-menu");
  const thumbs = document.querySelector(".p-thumbnail");
  const wrap = document.querySelector(".p-menu-wrap");

  /* build list from data */
  PROJECTS.forEach((p, i) => {
    const li = document.createElement("li");
    li.innerHTML =
      '<a href="' + projectHref(p) + '">' +
      '<span class="no">' + p.no + "</span>" +
      '<div class="title">' + p.menuTitle + "</div></a>";
    menu.appendChild(li);

    const tli = document.createElement("li");
    const img = document.createElement("img");
    img.src = thumbPath(p.slug);
    img.alt = p.title;
    tli.appendChild(img);
    thumbs.appendChild(tli);

    li.addEventListener("mouseenter", () => tli.classList.add("is-hovered"));
    li.addEventListener("mouseleave", () => tli.classList.remove("is-hovered"));
  });

  const menuItems = [...menu.children];
  const thumbItems = [...thumbs.children];

  /* virtual scroll: menu translates inside the 100vh wrap */
  let target = 0, current = 0;

  function maxScroll() {
    return Math.max(0, menu.scrollHeight - wrap.clientHeight * 0.62);
  }
  function baseOffset() {
    return wrap.clientHeight * 0.28;
  }

  window.addEventListener("wheel", (e) => {
    target = Math.min(maxScroll(), Math.max(0, target + e.deltaY));
  }, { passive: true });

  let touchY = null;
  window.addEventListener("touchstart", (e) => (touchY = e.touches[0].clientY), { passive: true });
  window.addEventListener("touchmove", (e) => {
    if (touchY == null) return;
    target = Math.min(maxScroll(), Math.max(0, target + (touchY - e.touches[0].clientY) * 2));
    touchY = e.touches[0].clientY;
  }, { passive: true });

  function loop() {
    current += (target - current) * 0.08;
    menu.style.transform = "translateY(" + (baseOffset() - current) + "px)";
    // thumbnail strip moves proportionally so the strip spans its own height
    const ms = maxScroll() || 1;
    const ts = Math.max(0, thumbs.scrollHeight - wrap.clientHeight * 0.6);
    thumbs.style.transform = "translateY(" + (wrap.clientHeight * 0.2 - (current / ms) * ts) + "px)";

    // which item sits nearest the wrap center?
    const centerY = wrap.clientHeight / 2;
    let best = 0, bestD = Infinity;
    menuItems.forEach((li, i) => {
      const r = li.getBoundingClientRect();
      const d = Math.abs(r.top + r.height / 2 - centerY);
      if (d < bestD) { bestD = d; best = i; }
    });
    menuItems.forEach((li, i) => li.classList.toggle("is-center", i === best));
    thumbItems.forEach((li, i) => li.classList.toggle("is-center", i === best));

    requestAnimationFrame(loop);
  }
  loop();

  /* intro reveal */
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      menu.classList.remove("is-intro");
      thumbs.classList.remove("is-intro");
    });
  });
})();
