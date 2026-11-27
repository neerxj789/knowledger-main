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
  const isHindi = language === 'hi';

  const displayName = userProfile.name?.trim() || 'Unknown User';
  const currentProfession = userProfile.profession || userProfile.title || 'Researcher';

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [nameVal, setNameVal] = useState(displayName);
  const [professionVal, setProfessionVal] = useState(currentProfession);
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
    const match = professionOptions.find(
      (p) => p.value.toLowerCase() === (raw || '').toLowerCase()
    );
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
      name: nameVal.trim() || 'Unknown User',
      profession: professionVal || 'Researcher',
      title: professionVal || 'Researcher'
    });
    setIsEditingProfile(false);
  };

  const cardStyle: React.CSSProperties = {
    background: 'var(--surface)',
    border: '1px solid var(--line)',
    borderRadius: 12,
    overflow: 'hidden'
  };

  const sectionLabelStyle: React.CSSProperties = {
    fontSize: 11,
    fontWeight: 600,
    color: 'var(--mute)',
    textTransform: 'uppercase',
    letterSpacing: isHindi ? '0' : '0.07em',
    margin: '0 0 8px 2px'
  };

  return (
    <div
      className="mx-auto w-full max-w-[540px] px-4 sm:px-6 pt-5 sm:pt-7 pb-24"
      style={{ color: 'var(--ink)' }}
    >
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleAvatarChange}
      />

      {/* Page Title */}
      <div className="flex items-baseline justify-between gap-3 mb-6">
        <h1
          className="text-[22px] sm:text-[24px] font-bold m-0"
          style={{
            fontFamily: 'var(--primary)',
            letterSpacing: isHindi ? '0' : '-0.025em',
            color: 'var(--ink)'
          }}
        >
          {t.settings}
        </h1>
        <span
          className="text-[11.5px] tabular-nums shrink-0"
          style={{ color: 'var(--mute)', fontFamily: 'var(--mono)' }}
        >
          {formatBytes(measuredBytes)}
        </span>
      </div>

      <div className="space-y-6">
        {/* Card 1: Profile & Summary */}
        <section>
          <h2 style={sectionLabelStyle}>{t.account}</h2>

          <div style={cardStyle}>
            {isEditingProfile ? (
              <div className="p-4 space-y-3.5">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    title={t.changePhoto}
                    className="w-11 h-11 rounded-full overflow-hidden flex items-center justify-center shrink-0 text-[16px] font-semibold"
                    style={{
                      background: userProfile.avatarUrl ? 'var(--sunk)' : 'var(--btn-pri-bg)',
                      color: 'var(--btn-pri-ink)',
                      border: '1px solid var(--line-strong)'
                    }}
                  >
                    {userProfile.avatarUrl ? (
                      <img
                        src={userProfile.avatarUrl}
                        alt={displayName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      displayName.charAt(0).toUpperCase()
                    )}
                  </button>
                  <button
                    type="button"
                    className="btn !h-8 !px-3 !text-xs"
                    onClick={() => avatarInputRef.current?.click()}
                  >
                    <Icon name="camera" size={13} />
                    <span>{t.changePhoto}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      className="block text-[12px] font-medium mb-1"
                      style={{ color: 'var(--mute)' }}
                    >
                      {t.nameLabel}
                    </label>
                    <input
                      type="text"
                      value={nameVal}
                      onChange={(e) => setNameVal(e.target.value)}
                      placeholder="Unknown User"
                      className="w-full h-9 px-2.5 text-[13.5px] rounded-lg"
                      style={{
                        border: '1px solid var(--line-strong)',
                        background: 'var(--bg)',
                        color: 'var(--ink)'
                      }}
                    />
                  </div>

                  <div>
                    <label
                      className="block text-[12px] font-medium mb-1"
                      style={{ color: 'var(--mute)' }}
                    >
                      {t.professionLabel}
                    </label>
                    <select
                      value={professionVal}
                      onChange={(e) => setProfessionVal(e.target.value)}
                      className="w-full h-9 px-2.5 text-[13.5px] rounded-lg"
                      style={{
                        border: '1px solid var(--line-strong)',
                        background: 'var(--bg)',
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

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    className="btn ghost !h-8 !px-3 !text-xs"
                    onClick={() => setIsEditingProfile(false)}
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="button"
                    className="btn pri !h-8 !px-3.5 !text-xs"
                    onClick={handleSaveProfile}
                  >
                    {t.saveChanges}
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    title={t.changePhoto}
                    className="w-11 h-11 rounded-full overflow-hidden flex items-center justify-center shrink-0 text-[16px] font-semibold"
                    style={{
                      background: userProfile.avatarUrl ? 'var(--sunk)' : 'var(--btn-pri-bg)',
                      color: 'var(--btn-pri-ink)',
                      border: '1px solid var(--line-strong)'
                    }}
                  >
                    {userProfile.avatarUrl ? (
                      <img
                        src={userProfile.avatarUrl}
                        alt={displayName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      displayName.charAt(0).toUpperCase()
                    )}
                  </button>

                  <div className="min-w-0">
                    <div
                      className="text-[15px] font-semibold truncate"
                      style={{
                        color: 'var(--ink)',
                        letterSpacing: isHindi ? '0' : '-0.01em'
                      }}
                    >
                      {displayName}
                    </div>
                    <div className="text-[12.5px] truncate" style={{ color: 'var(--mute)' }}>
                      {getProfessionLabel(currentProfession)} · {userProfile.joinedDate || '2026'}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn !h-8 !px-3 !text-xs shrink-0 whitespace-nowrap"
                  onClick={() => {
                    setNameVal(displayName);
                    setProfessionVal(currentProfession);
                    setIsEditingProfile(true);
                  }}
                >
                  <Icon name="pencil" size={13} />
                  <span>{t.editProfile}</span>
                </button>
              </div>
            )}

            {/* Balanced 3-Column Metrics Strip */}
            <div
              className="grid grid-cols-3"
              style={{
                borderTop: '1px solid var(--line)',
                background: 'var(--bg)'
              }}
            >
              {[
                { value: activeNotes.length.toLocaleString(), label: t.metricActiveNotes },
                { value: quotesCount.toLocaleString(), label: t.metricCitations },
                { value: totalWords.toLocaleString(), label: t.metricWords }
              ].map((stat, idx) => (
                <div
                  key={stat.label}
                  className="py-2.5 px-2 text-center"
                  style={{
                    borderLeft: idx > 0 ? '1px solid var(--line)' : 'none'
                  }}
                >
                  <div
                    className="text-[14.5px] font-semibold tabular-nums leading-tight"
                    style={{ color: 'var(--ink)' }}
                  >
                    {stat.value}
                  </div>
                  <div
                    className="text-[11px] mt-0.5 truncate"
                    style={{ color: 'var(--mute)' }}
                  >
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Card 2: Preferences (Strictly Single-Line Rows) */}
        <section>
          <h2 style={sectionLabelStyle}>
            {t.appearance} & {t.languages}
          </h2>

          <div style={cardStyle}>
            {/* Row 1: Language */}
            <div
              className="flex items-center justify-between gap-3 px-4 min-h-[52px] py-2"
              style={{ borderBottom: '1px solid var(--line)' }}
            >
              <span className="text-[13.5px] font-medium truncate" style={{ color: 'var(--ink)' }}>
                {t.interfaceLanguage}
              </span>
              <select
                value={language}
                onChange={(e) => onSelectLanguage(e.target.value as AppLanguage)}
                aria-label={t.interfaceLanguage}
                className="h-8 px-2.5 rounded-lg text-[12.5px] font-medium shrink-0 max-w-[152px]"
                style={{
                  border: '1px solid var(--line-strong)',
                  background: 'var(--bg)',
                  color: 'var(--ink)',
                  cursor: 'pointer'
                }}
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.native}
                  </option>
                ))}
              </select>
            </div>

            {/* Row 2: Theme */}
            <div
              className="flex items-center justify-between gap-3 px-4 min-h-[52px] py-2"
              style={{ borderBottom: '1px solid var(--line)' }}
            >
              <span className="text-[13.5px] font-medium truncate" style={{ color: 'var(--ink)' }}>
                {t.appearance}
              </span>
              <div className="seg shrink-0">
                <button
                  type="button"
                  className={theme === 'light' ? 'on' : ''}
                  onClick={() => {
                    if (theme !== 'light') onToggleTheme();
                  }}
                  title={t.lightMode}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: 12,
                    padding: '4px 10px',
                    whiteSpace: 'nowrap'
                  }}
                >
                  <Icon name="sun" size={13} />
                  <span>{t.lightMode.replace(/\s*mode$/i, '')}</span>
                </button>
                <button
                  type="button"
                  className={theme === 'dark' ? 'on' : ''}
                  onClick={() => {
                    if (theme !== 'dark') onToggleTheme();
                  }}
                  title={t.darkMode}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: 12,
                    padding: '4px 10px',
                    whiteSpace: 'nowrap'
                  }}
                >
                  <Icon name="moon" size={13} />
                  <span>{t.darkMode.replace(/\s*mode$/i, '')}</span>
                </button>
              </div>
            </div>

            {/* Row 3: Font Size */}
            <div className="flex items-center justify-between gap-3 px-4 min-h-[52px] py-2">
              <span className="text-[13.5px] font-medium truncate" style={{ color: 'var(--ink)' }}>
                {t.proseSize}
              </span>
              <div className="seg shrink-0">
                {(
                  [
                    ['standard', '16px', t.sizeStandard],
                    ['comfort', '18px', t.sizeComfort],
                    ['large', '20px', t.sizeLarge]
                  ] as const
                ).map(([sz, shortLabel, fullTitle]) => (
                  <button
                    key={sz}
                    type="button"
                    className={fontSize === sz ? 'on' : ''}
                    onClick={() => onSelectFontSize(sz)}
                    title={fullTitle}
                    aria-label={fullTitle}
                    style={{
                      fontSize: 12,
                      padding: '4px 9px',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {shortLabel}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Card 3: Data & Backups (Separate Aligned Single-Line Rows) */}
        <section>
          <h2 style={sectionLabelStyle}>{t.dataBackups}</h2>

          <div style={cardStyle}>
            <div
              className="flex items-center justify-between gap-3 px-4 min-h-[52px] py-2.5"
              style={{ borderBottom: '1px solid var(--line)' }}
            >
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium truncate" style={{ color: 'var(--ink)' }}>
                  {t.exportZipBtn}
                </div>
                <div className="text-[11.5px] truncate" style={{ color: 'var(--mute)' }}>
                  TXT + DOCX · {t.offlineSqlitePill}
                </div>
              </div>
              <button
                type="button"
                className="btn !h-8 !px-3 !text-xs shrink-0 whitespace-nowrap"
                onClick={onExportZip}
              >
                <Icon name="download" size={13} />
                <span>ZIP</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 px-4 min-h-[52px] py-2.5">
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium truncate" style={{ color: 'var(--ink)' }}>
                  {t.exportMarkdownBtn}
                </div>
                <div className="text-[11.5px] truncate" style={{ color: 'var(--mute)' }}>
                  .md · {t.exportNotes}
                </div>
              </div>
              <button
                type="button"
                className="btn !h-8 !px-3 !text-xs shrink-0 whitespace-nowrap"
                onClick={onExportMarkdown}
              >
                <Icon name="file-text" size={13} />
                <span>.MD</span>
              </button>
            </div>
          </div>
        </section>

        {/* Card 4: Session & Danger Zone */}
        <section>
          <div style={cardStyle}>
            <div
              className="flex items-center justify-between gap-3 px-4 min-h-[52px] py-2.5"
              style={{ borderBottom: '1px solid var(--line)' }}
            >
              <span className="text-[13.5px] font-medium truncate" style={{ color: 'var(--ink)' }}>
                {t.logout}
              </span>
              <button
                type="button"
                className="btn !h-8 !px-3 !text-xs shrink-0 whitespace-nowrap"
                onClick={onLogout}
              >
                <Icon name="log-out" size={13} />
                <span>{t.logout}</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 px-4 min-h-[52px] py-2.5">
              <span className="text-[13.5px] font-medium truncate" style={{ color: 'var(--ink)' }}>
                {t.resetAllData}
              </span>
              <button
                type="button"
                className="btn danger !h-8 !px-3 !text-xs shrink-0 whitespace-nowrap"
                onClick={onClearData}
              >
                <Icon name="trash" size={13} />
                <span>{t.resetBtn}</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
