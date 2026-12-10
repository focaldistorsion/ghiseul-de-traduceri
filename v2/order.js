'use strict';

// Strict allowlist dictionaries for safe URL parameter parsing (no arbitrary DOM injection)
const LANGS = new Map([
  ['de', 'Germană (DE / AT → RO)'],
  ['en', 'Engleză (UK / IE / Licitații UE → RO)']
]);

const DESTS = new Map([
  ['rar', 'RAR'],
  ['ditl', 'Taxe locale (DITL)'],
  ['drpciv', 'Înmatriculări (DRPCIV)'],
  ['all', 'Tot dosarul / Necesită ghidare']
]);

const DOCS = new Map([
  ['teil1', { label: 'Brief mic (Teil I)', price: 45 }],
  ['teil2', { label: 'Brief mare (Teil II)', price: 45 }],
  ['kaufvertrag', { label: 'Contract / Factură (DE)', price: 45 }],
  ['coc_de', { label: 'Certificat de conformitate (COC)', price: 80 }],
  ['tuv', { label: 'Inspecție tehnică (TÜV / §57a)', price: 45 }],
  ['export_de', { label: 'Export / Radiere (DE)', price: 40 }],
  ['v5c', { label: 'Certificat de înmatriculare V5C (UK)', price: 70 }],
  ['invoice_en', { label: 'Factură achiziție / licitație (EN)', price: 40 }],
  ['coc_en', { label: 'Certificat de conformitate (COC)', price: 80 }],
  ['export_en', { label: 'Certificat export / radiere (EN)', price: 40 }]
]);

function readPreselectedDossier() {
  const params = new URLSearchParams(window.location.search);
  const langCode = params.get('lang');
  const destCode = params.get('dest');
  const rawDocs = params.get('docs');

  const langLabel = langCode ? LANGS.get(langCode) : null;
  const destLabel = destCode ? DESTS.get(destCode) : null;

  const validDocCodes = [];
  if (rawDocs) {
    const seen = new Set();
    rawDocs.split(',').forEach(part => {
      const code = part.trim();
      if (DOCS.has(code) && !seen.has(code)) {
        seen.add(code);
        validDocCodes.push(code);
      }
    });
  }

  if (!langLabel && !destLabel && !validDocCodes.length) {
    return null;
  }

  let total = validDocCodes.reduce((sum, code) => sum + DOCS.get(code).price, 0);
  if (validDocCodes.includes('teil1') && validDocCodes.includes('teil2')) {
    total -= 5;
  }

  return {
    langLabel,
    destLabel,
    docLabels: validDocCodes.map(code => DOCS.get(code).label),
    total
  };
}

const preselectedContainer = document.querySelector('#preselected-dossier');
const summaryDossier = document.querySelector('#summary-dossier');
const preselected = readPreselectedDossier();

if (preselected && preselectedContainer) {
  const title = document.createElement('strong');
  title.textContent = 'Selecție preluată din Fișa dosarului';

  const parts = [];
  if (preselected.langLabel) parts.push(`Limbă: ${preselected.langLabel}`);
  if (preselected.destLabel) parts.push(`Instituție: ${preselected.destLabel}`);
  if (preselected.docLabels.length) {
    parts.push(`Acte bifate: ${preselected.docLabels.join(', ')}`);
    parts.push(`Estimare orientativă: de la ${preselected.total} lei`);
  }

  const lineNodes = parts.map(text => {
    const p = document.createElement('p');
    p.textContent = text;
    return p;
  });

  preselectedContainer.replaceChildren(title, ...lineNodes);
  preselectedContainer.hidden = false;

  if (summaryDossier) {
    summaryDossier.textContent = parts.join(' · ');
  }
}

// Local file rows (1..5 files, PDF/JPG/PNG, <= 10 MB, stays strictly on device)
const rows = document.querySelector('#file-rows');
const addFile = document.querySelector('#add-file');
const status = document.querySelector('#upload-status');
let nextId = 2;

