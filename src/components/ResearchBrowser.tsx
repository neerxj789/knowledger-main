import React, { useState, useEffect, useRef } from 'react';
import {
  AppLanguage,
  Article,
  ArticleImage,
  ArticleSection,
  ResearchSource,
  ScrapItem,
  SelectionState
} from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { Icon } from './Icon';
import { Reader } from './Reader';

interface SearchResultItem {
  id: string;
  title: string;
  snippet: string;
  source: ResearchSource;
  articleData?: Article;
}

interface ResearchBrowserProps {
  currentArticle: Article;
  language: AppLanguage;
  onSelectArticle: (article: Article) => void;
  scrap: ScrapItem[];
  onSel: (sel: SelectionState | null) => void;
  onClose?: () => void;
  isMobile?: boolean;
}

function stripHtmlTags(raw: string): string {
  return raw.replace(/<\/?[^>]+(>|$)/g, '').trim();
}

function reconstructAbstract(inverted?: Record<string, number[]> | null): string {
  if (!inverted || typeof inverted !== 'object') return '';
  const words: string[] = [];
  Object.entries(inverted).forEach(([word, positions]) => {
    if (Array.isArray(positions)) {
      positions.forEach((pos) => {
        words[pos] = word;
      });
    }
  });
  return words.filter(Boolean).join(' ');
}

function sanitizeWikiDomFragment(root: Element): void {
  root
    .querySelectorAll(
      'script, style, link, meta, .mw-editsection, .noprint, .ambox, .sistersitebox, .navbox, .vertical-navbox, .metadata'
    )
    .forEach((el) => el.remove());

  root.querySelectorAll('a').forEach((a) => {
    const href = a.getAttribute('href') || '';
    if (href.startsWith('/wiki/') && !href.includes(':')) {
      a.setAttribute('data-wiki-title', decodeURIComponent(href.replace('/wiki/', '').split('#')[0]).replace(/_/g, ' '));
      a.setAttribute('href', `https://en.wikipedia.org${href}`);
    } else if (href.startsWith('/')) {
      a.setAttribute('href', `https://en.wikipedia.org${href}`);
    } else if (href.startsWith('//')) {
      a.setAttribute('href', `https:${href}`);
    }
    a.setAttribute('target', '_blank');
    a.setAttribute('rel', 'noopener noreferrer');
  });

  root.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src') || '';
    if (src.startsWith('//')) img.setAttribute('src', `https:${src}`);
    else if (src.startsWith('/')) img.setAttribute('src', `https://en.wikipedia.org${src}`);
    img.setAttribute('referrerpolicy', 'no-referrer');
    img.removeAttribute('srcset');
    img.style.maxWidth = '100%';
    img.style.height = 'auto';
  });

  root.querySelectorAll('*').forEach((el) => {
    Array.from(el.attributes).forEach((attr) => {
      if (attr.name.toLowerCase().startsWith('on')) {
        el.removeAttribute(attr.name);
      }
    });
  });
}

