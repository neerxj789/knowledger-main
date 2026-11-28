import React, { useState } from 'react';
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

const DEMO_CHECKLIST = [
  {
    id: 'click',
    lead: 'Click to type:',
    body: 'Tap or click anywhere in a note to write freely, or highlight text to reveal the icon toolbar for formatting, colors, and instant translation.'
  },
  {
    id: 'format',
    lead: 'Rich formatting:',
    body: 'Use headings, bold, italics, blockquotes, links, and highlights from the toolbar.'
  },
  {
    id: 'tables',
    lead: 'Insert tables & tasks:',
    body: 'Add tables with one-click row and column controls, plus interactive checkboxes.'
  },
  {
    id: 'media',
    lead: 'Upload photos & scribbles:',
    body: 'Upload real images from your device or draw sketches on the ink canvas.'
  },
  {
    id: 'research',
    lead: 'Unified Research Pane:',
    body: 'Search Wikipedia, OpenAlex academic papers, and the Internet Archive beside your notes, and clip quotes straight into your writing.'
  },
  {
    id: 'export',
    lead: 'Export anytime:',
    body: 'Use the menu (⋮) to save as DOCX, DOC, PDF, Markdown, or HTML—or back up your entire library as a ZIP (TXT + DOCX) in Account.'
  }
];

const LANDING_FAQS = [
  {
    q: 'What is Knowledger?',
    a: 'Knowledger is a free, private, offline-first research notepad that pairs a distraction-free rich-text editor with an integrated Research Browser for Wikipedia, OpenAlex academic papers, and the Internet Archive.'
  },
  {
    q: 'Is Knowledger private and does it work offline?',
    a: 'Yes. Every note, scrapbook clipping, image, and sketch is saved locally on your device using an in-browser SQLite database persisted to IndexedDB—with no required sign-up, no cloud tracking, and full offline reading and editing.'
  },
  {
    q: 'Which research sources can I search inside Knowledger?',
    a: 'Knowledger searches Wikipedia (full reader view with sections, infoboxes, and images), OpenAlex (academic papers, authors, abstracts, and citation counts), and the Internet Archive (books and archival texts) simultaneously from one search bar.'
  },
  {
    q: 'How do I save quotes and citations into my notes?',
    a: 'Select any text inside the Research Browser to save it to your collapsible Scrapbook grouped by note or General Highlights, then insert it directly into your writing as an attributed blockquote or turn it into a new note.'
  },
  {
    q: 'What export formats does Knowledger support?',
    a: 'You can export individual notes as DOCX, DOC, PDF, Markdown (.md), or HTML, or download your entire notebook as a single ZIP archive containing both plain text (.txt) and Word (.docx) files with embedded images and sketches.'
  },
  {
    q: 'Which languages does Knowledger support?',
    a: 'Knowledger supports 12 languages—English, Hindi, Spanish, French, German, Italian, Portuguese, Japanese, Korean, Chinese, Arabic, and Russian—translating the interface, Research Browser start page, Wikipedia lookups, and selected passages.'
  }
];

