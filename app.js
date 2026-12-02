const exercises = window.EXERCISES_DATA || [];

const searchInput = document.getElementById('search-input');
const chapterSelect = document.getElementById('chapter-select');
const difficultySelect = document.getElementById('difficulty-select');
const yearSelect = document.getElementById('year-select');
const centerSelect = document.getElementById('center-select');
const statusSelect = document.getElementById('status-select');
const sortSelect = document.getElementById('sort-select');
const resetBtn = document.getElementById('reset-btn');
const resultsGrid = document.getElementById('results-grid');
const statsPill = document.getElementById('stats-pill');
const loadMoreWrap = document.getElementById('load-more-wrap');
const loadMoreBtn = document.getElementById('load-more-btn');

const randomBtn = document.getElementById('random-btn');
const themeBtn = document.getElementById('theme-btn');
const toggleFiltersBtn = document.getElementById('toggle-filters-btn');
const filtersCard = document.getElementById('filters-card');
const viewGridBtn = document.getElementById('view-grid-btn');
const viewListBtn = document.getElementById('view-list-btn');

const modal = document.getElementById('modal');
const modalBackdrop = document.getElementById('modal-backdrop');
const modalClose = document.getElementById('modal-close');
const modalTitle = document.getElementById('modal-title');
const modalMeta = document.getElementById('modal-meta');
const modalPdfFrame = document.getElementById('modal-pdf-frame');
const modalExoPdfLink = document.getElementById('modal-exo-pdf-link');
const modalPdfLink = document.getElementById('modal-pdf-link');
const modalCorrigeBtn = document.getElementById('modal-corrige-btn');
const modalPrevBtn = document.getElementById('modal-prev-btn');
const modalNextBtn = document.getElementById('modal-next-btn');
const modalFavBtn = document.getElementById('modal-fav-btn');
const modalTodoBtn = document.getElementById('modal-todo-btn');
const modalDoneBtn = document.getElementById('modal-done-btn');

const DIFF_ORDER = { Facile: 1, Moyen: 2, Difficile: 3 };
const PAGE_SIZE = 60;

let currentFiltered = [];
let visibleCount = PAGE_SIZE;
let currentModalIndex = -1;
let showingCorrige = false;

// LocalStorage state
let progress = JSON.parse(localStorage.getItem('banquedesujet_progress') || '{}');
let viewMode = localStorage.getItem('banquedesujet_view') || 'grid';
let darkMode = localStorage.getItem('banquedesujet_dark') === '1';

function saveProgress() {
  localStorage.setItem('banquedesujet_progress', JSON.stringify(progress));
}

function getStatus(id) {
  return progress[id] || { fav: false, todo: false, done: false };
}

function toggleStatus(id, key) {
  const st = getStatus(id);
  st[key] = !st[key];
  if (key === 'done' && st.done) st.todo = false;
  if (key === 'todo' && st.todo) st.done = false;
  progress[id] = st;
  saveProgress();
  renderCards();
  if (currentModalIndex >= 0 && currentFiltered[currentModalIndex]?.id === id) {
    updateModalStatusButtons(id);
  }
}

function applyTheme() {
  document.body.classList.toggle('dark', darkMode);
  themeBtn.textContent = darkMode ? '☀️' : '🌙';
}

function applyViewMode() {
  resultsGrid.classList.toggle('list-view', viewMode === 'list');
  viewGridBtn.classList.toggle('active', viewMode === 'grid');
  viewListBtn.classList.toggle('active', viewMode === 'list');
}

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

  const centers = [...new Set(exercises.map(e => e.center || 'Autre'))].sort();
  for (const c of centers) {
    const opt = document.createElement('option');
    opt.value = c;
    opt.textContent = c;
    centerSelect.appendChild(opt);
  }
}

