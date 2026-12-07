/**
 * The site's pages as the build writes them (vite.config.ts, after the bundler), and the no-index / no-crawl posture
 * checked before a deploy (scripts/check-build.ts):
 *
 *   - a page per app, dist/<id>/index.html: the shell with that app's name and line in its tags and its own
 *     canonical address, so a link shared on WhatsApp or a social network previews as that app; dist/embed/index.html,
 *     the shell at the one address another site may frame;
 *   - in each page's <header id="to-first">, plain text the shell takes away as it starts (kit/core/shell.ts;
 *     scripts/first.ts) so the first paint matches the shell before any script runs;
 *   - strict no-index directives (`noindex, nofollow, noarchive, nosnippet, noimageindex`) in every HTML page's
 *     <meta name="robots">, no sitemap.xml, no schema.org JSON-LD, no /llms.txt <link rel="alternate"> beacon, and
 *     Posture A rules in robots.txt (WhatsApp/social preview fetchers allowed, AI/SEO scrapers and internal paths
 *     disallowed).
 *
 * Every address is the site's (VITE_SITE_URL), so a copy published elsewhere names its own. A build without one leaves
 * canonical and preview URLs unfilled; `checkSeo` says so, and a deploy refuses (scripts/check-build.ts).
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, type Dirent } from 'node:fs';
import { relative, resolve } from 'node:path';
import type { AppDef } from '../src/kit/core/app.ts';
import { CARD_TAGS, ROBOTS_TAG, tagCount } from '../tinier/cards.ts';
import { agents, appFirst, homeFirst, SITE_NAME, text, type Listed } from './first.ts';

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

/**
 * Every page of the build from the shell in dist/index.html (the theme script in it as written, so its hash in the
 * policy is of every page's: vite.config.ts): the home page's first text, a page per app, and the embed page. No
 * sitemap.xml and no JSON-LD are written. `site` is the address the site is published at, with its trailing slash
 * ('' when the build was given none).
 */
export function writePages(dist: string, { site, apps }: { site: string; apps: Listed[] }) {
  const shell = readFileSync(resolve(dist, 'index.html'), 'utf8');

  mkdirSync(resolve(dist, 'embed'), { recursive: true });
  writeFileSync(resolve(dist, 'embed', 'index.html'), shell.replace(/(src|href)="\.\//g, '$1="../'));

  writeFileSync(resolve(dist, 'index.html'), withHeader(shell, homeFirst(site, apps)));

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
  // Built without one, the shell's canonical is empty, or still the bundler's placeholder (%VITE_SITE_URL%).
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

  const pages = [
    { file: 'index.html', words: [agents(site), ...apps.map((a) => a.name)], app: null as Listed | null },
    ...apps.map((a) => ({ file: `${a.id}/index.html`, words: [a.name, a.blurb], app: a })),
  ];
  for (const p of pages) {
    const page = read(p.file);
    if (!page) {
      problems.push(`${p.file} is missing`);
      continue;
    }
    // A link shared with a network writes its preview card into these tags (tinier/cards.ts), by substitution: each once.
    for (const tag of CARD_TAGS) if (tagCount(page, tag) !== 1) problems.push(`${p.file}: the tag ${tag} is there ${tagCount(page, tag)} times, not once`);
    const first = firstHeader(page);
    for (const w of p.words) if (!first.includes(text(w))) problems.push(`${p.file}: the first text does not say "${w}"`);
    for (const n of p.app?.templates ?? []) if (!first.includes(`<li>${text(n)}</li>`)) problems.push(`${p.file}: the first text does not name the template "${n}"`);
  }
  return problems;
}
