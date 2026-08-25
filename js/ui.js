const CONFIDENCE_RANK = { red: 0, yellow: 1, green: 2 };

const CONFIDENCE_BADGE = {
  green: { emoji: '🟢', label: 'Alta', classes: 'bg-emerald-50 text-emerald-700' },
  yellow: { emoji: '🟡', label: 'Média', classes: 'bg-amber-50 text-amber-700' },
  red: { emoji: '🔴', label: 'Baixa', classes: 'bg-rose-50 text-rose-700' },
};

const INPUT_CLASSES =
  'w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-800 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500';

export function computeConfidence(typeStatus, cpfStatus) {
  if (typeStatus === 'none' || cpfStatus === 'missing') return 'red';
  if (typeStatus === 'strong' && cpfStatus === 'valid') return 'green';
  return 'yellow';
}

export function renderRow(tableBody, row, documentTypes, onChange) {
  const tr = document.createElement('tr');
  tr.className = 'transition-colors hover:bg-slate-50';
  tr.dataset.rowId = row.id;
  tr.dataset.confidenceRank = CONFIDENCE_RANK[row.confidence];

  const fileUrl = URL.createObjectURL(row.file);

  const selectTd = document.createElement('td');
  selectTd.className = 'px-4 py-3';
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = !!row.selected;
  checkbox.dataset.role = 'select';
  checkbox.className = 'h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500';
  checkbox.addEventListener('change', () => onChange(row.id, { selected: checkbox.checked }));
  selectTd.appendChild(checkbox);
  tr.appendChild(selectTd);

  const thumbTd = document.createElement('td');
  thumbTd.className = 'px-4 py-3';
  if (row.thumbnail) {
    const link = document.createElement('a');
    link.href = fileUrl;
    link.target = '_blank';
    link.rel = 'noopener';
    link.title = 'Abrir arquivo original';
    const img = document.createElement('img');
    img.src = row.thumbnail;
    img.alt = row.originalName;
    img.className = 'h-auto w-12 rounded border border-slate-200 transition hover:opacity-75';
    link.appendChild(img);
    thumbTd.appendChild(link);
  } else {
    thumbTd.innerHTML = '<span class="text-slate-300">—</span>';
  }
  tr.appendChild(thumbTd);

  const originalNameTd = document.createElement('td');
  originalNameTd.className = 'max-w-[220px] truncate px-4 py-3 text-xs';
  const nameLink = document.createElement('a');
  nameLink.href = fileUrl;
  nameLink.target = '_blank';
  nameLink.rel = 'noopener';
  nameLink.textContent = row.originalName;
  nameLink.title = `Abrir ${row.originalName}`;
  nameLink.className = 'text-slate-500 hover:text-blue-600 hover:underline';
  originalNameTd.appendChild(nameLink);
  tr.appendChild(originalNameTd);

  const cpfTd = document.createElement('td');
  cpfTd.className = 'px-4 py-3';
  const cpfInput = document.createElement('input');
  cpfInput.type = 'text';
  cpfInput.value = row.cpf || '';
  cpfInput.placeholder = 'CPF não encontrado';
  cpfInput.className = INPUT_CLASSES;
  cpfInput.addEventListener('input', () => onChange(row.id, { cpf: cpfInput.value }));
  cpfTd.appendChild(cpfInput);
  tr.appendChild(cpfTd);

  const typeTd = document.createElement('td');
  typeTd.className = 'px-4 py-3';
  const typeSelect = document.createElement('select');
  typeSelect.className = INPUT_CLASSES;
  for (const type of [...documentTypes, 'INDEFINIDO']) {
    const option = document.createElement('option');
    option.value = type;
    option.textContent = type;
    if (type === row.type) option.selected = true;
    typeSelect.appendChild(option);
  }
  typeSelect.addEventListener('change', () => onChange(row.id, { type: typeSelect.value }));
  typeTd.appendChild(typeSelect);
  tr.appendChild(typeTd);

  const newNameTd = document.createElement('td');
  newNameTd.className = 'px-4 py-3';
  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.value = row.baseName || '';
  nameInput.dataset.role = 'name';
  nameInput.spellcheck = false;
  nameInput.className = `${INPUT_CLASSES} font-mono text-xs`;
  nameInput.addEventListener('input', () => onChange(row.id, { baseName: nameInput.value }));
  newNameTd.appendChild(nameInput);
  tr.appendChild(newNameTd);

  const confidenceTd = document.createElement('td');
  confidenceTd.className = 'px-4 py-3';
  const badge = CONFIDENCE_BADGE[row.confidence];
  const badgeSpan = document.createElement('span');
  badgeSpan.className = `inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${badge.classes}`;
  badgeSpan.textContent = `${badge.emoji} ${badge.label}`;
  confidenceTd.appendChild(badgeSpan);
  if (row.statusNote) {
    const note = document.createElement('div');
    note.className = 'mt-1 max-w-[160px] text-[11px] text-slate-400';
    note.textContent = row.statusNote;
    confidenceTd.appendChild(note);
  }
  tr.appendChild(confidenceTd);

  tableBody.appendChild(tr);
  sortTableByConfidence(tableBody);
}

export function updateRowNameField(tableBody, rowId, baseName) {
  const tr = tableBody.querySelector(`tr[data-row-id="${rowId}"]`);
  const input = tr?.querySelector('[data-role="name"]');
  if (input) input.value = baseName;
}

export function setAllCheckboxes(tableBody, checked) {
  tableBody.querySelectorAll('[data-role="select"]').forEach((checkbox) => {
    checkbox.checked = checked;
  });
}

export function sortTableByConfidence(tableBody) {
  const rows = Array.from(tableBody.children);
  rows.sort((a, b) => Number(a.dataset.confidenceRank) - Number(b.dataset.confidenceRank));
  rows.forEach((row) => tableBody.appendChild(row));
}
