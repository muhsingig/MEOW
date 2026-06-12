/* Home intro: MEOW MEOW loader + 000→100 counter, then reveal the scene. */
(function () {
  "use strict";

  const loader = document.getElementById("loader");
  const counter = document.getElementById("intro-counter");
  const counterNum = document.getElementById("intro-counter__num");

  /* shared with cat-scene.js: drives the cat assemble animation */
  window.__intro = { p: 0, done: false };

  function intro() {
    const t0 = performance.now();
    const dur = 1700;
    function step(now) {
      const k = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - k, 3);
      window.__intro.p = eased;
      counterNum.textContent = String(Math.round(eased * 100)).padStart(3, "0");
      if (k < 1) {
        requestAnimationFrame(step);
      } else {
        window.__intro.done = true;
        loader.classList.add("is-done");
        counter.classList.add("is-exiting");
        document.body.classList.add("is-ready");
      }
    }
    requestAnimationFrame(step);
  }

  const ready = document.fonts ? document.fonts.ready : Promise.resolve();
  ready.then(intro);

  /* scroll state: fades the SCROLL hint, used by the scrubbed cat sequence */
  const main = document.querySelector(".l-main");
  if (main) {
    main.addEventListener(
      "scroll",
      () => document.body.classList.toggle("is-scrolled", main.scrollTop > 40),
      { passive: true }
    );
  }
})();
