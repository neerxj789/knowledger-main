import React, { useState, useRef } from 'react';
import { Note, ScrapItem, UserProfile, AppLanguage } from '../types';
import { TRANSLATIONS, LANGUAGE_OPTIONS } from '../i18n/translations';
import { countWordsFromHtml, formatBytes } from '../utils/textUtils';
import { Icon } from './Icon';

interface AccountViewProps {
  userProfile: UserProfile;
  onUpdateProfile: (p: Partial<UserProfile>) => void;
  notes: Note[];
  scrap: ScrapItem[];
  dbBytes: number;
  language: AppLanguage;
  onSelectLanguage: (lang: AppLanguage) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  fontSize: 'standard' | 'comfort' | 'large';
  onSelectFontSize: (size: 'standard' | 'comfort' | 'large') => void;
  onExportZip: () => void;
  onExportMarkdown: () => void;
  onLogout: () => void;
  onClearData: () => void;
}

export function AccountView({
  userProfile,
  onUpdateProfile,
  notes,
  scrap,
  dbBytes,
  language,
  onSelectLanguage,
  theme,
  onToggleTheme,
  fontSize,
  onSelectFontSize,
  onExportZip,
  onExportMarkdown,
  onLogout,
  onClearData
}: AccountViewProps) {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [nameVal, setNameVal] = useState(userProfile.name);
  const [professionVal, setProfessionVal] = useState(
    userProfile.profession || userProfile.title || 'Researcher'
  );
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const professionOptions = [
    { value: 'Student', label: t.professions.student },
    { value: 'Researcher', label: t.professions.researcher },
    { value: 'Hobbyist', label: t.professions.hobbyist },
    { value: 'Writer', label: t.professions.writer },
    { value: 'Educator', label: t.professions.educator },
    { value: 'Engineer', label: t.professions.engineer },
    { value: 'Designer', label: t.professions.designer },
    { value: 'Other', label: t.professions.other }
  ];

  const getProfessionLabel = (raw?: string) => {
    const match = professionOptions.find((p) => p.value.toLowerCase() === (raw || '').toLowerCase());
    return match ? match.label : raw || t.professions.researcher;
  };

  const activeNotes = notes.filter((n) => !n.archived);
  const quotesCount =
    notes.reduce((acc, n) => acc + (n.ev ? n.ev.length : 0), 0) + scrap.length;
  const totalWords = notes.reduce((acc, n) => acc + countWordsFromHtml(n.body), 0);

  const measuredBytes =
    dbBytes > 0 ? dbBytes : new Blob([JSON.stringify({ notes, scrap, userProfile })]).size;

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 256;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          onUpdateProfile({ avatarUrl: canvas.toDataURL('image/jpeg', 0.86) });
        } else {
          onUpdateProfile({ avatarUrl: String(reader.result) });
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveProfile = () => {
    onUpdateProfile({
      name: nameVal.trim() || 'Researcher',
      profession: professionVal,
      title: professionVal
    });
    setIsEditingProfile(false);
  };

  const displayName = userProfile.name || 'Researcher';

  const sectionLabelStyle: React.CSSProperties = {
    fontSize: 11.5,
    fontWeight: 600,
    color: 'var(--mute)',
    textTransform: 'uppercase',
    letterSpacing: language === 'hi' ? '0' : '0.06em',
    margin: '0 0 8px'
  };

  const rowStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    padding: '13px 0',
    borderBottom: '1px solid var(--line)',
    flexWrap: 'wrap'
  };

  return (
    <div className="page" style={{ maxWidth: 560, margin: '0 auto', paddingBottom: 64 }}>
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleAvatarChange}
      />

      {/* Minimal Header */}
      <div style={{ marginBottom: 24 }}>
        <h1
          style={{
            fontSize: 24,
            fontFamily: 'var(--ui)',
            fontWeight: 700,
            margin: 0,
            letterSpacing: language === 'hi' ? '0' : '-0.025em',
            color: 'var(--ink)'
          }}
        >
          {t.settings}
        </h1>
      </div>

      {/* Section 1: Account */}
      <section style={{ marginBottom: 28 }}>
        <h2 style={sectionLabelStyle}>{t.account}</h2>

        <div style={{ borderTop: '1px solid var(--line)' }}>
          {isEditingProfile ? (
            <div
              style={{
                padding: '16px 0',
                borderBottom: '1px solid var(--line)',
                display: 'flex',
                flexDirection: 'column',
                gap: 12
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  onClick={() => avatarInputRef.current?.click()}
                  title={t.changePhoto}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 99,
                    background: userProfile.avatarUrl ? 'var(--sunk)' : 'var(--btn-pri-bg)',
                    color: 'var(--btn-pri-ink)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: 'var(--ui)',
                    fontSize: 17,
                    fontWeight: 600,
                    overflow: 'hidden',
                    cursor: 'pointer',
                    border: '1px solid var(--line-strong)',
                    flexShrink: 0
                  }}
                >
                  {userProfile.avatarUrl ? (
                    <img
                      src={userProfile.avatarUrl}
                      alt={displayName}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    displayName.charAt(0).toUpperCase()
                  )}
                </div>
                <button
                  type="button"
                  className="btn"
                  onClick={() => avatarInputRef.current?.click()}
                >
                  <Icon name="camera" size={14} />
                  <span>{t.changePhoto}</span>
                </button>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                  gap: 10
                }}
              >
                <div>
                  <label
                    style={{
                      fontSize: 12,
                      color: 'var(--mute)',
                      fontWeight: 500,
                      display: 'block',
                      marginBottom: 4
                    }}
                  >
                    {t.nameLabel}
                  </label>
                  <input
                    type="text"
                    value={nameVal}
                    onChange={(e) => setNameVal(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '7px 10px',
                      fontSize: 13.5,
                      borderRadius: 8,
                      border: '1px solid var(--line-strong)',
                      background: 'var(--surface)',
                      color: 'var(--ink)'
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      fontSize: 12,
                      color: 'var(--mute)',
                      fontWeight: 500,
                      display: 'block',
                      marginBottom: 4
                    }}
                  >
                    {t.professionLabel}
                  </label>
                  <select
                    value={professionVal}
                    onChange={(e) => setProfessionVal(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '7px 10px',
                      fontSize: 13.5,
                      borderRadius: 8,
                      border: '1px solid var(--line-strong)',
                      background: 'var(--surface)',
                      color: 'var(--ink)'
                    }}
                  >
                    {professionOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 2 }}>
                <button type="button" className="btn pri" onClick={handleSaveProfile}>
                  {t.saveChanges}
                </button>
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => setIsEditingProfile(false)}
                >
                  {t.cancel}
                </button>
              </div>
            </div>
          ) : (
            <div style={rowStyle}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                <div
                  onClick={() => avatarInputRef.current?.click()}
                  title={t.changePhoto}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 99,
                    background: userProfile.avatarUrl ? 'var(--sunk)' : 'var(--btn-pri-bg)',
                    color: 'var(--btn-pri-ink)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: 'var(--ui)',
                    fontSize: 17,
                    fontWeight: 600,
                    overflow: 'hidden',
                    cursor: 'pointer',
                    border: '1px solid var(--line-strong)',
                    flexShrink: 0
                  }}
                >
                  {userProfile.avatarUrl ? (
                    <img
                      src={userProfile.avatarUrl}
                      alt={displayName}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    displayName.charAt(0).toUpperCase()
                  )}
                </div>

                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 15,
                      fontWeight: 600,
                      color: 'var(--ink)',
                      letterSpacing: language === 'hi' ? '0' : '-0.01em'
                    }}
                  >
                    {displayName}
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--mute)', marginTop: 1 }}>
                    {getProfessionLabel(userProfile.profession || userProfile.title)} ·{' '}
                    {t.memberSince} {userProfile.joinedDate || '2026'}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setNameVal(userProfile.name);
                    setProfessionVal(userProfile.profession || userProfile.title || 'Researcher');
                    setIsEditingProfile(true);
                  }}
                >
                  <Icon name="pencil" size={13} />
                  <span>{t.editProfile}</span>
                </button>
                <button
                  type="button"
                  className="btn ghost"
                  onClick={onLogout}
                  title={t.logout}
                  style={{ color: 'var(--mute)' }}
                >
                  <Icon name="log-out" size={14} />
                  <span>{t.logout}</span>
                </button>
              </div>
            </div>
          )}

          {/* Quiet Inline Metrics Summary */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px 20px',
              padding: '11px 0',
              borderBottom: '1px solid var(--line)',
              fontSize: 12.5,
              color: 'var(--mute)'
            }}
          >
            <span>
              <strong className="tabular-nums" style={{ color: 'var(--ink)', fontWeight: 600 }}>
                {activeNotes.length}
              </strong>{' '}
              {t.metricActiveNotes}
            </span>
            <span>
              <strong className="tabular-nums" style={{ color: 'var(--ink)', fontWeight: 600 }}>
                {quotesCount}
              </strong>{' '}
              {t.metricCitations}
            </span>
            <span>
              <strong className="tabular-nums" style={{ color: 'var(--ink)', fontWeight: 600 }}>
                {totalWords.toLocaleString()}
              </strong>{' '}
              {t.metricWords}
            </span>
            <span
              className="tabular-nums"
              style={{ marginLeft: 'auto', fontFamily: 'var(--mono)', fontSize: 12 }}
            >
              {formatBytes(measuredBytes)} · {t.offlineSqlitePill}
            </span>
          </div>
        </div>
      </section>

      {/* Section 2: Preferences */}
      <section style={{ marginBottom: 28 }}>
        <h2 style={sectionLabelStyle}>
          {t.appearance} & {t.languages}
        </h2>

        <div style={{ borderTop: '1px solid var(--line)' }}>
          {/* Language */}
          <div style={rowStyle}>
            <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)' }}>
              {t.interfaceLanguage}
            </span>
            <select
              value={language}
              onChange={(e) => onSelectLanguage(e.target.value as AppLanguage)}
              aria-label={t.interfaceLanguage}
              style={{
                padding: '6px 10px',
                borderRadius: 8,
                border: '1px solid var(--line-strong)',
                background: 'var(--surface)',
                color: 'var(--ink)',
                fontSize: 13,
                fontWeight: 500,
                cursor: 'pointer',
                minWidth: 155
              }}
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.native}
                </option>
              ))}
            </select>
          </div>

          {/* Theme */}
          <div style={rowStyle}>
            <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)' }}>
              {t.appearance}
            </span>
            <div className="seg">
              <button
                type="button"
                className={theme === 'light' ? 'on' : ''}
                onClick={() => {
                  if (theme !== 'light') onToggleTheme();
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, padding: '4px 11px' }}
              >
                <Icon name="sun" size={13} />
                <span>{t.lightMode}</span>
              </button>
              <button
                type="button"
                className={theme === 'dark' ? 'on' : ''}
                onClick={() => {
                  if (theme !== 'dark') onToggleTheme();
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, padding: '4px 11px' }}
              >
                <Icon name="moon" size={13} />
                <span>{t.darkMode}</span>
              </button>
            </div>
          </div>

          {/* Font Size */}
          <div style={rowStyle}>
            <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)' }}>
              {t.proseSize}
            </span>
            <div className="seg">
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
                  className={fontSize === sz ? 'on' : ''}
                  onClick={() => onSelectFontSize(sz)}
                  style={{ fontSize: 12.5, padding: '4px 10px' }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Data */}
      <section>
        <h2 style={sectionLabelStyle}>{t.dataBackups}</h2>

        <div style={{ borderTop: '1px solid var(--line)' }}>
          <div style={rowStyle}>
            <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)' }}>
              {t.exportNotes}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn" onClick={onExportZip}>
                <Icon name="download" size={13} />
                <span>{t.exportZipBtn}</span>
              </button>
              <button type="button" className="btn" onClick={onExportMarkdown}>
                <Icon name="file-text" size={13} />
                <span>{t.exportMarkdownBtn}</span>
              </button>
            </div>
          </div>

          <div style={rowStyle}>
            <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)' }}>
              {t.resetAllData}
            </span>
            <button type="button" className="btn danger" onClick={onClearData}>
              <Icon name="trash" size={13} />
              <span>{t.resetBtn}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
