import { findBestCPF } from './cpf.js';
import { classify, typeConfidence } from './classifier.js';
import { loadPdf, extractText, renderThumbnail, renderPageForOcr, hasEmbeddedText } from './pdfExtract.js';
import { loadImageAsCanvas, preprocessForOcr, makeThumbnail } from './imagePreprocess.js';
import { recognizeText } from './ocr.js';
import { renameFileInPlace } from './fileWriter.js';
import { renderRow, computeConfidence, updateRowNameField, setAllCheckboxes } from './ui.js';
import { openModal } from './modal.js';

const PDF_EXTENSIONS = ['pdf'];
const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png'];
const HEIC_EXTENSIONS = ['heic', 'heif'];
const MAX_OCR_PAGES = 3;

const pickFolderBtn = document.getElementById('pick-folder-btn');
const renameBtn = document.getElementById('rename-btn');
const statusEl = document.getElementById('status');
const tableBody = document.getElementById('review-table-body');
const emptyState = document.getElementById('empty-state');
const tableSection = document.getElementById('table-section');
const selectAllCheckbox = document.getElementById('select-all-checkbox');
const selectionCountEl = document.getElementById('selection-count');

let rules = null;
let documentTypes = [];
let rootDirHandle = null;
let ocrInitNoted = false;
const rowState = new Map();

async function loadRules() {
  const response = await fetch('./rules.json');
  rules = await response.json();
  documentTypes = Object.keys(rules);
}

function extensionOf(fileName) {
  return fileName.split('.').pop().toLowerCase();
}

function computeBaseName(row) {
  const cleanCpf = (row.cpf || '').replace(/\D/g, '');
  return `${cleanCpf}_${row.type}`;
}

function isEligible(row) {
  const cleanCpf = (row.cpf || '').replace(/\D/g, '');
  return row.nameDirty || (cleanCpf.length === 11 && row.type !== 'INDEFINIDO');
}

function updateSelectionSummary() {
  const rows = [...rowState.values()];
  const selectedCount = rows.filter((row) => row.selected).length;

  selectionCountEl.textContent = `${selectedCount} de ${rows.length} selecionado(s)`;
  selectAllCheckbox.checked = rows.length > 0 && selectedCount === rows.length;
  selectAllCheckbox.indeterminate = selectedCount > 0 && selectedCount < rows.length;
  renameBtn.disabled = selectedCount === 0;
}

function onRowChange(rowId, changes) {
  const row = rowState.get(rowId);
  if (!row) return;

  Object.assign(row, changes);

  if ('baseName' in changes) {
    row.nameDirty = true;
  } else if (('cpf' in changes || 'type' in changes) && !row.nameDirty) {
    row.baseName = computeBaseName(row);
    updateRowNameField(tableBody, rowId, row.baseName);
  }

  if ('selected' in changes) {
    updateSelectionSummary();
  }
}

function noteOcrInit() {
  if (ocrInitNoted) return;
  ocrInitNoted = true;
  statusEl.textContent = 'Preparando reconhecimento de texto (só na primeira vez)...';
}

async function collectFiles(dirHandle) {
  const files = [];
  for await (const [name, handle] of dirHandle.entries()) {
    if (handle.kind !== 'file') continue;
    if (name.startsWith('.')) continue;
    const ext = extensionOf(name);
    if ([...PDF_EXTENSIONS, ...IMAGE_EXTENSIONS, ...HEIC_EXTENSIONS].includes(ext)) {
      files.push(await handle.getFile());
    }
  }
  return files;
}

function classifyAndBuildRow({ id, file, originalName, thumbnail, text, statusNote }) {
  const classification = classify(text, rules);
  const cpfResult = findBestCPF(text);
  const cpfStatus = !cpfResult ? 'missing' : cpfResult.valid ? 'valid' : 'invalid';
  const confidence = computeConfidence(typeConfidence(classification), cpfStatus);
  const note = statusNote || (cpfStatus === 'invalid' ? 'CPF encontrado não passou na validação' : '');

  const row = {
    id,
    file,
    originalName,
    thumbnail,
    cpf: cpfResult ? cpfResult.digits : '',
    type: classification.type,
    confidence,
    statusNote: note,
    nameDirty: false,
  };
  row.baseName = computeBaseName(row);
  row.selected = isEligible(row);
  return row;
}

async function ocrScannedPdf(pdfDocument) {
  const pageCount = Math.min(pdfDocument.numPages, MAX_OCR_PAGES);
  let combinedText = '';

  for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
    const rawCanvas = await renderPageForOcr(pdfDocument, pageNum);
    const ocrCanvas = preprocessForOcr(rawCanvas);
    const pageText = await recognizeText(ocrCanvas, noteOcrInit);
    combinedText += `\n${pageText}`;

    if (findBestCPF(combinedText)) break;
  }

  return combinedText;
}

async function buildPdfRow(file, id) {
  const pdfDocument = await loadPdf(file);
  const nativeText = await extractText(pdfDocument);
  const thumbnail = await renderThumbnail(pdfDocument);

  if (hasEmbeddedText(nativeText)) {
    return classifyAndBuildRow({ id, file, originalName: file.name, thumbnail, text: nativeText, statusNote: '' });
  }

  const ocrText = await ocrScannedPdf(pdfDocument);
  return classifyAndBuildRow({
    id,
    file,
    originalName: file.name,
    thumbnail,
    text: ocrText,
    statusNote: 'Texto extraído via OCR (PDF escaneado)',
  });
}

