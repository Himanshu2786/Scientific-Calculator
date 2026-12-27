'use strict';

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const PROD_FILES = [
  'index.html',
  'manifest.json',
  'sw.js',
  '_headers',
  'src/styles/style.css',
  'src/scripts/main.js',
  'src/scripts/solver.js',
  'vendor/math.min.js',
  'public/assets/icons/favicon.ico',
  'public/assets/icons/icon-192.png',
  'public/assets/icons/icon-512.png'
];

// Clean previous dist/
fs.rmSync(DIST_DIR, { recursive: true, force: true });
fs.mkdirSync(DIST_DIR, { recursive: true });

let totalBytes = 0;

for (const relPath of PROD_FILES) {
  const srcPath = path.join(ROOT_DIR, relPath);
  const destPath = path.join(DIST_DIR, relPath);

  if (!fs.existsSync(srcPath)) {
    console.error(`[ERROR] Missing required production file: ${relPath}`);
    process.exit(1);
  }

  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.copyFileSync(srcPath, destPath);
  totalBytes += fs.statSync(destPath).size;
}

console.log(`[Build] Production bundle created at: ${DIST_DIR}`);
console.log(`[Build] Copied ${PROD_FILES.length} production files (${(totalBytes / 1024).toFixed(1)} KB total).`);
console.log('[Build] Excluded dev/archive/docs files (tools/, *.bat, archive/, docs/, README.md).');