function computeFiltered() {
  const q = searchInput.value.trim().toLowerCase();
  const ch = chapterSelect.value;
  const diff = difficultySelect.value;
  const yr = yearSelect.value;
  const ctr = centerSelect.value;
  const stFilter = statusSelect.value;
  const sortBy = sortSelect.value;

  currentFiltered = exercises.filter(ex => {
    if (ch && !ex.chapters.includes(ch)) return false;
    if (diff && ex.difficulty !== diff) return false;
    if (yr && String(ex.year) !== yr) return false;
    if (ctr && (ex.center || 'Autre') !== ctr) return false;
    if (stFilter) {
      const st = getStatus(ex.id);
      if (stFilter === 'fav' && !st.fav) return false;
      if (stFilter === 'todo' && !st.todo) return false;
      if (stFilter === 'done' && !st.done) return false;
      if (stFilter === 'unseen' && (st.done || st.todo)) return false;
    }
    if (q) {
      const hay = `${ex.header} ${ex.file} ${ex.primaryChapter} ${ex.center || ''} ${ex.text}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  currentFiltered.sort((a, b) => {
    if (sortBy === 'year-desc') return b.year - a.year || a.exerciseNumber - b.exerciseNumber;
    if (sortBy === 'year-asc') return a.year - b.year || a.exerciseNumber - b.exerciseNumber;
    if (sortBy === 'diff-asc') return (DIFF_ORDER[a.difficulty] || 2) - (DIFF_ORDER[b.difficulty] || 2);
    if (sortBy === 'diff-desc') return (DIFF_ORDER[b.difficulty] || 2) - (DIFF_ORDER[a.difficulty] || 2);
    if (sortBy === 'points-desc') return (b.points || 0) - (a.points || 0);
    return 0;
  });

  visibleCount = PAGE_SIZE;
  renderCards();
}

function renderCards() {
  statsPill.textContent = `${currentFiltered.length} / ${exercises.length} exercices`;
  resultsGrid.innerHTML = '';

  const slice = currentFiltered.slice(0, visibleCount);
  const fragment = document.createDocumentFragment();

  slice.forEach((ex, idx) => {
    const card = document.createElement('article');
    card.className = 'card';
    const st = getStatus(ex.id);
    const pts = ex.points !== null ? ` • ${ex.points} pts` : '';

    card.innerHTML = `
      <div class="card-main">
        <div class="card-top">
          <span class="badge badge-year">${ex.year}${pts}</span>
          <span class="badge badge-center">${ex.center || 'Autre'}</span>
          <span class="badge badge-${ex.difficulty}">${ex.difficulty}</span>
        </div>
        <h3 class="card-title">${ex.header}</h3>
        <div><span class="badge badge-chapter">${ex.primaryChapter}</span></div>
        <div class="card-file">${ex.file}</div>
        <p class="card-excerpt"></p>
      </div>
      <div class="card-actions">
        <button class="btn-primary btn-open" type="button">Voir l'exo (PDF)</button>
        <button class="btn-status btn-fav ${st.fav ? 'active' : ''}" type="button" title="Favori">⭐</button>
        <button class="btn-status btn-todo ${st.todo ? 'active' : ''}" type="button" title="À revoir">🔁</button>
        <button class="btn-status btn-done ${st.done ? 'active' : ''}" type="button" title="Fait">✅</button>
      </div>
    `;

    card.querySelector('.card-excerpt').textContent = ex.excerpt;
    card.querySelector('.btn-open').addEventListener('click', () => openModalAt(idx));
    card.querySelector('.btn-fav').addEventListener('click', () => toggleStatus(ex.id, 'fav'));
    card.querySelector('.btn-todo').addEventListener('click', () => toggleStatus(ex.id, 'todo'));
    card.querySelector('.btn-done').addEventListener('click', () => toggleStatus(ex.id, 'done'));
    fragment.appendChild(card);
  });

  resultsGrid.appendChild(fragment);

  if (visibleCount < currentFiltered.length) {
    loadMoreWrap.classList.remove('hidden');
    loadMoreBtn.textContent = `Afficher plus (${currentFiltered.length - visibleCount} restants)`;
  } else {
    loadMoreWrap.classList.add('hidden');
  }
}

function updateModalStatusButtons(id) {
  const st = getStatus(id);
  modalFavBtn.classList.toggle('active', st.fav);
  modalTodoBtn.classList.toggle('active', st.todo);
  modalDoneBtn.classList.toggle('active', st.done);
}

function openModalAt(idx) {
  if (idx < 0 || idx >= currentFiltered.length) return;
  currentModalIndex = idx;
  showingCorrige = false;
  const ex = currentFiltered[idx];

  modalTitle.textContent = `${ex.header} (${ex.year} • ${ex.center || 'Autre'})`;
  modalMeta.innerHTML = `
    <span class="badge badge-${ex.difficulty}">${ex.difficulty}</span>
    ${ex.chapters.map(c => `<span class="badge badge-chapter">${c}</span>`).join('')}
  `;

  const exoUrl = ex.exoPdf || ex.file;
  modalPdfFrame.src = exoUrl;
  modalExoPdfLink.href = exoUrl;
  modalPdfLink.href = ex.file;

  if (ex.corrigePdf) {
    modalCorrigeBtn.classList.remove('hidden');
    modalCorrigeBtn.textContent = 'Voir le corrigé';
  } else {
    modalCorrigeBtn.classList.add('hidden');
  }

  modalPrevBtn.disabled = idx === 0;
  modalNextBtn.disabled = idx === currentFiltered.length - 1;
  updateModalStatusButtons(ex.id);
  modal.classList.remove('hidden');
}

function closeModal() {
  modal.classList.add('hidden');
  modalPdfFrame.src = '';
  currentModalIndex = -1;
}

// Events
searchInput.addEventListener('input', computeFiltered);
chapterSelect.addEventListener('change', computeFiltered);
difficultySelect.addEventListener('change', computeFiltered);
yearSelect.addEventListener('change', computeFiltered);
centerSelect.addEventListener('change', computeFiltered);
statusSelect.addEventListener('change', computeFiltered);
sortSelect.addEventListener('change', computeFiltered);

resetBtn.addEventListener('click', () => {
  searchInput.value = '';
  chapterSelect.value = '';
  difficultySelect.value = '';
  yearSelect.value = '';
  centerSelect.value = '';
  statusSelect.value = '';
  sortSelect.value = 'year-desc';
  computeFiltered();
});

loadMoreBtn.addEventListener('click', () => {
  visibleCount += PAGE_SIZE;
  renderCards();
});

randomBtn.addEventListener('click', () => {
  if (currentFiltered.length === 0) return;
  const idx = Math.floor(Math.random() * currentFiltered.length);
  openModalAt(idx);
});

themeBtn.addEventListener('click', () => {
  darkMode = !darkMode;
  localStorage.setItem('banquedesujet_dark', darkMode ? '1' : '0');
  applyTheme();
});

toggleFiltersBtn.addEventListener('click', () => {
  filtersCard.classList.toggle('mobile-collapsed');
});

viewGridBtn.addEventListener('click', () => {
  viewMode = 'grid';
  localStorage.setItem('banquedesujet_view', viewMode);
  applyViewMode();
});

viewListBtn.addEventListener('click', () => {
  viewMode = 'list';
  localStorage.setItem('banquedesujet_view', viewMode);
  applyViewMode();
});

modalPrevBtn.addEventListener('click', () => openModalAt(currentModalIndex - 1));
modalNextBtn.addEventListener('click', () => openModalAt(currentModalIndex + 1));

modalCorrigeBtn.addEventListener('click', () => {
  const ex = currentFiltered[currentModalIndex];
  if (!ex || !ex.corrigePdf) return;
  showingCorrige = !showingCorrige;
  modalPdfFrame.src = showingCorrige ? ex.corrigePdf : (ex.exoPdf || ex.file);
  modalCorrigeBtn.textContent = showingCorrige ? "Voir l'énoncé" : 'Voir le corrigé';
});

modalFavBtn.addEventListener('click', () => {
  if (currentModalIndex >= 0) toggleStatus(currentFiltered[currentModalIndex].id, 'fav');
});
modalTodoBtn.addEventListener('click', () => {
  if (currentModalIndex >= 0) toggleStatus(currentFiltered[currentModalIndex].id, 'todo');
});
modalDoneBtn.addEventListener('click', () => {
  if (currentModalIndex >= 0) toggleStatus(currentFiltered[currentModalIndex].id, 'done');
});

modalBackdrop.addEventListener('click', closeModal);
modalClose.addEventListener('click', closeModal);
document.addEventListener('keydown', e => {
  if (modal.classList.contains('hidden')) return;
  if (e.key === 'Escape') closeModal();
  if (e.key === 'ArrowLeft') openModalAt(currentModalIndex - 1);
  if (e.key === 'ArrowRight') openModalAt(currentModalIndex + 1);
});

applyTheme();
applyViewMode();
initFilters();
computeFiltered();
