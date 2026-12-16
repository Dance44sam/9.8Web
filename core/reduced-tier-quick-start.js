/* On reduced graphics tiers, don't keep a new game behind the first expensive
   planetary surface render. The renderer continues warming in the background. */
(() => {
  'use strict';

  const REDUCED_TIER_SURFACE_WAIT_MS = 8000;
  const MOBILE_SURFACE_WAIT_MS = 12000;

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

  function isMobileDevice() {
    try {
      return (navigator.maxTouchPoints || 0) > 0 ||
        !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    } catch (_) {
      return false;
    }
  }

  window.setInterval(() => {
    const warmup = window.__warmup;
    if (!warmup || !warmup.active || warmup.destination !== 'base' || warmup.fromSaveLoad ||
        warmup.deferredMaterialize || warmup.requiresCanonicalPublication || warmup.fadingOut ||
        warmup.recoveryHold || warmup._quickStartSurfaceFallback) return;

    const reducedTier = isReducedTier();
    const mobile = isMobileDevice();
    if (!reducedTier && !mobile) return;
    const bodyName = warmup.deferredReveal && warmup.deferredReveal.bodyName || warmup.primaryBodyName || "Qel'Nara";
    if (String(bodyName).toLowerCase().replace(/[^a-z0-9]/g, '') !== 'qelnara') return;

    const waitStartedAt = Number(warmup.primaryBodyWaitStartedAt) || Number(warmup.startTime);
    const waitLimit = reducedTier ? REDUCED_TIER_SURFACE_WAIT_MS : MOBILE_SURFACE_WAIT_MS;
    if (!waitStartedAt || performance.now() - waitStartedAt < waitLimit) return;

    warmup.requiresPrimaryBody = false;
    warmup.primaryBodyName = null;
    warmup.deferredReveal = null;
    warmup._primaryBodyPending = false;
    warmup._quickStartSurfaceFallback = true;

    try {
      if (typeof window.__bootMark === 'function') {
        window.__bootMark('warmup:reduced-tier-surface-fallback', {
          bodyName,
          waitedMs: Math.round(performance.now() - waitStartedAt),
          tier: window.GraphicsTier && window.GraphicsTier.get(),
          mobile
        });
      }
      console.info('[QuickStart] Continuing while the first planetary surface render finishes.');
    } catch (_) {}
  }, 250);
})();
