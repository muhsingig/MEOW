/* About page: scroll reveals, award hover thumbnails, email marquee. */
(function () {
  "use strict";

  /* scroll reveals */
  const main = document.querySelector(".l-main");
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("visible")),
    { root: main, threshold: 0.15 }
  );
  document.querySelectorAll(".reveal, .aboutGrid__line").forEach((el) => io.observe(el));

  /* award rows: floating thumbnail follows the cursor */
  const float = document.createElement("div");
  float.id = "award-thumb";
  const floatImg = document.createElement("img");
  float.appendChild(floatImg);
  document.body.appendChild(float);

  document.querySelectorAll(".awardItem[data-thumb]").forEach((row) => {
    row.addEventListener("mouseenter", () => {
      floatImg.src = row.dataset.thumb;
      float.classList.add("is-on");
    });
    row.addEventListener("mouseleave", () => float.classList.remove("is-on"));
    row.addEventListener("mousemove", (e) => {
      float.style.left = e.clientX + 24 + "px";
      float.style.top = e.clientY - 60 + "px";
    });
  });

  /* marquees */
  const star =
    '<span class="marquee-star" aria-hidden="true"><svg viewBox="0 0 100 100">' +
    '<path d="M50 0 L58 38 L100 50 L58 62 L50 100 L42 62 L0 50 L42 38 Z"/></svg></span>';

  const mainTrack = document.querySelector(".js-marquee-main");
  const subTrack = document.querySelector(".js-marquee-sub");

  function fillTrack(track, unitHTML, copies) {
    let html = "";
    for (let i = 0; i < copies; i++) html += unitHTML;
    track.innerHTML = html;
  }

  const emailHTML =
    "<span>" + SITE.email.replace("@", '<span class="marquee-at">@</span>') + "</span>" + star;
  fillTrack(mainTrack, emailHTML, 6);

  const subItems = ["OPEN FOR FREELANCE", "WEB DEVELOPMENT", "INTERACTIVE DESIGN", "CATS WELCOME"];
  const subHTML = subItems
    .map((t) => '<span class="marquee-sub-item">' + t + '<span class="marquee-dot"></span></span>')
    .join("");
  fillTrack(subTrack, subHTML, 8);

  function animateMarquee(track, speed) {
    let x = 0;
    let unit = 0;
    function measure() {
      unit = track.scrollWidth / 2;
    }
    measure();
    window.addEventListener("resize", measure);
    function tick() {
      x -= speed;
      if (-x >= unit) x += unit;
      track.style.transform = "translateX(" + x + "px)";
      requestAnimationFrame(tick);
    }
    tick();
  }
  animateMarquee(mainTrack, 1.1);
  animateMarquee(subTrack, 0.55);

  /* copy email: big marquee click + button */
  document.querySelector(".js-footer-marquee-copy").addEventListener("click", copyEmail);
  document.querySelector(".js-footer-copy").addEventListener("click", copyEmail);

  /* big blue pixel-art cat */
  const catCanvas = document.getElementById("pixel-cat");
  if (catCanvas) {
    const MAP = [
      "...X......X...........",
      "...XX....XX.....XX....",
      "...XXXXXXXX.....XX....",
      "...XXXXXXXX.....XX....",
      "...XXXXXXXXX....XX....",
      "..XXXXXXXXXX....XX....",
      "..XXXXXXXXXXXXX.XX....",
      "..XXXXXXXXXXXXX.XX....",
      "..XXXXXXXXXXXXXXXX....",
      "..XXXXXXXXXXXXXXXX....",
      "..XXXXXXXXXXXXXXX.....",
      "..XXXXXXXXXXXXXXX.....",
      "...XX..XX...XX..XX....",
      "...XX..XX...XX..XX....",
    ];
    const cctx = catCanvas.getContext("2d");
    let t = 0;
    function drawCat() {
      const vw = Math.min(innerWidth * 0.7, 900);
      const cell = Math.max(8, Math.floor(vw / MAP[0].length));
      const w = cell * MAP[0].length;
      const h = cell * MAP.length;
      catCanvas.width = w + cell * 2;
      catCanvas.height = h + cell * 2;
      catCanvas.style.width = catCanvas.width + "px";
      catCanvas.style.height = catCanvas.height + "px";
      cctx.clearRect(0, 0, catCanvas.width, catCanvas.height);
      const bob = Math.sin(t * 0.04) * cell * 0.15;
      // dark offset copy = chunky drop shadow
      const draw = (ox, oy, col) => {
        cctx.fillStyle = col;
        for (let r = 0; r < MAP.length; r++) {
          for (let c = 0; c < MAP[r].length; c++) {
            if (MAP[r][c] === "X") cctx.fillRect(ox + c * cell, oy + r * cell + bob, cell, cell);
          }
        }
      };
      draw(cell * 0.55, cell * 0.6, "rgba(6, 34, 46, 0.9)");
      cctx.shadowColor = "rgba(48, 184, 255, 0.35)";
      cctx.shadowBlur = cell * 1.2;
      draw(0, 0, "#30b8ff");
      cctx.shadowBlur = 0;
      t++;
      requestAnimationFrame(drawCat);
    }
    drawCat();
  }
})();
