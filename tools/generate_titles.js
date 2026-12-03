// Génère un titre unique par exercice à partir du début de son énoncé.
// Remplace les titres génériques du type « EXERCICE 1 5 points ».
// Usage : node tools/generate_titles.js

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const EX_JSON = path.join(ROOT, 'exercises.json');
const EX_DATA_JS = path.join(ROOT, 'exercises-data.js');

// Phrases purement administratives : jamais utilisées comme titre.
const BOILERPLATE = [
  /^commun (à|aux) (tous les|tous) candidats\b/i,
  /^les? (?:\w+\s+){0,3}parties? .*(indépendantes?|indépendamment)/i,
  /^les? questions? .*(indépendantes?|indépendamment)/i,
  /^cet exercice est un questionnaire à choix multiples?/i,
  /^pour (chacune des|chaque) (questions?|affirmations?)/i,
  /^une réponse exacte rapporte/i,
  /^une réponse fausse/i,
  /^aucune justification/i,
  /^le candidat recopiera/i,
  /^pour répondre, indiquer/i,
  /^les probabilités demandées/i,
  /^principaux domaines abordés/i,
  /^on vous demandera de/i,
  /^l’utilisation de la calculatrice/i,
  /^--?\s*\d+\s*of\s*\d+/i,
  /^baccalauréat\b/i,
  /^(asie|amérique|polynésie|métropole|madagascar|la réunion|antilles|suède)\s+\d/i,
  /^sujet\s+\d/i,
  /^partie\s+[a-z]\b/i,
  // Consignes de correction : jamais un résumé de l'énoncé.
  /^en (déduire|conclure|utilisant|calculant|déduisant|admettant|effet|fin\b)/i,
  /^(démontrer|montrer|justifier|calculer|déterminer|répondre|donner|préciser|vérifier|résoudre|étudier|tracer|construire|prouver|indiquer|compléter|établir|trouver|dire|expliquer)\b/i,
  /^une réponse (incorrecte|inexacte|non argumentée|fausse|exacte)/i,
  /^toute absence de justification/i,
  /^on (demande|vous demande|attend) de\b/i,
  /^les réponses? (attendues?|sont)/i,
  /^le candidat (indiquera|recopiera|devra)/i,
  /^cet exercice (contient|comporte|porte)/i,
  /^les traces de recherche/i,
  /^sur le graphique en annexe/i,
  /^centres? étrangers\b/i,
  /^amérique du (nord|sud)\b/i,
  /^nouvelle[- ]calédonie\b/i,
  /.*of\s*\d+\s*--/i,
  /.*A\.\s*P\.\s*M\.\s*E\.\s*P\./i,
];

// Introductions correctes mais trop génériques : utilisées seulement en dernier recours.
const LOW_PRIORITY = [
  /^(dans|dans un) repère\b/i,
  /^l’espace est rapporté/i,
  /^le plan est rapporté/i,
  /^on se place dans\b/i,
  /^on note\b/i,
  /^on admet\b/i,
  /^on suppose\b/i,
  /^on donne\b/i,
  /^soit\b/i,
  /^dans la suite de l’exercice/i,
  /^la figure (ci-dessous|ci-contre)/i,
  /^le document (ci-dessous|ci-contre)/i,
];

