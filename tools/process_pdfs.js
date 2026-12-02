const fs = require('fs');
const path = require('path');
const { PDFParse } = require('pdf-parse');

const SUJETS_DIR = path.join(__dirname, '..', 'sujets');
const OUT_EXERCISES = path.join(__dirname, '..', 'exercises.json');
const OUT_SUMMARY = path.join(__dirname, '..', 'summary.json');

const CHAPTER_RULES = [
  {
    name: 'Suites numériques',
    keywords: [
      /\bsuite\b/i, /\bu_n\b/i, /\bv_n\b/i, /\brécurrence\b/i, /\bconvergence\b/i,
      /\bconvergente\b/i, /\bdivergente\b/i, /\bmajorée\b/i, /\bminorée\b/i,
      /\bgéométrique\b/i, /\barithmétique\b/i, /\bmonotone\b/i, /\braison\b/i
    ]
  },
  {
    name: 'Fonctions, limites, continuité et dérivation',
    keywords: [
      /\bdérivée\b/i, /\bdérivable\b/i, /\bvariation\b/i, /\btangente\b/i,
      /\bconvexité\b/i, /\bconvexe\b/i, /\bconcave\b/i, /\binflexion\b/i,
      /\bvaleurs intermédiaires\b/i, /\bcontinuité\b/i, /\bcontinue\b/i,
      /\basymptote\b/i, /\bextremum\b/i, /\bmaximum\b/i, /\bminimum\b/i
    ]
  },
  {
    name: 'Logarithme et exponentielle',
    keywords: [
      /\blogarithme\b/i, /\bln\s*\(/i, /\bexponentielle\b/i, /\bexp\s*\(/i
    ]
  },
  {
    name: 'Primitives, intégrales et équations différentielles',
    keywords: [
      /\bprimitive\b/i, /\bintégrale\b/i, /\bintégration\b/i, /\béquation différentielle\b/i,
      /\béquations différentielles\b/i, /\baires?\b/i, /\bencadrement d'aire\b/i
    ]
  },
  {
    name: 'Probabilités et loi binomiale',
    keywords: [
      /\bprobabilité\b/i, /\bprobabilités\b/i, /\barbre pondéré\b/i, /\bconditionnelle\b/i,
      /\bvariable aléatoire\b/i, /\bespérance\b/i, /\bvariance\b/i, /\bécart-type\b/i,
      /\bloi binomiale\b/i, /\bbernoulli\b/i, /\bloi des grands nombres\b/i,
      /\btchebychev\b/i, /\bbienaymé\b/i, /\bindépendant/i
    ]
  },
  {
    name: "Géométrie dans l'espace",
    keywords: [
      /\bespace\b/i, /\bvecteur\b/i, /\borthogonal/i, /\bproduit scalaire\b/i,
      /\bplan\b/i, /\breprésentation paramétrique\b/i, /\béquation cartésienne\b/i,
      /\bprojeté orthogonal\b/i, /\btétraèdre\b/i, /\bcube\b/i, /\bpavé\b/i,
      /\bcoplanaires\b/i, /\bnormal\b/i
    ]
  },
  {
    name: 'Dénombrement et combinatoire',
    keywords: [
      /\bdénombrement\b/i, /\bcombinaison\b/i, /\bpermutation\b/i, /\barrangement\b/i,
      /\bk-uplet\b/i, /\bcardinal\b/i, /\bpoids\b/i
    ]
  },
  {
    name: 'Algorithmique et Python',
    keywords: [
      /\bpython\b/i, /\balgorithme\b/i, /\bdef\s+[a-z_]/i, /\bwhile\b/i, /\breturn\b/i
    ]
  }
];

function classifyChapters(text) {
  const scores = [];
  for (const rule of CHAPTER_RULES) {
    let hits = 0;
    for (const rx of rule.keywords) {
      const m = text.match(new RegExp(rx.source, 'gi'));
      if (m) hits += m.length;
    }
    if (hits > 0) {
      scores.push({ name: rule.name, hits });
    }
  }
  scores.sort((a, b) => b.hits - a.hits);
  const chapters = scores.map(s => s.name);
  return {
    chapters: chapters.length > 0 ? chapters : ['Autre / Transversal'],
    primaryChapter: chapters.length > 0 ? chapters[0] : 'Autre / Transversal'
  };
}

function estimateDifficulty(text, points) {
  let score = 0;

  if (points !== null) {
    if (points <= 4) score += 1;
    else if (points <= 5.5) score += 2;
    else score += 3;
  } else {
    score += 2;
  }

  const subQuestions = (text.match(/(?:^|\n)\s*(?:\d+\.|[a-z]\))/g) || []).length;
  if (subQuestions >= 10) score += 2;
  else if (subQuestions >= 6) score += 1;

  const hasParts = /\bPartie\s+[B-D]\b/i.test(text);
  if (hasParts) score += 1;

  const proofHits = (text.match(/\b(démontrer|justifier|en déduire|conjecturer|montrer que)\b/gi) || []).length;
  if (proofHits >= 5) score += 1;

  let difficulty = 'Moyen';
  if (score <= 2) difficulty = 'Facile';
  else if (score >= 5) difficulty = 'Difficile';

  return { difficulty, questionCount: subQuestions };
}

function segmentExercises(fullText) {
  // Match lines like "EXERCICE 1", "Exercice 2", "EXERCICE N° 3", "Exercice 4 (5 points)"
  const regex = /(?:^|\n)\s*(EXERCICE\s*(?:N°\s*)?(\d+)[^\n]*)/gi;
  const matches = [];
  let match;
  while ((match = regex.exec(fullText)) !== null) {
    matches.push({
      index: match.index,
      header: match[1].trim(),
      number: parseInt(match[2], 10)
    });
  }

  if (matches.length === 0) {
    return [{
      number: 1,
      header: 'Sujet complet',
      text: fullText.trim()
    }];
  }

  const exercises = [];
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index;
    const end = i + 1 < matches.length ? matches[i + 1].index : fullText.length;
    const body = fullText.slice(start, end).trim();
    exercises.push({
      number: matches[i].number,
      header: matches[i].header,
      text: body
    });
  }
  return exercises;
}

