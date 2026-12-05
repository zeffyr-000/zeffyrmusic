#!/usr/bin/env node
// Exports the thematic playlist covers as PNG files, using the dev server's /covers page,
// so the images are drawn by the same PlaylistCoverComponent as the site.
//
// Usage (dev server running, `npm start`):
//   npm run covers:export -- [--base http://localhost:4200] [--formats square,share,story]
//                            [--lang fr] [--ids annees-80,disco] [--out dist/covers]
import { chromium } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const SIZES = { square: [1200, 1200], share: [1200, 630], story: [1080, 1920] };
const CONCURRENCY = 4;

function readArgs(argv) {
  const args = {
    base: 'http://localhost:4200',
    formats: 'square,share,story',
    lang: 'fr',
    out: 'dist/covers',
    ids: '',
  };
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i].replace(/^--/, '');
    if (!(key in args)) throw new Error(`Unknown option --${key}`);
    args[key] = argv[i + 1];
  }
  return args;
}

async function exportOne(page, args, format, id) {
  const url = `${args.base}/covers?id=${encodeURIComponent(id)}&format=${format}&lang=${args.lang}`;
  await page.goto(url, { waitUntil: 'networkidle' });
  const cover = page.locator('[data-testid="cover-export"] app-playlist-cover');
  await cover.waitFor();
  await page.evaluate(() => document.fonts.ready);
  const file = path.join(args.out, args.lang, format, `${id}.png`);
  await cover.screenshot({ path: file, animations: 'disabled' });
  return file;
}

async function exportFormat(browser, args, format, ids) {
  const [width, height] = SIZES[format];
  await mkdir(path.join(args.out, args.lang, format), { recursive: true });
  const queue = [...ids];
  const workers = Array.from({ length: CONCURRENCY }, async () => {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    for (let id = queue.shift(); id; id = queue.shift()) {
      console.log(await exportOne(page, args, format, id));
    }
    await page.close();
  });
  await Promise.all(workers);
}

const args = readArgs(process.argv.slice(2));
const catalog = JSON.parse(
  await readFile(
    new URL('../src/app/playlist-cover/playlist-cover.catalog.json', import.meta.url),
    'utf8'
  )
);
const ids = args.ids ? args.ids.split(',') : catalog.map(row => row.id);
// CHROME_PATH lets the script use an installed Chrome instead of the Playwright download.
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}
);
try {
  for (const format of args.formats.split(',')) {
    if (!SIZES[format]) throw new Error(`Unknown format ${format}`);
    await exportFormat(browser, args, format, ids);
  }
} finally {
  await browser.close();
}
