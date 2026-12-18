import { breadcrumbs } from "./breadcrumbs.mjs";
import { readFileSync, writeFileSync, cpSync, copyFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'dist');
const pages = readdirSync(root).filter(file => file.endsWith('.html'));
if (!pages.includes('index.html')) throw new Error('Missing index.html');

rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
for (const file of [...pages, 'styles.css', 'app.js', 'assets']) {
  if (file.endsWith('.html')) {
    const html = breadcrumbs(file, readFileSync(join(root, file), 'utf8'));
    writeFileSync(join(output, file), html);
  } else {
    cpSync(join(root, file), join(output, file), { recursive: true });
  }
}
// Serve the provisional Ortensia download with its own URL and filename.
copyFileSync(join(output, 'assets/catalogo-pontini.pdf'), join(output, 'assets/catalogo-ortensia-anteprima.pdf'));
console.log(`Built ${pages.length} static pages and their assets in dist/`);
