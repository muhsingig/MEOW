// cat-tweaks.jsx — Tweaks panel wiring (panel only; the scene itself is vanilla JS)
const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "renderMode": "Wireframe",
  "accent": "#46a7ff",
  "followCursor": true,
  "idleMotion": true,
  "wireBrightness": 0.95,
  "glowIntensity": 1.0,
  "backdrop": true
}/*EDITMODE-END*/;

function CatTweaksApp() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);

  React.useEffect(() => {
    if (window.CatScene) window.CatScene.applyTweaks(t);
  }, [t]);

  return (
    <TweaksPanel>
      <TweakSection label="Render" />
      <TweakRadio
        label="Style"
        value={t.renderMode}
        options={['Wireframe', 'Halftone']}
        onChange={(v) => setTweak('renderMode', v)}
      />
      <TweakColor
        label="Accent"
        value={t.accent}
        options={['#46a7ff', '#39e6d0', '#8a7bff']}
        onChange={(v) => setTweak('accent', v)}
      />
      <TweakSlider
        label="Wire glow"
        value={t.wireBrightness}
        min={0.2}
        max={1}
        step={0.05}
        onChange={(v) => setTweak('wireBrightness', v)}
      />
      <TweakSlider
        label="Light band"
        value={t.glowIntensity}
        min={0}
        max={1.5}
        step={0.05}
        onChange={(v) => setTweak('glowIntensity', v)}
      />
      <TweakSection label="Motion" />
      <TweakToggle label="Follow cursor" value={t.followCursor} onChange={(v) => setTweak('followCursor', v)} />
      <TweakToggle label="Idle sway" value={t.idleMotion} onChange={(v) => setTweak('idleMotion', v)} />
      <TweakSection label="Scene" />
      <TweakToggle label="Backdrop dots" value={t.backdrop} onChange={(v) => setTweak('backdrop', v)} />
    </TweaksPanel>
  );
}

const tweaksRootEl = document.getElementById('tweaks-root');
ReactDOM.createRoot(tweaksRootEl).render(<CatTweaksApp></CatTweaksApp>);
