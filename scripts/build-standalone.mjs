import * as esbuild from 'esbuild';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');
const distDir = path.join(rootDir, 'dist');

await fs.mkdir(distDir, { recursive: true });

// Bundle all client JS + offline QR libraries into a single minified IIFE
const bundled = await esbuild.build({
  entryPoints: [path.join(publicDir, 'js/app.js')],
  bundle: true,
  minify: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2020'],
  write: false
});

const jsCode = bundled.outputFiles[0].text;
const cssCode = await fs.readFile(path.join(publicDir, 'styles.css'), 'utf8');
const htmlSrc = await fs.readFile(path.join(publicDir, 'index.html'), 'utf8');
const iconSvg = await fs.readFile(path.join(publicDir, 'icons/icon.svg'), 'utf8');
const iconDataUri = `data:image/svg+xml;base64,${Buffer.from(iconSvg).toString('base64')}`;

const standaloneHtml = htmlSrc
  .replace('<link rel="manifest" href="./manifest.json">', '')
  .replace('<link rel="icon" type="image/svg+xml" href="./icons/icon.svg">', `<link rel="icon" type="image/svg+xml" href="${iconDataUri}">`)
  .replace(/<link rel="stylesheet" href="\.\/styles\.css(?:\?[^"]*)?">/, `<style>\n${cssCode}\n</style>`)
  .replace(/<script type="module" src="\.\/js\/app\.js(?:\?[^"]*)?"><\/script>/, `<script>\n${jsCode}\n</script>`);

const outPath = path.join(distDir, 'la-colla.html');
await fs.writeFile(outPath, standaloneHtml, 'utf8');
const stat = await fs.stat(outPath);
console.log(`Built standalone offline bundle: ${outPath} (${Math.round(stat.size / 1024)} KB)`);
