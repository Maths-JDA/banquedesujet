const exercises = window.EXERCISES_DATA || [];

const searchInput = document.getElementById('search-input');
const chapterSelect = document.getElementById('chapter-select');
const difficultySelect = document.getElementById('difficulty-select');
const yearSelect = document.getElementById('year-select');
const centerSelect = document.getElementById('center-select');
const corrigeSelect = document.getElementById('corrige-select');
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

const DIFF_ORDER = { Facile: 1, Moyen: 2, Difficile: 3 };
const PAGE_SIZE = 60;

let currentFiltered = [];
let visibleCount = PAGE_SIZE;
let currentModalIndex = -1;
let showingCorrige = false;

let viewMode = localStorage.getItem('banquedesujet_view') || 'grid';
let darkMode = localStorage.getItem('banquedesujet_dark') === '1';

const ICON_SUN = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';
const ICON_MOON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
const ICON_STAR = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
const ICON_RETRY = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>';
const ICON_CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';

function applyTheme() {
  document.body.classList.toggle('dark', darkMode);
  themeBtn.innerHTML = darkMode ? ICON_SUN : ICON_MOON;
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
  const corr = corrigeSelect.value;
  const sortBy = sortSelect.value;

  currentFiltered = exercises.filter(ex => {
    if (ch && !ex.chapters.includes(ch)) return false;
    if (diff && ex.difficulty !== diff) return false;
    if (yr && String(ex.year) !== yr) return false;
    if (ctr && (ex.center || 'Autre') !== ctr) return false;
    if (corr === 'yes' && !ex.corrigePdf) return false;
    if (corr === 'no' && ex.corrigePdf) return false;
    if (q) {
      const hay = `${ex.title || ''} ${ex.header} ${ex.file} ${ex.primaryChapter} ${ex.center || ''} ${ex.text}`.toLowerCase();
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

    card.innerHTML = `
      <div class="card-main">
        <div class="card-top">
          <span class="badge badge-year">${ex.year}</span>
          <span class="badge badge-center">${ex.center || 'Autre'}</span>
          <span class="badge badge-${ex.difficulty}">${ex.difficulty}</span>
          ${ex.corrigePdf ? '<span class="badge badge-corrige">Corrigé</span>' : ''}
        </div>
        <h3 class="card-title"></h3>
        <div><span class="badge badge-chapter">${ex.primaryChapter}</span></div>
        <p class="card-excerpt"></p>
      </div>
      <div class="card-actions">
        <button class="btn-primary btn-open" type="button">Voir l'exo (PDF)</button>
        ${ex.corrigePdf ? `<a class="btn-secondary btn-corrige" href="${ex.corrigePdf}" target="_blank" rel="noopener">Corrigé</a>` : ''}
        ${ex.exoPdf ? `<button class="btn-download" title="Télécharger le PDF" aria-label="Télécharger le PDF" data-pdf="${ex.exoPdf}">Télécharger</button>` : ''}
      </div>
    `;

    card.querySelector('.card-title').textContent = ex.title || ex.header;
    card.querySelector('.card-excerpt').textContent = ex.summary || ex.excerpt;
    // Gestion du clic sur toute la carte (mobile) + bouton "Voir l'exo" conservé pour desktop
    card.addEventListener('click', (e) => {
      // Sur mobile, le clic sur la carte ouverte le modal (à l'exception des clics sur les liens internes)
      if (window.matchMedia('(max-width: 720px)').matches) {
        e.stopPropagation();
        openModalAt(idx);
      }
    });
    card.querySelector('.btn-open')?.addEventListener('click', (e) => {
      e.stopPropagation();
      openModalAt(idx);
    });
    card.querySelector('.btn-download')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const pdf = e.target.dataset.pdf;
      if (pdf) {
        const a = document.createElement('a');
        a.href = pdf;
        a.download = pdf.split('/').pop().replace('.pdf', '') || 'exercice';
        a.click();
      }
    });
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

  modalTitle.textContent = `${ex.title || ex.header}`;
  modalMeta.innerHTML = `
    <span class="badge badge-year">${ex.year}</span>
    <span class="badge badge-center">${ex.center || 'Autre'}</span>
    <span class="badge badge-${ex.difficulty}">${ex.difficulty}</span>
    ${ex.chapters.map(c => `<span class="badge badge-chapter">${c}</span>`).join('')}
  `;

  const exoUrl = ex.exoPdf || ex.file;
  modalPdfFrame.src = exoUrl;
  modalExoPdfLink.href = exoUrl;
  modalExoPdfLink.textContent = 'Ouvrir seul';
  modalPdfLink.href = ex.file;

  // Bouton de téléchargement dans le modal
  const modalDownloadBtn = document.getElementById('modal-download-btn');
  if (modalDownloadBtn) {
    modalDownloadBtn.dataset.pdf = ex.exoPdf || ex.file;
  }

  if (ex.corrigePdf) {
    modalCorrigeBtn.classList.remove('hidden');
    modalCorrigeBtn.textContent = 'Voir le corrigé';
  } else {
    modalCorrigeBtn.classList.add('hidden');
  }

  modalPrevBtn.disabled = idx === 0;
  modalNextBtn.disabled = idx === currentFiltered.length - 1;
  modal.classList.remove('hidden');
  document.body.classList.add('modal-open');
}

function closeModal() {
  modal.classList.add('hidden');
  modalPdfFrame.src = '';
  document.body.classList.remove('modal-open');
  currentModalIndex = -1;
}

// Events
searchInput.addEventListener('input', computeFiltered);
chapterSelect.addEventListener('change', computeFiltered);
difficultySelect.addEventListener('change', computeFiltered);
yearSelect.addEventListener('change', computeFiltered);
centerSelect.addEventListener('change', computeFiltered);
corrigeSelect.addEventListener('change', computeFiltered);
sortSelect.addEventListener('change', computeFiltered);

resetBtn.addEventListener('click', () => {
  searchInput.value = '';
  chapterSelect.value = '';
  difficultySelect.value = '';
  yearSelect.value = '';
  centerSelect.value = '';
  corrigeSelect.value = '';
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
  const currentUrl = showingCorrige ? ex.corrigePdf : (ex.exoPdf || ex.file);
  modalPdfFrame.src = currentUrl;
  modalExoPdfLink.href = currentUrl;
  modalExoPdfLink.textContent = showingCorrige ? 'Corrigé seul' : 'Ouvrir seul';
  modalCorrigeBtn.textContent = showingCorrige ? "Voir l'énoncé" : 'Voir le corrigé';
});

const modalDownloadBtn = document.getElementById('modal-download-btn');
if (modalDownloadBtn) {
  modalDownloadBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const pdf = modalDownloadBtn.dataset.pdf;
    if (pdf) {
      const a = document.createElement('a');
      a.href = pdf;
      a.download = pdf.split('/').pop().replace('.pdf', '') || 'exercice';
      a.click();
    }
  });
}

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

// Sur mobile, les filtres sont repliés par défaut pour laisser les exercices visibles.
if (window.matchMedia('(max-width: 720px)').matches) {
  filtersCard.classList.add('mobile-collapsed');
}
