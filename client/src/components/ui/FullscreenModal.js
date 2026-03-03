import React, { useEffect } from 'react';

function FullscreenModal({ open, title, children, onClose }) {
  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="pg-modal-overlay" role="dialog" aria-modal="true" aria-label={title}>
      <div className="pg-modal-surface">
        <div className="pg-modal-header">
          <div className="pg-modal-title">{title}</div>
          <button type="button" className="pg-icon-button" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="pg-modal-body">{children}</div>
      </div>
      <button type="button" className="pg-modal-backdrop" onClick={onClose} aria-label="Close" />
    </div>
  );
}

export default FullscreenModal;

