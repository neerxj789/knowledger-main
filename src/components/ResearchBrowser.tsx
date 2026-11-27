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
import { translateArticleClient } from '../utils/translateClient';
import { Icon } from './Icon';
import { Reader } from './Reader';

interface SearchResultItem {
  id: string;
  title: string;
  snippet: string;
  source: ResearchSource;
  wikiLang?: AppLanguage;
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

function sanitizeWikiDomFragment(root: Element, wikiLang: AppLanguage): void {
  const host = `https://${wikiLang}.wikipedia.org`;
  root
    .querySelectorAll(
      'script, style, link, meta, .mw-editsection, .noprint, .ambox, .sistersitebox, .navbox, .vertical-navbox, .metadata'
    )
    .forEach((el) => el.remove());

  root.querySelectorAll('a').forEach((a) => {
    const href = a.getAttribute('href') || '';
    if (href.startsWith('/wiki/') && !href.includes(':')) {
      a.setAttribute(
        'data-wiki-title',
        decodeURIComponent(href.replace('/wiki/', '').split('#')[0]).replace(/_/g, ' ')
      );
      a.setAttribute('data-wiki-lang', wikiLang);
      a.setAttribute('href', `${host}${href}`);
    } else if (href.startsWith('/')) {
      a.setAttribute('href', `${host}${href}`);
    } else if (href.startsWith('//')) {
      a.setAttribute('href', `https:${href}`);
    }
    a.setAttribute('target', '_blank');
    a.setAttribute('rel', 'noopener noreferrer');
  });

  root.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src') || '';
    if (src.startsWith('//')) img.setAttribute('src', `https:${src}`);
    else if (src.startsWith('/')) img.setAttribute('src', `${host}${src}`);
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

function parseFullWikipediaHtml(
  rawHtml: string,
  wikiLang: AppLanguage
): {
  introParas: string[];
  infoboxHtml?: string;
  sections: ArticleSection[];
} {
  try {
    const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
    const container = doc.querySelector('.mw-parser-output') || doc.body;
    if (!container) return { introParas: [], sections: [] };

    sanitizeWikiDomFragment(container, wikiLang);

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
  const [loadingLabel, setLoadingLabel] = useState<string | undefined>(undefined);

  const [history, setHistory] = useState<Article[]>([currentArticle]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);
  const searchReqIdRef = useRef(0);
  const langSyncReqIdRef = useRef(0);
  const currentArticleRef = useRef(currentArticle);
  const containerRef = useRef<HTMLDivElement>(null);

  currentArticleRef.current = currentArticle;

  useEffect(() => {
    setQuery(currentArticle.title);
  }, [currentArticle.id, currentArticle.title, currentArticle.lang]);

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
    setHistory((prev) => {
      const next = prev.slice(0, historyIndex + 1);
      next.push(art);
      setHistoryIndex(next.length - 1);
      return next;
    });
    onSelectArticle(art);
  };

  const replaceCurrentArticle = (art: Article) => {
    setHistory((prev) => {
      const next = [...prev];
      if (next[historyIndex]) {
        next[historyIndex] = art;
      } else {
        next.push(art);
      }
      return next;
    });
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

  const fetchWikipediaFullArticle = async (
    title: string,
    wikiLang: AppLanguage,
    canonicalOverride?: { title: string; lang: AppLanguage }
  ): Promise<Article | null> => {
    const host = `https://${wikiLang}.wikipedia.org`;
    try {
      const parseReq = fetch(
        `${host}/w/api.php?action=parse&page=${encodeURIComponent(
          title
        )}&prop=text|displaytitle&redirects=1&format=json&origin=*`
      ).catch(() => null);

      const summaryReq = fetch(
        `${host}/api/rest_v1/page/summary/${encodeURIComponent(title)}`
      ).catch(() => null);

      const imagesReq = fetch(
        `${host}/w/api.php?action=query&generator=images&gimlimit=12&titles=${encodeURIComponent(
          title
        )}&prop=imageinfo&iiprop=url|mime|extmetadata&format=json&origin=*`
      ).catch(() => null);

      const [parseRes, sumRes, imgRes] = await Promise.all([parseReq, summaryReq, imagesReq]);

      let canonicalTitle = title;
      let leadThumb: string | undefined;
      let canonicalUrl = `${host}/wiki/${encodeURIComponent(title)}`;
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
            const parsed = parseFullWikipediaHtml(rawHtml, wikiLang);
            introParas = parsed.introParas;
            infoboxHtml = parsed.infoboxHtml;
            sections = parsed.sections;
          }
        } catch {}
      }

      if (introParas.length === 0 && summaryExtract) {
        introParas = [summaryExtract];
      }

      if (introParas.length === 0 && sections.length === 0) {
        return null;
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

      return {
        id: `wiki-${wikiLang}-${canonicalTitle}`,
        title: canonicalTitle,
        source: 'wikipedia',
        lang: wikiLang,
        canonicalWikiTitle: canonicalOverride?.title || canonicalTitle,
        canonicalWikiLang: canonicalOverride?.lang || wikiLang,
        isTranslated: false,
        url: canonicalUrl,
        thumbnail: leadThumb,
        images: imagesList,
        infoboxHtml,
        sections,
        paras: introParas
      };
    } catch {
      return null;
    }
  };

  /**
   * Look up a Wikipedia article's native interlanguage title in targetLang via langlinks API.
   */
  const findWikipediaLangLink = async (
    sourceTitle: string,
    sourceLang: AppLanguage,
    targetLang: AppLanguage
  ): Promise<string | null> => {
    if (sourceLang === targetLang) return sourceTitle;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(
        `https://${sourceLang}.wikipedia.org/w/api.php?action=query&prop=langlinks&lllang=${encodeURIComponent(
          targetLang
        )}&titles=${encodeURIComponent(sourceTitle)}&redirects=1&format=json&origin=*`,
        { signal: controller.signal }
      );
      clearTimeout(timer);
      if (!res.ok) return null;
      const data = await res.json();
      const pages = data?.query?.pages || {};
      const firstPage: any = Object.values(pages)[0];
      const ll = firstPage?.langlinks?.[0];
      if (ll && (ll['*'] || ll.title)) {
        return String(ll['*'] || ll.title);
      }
      return null;
    } catch {
      return null;
    }
  };

