import { useEffect, useRef } from 'react';
import Icon from './icons/Icon.jsx';
import { useUi } from '../context/UiContext.jsx';

/**
 * Accessible replacement for `window.confirm`, driven by UiContext.
 * Rendered once in the app layout.
 */
export function ConfirmDialog() {
  const { confirmState, settleConfirm } = useUi();
  const confirmRef = useRef(null);

  useEffect(() => {
    if (!confirmState) return undefined;
    const previouslyFocused = document.activeElement;
    if (confirmRef.current) confirmRef.current.focus();

    function onKeyDown(event) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        settleConfirm(false);
      }
    }

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus();
      }
    };
  }, [confirmState, settleConfirm]);

  if (!confirmState) return null;

  return (
    <div className="modal-overlay animate-fade-in" onClick={() => settleConfirm(false)}>
      <div
        className="modal-dialog glass-panel animate-scale-up confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div className="modal-title-wrap">
            <div className="modal-icon-badge">
              <Icon name="alertTriangle" size={20} />
            </div>
            <div>
              <h2 className="modal-title" id="confirm-dialog-title">
                {confirmState.title}
              </h2>
              <p className="modal-subtitle">{confirmState.message}</p>
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => settleConfirm(false)}>
              {confirmState.cancelLabel}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              ref={confirmRef}
              onClick={() => settleConfirm(true)}
            >
              {confirmState.confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;