function updateRows() {
  if (!rows || !addFile) return;
  const entries = [...rows.querySelectorAll('.file-row')];
  entries.forEach((row, index) => {
    const title = row.querySelector('.file-title');
    if (title) title.textContent = `Fișierul ${index + 1}`;
    const remove = row.querySelector('.remove-file');
    if (remove) remove.setAttribute('aria-label', `Elimină fișierul ${index + 1}`);
  });
  addFile.disabled = entries.length >= 5;
}

if (rows) {
  rows.addEventListener('change', event => {
    const input = event.target;
    if (input.type !== 'file' || !input.files.length) return;
    const file = input.files[0];
    const row = input.closest('.file-row');
    const nameEl = row ? row.querySelector('.file-name') : null;

    if (!/\.(pdf|jpe?g|png)$/i.test(file.name) || !file.size || file.size > 10 * 1024 * 1024) {
      input.value = '';
      if (nameEl) nameEl.textContent = 'Niciun fișier selectat';
      if (status) status.textContent = 'Selectează un fișier PDF, JPG sau PNG de maximum 10 MB.';
    } else {
      if (nameEl) nameEl.textContent = file.name;
      if (status) status.textContent = '';
    }
  });
}

if (addFile && rows) {
  addFile.addEventListener('click', () => {
    if (rows.children.length >= 5) return;

    const row = document.createElement('div');
    row.className = 'file-row';

    const title = document.createElement('span');
    title.className = 'file-title';

    const label = document.createElement('label');
    label.className = 'choose-file';
    label.textContent = 'Încarcă fișier';

    const input = document.createElement('input');
    input.id = `document-${nextId++}`;
    input.type = 'file';
    input.className = 'file-picker';
    input.name = 'documents';
    input.accept = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';
    input.setAttribute('aria-describedby', 'file-help upload-status');
    label.htmlFor = input.id;

    const filename = document.createElement('span');
    filename.className = 'file-name';
    filename.textContent = 'Niciun fișier selectat';

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'remove-file';
    remove.textContent = 'Elimină';
    remove.addEventListener('click', () => {
      row.remove();
      updateRows();
      if (status) status.textContent = 'Câmp eliminat.';
    });

    row.append(title, label, input, filename, remove);
    rows.append(row);
    updateRows();
    input.focus();
  });

  updateRows();
}

// 4-step wizard navigation
const panels = [...document.querySelectorAll('.wizard-panel')];
const progress = [...document.querySelectorAll('.wizard-progress li')];
const back = document.querySelector('#step-back');
const next = document.querySelector('#step-next');
const stepTitle = document.querySelector('#step-title');
const stepCount = document.querySelector('#step-count');
const stepTitles = ['Datele tale', 'Documentele', 'Detalii și termen', 'Verifică dosarul'];
let currentStep = 0;

function showStep(step) {
  currentStep = step;
  panels.forEach((panel, index) => {
    panel.hidden = index !== step;
  });
  progress.forEach((item, index) => {
    if (index === step) item.setAttribute('aria-current', 'step');
    else item.removeAttribute('aria-current');
    item.classList.toggle('complete', index < step);
  });
  if (stepTitle) stepTitle.textContent = stepTitles[step];
  if (stepCount) stepCount.textContent = `0${step + 1} / 04`;
  if (back) back.hidden = step === 0;
  if (next) next.hidden = step === panels.length - 1;

  if (step === panels.length - 1 && rows) {
    const selectedCount = [...rows.querySelectorAll('input[type="file"]')].filter(
      input => input.files.length > 0
    ).length;
    const summaryFiles = document.querySelector('#summary-files');
    if (summaryFiles) {
      summaryFiles.textContent = selectedCount
        ? `${selectedCount} ${selectedCount === 1 ? 'document selectat' : 'documente selectate'} pentru previzualizare locală.`
        : 'Niciun document încărcat local.';
    }
  }
}

if (back && next && panels.length) {
  back.addEventListener('click', () => showStep(Math.max(0, currentStep - 1)));
  next.addEventListener('click', () => showStep(Math.min(panels.length - 1, currentStep + 1)));
}
