const fs = require('fs');
const path = require('path');
const { PDFParse } = require('pdf-parse');
const { PDFDocument } = require('pdf-lib');

const ROOT = path.join(__dirname, '..');
const EX_JSON = path.join(ROOT, 'exercises.json');
const EX_DATA_JS = path.join(ROOT, 'exercises-data.js');
const EXOS_DIR = path.join(ROOT, 'exos');

fs.mkdirSync(EXOS_DIR, { recursive: true });

async function main() {
  const exercises = JSON.parse(fs.readFileSync(EX_JSON, 'utf8'));

  // Group by source PDF
  const byFile = new Map();
  for (const ex of exercises) {
    if (!byFile.has(ex.file)) byFile.set(ex.file, []);
    byFile.get(ex.file).push(ex);
  }

  let done = 0;
  let failed = 0;

  for (const [relFile, exList] of byFile.entries()) {
    const fullPath = path.join(ROOT, relFile);
    try {
      const buf = fs.readFileSync(fullPath);
      const parser = new PDFParse({ data: buf });
      const parsed = await parser.getText();
      await parser.destroy();

      const pages = parsed.pages || [];
      const totalPages = pages.length;

      // Find start page (0-indexed) for each exercise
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
        let startPage = 0;
        let endPage = totalPages - 1;

        if (starts.length > 0) {
          const idx = i < starts.length ? i : starts.length - 1;
          startPage = starts[idx].page;
          if (idx + 1 < starts.length) {
            // If next exercise starts on the same page, keep at least startPage;
            // if it starts on a later page, include up to that page (or page before if it's at top)
            const nextP = starts[idx + 1].page;
            endPage = nextP > startPage ? nextP - 1 : startPage;
          }
        }

        const pageIndices = [];
        for (let p = startPage; p <= endPage; p++) {
          pageIndices.push(p);
        }

        const outDoc = await PDFDocument.create();
        const copied = await outDoc.copyPages(srcDoc, pageIndices);
        for (const cp of copied) outDoc.addPage(cp);
        const outBytes = await outDoc.save();

        const outRel = `exos/${ex.id}.pdf`;
        fs.writeFileSync(path.join(ROOT, outRel), outBytes);
        ex.exoPdf = outRel;
        done++;
      }
    } catch (err) {
      failed += exList.length;
      console.error(`Failed ${relFile}: ${err.message}`);
    }
  }

  fs.writeFileSync(EX_JSON, JSON.stringify(exercises, null, 2), 'utf8');
  fs.writeFileSync(EX_DATA_JS, 'window.EXERCISES_DATA = ' + JSON.stringify(exercises) + ';', 'utf8');
  console.log(`Split complete: ${done} exo PDFs created, ${failed} failed.`);
}

main();
