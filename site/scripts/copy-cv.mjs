// Copies the most recently modified PDF in ../curriculum to public/cv.pdf.
// With no PDF available, removes any stale copy so the CV button disappears.
import { readdirSync, statSync, copyFileSync, rmSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, '..', 'curriculum');
const dest = join(root, 'public', 'cv.pdf');

const pdfs = existsSync(srcDir)
  ? readdirSync(srcDir)
      .filter((f) => f.toLowerCase().endsWith('.pdf'))
      .map((f) => ({ path: join(srcDir, f), mtime: statSync(join(srcDir, f)).mtimeMs }))
      .sort((a, b) => b.mtime - a.mtime)
  : [];

if (pdfs.length === 0) {
  rmSync(dest, { force: true });
  console.log('copy-cv: no PDF found, cv.pdf removed');
} else {
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(pdfs[0].path, dest);
  console.log(`copy-cv: ${pdfs[0].path} -> public/cv.pdf`);
}