  /**
   * Automatically localize or translate the active Research Browser article whenever the app language changes.
   */
  useEffect(() => {
    const art = currentArticleRef.current;
    const artLang = art.lang || 'en';
    if (artLang === language) return;

    const reqId = ++langSyncReqIdRef.current;
    let cancelled = false;

    const syncArticleToLanguage = async () => {
      setIsLoadingArticle(true);
      setLoadingLabel(`${t.translate}…`);

      try {
        const isWiki = !art.source || art.source === 'wikipedia';
        if (isWiki) {
          const baseTitle = art.canonicalWikiTitle || art.originalArticle?.title || art.title;
          const baseLang = art.canonicalWikiLang || art.originalArticle?.lang || artLang;

          // If switching back to the canonical wiki language, load it natively
          const targetWikiTitle =
            baseLang === language
              ? baseTitle
              : await findWikipediaLangLink(baseTitle, baseLang, language);

          if (cancelled || reqId !== langSyncReqIdRef.current) return;

          if (targetWikiTitle) {
            const nativeArticle = await fetchWikipediaFullArticle(targetWikiTitle, language, {
              title: baseTitle,
              lang: baseLang
            });
            if (cancelled || reqId !== langSyncReqIdRef.current) return;
            if (nativeArticle) {
              replaceCurrentArticle(nativeArticle);
              setIsLoadingArticle(false);
              setLoadingLabel(undefined);
              return;
            }
          }
        }

        // Fallback for OpenAlex, Internet Archive, or Wikipedia pages without a native interwiki edition
        const translated = await translateArticleClient(art, language);
        if (cancelled || reqId !== langSyncReqIdRef.current) return;
        replaceCurrentArticle(translated);
      } catch {
        // Keep current article if offline
      } finally {
        if (!cancelled && reqId === langSyncReqIdRef.current) {
          setIsLoadingArticle(false);
          setLoadingLabel(undefined);
        }
      }
    };

    syncArticleToLanguage();

    return () => {
      cancelled = true;
    };
  }, [language]);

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

