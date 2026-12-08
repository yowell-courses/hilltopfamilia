/**
 * The site's pages as the build writes them (vite.config.ts, after the bundler), and the no-index / no-crawl posture
 * checked before a deploy (scripts/check-build.ts):
 *
 *   - dist/index.html: the Hilltop Familia mobile-friendly landing page using the /npmc/ Hilltop Views brand standards,
 *     with "A Hilltop Views product", "Hilltop Familia", the lead paragraph, "Welcome · Bienvenidos", and links to
 *     News Product Management Capstone (/npmc/) and Reporter Studio (/studio/);
 *   - a page per app, dist/<id>/index.html: the TinyLittleOffice shell with that app's name and line in its tags and
 *     its own canonical address, so a link shared on WhatsApp or a social network previews as that app;
 *     dist/embed/index.html, the shell at the one address another site may frame;
 *   - in each app page's <header id="to-first">, plain text the shell takes away as it starts (kit/core/shell.ts;
 *     scripts/first.ts) so the first paint matches the shell before any script runs;
 *   - strict no-index directives (`noindex, nofollow, noarchive, nosnippet, noimageindex`) in every HTML page's
 *     <meta name="robots">, no sitemap.xml, no schema.org JSON-LD, no /llms.txt <link rel="alternate"> beacon, and
 *     Posture A rules in robots.txt (WhatsApp/social preview fetchers allowed, AI/SEO scrapers and internal paths
 *     disallowed).
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, type Dirent } from 'node:fs';
import { relative, resolve } from 'node:path';
import type { AppDef } from '../src/kit/core/app.ts';
import { CARD_TAGS, ROBOTS_TAG, tagCount } from '../tinier/cards.ts';
import { appFirst, SITE_NAME, text, type Listed } from './first.ts';

export type { Listed };

/** The registry's apps as the pages name them, their templates asked for (the build runs under node, in English). */
export const listed = (apps: AppDef[]): Promise<Listed[]> => Promise.all(apps.map(async (a) => ({ id: a.id, name: a.name, blurb: a.blurb, templates: (await a.templates()).map((t) => t.name) })));

const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

/** The JSON-LD blocks of a page, parsed (a block that does not parse is null); every built page must carry none. */
export function ldBlocks(page: string): unknown[] {
  return [...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => {
    try {
      return JSON.parse(m[1]) as unknown;
    } catch {
      return null;
    }
  });
}
/** What a page's first text holds: its <header id="to-first">, or ''. */
export const firstHeader = (page: string) => /<header id="to-first">[\s\S]*?<\/header>/.exec(page)?.[0] ?? '';
const withHeader = (page: string, inner: string) => page.replace(/<header id="to-first">[\s\S]*?<\/header>/, `<header id="to-first">${inner}</header>`);

const ROBOTS_META = new RegExp(`<meta\\s+name="robots"\\s+content="${ROBOTS_TAG}"\\s*/?>`, 'i');
const PREVIEW_AGENTS = ['WhatsApp', 'facebookexternalhit', 'Facebot', 'Twitterbot'];
const BLOCKED_AGENTS = ['GPTBot', 'ChatGPT-User', 'OAI-SearchBot', 'ClaudeBot', 'CCBot', 'Google-Extended', 'Bytespider', 'PerplexityBot', 'AhrefsBot', 'SemrushBot'];
const DISALLOWED_PATHS = ['/studio/', '/npmc/', '/api/', '/llms.txt', '/llms-full.txt', '/llms/', '/.well-known/', '/examples/'];

const LANDING_TITLE = 'Hilltop Familia';
const LANDING_DESC = 'A Spanish-language campus and community news channel for the families of St. Edward’s University students.';

