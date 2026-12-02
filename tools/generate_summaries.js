const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const EX_JSON = path.join(ROOT, 'exercises.json');
const EX_DATA_JS = path.join(ROOT, 'exercises-data.js');

const NOTIONS = [
  [/\brécurrence\b/i, 'démonstration par récurrence'],
  [/\bconvergence\b|\bconvergente\b/i, 'étude de convergence'],
  [/\blimite\b/i, 'calcul de limites'],
  [/\btangente\b/i, 'équation de tangente'],
  [/\bconvexité\b|\bconvexe\b|\binflexion\b/i, 'convexité et point d’inflexion'],
  [/\bvaleurs intermédiaires\b/i, 'théorème des valeurs intermédiaires'],
  [/\bdérivée\b|\bvariation\b/i, 'dérivation et variations'],
  [/\blogarithme\b|\bln\s*\(/i, 'fonction logarithme'],
  [/\bexponentielle\b|\bexp\s*\(/i, 'fonction exponentielle'],
  [/\bintégrale\b|\bprimitive\b/i, 'primitives et calcul intégral'],
  [/\béquation différentielle\b/i, 'équation différentielle'],
  [/\barbre pondéré\b/i, 'arbre pondéré'],
  [/\bconditionnelle\b|\bsachant\b/i, 'probabilités conditionnelles'],
  [/\bloi binomiale\b/i, 'loi binomiale'],
  [/\bloi des grands nombres\b|\btchebychev\b/i, 'loi des grands nombres / Tchebychev'],
  [/\bespérance\b/i, 'espérance mathématique'],
  [/\bproduit scalaire\b|\borthogonal/i, 'orthogonalité et produit scalaire'],
  [/\breprésentation paramétrique\b/i, 'représentation paramétrique de droite'],
  [/\béquation cartésienne\b/i, 'équation cartésienne de plan'],
  [/\bprojeté orthogonal\b/i, 'projeté orthogonal'],
  [/\bpython\b|\bdef\s+[a-z_]/i, 'script Python']
];

function buildSummary(ex) {
  const txt = ex.text || '';
  const found = [];
  for (const [rx, label] of NOTIONS) {
    if (rx.test(txt)) {
      found.push(label);
      if (found.length >= 3) break;
    }
  }
  if (found.length > 0) {
    const first = found[0].charAt(0).toUpperCase() + found[0].slice(1);
    return [first, ...found.slice(1)].join(', ') + '.';
  }
  return `${ex.primaryChapter}.`;
}

const exercises = JSON.parse(fs.readFileSync(EX_JSON, 'utf8'));
for (const ex of exercises) {
  ex.summary = buildSummary(ex);
}

fs.writeFileSync(EX_JSON, JSON.stringify(exercises, null, 2), 'utf8');
fs.writeFileSync(EX_DATA_JS, 'window.EXERCISES_DATA = ' + JSON.stringify(exercises) + ';', 'utf8');
console.log(`Generated summaries for ${exercises.length} exercises.`);
