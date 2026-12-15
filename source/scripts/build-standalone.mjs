#!/usr/bin/env node
/**
 * Builds a single, fully self-contained index.html:
 * JavaScript, CSS, fonts and favicon are inlined as data URLs, so the file
 * runs offline straight from the file system (double-click) or any web server.
 *
 * Output: standalone-dist/index.html
 */
import { build } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'standalone-dist');

await build({
  root,
  configFile: false,
  base: './',
  logLevel: 'warn',
  plugins: [viteSingleFile({ removeViteModuleLoader: true })],
  build: {
    outDir,
    emptyOutDir: true,
    target: 'es2020',
    chunkSizeWarningLimit: 100000,
  },
});

const htmlPath = path.join(outDir, 'index.html');
if (!existsSync(htmlPath)) throw new Error('standalone build did not produce index.html');

let html = readFileSync(htmlPath, 'utf8');

// Inline the favicon as well, so the page has zero external file references.
const faviconPath = path.join(root, 'public', 'favicon.svg');
if (existsSync(faviconPath)) {
  const favicon = readFileSync(faviconPath).toString('base64');
  html = html.replace(
    /<link\s+rel="icon"[^>]*>/i,
    `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,${favicon}" />`,
  );
}

// Safety check: a truly standalone file must not load local assets or modules.
const externalRefs = [...html.matchAll(/(?:src|href)="(\.\/)?(?!data:|#|https?:|mailto:)([^"]+)"/g)];
if (externalRefs.length > 0) {
  throw new Error(
    `Standalone index.html still references external files: ${externalRefs.map((m) => m[2]).join(', ')}`,
  );
}

writeFileSync(htmlPath, html, 'utf8');
const sizeKb = (Buffer.byteLength(html) / 1024).toFixed(0);
console.log(`✓ standalone-dist/index.html готов — ${sizeKb} КБ, всё встроено (JS, CSS, шрифты, favicon).`);
