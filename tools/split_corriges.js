const fs = require('fs');
const path = require('path');
const { PDFParse } = require('pdf-parse');
const { PDFDocument } = require('pdf-lib');

const ROOT = path.join(__dirname, '..');
const EX_JSON = path.join(ROOT, 'exercises.json');
const EX_DATA_JS = path.join(ROOT, 'exercises-data.js');
const CORR_DIR = path.join(ROOT, 'corriges');
const EXOS_CORR_DIR = path.join(ROOT, 'exos_corriges');

fs.mkdirSync(EXOS_CORR_DIR, { recursive: true });

function detectCenter(filename) {
  const f = filename.toLowerCase();
  if (/metropole|metro/.test(f)) return 'Métropole';
  if (/amerique_?du_?nord|amerique_?n|ame_rique_?n/.test(f)) return 'Amérique du Nord';
  if (/ameri_?du_?sud|amerique_?sud|ame_du_sud|am_du_sud/.test(f)) return 'Amérique du Sud';
  if (/asie/.test(f)) return 'Asie';
  if (/polynesie/.test(f)) return 'Polynésie';
  if (/etranger|centres_etrangers|centres-etrangers/.test(f)) return 'Centres étrangers';
  if (/caledonie/.test(f)) return 'Nouvelle-Calédonie';
  if (/reunion/.test(f)) return 'La Réunion';
  if (/madagascar/.test(f)) return 'Madagascar';
  if (/antilles/.test(f)) return 'Antilles-Guyane';
  if (/suede/.test(f)) return 'Suède';
  if (/epreuve_0|exercices_0|annee_/.test(f)) return 'Sujet 0 / Année';
  return 'Autre';
}

function normTokens(filename) {
  return filename
    .toLowerCase()
    .replace(/\.pdf$/, '')
    .replace(/corrige|cor_|spe_|specialite|bac_|general_|generale_|sujet_|dv|fk|vt|fh\d*|v\d+/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(t => t.length >= 2);
}

function findBestCorrige(year, subjectFile, corrFiles) {
  const sTokens = new Set(normTokens(path.basename(subjectFile)));
  let best = null;
  let bestScore = 0;

  for (const cf of corrFiles) {
    const cTokens = normTokens(cf);
    let score = 0;
    for (const t of cTokens) {
      if (sTokens.has(t)) score++;
    }
    // Bonus for J1/J2 match
    const sJ = subjectFile.match(/j[12]/i)?.[0]?.toLowerCase();
    const cJ = cf.match(/j[12]/i)?.[0]?.toLowerCase();
    if (sJ && cJ && sJ === cJ) score += 2;
    if (sJ && cJ && sJ !== cJ) score -= 2;

    if (score > bestScore) {
      bestScore = score;
      best = cf;
    }
  }
  return bestScore >= 2 ? `corriges/${year}/${best}` : null;
}

async function main() {
  const exercises = JSON.parse(fs.readFileSync(EX_JSON, 'utf8'));

  // Group by source PDF
  const byFile = new Map();
  for (const ex of exercises) {
    ex.center = detectCenter(ex.file);
    if (!byFile.has(ex.file)) byFile.set(ex.file, []);
    byFile.get(ex.file).push(ex);
  }

  let matchedFiles = 0;
  let splitCount = 0;

  for (const [relFile, exList] of byFile.entries()) {
    const year = String(exList[0].year);
    const yearCorrDir = path.join(CORR_DIR, year);
    if (!fs.existsSync(yearCorrDir)) continue;

    const corrFiles = fs.readdirSync(yearCorrDir).filter(f => f.toLowerCase().endsWith('.pdf'));
    const corrRel = findBestCorrige(year, relFile, corrFiles);
    if (!corrRel) continue;

    matchedFiles++;
    const fullCorrPath = path.join(ROOT, corrRel);
    try {
      const buf = fs.readFileSync(fullCorrPath);
      const parser = new PDFParse({ data: buf });
      const parsed = await parser.getText();
      await parser.destroy();

      const pages = parsed.pages || [];
      const totalPages = pages.length;
      const rx = /(?:^|\n)\s*EXERCICE\s*(?:N°\s*)?(\d+)/gi;
      const starts = [];
      for (let p = 0; p < totalPages; p++) {
        const txt = pages[p].text || '';
        let m;
        rx.lastIndex = 0;
        while ((m = rx.exec(txt)) !== null) {
          starts.push({ num: parseInt(m[1], 10), page: p });
        }
      }

      const srcDoc = await PDFDocument.load(buf);
      for (let i = 0; i < exList.length; i++) {
        const ex = exList[i];
        ex.corrigeFullPdf = corrRel;

        let startPage = 0;
        let endPage = totalPages - 1;
        if (starts.length > 0) {
          const idx = i < starts.length ? i : starts.length - 1;
          startPage = starts[idx].page;
          if (idx + 1 < starts.length) {
            const nextP = starts[idx + 1].page;
            endPage = nextP > startPage ? nextP - 1 : startPage;
          }
        }

        const pageIndices = [];
        for (let p = startPage; p <= endPage; p++) pageIndices.push(p);

        const outDoc = await PDFDocument.create();
        const copied = await outDoc.copyPages(srcDoc, pageIndices);
        for (const cp of copied) outDoc.addPage(cp);
        const outBytes = await outDoc.save();

        const outRel = `exos_corriges/${ex.id}.pdf`;
        fs.writeFileSync(path.join(ROOT, outRel), outBytes);
        ex.corrigePdf = outRel;
        splitCount++;
      }
    } catch (err) {
      console.error(`Error splitting corrige ${corrRel}: ${err.message}`);
    }
  }

  fs.writeFileSync(EX_JSON, JSON.stringify(exercises, null, 2), 'utf8');
  fs.writeFileSync(EX_DATA_JS, 'window.EXERCISES_DATA = ' + JSON.stringify(exercises) + ';', 'utf8');
  console.log(`Matched ${matchedFiles}/${byFile.size} subjects, created ${splitCount} corrige exo PDFs.`);
}

main();