const GOOD_STARTERS = [
  /^on (s’intéresse|s'intéresse|étudie|cherche|considère|propose)\b/i,
  /^(un|une|le|la|les|ce|cet|cette|ces|il|elle|au cours|à la suite|afin|dans|en|sur)\b/i,
];

function normalize(text) {
  let t = (text || '').replace(/\r/g, '');
  // Recolle les mots coupés en fin de ligne par le PDF : « trai-\ntements ».
  t = t.replace(/([A-Za-zÀ-ÿ0-9])-\s*\n\s*([a-zà-ÿ])/g, '$1$2');
  t = t.replace(/\s*\n\s*/g, ' ');
  t = t.replace(/[\t\u00a0\u2009]+/g, ' ');
  return t.replace(/\s{2,}/g, ' ').trim();
}

function splitSentences(t) {
  return t.split(/(?<=[.!?])\s+(?=["«(]?[A-ZÀ-Þ0-9])/).map(s => s.trim()).filter(Boolean);
}

function cleanSegment(s) {
  return s
    .replace(/^\s*(?:[•▪◦\-–]\s*|\d+\s*[.)]\s*|[a-d]\s*[.)]\s*)+/i, '')
    .replace(/^commun (à|aux) (tous les|tous) candidats[\s.,;:]*/i, '')
    .replace(/^thème\s*:[^.]{0,60}?(?=\s+(?:On|Dans|Le|La|Les|Un|Une|Il|Cet|Cette|À|Au|En)\b|[.])\s*/i, '')
    .replace(/[.;,]\s*[a-d]\s*$/i, '')
    .replace(/--?\s*\d+\s*of\s*\d+\s*/gi, '')
    .replace(/[\s•▪◦]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isStructural(s) {
  return /^(?:[a-d][.)]\s*$|\d+[.)]\s*$|•|◦|--?\s*\d+\s*of\s*\d+|A\.?\s*$|B\.?\s*$|C\.?\s*$|D\.?\s*$)/i.test(s)
    || /^[A-Z]\(\s*[-\d\s;]+\)$/.test(s)
    || /^[A-ZÀ-Þ]\s*\(.*\)\s*$/.test(s) && s.length < 20;
}

function score(s) {
  let n = 0;
  if (GOOD_STARTERS.some(rx => rx.test(s))) n += 60;
  if (LOW_PRIORITY.some(rx => rx.test(s))) n -= 45;
  if (s.length >= 40 && s.length <= 160) n += 20;
  else if (s.length < 30) n -= 20;
  else n -= 8;
  if (/[==]/.test(s)) n -= 10;
  return n;
}

function truncate(s, max) {
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const space = cut.lastIndexOf(' ');
  const kept = (space > max * 0.55 ? cut.slice(0, space) : cut).replace(/[\s•▪◦,;:]+$/, '');
  return kept + '…';
}

function buildBaseTitle(ex, max) {
  const raw = (ex.text || ex.excerpt || '')
    .split(/\r?\n/)
    .filter(line => !/^\s*thème\s*:/i.test(line))
    .join('\n');
  let text = normalize(raw);
  // Retire la ligne d'en-tête (« EXERCICE 1 5 points »...) placée en tête du texte brut.
  text = text.replace(/^exercice\s+\d+\b.*?(?<=points?)\b[\s.,;:()]*/i, '');
  text = text.replace(new RegExp('^' + (ex.header || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[\\s.,;:]*', 'i'), '');

  const segments = splitSentences(text)
    .map(cleanSegment)
    .filter(s => s.length >= 18 && !BOILERPLATE.some(rx => rx.test(s)) && !isStructural(s));

  let candidates = segments.filter(s => !LOW_PRIORITY.some(rx => rx.test(s)));
  if (candidates.length === 0) candidates = segments;
  if (candidates.length === 0) return ex.summary || ex.primaryChapter || 'Exercice';

  let best = candidates[0];
  let bestScore = score(best);
  for (const s of candidates.slice(1)) {
    const sc = score(s);
    if (sc > bestScore) {
      best = s;
      bestScore = sc;
    }
  }

  best = best.replace(/[\s.;,:]+$/, '');
  best = best.charAt(0).toUpperCase() + best.slice(1);
  return truncate(best, max);
}

function contextSuffix(ex) {
  const center = ex.center && ex.center !== 'Sujet 0 / Année' ? ex.center : null;
  return center
    ? `${ex.year} · ${center} · ex. ${ex.exerciseNumber}`
    : `${ex.year} · ex. ${ex.exerciseNumber}`;
}

const exercises = JSON.parse(fs.readFileSync(EX_JSON, 'utf8'));
const used = new Map();

for (const ex of exercises) {
  const base = buildBaseTitle(ex, 88);
  let title = base;
  if (used.has(title)) {
    const shortBase = buildBaseTitle(ex, 62);
    const withContext = `${shortBase} — ${contextSuffix(ex)}`;
    title = used.has(withContext) ? `${withContext} (${(used.get(withContext) || 0) + 1})` : withContext;
  }
  while (used.has(title)) {
    const n = Number(title.match(/\((\d+)\)$/)?.[1] || 1) + 1;
    title = title.replace(/\(\d+\)$/, '') + ` (${n})`;
  }
  used.set(title, (used.get(title) || 0) + 1);
  ex.title = title;
}

fs.writeFileSync(EX_JSON, JSON.stringify(exercises, null, 2) + '\n', 'utf8');
fs.writeFileSync(EX_DATA_JS, 'window.EXERCISES_DATA = ' + JSON.stringify(exercises) + ';', 'utf8');
console.log(`Generated ${new Set(exercises.map(e => e.title)).size} unique titles for ${exercises.length} exercises.`);
