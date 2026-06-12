// cat-model.js — builds the low-poly cat head (geometry + sub-parts)
// Exposes window.CatModel.build(THREE) -> { group, refs }
(function () {
  // Deterministic hash so duplicated vertices (same coords) jitter identically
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
      // taper toward the chin
      if (y < 0) {
        const t = -y;
        const s = 1 - 0.30 * t * t;
        x *= s;
      }
      // push the muzzle forward
      if (y < -0.15 && z > 0.2) {
        z += Math.min(-y - 0.15, 0.6) * 0.22;
      }
      // flatten the back of the skull
      if (z < 0) z *= 0.9;
      // overall proportions: wide cheeks, shallow depth
      x *= 1.13;
      y *= 0.96;
      z *= 0.9;
      // squash the chin so it doesn't come to a sphere-point
      if (y < -0.8) y = -0.8 + (y + 0.8) * 0.65;
      p.setXYZ(i, x, y, z);
    }
    p.needsUpdate = true;
  }

  // Per-vertex grayscale fade for the wireframe (bright near the light band, dim at the chin)
  function addLineFadeColors(THREE, lineGeo) {
    const p = lineGeo.attributes.position;
    const colors = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const t = Math.min(Math.max((y + 1.25) / 2.0, 0), 1);
      const v = 0.7 + 0.3 * t;
      colors[i * 3] = v;
      colors[i * 3 + 1] = v;
      colors[i * 3 + 2] = v;
    }
    lineGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }

  // Tiny pixel "code face" drawn inside each eye
  const EYE_PATTERN = [
    '..............',
    '.wwww....wwww.',
    '.w.ww....ww.w.',
    '..............',
    '...aa....aa...',
    '...aw....wa...',
    '.....a..a.....',
    '......aa......',
    '...a..aa..a...',
    '..a.aa..aa.a..',
    '.....a..a.....',
    '..............',
  ];

  function makeEyePixelTexture(THREE, accentHex) {
    const cols = EYE_PATTERN[0].length, rows = EYE_PATTERN.length;
    const cell = 6;
    const c = document.createElement('canvas');
    c.width = cols * cell;
    c.height = rows * cell;
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    for (let r = 0; r < rows; r++) {
      for (let q = 0; q < cols; q++) {
        const ch = EYE_PATTERN[r][q];
        if (ch === '.') continue;
        g.fillStyle = ch === 'w' ? '#eaf4ff' : accentHex;
        g.fillRect(q * cell + 1, r * cell + 1, cell - 2, cell - 2);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  }

  function makeEye(THREE, side, accentHex) {
    // angular, slanted eye socket — outer tip raised
    const s = new THREE.Shape();
    s.moveTo(-0.40, 0.13);
    s.lineTo(-0.12, 0.18);
    s.lineTo(0.27, 0.07);
    s.lineTo(0.24, -0.11);
    s.lineTo(-0.07, -0.17);
    s.lineTo(-0.30, -0.02);
    s.closePath();
    const geo = new THREE.ShapeGeometry(s);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -4,
    });
    const socket = new THREE.Mesh(geo, mat);
    if (side > 0) socket.scale.x = -1;

    const pixTex = makeEyePixelTexture(THREE, accentHex);
    const pix = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 0.29),
      new THREE.MeshBasicMaterial({
        map: pixTex,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    pix.position.set(side * -0.04, -0.01, 0.02);

    const grp = new THREE.Group();
    grp.add(socket);
    grp.add(pix);

    const px = side * 0.46, py = 0.10, pz = 0.80;
    grp.position.set(px, py, pz);
    grp.position.multiplyScalar(1.05);
    grp.scale.setScalar(1.22);
    grp.lookAt(px * 2.4, py * 2.0, pz * 2.4);
    grp.rotateZ(side * -0.10);
    return { group: grp, pix: pix };
  }

  function makeWhiskerSprite(THREE) {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(16, 16, 0, 16, 16, 15);
    rg.addColorStop(0, 'rgba(255,255,255,1)');
    rg.addColorStop(0.55, 'rgba(255,255,255,0.95)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(c);
  }

  function makeWhiskers(THREE) {
    const sprite = makeWhiskerSprite(THREE);
    const pts = [];
    const defs = [
      // [startY, endY, endX, droop]
      [-0.18, 0.02, 2.05, -0.10],
      [-0.30, -0.28, 2.15, -0.18],
      [-0.42, -0.62, 1.95, -0.26],
    ];
    for (const side of [-1, 1]) {
      for (const [sy, ey, ex, droop] of defs) {
        const start = new THREE.Vector3(side * 0.58, sy, 0.55);
        const mid = new THREE.Vector3(side * (0.58 + ex) * 0.55, (sy + ey) / 2 + 0.06, 0.38);
        const end = new THREE.Vector3(side * ex, ey + droop, 0.12);
        const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
        const n = 30;
        const cp = curve.getPoints(n);
        // skip a few points for the broken/dashed feel
        for (let i = 0; i < cp.length; i++) {
          if (i % 9 === 4 || i % 9 === 5) continue;
          pts.push(cp[i].x, cp[i].y, cp[i].z);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts), 3));
    const mat = new THREE.PointsMaterial({
      size: 0.036,
      map: sprite,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      sizeAttenuation: true,
      color: 0xffffff,
    });
    return new THREE.Points(geo, mat);
  }

  function build(THREE, accentHex) {
    const group = new THREE.Group();
    const refs = {
      faceMeshes: [],
      wireLines: [],
      glowLines: [],
      eyePix: [],
      whiskers: null,
      headGeos: [],
    };

    const faceMat = new THREE.MeshPhongMaterial({
      color: 0x05080f,
      specular: 0x10141f,
      shininess: 24,
      flatShading: true,
      polygonOffset: true,
      polygonOffsetFactor: 1.5,
      polygonOffsetUnits: 1.5,
    });

    function addPart(geo) {
      geo = geo.toNonIndexed();
      geo.computeVertexNormals();
      refs.headGeos.push(geo);
      const mesh = new THREE.Mesh(geo, faceMat);
      refs.faceMeshes.push(mesh);

      const wgeo = new THREE.WireframeGeometry(geo);
      addLineFadeColors(THREE, wgeo);
      const wire = new THREE.LineSegments(
        wgeo,
        new THREE.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      wire.scale.setScalar(1.003);
      refs.wireLines.push(wire);
      // same-scale duplicate rasterizes identical pixels -> additive doubling (brighter)
      const wire2 = new THREE.LineSegments(wgeo, wire.material);
      wire2.scale.setScalar(1.003);
      refs.wireLines.push(wire2);
      // slightly smaller pass fattens the stroke
      const wire3 = new THREE.LineSegments(wgeo, wire.material);
      wire3.scale.setScalar(0.9975);
      refs.wireLines.push(wire3);

      const glow = new THREE.LineSegments(
        wgeo,
        new THREE.LineBasicMaterial({
          color: new THREE.Color(accentHex),
          transparent: true,
          opacity: 0.35,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      glow.scale.setScalar(1.016);
      refs.glowLines.push(glow);

      const sub = new THREE.Group();
      sub.add(mesh);
      sub.add(wire);
      sub.add(wire2);
      sub.add(wire3);
      sub.add(glow);
      return sub;
    }

    // ---- head
    const headGeo = new THREE.IcosahedronGeometry(1, 2);
    deformHead(headGeo);
    jitterGeometry(headGeo, 0.045, 7);
    group.add(addPart(headGeo));

    // ---- ears
    for (const side of [-1, 1]) {
      const earGeo = new THREE.ConeGeometry(0.54, 1.15, 4, 1, true);
      jitterGeometry(earGeo, 0.035, side > 0 ? 31 : 47);
      const earWrap = addPart(earGeo);
      earWrap.position.set(side * 0.64, 1.0, -0.08);
      earWrap.rotation.set(-0.1, Math.PI / 4 + side * 0.1, side * -0.30);
      group.add(earWrap);
    }

    // ---- eyes
    for (const side of [-1, 1]) {
      const eye = makeEye(THREE, side, accentHex);
      refs.eyePix.push(eye.pix);
      group.add(eye.group);
    }

    // ---- nose (small inverted triangle, outlined)
    const noseShape = new THREE.Shape();
    noseShape.moveTo(-0.10, 0.05);
    noseShape.lineTo(0.10, 0.05);
    noseShape.lineTo(0, -0.10);
    noseShape.closePath();
    const noseGeo = new THREE.ShapeGeometry(noseShape);
    const nose = new THREE.Mesh(
      noseGeo,
      new THREE.MeshBasicMaterial({
        color: 0x000000,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -4,
      })
    );
    const noseEdge = new THREE.LineSegments(
      new THREE.EdgesGeometry(noseGeo),
      new THREE.LineBasicMaterial({ color: 0xdfe9ff, transparent: true, opacity: 0.9 })
    );
    const noseGrp = new THREE.Group();
    noseGrp.add(nose);
    noseGrp.add(noseEdge);
    noseGrp.position.set(0, -0.34, 0.88);
    noseGrp.lookAt(0, -0.5, 2.2);
    refs.noseEdge = noseEdge;
    group.add(noseGrp);

    // ---- whiskers
    refs.whiskers = makeWhiskers(THREE);
    group.add(refs.whiskers);

    refs.makeEyePixelTexture = (hex) => makeEyePixelTexture(THREE, hex);
    return { group, refs };
  }

  window.CatModel = { build };
})();
