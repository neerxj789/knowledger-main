import { useState } from 'react';
import { AppLanguage } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { Icon } from './Icon';

interface BulkActionBarProps {
  selectedCount: number;
  language: AppLanguage;
  isArchivedView?: boolean;
  onDelete: () => void;
  onArchive: () => void;
  onAddTag: (tag: string) => void;
  onExportZip: () => void;
  onDeselectAll: () => void;
}

export function BulkActionBar({
  selectedCount,
  language,
  isArchivedView = false,
  onDelete,
  onArchive,
  onAddTag,
  onExportZip,
  onDeselectAll
}: BulkActionBarProps) {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;
  const [showTagPrompt, setShowTagPrompt] = useState(false);
  const [tagInput, setTagInput] = useState('');

  if (selectedCount === 0) return null;

  const handleTagSubmit = () => {
    const clean = tagInput.trim().replace(/^#/, '');
    if (clean) {
      onAddTag(clean);
    }
    setTagInput('');
    setShowTagPrompt(false);
  };

  return (
    <div
      style={{
        position: 'fixed',
        left: '50%',
        bottom: 'calc(24px + env(safe-area-inset-bottom, 0px))',
        transform: 'translateX(-50%)',
        zIndex: 70,
        background: 'var(--pastel-yellow)',
        color: 'var(--ink)',
        borderRadius: 12,
        padding: '8px 14px',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        border: '2px solid var(--ink-border)',
        maxWidth: '94vw',
        animation: 'pop 0.18s ease'
      }}
    >
      <div style={{ fontSize: 13, fontWeight: 700, paddingRight: 4, whiteSpace: 'nowrap' }}>
        {selectedCount} {t.selectedCount}
      </div>

      <div style={{ width: 2, height: 18, background: 'var(--ink-border)', opacity: 0.25 }} />

      <button
        type="button"
        onClick={onArchive}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          padding: '6px 10px',
          borderRadius: 7,
          fontSize: 13,
          fontWeight: 600,
          color: 'var(--ink)'
        }}
        className="hover:bg-black/10"
      >
        <Icon name="archive" size={14} />
        <span className="hidden sm:inline">
          {isArchivedView ? t.restore : t.archive}
        </span>
      </button>

      <button
        type="button"
        onClick={onDelete}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          padding: '6px 10px',
          borderRadius: 7,
          fontSize: 13,
          fontWeight: 700,
          color: '#dc2626'
        }}
        className="hover:bg-black/10"
      >
        <Icon name="trash" size={14} />
        <span className="hidden sm:inline">{t.delete}</span>
      </button>

      {showTagPrompt ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleTagSubmit();
              if (e.key === 'Escape') setShowTagPrompt(false);
            }}
            placeholder={t.tag}
            autoFocus
            style={{
              padding: '4px 8px',
              fontSize: 12,
              borderRadius: 6,
              border: '1.75px solid var(--ink-border)',
              background: 'var(--surface)',
              color: 'var(--ink)',
              outline: 'none',
              width: 90
            }}
          />
          <button
            type="button"
            onClick={handleTagSubmit}
            style={{ color: 'var(--accent)', padding: '4px 6px', fontSize: 12, fontWeight: 700 }}
          >
            {t.addTag}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setShowTagPrompt(true)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            padding: '6px 10px',
            borderRadius: 7,
            fontSize: 13,
            fontWeight: 600,
            color: 'var(--ink)'
          }}
          className="hover:bg-black/10"
        >
          <Icon name="tags" size={14} />
          <span className="hidden sm:inline">{t.tag}</span>
        </button>
      )}

      <button
        type="button"
        onClick={onExportZip}
        title={t.exportZipBtn}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          padding: '6px 10px',
          borderRadius: 7,
          fontSize: 13,
          fontWeight: 600,
          color: 'var(--ink)'
        }}
        className="hover:bg-black/10"
      >
        <Icon name="download" size={14} />
        <span className="hidden sm:inline">{t.exportZipBtn}</span>
      </button>

      <div style={{ width: 2, height: 18, background: 'var(--ink-border)', opacity: 0.25 }} />

      <button
        type="button"
        onClick={onDeselectAll}
        aria-label={t.deselectAll}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          padding: '6px 8px',
          borderRadius: 7,
          color: 'var(--ink)'
        }}
        className="hover:bg-black/10"
      >
        <Icon name="x" size={15} />
      </button>
    </div>
  );
}
