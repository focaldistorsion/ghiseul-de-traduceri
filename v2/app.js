'use strict';

// Ticket number on the hero receipt
const ticketNumber = document.querySelector('#ticket-number');
if (ticketNumber) {
  const num = Math.floor(Math.random() * 9000) + 1000;
  ticketNumber.textContent = `nr. ${num}`;
}

// Accessible mobile navigation drawer
const menuToggle = document.querySelector('#menu-toggle');
const mainNav = document.querySelector('#main-nav');

function closeNav() {
  if (!menuToggle || !mainNav) return;
  mainNav.classList.remove('is-open');
  menuToggle.setAttribute('aria-expanded', 'false');
}

if (menuToggle && mainNav) {
  menuToggle.addEventListener('click', () => {
    const isOpen = mainNav.classList.toggle('is-open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
  });

  mainNav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', closeNav);
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeNav();
  });
}

// About modal
const aboutModal = document.querySelector('#about');
const aboutOpen = document.querySelector('#about-open');
const aboutClose = document.querySelector('#about-close');

if (aboutModal && aboutOpen && aboutClose) {
  aboutOpen.addEventListener('click', () => aboutModal.showModal());
  aboutClose.addEventListener('click', () => aboutModal.close());
  aboutModal.addEventListener('click', event => {
    if (event.target === aboutModal) aboutModal.close();
  });
}

// Register table filter tabs (#tarife)
const filterButtons = [...document.querySelectorAll('.lang-tab[data-filter]')];
const registerRows = [...document.querySelectorAll('#register-body tr[data-lang]')];
const registerCount = document.querySelector('#register-count');

function applyRegisterFilter(filter) {
  let visibleCount = 0;
  registerRows.forEach(row => {
    const langs = (row.dataset.lang || '').split(/\s+/);
    const match = filter === 'all' || langs.includes(filter);
    row.hidden = !match;
    if (match) visibleCount += 1;
  });

  filterButtons.forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.dataset.filter === filter));
  });

  if (registerCount) {
    registerCount.textContent =
      visibleCount === 1 ? '1 tip de document' : `${visibleCount} tipuri de documente`;
  }
}

filterButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    applyRegisterFilter(btn.dataset.filter || 'all');
  });
});

// Interactive "Fișa dosarului tău" estimator (#fisa)
const CATALOG = {
  de: {
    defaults: ['teil1', 'teil2', 'kaufvertrag'],
    docs: [
      { id: 'teil1', label: 'Brief mic (Teil I)', orig: 'Zulassungsbescheinigung I', price: 45 },
      { id: 'teil2', label: 'Brief mare (Teil II)', orig: 'Zulassungsbescheinigung II', price: 45 },
      { id: 'kaufvertrag', label: 'Contract / Factură', orig: 'Kaufvertrag / Rechnung', price: 45 },
      { id: 'coc_de', label: 'Certificat conformitate (COC)', orig: 'EG-Übereinstimmung', price: 80 },
      { id: 'tuv', label: 'Inspecție tehnică', orig: 'TÜV / DEKRA / §57a', price: 45 },
      { id: 'export_de', label: 'Export / Radiere', orig: 'Abmeldebescheinigung', price: 40 }
    ]
  },
  en: {
    defaults: ['v5c', 'invoice_en'],
    docs: [
      { id: 'v5c', label: 'Certificat de înmatriculare UK', orig: 'V5C Certificate', price: 70 },
      { id: 'invoice_en', label: 'Factură achiziție / licitație', orig: 'Invoice / Bill of Sale', price: 40 },
      { id: 'coc_en', label: 'Certificat conformitate (COC)', orig: 'Certificate of Conformity', price: 80 },
      { id: 'export_en', label: 'Certificat export / radiere', orig: 'Export Certificate', price: 40 }
    ]
  }
};

const DEST_NOTES = {
  rar: 'Pentru RAR se solicită de regulă documentele vehiculului și, după caz, certificatul de conformitate (COC). Confirmă cerința exactă la programare.',
  ditl: 'Pentru Taxe locale (DITL) se cere uzual documentul de proprietate (contract sau factură) și actele vehiculului.',
  drpciv: 'Pentru Înmatriculări (DRPCIV) pregătește dosarul complet solicitat pentru situația ta; verifică forma acceptată cu instituția.',
  all: 'Nu e nevoie să știi dinainte fiecare cerință: trimite pozele actelor și te ghidăm gratuit înainte de confirmare.'
};

