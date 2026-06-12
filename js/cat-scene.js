/* 3D hero scene — implements the "Cat Face 3D" design handoff (Claude Design
   bundle, see _design/) on Three.js r128.
   body[data-scene="halftone"] → home: halftone-dot face, backdrop silhouette,
                                  pixel-glitch name overlay. Wheel toggles wireframe.
   body[data-scene="wire"]     → about: glowing wireframe face. */
(function () {
  "use strict";

  const sceneMode = document.body.dataset.scene;
  if (!sceneMode || typeof THREE === "undefined") return;

  const mount = document.getElementById("webgl");
  const W = () => window.innerWidth;
  const H = () => window.innerHeight;
  const ACCENT = "#30b8ff";

  /* ================= renderer / scene / camera ================= */
  /* no MSAA: the triple-pass wireframe already fattens lines, and software
     renderers wedge with it on. Adaptive quality below handles the rest. */
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  /* software rasterizers (SwiftShader etc.) can't push fullscreen fragments —
     start small instead of waiting for the adaptive ladder to notice */
  let softwareGL = false;
  try {
    const gl = renderer.getContext();
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const rname = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "";
    softwareGL = /swiftshader|software|llvmpipe|basic render/i.test(rname);
  } catch (e) { /* fingerprinting-resistant browsers: fall back to adaptive */ }
  if (softwareGL) renderer.setPixelRatio(0.5);
  renderer.setSize(W(), H());
  renderer.setClearColor(0x000000, 1);
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, W() / H(), 0.1, 60);
  let baseZ = 3.6;
  function fitCamera() {
    // design frames the head for widescreen; back off on narrow viewports
    const aspect = W() / H();
    camera.aspect = aspect;
    baseZ = 3.6 * Math.max(1, 1.25 / aspect);
    camera.position.set(0, 0.12, baseZ);
    camera.updateProjectionMatrix();
  }
  fitCamera();

  /* lights — accent floods from top/back, faint cool fill from the front,
     plus a white key so the glossy floating props get highlights */
  const accentLight = new THREE.DirectionalLight(new THREE.Color(ACCENT), 2.6);
  accentLight.position.set(0.2, 2.4, -1.2);
  scene.add(accentLight);
  const fillLight = new THREE.DirectionalLight(0xbfd9ff, 0.22);
  fillLight.position.set(-0.8, 0.6, 2.0);
  scene.add(fillLight);
  const keyLight = new THREE.DirectionalLight(0xffffff, 0.9);
  keyLight.position.set(4, 5, 6);
  scene.add(keyLight);
  scene.add(new THREE.AmbientLight(0x0a0d14, 1.0));

  /* ================= cat face model (from the design bundle) ================= */
  function hash3(x, y, z, s) {
    const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 53.73) * 43758.5453;
    return n - Math.floor(n);
  }

  function jitterGeometry(geo, amt, seed) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const kx = Math.round(x * 1e4) / 1e4,
        ky = Math.round(y * 1e4) / 1e4,
        kz = Math.round(z * 1e4) / 1e4;
      p.setXYZ(
        i,
        x + (hash3(kx, ky, kz, seed) - 0.5) * 2 * amt,
        y + (hash3(kx, ky, kz, seed + 11) - 0.5) * 2 * amt,
        z + (hash3(kx, ky, kz, seed + 23) - 0.5) * 2 * amt
      );
    }
    p.needsUpdate = true;
  }

  function deformHead(geo) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (y < 0) {
        const t = -y;
        x *= 1 - 0.3 * t * t; // taper toward the chin
      }
      if (y < -0.15 && z > 0.2) {
        z += Math.min(-y - 0.15, 0.6) * 0.22; // push the muzzle forward
      }
      if (z < 0) z *= 0.9; // flatten the back of the skull
      x *= 1.13; y *= 0.96; z *= 0.9; // wide cheeks, shallow depth
      if (y < -0.8) y = -0.8 + (y + 0.8) * 0.65; // squash the chin point
      p.setXYZ(i, x, y, z);
    }
    p.needsUpdate = true;
  }

  /* per-vertex fade so the wireframe is bright near the light band, dim at the chin */
  function addLineFadeColors(lineGeo) {
    const p = lineGeo.attributes.position;
    const colors = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const t = Math.min(Math.max((p.getY(i) + 1.25) / 2.0, 0), 1);
      const v = 0.7 + 0.3 * t;
      colors[i * 3] = v; colors[i * 3 + 1] = v; colors[i * 3 + 2] = v;
    }
    lineGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  }

  /* tiny pixel "code face" drawn inside each eye */
  const EYE_PATTERN = [
    "..............",
    ".wwww....wwww.",
    ".w.ww....ww.w.",
    "..............",
    "...aa....aa...",
    "...aw....wa...",
    ".....a..a.....",
    "......aa......",
    "...a..aa..a...",
    "..a.aa..aa.a..",
    ".....a..a.....",
    "..............",
  ];

  function makeEyePixelTexture(accentHex) {
    const cols = EYE_PATTERN[0].length, rows = EYE_PATTERN.length;
    const cell = 6;
    const c = document.createElement("canvas");
    c.width = cols * cell;
    c.height = rows * cell;
    const g = c.getContext("2d");
    for (let r = 0; r < rows; r++) {
      for (let q = 0; q < cols; q++) {
        const ch = EYE_PATTERN[r][q];
        if (ch === ".") continue;
        g.fillStyle = ch === "w" ? "#eaf4ff" : accentHex;
        g.fillRect(q * cell + 1, r * cell + 1, cell - 2, cell - 2);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  }

  function makeEye(side, accentHex) {
    // angular, slanted eye socket — outer tip raised
    const s = new THREE.Shape();
    s.moveTo(-0.4, 0.13);
    s.lineTo(-0.12, 0.18);
    s.lineTo(0.27, 0.07);
    s.lineTo(0.24, -0.11);
    s.lineTo(-0.07, -0.17);
    s.lineTo(-0.3, -0.02);
    s.closePath();
    const socket = new THREE.Mesh(
      new THREE.ShapeGeometry(s),
      new THREE.MeshBasicMaterial({
        color: 0x000000, side: THREE.DoubleSide,
        polygonOffset: true, polygonOffsetFactor: -4,
      })
    );
    if (side > 0) socket.scale.x = -1;

    const pix = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 0.29),
      new THREE.MeshBasicMaterial({
        map: makeEyePixelTexture(accentHex),
        transparent: true, side: THREE.DoubleSide, depthWrite: false,
      })
    );
    pix.position.set(side * -0.04, -0.01, 0.02);

    const grp = new THREE.Group();
    grp.add(socket);
    grp.add(pix);
    grp.userData.pixMat = pix.material;

    // white shard highlights inside the socket (reference: lit facets)
    const shardMat = new THREE.MeshBasicMaterial({ color: 0xf4f7ff, side: THREE.DoubleSide });
    [
      [-0.13, 0.04, 0.07, -0.3],
      [0.09, -0.04, 0.05, 0.5],
    ].forEach(([sx, sy, sr, rot]) => {
      const tri = new THREE.Shape();
      tri.moveTo(0, sr);
      tri.lineTo(sr * 0.9, -sr * 0.6);
      tri.lineTo(-sr * 0.7, -sr * 0.4);
      tri.closePath();
      const shard = new THREE.Mesh(new THREE.ShapeGeometry(tri), shardMat);
      shard.position.set(sx, sy, 0.015);
      shard.rotation.z = rot;
      grp.add(shard);
    });
    const px = side * 0.46, py = 0.1, pz = 0.8;
    grp.position.set(px, py, pz).multiplyScalar(1.05);
    grp.scale.setScalar(1.22);
    grp.lookAt(px * 2.4, py * 2.0, pz * 2.4);
    grp.rotateZ(side * -0.1);
    return grp;
  }

  function makeWhiskerSprite() {
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const g = c.getContext("2d");
    const rg = g.createRadialGradient(16, 16, 0, 16, 16, 15);
    rg.addColorStop(0, "rgba(255,255,255,1)");
    rg.addColorStop(0.55, "rgba(255,255,255,0.95)");
    rg.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = rg;
    g.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(c);
  }

  function makeWhiskers() {
    const pts = [];
    const defs = [
      [-0.18, 0.06, 2.7, -0.12],
      [-0.3, -0.3, 2.85, -0.22],
      [-0.42, -0.68, 2.55, -0.34],
    ];
    for (const side of [-1, 1]) {
      for (const [sy, ey, ex, droop] of defs) {
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(side * 0.58, sy, 0.55),
          new THREE.Vector3(side * (0.58 + ex) * 0.55, (sy + ey) / 2 + 0.06, 0.38),
          new THREE.Vector3(side * ex, ey + droop, 0.12)
        );
        const cp = curve.getPoints(42);
        for (let i = 0; i < cp.length; i++) {
          if (i % 9 === 4 || i % 9 === 5) continue; // dashed/broken feel
          pts.push(cp[i].x, cp[i].y, cp[i].z);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts), 3));
    return new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: 0.03, map: makeWhiskerSprite(), transparent: true,
        opacity: 0.9, depthWrite: false, sizeAttenuation: true, color: 0xffffff,
      })
    );
  }

  function buildCat(accentHex) {
    const group = new THREE.Group();
    const refs = { faceMeshes: [], wireLines: [], glowLines: [], noseEdge: null, eyeGroups: [] };

    const faceMat = new THREE.MeshPhongMaterial({
      color: 0x05080f, specular: 0x10141f, shininess: 24, flatShading: true,
      polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 1.5,
    });
    refs.phongMat = faceMat;

    function addPart(geo) {
      geo = geo.toNonIndexed();
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, faceMat);
      refs.faceMeshes.push(mesh);

      const wgeo = new THREE.WireframeGeometry(geo);
      addLineFadeColors(wgeo);
      const wireMat = new THREE.LineBasicMaterial({
        vertexColors: true, transparent: true, opacity: 0.95,
        blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const sub = new THREE.Group();
      sub.add(mesh);
      // triple additive pass: doubled brightness + slightly smaller pass fattens the stroke
      [1.003, 1.003, 0.9975].forEach((sc) => {
        const w = new THREE.LineSegments(wgeo, wireMat);
        w.scale.setScalar(sc);
        refs.wireLines.push(w);
        sub.add(w);
      });
      const glow = new THREE.LineSegments(
        wgeo,
        new THREE.LineBasicMaterial({
          color: new THREE.Color(accentHex), transparent: true, opacity: 0.35,
          blending: THREE.AdditiveBlending, depthWrite: false,
        })
      );
      glow.scale.setScalar(1.016);
      refs.glowLines.push(glow);
      sub.add(glow);
      return sub;
    }

    // head
    const headGeo = new THREE.IcosahedronGeometry(1, 2);
    deformHead(headGeo);
    jitterGeometry(headGeo, 0.045, 7);
    group.add(addPart(headGeo));

    // ears
    for (const side of [-1, 1]) {
      const earGeo = new THREE.ConeGeometry(0.54, 1.15, 4, 1, true);
      jitterGeometry(earGeo, 0.035, side > 0 ? 31 : 47);
      const ear = addPart(earGeo);
      ear.position.set(side * 0.64, 1.0, -0.08);
      ear.rotation.set(-0.1, Math.PI / 4 + side * 0.1, side * -0.3);
      group.add(ear);
    }

    // eyes
    refs.eyePixMats = [];
    for (const side of [-1, 1]) {
      const eye = makeEye(side, accentHex);
      refs.eyeGroups.push(eye);
      refs.eyePixMats.push(eye.userData.pixMat);
      group.add(eye);
    }

    // nose — small inverted triangle, outlined
    const noseShape = new THREE.Shape();
    noseShape.moveTo(-0.1, 0.05);
    noseShape.lineTo(0.1, 0.05);
    noseShape.lineTo(0, -0.1);
    noseShape.closePath();
    const noseGeo = new THREE.ShapeGeometry(noseShape);
    const noseGrp = new THREE.Group();
    noseGrp.add(new THREE.Mesh(
      noseGeo,
      new THREE.MeshBasicMaterial({
        color: 0x000000, side: THREE.DoubleSide,
        polygonOffset: true, polygonOffsetFactor: -4,
      })
    ));
    refs.noseEdge = new THREE.LineSegments(
      new THREE.EdgesGeometry(noseGeo),
      new THREE.LineBasicMaterial({ color: 0xdfe9ff, transparent: true, opacity: 0.9 })
    );
    noseGrp.add(refs.noseEdge);
    noseGrp.position.set(0, -0.34, 0.88);
    noseGrp.lookAt(0, -0.5, 2.2);
    group.add(noseGrp);

    group.add(makeWhiskers());
    return { group, refs };
  }

  /* ================= halftone shader (dot-shaded mode) =================
     Dark rim-lit look from the reference recording: face mostly black, dots
     bright along the top/back rim, white facet blowouts on the muzzle,
     blue underglow at the chin, and a blue glow that follows the cursor. */
  const halftoneMat = new THREE.ShaderMaterial({
    uniforms: {
      uAccent: { value: new THREE.Color(ACCENT) },
      uCell: { value: 7 * renderer.getPixelRatio() },
      uMouse: { value: new THREE.Vector2(0.5, 0.55) },
      uRes: { value: new THREE.Vector2(1, 1) },
    },
    vertexShader: `
      varying vec3 vN;
      void main() {
        vN = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vN;
      uniform vec3 uAccent;
      uniform float uCell;
      uniform vec2 uMouse;
      uniform vec2 uRes;
      void main() {
        vec3 N = normalize(vN);
        // top/back rim light keeps the face dark, edges dotted
        float rim = pow(max(dot(N, normalize(vec3(-0.2, 0.85, -0.45))), 0.0), 1.6);
        // tight frontal kiss so a few muzzle facets blow out to white shards
        float front = pow(max(dot(N, normalize(vec3(0.5, 0.1, 0.85))), 0.0), 4.0);
        float b = clamp(rim * 1.05 + front * 0.30, 0.0, 1.0);
        // blue underglow on downward-facing facets (chin)
        float under = pow(max(dot(N, normalize(vec3(0.0, -1.0, 0.3))), 0.0), 2.2);
        // cursor-following glow, screen space
        vec2 frag = gl_FragCoord.xy / uRes;
        float md = length((frag - uMouse) * vec2(uRes.x / uRes.y, 1.0));
        float mg = smoothstep(0.26, 0.02, md);
        b = clamp(b + mg * 0.5 + under * 0.3, 0.0, 1.0);
        vec2 f = fract(gl_FragCoord.xy / uCell) - 0.5;
        float r = b * 0.58;
        float m = 1.0 - smoothstep(r - 0.12, r, length(f));
        vec3 dotCol = mix(vec3(1.0), uAccent * 1.25, clamp(mg * 1.1 + under * 0.9, 0.0, 1.0));
        vec3 col = dotCol * m;
        if (b > 0.94) col = mix(vec3(1.0), uAccent, mg * 0.4);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  function updateRes() {
    const s = renderer.getDrawingBufferSize(new THREE.Vector2());
    halftoneMat.uniforms.uRes.value.copy(s);
  }
  updateRes();

  /* ================= backdrop: faint drifting smoke / nebula ================= */
  function makeBackdropTexture() {
    const size = 1024;
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d");
    let seed = 11;
    const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 20; i++) {
      const x = rand() * size, y = rand() * size;
      const r = 120 + rand() * 330;
      const a = 0.025 + rand() * 0.075;
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, "rgba(150,175,190," + a.toFixed(3) + ")");
      grad.addColorStop(1, "rgba(150,175,190,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  /* ================= horizontal light band ================= */
  function hexA(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16),
      g = parseInt(hex.slice(3, 5), 16),
      b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function makeBandTexture(accentHex) {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 256;
    const g = c.getContext("2d");
    const v = g.createLinearGradient(0, 0, 0, 256);
    v.addColorStop(0.0, "rgba(0,0,0,0)");
    v.addColorStop(0.32, hexA(accentHex, 0.45));
    v.addColorStop(0.48, "rgba(255,255,255,0.95)");
    v.addColorStop(0.55, "rgba(255,255,255,0.9)");
    v.addColorStop(0.72, hexA(accentHex, 0.4));
    v.addColorStop(1.0, "rgba(0,0,0,0)");
    g.fillStyle = v;
    g.fillRect(0, 0, 512, 256);
    g.globalCompositeOperation = "destination-in";
    const h = g.createLinearGradient(0, 0, 512, 0);
    h.addColorStop(0, "rgba(0,0,0,0)");
    h.addColorStop(0.25, "rgba(0,0,0,1)");
    h.addColorStop(0.75, "rgba(0,0,0,1)");
    h.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = h;
    g.fillRect(0, 0, 512, 256);
    return new THREE.CanvasTexture(c);
  }

  /* ================= floating props ================= */
  const glossyBlack = new THREE.MeshPhongMaterial({
    color: 0x0c0c0c, shininess: 90, specular: 0xbbbbbb,
  });

  function buildDonut() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(
      new THREE.TorusGeometry(0.52, 0.25, 10, 24),
      new THREE.MeshPhongMaterial({ color: 0x5a2e14, shininess: 30 })
    ));
    const cols = [0xff5a5a, 0xffd23c, 0x7cff6b, 0x5ab8ff, 0xff8ade, 0xffffff];
    for (let i = 0; i < 56; i++) {
      const u = Math.random() * Math.PI * 2;
      const v = Math.random() * Math.PI * 0.9 + Math.PI * 0.05;
      const R = 0.52, r = 0.262;
      const s = new THREE.Mesh(
        new THREE.BoxGeometry(0.085, 0.024, 0.024),
        new THREE.MeshBasicMaterial({ color: cols[i % cols.length] })
      );
      s.position.set(
        (R + r * Math.cos(v)) * Math.cos(u),
        (R + r * Math.cos(v)) * Math.sin(u),
        r * Math.sin(v)
      );
      s.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      g.add(s);
    }
    g.scale.setScalar(0.5);
    return g;
  }

  function buildCup() {
    const g = new THREE.Group();
    /* teal-glazed cup like the recording's */
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.34, 0.55, 20, 1, true),
      new THREE.MeshPhongMaterial({
        color: 0x0d3340, shininess: 120, specular: 0x9fe8ff, side: THREE.DoubleSide,
      })
    );
    g.add(body);
    const coffee = new THREE.Mesh(
      new THREE.CircleGeometry(0.41, 20),
      new THREE.MeshPhongMaterial({ color: 0x1a0e06, shininess: 60 })
    );
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.y = 0.22;
    g.add(coffee);
    const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20), glossyBlack);
    bottom.rotation.x = Math.PI / 2;
    bottom.position.y = -0.275;
    g.add(bottom);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 12, 24, Math.PI), glossyBlack);
    handle.position.set(0.46, 0, 0);
    handle.rotation.z = -Math.PI / 2;
    g.add(handle);
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.58, 0.06, 20), glossyBlack);
    saucer.position.y = -0.36;
    g.add(saucer);
    g.scale.setScalar(0.5);
    return g;
  }

  const butterflies = []; // animated in the loop
  function buildController() {
    const g = new THREE.Group();
    const shell = new THREE.MeshPhongMaterial({ color: 0x232323, shininess: 70, specular: 0x999999 });
    g.add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.66, 0.28), shell));
    [-0.62, 0.62].forEach((x) => {
      const grip = new THREE.Mesh(new THREE.SphereGeometry(0.31, 20, 20), shell);
      grip.scale.set(1, 0.95, 1.5);
      grip.position.set(x, -0.24, 0.1);
      g.add(grip);
    });
    // d-pad inside a red ring (left)
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.17, 0.02, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xd9442c })
    );
    ring.position.set(-0.42, 0.1, 0.15);
    g.add(ring);
    const dpadMat = new THREE.MeshPhongMaterial({ color: 0x111111, shininess: 40 });
    [[0.21, 0.075], [0.075, 0.21]].forEach(([dw, dh]) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(dw, dh, 0.05), dpadMat);
      bar.position.set(-0.42, 0.1, 0.15);
      g.add(bar);
    });
    // four face buttons (right, diamond)
    [
      [0.53, 0.1, 0xd9442c], [0.42, 0.2, 0xe07a2e],
      [0.42, 0.0, 0x9a9a9a], [0.31, 0.1, 0xd9442c],
    ].forEach(([bx, by, col]) => {
      const btn = new THREE.Mesh(
        new THREE.SphereGeometry(0.047, 12, 12),
        new THREE.MeshBasicMaterial({ color: col })
      );
      btn.position.set(bx, by, 0.15);
      g.add(btn);
    });
    // analog sticks (center bottom)
    const stickCap = new THREE.MeshPhongMaterial({ color: 0x8a8a8a, shininess: 50 });
    [-0.17, 0.17].forEach((x) => {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 12), shell);
      stick.rotation.x = Math.PI / 2;
      stick.position.set(x, -0.13, 0.18);
      g.add(stick);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 14), stickCap);
      cap.scale.z = 0.55;
      cap.position.set(x, -0.13, 0.26);
      g.add(cap);
    });
    // purple butterflies fluttering around the pad
    const wingMat = new THREE.MeshBasicMaterial({
      color: 0x9a5cff, side: THREE.DoubleSide, transparent: true, opacity: 0.95,
    });
    for (let i = 0; i < 6; i++) {
      const b = new THREE.Group();
      const wingGeo = new THREE.PlaneGeometry(0.1, 0.08);
      const wl = new THREE.Mesh(wingGeo, wingMat);
      const wr = new THREE.Mesh(wingGeo, wingMat);
      wl.position.x = -0.05;
      wr.position.x = 0.05;
      b.add(wl);
      b.add(wr);
      b.scale.setScalar(0.8 + Math.random() * 0.5);
      g.add(b);
      butterflies.push({
        grp: b, wl, wr,
        phase: Math.random() * 6.28,
        r: 0.55 + Math.random() * 0.45,
        h: (Math.random() - 0.5) * 0.7,
        speed: 0.5 + Math.random() * 0.5,
      });
    }
    g.scale.setScalar(0.5);
    return g;
  }

  function buildOrb() {
    /* glossy black cat-ball: sphere + pointy ears (from the recording) */
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 20), glossyBlack));
    [-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 4), glossyBlack);
      ear.position.set(s * 0.28, 0.45, 0);
      ear.rotation.z = s * -0.45;
      g.add(ear);
    });
    const rim = new THREE.Mesh(
      new THREE.SphereGeometry(0.52, 20, 20),
      new THREE.ShaderMaterial({
        vertexShader: `
          varying vec3 vN; varying vec3 vV;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vN = normalize(normalMatrix * normal);
            vV = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `
          varying vec3 vN; varying vec3 vV;
          void main() {
            float f = pow(1.0 - max(dot(vN, vV), 0.0), 2.4);
            gl_FragColor = vec4(vec3(0.19, 0.72, 1.0) * f, f);
          }`,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    g.add(rim);
    g.scale.setScalar(0.45);
    return g;
  }

  /* ================= assemble ================= */
  const { group: cat, refs } = buildCat(ACCENT);
  cat.position.y = -0.05;
  scene.add(cat);

  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(15, 15),
    new THREE.MeshBasicMaterial({
      map: makeBackdropTexture(), transparent: true, opacity: 0.55, depthWrite: false,
    })
  );
  backdrop.position.set(0, 0.75, -4.4);
  scene.add(backdrop); // faint smoke sits behind both pages

  const bandBase = sceneMode === "halftone" ? 1.0 : 0.5;
  const band = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 2.6),
    new THREE.MeshBasicMaterial({
      map: makeBandTexture(ACCENT), transparent: true, opacity: bandBase,
      blending: THREE.AdditiveBlending, depthWrite: false,
    })
  );
  band.position.set(0, 0.62, -2.3);
  scene.add(band);

  const floaters = [
    { obj: buildDonut(),      r: 2.6, speed: 0.16, phase: 0.6, y: 0.9,   spin: 0.5 },
    { obj: buildCup(),        r: 3.1, speed: 0.12, phase: 2.8, y: -1.05, spin: 0.2 },
    { obj: buildController(), r: 2.7, speed: 0.14, phase: 4.4, y: 1.15,  spin: 0.35 },
    { obj: buildOrb(),        r: 3.1, speed: 0.10, phase: 5.6, y: 0.1,   spin: 0.3 },
  ];
  floaters.forEach((f) => scene.add(f.obj));

  /* ================= render mode switch ================= */
  let glitchUntil = 0; // shared: overlay glitch bursts on stage changes
  let isWire = sceneMode === "wire";
  function setMode(wire) {
    isWire = wire;
    refs.faceMeshes.forEach((m) => (m.material = wire ? refs.phongMat : halftoneMat));
    refs.wireLines.forEach((w) => (w.visible = wire));
    refs.glowLines.forEach((g) => (g.visible = wire));
    if (refs.noseEdge) refs.noseEdge.visible = wire;
    // pixel code-eyes glow in wireframe, only a faint hint in halftone
    if (refs.eyePixMats) refs.eyePixMats.forEach((m) => (m.opacity = wire ? 1.0 : 0.22));
    accentLight.intensity = wire ? 2.6 : 1.4;
    band.material.opacity = bandBase * (wire ? 1.0 : 0.55);
  }
  setMode(isWire);

  /* ============ scroll-scrubbed story (home only) ============
     Scroll runs the cat through stages: render-mode flips with a glitch
     burst, camera dolly, head turns, props sweep close, the right-side
     heading retitles. Progress is scrubbed (lerped) for the smooth feel. */
  const STAGES = [
    { wire: false, lines: ["CODE,", "INTERACTIVE DESIGN"] },
    { wire: true,  lines: ["01 — WIREFRAME", "TRIANGLES & GLOW"] },
    { wire: true,  lines: ["02 — CLOSE UP", "PIXEL EYES"] },
    { wire: false, lines: ["03 — MEOW", "BACK TO THE VOID"] },
  ];
  /* keyframes over scroll progress: camera zoom, head turn, backdrop, prop orbit */
  const KEYS = [
    { p: 0.0,  zoom: 1.0,  turn: 0.0,   back: 0.55, props: 1.0 },
    { p: 0.3,  zoom: 0.9,  turn: -0.45, back: 0.3,  props: 0.72 },
    { p: 0.62, zoom: 0.68, turn: 0.55,  back: 0.2,  props: 0.9 },
    { p: 1.0,  zoom: 1.32, turn: 0.0,   back: 0.65, props: 1.3 },
  ];
  function sampleKeys(p) {
    let a = KEYS[0], b = KEYS[KEYS.length - 1];
    for (let i = 0; i < KEYS.length - 1; i++) {
      if (p >= KEYS[i].p && p <= KEYS[i + 1].p) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    }
    let t = b.p === a.p ? 0 : (p - a.p) / (b.p - a.p);
    t = t * t * (3 - 2 * t); // smoothstep
    const mix = (x, y) => x + (y - x) * t;
    return {
      zoom: mix(a.zoom, b.zoom),
      turn: mix(a.turn, b.turn),
      back: mix(a.back, b.back),
      props: mix(a.props, b.props),
    };
  }

  const scrollEl = document.querySelector(".l-main");
  const headingEl = document.querySelector(".c-heading__text");
  let stageIdx = 0;
  function applyStage(i) {
    stageIdx = i;
    setMode(STAGES[i].wire);
    glitchUntil = performance.now() + 280;
    if (headingEl) {
      window.__headingHold = Date.now(); // pause the idle status cycler
      if (window.fxScramble) {
        window.fxScramble(headingEl, STAGES[i].lines);
      } else {
        headingEl.innerHTML = STAGES[i].lines
          .map((l) => '<span class="c-heading__line">' + l + "</span>")
          .join("");
      }
    }
  }
  if (sceneMode === "halftone") applyStage(0);

  /* ================= 2D overlay: pixel name + dither (home only) ================= */
  let overlayDraw = null;
  if (sceneMode === "halftone") {
    const ov = document.createElement("canvas");
    ov.style.cssText = "position:absolute;inset:0;pointer-events:none;";
    mount.appendChild(ov);
    const octx = ov.getContext("2d");

    const FONT = {
      M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
      U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
      H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
      S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
      I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
      N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
      E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
      O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
      W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
    };
    const WORD = SITE.name.toUpperCase().split("").filter((c) => FONT[c]);

    const rnd = (a, b) => a + Math.random() * (b - a);
    /* dark teal pixel-mosaic curtains, denser along the top and right edges
       (like the recording), plus a couple of small bright patches */
    const patches = [];
    for (let i = 0; i < 6; i++) {
      const edge = i % 3; // 0: right curtain, 1: top strip, 2: lower left
      const p = {
        x: edge === 0 ? rnd(0.7, 0.93) : edge === 1 ? rnd(0.3, 0.8) : rnd(0.03, 0.18),
        y: edge === 0 ? rnd(0.08, 0.6) : edge === 1 ? rnd(0.0, 0.05) : rnd(0.55, 0.8),
        cols: edge === 1 ? (rnd(12, 22) | 0) : (rnd(7, 15) | 0),
        rows: edge === 1 ? (rnd(3, 6) | 0) : (rnd(4, 10) | 0),
        bright: i === 5, cells: [],
      };
      for (let k = 0; k < p.cols * p.rows; k++) {
        p.cells.push(Math.random() < 0.3 ? Math.random() : -1);
      }
      patches.push(p);
    }

    let nextGlitch = performance.now() + 1800;
    let rowOffsets = [0, 0, 0, 0, 0, 0, 0];

    overlayDraw = function (now) {
      if (ov.width !== W() || ov.height !== H()) { ov.width = W(); ov.height = H(); }
      octx.clearRect(0, 0, ov.width, ov.height);

      if (now > nextGlitch) {
        glitchUntil = now + rnd(180, 340);
        nextGlitch = now + rnd(2200, 4800);
      }
      const glitching = now < glitchUntil;
      if (glitching && Math.random() < 0.4) {
        rowOffsets = rowOffsets.map(() => (Math.random() < 0.5 ? 0 : rnd(-2.5, 2.5)));
      } else if (!glitching) {
        rowOffsets = [0, 0, 0, 0, 0, 0, 0];
      }

      const cell = Math.max(8, Math.min(26, Math.round(Math.min(W(), H()) / 42)));
      const x0 = Math.round(W() * 0.03);
      const y0 = H() - 7 * cell - Math.round(H() * 0.16);
      octx.fillStyle = ACCENT;
      let cx = x0;
      WORD.forEach((ch) => {
        const map = FONT[ch];
        for (let r = 0; r < 7; r++) {
          const off = Math.round(rowOffsets[r] * cell);
          for (let c = 0; c < 5; c++) {
            if (map[r][c] === "1") octx.fillRect(cx + c * cell + off, y0 + r * cell, cell - 1, cell - 1);
          }
        }
        cx += 6 * cell;
      });
      if (glitching) {
        for (let i = 0; i < 8; i++) {
          octx.fillRect(
            x0 + rnd(-2, WORD.length * 6) * cell,
            y0 + rnd(-3, 9) * cell,
            cell * rnd(0.5, 2.2), cell * rnd(0.4, 1.2)
          );
        }
      }

      const dc = 11;
      patches.forEach((p) => {
        // shimmer: a few cells dissolve in/out each frame
        for (let k = 0; k < 3; k++) {
          const i = (Math.random() * p.cells.length) | 0;
          if (Math.random() < 0.2) p.cells[i] = p.cells[i] < 0 ? Math.random() : -1;
        }
        const px = p.x * W(), py = p.y * H();
        for (let r = 0; r < p.rows; r++) {
          for (let c = 0; c < p.cols; c++) {
            const v = p.cells[r * p.cols + c];
            if (v < 0) continue;
            octx.fillStyle = p.bright
              ? (v < 0.6 ? "rgba(48,184,255,0.75)" : "rgba(240,237,232,0.9)")
              : v < 0.55 ? "rgba(14,38,48,0.92)"
              : v < 0.85 ? "rgba(32,76,94,0.9)"
              : "rgba(96,150,170,0.85)";
            octx.fillRect(px + c * dc, py + r * dc, dc - 2, dc - 2);
          }
        }
      });
    };

  }

  /* ================= animation ================= */
  const mouse = { x: 0, y: 0 };
  window.addEventListener("pointermove", (e) => {
    mouse.x = (e.clientX / W()) * 2 - 1;
    mouse.y = (e.clientY / H()) * 2 - 1;
    halftoneMat.uniforms.uMouse.value.set(e.clientX / W(), 1 - e.clientY / H());
  });
  window.addEventListener("resize", () => {
    fitCamera();
    renderer.setSize(W(), H());
    halftoneMat.uniforms.uCell.value = 7 * renderer.getPixelRatio();
    updateRes();
  });

  /* adaptive quality: downscale (and finally frame-skip) on slow machines */
  let frameCount = 0, slowFrames = 0, quality = softwareGL ? 1 : 2, lastFrame = performance.now();

  /* intro / scroll / blink state */
  function backOut(x) {
    const s = 1.70158;
    const u = x - 1;
    return u * u * ((s + 1) * u + s) + 1;
  }
  let introDone = sceneMode !== "halftone" || !window.__intro;
  let pCur = 0;
  let nextBlink = performance.now() + 2600 + Math.random() * 3000;
  let blinkStart = -1e9;
  floaters.forEach((f) => (f.baseScale = f.obj.scale.x));

  const clock = new THREE.Clock();
  function loop() {
    const t = clock.getElapsedTime();
    const now = performance.now();

    const dt = now - lastFrame;
    lastFrame = now;
    frameCount++;
    if (dt > 55) slowFrames++;
    if (frameCount >= 12) {
      if (slowFrames > frameCount * 0.5 && quality > 0) {
        quality--;
        const ratio = quality === 1 ? 0.6 : 0.45;
        renderer.setPixelRatio(ratio);
        halftoneMat.uniforms.uCell.value = 7 * ratio;
        updateRes();
      }
      frameCount = 0; slowFrames = 0;
    }

    /* ---- intro assemble: cat spins/scales in while the counter runs ---- */
    let introScale = 1;
    if (!introDone) {
      const ip = window.__intro ? window.__intro.p : 1;
      const e = backOut(Math.min(1, ip));
      introScale = Math.max(0.001, e);
      cat.rotation.y = (1 - e) * -2.6;
      if (window.__intro && window.__intro.done) {
        introDone = true;
        glitchUntil = now + 320; // landing glitch burst
      }
    }
    cat.scale.setScalar(introScale);

    /* ---- scroll scrub (home): progress → stage + keyframed motion ---- */
    let k = { zoom: 1, turn: 0, back: 0.55, props: 1 };
    if (sceneMode === "halftone" && scrollEl && introDone) {
      const maxScroll = scrollEl.scrollHeight - scrollEl.clientHeight;
      const pRaw = maxScroll > 0 ? scrollEl.scrollTop / maxScroll : 0;
      pCur += (pRaw - pCur) * 0.06; // scrubbed, lenis-like
      k = sampleKeys(pCur);
      const idx = Math.min(STAGES.length - 1, Math.floor(pCur * STAGES.length));
      if (idx !== stageIdx) applyStage(idx);
      backdrop.material.opacity = k.back;
    } else if (sceneMode === "wire" && scrollEl) {
      /* about: props sweep in as the hero scrolls away (from the recording) */
      const pHero = Math.min(1, scrollEl.scrollTop / H());
      pCur += (pHero - pCur) * 0.06;
      k.props = 1 - 0.35 * pCur;
      k.zoom = 1 + 0.12 * pCur;
    }
    camera.position.z = baseZ * k.zoom;
    backdrop.material.map.offset.x = t * 0.004; // smoke drift
    backdrop.material.map.offset.y = Math.sin(t * 0.05) * 0.02;

    // cursor follow + idle sway (from the design) + scroll head-turn
    if (introDone) {
      const ry = k.turn + mouse.x * 0.45 + Math.sin(t * 0.35) * 0.07;
      const rx = mouse.y * 0.22 + Math.sin(t * 0.23) * 0.03;
      cat.rotation.y += (ry - cat.rotation.y) * 0.06;
      cat.rotation.x += (rx - cat.rotation.x) * 0.06;
    }
    cat.position.y = -0.05 + Math.sin(t * 0.6) * 0.02;

    /* ---- eye blink every few seconds ---- */
    if (now > nextBlink) { blinkStart = now; nextBlink = now + 3200 + Math.random() * 3500; }
    const bt = (now - blinkStart) / 170;
    const blink = bt < 1 ? (bt < 0.5 ? 1 - bt * 2 * 0.92 : 0.08 + (bt - 0.5) * 2 * 0.92) : 1;
    refs.eyeGroups.forEach((g) => (g.scale.y = 1.22 * blink));

    floaters.forEach((f, i) => {
      const a = t * f.speed + f.phase;
      const r = f.r * k.props;
      f.obj.position.set(
        Math.cos(a) * r,
        f.y + Math.sin(t * 0.6 + f.phase) * 0.25,
        Math.sin(a) * r * 0.5
      );
      f.obj.rotation.x = t * f.spin;
      f.obj.rotation.y = t * f.spin * 1.4;
      // staggered pop-in during the intro
      const pop = introDone ? 1 : Math.max(0.001, Math.min(1, ((window.__intro ? window.__intro.p : 1) - 0.45 - i * 0.1) * 3));
      f.obj.scale.setScalar(f.baseScale * pop);
    });

    /* butterflies flutter around the controller (local space) */
    butterflies.forEach((b) => {
      const a = t * b.speed + b.phase;
      b.grp.position.set(
        Math.cos(a) * b.r,
        b.h + Math.sin(t * 1.7 + b.phase) * 0.22,
        Math.sin(a) * b.r * 0.7 + 0.15
      );
      const flap = 0.35 + Math.abs(Math.sin(t * 14 + b.phase)) * 0.85;
      b.wl.rotation.y = flap;
      b.wr.rotation.y = -flap;
      b.grp.rotation.y = a + Math.PI / 2;
    });

    if (quality > 0 || frameCount % 2 === 0) renderer.render(scene, camera);
    if (overlayDraw) overlayDraw(now);
    requestAnimationFrame(loop);
  }
  loop();
})();
