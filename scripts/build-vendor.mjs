import * as esbuild from 'esbuild';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const entrySource = `
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import { Peer } from 'peerjs';

export { Peer };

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

export function decodeQrFromImageData(imageData) {
  if (!imageData || !imageData.data) return null;
  const result = jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts: 'attemptBoth'
  });
  return result ? result.data : null;
}
`;

await esbuild.build({
  stdin: {
    contents: entrySource,
    resolveDir: rootDir,
    loader: 'js'
  },
  bundle: true,
  format: 'esm',
  minify: true,
  platform: 'browser',
  target: ['es2020'],
  outfile: path.join(rootDir, 'public/vendor/qr-lib.js')
});

console.log('Built public/vendor/qr-lib.js (QRCode + jsQR + PeerJS) successfully.');
