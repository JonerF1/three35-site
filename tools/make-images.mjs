/**
 * Generates public/og-image.png (1200 × 630 sharing image) and public/apple-touch-icon.png (180 × 180)
 * from the kit's logo SVGs, rendered with the real brand fonts.
 * Run with: npm run images
 * Fonts are fetched from Google Fonts (the same files the site uses) into a temp folder.
 */
import { Resvg } from '@resvg/resvg-js';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = new URL('..', import.meta.url);
const pub = (p) => new URL(`public/${p}`, root);

// Brand colours (from tokens.css).
const INK = '#121316', PAPER = '#F5F3EF', SIGNAL = '#FF5A1F', SLATE_LIGHT = '#A3A6AD';

async function fonts() {
  const dir = join(tmpdir(), 'three35-fonts');
  mkdirSync(dir, { recursive: true });
  const css = await (await fetch('https://fonts.googleapis.com/css2?family=Inter:wght@500;600&family=Space+Grotesk:wght@700', {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; three35-site image build)' },
  })).text();
  const urls = [...css.matchAll(/url\((https:[^)]+\.ttf)\)/g)].map((m) => m[1]);
  if (!urls.length) throw new Error('Google Fonts did not return TTF files');
  const files = [];
  for (const [i, url] of urls.entries()) {
    const file = join(dir, `font-${i}.ttf`);
    if (!existsSync(file)) writeFileSync(file, Buffer.from(await (await fetch(url)).arrayBuffer()));
    files.push(file);
  }
  return files;
}

function render(svg, fontFiles, width) {
  const png = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'Inter' },
  }).render().asPng();
  return png;
}

const fontFiles = await fonts();

// Sharing image: Ink background, the paper wordmark centred, the tagline underneath.
const wordmark = readFileSync(pub('logos/wordmark-paper.svg'), 'utf8')
  .replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>.*?<\/title>/, '');
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${INK}"/>
  <g transform="translate(240 92) scale(2)">${wordmark}</g>
  <text x="600" y="470" text-anchor="middle" font-family="Inter" font-weight="500" font-size="30" fill="${SLATE_LIGHT}">Web design<tspan fill="${SIGNAL}" dx="12">·</tspan><tspan dx="12">Marketing</tspan><tspan fill="${SIGNAL}" dx="12">·</tspan><tspan dx="12">Consulting</tspan></text>
</svg>`;
writeFileSync(pub('og-image.png'), render(og, fontFiles, 1200));

// Apple touch icon: the brand icon, full-bleed (iOS rounds the corners itself).
const icon = readFileSync(pub('logos/icon.svg'), 'utf8').replace(/rx="28"/, 'rx="0"');
writeFileSync(pub('apple-touch-icon.png'), render(icon, fontFiles, 180));

console.log('Wrote public/og-image.png and public/apple-touch-icon.png');
