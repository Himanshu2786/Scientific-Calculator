# Netlify Deployment Guide — Scientific Calculator 3.0

Target Live URL: **https://online-scientific-caculator.netlify.app/**

## 1. Architecture & Publish Directory
- **Stack**: Static HTML5, CSS3, Vanilla JS, and local `vendor/math.min.js` (no npm dependencies or bundler required).
- **Build Command**: `node tools/build-prod.js`
- **Production Publish Folder**: **`dist/`**
  - Contains **only** production runtime assets (`index.html`, `manifest.json`, `sw.js`, `_headers`, `src/`, `public/`, `vendor/`).
  - Excludes all development, documentation, and archive files (`tools/`, `*.bat`, `docs/`, `archive/`, `README.md`, `.git/`).

---

## 2. Option A: Manual Deployment (Drag & Drop to Existing Site)
Use this if your Netlify site is not connected to GitHub:

1. Generate/refresh the production `dist/` folder by running:
   ```bat
   node tools/build-prod.js
   ```
2. Log in to [Netlify](https://app.netlify.com/) and open your existing site (**`online-scientific-caculator`**).
3. Go to the **Deploys** tab.
4. Drag and drop the **`dist`** folder (located at `3.0\dist`) onto the **"Need to update your site? Drag and drop your site output folder here"** area.
5. Wait for the deploy status to change to **Published**. Your existing URL (`https://online-scientific-caculator.netlify.app/`) updates immediately.

---

## 3. Option B: Automatic Deployment via GitHub
If your Netlify site is connected to a GitHub repository:

1. Push your committed changes to your connected branch (e.g., `master` or `main`).
2. `netlify.toml` is already configured at the project root:
   ```toml
   [build]
     command = "node tools/build-prod.js"
     publish = "dist"
   ```
3. Netlify will automatically run `node tools/build-prod.js` and publish `dist/` to `https://online-scientific-caculator.netlify.app/`.

---

## 4. Verification Checklist After Deployment
1. **Live Update Check**:
   - Open `https://online-scientific-caculator.netlify.app/` in a browser (hard-refresh once if an older Service Worker was previously installed).
   - Verify the new compact utility toolbar (`MEM`, `PLOT`, `DEC`, Settings gear), collapsible **Advanced Functions** panel, and `.1.0` model badge appear.
2. **Asset & PWA Check**:
   - Open DevTools → **Network** tab: confirm `0` failed requests (`200 OK` for `src/styles/style.css`, `src/scripts/main.js`, `src/scripts/solver.js`, `vendor/math.min.js`, `manifest.json`, and icons).
   - Open DevTools → **Application → Service Workers**: confirm `sw.js` is active with cache **`ultron-calc-v6`**.
   - Toggle **Offline** in DevTools Network tab and reload: confirm the calculator loads and calculates (`sin(30) = 0.5`).
3. **Functional & Mobile Check**:
   - Test `SHIFT` + `sin` (`sin⁻¹`), `ALPHA` variables, `PLOT`, `SOLVE`, `MATRIX`, and `DEC`.
   - Test on your Android phone in Chrome to confirm responsive layout and PWA "Install app" prompt.
