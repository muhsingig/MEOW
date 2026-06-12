/* Playground: generative cellular-automaton sketch with a stats HUD.
   Click / drag to spray cells. */
(function () {
  "use strict";

  const mount = document.getElementById("webgl");
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  mount.appendChild(canvas);

  const cellsEl = document.querySelector("[data-pg-cells]");
  const elapsedEl = document.querySelector("[data-pg-elapsed]");
  const switchesEl = document.querySelector("[data-pg-switches]");

  const CELL = 10;
  let cols = 0, rows = 0;
  let grid, nextGrid;
  let switches = 0;
  const t0 = performance.now();

  function resize() {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    canvas.style.width = innerWidth + "px";
    canvas.style.height = innerHeight + "px";
    cols = Math.ceil(innerWidth / CELL);
    rows = Math.ceil(innerHeight / CELL);
    grid = new Uint8Array(cols * rows);
    nextGrid = new Uint8Array(cols * rows);
    seed();
  }

  function seed() {
    for (let i = 0; i < grid.length; i++) grid[i] = Math.random() < 0.12 ? 1 : 0;
  }

  function spray(x, y) {
    const cx = (x / CELL) | 0;
    const cy = (y / CELL) | 0;
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        if (dx * dx + dy * dy > 18 || Math.random() < 0.4) continue;
        const gx = (cx + dx + cols) % cols;
        const gy = (cy + dy + rows) % rows;
        grid[gy * cols + gx] = 1;
      }
    }
  }

  let pressed = false;
  window.addEventListener("pointerdown", (e) => { pressed = true; spray(e.clientX, e.clientY); });
  window.addEventListener("pointermove", (e) => pressed && spray(e.clientX, e.clientY));
  window.addEventListener("pointerup", () => (pressed = false));
  window.addEventListener("resize", resize);

  function step() {
    let alive = 0;
    for (let y = 0; y < rows; y++) {
      const yu = ((y - 1 + rows) % rows) * cols;
      const ym = y * cols;
      const yd = ((y + 1) % rows) * cols;
      for (let x = 0; x < cols; x++) {
        const xl = (x - 1 + cols) % cols;
        const xr = (x + 1) % cols;
        const n =
          grid[yu + xl] + grid[yu + x] + grid[yu + xr] +
          grid[ym + xl] + grid[ym + xr] +
          grid[yd + xl] + grid[yd + x] + grid[yd + xr];
        const cur = grid[ym + x];
        const nxt = cur ? (n === 2 || n === 3 ? 1 : 0) : (n === 3 ? 1 : 0);
        nextGrid[ym + x] = nxt;
        if (nxt !== cur) switches++;
        alive += nxt;
      }
    }
    [grid, nextGrid] = [nextGrid, grid];
    return alive;
  }

  function draw() {
    ctx.fillStyle = "#080808";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (!grid[y * cols + x]) continue;
        // mostly off-white, an occasional blue cell
        ctx.fillStyle = (x * 7 + y * 13) % 23 === 0 ? "#30b8ff" : "#f0ede8";
        ctx.fillRect(x * CELL, y * CELL, CELL - 2, CELL - 2);
      }
    }
  }

  let frameCount = 0;
  function loop() {
    frameCount++;
    let alive = 0;
    if (frameCount % 6 === 0) alive = step();
    draw();
    if (frameCount % 12 === 0) {
      cellsEl.textContent = String(alive || grid.reduce((a, b) => a + b, 0));
      const s = ((performance.now() - t0) / 1000) | 0;
      elapsedEl.textContent =
        String((s / 60) | 0).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
      switchesEl.textContent = String(switches % 1000).padStart(3, "0");
    }
    requestAnimationFrame(loop);
  }

  resize();
  loop();

  /* close button -> home */
  document.getElementById("pg-close-btn").addEventListener("click", () => {
    document.body.classList.add("is-exiting");
    setTimeout(() => (window.location.href = "index.html"), 420);
  });
})();
