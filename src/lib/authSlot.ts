const SLOT_KEY = 'magy-auth-slot';

const PREVIOUS_SLOT_KEY = 'magy-auth-previous-slot';

export const getAuthSlot = (): string => localStorage.getItem(SLOT_KEY) ?? '';

export const setAuthSlot = (slot: string): void => localStorage.setItem(SLOT_KEY, slot);

export const getPreviousSlot = (): string | null => localStorage.getItem(PREVIOUS_SLOT_KEY);

export const clearPreviousSlot = (): void => localStorage.removeItem(PREVIOUS_SLOT_KEY);

export const openNewSlot = (): void => {
  localStorage.setItem(PREVIOUS_SLOT_KEY, getAuthSlot());
  setAuthSlot(`account-${Date.now()}`);
};

export const returnToPreviousSlot = (): void => {
  const previous = getPreviousSlot();
  if (previous === null) return;
  setAuthSlot(previous);
  clearPreviousSlot();
};
