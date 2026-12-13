// A tiny external store that drives the global action-progress modal.
// The axios client begins/ends actions; the React modal subscribes here.

const listeners = new Set();

const initialState = {
  status: 'idle', // idle | loading | success | error
  label: '',
  message: '',
  visible: false,
};

let state = { ...initialState };
let active = 0;
let showTimer = null;
let successTimer = null;
let hideTimer = null;

const clearTimers = () => {
  if (showTimer) { clearTimeout(showTimer); showTimer = null; }
  if (successTimer) { clearTimeout(successTimer); successTimer = null; }
  if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
};

const emit = () => {
  const snapshot = { ...state };
  listeners.forEach((listener) => listener(snapshot));
};

const update = (patch) => {
  state = { ...state, ...patch };
  emit();
};

export const subscribeActionState = (listener) => {
  listeners.add(listener);
  listener({ ...state });
  return () => listeners.delete(listener);
};

export const getActionState = () => ({ ...state });

export const beginAction = (label) => {
  active += 1;
  clearTimers();

  state = {
    ...state,
    status: 'loading',
    label: label || state.label || 'Saving changes…',
    message: '',
  };
  emit();

  // Avoid a flash for instant requests: only reveal the modal if it takes a moment.
  if (!state.visible) {
    showTimer = setTimeout(() => {
      showTimer = null;
      if (active > 0) update({ visible: true });
    }, 120);
  }
};

const finishLoading = () => {
  if (showTimer) { clearTimeout(showTimer); showTimer = null; }
  if (successTimer) { clearTimeout(successTimer); successTimer = null; }

  // Small debounce so sequential requests (e.g. bulk create) coalesce into one success.
  successTimer = setTimeout(() => {
    successTimer = null;
    if (active > 0) return;
    update({ status: 'success', message: 'Done', visible: true });
    hideTimer = setTimeout(() => {
      hideTimer = null;
      if (state.status === 'success') update({ status: 'idle', visible: false });
    }, 1400);
  }, 180);
};

export const endAction = (config) => {
  if (!config?._actionTracked || config._actionEnded) return;
  config._actionEnded = true;
  active = Math.max(0, active - 1);
  if (active > 0) return;
  finishLoading();
};

export const failAction = (config, message) => {
  if (!config?._actionTracked || config._actionEnded) return;
  config._actionEnded = true;
  active = Math.max(0, active - 1);
  if (active > 0) return;

  clearTimers();
  update({
    status: 'error',
    message: message || 'Something went wrong',
    visible: true,
  });
  hideTimer = setTimeout(() => {
    hideTimer = null;
    if (state.status === 'error') update({ status: 'idle', visible: false });
  }, 3800);
};

export const dismissAction = () => {
  clearTimers();
  update({ status: 'idle', visible: false });
};
