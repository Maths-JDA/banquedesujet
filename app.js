const exercises = window.EXERCISES_DATA || [];

const searchInput = document.getElementById('search-input');
const chapterSelect = document.getElementById('chapter-select');
const difficultySelect = document.getElementById('difficulty-select');
const yearSelect = document.getElementById('year-select');
const sortSelect = document.getElementById('sort-select');
const resetBtn = document.getElementById('reset-btn');
const resultsGrid = document.getElementById('results-grid');
const statsPill = document.getElementById('stats-pill');

const modal = document.getElementById('modal');
const modalBackdrop = document.getElementById('modal-backdrop');
const modalClose = document.getElementById('modal-close');
const modalTitle = document.getElementById('modal-title');
const modalMeta = document.getElementById('modal-meta');
const modalPdfFrame = document.getElementById('modal-pdf-frame');
const modalExoPdfLink = document.getElementById('modal-exo-pdf-link');
const modalPdfLink = document.getElementById('modal-pdf-link');

const DIFF_ORDER = { Facile: 1, Moyen: 2, Difficile: 3 };

function initFilters() {
  const chapters = [...new Set(exercises.map(e => e.primaryChapter))].sort();
  for (const ch of chapters) {
    const opt = document.createElement('option');
    opt.value = ch;
    opt.textContent = ch;
    chapterSelect.appendChild(opt);
  }

  const years = [...new Set(exercises.map(e => e.year))].sort((a, b) => b - a);
  for (const y of years) {
    const opt = document.createElement('option');
    opt.value = String(y);
    opt.textContent = String(y);
    yearSelect.appendChild(opt);
  }
}

function render() {
  const q = searchInput.value.trim().toLowerCase();
  const ch = chapterSelect.value;
  const diff = difficultySelect.value;
  const yr = yearSelect.value;
  const sortBy = sortSelect.value;

  let filtered = exercises.filter(ex => {
    if (ch && !ex.chapters.includes(ch)) return false;
    if (diff && ex.difficulty !== diff) return false;
    if (yr && String(ex.year) !== yr) return false;
    if (q) {
      const hay = `${ex.header} ${ex.file} ${ex.primaryChapter} ${ex.text}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (sortBy === 'year-desc') return b.year - a.year || a.exerciseNumber - b.exerciseNumber;
    if (sortBy === 'year-asc') return a.year - b.year || a.exerciseNumber - b.exerciseNumber;
    if (sortBy === 'diff-asc') return (DIFF_ORDER[a.difficulty] || 2) - (DIFF_ORDER[b.difficulty] || 2);
    if (sortBy === 'diff-desc') return (DIFF_ORDER[b.difficulty] || 2) - (DIFF_ORDER[a.difficulty] || 2);
    if (sortBy === 'points-desc') return (b.points || 0) - (a.points || 0);
    return 0;
  });

  statsPill.textContent = `${filtered.length} / ${exercises.length} exercices`;
  resultsGrid.innerHTML = '';

  const fragment = document.createDocumentFragment();
  for (const ex of filtered.slice(0, 150)) {
    const card = document.createElement('article');
    card.className = 'card';

    const pts = ex.points !== null ? ` • ${ex.points} pts` : '';
    card.innerHTML = `
      <div class="card-top">
        <span class="badge badge-year">${ex.year}${pts}</span>
        <span class="badge badge-${ex.difficulty}">${ex.difficulty}</span>
      </div>
      <h3 class="card-title">${ex.header}</h3>
      <div><span class="badge badge-chapter">${ex.primaryChapter}</span></div>
      <div class="card-file">${ex.file}</div>
      <p class="card-excerpt"></p>
      <div class="card-actions">
        <button class="btn-primary btn-open" type="button">Voir l'énoncé</button>
        <a class="btn-secondary" href="${ex.file}" target="_blank" rel="noopener">PDF</a>
      </div>
    `;
    card.querySelector('.card-excerpt').textContent = ex.excerpt;
    card.querySelector('.btn-open').addEventListener('click', () => openModal(ex));
    fragment.appendChild(card);
  }

  if (filtered.length > 150) {
    const notice = document.createElement('p');
    notice.style.gridColumn = '1 / -1';
    notice.style.color = '#5c6b80';
    notice.textContent = `Affichage limité aux 150 premiers résultats sur ${filtered.length}. Affinez les filtres pour voir le reste.`;
    fragment.appendChild(notice);
  }

  resultsGrid.appendChild(fragment);
}

function cleanExerciseText(raw) {
  return raw
    .replace(/--\s*\d+\s+of\s+\d+\s*--/gi, '')
    .replace(/Baccalauréat\s+général[^\n]*/gi, '')
    .replace(/A\.\s*P\.\s*M\.\s*E\.\s*P\.[^\n]*/gi, '')
    .replace(/Page\s+\d+\s*\/\s*\d+/gi, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function formatExerciseHtml(raw) {
  const cleaned = cleanExerciseText(raw);
  const lines = cleaned.split(/\r?\n/);
  const parts = [];
  let buffer = [];

  const flush = () => {
    if (buffer.length > 0) {
      const p = document.createElement('p');
      p.textContent = buffer.join(' ').replace(/\s+/g, ' ').trim();
      if (p.textContent) parts.push(p);
      buffer = [];
    }
  };

  for (const line of lines) {
    const t = line.trim();
    if (!t) {
      flush();
      continue;
    }
    if (/^Partie\s+[A-Z0-9]+/i.test(t)) {
      flush();
      const h = document.createElement('div');
      h.className = 'exo-part';
      h.textContent = t;
      parts.push(h);
    } else if (/^(?:\d+\.|[a-z]\))\s+/i.test(t)) {
      flush();
      const q = document.createElement('div');
      q.className = 'exo-q';
      q.textContent = t;
      parts.push(q);
    } else {
      buffer.push(t);
    }
  }
  flush();
  return parts;
}

function openModal(ex) {
  modalTitle.textContent = `${ex.header} (${ex.year})`;
  modalMeta.innerHTML = `
    <span class="badge badge-${ex.difficulty}">${ex.difficulty}</span>
    ${ex.chapters.map(c => `<span class="badge badge-chapter">${c}</span>`).join('')}
  `;
  const exoUrl = ex.exoPdf || ex.file;
  modalPdfFrame.src = exoUrl;
  modalExoPdfLink.href = exoUrl;
  modalPdfLink.href = ex.file;
  modal.classList.remove('hidden');
}

function closeModal() {
  modal.classList.add('hidden');
  modalPdfFrame.src = '';
}

searchInput.addEventListener('input', render);
chapterSelect.addEventListener('change', render);
difficultySelect.addEventListener('change', render);
yearSelect.addEventListener('change', render);
sortSelect.addEventListener('change', render);
resetBtn.addEventListener('click', () => {
  searchInput.value = '';
  chapterSelect.value = '';
  difficultySelect.value = '';
  yearSelect.value = '';
  sortSelect.value = 'year-desc';
  render();
});

modalBackdrop.addEventListener('click', closeModal);
modalClose.addEventListener('click', closeModal);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
});

initFilters();
render();
