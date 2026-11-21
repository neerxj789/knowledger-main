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

  // Measure actual app memory footprint in SQLite (or fallback serialized data size)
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

  return (
    <div className="page" style={{ maxWidth: 780, margin: '0 auto', paddingBottom: 64 }}>
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleAvatarChange}
      />

      {/* Page Heading */}
      <div style={{ marginBottom: 22 }}>
        <h1
          style={{
            fontSize: 28,
            fontFamily: 'var(--ui)',
            fontWeight: 600,
            margin: 0,
            letterSpacing: '-0.02em'
          }}
        >
          {t.profile}
        </h1>
        <p style={{ color: 'var(--mute)', fontSize: 14, marginTop: 4 }}>{t.accountSubtitle}</p>
      </div>

      {/* LEVEL 1: Centered Profile Card (Centered Avatar + Name + Profession + Pills) */}
      <div
        className="card"
        style={{
          padding: '28px 24px',
          marginBottom: 24,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center'
        }}
      >
        <div style={{ position: 'relative', marginBottom: 14 }}>
          <div
            onClick={() => avatarInputRef.current?.click()}
            title={t.changePhoto}
            style={{
              width: 88,
              height: 88,
              borderRadius: 99,
              background: userProfile.avatarUrl ? 'var(--sunk)' : 'var(--btn-pri-bg)',
              color: 'var(--btn-pri-ink)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'var(--ui)',
              fontSize: 34,
              fontWeight: 600,
              overflow: 'hidden',
              cursor: 'pointer',
              border: '1px solid var(--line-strong)'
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
            onClick={() => avatarInputRef.current?.click()}
            aria-label={t.changePhoto}
            title={t.changePhoto}
            style={{
              position: 'absolute',
              right: -2,
              bottom: -2,
              width: 28,
              height: 28,
              borderRadius: 99,
              background: 'var(--surface)',
              border: '1px solid var(--line-strong)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--ink)'
            }}
          >
            <Icon name="camera" size={14} />
          </button>
        </div>

        {isEditingProfile ? (
          <div
            style={{
              width: '100%',
              maxWidth: 340,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              textAlign: 'left',
              marginTop: 4
            }}
          >
            <div>
              <label style={{ fontSize: 11, color: 'var(--mute)', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                {t.nameLabel}
              </label>
              <input
                type="text"
                value={nameVal}
                onChange={(e) => setNameVal(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  fontSize: 14,
                  borderRadius: 8,
                  border: '1px solid var(--accent)',
                  background: 'var(--surface)',
                  color: 'var(--ink)'
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: 11, color: 'var(--mute)', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                {t.professionLabel}
              </label>
              <select
                value={professionVal}
                onChange={(e) => setProfessionVal(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  fontSize: 14,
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

            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 6 }}>
              <button type="button" className="btn pri" onClick={handleSaveProfile}>
                {t.saveChanges}
              </button>
              <button type="button" className="btn ghost" onClick={() => setIsEditingProfile(false)}>
                {t.cancel}
              </button>
            </div>
          </div>
        ) : (
          <>
            <h2 style={{ fontSize: 22, margin: 0, fontFamily: 'var(--ui)', fontWeight: 600, letterSpacing: '-0.02em' }}>{displayName}</h2>
            <div style={{ fontSize: 14, color: 'var(--mute)', marginTop: 4 }}>
              {getProfessionLabel(userProfile.profession || userProfile.title)}
            </div>

            {/* Concise Pills */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                marginTop: 14,
                flexWrap: 'wrap'
              }}
            >
              <span className="chip on">
                <Icon name="user" size={12} />
                <span>{getProfessionLabel(userProfile.profession || userProfile.title)}</span>
              </span>
              <span className="chip">
                {t.memberSince} {userProfile.joinedDate || '2026'}
              </span>
              <span className="chip">
                <Icon name="database" size={12} />
                <span>{t.offlineSqlitePill}</span>
              </span>
            </div>

            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                setNameVal(userProfile.name);
                setProfessionVal(userProfile.profession || userProfile.title || 'Researcher');
                setIsEditingProfile(true);
              }}
              style={{ marginTop: 14, fontSize: 12, color: 'var(--mute)' }}
            >
              <Icon name="pencil" size={13} />
              <span>{t.editProfile}</span>
            </button>
          </>
        )}
      </div>

      {/* LEVEL 2: 4-Col Desktop / 2-Col Mobile Metrics Grid */}
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: 18, fontFamily: 'var(--ui)', fontWeight: 600, letterSpacing: '-0.02em', marginBottom: 12 }}>
          {t.statistics}
        </h2>

        <div className="metrics-grid">
          <div className="card" style={{ padding: '18px 14px', textAlign: 'center', marginBottom: 0 }}>
            <div
              className="tabular-nums"
              style={{ fontSize: 28, fontWeight: 600, fontFamily: 'var(--ui)', color: 'var(--accent)', letterSpacing: '-0.02em' }}
            >
              {activeNotes.length}
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, marginTop: 4 }}>{t.metricActiveNotes}</div>
            <div style={{ fontSize: 11, color: 'var(--mute)', marginTop: 2 }}>{t.inNotebook}</div>
          </div>

          <div className="card" style={{ padding: '18px 14px', textAlign: 'center', marginBottom: 0 }}>
            <div
              className="tabular-nums"
              style={{ fontSize: 28, fontWeight: 600, fontFamily: 'var(--ui)', color: 'var(--ink)', letterSpacing: '-0.02em' }}
            >
              {quotesCount}
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, marginTop: 4 }}>{t.metricCitations}</div>
            <div style={{ fontSize: 11, color: 'var(--mute)', marginTop: 2 }}>{t.fromSources}</div>
          </div>

          <div className="card" style={{ padding: '18px 14px', textAlign: 'center', marginBottom: 0 }}>
            <div
              className="tabular-nums"
              style={{ fontSize: 28, fontWeight: 600, fontFamily: 'var(--ui)', color: 'var(--ink)', letterSpacing: '-0.02em' }}
            >
              {totalWords.toLocaleString()}
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, marginTop: 4 }}>{t.metricWords}</div>
            <div style={{ fontSize: 11, color: 'var(--mute)', marginTop: 2 }}>{t.acrossEntries}</div>
          </div>

          <div className="card" style={{ padding: '18px 14px', textAlign: 'center', marginBottom: 0 }}>
            <div
              className="tabular-nums"
              style={{ fontSize: 26, fontWeight: 600, fontFamily: 'var(--mono)', color: 'var(--accent)' }}
            >
              {formatBytes(measuredBytes)}
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, marginTop: 6 }}>{t.metricAppStorage}</div>
            <div style={{ fontSize: 11, color: 'var(--mute)', marginTop: 2 }}>{t.sqliteLocalSub}</div>
          </div>
        </div>
      </div>

      {/* LEVEL 3: App Language Switcher Dropdown */}
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: 18, fontFamily: 'var(--ui)', fontWeight: 600, letterSpacing: '-0.02em', marginBottom: 12 }}>
          {t.interfaceLanguage}
        </h2>

        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontSize: 13, color: 'var(--mute)', marginBottom: 12 }}>
            {t.interfaceLanguageDesc}
          </div>
          <select
            value={language}
            onChange={(e) => onSelectLanguage(e.target.value as AppLanguage)}
            aria-label={t.interfaceLanguage}
            style={{
              width: '100%',
              padding: '10px 14px',
              borderRadius: 8,
              border: '1px solid var(--line-strong)',
              background: 'var(--bg)',
              color: 'var(--ink)',
              fontSize: 14,
              fontWeight: 500,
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
      </div>

      {/* LEVEL 4: Portable Exports (ZIP with TXT + DOCX & Markdown — NO JSON) */}
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: 18, fontFamily: 'var(--ui)', fontWeight: 600, letterSpacing: '-0.02em', marginBottom: 12 }}>
          {t.dataBackups}
        </h2>

        <div className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ flex: 1, minWidth: 220 }}>
              <div style={{ fontSize: 15, fontWeight: 600 }}>{t.exportZipLabel}</div>
              <div style={{ fontSize: 12.5, color: 'var(--mute)', marginTop: 2 }}>{t.exportZipDesc}</div>
            </div>
            <button type="button" className="btn pri" onClick={onExportZip} style={{ padding: '9px 16px' }}>
              <Icon name="download" size={15} />
              <span>{t.exportZipBtn}</span>
            </button>
          </div>

          <div style={{ height: 1, background: 'var(--line)' }} />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ flex: 1, minWidth: 220 }}>
              <div style={{ fontSize: 15, fontWeight: 600 }}>{t.exportMarkdownLabel}</div>
              <div style={{ fontSize: 12.5, color: 'var(--mute)', marginTop: 2 }}>{t.exportMarkdownDesc}</div>
            </div>
            <button type="button" className="btn" onClick={onExportMarkdown} style={{ padding: '9px 16px' }}>
              <Icon name="file-text" size={15} />
              <span>{t.exportMarkdownBtn}</span>
            </button>
          </div>
        </div>
      </div>

      {/* LEVEL 5: Log Out (Preserves all local SQLite data) */}
      <div className="card" style={{ padding: 20, marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ fontSize: 15, fontWeight: 600 }}>{t.logout}</div>
            <div style={{ fontSize: 12.5, color: 'var(--mute)', marginTop: 2 }}>{t.logoutDesc}</div>
          </div>
          <button
            type="button"
            className="btn"
            onClick={onLogout}
            style={{ padding: '9px 16px' }}
          >
            <Icon name="log-out" size={15} />
            <span>{t.logout}</span>
          </button>
        </div>
      </div>

      {/* LEVEL 6: Reset Data */}
      <div className="card" style={{ borderColor: 'rgba(220, 38, 38, 0.3)', padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 600, color: '#dc2626' }}>{t.resetAllData}</div>
            <div style={{ fontSize: 12.5, color: 'var(--mute)', marginTop: 2 }}>{t.resetAllDesc}</div>
          </div>
          <button
            type="button"
            className="btn danger"
            onClick={onClearData}
          >
            <Icon name="trash" size={15} />
            <span>{t.resetBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