    // 1. Wikipedia in the user's selected language (with automatic en.wikipedia fallback if 0 matches)
    const searchWikiEdition = async (wikiLang: AppLanguage): Promise<SearchResultItem[]> => {
      const res = await fetchWithTimeout(
        `https://${wikiLang}.wikipedia.org/w/api.php?action=query&list=search&srlimit=6&srsearch=${encodeURIComponent(
          trimmed
        )}&utf8=&format=json&origin=*`,
        controller.signal,
        4500
      );
      if (!res.ok) return [];
      const data = await res.json();
      const items = data?.query?.search || [];
      return items.map((it: { title: string; snippet: string }) => ({
        id: `wiki-${wikiLang}-${it.title}`,
        title: it.title,
        snippet: stripHtmlTags(it.snippet || ''),
        source: 'wikipedia' as ResearchSource,
        wikiLang
      }));
    };

    searchWikiEdition(language)
      .then(async (primaryItems) => {
        if (reqId !== searchReqIdRef.current) return;
        if (primaryItems.length > 0 || language === 'en') {
          wikiBucket = primaryItems;
        } else {
          // If the user typed a query in English while UI is in another language, fall back to English Wikipedia
          const fallbackItems = await searchWikiEdition('en');
          if (reqId !== searchReqIdRef.current) return;
          wikiBucket = fallbackItems;
        }
      })
      .catch(() => {})
      .finally(finishOneSource);

