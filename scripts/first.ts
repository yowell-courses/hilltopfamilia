/**
 * What an app's page says before any script runs: the inside of its <header id="to-first"> (scripts/seo.ts writes it
 * into each app page; kit/core/shell.ts takes it away as it starts). Plain text drawn by the stylesheet as the page it
 * becomes (kit.css, #to-first): on an app's page its name, its line and its templates' names (out of sight). Pure, so
 * the browser test that measures it against the shell builds it as the build does (test/browser/first-paint.test.ts).
 */

/** An app as the pages name it: its route, name, line and templates' names. */
export interface Listed {
  id: string;
  name: string;
  blurb: string;
  templates: string[];
}

export const SITE_NAME = 'Tiny Little Office';
export const text = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** An app's page's first text: its name, its line, its templates' names. */
export const appFirst = (app: Listed) => `<h1>${text(app.name)}</h1><p>${text(app.blurb)}</p><ul class="sr-only">${app.templates.map((n) => `<li>${text(n)}</li>`).join('')}</ul>`;
