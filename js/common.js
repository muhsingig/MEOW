/* Shared behavior: clock, dropdowns, page transitions, copy toast,
   and the lights-out reaction game (home page only). */
(function () {
  "use strict";

  /* ---------- live clock (left HUD) ---------- */
  const tempo = document.querySelector(".c-tempo__text");
  if (tempo) {
    const fmt = new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: SITE.timeZone,
    });
    // pseudo weather line (no API): stable for the day, varies day to day
    const day = Math.floor(Date.now() / 86400000);
    const skies = ["MOSTLY CLEAR", "PARTLY CLOUDY", "CLEAR SKIES", "LIGHT HAZE"];
    const weather = skies[day % skies.length] + "," + (58 + ((day * 7) % 32)) + "%";
    const tick = () => {
      const parts = fmt.formatToParts(new Date());
      const get = (t) => (parts.find((p) => p.type === t) || {}).value || "";
      tempo.innerHTML =
        get("hour") +
        '<span class="c-tempo__colon">:</span>' +
        get("minute") +
        " " +
        get("dayPeriod") +
        " " +
        SITE.city +
        "<br>" +
        weather;
    };
    tick();
    setInterval(tick, 10000);
  }

  /* ---------- text FX: scramble decode, typewriter, name reveal ---------- */
  const POOL = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#/<>*+=";
  const rndChar = () => POOL[(Math.random() * POOL.length) | 0];

  /* scramble lines into an element (used by the HUD heading + stage titles) */
  window.fxScramble = function (el, lines) {
    if (el.__fx) cancelAnimationFrame(el.__fx);
    const t0 = performance.now();
    const dur = 900;
    function frame(now) {
      const k = Math.min(1, (now - t0) / dur);
      el.innerHTML = lines
        .map((line) => {
          const reveal = Math.floor(line.length * k * 1.15);
          let out = "";
          for (let i = 0; i < line.length; i++) {
            out += i < reveal || line[i] === " " ? line[i] : rndChar();
          }
          return '<span class="c-heading__line">' + out + "</span>";
        })
        .join("");
      if (k < 1) el.__fx = requestAnimationFrame(frame);
    }
    el.__fx = requestAnimationFrame(frame);
  };

  /* idle status phrases cycling on the home HUD (right side) */
  const headingEl = document.querySelector(".c-heading__text");
  if (headingEl && document.body.dataset.page === "top") {
    const PHRASES = [
      ["MAKING STUFF", "IS TOUGH"],
      ["CHASING", "THE RED DOT"],
      ["FUELED BY", "COFFEE & GAMES"],
      ["BE BACK", "LATER"],
      ["MEOW MEOW", "..."],
    ];
    let pi = 0;
    setInterval(() => {
      if (Date.now() - (window.__headingHold || 0) < 7000) return;
      window.fxScramble(headingEl, PHRASES[pi % PHRASES.length]);
      pi++;
    }, 8000);
  }

  /* typewriter on the role line, with a blinking block cursor */
  document.querySelectorAll(".home-id__role, .hero__tag").forEach((el) => {
    const text = el.textContent.replace(/\s+/g, " ").trim();
    el.textContent = "";
    const cursor = document.createElement("span");
    cursor.className = "typer-cursor";
    cursor.textContent = "█";
    el.appendChild(cursor);
    let i = 0;
    setTimeout(function type() {
      if (i <= text.length) {
        el.firstChild === cursor
          ? el.insertBefore(document.createTextNode(text.slice(0, i)), cursor)
          : (el.childNodes[0].textContent = text.slice(0, i));
        i++;
        setTimeout(type, 26 + Math.random() * 40);
      }
    }, 900);
  });

  /* big name: letters decode in (home bottom-left + about hero) */
  document.querySelectorAll(".home-id__name, .hero__name-inner").forEach((el) => {
    const lines = el.innerHTML.split(/<br\s*\/?>/i).map((s) => s.replace(/<[^>]*>/g, ""));
    const t0 = performance.now() + 1400;
    function frame(now) {
      const k = Math.max(0, Math.min(1, (now - t0) / 1100));
      el.innerHTML = lines
        .map((line) => {
          const reveal = Math.floor(line.length * k * 1.2);
          let out = "";
          for (let i = 0; i < line.length; i++) {
            out += i < reveal || line[i] === " " ? line[i] : rndChar();
          }
          return out;
        })
        .join("<br>");
      if (k < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });

  /* ---------- dropdowns (CONTACT / mobile MENU) ---------- */
  document.querySelectorAll("[data-dropdown-toggle]").forEach((btn) => {
    const dd = btn.parentElement.querySelector(".dropdown");
    if (!dd) return;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      dd.classList.toggle("is-open");
    });
    document.addEventListener("click", () => dd.classList.remove("is-open"));
  });

  /* ---------- page fade transitions ---------- */
  document.querySelectorAll("a[href]").forEach((a) => {
    const href = a.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith("http") || a.target === "_blank") return;
    a.addEventListener("click", (e) => {
      e.preventDefault();
      document.body.classList.add("is-exiting");
      setTimeout(() => (window.location.href = href), 420);
    });
  });

  /* ---------- copy toast ---------- */
  const toast = document.createElement("div");
  toast.className = "copy-toast";
  document.body.appendChild(toast);
  let toastTimer = null;
  window.showToast = function (msg) {
    toast.textContent = msg;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 1400);
  };
  window.copyEmail = function () {
    navigator.clipboard
      .writeText(SITE.email)
      .then(() => showToast("EMAIL COPIED ✓"))
      .catch(() => showToast(SITE.email));
  };

  /* ---------- lights-out reaction game (home only) ---------- */
  const switcher = document.getElementById("js-lights-btn");
  if (!switcher || document.body.dataset.page !== "top") return;

  // build the overlay + HUD
  const overlay = document.createElement("div");
  overlay.id = "reaction-overlay";
  const hud = document.createElement("div");
  hud.id = "reaction-hud";
  hud.innerHTML =
    '<div class="reaction-lights">' +
    '<div class="light"></div><div class="light"></div><div class="light"></div>' +
    '<div class="light"></div><div class="light"></div></div>' +
    '<p id="reaction-prompt">LIGHTS OUT, PRESS SHIFT!</p>' +
    '<p id="reaction-result"><span id="reaction-time"></span><span id="reaction-label"></span></p>' +
    '<p id="reaction-exit">ESC TO EXIT — SHIFT TO RETRY</p>';
  document.body.appendChild(overlay);
  document.body.appendChild(hud);

  const lights = hud.querySelectorAll(".reaction-lights .light");
  const timeEl = hud.querySelector("#reaction-time");
  const labelEl = hud.querySelector("#reaction-label");

  let state = "idle"; // idle | arming | waiting | go | result
  let goAt = 0;
  let timers = [];

  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  function labelFor(ms) {
    if (ms < 180) return "F1 DRIVER";
    if (ms < 250) return "CAT REFLEXES";
    if (ms < 350) return "HUMAN";
    if (ms < 500) return "SLEEPY";
    return "NAPPING CAT";
  }

  function startRound() {
    clearTimers();
    state = "arming";
    hud.classList.remove("is-result");
    hud.classList.add("is-prompt");
    hud.classList.remove("is-waiting");
    lights.forEach((l) => l.classList.remove("is-on"));
    // light up the 5 lights one by one, F1 style
    lights.forEach((l, i) => {
      timers.push(setTimeout(() => l.classList.add("is-on"), 600 + i * 500));
    });
    // after a random hold, lights out -> GO
    const hold = 600 + 5 * 500 + 400 + Math.random() * 2200;
    timers.push(
      setTimeout(() => {
        lights.forEach((l) => l.classList.remove("is-on"));
        hud.classList.add("is-waiting");
        state = "go";
        goAt = performance.now();
      }, hold)
    );
    timers.push(setTimeout(() => (state = "waiting"), 600));
  }

  function enterGame() {
    document.body.classList.add("is-lightsout");
    switcher.classList.add("is-active");
    startRound();
  }

  function exitGame() {
    clearTimers();
    state = "idle";
    document.body.classList.remove("is-lightsout");
    switcher.classList.remove("is-active");
    hud.classList.remove("is-prompt", "is-waiting", "is-result");
    lights.forEach((l) => l.classList.remove("is-on"));
  }

  function press() {
    if (state === "go") {
      const ms = Math.round(performance.now() - goAt);
      timeEl.textContent = ms + " ms";
      labelEl.textContent = labelFor(ms);
      state = "result";
      hud.classList.remove("is-prompt", "is-waiting");
      hud.classList.add("is-result");
    } else if (state === "waiting" || state === "arming") {
      // jumped the start
      clearTimers();
      lights.forEach((l) => l.classList.remove("is-on"));
      timeEl.textContent = "JUMP START";
      labelEl.textContent = "PENALTY — TRY AGAIN";
      state = "result";
      hud.classList.remove("is-prompt", "is-waiting");
      hud.classList.add("is-result");
    } else if (state === "result") {
      startRound();
    }
  }

  switcher.addEventListener("click", () => {
    if (state === "idle") enterGame();
    else exitGame();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Shift") {
      if (state === "idle") enterGame();
      else press();
    } else if (e.key === "Escape" && state !== "idle") {
      exitGame();
    }
  });
})();
