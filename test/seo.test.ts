// Strict no-crawl and no-index posture for Hilltop Familia: no sitemap.xml, no schema.org JSON-LD, no /llms.txt
// <link> beacon, Posture A robots.txt (WhatsApp/social preview fetchers allowed, AI/SEO crawlers and internal paths
// disallowed), strict <meta name="robots"> on every HTML page, OpenGraph/Twitter card tags preserved for WhatsApp
// previews, and static first-paint text in <header id="to-first">.
import { test, expect, beforeAll, afterAll } from 'vitest';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { apps } from '../src/kit/core/apps.ts';
import { inlineScripts } from '../scripts/headers.ts';
import { checkSeo, firstHeader, ldBlocks, listed, writePages, type Listed } from '../scripts/seo.ts';
import { CARD_TAGS, ROBOTS_TAG, tagCount } from '../tinier/cards.ts';

const SITE = 'https://office.example.org/';
const root = join(import.meta.dirname, '..');
let list: Listed[] = [];
let dist = '';

/** A build's shell, public HTML pages, and robots.txt as the bundler leaves them, for `site`; then writePages runs. */
function build(site: string) {
  if (dist) rmSync(dist, { recursive: true, force: true });
  dist = mkdtempSync(join(tmpdir(), 'tlo-seo-'));
  writeFileSync(join(dist, 'index.html'), readFileSync(join(root, 'index.html'), 'utf8').replaceAll('%VITE_SITE_URL%', site));
  cpSync(join(root, 'public/robots.txt'), join(dist, 'robots.txt'));
  cpSync(join(root, 'public/network.html'), join(dist, 'network.html'));
  cpSync(join(root, 'public/studio'), join(dist, 'studio'), { recursive: true });
  cpSync(join(root, 'public/npmc'), join(dist, 'npmc'), { recursive: true });
  mkdirSync(join(dist, 'assets'));
  writePages(dist, { site, apps: list });
}
const read = (p: string) => readFileSync(join(dist, p), 'utf8');

beforeAll(async () => {
  list = await listed(apps());
});
afterAll(() => rmSync(dist, { recursive: true, force: true }));

test('the theme script is in every shell page, byte for byte the shell’s, and is no file of its own', () => {
  build(SITE);
  const [theme, ...more] = inlineScripts(readFileSync(join(root, 'index.html'), 'utf8'));
  expect(more).toEqual([]);
  expect(theme).toContain("localStorage.getItem('to-theme')");
  for (const p of ['index.html', ...apps().map((a) => `${a.id}/index.html`), 'embed/index.html']) {
    expect(inlineScripts(read(p)), p).toEqual([theme]);
    expect(read(p), p).not.toMatch(/theme\.js|assets\/theme-/);
  }
  expect(existsSync(join(dist, 'theme.js'))).toBe(false);
  expect(readdirSync(join(dist, 'assets'))).toEqual([]);
});

