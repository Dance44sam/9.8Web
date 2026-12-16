(() => {
  'use strict';

  const touchCapable = () => (navigator.maxTouchPoints || 0) > 0 ||
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const preferenceKey = '9.8-mobile-controls-enabled';
  const defaultEnabled = touchCapable();
  let enabled = defaultEnabled;
  try {
    const saved = localStorage.getItem(preferenceKey);
    if (saved === 'true' || saved === 'false') enabled = saved === 'true';
  } catch (_) {}

  const style = document.createElement('style');
  style.textContent = `
    #mobile-controls { position:fixed; inset:0; z-index:9998; pointer-events:none; font-family:system-ui,"Segoe UI",sans-serif; }
    #mobile-controls[hidden], #mobile-controls[hidden] * { display:none !important; }
    #mobile-controls-toggle { position:fixed; top:max(10px,env(safe-area-inset-top)); right:max(10px,env(safe-area-inset-right)); z-index:9999; pointer-events:auto; border:1px solid #ffffff44; border-radius:999px; padding:8px 12px; color:#f4f3f0; background:#17191cdd; font-size:12px; font-weight:650; touch-action:none; }
    #mobile-controls-pad { position:absolute; inset:auto 0 max(12px,env(safe-area-inset-bottom)); display:flex; align-items:flex-end; justify-content:space-between; gap:12px; padding:0 max(12px,env(safe-area-inset-right)) 0 max(12px,env(safe-area-inset-left)); }
    .mc-group { display:grid; gap:8px; pointer-events:auto; }
    .mc-flight { grid-template-columns:repeat(3,minmax(54px,68px)); grid-template-rows:58px 54px; }
    .mc-flight [data-key="a"] { grid-column:1; grid-row:1; }
    .mc-flight [data-key="w"] { grid-column:2; grid-row:1; }
    .mc-flight [data-key="d"] { grid-column:3; grid-row:1; }
    .mc-flight [data-key="x"] { grid-column:2; grid-row:2; }
    .mc-actions { grid-template-columns:repeat(2,minmax(54px,68px)); grid-template-rows:repeat(2,54px); }
    .mc-button { display:grid; place-items:center; min-width:54px; min-height:54px; border:1px solid #ffffff55; border-radius:16px; color:#f4f3f0; background:rgba(22,25,30,.76); box-shadow:0 3px 12px #0005; font-size:12px; font-weight:700; line-height:1.05; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; touch-action:none; }
    .mc-button strong { font-size:19px; line-height:1; }
    .mc-button[data-held="true"] { background:rgba(176,74,17,.92); border-color:#f0a36d; transform:scale(.96); }
    @media (orientation:portrait) { .mc-flight { grid-template-columns:repeat(3,minmax(48px,60px)); } .mc-actions { grid-template-columns:repeat(2,minmax(48px,60px)); } .mc-button { min-width:48px; min-height:48px; border-radius:14px; } }
  `;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.id = 'mobile-controls';
  root.hidden = true;
  root.innerHTML = `
    <button id="mobile-controls-toggle" type="button" aria-pressed="false">Controls: Off</button>
    <div id="mobile-controls-pad" aria-label="Touch flight controls">
      <div class="mc-group mc-flight">
        <button class="mc-button" type="button" data-key="a" aria-label="Turn left"><strong>↶</strong></button>
        <button class="mc-button" type="button" data-key="w" aria-label="Thrust"><strong>▲</strong><span>THRUST</span></button>
        <button class="mc-button" type="button" data-key="d" aria-label="Turn right"><strong>↷</strong></button>
        <button class="mc-button" type="button" data-key="x" aria-label="Cut thrust">CUT</button>
      </div>
      <div class="mc-group mc-actions">
        <button class="mc-button" type="button" data-key="r" aria-label="Flight controls">FLIGHT</button>
        <button class="mc-button" type="button" data-key="m" aria-label="Missions">MISSIONS</button>
        <button class="mc-button" type="button" data-key="Escape" aria-label="Pause">PAUSE</button>
      </div>
    </div>`;
  document.body.appendChild(root);

  const toggle = root.querySelector('#mobile-controls-toggle');
  const heldPointers = new Map();
  const heldKeys = new Map();

  function applyEnabled() {
    root.hidden = !touchCapable();
    root.dataset.enabled = String(enabled);
    const visible = isGameplayVisible();
    toggle.hidden = !visible;
    root.querySelector('#mobile-controls-pad').hidden = !enabled || !visible;
    toggle.textContent = `Controls: ${enabled ? 'On' : 'Off'}`;
    toggle.setAttribute('aria-pressed', String(enabled));
  }

  function isGameplayVisible() {
    if (window.__startScreenActive || window.__pauseMenuActive || window.__tutorialScreenActive ||
        window.shopOpen || window.missionMenuOpen || window.flightControlOpen) return false;
    try {
      const state = window.GameState && window.GameState.getCurrent && window.GameState.getCurrent();
      return state === (window.GameState && window.GameState.GAMEPLAY || 'gameplay');
    } catch (_) { return false; }
  }

  function releaseAll() {
    for (const key of heldKeys.keys()) window.keys && window.keys.delete(key);
    heldKeys.clear();
    heldPointers.clear();
    root.querySelectorAll('.mc-button[data-held="true"]').forEach((button) => button.dataset.held = 'false');
  }

  function press(button, pointerId) {
    const key = button.dataset.key;
    if (!key || !window.keys) return;
    if (!heldPointers.has(pointerId)) heldPointers.set(pointerId, { key, button });
    let pointers = heldKeys.get(key);
    if (!pointers) heldKeys.set(key, pointers = new Set());
    pointers.add(pointerId);
    window.keys.add(key);
    button.dataset.held = 'true';
  }

  function release(pointerId) {
    const held = heldPointers.get(pointerId);
    if (!held) return;
    heldPointers.delete(pointerId);
    const pointers = heldKeys.get(held.key);
    if (pointers) {
      pointers.delete(pointerId);
      if (!pointers.size) {
        heldKeys.delete(held.key);
        window.keys && window.keys.delete(held.key);
      }
    }
    held.button.dataset.held = 'false';
  }

  toggle.addEventListener('click', () => {
    enabled = !enabled;
    releaseAll();
    try { localStorage.setItem(preferenceKey, String(enabled)); } catch (_) {}
    applyEnabled();
  });

  root.querySelectorAll('.mc-button').forEach((button) => {
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      press(button, event.pointerId);
      try { button.setPointerCapture(event.pointerId); } catch (_) {}
    });
    button.addEventListener('pointerup', (event) => { event.preventDefault(); release(event.pointerId); });
    button.addEventListener('pointercancel', (event) => release(event.pointerId));
    button.addEventListener('lostpointercapture', (event) => release(event.pointerId));
    button.addEventListener('contextmenu', (event) => event.preventDefault());
  });

  window.addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });
  window.setInterval(applyEnabled, 250);
  applyEnabled();
})();
