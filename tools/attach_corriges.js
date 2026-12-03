// Découpe les corrigés téléchargés par exercice et les attache aux données.
// Nécessite : node tools/download_corriges.js
// Usage : node tools/attach_corriges.js

const fs = require('fs');
const path = require('path');
const { PDFParse } = require('pdf-parse');
const { PDFDocument } = require('pdf-lib');

const ROOT = path.join(__dirname, '..');
const EX_JSON = path.join(ROOT, 'exercises.json');
const EX_DATA_JS = path.join(ROOT, 'exercises-data.js');
const CORR_DIR = path.join(ROOT, 'corriges');
const OUT_DIR = path.join(ROOT, 'exos_corriges');
const MANIFEST = path.join(CORR_DIR, 'manifest.json');

fs.mkdirSync(OUT_DIR, { recursive: true });

const exercises = JSON.parse(fs.readFileSync(EX_JSON, 'utf8'));
const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));

// Clé unique par exercice (certains identifiants source sont dupliqués).
const idCounts = new Map();
for (const ex of exercises) idCounts.set(ex.id, (idCounts.get(ex.id) || 0) + 1);
const seenIds = new Map();
function uniqueKey(ex) {
  const n = (seenIds.get(ex.id) || 0) + 1;
  seenIds.set(ex.id, n);
  return idCounts.get(ex.id) > 1 ? `${ex.id}__${n}` : ex.id;
}

async function startsByExercise(buf) {
  const parser = new PDFParse({ data: buf });
  const parsed = await parser.getText();
  await parser.destroy();
  const totalPages = (parsed.pages || []).length;
  const starts = [];
  const rx = /(?:^|\n)\s*EXERCICE\s*(?:N°\s*)?(\d+)/gi;
  for (let p = 0; p < totalPages; p++) {
    const txt = parsed.pages[p].text || '';
    let m;
    rx.lastIndex = 0;
    while ((m = rx.exec(txt)) !== null) starts.push({ num: parseInt(m[1], 10), page: p });
  }
  return { totalPages, starts };
}

function pageRange(starts, totalPages, num, occurrence) {
  const matches = starts.filter(s => s.num === num);
  if (matches.length === 0) return { from: 0, to: totalPages - 1 };
  const start = matches[Math.min(occurrence, matches.length - 1)];
  const next = starts.find(s => s.page > start.page);
  return { from: start.page, to: next ? next.page - 1 : totalPages - 1 };
}

async function main() {
  const byFile = new Map();
  for (const ex of exercises) {
    if (!byFile.has(ex.file)) byFile.set(ex.file, []);
    byFile.get(ex.file).push(ex);
  }

  let groups = 0;
  let attached = 0;
  let failed = 0;

  for (const [relFile, group] of byFile.entries()) {
    const year = String(group[0].year);
    const subject = path.basename(relFile);
    const corrNames = manifest[year]?.[subject];
    if (!corrNames || corrNames.length === 0) continue;

    groups++;
    const numOccurrences = new Map();
    for (const ex of group) {
      const occ = numOccurrences.get(ex.exerciseNumber) || 0;
      numOccurrences.set(ex.exerciseNumber, occ + 1);
      ex._occ = occ;
      ex._key = uniqueKey(ex);
    }

    for (let c = 0; c < corrNames.length; c++) {
      const corrRel = `corriges/${year}/${corrNames[c]}`;
      const fullPath = path.join(ROOT, corrRel);
      let buf, info;
      try {
        buf = fs.readFileSync(fullPath);
        info = await startsByExercise(buf);
      } catch (err) {
        failed++;
        console.error(`Lecture impossible ${corrRel} : ${err.message}`);
        continue;
      }

      const srcDoc = await PDFDocument.load(buf);
      const wasAttached = new Set();

      for (const ex of group) {
        if (c > 0 && !ex.corrigePdf) continue; // 2e corrigé : seulement si le 1er existe

        const range = pageRange(info.starts, info.totalPages, ex.exerciseNumber, ex._occ);
        const indices = [];
        for (let p = range.from; p <= range.to && p < info.totalPages; p++) indices.push(p);

        try {
          const outDoc = await PDFDocument.create();
          for (const cp of await outDoc.copyPages(srcDoc, indices)) outDoc.addPage(cp);
          const bytes = await outDoc.save();
          const suffix = c === 0 ? '' : `_corrige${c + 1}`;
          const outRel = `exos_corriges/${ex._key}${suffix}.pdf`;
          fs.writeFileSync(path.join(ROOT, outRel), bytes);

          if (c === 0) {
            ex.corrigePdf = outRel;
            ex.corrigeFullPdf = corrRel;
            attached++;
          } else if (ex.corrigePdfs) {
            ex.corrigePdfs.push(outRel);
          }
          if (!ex.corrigePdfs) ex.corrigePdfs = [outRel];
          wasAttached.add(ex.id);
        } catch (err) {
          failed++;
          console.error(`Découpage impossible ${outRel} : ${err.message}`);
        }
      }
    }
  }

  for (const ex of exercises) {
    delete ex._occ;
    delete ex._key;
  }

  fs.writeFileSync(EX_JSON, JSON.stringify(exercises, null, 2) + '\n', 'utf8');
  fs.writeFileSync(EX_DATA_JS, 'window.EXERCISES_DATA = ' + JSON.stringify(exercises) + ';', 'utf8');
  console.log(`${groups} sujets appariés, ${attached} exercices avec corrigé, ${failed} échecs.`);
}

main().catch(err => { console.error(err); process.exitCode = 1; });
