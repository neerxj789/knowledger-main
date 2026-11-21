import React, { useState, useEffect } from 'react';
import { AppLanguage, Article, ScrapItem, SelectionState } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { Icon } from './Icon';

interface ReaderProps {
  article: Article;
  language: AppLanguage;
  scrap: ScrapItem[];
  onSel: (sel: SelectionState | null) => void;
  onNavigateWikiTitle?: (title: string) => void;
  isLoading?: boolean;
}

export function Reader({
  article,
  language,
  scrap,
  onSel,
  onNavigateWikiTitle,
  isLoading = false
}: ReaderProps) {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;
  const [hiddenUrls, setHiddenUrls] = useState<Record<string, boolean>>({});
  const [expandAllSections, setExpandAllSections] = useState(false);

  useEffect(() => {
    setHiddenUrls({});
    setExpandAllSections(false);
  }, [article.id]);

  // Load full Wikipedia sections automatically if the initial article is only the starter stub
  useEffect(() => {
    if (
      onNavigateWikiTitle &&
      (!article.source || article.source === 'wikipedia') &&
      (!article.sections || article.sections.length === 0) &&
      article.id === 'cuneiform'
    ) {
      onNavigateWikiTitle(article.title);
    }
  }, [article.id]);

  const renderParagraph = (text: string, pIndex: number) => {
    const matchingScraps = scrap.filter((s) => s.text && text.includes(s.text));
    if (matchingScraps.length === 0) {
      return text;
    }

    interface Match {
      start: number;
      end: number;
      text: string;
      id: number;
    }

    const matches: Match[] = [];
    matchingScraps.forEach((s) => {
      let idx = text.indexOf(s.text);
      while (idx !== -1) {
        matches.push({
          start: idx,
          end: idx + s.text.length,
          text: s.text,
          id: s.id
        });
        idx = text.indexOf(s.text, idx + s.text.length);
      }
    });

    matches.sort((a, b) => a.start - b.start);

    const elements: React.ReactNode[] = [];
    let currentIdx = 0;

    for (let i = 0; i < matches.length; i++) {
      const m = matches[i];
      if (m.start < currentIdx) continue;
      if (m.start > currentIdx) {
        elements.push(text.slice(currentIdx, m.start));
      }
      elements.push(<mark key={`mark-${pIndex}-${m.id}-${i}`}>{m.text}</mark>);
      currentIdx = m.end;
    }

    if (currentIdx < text.length) {
      elements.push(text.slice(currentIdx));
    }

    return elements;
  };

  const handleSelection = () => {
    setTimeout(() => {
      const s = window.getSelection();
      if (!s || s.rangeCount === 0) {
        onSel(null);
        return;
      }
      const txt = s.toString().trim();
      if (txt.length < 3) {
        onSel(null);
        return;
      }
      const r = s.getRangeAt(0).getBoundingClientRect();
      if (r.width === 0 && r.height === 0) {
        onSel(null);
        return;
      }

      onSel({
        text: txt,
        x: Math.min(Math.max(r.left + r.width / 2, 160), window.innerWidth - 160),
        y: Math.max(r.top - 56, 10)
      });
    }, 15);
  };

  // Intercept clicks on internal Wikipedia links so they load inside Knowledger's Research Browser
  const handleReaderClick = (e: React.MouseEvent) => {
    const anchor = (e.target as HTMLElement)?.closest('a');
    if (!anchor) return;
    const wikiTitle = anchor.getAttribute('data-wiki-title');
    if (wikiTitle && onNavigateWikiTitle) {
      e.preventDefault();
      onNavigateWikiTitle(wikiTitle);
    }
  };

  if (isLoading) {
    return (
      <div
        className="reader"
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300 }}
      >
        <div style={{ textAlign: 'center', color: 'var(--mute)' }}>
          <div style={{ animation: 'spin 1.2s linear infinite', display: 'inline-block' }}>
            <Icon name="compass" size={28} />
          </div>
          <div style={{ marginTop: 12, fontSize: 13 }}>{t.fetchingDatabase}</div>
        </div>
      </div>
    );
  }

  const visibleGallery = (article.images || []).filter((img) => !hiddenUrls[img.url]);
  const sections = article.sections || [];
  const sourceLabel =
    article.source === 'archive'
      ? t.sourceArchive
      : article.source === 'openalex'
      ? t.sourceOpenAlex
      : t.wikipediaReader;

  return (
    <div
      className="reader"
      onContextMenu={(e) => e.preventDefault()}
      onMouseUp={handleSelection}
      onTouchEnd={handleSelection}
      onClick={handleReaderClick}
    >
      <h1>{article.title}</h1>
      {article.subtitle && (
        <div style={{ fontSize: 13, color: 'var(--ink)', opacity: 0.8, marginBottom: 6, fontFamily: 'var(--ui)' }}>
          {article.subtitle}
        </div>
      )}

      <div className="src" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Icon name="book-open" size={14} />
          <span>{sourceLabel}</span>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              padding: '2px 7px',
              borderRadius: 6,
              background:
                article.source === 'archive'
                  ? 'var(--pastel-rose)'
                  : article.source === 'openalex'
                  ? 'var(--pastel-mint)'
                  : 'var(--pastel-yellow)',
              color: 'var(--ink)',
              border: '1.75px solid var(--ink-border)'
            }}
          >
            {article.source === 'archive'
              ? 'archive.org'
              : article.source === 'openalex'
              ? 'openalex.org'
              : 'wikipedia.org'}
          </span>
        </div>

        {article.url && (
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              color: 'var(--accent)',
              textDecoration: 'none',
              fontWeight: 500,
              fontSize: 12
            }}
          >
            <span>{t.openOriginal}</span>
            <Icon name="external-link" size={12} />
          </a>
        )}
      </div>

      {/* Lead Image */}
      {article.thumbnail && !hiddenUrls[article.thumbnail] && (
        <figure>
          <img
            src={article.thumbnail}
            alt={article.title}
            referrerPolicy="no-referrer"
            onError={() =>
              setHiddenUrls((prev) => ({ ...prev, [article.thumbnail!]: true }))
            }
          />
        </figure>
      )}

      {/* Intro / Summary Paragraphs */}
      {article.paras && article.paras.length > 0 ? (
        article.paras.map((p, i) => <p key={i}>{renderParagraph(p, i)}</p>)
      ) : (
        <p style={{ color: 'var(--mute)', fontStyle: 'italic' }}>{t.noNotes}</p>
      )}

      {/* Collapsible Infobox Summary Dropdown (Wikipedia Fact Sheet) */}
      {article.infoboxHtml && (
        <details className="wiki-details wiki-infobox">
          <summary className="wiki-summary">{t.quickFacts}</summary>
          <div
            className="wiki-section-body"
            dangerouslySetInnerHTML={{ __html: article.infoboxHtml }}
          />
        </details>
      )}

      {/* Full Wikipedia Collapsible Sections & Dropdowns */}
      {sections.length > 0 && (
        <div style={{ marginTop: 22 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              marginBottom: 8
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--mute)', fontFamily: 'var(--ui)' }}>
              {t.sections} ({sections.length})
            </div>
            <button
              type="button"
              className="btn ghost"
              onClick={() => setExpandAllSections((v) => !v)}
              style={{ fontSize: 12, padding: '3px 8px', color: 'var(--accent)' }}
            >
              {expandAllSections ? t.collapseAll : t.expandAll}
            </button>
          </div>

          {sections.map((sec, idx) => (
            <details
              key={`${sec.id}-${expandAllSections ? 'open' : 'def'}`}
              className="wiki-details"
              open={expandAllSections || idx === 0}
            >
              <summary className="wiki-summary">{sec.title}</summary>
              <div
                className="wiki-section-body"
                dangerouslySetInnerHTML={{ __html: sec.html }}
              />
            </details>
          ))}
        </div>
      )}

      {/* Additional Article Photos */}
      {visibleGallery.length > 0 && (
        <div
          style={{
            marginTop: 22,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 10
          }}
        >
          {visibleGallery.map((img, idx) => (
            <figure key={`${img.url}-${idx}`} style={{ margin: 0 }}>
              <img
                src={img.url}
                alt={img.caption || article.title}
                referrerPolicy="no-referrer"
                style={{ height: 128, objectFit: 'cover' }}
                onError={() =>
                  setHiddenUrls((prev) => ({ ...prev, [img.url]: true }))
                }
              />
              {img.caption && <figcaption>{img.caption}</figcaption>}
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
