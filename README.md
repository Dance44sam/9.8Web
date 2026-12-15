# 9.8 Demo Web App

This is a browser port of the installed **9.8 Demo** renderer and demo content. The demo scope is forced on; the paid main game is not included or unlocked.

## Run locally

Requires Node.js 18 or newer. From this folder, run `npm run dev`, then open the local address it prints (normally `http://127.0.0.1:4173`). Saves use IndexedDB in the same browser profile.

## Build variants

- `npm run build` makes the full quality static site in `dist/`.
- `npm run build:lite` makes the optimized site in `dist-lite/`.
- `npm run preview` and `npm run preview:lite` serve those builds locally.

The lite build downsamples Qel'Nara's 2048px texture atlas to the supplied 1024px version (about 69 MB less on disk) and starts new browser profiles at the Low 3D graphics tier. Existing graphics preferences are preserved, and players can change the tier in Settings. It retains the full demo content and simulation.

## Chromebook graphics tiers

Open **Settings → Graphics → Tier** and choose **Chromebook** or **Potato**. Chromebook lowers the internal render scale, terrain budget, particles, clouds, and lighting effects. Potato lowers them further and limits background redraws. Both keep WebGL and the game simulation enabled; frame rate will still depend on the Chromebook model and browser.

## GitHub Pages

The included `.github/workflows/pages.yml` publishes the lite build whenever `main` receives a push. Put the **contents** of this folder at the root of a GitHub repository, then set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. The workflow uploads `dist-lite`; its paths are relative and work at the usual `https://<owner>.github.io/<repository>/` address.

The full build is about 575 MB; the lite Pages build is about 505 MB. GitHub Pages allows a published site up to 1 GB. GitHub Pages does not provide configurable cross-origin isolation headers; browser features requiring those headers may be unavailable there.

## Browser-specific limits

Fullscreen uses the browser Fullscreen API. Replay and rendezvous-log exports download through the browser. Steamworks, Discord presence, OS display selection, native CPU diagnostics, save-folder access, and multiplayer hosting are unavailable in a browser.
