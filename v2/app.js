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

// Register table filter tabs + ledger index (#tarife)
const filterButtons = [...document.querySelectorAll('[data-filter]')];
const registerRows = [...document.querySelectorAll('#register-body tr[data-lang]')];
const registerCount = document.querySelector('#register-count');
const registerSection = document.querySelector('#tarife');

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
    registerCount.textContent = visibleCount === 1 ? '1 act auto' : `${visibleCount} acte auto`;
  }
}

filterButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    applyRegisterFilter(btn.dataset.filter || 'all');
  });
});

// Hero language flag pills jump directly to filtered register
document.querySelectorAll('[data-jump-lang]').forEach(btn => {
  btn.addEventListener('click', () => {
    const lang = btn.dataset.jumpLang || 'all';
    applyRegisterFilter(lang);
    if (registerSection) {
      registerSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

// Streamlined 2-step estimator (#fisa)
const CATALOG = {
  de: {
    defaults: ['teil1', 'teil2', 'kaufvertrag'],
    docs: [
      { id: 'teil1', label: 'Brief mic (Teil I)', price: 45 },
      { id: 'teil2', label: 'Brief mare (Teil II)', price: 45 },
      { id: 'kaufvertrag', label: 'Contract / Factură (DE)', price: 45 },
      { id: 'coc_de', label: 'Certificat conformitate (COC)', price: 80 },
      { id: 'export_de', label: 'Export / Radiere', price: 40 }
    ]
  },
  en: {
    defaults: ['v5c', 'invoice_en'],
    docs: [
      { id: 'v5c', label: 'Certificat V5C (UK)', price: 70 },
      { id: 'invoice_en', label: 'Factură achiziție / licitație', price: 40 },
      { id: 'coc_en', label: 'Certificat conformitate (COC)', price: 80 },
      { id: 'export_en', label: 'Certificat export / radiere', price: 40 }
    ]
  }
};

const fisaSection = document.querySelector('#fisa');
const fisaDocsList = document.querySelector('#fisa-docs-list');
const fisaTotal = document.querySelector('#fisa-total');
const fisaContext = document.querySelector('#fisa-context');
const fisaCta = document.querySelector('#fisa-cta');
const fisaLangButtons = [...document.querySelectorAll('[data-fisa-lang]')];

const fisaState = {
  lang: 'de',
  selected: new Set(CATALOG.de.defaults)
};

function computeFisaEstimate() {
  const catalogDocs = CATALOG[fisaState.lang].docs;
  const selectedDocs = catalogDocs.filter(doc => fisaState.selected.has(doc.id));

  let total = selectedDocs.reduce((sum, doc) => sum + doc.price, 0);
  let bundleApplied = false;

  // Apply bundle starting rate (85 lei instead of 90 lei) when both Teil I & Teil II are selected
  if (fisaState.lang === 'de' && fisaState.selected.has('teil1') && fisaState.selected.has('teil2')) {
    total -= 5;
    bundleApplied = true;
  }

  return { selectedDocs, total, bundleApplied };
}

function updateFisaSummary() {
  const { selectedDocs, total, bundleApplied } = computeFisaEstimate();

  if (fisaTotal) {
    fisaTotal.textContent = selectedDocs.length ? `de la ${total} lei` : '— selectează cel puțin un act';
  }

  if (fisaContext) {
    if (selectedDocs.length === 0) {
      fisaContext.textContent = 'Bifează cel puțin un document pentru estimare.';
    } else {
      const countText = selectedDocs.length === 1 ? '1 act selectat' : `${selectedDocs.length} acte selectate`;
      fisaContext.textContent = bundleApplied
        ? `${countText} (include pachet Brief mic + mare de la 85 lei).`
        : `${countText}. Prețul exact îl confirmăm gratuit după poze.`;
    }
  }

  if (fisaCta) {
    const params = new URLSearchParams();
    params.set('lang', fisaState.lang);
    if (selectedDocs.length) {
      params.set('docs', selectedDocs.map(d => d.id).join(','));
    }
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
      if (input.checked) fisaState.selected.add(doc.id);
      else fisaState.selected.delete(doc.id);
      label.classList.toggle('is-selected', input.checked);
      updateFisaSummary();
    });

    const body = document.createElement('span');
    body.className = 'doc-check-body';

    const name = document.createElement('span');
    name.className = 'doc-check-name';
    name.textContent = doc.label;

    const price = document.createElement('span');
    price.className = 'doc-check-price';
    price.textContent = `de la ${doc.price} lei`;

    body.append(name, price);
    label.append(input, body);
    return label;
  });

  fisaDocsList.replaceChildren(...nodes);
}

function setFisaLang(nextLang) {
  if (!nextLang || !CATALOG[nextLang]) return;
  if (nextLang !== fisaState.lang) {
    fisaState.lang = nextLang;
    fisaState.selected = new Set(CATALOG[nextLang].defaults);
    fisaLangButtons.forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.fisaLang === nextLang));
    });
    renderFisaChecklist();
    updateFisaSummary();
  }
}

fisaLangButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    setFisaLang(btn.dataset.fisaLang);
  });
});

// Language cards (#limbi) jump directly to estimator with selected language
document.querySelectorAll('[data-pick-lang]').forEach(btn => {
  btn.addEventListener('click', () => {
    setFisaLang(btn.dataset.pickLang);
    if (fisaSection) {
      fisaSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

if (fisaDocsList) {
  renderFisaChecklist();
  updateFisaSummary();
}

// B2B page volume & language selector pills
function setPressedPill(selector, attrName, value) {
  document.querySelectorAll(selector).forEach(pill => {
    pill.setAttribute('aria-pressed', String(pill.dataset[attrName] === value));
  });
}

function wireExclusivePills(selector) {
  const pills = [...document.querySelectorAll(selector)];
  pills.forEach(pill => {
    pill.addEventListener('click', () => {
      pills.forEach(other => {
        other.setAttribute('aria-pressed', String(other === pill));
      });
    });
  });
}

wireExclusivePills('[data-b2b-volume]');
wireExclusivePills('[data-b2b-lang]');

// B2B monthly volume calculator (#calculator-b2b)
const B2B_RATES = {
  de: { standard: 130, tier5: 115, tier10: 105, tier35: 95 },
  en: { standard: 110, tier5: 95, tier10: 85, tier35: 78 },
  both: { standard: 120, tier5: 105, tier10: 95, tier35: 86 }
};

const calcCountButtons = [...document.querySelectorAll('[data-calc-count]')];
const calcMixButtons = [...document.querySelectorAll('[data-calc-mix]')];
const calcTierBadge = document.querySelector('#b2b-calc-tier');
const calcTotalEl = document.querySelector('#b2b-calc-total');
const calcNoteEl = document.querySelector('#b2b-calc-note');
const calcCtaBtn = document.querySelector('#b2b-calc-cta');
const b2bColabSection = document.querySelector('#colaborare');

const b2bCalcState = {
  count: 10,
  mix: 'both'
};

function formatLei(amount) {
  return String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function updateB2BCalc() {
  if (!calcTotalEl) return;
  const rates = B2B_RATES[b2bCalcState.mix];
  const unitRate =
    b2bCalcState.count < 10
      ? rates.tier5
      : b2bCalcState.count < 25
        ? rates.tier10
        : rates.tier35;

  const monthlyTotal = b2bCalcState.count * unitRate;
  const monthlySavings = b2bCalcState.count * (rates.standard - unitRate);

  if (calcTierBadge) {
    calcTierBadge.textContent = `de la ${unitRate} lei / dosar`;
  }
  calcTotalEl.textContent = `de la ${formatLei(monthlyTotal)} lei / lună`;
  if (calcNoteEl) {
    calcNoteEl.textContent = `${b2bCalcState.count} dosare × de la ${unitRate} lei · economie orientativă ~${formatLei(monthlySavings)} lei/lună față de tariful standard.`;
  }
}

calcCountButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    const val = Number(btn.dataset.calcCount);
    if (!val) return;
    b2bCalcState.count = val;
    calcCountButtons.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    updateB2BCalc();
  });
});

calcMixButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    const mix = btn.dataset.calcMix;
    if (!mix || !B2B_RATES[mix]) return;
    b2bCalcState.mix = mix;
    calcMixButtons.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    updateB2BCalc();
  });
});

if (calcCtaBtn) {
  calcCtaBtn.addEventListener('click', () => {
    const volumeBucket =
      b2bCalcState.count < 10 ? '5-10' : b2bCalcState.count < 25 ? '10-25' : '25+';
    setPressedPill('[data-b2b-volume]', 'b2bVolume', volumeBucket);
    setPressedPill('[data-b2b-lang]', 'b2bLang', b2bCalcState.mix);
    if (b2bColabSection) {
      b2bColabSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
}

if (calcTotalEl) {
  updateB2BCalc();
}