function parseFullWikipediaHtml(rawHtml: string): {
  introParas: string[];
  infoboxHtml?: string;
  sections: ArticleSection[];
} {
  try {
    const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
    const container = doc.querySelector('.mw-parser-output') || doc.body;
    if (!container) return { introParas: [], sections: [] };

    sanitizeWikiDomFragment(container);

    // Extract clean infobox if present
    let infoboxHtml: string | undefined;
    const infobox = container.querySelector('.infobox');
    if (infobox) {
      infoboxHtml = infobox.outerHTML;
      infobox.remove();
    }

    const introParas: string[] = [];
    const sections: ArticleSection[] = [];
    let currentSection: { id: string; title: string; level: number; nodes: string[] } | null = null;

    Array.from(container.children).forEach((child, idx) => {
      const isHeadingWrap =
        child.classList.contains('mw-heading2') ||
        child.classList.contains('mw-heading') ||
        child.tagName === 'H2';

      const h2 = child.tagName === 'H2' ? child : child.querySelector('h2');

      if (isHeadingWrap && h2) {
        if (currentSection && currentSection.nodes.length > 0) {
          sections.push({
            id: currentSection.id,
            title: currentSection.title,
            level: currentSection.level,
            html: currentSection.nodes.join('\n')
          });
        }
        const headingTitle = (h2.textContent || '').trim();
        // Skip empty / internal-only footer headings if desired, but keep References/See also if populated
        currentSection = {
          id: `sec-${idx}`,
          title: headingTitle,
          level: 2,
          nodes: []
        };
      } else {
        const htmlStr = child.outerHTML;
        if (!currentSection) {
          if (child.tagName === 'P') {
            const text = (child.textContent || '').trim();
            if (text.length > 0) introParas.push(text);
          } else if (child.tagName === 'UL' || child.tagName === 'OL') {
            const text = (child.textContent || '').trim();
            if (text.length > 0) introParas.push(text);
          }
        } else {
          currentSection.nodes.push(htmlStr);
        }
      }
    });

    if (currentSection && (currentSection as { nodes: string[] }).nodes.length > 0) {
      const sec = currentSection as { id: string; title: string; level: number; nodes: string[] };
      sections.push({
        id: sec.id,
        title: sec.title,
        level: sec.level,
        html: sec.nodes.join('\n')
      });
    }

    return { introParas, infoboxHtml, sections };
  } catch {
    return { introParas: [], sections: [] };
  }
}