test('no sitemap.xml is written, and robots.txt enforces Posture A: WhatsApp/social preview fetchers allowed, AI crawlers and internal paths disallowed', () => {
  build(SITE);
  expect(existsSync(join(dist, 'sitemap.xml'))).toBe(false);
  const robots = read('robots.txt');
  expect(robots).not.toMatch(/^Sitemap:/im);
  for (const agent of ['WhatsApp', 'facebookexternalhit', 'Facebot', 'Twitterbot']) expect(robots).toMatch(new RegExp(`^User-agent: ${agent}$`, 'm'));
  for (const agent of ['GPTBot', 'ChatGPT-User', 'OAI-SearchBot', 'ClaudeBot', 'CCBot', 'Google-Extended', 'Bytespider', 'PerplexityBot', 'AhrefsBot', 'SemrushBot'])
    expect(robots).toMatch(new RegExp(`^User-agent: ${agent}$`, 'm'));
  for (const path of ['/studio/', '/npmc/', '/api/', '/llms.txt', '/llms-full.txt', '/llms/', '/.well-known/', '/examples/'])
    expect(robots).toMatch(new RegExp(`^Disallow: ${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'm'));
  expect(checkSeo(dist, list)).toEqual([]);
});

test('every HTML page carries strict meta noindex directives, zero JSON-LD blocks, and no /llms.txt <link> beacon', () => {
  build(SITE);
  const allHtml = ['index.html', 'embed/index.html', 'network.html', 'studio/index.html', 'npmc/index.html', 'npmc/mvp.html', 'npmc/resources.html', ...apps().map((a) => `${a.id}/index.html`)];
  for (const p of allHtml) {
    const html = read(p);
    expect(html, p).toMatch(new RegExp(`<meta\\s+name="robots"\\s+content="${ROBOTS_TAG}"\\s*/?>`, 'i'));
    expect(ldBlocks(html), p).toEqual([]);
    expect(html, p).not.toMatch(/<link[^>]+href="\/llms\.txt"/i);
  }
});

test('the static HTML says what the rendered page shows before scripts run', () => {
  build(SITE);
  const home = firstHeader(read('index.html'));
  for (const a of apps()) expect(home).toContain(`<a href="${a.id}/">${a.name}</a>`);
  const write = firstHeader(read('write/index.html'));
  expect(write).toContain('<h1>Word Processor</h1>');
  expect(write).toContain(`<p>${apps()[0].blurb}</p>`);
  expect(write).toContain('<li>Cover letter</li>');
  for (const a of list) {
    const page = firstHeader(read(`${a.id}/index.html`));
    for (const name of a.templates) expect(page, `${a.id}: ${name}`).toContain(`<li>${name.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</li>`);
  }
  expect(read('write/index.html')).toMatch(/<header id="to-first">/);
  expect(write).toMatch(/<\/p><ul class="sr-only"><li>/);
  for (const first of [home, write]) expect(first.replaceAll(' class="sr-only"', ''), first).not.toMatch(/hidden|display:\s*none|class=|style=/);
  expect(home.match(/class="sr-only"/g)).toHaveLength(1);
  expect(write.match(/class="sr-only"/g)).toHaveLength(1);
});

test('what checkSeo catches: a stray sitemap.xml, a Sitemap line in robots.txt, JSON-LD, missing meta noindex, a /llms.txt link beacon, or missing template text', () => {
  build(SITE);
  writeFileSync(join(dist, 'sitemap.xml'), '<urlset/>');
  writeFileSync(join(dist, 'robots.txt'), read('robots.txt') + `Sitemap: ${SITE}sitemap.xml\n`);
  writeFileSync(join(dist, 'cal/index.html'), read('cal/index.html').replace('</head>', '<script type="application/ld+json">{"@type":"WebApplication"}</script></head>'));
  writeFileSync(join(dist, 'studio/index.html'), read('studio/index.html').replace(/<meta name="robots"[^>]*>/, ''));
  writeFileSync(join(dist, 'index.html'), read('index.html').replace('</head>', '<link rel="alternate" type="text/plain" href="/llms.txt" /></head>'));
  writeFileSync(join(dist, 'deck/index.html'), read('deck/index.html').replace('<li>Zine</li>', ''));
  expect(checkSeo(dist, list)).toEqual([
    'sitemap.xml must not exist',
    'robots.txt must not name a sitemap',
    'cal/index.html: carries JSON-LD structured data, expected none',
    'index.html: carries /llms.txt <link> beacon',
    `studio/index.html: missing <meta name="robots" content="${ROBOTS_TAG}">`,
    'deck/index.html: the first text does not name the template "Zine"',
  ]);
});

test('a build with no address for the site (no VITE_SITE_URL) fails checkSeo cleanly', () => {
  build('%VITE_SITE_URL%');
  expect(checkSeo(dist, list)).toEqual(['the build has no address for the site (VITE_SITE_URL): canonical and preview URLs are unfilled']);
  build('');
  expect(existsSync(join(dist, 'sitemap.xml'))).toBe(false);
  expect(checkSeo(dist, list)).toEqual(['the build has no address for the site (VITE_SITE_URL): canonical and preview URLs are unfilled']);
});

test('every page a link opens carries each tag a preview card replaces exactly once; an app page names its own card in them', () => {
  build(SITE);
  for (const p of ['index.html', ...apps().map((a) => `${a.id}/index.html`)]) for (const tag of CARD_TAGS) expect(tagCount(read(p), tag), `${p} ${tag}`).toBe(1);
  const sheet = read('sheet/index.html');
  expect(sheet).toContain('<meta name="twitter:title" content="Spreadsheet · Tiny Little Office" />');
  expect(checkSeo(dist, list)).toEqual([]);
  writeFileSync(join(dist, 'sheet/index.html'), sheet.replace('</head>', '<meta name="twitter:title" content="again" />\n</head>').replace(/<meta property="og:image:alt"[^>]*>/, ''));
  expect(checkSeo(dist, list)).toEqual(['sheet/index.html: the tag og:image:alt is there 0 times, not once', 'sheet/index.html: the tag twitter:title is there 2 times, not once']);
});

const built = join(root, 'dist');
const forSite = existsSync(join(built, 'index.html')) && /<link rel="canonical" href="https?:/.test(readFileSync(join(built, 'index.html'), 'utf8'));
test.skipIf(!forSite)('the build in dist/ satisfies strict no-crawl and no-index checks', () => {
  expect(checkSeo(built, list)).toEqual([]);
  for (const p of ['index.html', ...apps().map((a) => `${a.id}/index.html`)]) for (const tag of CARD_TAGS) expect(tagCount(readFileSync(join(built, p), 'utf8'), tag), `${p} ${tag}`).toBe(1);
});
