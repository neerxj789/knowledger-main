import { useEffect } from 'react';
import { Icon } from './Icon';

export interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  icon?: string;
  onConfirm: () => void;
}

interface ConfirmModalProps {
  dialog: ConfirmDialogState | null;
  defaultCancelLabel: string;
  onClose: () => void;
}

export function ConfirmModal({ dialog, defaultCancelLabel, onClose }: ConfirmModalProps) {
  useEffect(() => {
    if (!dialog) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialog, onClose]);

  if (!dialog) return null;

  const isDanger = dialog.tone !== 'primary';

  return (
    <div
      className="modal-overlay"
      style={{ zIndex: 140 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 400, padding: 22 }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 18 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 9,
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: isDanger ? 'rgba(220, 38, 38, 0.1)' : 'var(--accent-soft)',
              color: isDanger ? '#dc2626' : 'var(--accent)'
            }}
          >
            <Icon name={dialog.icon || (isDanger ? 'trash' : 'log-out')} size={18} />
          </div>

          <div style={{ minWidth: 0, flex: 1 }}>
            <h3
              id="confirm-modal-title"
              style={{
                fontSize: 16.5,
                fontWeight: 600,
                margin: 0,
                color: 'var(--ink)',
                letterSpacing: '-0.015em'
              }}
            >
              {dialog.title}
            </h3>
            <p
              style={{
                margin: '6px 0 0',
                fontSize: 13.5,
                lineHeight: 1.5,
                color: 'var(--mute)'
              }}
            >
              {dialog.message}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button
            type="button"
            className="btn"
            onClick={onClose}
          >
            {dialog.cancelLabel || defaultCancelLabel}
          </button>
          <button
            type="button"
            className="btn pri"
            style={
              isDanger
                ? { background: '#dc2626', borderColor: '#dc2626', color: '#ffffff' }
                : undefined
            }
            onClick={() => {
              const run = dialog.onConfirm;
              onClose();
              run();
            }}
          >
            {dialog.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
