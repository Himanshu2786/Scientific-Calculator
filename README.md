# Scientific Calculator 3.0

An offline-first scientific calculator with scientific functions, memory, calculation history, Matrix Workspace (1x1 to 8x8), function plotting, equation solving, themes, and PWA offline support.

## Technology
- HTML5, CSS3, JavaScript
- Math.js 11.8.0
- Service Worker and Web App Manifest

## Run Locally
Run `.\start_calculator.bat` in PowerShell.

Alternatively:
`python -m http.server 8080`

Open http://127.0.0.1:8080/

## Production Build
Run `node tools/build-prod.js`. The production bundle is generated in `dist/`.

## Deployment
Netlify build command: `node tools/build-prod.js`
Publish directory: `dist`

Existing website: https://online-scientific-caculator.netlify.app/

## Documentation
See `docs/Features.pdf` for the feature document.

## License
MIT License. See `LICENSE`.