async function buildImageRow(file, id) {
  const ext = extensionOf(file.name);

  if (HEIC_EXTENSIONS.includes(ext)) {
    return {
      id,
      file,
      originalName: file.name,
      thumbnail: null,
      cpf: '',
      type: 'INDEFINIDO',
      confidence: 'red',
      statusNote: 'HEIC não suportado pelo navegador — converta para JPG/PNG',
      baseName: '',
      nameDirty: false,
      selected: false,
    };
  }

  const rawCanvas = await loadImageAsCanvas(file);
  const thumbnail = makeThumbnail(rawCanvas);
  const ocrCanvas = preprocessForOcr(rawCanvas);
  const text = await recognizeText(ocrCanvas, noteOcrInit);

  return classifyAndBuildRow({
    id,
    file,
    originalName: file.name,
    thumbnail,
    text,
    statusNote: 'Texto extraído via OCR (foto)',
  });
}

async function processFile(file) {
  const id = crypto.randomUUID();
  const ext = extensionOf(file.name);

  let row;
  try {
    row = PDF_EXTENSIONS.includes(ext) ? await buildPdfRow(file, id) : await buildImageRow(file, id);
  } catch (error) {
    row = {
      id,
      file,
      originalName: file.name,
      thumbnail: null,
      cpf: '',
      type: 'INDEFINIDO',
      confidence: 'red',
      statusNote: `Erro ao processar: ${error.message}`,
      baseName: '',
      nameDirty: false,
      selected: false,
    };
  }

  rowState.set(id, row);
  renderRow(tableBody, row, documentTypes, onRowChange);
  updateSelectionSummary();
}

async function handlePickFolder() {
  try {
    rootDirHandle = await window.showDirectoryPicker();
  } catch {
    return;
  }

  tableBody.innerHTML = '';
  rowState.clear();
  emptyState.hidden = true;
  tableSection.hidden = false;
  renameBtn.disabled = true;
  ocrInitNoted = false;

  const files = await collectFiles(rootDirHandle);
  updateSelectionSummary();

  if (files.length === 0) {
    statusEl.textContent = 'Nenhum arquivo compatível encontrado nesta pasta.';
    return;
  }

  let completed = 0;
  statusEl.textContent = `Processando... 0/${files.length}`;

  await Promise.all(
    files.map(async (file) => {
      await processFile(file);
      completed++;
      if (completed < files.length) {
        statusEl.textContent = `Processando... ${completed}/${files.length}`;
      }
    })
  );

  statusEl.textContent = `Concluído: ${files.length} arquivo(s) processado(s). Revise antes de renomear.`;
}

function showResultModal(renamed, skippedItems) {
  const body = document.createElement('div');

  const summary = document.createElement('p');
  summary.className = 'font-medium text-slate-800';
  summary.textContent = `${renamed} arquivo(s) renomeado(s) com sucesso.`;
  body.appendChild(summary);

  if (skippedItems.length > 0) {
    const skippedTitle = document.createElement('p');
    skippedTitle.className = 'mt-3 text-slate-600';
    skippedTitle.textContent = `${skippedItems.length} não renomeado(s):`;
    body.appendChild(skippedTitle);

    const list = document.createElement('ul');
    list.className = 'mt-1 max-h-40 list-disc space-y-0.5 overflow-y-auto pl-5 text-xs text-slate-500';
    skippedItems.forEach((label) => {
      const li = document.createElement('li');
      li.textContent = label;
      list.appendChild(li);
    });
    body.appendChild(list);
  }

  openModal({ title: 'Renomeação concluída', body, actions: [{ label: 'Fechar', variant: 'primary' }] });
}

async function doRename() {
  renameBtn.disabled = true;
  statusEl.textContent = 'Renomeando...';

  let renamed = 0;
  const skippedItems = [];

  for (const row of rowState.values()) {
    if (!row.selected) continue;

    const baseName = (row.baseName || '').trim();
    if (!isEligible(row) || !baseName) {
      skippedItems.push(`${row.originalName} — sem CPF válido ou tipo indefinido`);
      continue;
    }

    try {
      await renameFileInPlace(rootDirHandle, row.file, baseName);
      renamed++;
    } catch (error) {
      skippedItems.push(`${row.originalName} — erro: ${error.message}`);
    }
  }

  statusEl.textContent = 'Concluído.';
  updateSelectionSummary();
  showResultModal(renamed, skippedItems);
}

function handleRenameClick() {
  const selectedCount = [...rowState.values()].filter((row) => row.selected).length;
  if (selectedCount === 0) return;

  openModal({
    title: 'Renomear arquivos selecionados?',
    body: `Isso troca o nome de até ${selectedCount} arquivo(s) diretamente na pasta original. Os arquivos não selecionados não são alterados.`,
    actions: [
      { label: 'Cancelar', variant: 'neutral' },
      { label: 'Renomear', variant: 'primary', onClick: doRename },
    ],
  });
}

selectAllCheckbox.addEventListener('change', () => {
  const checked = selectAllCheckbox.checked;
  for (const row of rowState.values()) {
    row.selected = checked;
  }
  setAllCheckboxes(tableBody, checked);
  updateSelectionSummary();
});

pickFolderBtn.addEventListener('click', handlePickFolder);
renameBtn.addEventListener('click', handleRenameClick);

pickFolderBtn.disabled = true;
loadRules().then(() => {
  pickFolderBtn.disabled = false;
});
