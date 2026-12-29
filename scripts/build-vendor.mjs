import * as esbuild from 'esbuild';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const vendorDir = path.join(rootDir, 'public/vendor');

await fs.mkdir(vendorDir, { recursive: true });

const bundles = [
  {
    name: 'qrcode.js',
    entrySource: `
import QRCode from 'qrcode';

export function renderQrToCanvas(canvas, text, options = {}) {
  return QRCode.toCanvas(canvas, text, {
    errorCorrectionLevel: options.errorCorrectionLevel || 'L',
    margin: options.margin ?? 2,
    width: options.width || 280,
    color: {
      dark: options.dark || '#16111A',
      light: options.light || '#FAF3E0'
    }
  });
}

export function renderQrToSvgString(text, options = {}) {
  return QRCode.toString(text, {
    type: 'svg',
    errorCorrectionLevel: options.errorCorrectionLevel || 'L',
    margin: options.margin ?? 2,
    color: {
      dark: options.dark || '#16111A',
      light: options.light || '#FAF3E0'
    }
  });
}
`
  },
  {
    name: 'jsqr.js',
    entrySource: `
import jsQR from 'jsqr';

export function decodeQrFromImageData(imageData) {
  if (!imageData || !imageData.data) return null;
  const result = jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts: 'attemptBoth'
  });
  return result ? result.data : null;
}
`
  },
  {
    name: 'peerjs.js',
    entrySource: `
import { Peer } from 'peerjs';

export { Peer };
`
  }
];

for (const bundle of bundles) {
  const outfile = path.join(vendorDir, bundle.name);
  await esbuild.build({
    stdin: {
      contents: bundle.entrySource,
      resolveDir: rootDir,
      loader: 'js'
    },
    bundle: true,
    format: 'esm',
    minify: true,
    platform: 'browser',
    target: ['es2020'],
    outfile
  });
  const stat = await fs.stat(outfile);
  console.log(`Built public/vendor/${bundle.name} (${Math.round(stat.size / 1024)} KB)`);
}

// Remove obsolete monolithic bundle if still present
await fs.rm(path.join(vendorDir, 'qr-lib.js'), { force: true });
