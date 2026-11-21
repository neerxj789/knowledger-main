import { AppLanguage } from '../types';
import { TRANSLATIONS, LANGUAGE_OPTIONS } from '../i18n/translations';
import { Icon } from './Icon';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: AppLanguage;
  onSelectLanguage: (lang: AppLanguage) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  fontSize: 'standard' | 'comfort' | 'large';
  onSelectFontSize: (size: 'standard' | 'comfort' | 'large') => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  language,
  onSelectLanguage,
  theme,
  onToggleTheme,
  fontSize,
  onSelectFontSize
}: SettingsModalProps) {
  if (!isOpen) return null;
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 440 }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 20
          }}
        >
          <h2 style={{ fontSize: 20, margin: 0 }}>{t.settings}</h2>
          <button
            type="button"
            className="btn ghost"
            onClick={onClose}
            aria-label={t.cancel}
          >
            <Icon name="x" size={16} />
          </button>
        </div>

        {/* UI Languages Dropdown */}
        <div style={{ marginBottom: 20 }}>
          <label
            htmlFor="settings-language-select"
            style={{ display: 'block', fontSize: 13, fontWeight: 700, marginBottom: 8 }}
          >
            {t.languages}
          </label>
          <select
            id="settings-language-select"
            value={language}
            onChange={(e) => onSelectLanguage(e.target.value as AppLanguage)}
            style={{
              width: '100%',
              padding: '9px 12px',
              borderRadius: 9,
              border: '2px solid var(--ink-border)',
              background: 'var(--bg)',
              color: 'var(--ink)',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.native} — {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Appearance & Theme */}
        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 8 }}>
            {t.appearance}
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className={`btn ${theme === 'light' ? 'pri' : 'ghost'}`}
              onClick={() => {
                if (theme !== 'light') onToggleTheme();
              }}
              style={{ flex: 1, justifyContent: 'center' }}
            >
              <Icon name="sun" size={15} />
              <span>{t.lightMode}</span>
            </button>
            <button
              type="button"
              className={`btn ${theme === 'dark' ? 'pri' : 'ghost'}`}
              onClick={() => {
                if (theme !== 'dark') onToggleTheme();
              }}
              style={{ flex: 1, justifyContent: 'center' }}
            >
              <Icon name="moon" size={15} />
              <span>{t.darkMode}</span>
            </button>
          </div>
        </div>

        {/* Reading Font Size */}
        <div>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 8 }}>
            {t.proseSize}
          </label>
          <div style={{ display: 'flex', gap: 6 }}>
            {(
              [
                ['standard', t.sizeStandard],
                ['comfort', t.sizeComfort],
                ['large', t.sizeLarge]
              ] as const
            ).map(([sz, label]) => (
              <button
                key={sz}
                type="button"
                className={`btn ${fontSize === sz ? 'pri' : 'ghost'}`}
                onClick={() => onSelectFontSize(sz)}
                style={{ flex: 1, justifyContent: 'center', fontSize: 12, padding: '7px 6px' }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
