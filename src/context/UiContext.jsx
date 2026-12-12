import { createContext, useCallback, useContext, useMemo, useState } from 'react';

// UI-level state that is not domain data: the preferences modal and the
// promise-based confirmation dialog (replaces `window.confirm`).

const UiContext = createContext(null);

export function UiProvider({ children }) {
  const [preferencesModalOpen, setPreferencesModalOpen] = useState(false);
  const [confirmState, setConfirmState] = useState(null);

  const openPreferencesModal = useCallback(() => setPreferencesModalOpen(true), []);
  const closePreferencesModal = useCallback(() => setPreferencesModalOpen(false), []);

  /** Returns a promise resolving to true/false. */
  const confirm = useCallback(({ title, message, confirmLabel, cancelLabel }) => {
    return new Promise((resolve) => {
      setConfirmState({
        title,
        message,
        confirmLabel: confirmLabel || 'Confirm',
        cancelLabel: cancelLabel || 'Cancel',
        resolve,
      });
    });
  }, []);

  const settleConfirm = useCallback(
    (result) => {
      setConfirmState((current) => {
        if (current) current.resolve(result);
        return null;
      });
    },
    []
  );

  const value = useMemo(
    () => ({
      preferencesModalOpen,
      openPreferencesModal,
      closePreferencesModal,
      confirm,
      confirmState,
      settleConfirm,
    }),
    [preferencesModalOpen, openPreferencesModal, closePreferencesModal, confirm, confirmState, settleConfirm]
  );

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

export function useUi() {
  const context = useContext(UiContext);
  if (!context) {
    throw new Error('useUi must be used within a UiProvider');
  }
  return context;
}

export default UiContext;