function extractPoints(header, text) {
  const m = (header + '\n' + text.slice(0, 200)).match(/(\d+(?:[.,]\d+)?)\s*points?/i);
  if (!m) return null;
  return parseFloat(m[1].replace(',', '.'));
}

async function main() {
  const years = fs.readdirSync(SUJETS_DIR).filter(f => /^\d{4}$/.test(f)).sort();
  const allExercises = [];
  let totalFiles = 0;
  let failedFiles = 0;

  for (const year of years) {
    const yearDir = path.join(SUJETS_DIR, year);
    const files = fs.readdirSync(yearDir).filter(f => f.toLowerCase().endsWith('.pdf')).sort();

    for (const file of files) {
      totalFiles++;
      const filePath = path.join(yearDir, file);
      try {
        const dataBuffer = fs.readFileSync(filePath);
        const parser = new PDFParse({ data: dataBuffer });
        const parsed = await parser.getText();
        await parser.destroy();
        const segments = segmentExercises(parsed.text || '');

        for (const seg of segments) {
          const points = extractPoints(seg.header, seg.text);
          const { chapters, primaryChapter } = classifyChapters(seg.text);
          const { difficulty, questionCount } = estimateDifficulty(seg.text, points);

          allExercises.push({
            id: `${year}_${file.replace(/\.pdf$/i, '')}_ex${seg.number}`,
            year: parseInt(year, 10),
            file: `sujets/${year}/${file}`,
            exerciseNumber: seg.number,
            header: seg.header,
            points,
            primaryChapter,
            chapters,
            difficulty,
            questionCount,
            excerpt: seg.text.replace(/\s+/g, ' ').slice(0, 240) + '...',
            text: seg.text
          });
        }
      } catch (err) {
        failedFiles++;
        console.error(`Error parsing ${year}/${file}: ${err.message}`);
      }
    }
  }

  fs.writeFileSync(OUT_EXERCISES, JSON.stringify(allExercises, null, 2), 'utf8');

  const byYear = {};
  const byChapter = {};
  const byDifficulty = {};
  for (const ex of allExercises) {
    byYear[ex.year] = (byYear[ex.year] || 0) + 1;
    byChapter[ex.primaryChapter] = (byChapter[ex.primaryChapter] || 0) + 1;
    byDifficulty[ex.difficulty] = (byDifficulty[ex.difficulty] || 0) + 1;
  }

  const summary = {
    totalFiles,
    failedFiles,
    totalExercises: allExercises.length,
    byYear,
    byChapter,
    byDifficulty
  };
  fs.writeFileSync(OUT_SUMMARY, JSON.stringify(summary, null, 2), 'utf8');
  console.log(JSON.stringify(summary, null, 2));
}

main();