const LANDING_STYLE = `:root {
  --blue: #2a4479;
  --blue-hover: #1f3560;
  --blue-light: #606e8a;
  --red: #b95b51;
  --red-dark: #9a463d;
  --sand: #d5c6a7;
  --sand-soft: #f4efe3;
  --ink: #1f2937;
  --line: #d9dde6;
  --max: 68rem;
  --target-size: 24px;
}
@media (pointer: coarse) {
  :root { --target-size: 44px; }
}
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  color: var(--ink);
  background: #fff;
  line-height: 1.6;
  font-size: 1.0625rem;
  overflow-wrap: break-word;
}
main { flex: 1; }
h1, h2, h3 {
  font-family: Georgia, "Times New Roman", serif;
  color: var(--blue);
  line-height: 1.25;
  text-wrap: balance;
}
h1 { font-size: clamp(2rem, 1.25rem + 3.2vw, 3rem); margin: 0 0 .75rem; }
h2 { font-size: clamp(1.45rem, 1.1rem + 1.8vw, 2rem); margin: 0 0 1.25rem; }
h3 { font-size: 1.25rem; margin: 0 0 .45rem; }
p { margin: 0 0 1rem; text-wrap: pretty; }
a { color: var(--blue); }
a:focus-visible { outline: 3px solid var(--red); outline-offset: 2px; }
img { max-inline-size: 100%; block-size: auto; display: block; }
.wrap {
  max-width: var(--max);
  margin: 0 auto;
  padding-left: max(1.25rem, env(safe-area-inset-left, 0px));
  padding-right: max(1.25rem, env(safe-area-inset-right, 0px));
}
.skip { position: absolute; left: -999px; }
.skip:focus { left: 1rem; top: 1rem; background: #fff; padding: .5rem 1rem; z-index: 10; border-radius: 4px; }

.site-header {
  background: var(--blue);
  color: #fff;
  border-bottom: 4px solid var(--red);
  padding-top: env(safe-area-inset-top, 0px);
}
.site-header .wrap {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: .5rem 1.5rem;
  padding-top: .75rem;
  padding-bottom: .75rem;
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: .75rem;
  min-block-size: var(--target-size);
  color: #fff;
  text-decoration: none;
  font-family: Georgia, "Times New Roman", serif;
  font-weight: 700;
  font-size: 1.25rem;
}
.nav { display: flex; flex-wrap: wrap; gap: .35rem; }
.nav a {
  display: inline-flex;
  align-items: center;
  min-block-size: var(--target-size);
  color: #fff;
  text-decoration: none;
  padding: .45rem .85rem;
  border-radius: 4px;
  font-weight: 600;
  font-size: .95rem;
}
.nav a:hover { background: rgba(255, 255, 255, .15); }

.hero {
  background: linear-gradient(180deg, var(--sand-soft), #fff);
  padding: clamp(2.25rem, 1.5rem + 3vw, 3.5rem) 0 clamp(1.75rem, 1.25rem + 2vw, 2.5rem);
}
.eyebrow {
  text-transform: uppercase;
  letter-spacing: .08em;
  font-size: .8rem;
  font-weight: 700;
  color: var(--red-dark);
  margin: 0 0 .4rem;
}
.lead {
  font-size: clamp(1.1rem, 1rem + .6vw, 1.25rem);
  max-width: 46rem;
  margin-bottom: 0;
}

.welcome {
  padding: 1.5rem 0 clamp(2.75rem, 2rem + 3vw, 4rem);
}
.welcome-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: .4rem .75rem;
  padding-bottom: .75rem;
  border-bottom: 2px solid var(--sand);
  margin-bottom: 1.5rem;
}
.welcome-heading .sep {
  color: var(--red);
  font-weight: 400;
}
.welcome-heading span[lang="es"] {
  color: var(--red-dark);
  font-style: italic;
}
.grid {
  display: grid;
  gap: 1.15rem;
}
@media (min-width: 42rem) {
  .grid.two { grid-template-columns: repeat(2, 1fr); }
}
.dest-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 1rem;
  background: #fff;
  border: 1px solid var(--line);
  border-top: 4px solid var(--blue);
  border-radius: 6px;
  padding: 1.35rem 1.4rem;
  text-decoration: none;
  color: var(--ink);
  transition: border-color .15s ease, box-shadow .15s ease, transform .15s ease;
}
.dest-card.accent { border-top-color: var(--red); }
.dest-card:hover {
  border-color: var(--blue-light);
  box-shadow: 0 6px 18px rgba(42, 68, 121, .09);
  transform: translateY(-1px);
}
.dest-card .tag {
  font-size: .78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: .07em;
  color: var(--red-dark);
  margin: 0 0 .35rem;
}
.dest-card p:last-child { margin-bottom: 0; }
.dest-desc {
  color: #374151;
  font-size: 1rem;
  margin: 0;
}
.dest-cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: .45rem;
  align-self: flex-start;
  min-block-size: max(var(--target-size), 2.75rem);
  padding: .6rem 1.15rem;
  border-radius: 4px;
  background: var(--blue);
  color: #fff;
  font-weight: 600;
  font-size: .98rem;
  border: 2px solid var(--blue);
}
.dest-card.accent .dest-cta {
  background: #fff;
  color: var(--blue);
}
.dest-card:hover .dest-cta {
  background: var(--blue-hover);
  border-color: var(--blue-hover);
  color: #fff;
}
@media (max-width: 30rem) {
  .dest-cta { width: 100%; }
}

.site-footer {
  background: var(--blue);
  color: #fff;
  padding: 2rem 0 calc(2rem + env(safe-area-inset-bottom, 0px));
  font-size: .95rem;
}
.site-footer a { color: var(--sand); }
.site-footer p { margin: 0 0 .4rem; }
.site-footer p:last-child { margin-bottom: 0; }
.site-footer .wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 1.25rem 1.5rem;
  align-items: center;
}
.site-footer img {
  height: 4.5rem;
  width: auto;
  border-radius: 6px;
}`;