    // 2. OpenAlex academic papers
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
          const title = String(w.display_name || w.title || t.untitledNote);
          const authors = (w.authorships || [])
            .slice(0, 5)
            .map((a: any) => a?.author?.display_name)
            .filter(Boolean)
            .join(', ');
          const year = w.publication_year ? String(w.publication_year) : '';
          const journal = w.primary_location?.source?.display_name || '';
          const cited = typeof w.cited_by_count === 'number' ? `${w.cited_by_count}` : '';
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
            paras.push(concepts);
          }

          const art: Article = {
            id: `openalex-${w.id}`,
            title,
            source: 'openalex',
            lang: 'en',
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

    // 3. Internet Archive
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
            paras.push(subjects);
          }

          const art: Article = {
            id: `archive-${id}`,
            title,
            source: 'archive',
            lang: 'en',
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

  const loadWikipediaFullArticle = async (title: string, wikiLang: AppLanguage = language) => {
    setShowResultsDropdown(false);
    setQuery(title);
    setIsLoadingArticle(true);
    setLoadingLabel(t.fetchingDatabase);

    // If result came from fallback English Wikipedia while app language is non-English,
    // first check if a native edition exists via langlinks!
    let targetLang = wikiLang;
    let targetTitle = title;
    let canonicalOverride: { title: string; lang: AppLanguage } | undefined;

    if (wikiLang !== language) {
      const nativeTitle = await findWikipediaLangLink(title, wikiLang, language);
      if (nativeTitle) {
        canonicalOverride = { title, lang: wikiLang };
        targetLang = language;
        targetTitle = nativeTitle;
      }
    }

    const fullArticle = await fetchWikipediaFullArticle(targetTitle, targetLang, canonicalOverride);
    if (fullArticle) {
      if (targetLang !== language) {
        setLoadingLabel(`${t.translate}…`);
        const translated = await translateArticleClient(fullArticle, language);
        pushHistoryAndSelect(translated);
      } else {
        pushHistoryAndSelect(fullArticle);
      }
      setIsLoadingArticle(false);
      setLoadingLabel(undefined);
      return;
    }

    const fallbackArticle: Article = {
      id: `wiki-${language}-${Date.now()}`,
      title,
      source: 'wikipedia',
      lang: language,
      canonicalWikiTitle: title,
      canonicalWikiLang: wikiLang,
      url: `https://${wikiLang}.wikipedia.org/wiki/${encodeURIComponent(title)}`,
      paras: [t.noNotes]
    };
    pushHistoryAndSelect(fallbackArticle);
    setIsLoadingArticle(false);
    setLoadingLabel(undefined);
  };

  const handleSelectSearchResult = async (res: SearchResultItem) => {
    setShowResultsDropdown(false);
    if (res.source === 'wikipedia') {
      loadWikipediaFullArticle(res.title, res.wikiLang || language);
    } else if (res.articleData) {
      setQuery(res.title);
      if (language !== 'en' && (res.articleData.lang || 'en') !== language) {
        setIsLoadingArticle(true);
        setLoadingLabel(`${t.translate}…`);
        try {
          const translated = await translateArticleClient(res.articleData, language);
          pushHistoryAndSelect(translated);
        } catch {
          pushHistoryAndSelect(res.articleData);
        } finally {
          setIsLoadingArticle(false);
          setLoadingLabel(undefined);
        }
      } else {
        pushHistoryAndSelect(res.articleData);
      }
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

  const getSourceMeta = (src: ResearchSource, wikiLang?: AppLanguage) => {
    if (src === 'archive') {
      return {
        label: t.sourceArchive,
        domain: 'archive.org'
      };
    }
    if (src === 'openalex') {
      return {
        label: t.sourceOpenAlex,
        domain: 'openalex.org'
      };
    }
    return {
      label: t.sourceWikipedia,
      domain: wikiLang && wikiLang !== 'en' ? `${wikiLang}.wikipedia.org` : 'wikipedia.org'
    };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minWidth: 0 }}>
      {/* Unified Research Search Bar */}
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
            title={t.redo}
            aria-label={t.redo}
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
              display: 'flex',
              alignItems: 'center'
            }}
          >
            {isSearching ? (
              <span
                className="k-loader"
                style={{ width: 14, height: 14, borderWidth: 2 }}
                aria-hidden="true"
              />
            ) : (
              <Icon name="search" size={15} />
            )}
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
              left: 10,
              right: 10,
              background: 'var(--elevated)',
              border: '1px solid var(--line-strong)',
              borderRadius: 11,
              zIndex: 40,
              maxHeight: 360,
              overflowY: 'auto',
              marginTop: 4,
              boxShadow: '0 12px 32px rgba(0, 0, 0, 0.14)'
            }}
          >
            <div
              style={{
                padding: '8px 12px',
                fontSize: 11,
                color: 'var(--mute)',
                background: 'var(--surface)',
                fontWeight: 600,
                borderBottom: '1px solid var(--line)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                {pendingSources > 0 && (
                  <span
                    className="k-loader"
                    style={{ width: 12, height: 12, borderWidth: 1.8 }}
                    aria-hidden="true"
                  />
                )}
                <span>
                  {pendingSources > 0
                    ? `${t.fetchingDatabase} (${3 - pendingSources}/3)`
                    : `${t.resultsLabel} · ${searchResults.length}`}
                </span>
              </span>
            </div>

            {searchResults.map((res, i) => {
              const badge = getSourceMeta(res.source, res.wikiLang);
              return (
                <button
                  key={`${res.id}-${i}`}
                  type="button"
                  onClick={() => handleSelectSearchResult(res)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderBottom: '1px solid var(--line)',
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
                        fontWeight: 600,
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
                        fontSize: 11,
                        fontWeight: 500,
                        color: res.source === 'wikipedia' ? 'var(--accent)' : 'var(--mute)',
                        flexShrink: 0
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
                        overflow: 'hidden',
                        lineHeight: 1.45
                      }}
                    >
                      {res.snippet}
                    </div>
                  )}
                </button>
              );
            })}

            {/* Skeleton Loading Cards while sources are in flight */}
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
                    <div className="skeleton-pulse" style={{ height: 12, width: 68 }} />
                  </div>
                  <div className="skeleton-pulse" style={{ height: 10, width: '92%' }} />
                  <div className="skeleton-pulse" style={{ height: 10, width: '68%' }} />
                </div>
              ))}

            {pendingSources === 0 && searchResults.length === 0 && (
              <div style={{ padding: '20px 14px', textAlign: 'center', fontSize: 13, color: 'var(--mute)' }}>
                {t.noNotes}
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
        loadingLabel={loadingLabel}
      />
    </div>
  );
}
