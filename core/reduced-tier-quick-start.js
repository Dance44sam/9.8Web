/* On reduced graphics tiers, don't keep a new game behind the first expensive
   planetary surface render. The renderer continues warming in the background. */
(() => {
  'use strict';

  const MAX_PRIMARY_SURFACE_WAIT_MS = 8000;

  function isReducedTier() {
    try {
      const tier = window.GraphicsTier && window.GraphicsTier.get();
      return typeof window.isReducedGraphicsTier === 'function'
        ? window.isReducedGraphicsTier(tier)
        : ['low', 'low3d', 'chromebook', 'potato'].includes(String(tier || '').toLowerCase());
    } catch (_) {
      return false;
    }
  }

  window.setInterval(() => {
    const warmup = window.__warmup;
    if (!warmup || !warmup.active || warmup.destination !== 'base' || warmup.fromSaveLoad ||
        warmup.deferredReveal || warmup.deferredMaterialize || warmup.requiresCanonicalPublication ||
        warmup.fadingOut || warmup.recoveryHold || warmup._quickStartSurfaceFallback || !isReducedTier()) return;

    const waitStartedAt = Number(warmup.primaryBodyWaitStartedAt) || Number(warmup.startTime);
    if (!waitStartedAt || performance.now() - waitStartedAt < MAX_PRIMARY_SURFACE_WAIT_MS) return;

    const bodyName = warmup.primaryBodyName || 'Qel’Nara';
    warmup.requiresPrimaryBody = false;
    warmup.primaryBodyName = null;
    warmup._primaryBodyPending = false;
    warmup._quickStartSurfaceFallback = true;

    try {
      if (typeof window.__bootMark === 'function') {
        window.__bootMark('warmup:reduced-tier-surface-fallback', {
          bodyName,
          waitedMs: Math.round(performance.now() - waitStartedAt),
          tier: window.GraphicsTier && window.GraphicsTier.get()
        });
      }
      console.info('[QuickStart] Continuing while the first planetary surface render finishes.');
    } catch (_) {}
  }, 250);
})();
