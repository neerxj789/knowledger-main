export interface ScrapItem {
  id: number;
  noteId?: number;
  type: 'highlight' | 'evidence';
  text: string;
  at: number;
  rev: boolean;
  sourceTitle?: string;
  sourceUrl?: string;
}

export type NoteType = 'Claim' | 'Summary' | 'Question' | 'Interpretation' | 'Idea' | 'Reference';

export interface Note {
  id: number;
  title: string;
  type: NoteType;
  tags: string[];
  body: string;
  q?: number[];
  ev?: ScrapItem[];
  archived?: boolean;
  createdAt?: number;
  updatedAt?: number;
}

export interface ArticleImage {
  url: string;
  caption?: string;
}

export interface ArticleSection {
  id: string;
  title: string;
  level: number;
  html: string;
}

export type ResearchSource = 'wikipedia' | 'archive' | 'openalex';

export interface Article {
  id: string;
  title: string;
  url: string;
  source?: ResearchSource;
  subtitle?: string;
  paras: string[];
  snippet?: string;
  thumbnail?: string;
  images?: ArticleImage[];
  infoboxHtml?: string;
  sections?: ArticleSection[];
  lang?: AppLanguage;
  canonicalWikiTitle?: string;
  canonicalWikiLang?: AppLanguage;
  isTranslated?: boolean;
  originalArticle?: {
    title: string;
    subtitle?: string;
    paras: string[];
    sections?: ArticleSection[];
    lang: AppLanguage;
  };
}

export interface SelectionState {
  text: string;
  x: number;
  y: number;
  bottom?: number;
}

export interface ToastState {
  msg: string;
  undo?: () => void;
  openS?: () => void;
}

export type AppLanguage =
  | 'en'
  | 'hi'
  | 'es'
  | 'fr'
  | 'de'
  | 'it'
  | 'pt'
  | 'ja'
  | 'ko'
  | 'zh'
  | 'ar'
  | 'ru';

export interface UserProfile {
  name: string;
  email: string;
  profession: string;
  title?: string;
  avatarUrl?: string;
  joinedDate: string;
  themePreference?: 'light' | 'dark';
}
