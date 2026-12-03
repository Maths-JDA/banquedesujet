// Télécharge tous les corrigés PDF des annales APMEP (2021-2026).
// L'appariement sujet <-> corrigé se fait ligne par ligne dans les tableaux APMEP.
// Usage : node tools/download_corriges.js

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const CORR_DIR = path.join(ROOT, 'corriges');
const MANIFEST = path.join(CORR_DIR, 'manifest.json');
const BASE = 'https://www.apmep.fr/';
const YEARS = [2021, 2022, 2023, 2024, 2025, 2026];
const CONCURRENCY = 4;

function cell(row, n) {
  const withHeaders = row.match(new RegExp(`<td\\s+headers=['"][^'"]*_c${n}['"][^>]*>([\\s\\S]*?)<\\/td>`, 'i'));
  if (withHeaders) return withHeaders[1];
  // Certaines années (2024) n'ont pas d'attribut `headers` sur les cellules.
  const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)];
  return cells[n] ? cells[n][1] : null;
}

function pdfLinks(html) {
  return [...html.matchAll(/href=["']([^"']+\.pdf)["']/gi)].map(m => {
    const abs = new URL(m[1], BASE).toString();
    return { name: decodeURIComponent(new URL(abs).pathname.split('/').pop()), url: abs };
  });
}

function parsePage(html, year) {
  const entries = [];
  for (const row of html.split(/<tr\b/i).slice(1)) {
    const subjectCell = cell(row, 1);
    const corrCell = cell(row, 2);
    if (!subjectCell || !corrCell) continue;
    const subjects = pdfLinks(subjectCell);
    const corriges = pdfLinks(corrCell);
    if (!subjects.length || !corriges.length) continue;
    for (const s of subjects) {
      entries.push({ year, subject: s.name, corriges: corriges.map(c => c.name), urls: corriges });
    }
  }
  return entries;
}

async function getHtml(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; annales-app/1.0)' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} pour ${url}`);
  return res.text();
}

async function download(url, dest) {
  if (fs.existsSync(dest) && fs.statSync(dest).size > 1000) return 'cached';
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; annales-app/1.0)', Referer: BASE }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.subarray(0, 4).toString('latin1') !== '%PDF') throw new Error('réponse non-PDF');
      fs.writeFileSync(dest, buf);
      return buf.length;
    } catch (err) {
      lastErr = err;
      await new Promise(r => setTimeout(r, 500 * attempt));
    }
  }
  throw lastErr;
}

async function main() {
  const manifest = {};
  const tasks = [];

  for (const year of YEARS) {
    const html = await getHtml(`${BASE}Annee-${year}`);
    const entries = parsePage(html, year);
    manifest[year] = {};
    for (const e of entries) {
      manifest[year][e.subject] = e.corriges;
      e.urls.forEach((u, i) => {
        const dest = path.join(CORR_DIR, String(year), e.corriges[i]);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        tasks.push({ url: u.url, dest, label: `${year}/${e.corriges[i]}` });
      });
    }
    console.log(`${year} : ${entries.length} sujets appariés, ${tasks.length} corrigés au total`);
  }

  // Déduplique les URLs (certains corrigés servent à plusieurs lignes).
  const unique = [...new Map(tasks.map(t => [t.url, t])).values()];
  let done = 0;
  let failed = 0;
  let cursor = 0;

  async function worker() {
    while (cursor < unique.length) {
      const task = unique[cursor++];
      try {
        const result = await download(task.url, task.dest);
        if (result !== 'cached') done++;
      } catch (err) {
        failed++;
        console.error(`Échec ${task.label} : ${err.message}`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  console.log(`Téléchargés : ${done} nouveaux, ${unique.length - done - failed} déjà présents, ${failed} échecs.`);
  console.log(`Manifest : ${MANIFEST}`);
}

main().catch(err => { console.error(err); process.exitCode = 1; });
