(() => {
  'use strict';

  const overlay = document.getElementById('startup-loading');
  const track = document.getElementById('startup-loading-track');
  const fill = document.getElementById('startup-loading-fill');
  const label = document.getElementById('startup-loading-label');
  const percent = document.getElementById('startup-loading-percent');
  if (!overlay || !track || !fill || !label || !percent) return;

  const tracked = new Map();
  let documentLoaded = document.readyState === 'complete';
  let startedAt = performance.now();
  let lastActiveAt = 0;
  let progress = 0;
  let finished = false;

  function isResource(element) {
    return element && element.nodeType === 1 && element.matches(
      'script[src], link[rel="stylesheet"][href], img[src], audio[src], video[src], source[src]'
    );
  }

  function scan(node) {
    if (!node || node.nodeType !== 1) return;
    if (isResource(node)) tracked.set(node, tracked.get(node) || false);
    node.querySelectorAll?.('script[src], link[rel="stylesheet"][href], img[src], audio[src], video[src], source[src]')
      .forEach((element) => tracked.set(element, tracked.get(element) || false));
  }

  function complete(element) {
    if (!isResource(element) || tracked.get(element) === true) return;
    tracked.set(element, true);
  }

  function resourceIsAlreadyLoaded(element) {
    if (element.tagName === 'SCRIPT') return element.readyState === 'complete';
    if (element.tagName === 'LINK') return !!element.sheet;
    if ('complete' in element) return element.complete;
    return false;
  }

  scan(document.documentElement);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      record.addedNodes.forEach(scan);
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  document.addEventListener('load', (event) => complete(event.target), true);
  document.addEventListener('error', (event) => complete(event.target), true);
  window.addEventListener('load', () => { documentLoaded = true; }, { once: true });

  function update() {
    if (finished) return;

    let total = 0;
    let done = 0;
    for (const [element, loaded] of tracked) {
      total += 1;
      const isDone = loaded || resourceIsAlreadyLoaded(element);
      if (isDone) {
        done += 1;
        tracked.set(element, true);
      }
    }

    const elapsed = performance.now() - startedAt;
    const fileProgress = total ? 8 + (done / total) * 78 : 8;
    // The browser doesn't expose reliable byte totals for every game asset.
    // Ease forward while requests and game startup work, then finish at ready.
    const startupProgress = Math.min(88, 8 + elapsed / 1800);
    progress = Math.max(progress, Math.min(90, Math.max(fileProgress, startupProgress)));

    const warmupActive = !!(window.__warmup && window.__warmup.active);
    if (warmupActive) lastActiveAt = performance.now();

    if (documentLoaded) {
      label.textContent = warmupActive ? 'Starting graphics' : 'Starting game';
      if (!warmupActive && performance.now() - Math.max(startedAt, lastActiveAt) >= 1200) {
        finished = true;
        progress = 100;
        observer.disconnect();
        label.textContent = 'Ready';
        window.setTimeout(() => overlay.classList.add('is-ready'), 180);
      }
    }

    const shown = Math.round(progress);
    fill.style.width = `${shown}%`;
    track.setAttribute('aria-valuenow', String(shown));
    percent.textContent = `${shown}%`;
    if (!finished) window.requestAnimationFrame(update);
  }

  window.requestAnimationFrame(update);
})();