const fisaDocsList = document.querySelector('#fisa-docs-list');
const fisaTotal = document.querySelector('#fisa-total');
const fisaContext = document.querySelector('#fisa-context');
const fisaCta = document.querySelector('#fisa-cta');
const fisaLangButtons = [...document.querySelectorAll('[data-fisa-lang]')];
const fisaDestButtons = [...document.querySelectorAll('[data-fisa-dest]')];

const fisaState = {
  lang: 'de',
  selected: new Set(CATALOG.de.defaults),
  dest: 'all'
};

function computeFisaEstimate() {
  const catalogDocs = CATALOG[fisaState.lang].docs;
  const selectedIds = catalogDocs.filter(doc => fisaState.selected.has(doc.id));

  let total = selectedIds.reduce((sum, doc) => sum + doc.price, 0);
  let bundleApplied = false;

  // Apply bundle starting price (85 lei instead of 90 lei) when both Teil I and Teil II are selected
  if (fisaState.lang === 'de' && fisaState.selected.has('teil1') && fisaState.selected.has('teil2')) {
    total -= 5;
    bundleApplied = true;
  }

  return { selectedIds, total, bundleApplied };
}

function updateFisaSummary() {
  const { selectedIds, total, bundleApplied } = computeFisaEstimate();

  if (fisaTotal) {
    fisaTotal.textContent = selectedIds.length ? `de la ${total} lei` : '— selectează cel puțin un act';
  }

  if (fisaContext) {
    const countLabel =
      selectedIds.length === 0
        ? 'Nu ai selectat încă niciun document.'
        : selectedIds.length === 1
          ? 'Ai selectat 1 document.'
          : `Ai selectat ${selectedIds.length} documente.`;

    const bundleNote = bundleApplied
      ? ' Pachetul Brief mic + Brief mare este calculat la tariful orientativ de la 85 lei.'
      : '';

    fisaContext.textContent = `${countLabel}${bundleNote} ${DEST_NOTES[fisaState.dest]}`;
  }

  if (fisaCta) {
    const params = new URLSearchParams();
    params.set('lang', fisaState.lang);
    if (selectedIds.length) {
      params.set('docs', selectedIds.map(d => d.id).join(','));
    }
    params.set('dest', fisaState.dest);
    fisaCta.href = `comanda.html?${params.toString()}`;
  }
}

function renderFisaChecklist() {
  if (!fisaDocsList) return;
  const docs = CATALOG[fisaState.lang].docs;
  const nodes = docs.map(doc => {
    const label = document.createElement('label');
    const checked = fisaState.selected.has(doc.id);
    label.className = checked ? 'doc-check is-selected' : 'doc-check';

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.value = doc.id;
    input.checked = checked;

    input.addEventListener('change', () => {
      if (input.checked) {
        fisaState.selected.add(doc.id);
      } else {
        fisaState.selected.delete(doc.id);
      }
      label.classList.toggle('is-selected', input.checked);
      updateFisaSummary();
    });

    const body = document.createElement('span');
    body.className = 'doc-check-body';

    const name = document.createElement('span');
    name.className = 'doc-check-name';
    name.textContent = doc.label;

    const meta = document.createElement('span');
    meta.className = 'doc-check-meta';

    const orig = document.createElement('span');
    orig.textContent = doc.orig;

    const price = document.createElement('span');
    price.className = 'doc-check-price';
    price.textContent = `de la ${doc.price} lei`;

    meta.append(orig, price);
    body.append(name, meta);
    label.append(input, body);
    return label;
  });

  fisaDocsList.replaceChildren(...nodes);
}

fisaLangButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    const nextLang = btn.dataset.fisaLang;
    if (!nextLang || !CATALOG[nextLang] || nextLang === fisaState.lang) return;
    fisaState.lang = nextLang;
    fisaState.selected = new Set(CATALOG[nextLang].defaults);
    fisaLangButtons.forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.fisaLang === nextLang));
    });
    renderFisaChecklist();
    updateFisaSummary();
  });
});

fisaDestButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    const nextDest = btn.dataset.fisaDest;
    if (!nextDest || !DEST_NOTES[nextDest]) return;
    fisaState.dest = nextDest;
    fisaDestButtons.forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.fisaDest === nextDest));
    });
    updateFisaSummary();
  });
});

if (fisaDocsList) {
  renderFisaChecklist();
  updateFisaSummary();
}
