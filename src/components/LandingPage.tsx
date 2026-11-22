import React from 'react';
import { AppLanguage } from '../types';
import { LANGUAGE_OPTIONS, TRANSLATIONS } from '../i18n/translations';
import { Icon } from './Icon';

interface LandingPageProps {
  language: AppLanguage;
  onSelectLanguage: (lang: AppLanguage) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  hasOnboarded: boolean;
  onStartResearching: () => void;
  onOpenNotepad: () => void;
}

export function LandingPage({
  language,
  onSelectLanguage,
  theme,
  onToggleTheme,
  hasOnboarded,
  onStartResearching,
  onOpenNotepad
}: LandingPageProps) {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;
  const primaryAction = hasOnboarded ? onOpenNotepad : onStartResearching;
  const isHindi = language === 'hi';

  return (
    <div
      style={{
        height: '100%',
        overflowY: 'auto',
        background: 'var(--bg)',
        color: 'var(--ink)',
        fontFamily: 'var(--ui)'
      }}
    >
      {/* Minimal 3-Zone Top Header */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          background: 'var(--bg)',
          borderBottom: '1px solid var(--line)',
          padding: '14px 24px'
        }}
      >
        <div
          style={{
            maxWidth: 1120,
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16
          }}
        >
          {/* Left: Wordmark Brand */}
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <span
              style={{
                fontFamily: 'var(--primary)',
                fontWeight: 700,
                fontSize: 17,
                letterSpacing: isHindi ? '0' : '-0.025em',
                color: 'var(--ink)'
              }}
            >
              {t.appName}
            </span>
          </div>

          {/* Center: Clean Anchor Links */}
          <nav
            className="hidden md:flex items-center gap-7"
            style={{ fontSize: 13.5, color: 'var(--mute)' }}
          >
            <a
              href="#features"
              style={{ color: 'inherit', textDecoration: 'none', fontWeight: 500, whiteSpace: 'nowrap' }}
            >
              {t.featEditorTitle}
            </a>
            <a
              href="#research"
              style={{ color: 'inherit', textDecoration: 'none', fontWeight: 500, whiteSpace: 'nowrap' }}
            >
              {t.researchBrowser}
            </a>
            <a
              href="#privacy"
              style={{ color: 'inherit', textDecoration: 'none', fontWeight: 500, whiteSpace: 'nowrap' }}
            >
              {t.offlineSqlitePill}
            </a>
          </nav>

          {/* Right: Language + Theme + Primary CTA */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <select
              value={language}
              onChange={(e) => onSelectLanguage(e.target.value as AppLanguage)}
              aria-label={t.languages}
              style={{
                height: 36,
                padding: '0 10px',
                borderRadius: 8,
                border: '1px solid var(--line)',
                background: 'var(--surface)',
                color: 'var(--ink)',
                fontSize: 13,
                fontWeight: 500,
                cursor: 'pointer'
              }}
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.native}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="btn"
              onClick={onToggleTheme}
              aria-label={theme === 'light' ? t.darkMode : t.lightMode}
              style={{ width: 36, height: 36, padding: 0, justifyContent: 'center' }}
            >
              <Icon name={theme === 'light' ? 'moon' : 'sun'} size={16} />
            </button>

            <button
              type="button"
              className="btn pri"
              onClick={primaryAction}
              style={{ height: 36, padding: '0 16px', fontSize: 13.5, fontWeight: 600 }}
            >
              <Icon name="edit" size={15} />
              <span>{t.openNotepad}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section
        style={{
          maxWidth: 1020,
          margin: '0 auto',
          padding: '72px 24px 56px',
          textAlign: 'center'
        }}
      >
        <p
          style={{
            fontSize: 11.5,
            fontWeight: 600,
            letterSpacing: isHindi ? '0' : '0.09em',
            textTransform: 'uppercase',
            color: 'var(--accent)',
            margin: '0 auto 14px'
          }}
        >
          {t.landingEyebrow}
        </p>

        <h1
          style={{
            fontFamily: 'var(--primary)',
            fontSize: 'clamp(40px, 5.6vw, 62px)',
            lineHeight: isHindi ? 1.22 : 1.06,
            fontWeight: 700,
            letterSpacing: isHindi ? '0' : '-0.035em',
            margin: '0 auto 18px',
            maxWidth: 760,
            textWrap: 'balance',
            color: 'var(--ink)'
          }}
        >
          {t.landingHeroTitle}
        </h1>

        <p
          style={{
            fontSize: 'clamp(16.5px, 1.8vw, 19px)',
            color: 'var(--mute)',
            lineHeight: 1.6,
            maxWidth: 560,
            margin: '0 auto 30px',
            fontWeight: 400
          }}
        >
          {t.landingHeroSubtitle}
        </p>

        {/* Primary Hero CTA + Optional Switch Profile Link */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
            marginBottom: 56
          }}
        >
          <button
            type="button"
            className="btn pri"
            onClick={primaryAction}
            style={{
              padding: '13px 26px',
              fontSize: 15,
              borderRadius: 10,
              fontWeight: 600
            }}
          >
            <Icon name="edit" size={17} />
            <span>{t.openNotepad}</span>
          </button>

          {hasOnboarded && (
            <button
              type="button"
              onClick={onStartResearching}
              style={{
                fontSize: 13,
                fontWeight: 500,
                color: 'var(--mute)',
                textDecoration: 'underline',
                textUnderlineOffset: '3px',
                padding: '2px 6px'
              }}
            >
              {t.switchProfile}
            </button>
          )}
        </div>

        {/* Realistic Split-Pane Workspace Preview */}
        <div
          style={{
            background: 'var(--bg)',
            border: '1px solid var(--line)',
            borderRadius: 16,
            overflow: 'hidden',
            textAlign: 'left',
            maxWidth: 940,
            margin: '0 auto'
          }}
        >
          {/* Minimalist Window Bar */}
          <div
            style={{
              padding: '10px 18px',
              background: 'var(--surface)',
              borderBottom: '1px solid var(--line)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10
            }}
          >
            <span
              style={{
                fontFamily: 'var(--primary)',
                fontSize: 13,
                fontWeight: 600,
                letterSpacing: isHindi ? '0' : '-0.015em',
                color: 'var(--ink)'
              }}
            >
              {t.appName}
            </span>

            <span
              style={{
                fontSize: 12,
                fontWeight: 500,
                color: 'var(--mute)'
              }}
            >
              {t.offlineSqlitePill}
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))'
            }}
          >
            {/* Left Pane: Formatted Note Preview */}
            <div style={{ padding: '24px 26px', borderRight: '1px solid var(--line)', background: 'var(--bg)' }}>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: isHindi ? '0' : '0.07em',
                  color: 'var(--accent)',
                  marginBottom: 8
                }}
              >
                {t.notes}
              </div>
              <div
                style={{
                  fontFamily: 'var(--primary)',
                  fontSize: 17,
                  fontWeight: 600,
                  lineHeight: 1.3,
                  letterSpacing: isHindi ? '0' : '-0.015em',
                  marginBottom: 8,
                  color: 'var(--ink)'
                }}
              >
                {t.featEditorTitle}
              </div>
              <p style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--mute)', margin: '0 0 14px' }}>
                {t.featEditorDesc}
              </p>

              {/* Checklist preview */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--ink)' }}>
                  <span
                    style={{
                      width: 15,
                      height: 15,
                      borderRadius: 4,
                      background: 'var(--accent)',
                      color: '#ffffff',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    <Icon name="check" size={11} />
                  </span>
                  <span style={{ fontWeight: 500 }}>{t.featMediaTitle}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--mute)' }}>
                  <span
                    style={{
                      width: 15,
                      height: 15,
                      borderRadius: 4,
                      border: '1.5px solid var(--line-strong)',
                      background: 'var(--bg)',
                      display: 'inline-block',
                      flexShrink: 0
                    }}
                  />
                  <span>{t.featTableTitle}</span>
                </div>
              </div>

              {/* Bordered Quote Card */}
              <div
                style={{
                  border: '1px solid var(--line)',
                  padding: '10px 14px',
                  background: 'var(--surface)',
                  borderRadius: 8,
                  fontFamily: 'var(--primary)',
                  fontStyle: isHindi ? 'normal' : 'italic',
                  fontSize: 12.5,
                  lineHeight: 1.55,
                  color: 'var(--ink)'
                }}
              >
                &ldquo;{t.landingQuote}&rdquo;
              </div>
            </div>

            {/* Right Pane: Unified Research Search + Sources */}
            <div id="research" style={{ padding: '24px 26px', background: 'var(--surface)' }}>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: isHindi ? '0' : '0.07em',
                  color: 'var(--accent)',
                  marginBottom: 8
                }}
              >
                {t.researchBrowser}
              </div>

              {/* Clean Search Preview Bar */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 12px',
                  borderRadius: 8,
                  border: '1px solid var(--line)',
                  background: 'var(--bg)',
                  color: 'var(--mute)',
                  fontSize: 13,
                  marginBottom: 14
                }}
              >
                <Icon name="search" size={14} style={{ color: 'var(--accent)' }} />
                <span style={{ color: 'var(--ink)', fontWeight: 500 }}>{t.featWikiTitle}</span>
              </div>

              {/* Unified Search Result Cards */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[
                  {
                    domain: 'wikipedia.org',
                    title: t.sourceWikipedia,
                    desc: t.featWikiDesc
                  },
                  {
                    domain: 'openalex.org',
                    title: t.sourceOpenAlex,
                    desc: t.searchOpenAlex
                  },
                  {
                    domain: 'archive.org',
                    title: t.sourceArchive,
                    desc: t.searchArchive
                  }
                ].map((item, idx) => (
                  <div
                    key={item.domain}
                    style={{
                      background: 'var(--bg)',
                      border: '1px solid var(--line)',
                      borderRadius: 8,
                      padding: '10px 12px'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        marginBottom: 3
                      }}
                    >
                      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>
                        {item.title}
                      </span>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 500,
                          color: idx === 0 ? 'var(--accent)' : 'var(--mute)',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {item.domain}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: 'var(--mute)',
                        lineHeight: 1.45,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {item.desc}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Pillars Grid */}
      <section
        id="features"
        style={{
          maxWidth: 1060,
          margin: '0 auto',
          padding: '60px 24px 80px'
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 44 }}>
          <h2
            style={{
              fontFamily: 'var(--primary)',
              fontSize: 'clamp(28px, 3.6vw, 38px)',
              lineHeight: isHindi ? 1.25 : 1.15,
              fontWeight: 700,
              letterSpacing: isHindi ? '0' : '-0.025em',
              textWrap: 'balance',
              maxWidth: 660,
              margin: '0 auto 12px',
              color: 'var(--ink)'
            }}
          >
            {t.landingFeaturesTitle}
          </h2>
          <p style={{ color: 'var(--mute)', fontSize: 16, maxWidth: 520, margin: '0 auto', lineHeight: 1.6 }}>
            {t.landingFeaturesSub}
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: 18
          }}
        >
          {[
            { icon: 'edit', title: t.featEditorTitle, desc: t.featEditorDesc },
            { icon: 'compass', title: t.featWikiTitle, desc: t.featWikiDesc },
            { icon: 'image', title: t.featMediaTitle, desc: t.featMediaDesc },
            { icon: 'table', title: t.featTableTitle, desc: t.featTableDesc },
            { icon: 'download', title: t.featExportTitle, desc: t.featExportDesc },
            { icon: 'database', title: t.featOfflineTitle, desc: t.featOfflineDesc }
          ].map((feat) => (
            <div
              key={feat.title}
              style={{
                padding: 22,
                background: 'var(--surface)',
                border: '1px solid var(--line)',
                borderRadius: 12
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 9,
                  background: 'var(--bg)',
                  border: '1px solid var(--line)',
                  color: 'var(--accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 14
                }}
              >
                <Icon name={feat.icon} size={18} />
              </div>
              <h3
                style={{
                  fontFamily: 'var(--primary)',
                  fontSize: 16,
                  fontWeight: 600,
                  lineHeight: 1.35,
                  letterSpacing: isHindi ? '0' : '-0.015em',
                  marginBottom: 6,
                  color: 'var(--ink)'
                }}
              >
                {feat.title}
              </h3>
              <p
                style={{
                  color: 'var(--mute)',
                  fontSize: 14,
                  lineHeight: 1.6,
                  margin: 0
                }}
              >
                {feat.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA Footer */}
      <footer
        id="privacy"
        style={{
          background: 'var(--surface)',
          borderTop: '1px solid var(--line)',
          padding: '60px 24px 64px',
          textAlign: 'center'
        }}
      >
        <div style={{ maxWidth: 580, margin: '0 auto' }}>
          <h2
            style={{
              fontFamily: 'var(--primary)',
              fontSize: 'clamp(26px, 3.2vw, 34px)',
              lineHeight: isHindi ? 1.25 : 1.16,
              fontWeight: 700,
              letterSpacing: isHindi ? '0' : '-0.025em',
              marginBottom: 10,
              color: 'var(--ink)'
            }}
          >
            {t.landingFooterTitle}
          </h2>
          <p style={{ color: 'var(--mute)', fontSize: 15.5, marginBottom: 26, lineHeight: 1.6 }}>
            {t.landingFooterSub}
          </p>
          <button
            type="button"
            className="btn pri"
            onClick={primaryAction}
            style={{ padding: '12px 26px', fontSize: 15, borderRadius: 10, fontWeight: 600 }}
          >
            <Icon name="edit" size={16} />
            <span>{t.openNotepad}</span>
          </button>
          <div style={{ marginTop: 28, fontSize: 12.5, color: 'var(--mute)' }}>
            {t.appName} · {t.offlineSqlitePill}
          </div>
        </div>
      </footer>
    </div>
  );
}
