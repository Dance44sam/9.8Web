/* Browser replacements for the Electron preload APIs used by the demo renderer. */
(function () {
  const win = window;
  const download = (name, data, type) => {
    const blob = data instanceof Blob ? data : new Blob([data], { type: type || 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = String(name || '9.8-export').replace(/[\\/:*?"<>|]/g, '_');
    a.hidden = true;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return { ok: true, filename: a.download };
  };
  win.NativeWindowAPI = {
    isFullscreen: () => Boolean(document.fullscreenElement),
    fullscreenRoute: () => 'html',
    async setFullscreen(enabled) {
      try {
        if (enabled && !document.fullscreenElement) await document.documentElement.requestFullscreen();
        else if (!enabled && document.fullscreenElement) await document.exitFullscreen();
        return { ok: true, fullscreen: Boolean(document.fullscreenElement) };
      } catch (error) { return { ok: false, error: String(error && error.message || error) }; }
    }
  };
  win.NativeReplayExportAPI = { available: true, write: async (name, bytes) => download(name, bytes), dir: async () => ({ ok: true, path: 'browser downloads' }), reveal: async () => ({ ok: false, reason: 'browser-managed-downloads' }) };
  win.NativeRendezvousLogAPI = { available: true, write: async (name, content) => download(name, String(content || ''), 'text/plain;charset=utf-8') };
  win.NativeAppInfoAPI = { distribution: 'demo-web', appVersion: '0.6.47', telemetryContext: async () => ({ platform: 'web', distribution: 'demo-web' }) };
  const consentKey = '9.8-web-telemetry-consent-v1';
  const readConsent = () => {
    try { return JSON.parse(localStorage.getItem(consentKey) || 'null') || { completed: false, telemetryEnabled: false, consentVersion: 1 }; }
    catch { return { completed: false, telemetryEnabled: false, consentVersion: 1 }; }
  };
  const storeConsent = enabled => {
    const state = { completed: true, telemetryEnabled: enabled === true, consentVersion: 1, updatedAt: new Date().toISOString() };
    try { localStorage.setItem(consentKey, JSON.stringify(state)); } catch {}
    return state;
  };
  win.NativeTelemetryAPI = {
    mainOwned: true,
    state: async () => ({ ok: true, state: readConsent() }),
    choose: async enabled => ({ ok: true, state: storeConsent(enabled) }),
    setConsent: async enabled => { storeConsent(enabled); return { ok: true }; },
    environment: async () => ({ ok: true }),
    crashMarkers: async () => ({ ok: true, markers: [] }), acknowledgeCrashMarkers: async () => ({ ok: true }),
    abnormalExitOutbox: async () => ({ ok: true, items: [] }), acknowledgeAbnormalExitOutbox: async () => ({ ok: true })
  };
  win.NativeDiagnosticsAPI = {
    record: async () => ({ ok: true }), checkpoint: () => undefined, reportFirstFrame: () => undefined,
    path: async () => null, animationContext: async () => null, recordAnimationStall: async () => ({ ok: true }),
    recoverLoadingStall: async () => ({ ok: true }), recordReplayStall: async () => ({ ok: true })
  };
  win.NativeGpuVerdictAPI = { reset: async () => ({ ok: true }) };
  win.NativeSafeBootAPI = { reset: async () => ({ ok: true }), resetAll: async () => ({ ok: true }) };
  win.NativePerfAPI = {
    available: false, cpuSample: async () => null,
    displayInfo: async () => ({ width: screen.width, height: screen.height, pixelRatio: devicePixelRatio }),
    processSamplerStart: async () => ({ ok: false, reason: 'unavailable-in-browser' }),
    processSamplerFinish: async () => ({ ok: false, reason: 'unavailable-in-browser' })
  };
  win.ExternalLinkAPI = {
    open(value) {
      try {
        const url = new URL(String(value), location.href);
        if (url.protocol !== 'https:' && url.protocol !== 'http:') return { ok: false, reason: 'unsupported-url' };
        window.open(url.href, '_blank', 'noopener,noreferrer');
        return { ok: true };
      } catch { return { ok: false, reason: 'invalid-url' }; }
    }
  };
})();