export function LandingPage({
  language,
  onSelectLanguage,
  theme,
  onToggleTheme,
  onOpenNotepad
}: LandingPageProps) {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;
  const primaryAction = onOpenNotepad;
  const isHindi = language === 'hi';

  const [demoChecked, setDemoChecked] = useState<Record<string, boolean>>({});
  const [demoResearchOpen, setDemoResearchOpen] = useState(true);

  const toggleDemoCheck = (id: string) => {
    setDemoChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  };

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
        className="sticky top-0 z-50 px-3.5 sm:px-6 py-2.5 sm:py-3.5"
        style={{
          background: 'var(--bg)',
          borderBottom: '1px solid var(--line)'
        }}
      >
        <div
          className="flex items-center justify-between gap-2 sm:gap-4"
          style={{
            maxWidth: 1160,
            margin: '0 auto'
          }}
        >
          {/* Left: Wordmark Brand */}
          <div className="flex items-center shrink-0">
            <span
              className="text-[15.5px] sm:text-[17px] font-bold"
              style={{
                fontFamily: 'var(--primary)',
                letterSpacing: isHindi ? '0' : '-0.025em',
                color: 'var(--ink)'
              }}
            >
              {t.appName}
            </span>
          </div>

          {/* Center: Clean Anchor Links */}
          <nav
            aria-label="Primary"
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
              href="#workspace-demo"
              style={{ color: 'inherit', textDecoration: 'none', fontWeight: 500, whiteSpace: 'nowrap' }}
            >
              {t.researchBrowser}
            </a>
            <a
              href="#faq"
              style={{ color: 'inherit', textDecoration: 'none', fontWeight: 500, whiteSpace: 'nowrap' }}
            >
              FAQ
            </a>
            <a
              href="#privacy"
              style={{ color: 'inherit', textDecoration: 'none', fontWeight: 500, whiteSpace: 'nowrap' }}
            >
              {t.offlineSqlitePill}
            </a>
          </nav>

          {/* Right: Language + Theme + Primary CTA */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Compact Mobile Language Picker */}
            <div
              className="relative sm:hidden inline-flex items-center justify-center gap-1 h-8 px-2 rounded-lg"
              style={{
                border: '1px solid var(--line)',
                background: 'var(--surface)',
                color: 'var(--ink)'
              }}
            >
              <span className="text-[11.5px] font-semibold uppercase leading-none">
                {language}
              </span>
              <Icon name="chevron-down" size={12} style={{ color: 'var(--mute)' }} />
              <select
                value={language}
                onChange={(e) => onSelectLanguage(e.target.value as AppLanguage)}
                aria-label={t.languages}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.native}
                  </option>
                ))}
              </select>
            </div>

            {/* Full Desktop Language Picker */}
            <select
              value={language}
              onChange={(e) => onSelectLanguage(e.target.value as AppLanguage)}
              aria-label={t.languages}
              className="hidden sm:block"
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
              className="btn !w-8 !h-8 sm:!w-9 sm:!h-9 !p-0 justify-center shrink-0"
              onClick={onToggleTheme}
              aria-label={theme === 'light' ? t.darkMode : t.lightMode}
            >
              <Icon name={theme === 'light' ? 'moon' : 'sun'} size={15} />
            </button>

            <button
              type="button"
              className="btn pri !h-8 sm:!h-9 !px-2.5 sm:!px-4 !text-[12px] sm:!text-[13.5px] !font-semibold whitespace-nowrap shrink-0"
              onClick={primaryAction}
            >
              <span className="hidden sm:inline-flex">
                <Icon name="edit" size={15} />
              </span>
              <span>{t.openNotepad}</span>
            </button>
          </div>
        </div>
      </header>

      <main>
      {/* Hero Section */}
      <section
        className="px-4 sm:px-6 pt-11 sm:pt-16 pb-10 sm:pb-14"
        style={{
          maxWidth: 1180,
          margin: '0 auto',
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

        {/* Primary Hero CTA */}
        <div
          className="flex flex-col items-center gap-3 mb-8 sm:mb-12"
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
        </div>

        {/* Exact Knowledger UI Demo Framed Over Painterly Backdrop for Contrast */}
        <div
          id="workspace-demo"
          className="relative rounded-2xl sm:rounded-[20px] overflow-hidden p-3 sm:p-5 md:p-8"
          style={{
            border: '1px solid var(--line)',
            background: '#2b5f8f'
          }}
        >
          {/* Painterly Landscape Backdrop */}
          <img
            src="/assets/aistudio/image_0ce53c5f.png"
            alt="Alpine pasture painting backdrop"
            referrerPolicy="no-referrer"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center',
              pointerEvents: 'none',
              userSelect: 'none'
            }}
          />

          {/* Subtle contrast vignette around the edges */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              background:
                theme === 'dark'
                  ? 'linear-gradient(180deg, rgba(10,12,18,0.28) 0%, rgba(10,12,18,0.42) 100%)'
                  : 'linear-gradient(180deg, rgba(10,20,35,0.08) 0%, rgba(10,20,35,0.16) 100%)',
              pointerEvents: 'none'
            }}
          />

          {/* Exact 3-Column Interactive App Window */}
          <div
            className="relative z-10 flex text-left overflow-hidden rounded-xl min-h-0 md:min-h-[540px] max-h-[300px] sm:max-h-[380px] md:max-h-none"
            style={{
              background: 'var(--bg)',
              color: 'var(--ink)',
              border:
                theme === 'dark'
                  ? '1px solid rgba(255, 255, 255, 0.14)'
                  : '1px solid rgba(10, 10, 10, 0.14)',
              boxShadow: '0 24px 64px rgba(10, 18, 32, 0.34), 0 6px 20px rgba(10, 18, 32, 0.18)'
            }}
          >
            {/* Left Sidebar */}
            <aside
              className="hidden md:flex flex-col"
              style={{
                width: 196,
                flexShrink: 0,
                background: 'var(--surface)',
                borderRight: '1px solid var(--line)',
                padding: '14px 10px',
                gap: 2
              }}
            >
              <div
                style={{
                  fontWeight: 700,
                  fontSize: 15,
                  letterSpacing: isHindi ? '0' : '-0.02em',
                  padding: '2px 8px 12px',
                  color: 'var(--ink)'
                }}
              >
                {t.appName}
              </div>

              <button
                type="button"
                onClick={primaryAction}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '7px 10px',
                  borderRadius: 7,
                  background: 'var(--elevated)',
                  border: '1px solid var(--line)',
                  color: 'var(--accent)',
                  fontSize: 12.5,
                  fontWeight: 600,
                  width: '100%',
                  textAlign: 'left'
                }}
              >
                <Icon name="file-text" size={14} />
                <span>{t.notes}</span>
              </button>

              {[
                { icon: 'bookmark', label: t.scrapbook },
                { icon: 'archive', label: t.archivedNotes },
                { icon: 'settings', label: t.settings }
              ].map((item) => (
                <button
                  key={item.icon}
                  type="button"
                  onClick={primaryAction}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '7px 10px',
                    borderRadius: 7,
                    color: 'var(--mute)',
                    fontSize: 12.5,
                    fontWeight: 500,
                    width: '100%',
                    textAlign: 'left'
                  }}
                >
                  <Icon name={item.icon} size={14} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.label}
                  </span>
                </button>
              ))}

              {/* Recent Notes Section */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '14px 8px 6px'
                }}
              >
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    color: 'var(--mute)',
                    textTransform: 'uppercase',
                    letterSpacing: isHindi ? '0' : '0.06em'
                  }}
                >
                  {t.recentNotes}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--mute)' }}>
                  <Icon name="search" size={11} />
                  <Icon name="pencil" size={11} />
                </div>
              </div>

              <button
                type="button"
                onClick={primaryAction}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '6px 9px',
                  borderRadius: 7,
                  background: 'var(--elevated)',
                  border: '1px solid var(--line)',
                  color: 'var(--ink)',
                  fontSize: 11.5,
                  fontWeight: 500,
                  width: '100%',
                  textAlign: 'left'
                }}
              >
                <Icon name="file-text" size={12} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  What is Knowledger? (G...
                </span>
              </button>

              {/* Bottom Controls */}
              <div style={{ marginTop: 'auto', paddingTop: 24, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 10px',
                    borderRadius: 7,
                    color: 'var(--mute)',
                    fontSize: 12,
                    fontWeight: 500,
                    width: '100%',
                    textAlign: 'left'
                  }}
                >
                  <Icon name={theme === 'light' ? 'moon' : 'sun'} size={14} />
                  <span>{theme === 'light' ? t.darkMode : t.lightMode}</span>
                </button>
                <button
                  type="button"
                  onClick={primaryAction}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 10px',
                    borderRadius: 7,
                    color: 'var(--mute)',
                    fontSize: 12,
                    fontWeight: 500,
                    width: '100%',
                    textAlign: 'left'
                  }}
                >
                  <Icon name="log-out" size={14} />
                  <span>{t.logout}</span>
                </button>
              </div>
            </aside>

            {/* Center Editor Pane */}
            <div
              style={{
                flex: 1,
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                background: 'var(--bg)'
              }}
            >
              {/* Workspace Top Bar */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 14px',
                  borderBottom: '1px solid var(--line)',
                  background: 'var(--bg)'
                }}
              >
                <div
                  style={{
                    display: 'inline-flex',
                    background: 'var(--surface)',
                    border: '1px solid var(--line)',
                    borderRadius: 7,
                    padding: 2
                  }}
                >
                  <span
                    style={{
                      padding: '3px 10px',
                      borderRadius: 5,
                      background: 'var(--elevated)',
                      border: '1px solid var(--line)',
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: 'var(--ink)'
                    }}
                  >
                    {t.notes}
                  </span>
                  <span
                    style={{
                      padding: '3px 10px',
                      fontSize: 11.5,
                      fontWeight: 500,
                      color: 'var(--mute)'
                    }}
                  >
                    {t.scrapbook}
                  </span>
                </div>

                <span style={{ flex: 1 }} />

                <button
                  type="button"
                  onClick={primaryAction}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '5px 10px',
                    borderRadius: 7,
                    border: '1px solid var(--line)',
                    background: 'var(--elevated)',
                    color: 'var(--ink)',
                    fontSize: 11.5,
                    fontWeight: 500,
                    whiteSpace: 'nowrap'
                  }}
                >
                  <Icon name="pencil" size={12} />
                  <span>{t.newNote}</span>
                </button>

                <button
                  type="button"
                  className="hidden lg:inline-flex"
                  onClick={() => setDemoResearchOpen((prev) => !prev)}
                  style={{
                    alignItems: 'center',
                    gap: 5,
                    padding: '5px 10px',
                    borderRadius: 7,
                    border: demoResearchOpen ? '1px solid transparent' : '1px solid var(--btn-pri-bg)',
                    background: demoResearchOpen ? 'transparent' : 'var(--btn-pri-bg)',
                    color: demoResearchOpen ? 'var(--ink)' : 'var(--btn-pri-ink)',
                    fontSize: 11.5,
                    fontWeight: 500,
                    whiteSpace: 'nowrap'
                  }}
                >
                  <Icon name="browser-search" size={13} />
                  <span>{t.researchBrowser}</span>
                </button>
              </div>

              {/* Editor Document Content */}
              <div className="p-3 sm:p-4 md:p-5 flex-1 min-w-0">
                {/* Note Title + Action Controls */}
                <div
                  className="flex items-center justify-between gap-2 mb-2.5 md:mb-3"
                >
                  <div
                    className="text-[14.5px] sm:text-[17px] md:text-[20px] truncate md:whitespace-normal"
                    style={{
                      fontWeight: 700,
                      letterSpacing: '-0.02em',
                      color: 'var(--ink)',
                      lineHeight: 1.25
                    }}
                  >
                    What is Knowledger? (Getting Started)
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    <span
                      className="hidden sm:inline-flex"
                      style={{
                        alignItems: 'center',
                        gap: 3,
                        fontSize: 11.5,
                        fontWeight: 600,
                        color: 'var(--accent)'
                      }}
                    >
                      <Icon name="tags" size={12} />
                      <span>3</span>
                    </span>
                    <span className="hidden sm:inline-flex" style={{ color: 'var(--mute)', gap: 6 }}>
                      <Icon name="undo" size={13} />
                      <Icon name="redo" size={13} />
                      <Icon name="more-vertical" size={13} />
                    </span>
                    <span
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 99,
                        background: 'var(--btn-pri-bg)',
                        color: 'var(--btn-pri-ink)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Icon name="check" size={12} />
                    </span>
                  </div>
                </div>

                {/* Rich Text Formatting Bar — single clean row on mobile, full wrap on desktop */}
                <div
                  className="flex items-center gap-[3px] flex-nowrap md:flex-wrap overflow-hidden mb-3 md:mb-3.5"
                  style={{
                    background: 'var(--surface)',
                    border: '1px solid var(--line)',
                    borderRadius: 8,
                    padding: '4px 6px',
                    color: 'var(--ink)'
                  }}
                >
                  <span
                    style={{
                      width: 24,
                      height: 22,
                      borderRadius: 5,
                      background: 'var(--accent-soft)',
                      color: 'var(--accent)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <Icon name="paragraph" size={12} />
                  </span>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 1,
                      padding: '0 4px',
                      fontSize: 11,
                      fontWeight: 600
                    }}
                  >
                    H<Icon name="chevron-down" size={10} />
                  </span>
                  <span style={{ width: 1, height: 14, background: 'var(--line)', margin: '0 2px' }} />
                  {['bold', 'italic', 'underline', 'strikethrough'].map((ic) => (
                    <span
                      key={ic}
                      style={{
                        width: 22,
                        height: 22,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Icon name={ic} size={12} />
                    </span>
                  ))}
                  <span style={{ width: 1, height: 14, background: 'var(--line)', margin: '0 2px' }} />
                  {['palette', 'highlighter'].map((ic) => (
                    <span
                      key={ic}
                      style={{
                        width: 22,
                        height: 22,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Icon name={ic} size={12} />
                    </span>
                  ))}
                  <span style={{ width: 1, height: 14, background: 'var(--line)', margin: '0 2px' }} />
                  <span
                    style={{
                      width: 24,
                      height: 22,
                      borderRadius: 5,
                      background: 'var(--accent-soft)',
                      color: 'var(--accent)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <Icon name="align-left" size={12} />
                  </span>
                  {[
                    'align-center',
                    'align-right',
                    'indent',
                    'outdent',
                    'list',
                    'list-ordered',
                    'check-square',
                    'quote',
                    'link',
                    'image',
                    'scribble',
                    'table'
                  ].map((ic) => (
                    <span
                      key={ic}
                      style={{
                        width: 22,
                        height: 22,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Icon name={ic} size={12} />
                    </span>
                  ))}
                </div>

                {/* Body Prose */}
                <div style={{ fontSize: 12.5, lineHeight: 1.6, color: 'var(--ink)' }}>
                  <p style={{ margin: '0 0 9px' }}>
                    <strong>What is Knowledger?</strong> Knowledger is a quiet workspace where you can
                    research and write side by side—everything saved privately on your device.
                  </p>
                  <p style={{ margin: '0 0 10px', color: 'var(--ink)' }}>
                    Try out these interactive steps to explore your workspace:
                  </p>

                  {/* Interactive Checklist */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {DEMO_CHECKLIST.map((item, idx) => {
                      const isChecked = !!demoChecked[item.id];
                      return (
                        <label
                          key={item.id}
                          onClick={() => toggleDemoCheck(item.id)}
                          className={idx >= 2 ? 'hidden md:flex' : 'flex'}
                          style={{
                            alignItems: 'flex-start',
                            gap: 8,
                            cursor: 'pointer',
                            userSelect: 'none'
                          }}
                        >
                          <span
                            role="checkbox"
                            aria-checked={isChecked}
                            style={{
                              width: 14,
                              height: 14,
                              marginTop: 3,
                              borderRadius: 4,
                              border: isChecked
                                ? '1.5px solid var(--accent)'
                                : '1.5px solid var(--line-strong)',
                              background: isChecked ? 'var(--accent)' : 'var(--bg)',
                              color: '#ffffff',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              transition: 'background 0.14s ease, border-color 0.14s ease'
                            }}
                          >
                            {isChecked && <Icon name="check" size={10} />}
                          </span>
                          <span
                            style={{
                              textDecoration: isChecked ? 'line-through' : 'none',
                              color: isChecked ? 'var(--mute)' : 'var(--ink)'
                            }}
                          >
                            <strong>{item.lead}</strong> {item.body}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Attached References & Quotes */}
                <div
                  className="hidden md:block"
                  style={{
                    marginTop: 16,
                    paddingTop: 12,
                    borderTop: '1px solid var(--line)'
                  }}
                >
                  <div
                    style={{
                      fontSize: 10,
                      fontWeight: 600,
                      color: 'var(--mute)',
                      letterSpacing: isHindi ? '0' : '0.05em',
                      textTransform: 'uppercase',
                      marginBottom: 8
                    }}
                  >
                    {t.attachedEvidence}
                  </div>
                  <div
                    style={{
                      border: '1px solid var(--line)',
                      background: 'var(--surface)',
                      borderRadius: 8,
                      padding: '10px 12px',
                      fontSize: 12,
                      lineHeight: 1.55,
                      color: 'var(--ink)'
                    }}
                  >
                    &ldquo;Note-taking is the practice of recording information from different sources to
                    help organize and synthesize thoughts for writing, learning, and projects.&rdquo;
                    <div style={{ marginTop: 6, fontSize: 11, fontWeight: 500, color: 'var(--accent)' }}>
                      Note-taking · https://en.wikipedia.org/wiki/Note-taking
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Research Browser Sidebar */}
            {demoResearchOpen && (
              <aside
                className="hidden lg:flex flex-col"
                style={{
                  width: 288,
                  flexShrink: 0,
                  borderLeft: '1px solid var(--line)',
                  background: 'var(--bg)'
                }}
              >
                {/* Research Search Bar */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '8px 10px',
                    borderBottom: '1px solid var(--line)'
                  }}
                >
                  <span style={{ color: 'var(--mute)', opacity: 0.45, display: 'inline-flex', gap: 2 }}>
                    <Icon name="chevron-left" size={14} />
                    <Icon name="chevron-right" size={14} />
                  </span>
                  <div
                    style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '5px 9px',
                      borderRadius: 7,
                      border: '1px solid var(--line)',
                      background: 'var(--bg)',
                      fontSize: 12,
                      color: 'var(--ink)'
                    }}
                  >
                    <Icon name="search" size={12} style={{ color: 'var(--mute)' }} />
                    <span>Note-taking</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDemoResearchOpen(false)}
                    aria-label={t.cancel}
                    style={{ color: 'var(--mute)', padding: 3, display: 'inline-flex' }}
                  >
                    <Icon name="panel-right-close" size={14} />
                  </button>
                </div>

                {/* Research Article Body */}
                <div style={{ padding: '16px 16px 20px', fontSize: 12, lineHeight: 1.65, color: 'var(--ink)' }}>
                  <div
                    style={{
                      fontSize: 18,
                      fontWeight: 700,
                      letterSpacing: '-0.02em',
                      marginBottom: 5,
                      color: 'var(--ink)'
                    }}
                  >
                    Note-taking
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 6,
                      flexWrap: 'wrap',
                      fontSize: 10.5,
                      color: 'var(--mute)',
                      marginBottom: 14
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Icon name="book-open" size={11} />
                      <span>{t.wikipediaReader}</span>
                      <span aria-hidden="true">·</span>
                      <strong style={{ color: 'var(--ink)', fontWeight: 600 }}>wikipedia.org</strong>
                    </span>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 3,
                        color: 'var(--accent)',
                        fontWeight: 500
                      }}
                    >
                      <span>{t.openOriginal}</span>
                      <Icon name="external-link" size={10} />
                    </span>
                  </div>

                  <p style={{ margin: '0 0 12px' }}>
                    Note-taking is the practice of recording information from different sources and
                    platforms. By taking notes, the writer records the essence of the information, freeing
                    their mind from having to recall everything.
                  </p>
                  <p style={{ margin: '0 0 12px' }}>
                    Notes are commonly drawn from a transient source, such as discussions, lectures, or
                    online articles. People take notes to organize, synthesize, and structure their
                    thoughts for writing, studying, and project planning.
                  </p>
                  <p style={{ margin: 0 }}>
                    Modern digital note-taking allows writers to connect disparate ideas, organize
                    thoughts into clear headings and tables, and build a lasting personal knowledge base
                    with citations and visual sketches.
                  </p>
                </div>
              </aside>
            )}
            {/* Subtle bottom fade on mobile to keep demo card crisp and proportional */}
            <div
              aria-hidden="true"
              className="md:hidden pointer-events-none absolute inset-x-0 bottom-0 h-10"
              style={{
                background: 'linear-gradient(to top, var(--bg) 15%, transparent 100%)'
              }}
            />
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
            { icon: 'browser-search', title: t.featWikiTitle, desc: t.featWikiDesc },
            { icon: 'image', title: t.featMediaTitle, desc: t.featMediaDesc },
            { icon: 'table', title: t.featTableTitle, desc: t.featTableDesc },
            { icon: 'download', title: t.featExportTitle, desc: t.featExportDesc },
            { icon: 'database', title: t.featOfflineTitle, desc: t.featOfflineDesc }
          ].map((feat) => (
            <article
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
            </article>
          ))}
        </div>
      </section>

      {/* Frequently Asked Questions (AEO / GEO Structured Answers) */}
      <section
        id="faq"
        aria-labelledby="faq-heading"
        style={{
          maxWidth: 760,
          margin: '0 auto',
          padding: '16px 24px 76px'
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <h2
            id="faq-heading"
            style={{
              fontFamily: 'var(--primary)',
              fontSize: 'clamp(24px, 3vw, 32px)',
              lineHeight: 1.2,
              fontWeight: 700,
              letterSpacing: '-0.025em',
              marginBottom: 8,
              color: 'var(--ink)'
            }}
          >
            Frequently Asked Questions
          </h2>
          <p style={{ color: 'var(--mute)', fontSize: 15, margin: 0, lineHeight: 1.6 }}>
            Quick answers about privacy, research sources, exports, and offline support.
          </p>
        </div>

        <div
          style={{
            borderTop: '1px solid var(--line)'
          }}
        >
          {LANDING_FAQS.map((item) => (
            <details
              key={item.q}
              style={{
                borderBottom: '1px solid var(--line)',
                padding: '16px 4px'
              }}
            >
              <summary
                style={{
                  listStyle: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 16,
                  fontSize: 15.5,
                  fontWeight: 600,
                  color: 'var(--ink)',
                  lineHeight: 1.45
                }}
              >
                <span>{item.q}</span>
                <Icon name="chevron-down" size={16} style={{ color: 'var(--mute)', flexShrink: 0 }} />
              </summary>
              <p
                style={{
                  margin: '10px 0 2px',
                  fontSize: 14.5,
                  color: 'var(--mute)',
                  lineHeight: 1.65
                }}
              >
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </section>
      </main>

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
