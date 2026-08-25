const VARIANT_CLASSES = {
  primary: 'bg-blue-600 hover:bg-blue-700 text-white',
  danger: 'bg-rose-600 hover:bg-rose-700 text-white',
  neutral: 'bg-slate-100 hover:bg-slate-200 text-slate-700',
};

let activeOverlay = null;

function onKeydown(event) {
  if (event.key === 'Escape') closeModal();
}

export function closeModal() {
  if (!activeOverlay) return;
  activeOverlay.remove();
  activeOverlay = null;
  document.removeEventListener('keydown', onKeydown);
}

function buildButton(action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = action.label;
  button.className = `rounded-lg px-4 py-2 text-sm font-medium transition ${VARIANT_CLASSES[action.variant || 'neutral']}`;
  button.addEventListener('click', () => {
    action.onClick?.();
    if (action.closeOnClick !== false) closeModal();
  });
  return button;
}

export function openModal({ title, body, actions = [] }) {
  closeModal();

  const overlay = document.createElement('div');
  overlay.className = 'fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4';
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) closeModal();
  });

  const dialog = document.createElement('div');
  dialog.className = 'w-full max-w-md rounded-2xl bg-white p-6 shadow-xl';

  const heading = document.createElement('h3');
  heading.className = 'text-lg font-semibold text-slate-900';
  heading.textContent = title;
  dialog.appendChild(heading);

  const bodyEl = document.createElement('div');
  bodyEl.className = 'mt-2 text-sm text-slate-600';
  if (typeof body === 'string') bodyEl.textContent = body;
  else if (body) bodyEl.appendChild(body);
  dialog.appendChild(bodyEl);

  if (actions.length > 0) {
    const actionsRow = document.createElement('div');
    actionsRow.className = 'mt-6 flex justify-end gap-2';
    actions.forEach((action) => actionsRow.appendChild(buildButton(action)));
    dialog.appendChild(actionsRow);
  }

  overlay.appendChild(dialog);
  document.body.appendChild(overlay);
  document.addEventListener('keydown', onKeydown);
  activeOverlay = overlay;
}