/** The Hilltop Familia homepage landing page (dist/index.html), matching the /npmc/ Hilltop Views brand standards. */
export function landingPage(site: string): string {
  const base = /^https?:\/\//.test(site) ? site : '';
  const npmcHref = `${base}npmc/`;
  const studioHref = `${base}studio/`;
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>${text(LANDING_TITLE)}</title>
    <meta name="description" content="${attr(LANDING_DESC)}" />
    <meta name="robots" content="${ROBOTS_TAG}" />
    <meta name="referrer" content="no-referrer" />
    <meta name="theme-color" content="#2a4479" />
    <link rel="canonical" href="${attr(site)}" />
    <link rel="icon" href="./favicon.svg" type="image/svg+xml" />
    <link rel="icon" href="./favicon-32.png" sizes="32x32" type="image/png" />
    <link rel="apple-touch-icon" href="./apple-touch-icon.png" />
    <link rel="manifest" href="./manifest.webmanifest" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${attr(LANDING_TITLE)}" />
    <meta property="og:title" content="${attr(LANDING_TITLE)}" />
    <meta property="og:description" content="${attr(LANDING_DESC)}" />
    <meta property="og:url" content="${attr(site)}" />
    <meta property="og:image" content="${attr(site)}og.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${attr(`${LANDING_TITLE}: ${LANDING_DESC}`)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${attr(LANDING_TITLE)}" />
    <meta name="twitter:description" content="${attr(LANDING_DESC)}" />
    <meta name="twitter:image" content="${attr(site)}og.png" />
    <style>
${LANDING_STYLE}
    </style>
  </head>
  <body>
    <a class="skip" href="#main">Skip to content</a>
    <header class="site-header">
      <div class="wrap">
        <a class="brand" href="./" aria-current="page"><span>Hilltop Familia</span></a>
        <nav class="nav" aria-label="Primary">
          <a href="${attr(npmcHref)}">Capstone</a>
          <a href="${attr(studioHref)}">Reporter Studio</a>
        </nav>
      </div>
    </header>

    <main id="main">
      <section class="hero">
        <div class="wrap">
          <p class="eyebrow">A Hilltop Views product</p>
          <h1>Hilltop Familia</h1>
          <p class="lead">A Spanish-language campus and community news channel for the families of St.&nbsp;Edward’s University students.</p>
        </div>
      </section>

      <section class="welcome" aria-labelledby="welcome-title">
        <div class="wrap">
          <h2 id="welcome-title" class="welcome-heading">
            <span>Welcome</span>
            <span class="sep" aria-hidden="true">·</span>
            <span lang="es">Bienvenidos</span>
          </h2>
          <div class="grid two">
            <a class="dest-card" href="${attr(npmcHref)}">
              <div>
                <p class="tag">News Product Alliance</p>
                <h3>News Product Management Capstone</h3>
                <p class="dest-desc">Product overview, problem statement, OKRs, Lean Canvas, MVP prototype, and resource requirements.</p>
              </div>
              <span class="dest-cta">Open Capstone <span aria-hidden="true">→</span></span>
            </a>

            <a class="dest-card accent" href="${attr(studioHref)}">
              <div>
                <p class="tag">Hilltop Views Newsroom</p>
                <h3>Reporter Studio</h3>
                <p class="dest-desc">Draft a 4-block, 60-second Spanish video script, teleprompter deck, and optional Family Resource Sheet.</p>
              </div>
              <span class="dest-cta">Open Reporter Studio <span aria-hidden="true">→</span></span>
            </a>
          </div>
        </div>
      </section>
    </main>

    <footer class="site-footer">
      <div class="wrap">
        <img src="./logo.jpg" width="380" height="287" alt="Hilltop Views" />
        <div>
          <p>Hilltop Familia is a product of Hilltop Views, the student newsroom of St.&nbsp;Edward’s University, Austin, Texas.</p>
          <p>Developed by Curt Yowell for the News Product Alliance certificate program in news product management.</p>
          <p>© 2026 Hilltop Views · <a href="https://github.com/yowell-courses/hilltopfamilia" target="_blank" rel="noopener">GitHub Repository</a></p>
        </div>
      </div>
    </footer>
  </body>
</html>
`;
}

/**
 * Every page of the build: dist/embed/index.html and dist/<app>/index.html from the Vite shell in dist/index.html, and
 * the Hilltop Familia landing page at dist/index.html. No sitemap.xml and no JSON-LD are written. `site` is the address
 * the site is published at, with its trailing slash ('' when the build was given none).
 */
export function writePages(dist: string, { site, apps }: { site: string; apps: Listed[] }) {
  const shell = readFileSync(resolve(dist, 'index.html'), 'utf8');

  mkdirSync(resolve(dist, 'embed'), { recursive: true });
  writeFileSync(resolve(dist, 'embed', 'index.html'), shell.replace(/(src|href)="\.\//g, '$1="../'));

  for (const app of apps) {
    const title = `${app.name} · ${SITE_NAME}`;
    const card = existsSync(resolve(dist, 'og', `${app.id}.png`));
    const page = shell
      .replace(/(src|href)="\.\//g, '$1="../')
      .replace(/<title>[^<]*<\/title>/, `<title>${text(title)}</title>`)
      .replace(/(<meta name="description" content=")[^"]*"/, `$1${attr(app.blurb)}"`)
      .replace(/(<meta (?:property="og|name="twitter):title" content=")[^"]*"/g, `$1${attr(title)}"`)
      .replace(/(<meta (?:property="og|name="twitter):description" content=")[^"]*"/g, `$1${attr(app.blurb)}"`)
      .replace(/(<meta property="og:url" content=")[^"]*"/, `$1${site}${app.id}/"`)
      .replace(/(<link rel="canonical" href=")[^"]*"/, `$1${site}${app.id}/"`)
      .replace(/(<meta (?:property="og|name="twitter):image" content=")[^"]*"/g, (m, a) => (card ? `${a}${site}og/${app.id}.png"` : m))
      .replace(/(<meta property="og:image:alt" content=")[^"]*"/, (m, a) => (card ? `${a}${attr(`${app.name}: ${app.blurb}`)}"` : m));
    mkdirSync(resolve(dist, app.id), { recursive: true });
    writeFileSync(resolve(dist, app.id, 'index.html'), withHeader(page, appFirst(app)));
  }

  writeFileSync(resolve(dist, 'index.html'), landingPage(site));
  rmSync(resolve(dist, 'sitemap.xml'), { force: true });
}

/** Every HTML file in `dist`, relative to `dist` with forward slashes. */
function htmlFiles(dist: string): string[] {
  return (readdirSync(dist, { recursive: true, withFileTypes: true }) as Dirent[])
    .filter((f) => f.isFile() && f.name.endsWith('.html'))
    .map((f) => relative(dist, resolve(f.parentPath, f.name)).replaceAll('\\', '/'))
    .sort();
}

/** What a crawler check would find wrong with the build in `dist`, in words; none when no-crawl and no-index hold. */
export function checkSeo(dist: string, apps: Listed[]): string[] {
  const at = (p: string) => resolve(dist, p);
  const read = (p: string) => (existsSync(at(p)) ? readFileSync(at(p), 'utf8') : '');
  const home = read('index.html');
  const site = (/<link rel="canonical" href="([^"]*)"/.exec(home)?.[1] ?? '').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  // Built without one, the landing page's canonical is empty, or still the bundler's placeholder (%VITE_SITE_URL%).
  if (!/^https?:\/\//.test(site)) return ['the build has no address for the site (VITE_SITE_URL): canonical and preview URLs are unfilled'];
  const problems: string[] = [];

  if (existsSync(at('sitemap.xml'))) problems.push('sitemap.xml must not exist');
  const robots = read('robots.txt');
  if (!robots) problems.push('robots.txt is missing');
  else {
    if (/^Sitemap:/im.test(robots)) problems.push('robots.txt must not name a sitemap');
    for (const agent of PREVIEW_AGENTS) if (!new RegExp(`^User-agent:\\s*${agent}$`, 'm').test(robots)) problems.push(`robots.txt does not allow preview fetcher ${agent}`);
    for (const agent of BLOCKED_AGENTS) if (!new RegExp(`^User-agent:\\s*${agent}$`, 'm').test(robots)) problems.push(`robots.txt does not disallow crawler ${agent}`);
    for (const path of DISALLOWED_PATHS) if (!new RegExp(`^Disallow:\\s*${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'm').test(robots)) problems.push(`robots.txt does not disallow ${path}`);
  }

  for (const file of htmlFiles(dist)) {
    const page = read(file);
    if (!ROBOTS_META.test(page)) problems.push(`${file}: missing <meta name="robots" content="${ROBOTS_TAG}">`);
    if (ldBlocks(page).length) problems.push(`${file}: carries JSON-LD structured data, expected none`);
    if (/<link[^>]+href="\/llms\.txt"/i.test(page)) problems.push(`${file}: carries /llms.txt <link> beacon`);
  }

  if (!home.includes('<h1>Hilltop Familia</h1>')) problems.push('index.html: missing <h1>Hilltop Familia</h1>');
  if (!home.includes('A Hilltop Views product')) problems.push('index.html: missing "A Hilltop Views product"');
  if (!home.includes('Welcome') || !home.includes('Bienvenidos')) problems.push('index.html: missing Welcome / Bienvenidos');
  if (!home.includes(`href="${attr(site)}npmc/"`)) problems.push(`index.html: missing link to ${site}npmc/`);
  if (!home.includes(`href="${attr(site)}studio/"`)) problems.push(`index.html: missing link to ${site}studio/`);
  for (const tag of CARD_TAGS) if (tagCount(home, tag) !== 1) problems.push(`index.html: the tag ${tag} is there ${tagCount(home, tag)} times, not once`);

  for (const app of apps) {
    const file = `${app.id}/index.html`;
    const page = read(file);
    if (!page) {
      problems.push(`${file} is missing`);
      continue;
    }
    // A link shared with a network writes its preview card into these tags (tinier/cards.ts), by substitution: each once.
    for (const tag of CARD_TAGS) if (tagCount(page, tag) !== 1) problems.push(`${file}: the tag ${tag} is there ${tagCount(page, tag)} times, not once`);
    const first = firstHeader(page);
    for (const w of [app.name, app.blurb]) if (!first.includes(text(w))) problems.push(`${file}: the first text does not say "${w}"`);
    for (const n of app.templates) if (!first.includes(`<li>${text(n)}</li>`)) problems.push(`${file}: the first text does not name the template "${n}"`);
  }
  return problems;
}
