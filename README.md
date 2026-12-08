# Hilltop Familia

**Hilltop Familia** (`https://hilltopfamilia.org`) is a Spanish-language campus and Austin community news channel for the families of St. Edward’s University students—a product of **Hilltop Views**, the university’s student newsroom, delivered to families through a WhatsApp Community.

## Site Structure
- **Homepage (`/`, [`scripts/seo.ts`](scripts/seo.ts)):** Phone-friendly bilingual landing page (`Welcome · Bienvenidos`) using Hilltop Views brand standards, linking to the Capstone site and Reporter Studio.
- **News Product Management Capstone (`/npmc/`, [`public/npmc/index.html`](public/npmc/index.html)):** Product overview, problem statement, OKRs, Lean Canvas, [MVP & prototype](public/npmc/mvp.html), and [12-month resource requirements](public/npmc/resources.html) developed for the News Product Alliance certificate program.
- **Internal Reporter Studio (`/studio/`, [`public/studio/index.html`](public/studio/index.html)):** English-language launcher where student journalists draft 60-second Spanish video scripts (`Deck`) and companion Spanish Family Resource Sheets (`Write`).

## How It Works: The Document Is the Link
- Every 60-second video script (`/deck/`), family resource guide (`/write/`), outline (`/outline/`), spreadsheet (`/sheet/`), or calendar (`/cal/`) is held in the URL fragment (`#`) of its page.
- Copy the link and you have copied the document—whoever has the link has the document.
- There is no account, login, or tracking for student reporters or Spanish-speaking families.

## Student Reporter Studio (`/studio/`)
Student reporters use the internal [Reporter Studio](public/studio/index.html) (`/studio/`) in English to produce:
1. **60-Second Spanish Video Scripts (`Deck` Teleprompter):** Structured in 4 swipeable blocks (`0:00–0:15`, `0:15–0:30`, `0:30–0:50`, `0:50–1:05`) across three story formats (*Problem / Solution*, *Explainer / FAQ*, and *Event / Community*).
2. **Optional Spanish Family Resource Sheets (`Write`):** Shareable Spanish guides (`?lang=es`) with a 3-point summary, campus contacts, a bilingual English/Spanish glossary, and an interactive family checklist.
3. **Optional AI First-Draft Assistant ([`site/draft.ts`](site/draft.ts)):** Reporters can write manually from blank templates (zero AI) or optionally paste a published **Hilltop Views Story URL** (`hilltopviewsonline.com` only) and/or reporting notes to generate a starting Spanish draft with mandatory `[VERIFICAR: …]` fact-check tags. Protected by domain validation (`hilltopviewsonline.com`), Cloudflare edge rate limiting (`10 req/min`), and keyed D1 daily caps (`25/day` per network, `60/day` global).

## Privacy & No-Crawl / No-Index Posture
- By default nothing is kept, on your device or anywhere else.
- Your browser might save the link in history, of course. Use incognito mode if you want.
- If you decide to save, it keeps your documents on your own device, never on a server.
- If you save a short link (`tinier.hilltopfamilia.org`), it's encrypted with a key the server never sees.
- Every page, asset, and Worker response sends `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet, noimageindex` ([`public/_headers`](public/_headers)) alongside matching `<meta name="robots">` tags, with no `sitemap.xml` or `schema.org` JSON-LD.
- [`public/robots.txt`](public/robots.txt) blocks AI training crawlers, SEO scrapers, and internal routes (`/studio/`, `/npmc/`, `/api/`) while allowing WhatsApp and social link-preview fetchers to render OpenGraph preview cards on shared family links.

## Five Active Document Apps
- **Word Processor (`Write`, `/write/`)** — Spanish Family Resource Sheets and printable guides
- **Outliner (`Outline`, `/outline/`)** — Story planning and structured reporting notes
- **Presentation Builder (`Deck`, `/deck/`)** — 4-block Spanish video scripts and phone teleprompter cards
- **Spreadsheet (`Sheet`, `/sheet/`)** — Data tables and budget breakdowns
- **Calendar (`Cal`, `/cal/`)** — Academic and Austin community deadlines

Sample documents are available in [samples/](samples/).

## Programmatic & CLI Tools
A script or local workflow has three ways to build or validate TLO document links:
1. [/llms.txt](public/llms.txt) for a plain-text format reference (served `noindex` and disallowed in `robots.txt`);
2. `npx tinylittleoffice` with a runtime ([packages/doc](packages/doc/README.md));
3. And, for local coding assistants, the [skill](skill/tinyoffice/SKILL.md), installed with `npx tinylittleoffice skill --into ~/.claude/skills`.

## Developers
Node 24 or later.

```sh
npm install
npm run dev      # local server at http://localhost:4178 (/, /npmc/, /studio/, /write/, /deck/, ...)
npm test         # every test, under Node and in Chromium
npm run build    # production build + lint + bundle & security checks
```

Architecture, security, and deployment details are in [docs/](docs/README.md): the [threat model](docs/threat-model.md), the [cryptography](docs/crypto/password.md), [self-hosting](docs/self-host.md), and the [mirror](docs/mirror.md). A security problem should be reported privately through the repository's Security tab, never as an issue.

## Acknowledgments & Citation
Hilltop Familia is built on and gratefully acknowledges [**Tiny Little Office**](https://github.com/aboard-io/tinylittleoffice) (`tinylittleoffice.com`), created by Paul Ford and [Aboard](https://aboard.com) and released under the MIT License ([LICENSE](LICENSE)):

> Ford, P., & Aboard. (2026). *Tiny Little Office: A tiny office suite where the link is the document* [Computer software]. GitHub. https://github.com/aboard-io/tinylittleoffice
