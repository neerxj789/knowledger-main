/**
 * WCAG 2.1 contrast utilities for automatically ensuring readable text
 * when highlights, background colors, or explicit ink colors are rendered
 * across Light and Dark modes.
 */

interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

const LIGHT_CANVAS_RGB: RgbColor = { r: 255, g: 255, b: 255 };
const DARK_CANVAS_RGB: RgbColor = { r: 10, g: 10, b: 10 };
const DARK_INK_RGB: RgbColor = { r: 17, g: 17, b: 17 };
const LIGHT_INK_RGB: RgbColor = { r: 250, g: 250, b: 250 };

const NAMED_COLORS: Record<string, RgbaColor> = {
  black: { r: 0, g: 0, b: 0, a: 1 },
  white: { r: 255, g: 255, b: 255, a: 1 },
  yellow: { r: 255, g: 255, b: 0, a: 1 },
  red: { r: 255, g: 0, b: 0, a: 1 },
  blue: { r: 0, g: 0, b: 255, a: 1 },
  green: { r: 0, g: 128, b: 0, a: 1 },
  transparent: { r: 0, g: 0, b: 0, a: 0 }
};

export function parseCssColor(raw: string | null | undefined): RgbaColor | null {
  if (!raw) return null;
  const s = raw.trim().toLowerCase();
  if (!s || s === 'none' || s === 'initial' || s === 'inherit' || s === 'unset') return null;
  if (NAMED_COLORS[s]) return NAMED_COLORS[s];

  // Hex: #rgb or #rrggbb
  const hexMatch = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if (hexMatch) {
    const h = hexMatch[1];
    if (h.length === 3) {
      return {
        r: parseInt(h[0] + h[0], 16),
        g: parseInt(h[1] + h[1], 16),
        b: parseInt(h[2] + h[2], 16),
        a: 1
      };
    }
    if (h.length === 6) {
      return {
        r: parseInt(h.slice(0, 2), 16),
        g: parseInt(h.slice(2, 4), 16),
        b: parseInt(h.slice(4, 6), 16),
        a: 1
      };
    }
    if (h.length === 8) {
      return {
        r: parseInt(h.slice(0, 2), 16),
        g: parseInt(h.slice(2, 4), 16),
        b: parseInt(h.slice(4, 6), 16),
        a: parseInt(h.slice(6, 8), 16) / 255
      };
    }
  }

  // rgb(...) or rgba(...)
  const rgbMatch = s.match(
    /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/
  );
  if (rgbMatch) {
    let a = 1;
    if (rgbMatch[4] !== undefined) {
      a = rgbMatch[4].endsWith('%')
        ? parseFloat(rgbMatch[4]) / 100
        : parseFloat(rgbMatch[4]);
    }
    return {
      r: Math.min(255, Math.max(0, Math.round(parseFloat(rgbMatch[1])))),
      g: Math.min(255, Math.max(0, Math.round(parseFloat(rgbMatch[2])))),
      b: Math.min(255, Math.max(0, Math.round(parseFloat(rgbMatch[3])))),
      a: Math.min(1, Math.max(0, Number.isFinite(a) ? a : 1))
    };
  }

  return null;
}

function compositeOver(fg: RgbaColor, bg: RgbColor): RgbColor {
  if (fg.a >= 0.999) return { r: fg.r, g: fg.g, b: fg.b };
  const a = fg.a;
  return {
    r: Math.round(fg.r * a + bg.r * (1 - a)),
    g: Math.round(fg.g * a + bg.g * (1 - a)),
    b: Math.round(fg.b * a + bg.b * (1 - a))
  };
}

function toLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function getRelativeLuminance(rgb: RgbColor): number {
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

export function getContrastRatio(c1: RgbColor, c2: RgbColor): number {
  const l1 = getRelativeLuminance(c1);
  const l2 = getRelativeLuminance(c2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function pickContrastingTextColor(bg: RgbColor): '#111111' | '#FAFAFA' {
  const darkRatio = getContrastRatio(DARK_INK_RGB, bg);
  const lightRatio = getContrastRatio(LIGHT_INK_RGB, bg);
  return darkRatio >= lightRatio ? '#111111' : '#FAFAFA';
}

function getInlineBgColor(el: HTMLElement): RgbaColor | null {
  const inlineBg = el.style.backgroundColor;
  if (inlineBg) {
    const parsed = parseCssColor(inlineBg);
    if (parsed && parsed.a > 0.04) return parsed;
  }
  if (el.tagName === 'MARK') {
    const comp = window.getComputedStyle(el).backgroundColor;
    const parsed = parseCssColor(comp);
    if (parsed && parsed.a > 0.04) return parsed;
  }
  return null;
}

/**
 * Inspects all highlighted / background-colored / ink-colored elements inside an editor root
 * and automatically adjusts text color to high-contrast black (#111111) or white (#FAFAFA)
 * whenever the current contrast against the highlight or theme canvas is too low.
 */
export function enforceEditorHighlightContrast(
  root: HTMLElement | null,
  theme?: 'light' | 'dark'
): boolean {
  if (!root || typeof window === 'undefined') return false;

  const resolvedTheme: 'light' | 'dark' =
    theme ||
    (document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

  const canvasBg = resolvedTheme === 'dark' ? DARK_CANVAS_RGB : LIGHT_CANVAS_RGB;
  const defaultInk = resolvedTheme === 'dark' ? LIGHT_INK_RGB : DARK_INK_RGB;

  let changed = false;

  const walk = (el: HTMLElement, inheritedHighlightBg: RgbColor | null) => {
    const tag = el.tagName;
    if (
      tag === 'IMG' ||
      tag === 'INPUT' ||
      tag === 'SVG' ||
      tag === 'BR' ||
      tag === 'HR' ||
      el.classList.contains('note-img-wrap') ||
      el.classList.contains('scribble-wrap')
    ) {
      return;
    }

    const isTableStruct = tag === 'TABLE' || tag === 'THEAD' || tag === 'TBODY' || tag === 'TR' || tag === 'TH' || tag === 'TD';
    const selfBgRgba = isTableStruct ? null : getInlineBgColor(el);
    const effectiveBg: RgbColor | null = selfBgRgba
      ? compositeOver(selfBgRgba, inheritedHighlightBg || canvasBg)
      : inheritedHighlightBg;

    const wasAuto = el.getAttribute('data-auto-contrast') === '1';
    const origColorAttr = el.getAttribute('data-orig-color');
    const inlineColor = el.style.color;

    if (effectiveBg) {
      // Determine what text color would show without our override
      let candidateInk: RgbColor = defaultInk;
      if (wasAuto) {
        const origParsed = parseCssColor(origColorAttr);
        if (origParsed && origParsed.a > 0.1) {
          candidateInk = compositeOver(origParsed, effectiveBg);
        }
      } else if (inlineColor) {
        const inlineParsed = parseCssColor(inlineColor);
        if (inlineParsed && inlineParsed.a > 0.1) {
          candidateInk = compositeOver(inlineParsed, effectiveBg);
        }
      } else {
        const compParsed = parseCssColor(window.getComputedStyle(el).color);
        if (compParsed && compParsed.a > 0.1) {
          candidateInk = compositeOver(compParsed, effectiveBg);
        }
      }

      const ratio = getContrastRatio(candidateInk, effectiveBg);
      const shouldApplyOnThisEl = !!selfBgRgba || !!inlineColor || wasAuto || tag === 'A';

      if (shouldApplyOnThisEl) {
        if (ratio < 4.5) {
          const best = pickContrastingTextColor(effectiveBg);
          if (!wasAuto && inlineColor) {
            el.setAttribute('data-orig-color', inlineColor);
          }
          if (el.style.color !== best) {
            el.style.color = best;
            changed = true;
          }
          if (!wasAuto) {
            el.setAttribute('data-auto-contrast', '1');
            changed = true;
          }
        } else if (wasAuto) {
          // Candidate (original or theme default) has sufficient contrast now
          if (origColorAttr) {
            el.style.color = origColorAttr;
          } else {
            el.style.removeProperty('color');
          }
          el.removeAttribute('data-auto-contrast');
          el.removeAttribute('data-orig-color');
          changed = true;
        }
      }
    } else {
      // No highlight background on this element or its ancestors -> check against theme canvas
      if (wasAuto) {
        const origParsed = parseCssColor(origColorAttr);
        if (origParsed && origParsed.a > 0.1) {
          const origRgb = compositeOver(origParsed, canvasBg);
          if (getContrastRatio(origRgb, canvasBg) >= 3.5) {
            el.style.color = origColorAttr!;
            el.removeAttribute('data-auto-contrast');
            el.removeAttribute('data-orig-color');
            changed = true;
          } else {
            const best = pickContrastingTextColor(canvasBg);
            if (el.style.color !== best) {
              el.style.color = best;
              changed = true;
            }
          }
        } else {
          // Highlight was cleared -> restore theme-adaptive ink
          el.style.removeProperty('color');
          el.removeAttribute('data-auto-contrast');
          el.removeAttribute('data-orig-color');
          changed = true;
        }
      } else if (inlineColor && !isTableStruct) {
        const inlineParsed = parseCssColor(inlineColor);
        if (inlineParsed && inlineParsed.a > 0.1) {
          const inlineRgb = compositeOver(inlineParsed, canvasBg);
          if (getContrastRatio(inlineRgb, canvasBg) < 3.5) {
            const best = pickContrastingTextColor(canvasBg);
            el.setAttribute('data-orig-color', inlineColor);
            el.setAttribute('data-auto-contrast', '1');
            el.style.color = best;
            changed = true;
          }
        }
      }
    }

    Array.from(el.children).forEach((child) => {
      if (child instanceof HTMLElement) {
        walk(child, effectiveBg);
      }
    });
  };

  Array.from(root.children).forEach((child) => {
    if (child instanceof HTMLElement) {
      walk(child, null);
    }
  });

  return changed;
}
