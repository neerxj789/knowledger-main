import { AppLanguage } from '../types';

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

/**
 * Client-side translation helper using MyMemory public translation endpoint.
 * Falls back gracefully when offline or rate-limited.
 */
export async function translateTextClient(
  text: string,
  targetLang: AppLanguage
): Promise<{ translatedText: string; detectedSource?: string; targetLabel: string; ok: boolean }> {
  const trimmed = text.trim();
  if (!trimmed) {
    return { translatedText: '', targetLabel: LANG_NAME[targetLang], ok: false };
  }

  const isLikelyNonAscii = /[^\u0000-\u007f]/.test(trimmed);
  const targetPair =
    targetLang === 'en'
      ? isLikelyNonAscii
        ? 'hi|en'
        : 'es|en'
      : `en|${targetLang}`;

  const clipped = trimmed.slice(0, 450);

  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      clipped
    )}&langpair=${encodeURIComponent(targetPair)}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const translated = data?.responseData?.translatedText;
      if (translated && typeof translated === 'string') {
        return {
          translatedText: translated,
          targetLabel: LANG_NAME[targetLang],
          ok: true
        };
      }
    }
  } catch {
    // Offline fallback below
  }

  return {
    translatedText: clipped,
    targetLabel: LANG_NAME[targetLang],
    ok: false
  };
}