export function ResearchBrowser({
  currentArticle,
  language,
  onSelectArticle,
  scrap,
  onSel,
  onClose,
  isMobile = false
}: ResearchBrowserProps) {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;
  const [query, setQuery] = useState(currentArticle.title);
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [pendingSources, setPendingSources] = useState(0);
  const [showResultsDropdown, setShowResultsDropdown] = useState(false);
  const [isLoadingArticle, setIsLoadingArticle] = useState(false);

  const [history, setHistory] = useState<Article[]>([currentArticle]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);
  const searchReqIdRef = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(currentArticle.title);
  }, [currentArticle.id, currentArticle.title]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowResultsDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const pushHistoryAndSelect = (art: Article) => {
    const newHist = history.slice(0, historyIndex + 1);
    newHist.push(art);
    setHistory(newHist);
    setHistoryIndex(newHist.length - 1);
    onSelectArticle(art);
  };

  const fetchWithTimeout = async (url: string, parentSignal: AbortSignal, timeoutMs = 4500) => {
    const controller = new AbortController();
    const onParentAbort = () => controller.abort();
    parentSignal.addEventListener('abort', onParentAbort, { once: true });
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal });
      return res;
    } finally {
      clearTimeout(timer);
      parentSignal.removeEventListener('abort', onParentAbort);
    }
  };

  const interleaveBuckets = (
    wiki: SearchResultItem[],
    archive: SearchResultItem[],
    openalex: SearchResultItem[]
  ): SearchResultItem[] => {
    const merged: SearchResultItem[] = [];
    const maxLen = Math.max(wiki.length, archive.length, openalex.length);
    for (let i = 0; i < maxLen; i++) {
      if (wiki[i]) merged.push(wiki[i]);
      if (archive[i]) merged.push(archive[i]);
      if (openalex[i]) merged.push(openalex[i]);
    }
    return merged;
  };

  const fetchSearchResults = async (searchTerm: string) => {
    const trimmed = searchTerm.trim();
    if (trimmed.length < 2) {
      if (searchAbortRef.current) searchAbortRef.current.abort();
      setSearchResults([]);
      setIsSearching(false);
      setPendingSources(0);
      setShowResultsDropdown(false);
      return;
    }

    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
    }
    const controller = new AbortController();
    searchAbortRef.current = controller;
    const reqId = ++searchReqIdRef.current;

    setIsSearching(true);
    setPendingSources(3);
    setSearchResults([]);
    setShowResultsDropdown(true);

    let wikiBucket: SearchResultItem[] = [];
    let archiveBucket: SearchResultItem[] = [];
    let openalexBucket: SearchResultItem[] = [];

    const finishOneSource = () => {
      if (reqId !== searchReqIdRef.current) return;
      setSearchResults(interleaveBuckets(wikiBucket, archiveBucket, openalexBucket));
      setPendingSources((prev) => {
        const next = Math.max(0, prev - 1);
        if (next === 0) setIsSearching(false);
        return next;
      });
    };

    // 1. Wikipedia (fast ~200ms)
    fetchWithTimeout(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srlimit=6&srsearch=${encodeURIComponent(
        trimmed
      )}&utf8=&format=json&origin=*`,
      controller.signal,
      4500
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (reqId !== searchReqIdRef.current) return;
        const items = data?.query?.search || [];
        wikiBucket = items.map((it: { title: string; snippet: string }) => ({
          id: `wiki-${it.title}`,
          title: it.title,
          snippet: stripHtmlTags(it.snippet || ''),
          source: 'wikipedia' as ResearchSource
        }));
      })
      .catch(() => {})
      .finally(finishOneSource);

    // 2. OpenAlex (fast ~350ms)
    fetchWithTimeout(
      `https://api.openalex.org/works?search=${encodeURIComponent(trimmed)}&per-page=5`,
      controller.signal,
      4500
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (reqId !== searchReqIdRef.current) return;
        const works = data?.results || [];
        openalexBucket = works.map((w: any) => {
          const title = String(w.display_name || w.title || 'Untitled Research Work');
          const authors = (w.authorships || [])
            .slice(0, 5)
            .map((a: any) => a?.author?.display_name)
            .filter(Boolean)
            .join(', ');
          const year = w.publication_year ? String(w.publication_year) : '';
          const journal = w.primary_location?.source?.display_name || '';
          const cited = typeof w.cited_by_count === 'number' ? `${w.cited_by_count} citations` : '';
          const abstractText = reconstructAbstract(w.abstract_inverted_index);
          const openUrl = w.open_access?.oa_url || w.primary_location?.landing_page_url || w.doi || w.id;

          const concepts = (w.concepts || [])
            .slice(0, 6)
            .map((c: any) => c.display_name)
            .filter(Boolean)
            .join(' · ');

          const paras: string[] = [];
          if (abstractText) {
            paras.push(abstractText);
          } else {
            paras.push(
              'No abstract text indexed in OpenAlex for this record. Open the primary source link above to read the full publication.'
            );
          }
          if (concepts) {
            paras.push(`Topics & Disciplines: ${concepts}`);
          }

          const art: Article = {
            id: `openalex-${w.id}`,
            title,
            source: 'openalex',
            subtitle: [authors, year, journal, cited].filter(Boolean).join(' · '),
            url: String(openUrl || 'https://openalex.org'),
            paras
          };

          return {
            id: `openalex-${String(w.id)}`,
            title,
            snippet: [authors, year, abstractText || journal].filter(Boolean).join(' — ').slice(0, 145),
            source: 'openalex' as ResearchSource,
            articleData: art
          };
        });
      })
      .catch(() => {})
      .finally(finishOneSource);

    // 3. Internet Archive (streams in independently without blocking Wikipedia/OpenAlex)
    fetchWithTimeout(
      `https://archive.org/advancedsearch.php?q=${encodeURIComponent(
        trimmed
      )}&fl[]=identifier,title,creator,date,description,mediatype,subject&sort[]=downloads+desc&rows=5&output=json`,
      controller.signal,
      5000
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (reqId !== searchReqIdRef.current) return;
        const docs = data?.response?.docs || [];
        archiveBucket = docs.map((d: any) => {
          const rawDesc = Array.isArray(d.description) ? d.description.join('\n\n') : d.description || '';
          const cleanDesc = stripHtmlTags(String(rawDesc));
          const creator = Array.isArray(d.creator) ? d.creator.join(', ') : d.creator || 'Internet Archive';
          const dateStr = d.date ? String(d.date).slice(0, 10) : '';
          const subjects = Array.isArray(d.subject) ? d.subject.slice(0, 8).join(' · ') : d.subject || '';
          const id = String(d.identifier || Date.now());
          const title = String(d.title || id);

          const paras = cleanDesc
            ? cleanDesc
                .split(/\n+/)
                .map((p) => p.trim())
                .filter(Boolean)
            : [`Digitized ${d.mediatype || 'archive'} item curated in the Internet Archive.`];

          if (subjects) {
            paras.push(`Subjects: ${subjects}`);
          }

          const art: Article = {
            id: `archive-${id}`,
            title,
            source: 'archive',
            subtitle: [creator, dateStr, d.mediatype].filter(Boolean).join(' · '),
            url: `https://archive.org/details/${encodeURIComponent(id)}`,
            thumbnail: `https://archive.org/services/img/${encodeURIComponent(id)}`,
            paras
          };

          return {
            id: `archive-${id}`,
            title,
            snippet: [creator, dateStr, cleanDesc].filter(Boolean).join(' — ').slice(0, 140),
            source: 'archive' as ResearchSource,
            articleData: art
          };
        });
      })
      .catch(() => {})
      .finally(finishOneSource);
  };

  const handleQueryChange = (val: string) => {
    setQuery(val);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    if (val.trim().length < 2) {
      if (searchAbortRef.current) searchAbortRef.current.abort();
      setSearchResults([]);
      setPendingSources(0);
      setIsSearching(false);
      setShowResultsDropdown(false);
      return;
    }
    searchDebounceRef.current = setTimeout(() => {
      fetchSearchResults(val);
    }, 280);
  };

  const loadWikipediaFullArticle = async (title: string) => {
    setShowResultsDropdown(false);
    setQuery(title);
    setIsLoadingArticle(true);

    try {
      const parseReq = fetch(
        `https://en.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(
          title
        )}&prop=text|displaytitle&redirects=1&format=json&origin=*`
      ).catch(() => null);

      const summaryReq = fetch(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`
      ).catch(() => null);

      const imagesReq = fetch(
        `https://en.wikipedia.org/w/api.php?action=query&generator=images&gimlimit=12&titles=${encodeURIComponent(
          title
        )}&prop=imageinfo&iiprop=url|mime|extmetadata&format=json&origin=*`
      ).catch(() => null);

      const [parseRes, sumRes, imgRes] = await Promise.all([parseReq, summaryReq, imagesReq]);

      let canonicalTitle = title;
      let leadThumb: string | undefined;
      let canonicalUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`;
      let summaryExtract = '';

      if (sumRes && sumRes.ok) {
        try {
          const sumData = await sumRes.json();
          canonicalTitle = sumData.title || title;
          leadThumb = sumData.thumbnail?.source || sumData.originalimage?.source;
          canonicalUrl = sumData.content_urls?.desktop?.page || canonicalUrl;
          summaryExtract = sumData.extract || '';
        } catch {}
      }

      let introParas: string[] = [];
      let infoboxHtml: string | undefined;
      let sections: ArticleSection[] = [];

      if (parseRes && parseRes.ok) {
        try {
          const parseData = await parseRes.json();
          const rawHtml = parseData?.parse?.text?.['*'];
          if (parseData?.parse?.title) {
            canonicalTitle = parseData.parse.title;
          }
          if (rawHtml) {
            const parsed = parseFullWikipediaHtml(rawHtml);
            introParas = parsed.introParas;
            infoboxHtml = parsed.infoboxHtml;
            sections = parsed.sections;
          }
        } catch {}
      }

      if (introParas.length === 0 && summaryExtract) {
        introParas = [summaryExtract];
      }

      const imagesList: ArticleImage[] = [];
      if (imgRes && imgRes.ok) {
        try {
          const imgData = await imgRes.json();
          const pages = imgData.query?.pages || {};
          Object.values(pages).forEach((page: any) => {
            const info = page?.imageinfo?.[0];
            if (!info?.url) return;
            const mime: string = info.mime || '';
            const fileTitle: string = (page.title || '').toLowerCase();
            if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) return;
            if (
              fileTitle.includes('commons-logo') ||
              fileTitle.includes('ambox') ||
              fileTitle.includes('symbol') ||
              fileTitle.includes('flag_of') ||
              fileTitle.includes('icon')
            ) {
              return;
            }
            if (info.url === leadThumb) return;
            const rawDesc = info.extmetadata?.ImageDescription?.value || '';
            const caption = rawDesc
              ? stripHtmlTags(rawDesc).slice(0, 110)
              : (page.title || '').replace(/^File:/i, '').replace(/\.[^.]+$/, '').replace(/_/g, ' ');
            if (imagesList.length < 4) {
              imagesList.push({ url: info.url, caption });
            }
          });
        } catch {}
      }

      const fullArticle: Article = {
        id: `wiki-${canonicalTitle}`,
        title: canonicalTitle,
        source: 'wikipedia',
        url: canonicalUrl,
        thumbnail: leadThumb,
        images: imagesList,
        infoboxHtml,
        sections,
        paras:
          introParas.length > 0
            ? introParas
            : [
                `Summary for "${canonicalTitle}". Select any passage to highlight or save directly into your notes.`
              ]
      };

      pushHistoryAndSelect(fullArticle);
      setIsLoadingArticle(false);
      return;
    } catch {
      // Fallback below
    }

    const fallbackArticle: Article = {
      id: `wiki-${Date.now()}`,
      title,
      source: 'wikipedia',
      url: `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`,
      paras: [
        `Offline summary for "${title}". Highlight any sentence here to save it directly into your notebook.`
      ]
    };
    pushHistoryAndSelect(fallbackArticle);
    setIsLoadingArticle(false);
  };

  const handleSelectSearchResult = (res: SearchResultItem) => {
    setShowResultsDropdown(false);
    if (res.source === 'wikipedia') {
      loadWikipediaFullArticle(res.title);
    } else if (res.articleData) {
      setQuery(res.title);
      pushHistoryAndSelect(res.articleData);
    }
  };

  const handleEnterSearch = () => {
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    fetchSearchResults(query);
  };

  const canGoBack = historyIndex > 0;
  const handleHistoryBack = () => {
    if (canGoBack) {
      const prevIdx = historyIndex - 1;
      setHistoryIndex(prevIdx);
      const prevArticle = history[prevIdx];
      setQuery(prevArticle.title);
      onSelectArticle(prevArticle);
    }
  };

  const canGoForward = historyIndex < history.length - 1;
  const handleHistoryForward = () => {
    if (canGoForward) {
      const nextIdx = historyIndex + 1;
      setHistoryIndex(nextIdx);
      const nextArticle = history[nextIdx];
      setQuery(nextArticle.title);
      onSelectArticle(nextArticle);
    }
  };

  const getSourceMeta = (src: ResearchSource) => {
    if (src === 'archive') {
      return {
        label: t.sourceArchive,
        domain: 'archive.org',
        bg: 'var(--pastel-rose)',
        color: 'var(--ink)'
      };
    }
    if (src === 'openalex') {
      return {
        label: t.sourceOpenAlex,
        domain: 'openalex.org',
        bg: 'var(--pastel-mint)',
        color: 'var(--ink)'
      };
    }
    return {
      label: t.sourceWikipedia,
      domain: 'wikipedia.org',
      bg: 'var(--pastel-yellow)',
      color: 'var(--ink)'
    };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minWidth: 0 }}>
      {/* Unified Research Search Bar (Simultaneous Multi-Source) */}
      <div className="rbar" ref={containerRef} style={{ position: 'relative', flexWrap: 'nowrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 2, flexShrink: 0 }}>
          <button
            type="button"
            className="btn ghost"
            disabled={!canGoBack}
            onClick={handleHistoryBack}
            title={t.back}
            aria-label={t.back}
            style={{ padding: '6px', opacity: canGoBack ? 1 : 0.3 }}
          >
            <Icon name="chevron-left" size={17} />
          </button>
          <button
            type="button"
            className="btn ghost"
            disabled={!canGoForward}
            onClick={handleHistoryForward}
            title="Forward"
            aria-label="Forward"
            style={{ padding: '6px', opacity: canGoForward ? 1 : 0.3 }}
          >
            <Icon name="chevron-right" size={17} />
          </button>
        </div>

        <div style={{ flex: 1, minWidth: 120, position: 'relative', display: 'flex', alignItems: 'center' }}>
          <span
            style={{
              position: 'absolute',
              left: 10,
              color: 'var(--mute)',
              pointerEvents: 'none',
              display: 'flex'
            }}
          >
            <Icon name="search" size={15} />
          </span>
          <input
            type="text"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            onFocus={() => {
              if (searchResults.length > 0 || isSearching) setShowResultsDropdown(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleEnterSearch();
              }
            }}
            placeholder={t.searchWikipedia}
            aria-label={t.searchWikipedia}
            style={{
              paddingLeft: 32,
              paddingRight: 10,
              width: '100%'
            }}
          />
        </div>

        {onClose && (
          <button
            type="button"
            className="btn ghost"
            onClick={onClose}
            aria-label={t.cancel}
            style={{ padding: '6px 8px', flexShrink: 0 }}
          >
            <Icon name={isMobile ? 'x' : 'panel-right-close'} size={16} />
          </button>
        )}

        {showResultsDropdown && (isSearching || searchResults.length > 0 || query.trim().length >= 2) && (
          <div
            style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              right: 0,
              background: 'var(--surface)',
              border: '2px solid var(--ink-border)',
              borderRadius: 11,
              zIndex: 40,
              maxHeight: 360,
              overflowY: 'auto',
              marginTop: 4
            }}
          >
            <div
              style={{
                padding: '7px 12px',
                fontSize: 11,
                color: 'var(--ink)',
                background: 'var(--pastel-lavender)',
                fontWeight: 700,
                borderBottom: '2px solid var(--ink-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <span>
                {pendingSources > 0
                  ? `${t.fetchingDatabase} (${3 - pendingSources}/3)`
                  : `${t.resultsLabel} · ${searchResults.length}`}
              </span>
            </div>

            {searchResults.map((res, i) => {
              const badge = getSourceMeta(res.source);
              return (
                <button
                  key={`${res.id}-${i}`}
                  type="button"
                  onClick={() => handleSelectSearchResult(res)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderBottom: '1.5px solid var(--line)',
                    cursor: 'pointer',
                    display: 'block'
                  }}
                  className="hover:bg-black/5 dark:hover:bg-white/5"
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
                    <div
                      style={{
                        fontSize: 13.5,
                        fontWeight: 700,
                        color: 'var(--ink)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        flex: 1,
                        minWidth: 0
                      }}
                    >
                      {res.title}
                    </div>
                    <span
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: '2px 7px',
                        borderRadius: 6,
                        background: badge.bg,
                        color: badge.color,
                        border: '1.5px solid var(--ink-border)',
                        flexShrink: 0,
                        letterSpacing: '0.01em'
                      }}
                    >
                      {badge.domain}
                    </span>
                  </div>
                  {res.snippet && (
                    <div
                      style={{
                        fontSize: 12,
                        color: 'var(--mute)',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden'
                      }}
                    >
                      {res.snippet}
                    </div>
                  )}
                </button>
              );
            })}

            {/* Custom Skeleton Loading Cards while sources are in flight */}
            {pendingSources > 0 &&
              Array.from({ length: searchResults.length === 0 ? 4 : 1 }).map((_, idx) => (
                <div
                  key={`skel-${idx}`}
                  style={{
                    padding: '11px 12px',
                    borderBottom: '1px solid var(--line)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 7
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                    <div className="skeleton-pulse" style={{ height: 13, width: idx % 2 === 0 ? '62%' : '48%' }} />
                    <div className="skeleton-pulse" style={{ height: 18, width: 72, borderRadius: 6 }} />
                  </div>
                  <div className="skeleton-pulse" style={{ height: 10, width: '92%' }} />
                  <div className="skeleton-pulse" style={{ height: 10, width: '68%' }} />
                </div>
              ))}

            {pendingSources === 0 && searchResults.length === 0 && (
              <div style={{ padding: '20px 14px', textAlign: 'center', fontSize: 13, color: 'var(--mute)' }}>
                No matching records across Wikipedia, Internet Archive, or OpenAlex.
              </div>
            )}
          </div>
        )}
      </div>

      <Reader
        article={currentArticle}
        language={language}
        scrap={scrap}
        onSel={onSel}
        onNavigateWikiTitle={loadWikipediaFullArticle}
        isLoading={isLoadingArticle}
      />
    </div>
  );
}
