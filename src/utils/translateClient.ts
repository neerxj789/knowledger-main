import { AppLanguage, Article, ArticleSection } from '../types';

const LANG_NAME: Record<AppLanguage, string> = {
  en: 'English',
  hi: 'हिन्दी (Hindi)',
  es: 'Español',
  fr: 'Français',
  de: 'Deutsch',
  it: 'Italiano',
  pt: 'Português',
  ja: '日本語',
  ko: '한국어',
  zh: '中文',
  ar: 'العربية',
  ru: 'Русский'
};

const toApiLangCode = (lang: AppLanguage): string => (lang === 'zh' ? 'zh-CN' : lang);

const translationCache = new Map<string, string>();

async function translateSingleChunk(
  text: string,
  targetLang: AppLanguage,
  sourceLang?: AppLanguage | 'auto'
): Promise<{ text: string; ok: boolean }> {
  const trimmed = text.trim();
  if (!trimmed) return { text: '', ok: true };
  if (sourceLang && sourceLang !== 'auto' && sourceLang === targetLang) {
    return { text: trimmed, ok: true };
  }

  const sl = sourceLang && sourceLang !== 'auto' ? toApiLangCode(sourceLang) : 'auto';
  const tl = toApiLangCode(targetLang);
  const cacheKey = `${sl}|${tl}|${trimmed}`;
  const cached = translationCache.get(cacheKey);
  if (cached) {
    return { text: cached, ok: true };
  }

  // Primary: Google Translate public gtx endpoint (fast, supports auto-detect & long passages)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const gtxUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
      sl
    )}&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(trimmed)}`;
    const res = await fetch(gtxUrl, { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && Array.isArray(data[0])) {
        const joined = data[0]
          .map((seg: unknown) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
          .join('')
          .trim();
        if (joined) {
          translationCache.set(cacheKey, joined);
          return { text: joined, ok: true };
        }
      }
    }
  } catch {
    // Fall through to MyMemory
  }

  // Secondary fallback: MyMemory public API
  try {
    const isLikelyNonAscii = /[^\u0000-\u007f]/.test(trimmed);
    const mmSource =
      sl !== 'auto' ? sl : targetLang === 'en' ? (isLikelyNonAscii ? 'hi' : 'es') : 'en';
    const clipped = trimmed.slice(0, 450);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      clipped
    )}&langpair=${encodeURIComponent(`${mmSource}|${tl}`)}`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      const translated = data?.responseData?.translatedText;
      if (
        translated &&
        typeof translated === 'string' &&
        !translated.toUpperCase().includes('MYMEMORY WARNING')
      ) {
        translationCache.set(cacheKey, translated);
        return { text: translated, ok: true };
      }
    }
  } catch {
    // Offline fallback below
  }

  return { text: trimmed, ok: false };
}

function splitLongText(text: string, maxLen = 900): string[] {
  if (text.length <= maxLen) return [text];
  const sentences = text.match(/[^.!?।。！？]+[.!?।。！？]*\s*/g) || [text];
  const chunks: string[] = [];
  let current = '';
  for (const s of sentences) {
    if ((current + s).length > maxLen && current.trim()) {
      chunks.push(current.trim());
      current = s;
    } else {
      current += s;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.length > 0 ? chunks : [text.slice(0, maxLen)];
}

/**
 * Client-side translation helper with in-memory caching and dual-endpoint fallback.
 */
export async function translateTextClient(
  text: string,
  targetLang: AppLanguage,
  sourceLang?: AppLanguage | 'auto'
): Promise<{ translatedText: string; detectedSource?: string; targetLabel: string; ok: boolean }> {
  const trimmed = text.trim();
  if (!trimmed) {
    return { translatedText: '', targetLabel: LANG_NAME[targetLang], ok: false };
  }

  const chunks = splitLongText(trimmed, 900);
  const results = await Promise.all(
    chunks.map((chunk) => translateSingleChunk(chunk, targetLang, sourceLang))
  );
  const combined = results.map((r) => r.text).join(' ').trim();
  const anyOk = results.some((r) => r.ok);

  return {
    translatedText: combined || trimmed,
    targetLabel: LANG_NAME[targetLang],
    ok: anyOk
  };
}

/**
 * Translates an HTML fragment's visible text nodes while preserving tags and structure.
 */
async function translateHtmlFragment(
  html: string,
  targetLang: AppLanguage,
  sourceLang: AppLanguage | 'auto'
): Promise<string> {
  if (!html.trim()) return html;
  try {
    const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
    const root = doc.body.firstElementChild;
    if (!root) return html;

    const textNodes: Text[] = [];
    const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node) {
      const val = (node.nodeValue || '').trim();
      if (val.length > 1) {
        textNodes.push(node as Text);
      }
      node = walker.nextNode();
    }

    // Batch translate up to first 24 text nodes per section to keep UI snappy
    const capped = textNodes.slice(0, 24);
    const BATCH = 6;
    for (let i = 0; i < capped.length; i += BATCH) {
      const slice = capped.slice(i, i + BATCH);
      await Promise.all(
        slice.map(async (tn) => {
          const raw = tn.nodeValue || '';
          const leading = raw.match(/^\s*/)?.[0] || '';
          const trailing = raw.match(/\s*$/)?.[0] || '';
          const res = await translateSingleChunk(raw.trim(), targetLang, sourceLang);
          if (res.ok && res.text) {
            tn.nodeValue = `${leading}${res.text}${trailing}`;
          }
        })
      );
    }

    return root.innerHTML;
  } catch {
    return html;
  }
}

/**
 * Translates an Article's title, subtitle, paragraphs, and section titles/bodies into targetLang,
 * while preserving `originalArticle` so switching back to the original language is lossless.
 */
export async function translateArticleClient(
  article: Article,
  targetLang: AppLanguage
): Promise<Article> {
  const base = article.originalArticle || {
    title: article.title,
    subtitle: article.subtitle,
    paras: article.paras,
    sections: article.sections,
    lang: article.lang || 'en'
  };

  if (targetLang === base.lang) {
    return {
      ...article,
      title: base.title,
      subtitle: base.subtitle,
      paras: base.paras,
      sections: base.sections,
      lang: base.lang,
      isTranslated: false,
      originalArticle: base
    };
  }

  const [titleRes, subtitleRes, translatedParas] = await Promise.all([
    translateTextClient(base.title, targetLang, base.lang),
    base.subtitle
      ? translateTextClient(base.subtitle, targetLang, base.lang)
      : Promise.resolve({ translatedText: '', ok: false }),
    Promise.all(
      (base.paras || []).map((p) =>
        translateTextClient(p, targetLang, base.lang).then((r) => r.translatedText)
      )
    )
  ]);

  let translatedSections: ArticleSection[] | undefined = base.sections;
  if (base.sections && base.sections.length > 0) {
    translatedSections = await Promise.all(
      base.sections.map(async (sec, idx) => {
        const secTitleRes = await translateTextClient(sec.title, targetLang, base.lang);
        // Translate the first 4 sections' HTML bodies eagerly for instant reading
        const secHtml =
          idx < 4
            ? await translateHtmlFragment(sec.html, targetLang, base.lang)
            : sec.html;
        return {
          ...sec,
          title: secTitleRes.translatedText || sec.title,
          html: secHtml
        };
      })
    );
  }

  return {
    ...article,
    title: titleRes.translatedText || base.title,
    subtitle: base.subtitle ? subtitleRes.translatedText || base.subtitle : undefined,
    paras: translatedParas,
    sections: translatedSections,
    lang: targetLang,
    isTranslated: true,
    originalArticle: base
  };
}
