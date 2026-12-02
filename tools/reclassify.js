const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const EX_JSON = path.join(ROOT, 'exercises.json');
const EX_DATA_JS = path.join(ROOT, 'exercises-data.js');
const OUT_SUMMARY = path.join(ROOT, 'summary.json');

const CHAPTER_RULES = [
  {
    name: 'Suites numériques et récurrence',
    keywords: [
      /\bsuite\b/i, /\bu_n\b/i, /\bv_n\b/i, /\brécurrence\b/i, /\bconvergence\b/i,
      /\bconvergente\b/i, /\bdivergente\b/i, /\bmajorée\b/i, /\bminorée\b/i,
      /\bgéométrique\b/i, /\barithmétique\b/i, /\bmonotone\b/i, /\braison\b/i
    ]
  },
  {
    name: 'Limites et continuité (TVI)',
    keywords: [
      /\bvaleurs intermédiaires\b/i, /\bcontinuité\b/i, /\bcontinue\b/i,
      /\basymptote\b/i, /\blimite\b/i, /\blim\b/i, /\btend vers\b/i
    ]
  },
  {
    name: 'Dérivation et convexité',
    keywords: [
      /\bdérivée\b/i, /\bdérivable\b/i, /\bvariation\b/i, /\btangente\b/i,
      /\bconvexité\b/i, /\bconvexe\b/i, /\bconcave\b/i, /\binflexion\b/i,
      /\bextremum\b/i, /\bmaximum\b/i, /\bminimum\b/i
    ]
  },
  {
    name: 'Logarithme népérien',
    keywords: [/\blogarithme\b/i, /\bln\s*\(/i, /\bln\s+[a-z]/i]
  },
  {
    name: 'Fonction exponentielle',
    keywords: [/\bexponentielle\b/i, /\bexp\s*\(/i, /\be\^/i]
  },
  {
    name: 'Équations différentielles',
    keywords: [/\béquation différentielle\b/i, /\béquations différentielles\b/i, /\by'\s*=/i]
  },
  {
    name: 'Primitives et intégrales',
    keywords: [/\bprimitive\b/i, /\bintégrale\b/i, /\bintégration\b/i, /\baires?\b/i]
  },
  {
    name: 'Probabilités conditionnelles et indépendance',
    keywords: [
      /\bprobabilité\b/i, /\bprobabilités\b/i, /\barbre pondéré\b/i,
      /\bconditionnelle\b/i, /\bindépendant/i, /\bsachant\b/i, /\bpartition\b/i
    ]
  },
  {
    name: 'Loi binomiale et loi des grands nombres',
    keywords: [
      /\bloi binomiale\b/i, /\bbernoulli\b/i, /\bloi des grands nombres\b/i,
      /\btchebychev\b/i, /\bbienaymé\b/i, /\bespérance\b/i, /\bvariance\b/i, /\bécart-type\b/i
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
    keywords: [/\bdénombrement\b/i, /\bcombinaison\b/i, /\bpermutation\b/i, /\barrangement\b/i, /\bk-uplet\b/i, /\bcardinal\b/i]
  },
  {
    name: 'Algorithmique et Python',
    keywords: [/\bpython\b/i, /\balgorithme\b/i, /\bdef\s+[a-z_]/i, /\bwhile\b/i, /\breturn\b/i]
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
    if (hits > 0) scores.push({ name: rule.name, hits });
  }
  scores.sort((a, b) => b.hits - a.hits);
  const chapters = scores.map(s => s.name);
  return {
    chapters: chapters.length > 0 ? chapters : ['Autre / Transversal'],
    primaryChapter: chapters.length > 0 ? chapters[0] : 'Autre / Transversal'
  };
}

const exercises = JSON.parse(fs.readFileSync(EX_JSON, 'utf8'));
const byYear = {};
const byChapter = {};
const byDifficulty = {};

for (const ex of exercises) {
  const { chapters, primaryChapter } = classifyChapters(ex.text || '');
  ex.chapters = chapters;
  ex.primaryChapter = primaryChapter;

  byYear[ex.year] = (byYear[ex.year] || 0) + 1;
  byChapter[ex.primaryChapter] = (byChapter[ex.primaryChapter] || 0) + 1;
  byDifficulty[ex.difficulty] = (byDifficulty[ex.difficulty] || 0) + 1;
}

fs.writeFileSync(EX_JSON, JSON.stringify(exercises, null, 2), 'utf8');
fs.writeFileSync(EX_DATA_JS, 'window.EXERCISES_DATA = ' + JSON.stringify(exercises) + ';', 'utf8');

const summary = {
  totalExercises: exercises.length,
  byYear,
  byChapter,
  byDifficulty
};
fs.writeFileSync(OUT_SUMMARY, JSON.stringify(summary, null, 2), 'utf8');
console.log(JSON.stringify(summary.byChapter, null, 2));
