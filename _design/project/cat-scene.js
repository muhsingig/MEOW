// cat-scene.js — renderer, lights, backdrop, halftone mode, animation loop
// Exposes window.CatScene.init(container) and window.CatScene.applyTweaks(t)
(function () {
  const S = {};

  // ---------- background halftone cat silhouette ----------
  function makeBackdropTexture(THREE) {
    const size = 1024;
    // mask: big cat silhouette
    const mc = document.createElement('canvas');
    mc.width = mc.height = size;
    const mg = mc.getContext('2d');
    mg.fillStyle = '#000';
    mg.fillRect(0, 0, size, size);
    mg.fillStyle = '#fff';
    // ears (attached to the skull, slight outward lean)
    mg.beginPath();
    mg.moveTo(310, 450); mg.lineTo(205, 95); mg.lineTo(500, 320); mg.closePath();
    mg.moveTo(714, 450); mg.lineTo(819, 95); mg.lineTo(524, 320); mg.closePath();
    mg.fill();
    // head
    mg.beginPath();
    mg.ellipse(512, 620, 365, 350, 0, 0, Math.PI * 2);
    mg.fill();
    const mask = mg.getImageData(0, 0, size, size).data;

    // dots
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    g.clearRect(0, 0, size, size);
    let seed = 5;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const step = 9;
    for (let y = step / 2; y < size; y += step) {
      for (let x = step / 2; x < size; x += step) {
        const m = mask[(Math.floor(y) * size + Math.floor(x)) * 4];
        if (m < 128) continue;
        const rv = rand();
        if (rv < 0.10) continue;
        // brighter near the light band (y ~ 420), fading downward
        const b = Math.max(0.10, Math.min(1, 1.15 - Math.abs(y - 420) / 430));
        const r = b * 3.4 * (0.7 + 0.6 * rv);
        if (r < 0.5) continue;
        g.globalAlpha = 0.55 + 0.45 * b;
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
    }
    return new THREE.CanvasTexture(c);
  }

  // ---------- horizontal light band ----------
  function makeBandTexture(THREE, accentHex) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 512, 256);
    const a = accentHex;
    const v = g.createLinearGradient(0, 0, 0, 256);
    v.addColorStop(0.0, 'rgba(0,0,0,0)');
    v.addColorStop(0.32, hexA(a, 0.45));
    v.addColorStop(0.48, 'rgba(255,255,255,0.95)');
    v.addColorStop(0.55, 'rgba(255,255,255,0.9)');
    v.addColorStop(0.72, hexA(a, 0.4));
    v.addColorStop(1.0, 'rgba(0,0,0,0)');
    g.fillStyle = v;
    g.fillRect(0, 0, 512, 256);
    // horizontal fade
    g.globalCompositeOperation = 'destination-in';
    const h = g.createLinearGradient(0, 0, 512, 0);
    h.addColorStop(0, 'rgba(0,0,0,0)');
    h.addColorStop(0.25, 'rgba(0,0,0,1)');
    h.addColorStop(0.75, 'rgba(0,0,0,1)');
    h.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = h;
    g.fillRect(0, 0, 512, 256);
    return new THREE.CanvasTexture(c);
  }

  function hexA(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16),
      g = parseInt(hex.slice(3, 5), 16),
      b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  // ---------- halftone shader (screenshot 2/3 look) ----------
  function makeHalftoneMaterial(THREE, accentHex) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uAccent: { value: new THREE.Color(accentHex) },
        uLight: { value: new THREE.Vector3(-0.45, 0.75, 0.55).normalize() },
        uCell: { value: 7 * Math.min(window.devicePixelRatio || 1, 2) },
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
        uniform vec3 uLight;
        uniform float uCell;
        void main() {
          vec3 N = normalize(vN);
          float d1 = max(dot(N, normalize(uLight)), 0.0);
          float d2 = max(dot(N, normalize(vec3(0.55, -0.15, 0.8))), 0.0);
          float b = pow(d1, 1.5) * 1.05 + pow(d2, 2.0) * 0.18;
          b = clamp(b, 0.0, 1.0);
          vec2 f = fract(gl_FragCoord.xy / uCell) - 0.5;
          float r = b * 0.60;
          float m = 1.0 - smoothstep(r - 0.13, r, length(f));
          vec3 col = vec3(m);
          if (b > 0.93) col = vec3(1.0);
          // faint accent kiss in the mid-tones
          float band = smoothstep(0.40, 0.60, b) * (1.0 - smoothstep(0.60, 0.85, b));
          col = mix(col, col * (vec3(0.55) + uAccent), band * 0.35);
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
  }

  // ---------- init ----------
  function init(container) {
    const THREE = window.THREE;
    S.THREE = THREE;
    S.accent = '#46a7ff';

    S.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    S.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    S.renderer.setSize(window.innerWidth, window.innerHeight);
    S.renderer.setClearColor(0x000000, 1);
    container.appendChild(S.renderer.domElement);

    S.scene = new THREE.Scene();
    S.camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 60);
    S.camera.position.set(0, 0.12, 3.6);

    // lights — accent floods from top/back, faint cool fill from the front
    S.accentLight = new THREE.DirectionalLight(new THREE.Color(S.accent), 2.6);
    S.accentLight.position.set(0.2, 2.4, -1.2);
    S.scene.add(S.accentLight);
    S.fillLight = new THREE.DirectionalLight(0xbfd9ff, 0.22);
    S.fillLight.position.set(-0.8, 0.6, 2.0);
    S.scene.add(S.fillLight);
    S.scene.add(new THREE.AmbientLight(0x0a0d14, 1.0));

    // cat
    const built = window.CatModel.build(THREE, S.accent);
    S.cat = built.group;
    S.refs = built.refs;
    S.cat.position.y = -0.05;
    S.scene.add(S.cat);

    // halftone material (swapped onto face meshes in halftone mode)
    S.phongMat = S.refs.faceMeshes[0].material;
    S.halftoneMat = makeHalftoneMaterial(THREE, S.accent);

    // backdrop dotted silhouette
    S.backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(13, 13),
      new THREE.MeshBasicMaterial({
        map: makeBackdropTexture(THREE),
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      })
    );
    S.backdrop.position.set(0, 0.75, -4.4);
    S.scene.add(S.backdrop);

    // glow band
    S.band = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 2.6),
      new THREE.MeshBasicMaterial({
        map: makeBandTexture(THREE, S.accent),
        transparent: true,
        opacity: 1.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    S.band.position.set(0, 0.62, -2.3);
    S.scene.add(S.band);

    // pointer parallax
    S.mouse = { x: 0, y: 0 };
    window.addEventListener('pointermove', (e) => {
      S.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      S.mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
    });

    window.addEventListener('resize', () => {
      S.camera.aspect = window.innerWidth / window.innerHeight;
      S.camera.updateProjectionMatrix();
      S.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    S.tweaks = {
      renderMode: 'Wireframe',
      accent: '#46a7ff',
      followCursor: true,
      idleMotion: true,
      wireBrightness: 0.95,
      glowIntensity: 1.0,
      backdrop: true,
    };
    applyTweaks(S.tweaks);

    const clock = new THREE.Clock();
    (function loop() {
      requestAnimationFrame(loop);
      const t = clock.getElapsedTime();
      let ry = 0, rx = 0;
      if (S.tweaks.followCursor) {
        ry += S.mouse.x * 0.45;
        rx += S.mouse.y * 0.22;
      }
      if (S.tweaks.idleMotion) {
        ry += Math.sin(t * 0.35) * 0.07;
        rx += Math.sin(t * 0.23) * 0.03;
        S.cat.position.y = -0.05 + Math.sin(t * 0.6) * 0.02;
      }
      S.cat.rotation.y += (ry - S.cat.rotation.y) * 0.06;
      S.cat.rotation.x += (rx - S.cat.rotation.x) * 0.06;
      S.renderer.render(S.scene, S.camera);
    })();
  }

  // ---------- tweaks ----------
  function applyTweaks(t) {
    if (!S.renderer) { S.pending = t; return; }
    S.tweaks = Object.assign({}, S.tweaks, t);
    const THREE = S.THREE;
    const accent = S.tweaks.accent;
    const wireMode = S.tweaks.renderMode === 'Wireframe';

    // accent-dependent bits
    if (accent !== S.accent) {
      S.accent = accent;
      S.accentLight.color.set(accent);
      S.band.material.map = makeBandTexture(THREE, accent);
      S.band.material.map.needsUpdate = true;
      S.halftoneMat.uniforms.uAccent.value.set(accent);
      for (const g of S.refs.glowLines) g.material.color.set(accent);
      const tex = S.refs.makeEyePixelTexture(accent);
      for (const p of S.refs.eyePix) { p.material.map = tex; p.material.needsUpdate = true; }
    }

    // render mode
    for (const m of S.refs.faceMeshes) m.material = wireMode ? S.phongMat : S.halftoneMat;
    for (const w of S.refs.wireLines) {
      w.visible = wireMode;
      w.material.opacity = S.tweaks.wireBrightness;
    }
    for (const g of S.refs.glowLines) {
      g.visible = wireMode;
      g.material.opacity = 0.5 * S.tweaks.wireBrightness;
    }
    if (S.refs.noseEdge) S.refs.noseEdge.visible = wireMode;
    S.accentLight.intensity = wireMode ? 2.6 : 1.4;

    S.band.material.opacity = S.tweaks.glowIntensity * (wireMode ? 1.0 : 0.55);
    S.band.visible = S.tweaks.glowIntensity > 0.02;
    S.backdrop.visible = S.tweaks.backdrop;
  }

  function downloadGLB() {
    const exporter = new THREE.GLTFExporter();
    exporter.parse(
      S.cat,
      (result) => {
        const blob = new Blob([result], { type: 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'cat-face.glb';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      },
      (err) => console.error('GLB export error:', err),
      { binary: true }
    );
  }

  window.CatScene = { init, applyTweaks, downloadGLB };
})();
