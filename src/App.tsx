import React, { useState, useEffect, useRef } from 'react';
import {
  Note,
  ScrapItem,
  SelectionState,
  ToastState,
  Article,
  AppLanguage,
  UserProfile
} from './types';
import { NOTES0, SCRAP0 } from './data/initialData';
import { TRANSLATIONS } from './i18n/translations';
import {
  initSqliteDb,
  saveNotesToDb,
  saveScrapToDb,
  saveProfileToDb,
  saveMetaToDb,
  resetSqliteDb
} from './db/sqliteDb';
import { stripHtmlForPreview, htmlToPlainText } from './utils/textUtils';
import { exportNotesAsZip } from './utils/exportUtils';
import { translateTextClient } from './utils/translateClient';
import { Icon } from './components/Icon';
import { Scrapbook } from './components/Scrapbook';
import { NoteView } from './components/NoteView';
import { ResearchBrowser } from './components/ResearchBrowser';
import { OnboardingFlow } from './components/OnboardingFlow';
import { LandingPage } from './components/LandingPage';
import { AccountView } from './components/AccountView';
import { BulkActionBar } from './components/BulkActionBar';
import { CustomSelectionToolbar } from './components/CustomSelectionToolbar';
import { ConfirmModal, ConfirmDialogState } from './components/ConfirmModal';

const useWide = () => {
  const q = '(min-width: 768px)';
  const [w, setW] = useState(
    typeof window !== 'undefined' ? window.matchMedia(q).matches : true
  );
  useEffect(() => {
    const m = window.matchMedia(q);
    const f = () => setW(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return w;
};

const DEFAULT_USER_PROFILE: UserProfile = {
  name: 'Unknown User',
  email: '',
  profession: 'Researcher',
  title: 'Researcher',
  joinedDate: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
  themePreference: 'light'
};

const escapeHtmlForNote = (raw: string): string =>
  raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export default function App() {
  const wide = useWide();

  // Top-level stage: standalone landing page -> minimal SQLite onboarding -> main app
  const [dbReady, setDbReady] = useState(false);
  const [dbBytes, setDbBytes] = useState(0);
  const [hasOnboarded, setHasOnboarded] = useState(false);
  const [appStage, setAppStage] = useState<'landing' | 'onboarding' | 'app'>('landing');

  // Preferences & Profile
  const [language, setLanguage] = useState<AppLanguage>('en');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [fontSize, setFontSize] = useState<'standard' | 'comfort' | 'large'>('standard');
  const [userProfile, setUserProfile] = useState<UserProfile>(DEFAULT_USER_PROFILE);

  // Notes & Scrapbook
  const [notes, setNotes] = useState<Note[]>(NOTES0);
  const [scrap, setScrap] = useState<ScrapItem[]>(SCRAP0);
  const [nid, setNid] = useState<number>(NOTES0[0]?.id || 1);

  const t = TRANSLATIONS[language] || TRANSLATIONS.en;

  // Navigation within main app
  const [view, setView] = useState<'note' | 'scrap' | 'account' | 'archive'>('note');
  const [screen, setScreen] = useState<'home' | 'library' | 'scrapbook' | 'editor' | 'account' | 'archive'>('home');
  const [list, setList] = useState(false);
  const [panelWidth, setPanelWidth] = useState(440);
  const [openResearch, setOpenResearch] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1160 : true
  );
  const [mobileDrawer, setMobileDrawer] = useState<'closed' | 'peek' | 'half' | 'full'>('closed');
  const [sel, setSel] = useState<SelectionState | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  // Research Browser state (null = Browser Home start page)
  const [currentArticle, setCurrentArticle] = useState<Article | null>(null);

  // Search & Filter
  const [noteSearch, setNoteSearch] = useState('');
  const [showNoteSearch, setShowNoteSearch] = useState(false);

  // Multi-Select (Hold & Select) & Card/List 3-dot Menu
  const [selectedNoteIds, setSelectedNoteIds] = useState<number[]>([]);
  const isSelectMode = selectedNoteIds.length > 0;
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [openNoteMenuId, setOpenNoteMenuId] = useState<number | null>(null);

  // Mobile Drawer Drag-to-Fullscreen state
  const [drawerHeightPct, setDrawerHeightPct] = useState<number | null>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  // Modals & Drawers inside app
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Hydrate full state from browser SQLite (sql.js + IndexedDB)
  useEffect(() => {
    let active = true;
    initSqliteDb().then((data) => {
      if (!active) return;
      setLanguage(data.language);
      setTheme(data.theme);
      setFontSize(data.fontSize);
      setUserProfile(data.profile);
      setNotes(data.notes);
      setScrap(data.scrap);
      setNid(data.notes[0]?.id || NOTES0[0]?.id || 1);
      setDbBytes(data.dbBytes);
      setHasOnboarded(data.onboardingDone);
      setAppStage(data.onboardingDone && !data.loggedOut ? 'app' : 'landing');
      setDbReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Sync theme attribute & HTML lang attribute
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('lang', language);
  }, [language]);

  // Dynamic SEO & Social Card metadata sync (pinned to canonical production domain)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const siteOrigin = 'https://knowledger.framesbyneer.com';
    const path = window.location.pathname === '/' ? '/' : window.location.pathname;
    const canonicalUrl = `${siteOrigin}${path}`;
    const absoluteOgImage = `${siteOrigin}/og-image.jpg`;

    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector<HTMLMetaElement>(selector);
      if (el) el.setAttribute('content', content);
    };

    let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);

    setMeta('meta[property="og:url"]', canonicalUrl);
    setMeta('meta[property="og:image"]', absoluteOgImage);
    setMeta('meta[property="og:image:secure_url"]', absoluteOgImage);
    setMeta('meta[name="twitter:url"]', canonicalUrl);
    setMeta('meta[name="twitter:image"]', absoluteOgImage);

    let pageTitle = 'Knowledger — Research and Write, Side by Side';
    if (appStage === 'app') {
      if ((wide && view === 'scrap') || (!wide && screen === 'scrapbook')) {
        pageTitle = `${t.scrapbook} — ${t.appName}`;
      } else if ((wide && view === 'archive') || (!wide && screen === 'archive')) {
        pageTitle = `${t.archivedNotes} — ${t.appName}`;
      } else if ((wide && view === 'account') || (!wide && screen === 'account')) {
        pageTitle = `${t.settings} — ${t.appName}`;
      } else {
        const currentNote = notes.find((n) => n.id === nid && !n.archived);
        pageTitle = currentNote?.title
          ? `${currentNote.title} — ${t.appName}`
          : `${t.notes} — ${t.appName}`;
      }
    }

    document.title = pageTitle;
    setMeta('meta[property="og:title"]', pageTitle);
    setMeta('meta[name="twitter:title"]', pageTitle);
  }, [appStage, wide, view, screen, nid, notes, t.appName, t.scrapbook, t.archivedNotes, t.settings, t.notes]);

  // Sync font size
  useEffect(() => {
    const root = document.documentElement;
    if (fontSize === 'comfort') {
      root.style.fontSize = '17px';
    } else if (fontSize === 'large') {
      root.style.fontSize = '18.5px';
    } else {
      root.style.fontSize = '15px';
    }
  }, [fontSize]);

  // Persist changes to SQLite once hydrated
  useEffect(() => {
    if (!dbReady) return;
    saveNotesToDb(notes).then((bytes) => {
      if (bytes > 0) setDbBytes(bytes);
    });
  }, [notes, dbReady]);

  useEffect(() => {
    if (!dbReady) return;
    saveScrapToDb(scrap).then((bytes) => {
      if (bytes > 0) setDbBytes(bytes);
    });
  }, [scrap, dbReady]);

  useEffect(() => {
    if (!dbReady) return;
    saveProfileToDb(userProfile).then((bytes) => {
      if (bytes > 0) setDbBytes(bytes);
    });
  }, [userProfile, dbReady]);

  useEffect(() => {
    if (!dbReady) return;
    saveMetaToDb({ language, theme, fontSize }).then((bytes) => {
      if (bytes > 0) setDbBytes(bytes);
    });
  }, [language, theme, fontSize, dbReady]);

  // Prevent default OS context menus & callouts when text is selected
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      const selection = window.getSelection();
      if (selection && !selection.isCollapsed && selection.toString().trim().length > 0) {
        e.preventDefault();
      }
    };
    document.addEventListener('contextmenu', handleContextMenu);
    return () => document.removeEventListener('contextmenu', handleContextMenu);
  }, []);

  // Close open note 3-dot menu on outside click
  useEffect(() => {
    if (openNoteMenuId === null) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('.note-card-wrap')) return;
      setOpenNoteMenuId(null);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [openNoteMenuId]);

  // Toast feedback
  const say = (msg: string, undo?: () => void, openS?: () => void) => {
    setToast({ msg, undo, openS });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 4800);
  };

  // Complete SQLite onboarding
  const handleOnboardingComplete = async (updates: Partial<UserProfile>) => {
    const merged: UserProfile = {
      ...userProfile,
      ...updates,
      joinedDate:
        userProfile.joinedDate ||
        new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    };
    setUserProfile(merged);
    setHasOnboarded(true);
    setView('note');
    setScreen('home');
    setAppStage('app');

    const bytesProfile = await saveProfileToDb(merged);
    const bytesMeta = await saveMetaToDb({ onboardingDone: true, loggedOut: false });
    if (bytesMeta > 0) setDbBytes(bytesMeta);
    else if (bytesProfile > 0) setDbBytes(bytesProfile);
  };

  // Open notepad directly from landing page (skipping onboarding by default)
  const handleOpenNotepad = () => {
    setHasOnboarded(true);
    setView('note');
    setScreen('home');
    setAppStage('app');
    saveMetaToDb({ onboardingDone: true, loggedOut: false }).then((bytes) => {
      if (bytes > 0) setDbBytes(bytes);
    });
  };

  // Log out to landing page WITHOUT deleting SQLite data
  const performLogout = () => {
    setIsMobileSidebarOpen(false);
    setAppStage('landing');
    saveMetaToDb({ loggedOut: true }).then((bytes) => {
      if (bytes > 0) setDbBytes(bytes);
    });
    say(t.logout);
  };

  const handleLogout = () => {
    setConfirmDialog({
      title: t.logout,
      message: t.logoutDesc,
      confirmLabel: t.logout,
      tone: 'primary',
      icon: 'log-out',
      onConfirm: performLogout
    });
  };

  // Active note (scoped to current bucket on desktop so Notes / Archived Notes never bleed into each other)
  const isArchiveView = wide ? view === 'archive' : screen === 'archive';
  const visibleNotes = notes.filter((n) => (isArchiveView ? !!n.archived : !n.archived));
  const activeNote =
    !wide && screen === 'editor'
      ? notes.find((n) => n.id === nid) || visibleNotes[0]
      : visibleNotes.find((n) => n.id === nid) || visibleNotes[0];

  const editNote = (partial: Partial<Note>) => {
    if (!activeNote) return;
    setNotes((ns) =>
      ns.map((n) =>
        n.id === activeNote.id
          ? { ...n, ...partial, updatedAt: Date.now() }
          : n
      )
    );
  };

  // CRUD: Create new note
  const createNewNote = (initial?: Partial<Note>) => {
    const newNote: Note = {
      id: Date.now(),
      title: initial?.title || t.untitledNote,
      type: initial?.type || 'Claim',
      tags: initial?.tags || [],
      body: initial?.body || '',
      q: [],
      ev: initial?.ev || [],
      archived: false,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    setNotes((prev) => [newNote, ...prev]);
    setNid(newNote.id);
    setView('note');
    if (!wide) {
      setScreen('editor');
    }
    say(t.newNote, () => {
      setNotes((prev) => prev.filter((n) => n.id !== newNote.id));
    });
  };

  // CRUD: Delete note (with popup confirmation)
  const performDeleteNote = (id: number, returnHomeOnMobile?: boolean) => {
    const noteToDelete = notes.find((n) => n.id === id);
    if (!noteToDelete) return;
    const nextNotes = notes.filter((n) => n.id !== id);
    setNotes(nextNotes);
    if (nid === id) {
      const remaining = nextNotes.filter((n) => !n.archived);
      if (remaining.length > 0) {
        setNid(remaining[0].id);
      }
    }
    if (returnHomeOnMobile && !wide) {
      setScreen('home');
    }
    say(`"${noteToDelete.title || t.untitledNote}" — ${t.delete}`, () => {
      setNotes((prev) => [noteToDelete, ...prev]);
      setNid(noteToDelete.id);
    });
  };

  const deleteNote = (id: number, returnHomeOnMobile?: boolean) => {
    const noteToDelete = notes.find((n) => n.id === id);
    if (!noteToDelete) return;
    setConfirmDialog({
      title: t.deleteNote,
      message: `Are you sure you want to delete "${noteToDelete.title || t.untitledNote}"?`,
      confirmLabel: t.confirmDelete,
      tone: 'danger',
      icon: 'trash',
      onConfirm: () => performDeleteNote(id, returnHomeOnMobile)
    });
  };

  // CRUD: Archive / Restore note
  const toggleArchiveNote = (id: number) => {
    const target = notes.find((n) => n.id === id);
    if (!target) return;
    const willArchive = !target.archived;
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, archived: willArchive } : n))
    );
    say(willArchive ? t.archiveNote : t.restoreNote, () => {
      setNotes((prev) =>
        prev.map((n) => (n.id === id ? { ...n, archived: !willArchive } : n))
      );
    });
  };

  // CRUD: Duplicate note
  const duplicateNote = (noteToDup: Note) => {
    const dup: Note = {
      ...noteToDup,
      id: Date.now(),
      title: `${noteToDup.title || t.untitledNote} (Copy)`,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    setNotes((prev) => [dup, ...prev]);
    setNid(dup.id);
    say(t.duplicateNote);
  };

  // Multi-select / Hold handlers
  const handlePointerDown = (id: number) => {
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    holdTimerRef.current = setTimeout(() => {
      setSelectedNoteIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    }, 450);
  };

  const handlePointerUpOrLeave = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const handleNoteCardClick = (id: number) => {
    if (isSelectMode) {
      setSelectedNoteIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    } else {
      const clicked = notes.find((n) => n.id === id);
      setNid(id);
      setView(clicked?.archived ? 'archive' : 'note');
      if (!wide) setScreen('editor');
    }
  };

  // Bulk actions
  const handleBulkDelete = () => {
    const count = selectedNoteIds.length;
    if (count === 0) return;
    const targetIds = [...selectedNoteIds];
    setConfirmDialog({
      title: `${t.delete} (${count})`,
      message: `Are you sure you want to delete ${count} selected ${count === 1 ? 'note' : 'notes'}?`,
      confirmLabel: t.confirmDelete,
      tone: 'danger',
      icon: 'trash',
      onConfirm: () => {
        const deleted = notes.filter((n) => targetIds.includes(n.id));
        setNotes((prev) => prev.filter((n) => !targetIds.includes(n.id)));
        setSelectedNoteIds([]);
        say(`${count} — ${t.delete}`, () => {
          setNotes((prev) => [...deleted, ...prev]);
        });
      }
    });
  };

  const requestDeleteScrap = (id: number) => {
    const item = scrap.find((s) => s.id === id);
    if (!item) return;
    const preview = item.text.length > 90 ? `${item.text.slice(0, 90)}…` : item.text;
    setConfirmDialog({
      title: t.delete,
      message: `Remove "${preview}" from your scrapbook?`,
      confirmLabel: t.confirmDelete,
      tone: 'danger',
      icon: 'trash',
      onConfirm: () => {
        setScrap((prev) => prev.filter((s) => s.id !== id));
      }
    });
  };

  const handleBulkArchive = () => {
    const willRestore = isArchiveView;
    const count = selectedNoteIds.length;
    setNotes((prev) =>
      prev.map((n) =>
        selectedNoteIds.includes(n.id) ? { ...n, archived: !willRestore } : n
      )
    );
    setSelectedNoteIds([]);
    say(`${count} — ${willRestore ? t.restore : t.archive}`);
  };

  const handleBulkAddTag = (tag: string) => {
    setNotes((prev) =>
      prev.map((n) => {
        if (selectedNoteIds.includes(n.id)) {
          return {
            ...n,
            tags: n.tags.includes(tag) ? n.tags : [...n.tags, tag]
          };
        }
        return n;
      })
    );
    setSelectedNoteIds([]);
    say(`#${tag}`);
  };

  const handleBulkExportZip = async () => {
    const selected = notes.filter((n) => selectedNoteIds.includes(n.id));
    if (selected.length === 0) return;
    await exportNotesAsZip(selected);
    setSelectedNoteIds([]);
    say(t.exportZipBtn);
  };

  // Account exports: ZIP (TXT + DOCX for every note) and Markdown
  const handleExportAllZip = async () => {
    await exportNotesAsZip(notes);
    say(t.exportZipBtn);
  };

  const handleExportMarkdown = () => {
    let md = `# Knowledger\n*${userProfile.name || 'Scholar'} — ${new Date().toLocaleDateString()}*\n\n---\n\n`;
    notes.forEach((n) => {
      md += `## ${n.title || t.untitledNote}\n`;
      md += `**${n.type}** | ${n.tags.map((tg) => `#${tg}`).join(' ')}\n\n`;
      md += `${htmlToPlainText(n.body)}\n\n`;
      if (n.ev && n.ev.length > 0) {
        md += `### ${t.attachedEvidence}\n`;
        n.ev.forEach((e) => {
          md += `> "${e.text}"\n> — *${e.sourceTitle || 'Wikipedia'}*\n\n`;
        });
      }
      md += `---\n\n`;
    });

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `knowledger-notes-${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    say(t.exportMarkdownBtn);
  };

  // Clear / Reset SQLite data (with popup confirmation)
  const handleClearData = () => {
    setConfirmDialog({
      title: t.confirmResetTitle,
      message: t.confirmResetDesc,
      confirmLabel: t.confirmResetYes,
      tone: 'danger',
      icon: 'trash',
      onConfirm: async () => {
        const bytes = await resetSqliteDb();
        setNotes(NOTES0);
        setScrap([]);
        setNid(NOTES0[0]?.id || 1);
        setView('note');
        setScreen('home');
        if (bytes > 0) setDbBytes(bytes);
        say(t.resetBtn);
      }
    });
  };

  // Save selected text from reader
  const save = (type: 'highlight' | 'evidence') => {
    if (!sel) return;
    const isInsideNote = wide
      ? (view === 'note' || view === 'archive') && !!activeNote
      : screen === 'editor' && !!activeNote;
    const targetNote = isInsideNote ? activeNote : undefined;

    const it: ScrapItem = {
      id: Date.now(),
      type,
      text: sel.text,
      at: Date.now(),
      rev: false,
      sourceTitle: currentArticle?.title || t.research,
      sourceUrl: currentArticle?.url || '',
      noteId: targetNote?.id
    };
    setScrap((s) => [it, ...s]);
    window.getSelection()?.removeAllRanges();
    setSel(null);
    say(
      targetNote
        ? `${t.highlight} · ${targetNote.title || t.untitledNote}`
        : `${t.highlight} · General Highlights`,
      () => setScrap((s) => s.filter((x) => x.id !== it.id)),
      () => {
        if (wide) setView('scrap');
        else {
          setMobileDrawer('closed');
          setScreen('scrapbook');
          setView('scrap');
        }
      }
    );
  };

  // Turn scrap into note
  const toNote = (i: ScrapItem) => {
    const title = i.text.split(' ').slice(0, 6).join(' ') + '…';
    const n: Note = {
      id: Date.now(),
      title,
      type: 'Claim',
      tags: [],
      body: `<p>${i.text}</p>`,
      q: [],
      ev: [i],
      archived: false,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    setNotes((ns) => [n, ...ns]);
    setScrap((s) => s.map((x) => (x.id === i.id ? { ...x, rev: true } : x)));
    setNid(n.id);
    setView('note');
    if (!wide) setScreen('editor');
    say(t.turnIntoNote);
  };

  // Add a note-specific scrapbook highlight directly into its note body
  const handleAddScrapToNote = (noteId: number, item: ScrapItem) => {
    const safeText = escapeHtmlForNote(item.text);
    const safeSource = escapeHtmlForNote(item.sourceTitle || 'Source');
    const block = `<blockquote>&ldquo;${safeText}&rdquo;<br/><small style="color:var(--mute);">&mdash; ${safeSource}</small></blockquote><p><br/></p>`;
    setNotes((prev) =>
      prev.map((n) =>
        n.id === noteId
          ? { ...n, body: `${n.body || ''}${block}`, updatedAt: Date.now() }
          : n
      )
    );
    setScrap((prev) => prev.map((s) => (s.id === item.id ? { ...s, rev: true } : s)));
    setNid(noteId);
    setView('note');
    if (!wide) setScreen('editor');
    say(t.insertIntoNote);
  };

  // Reader Selection toolbar actions
  const act = {
    copy: () => {
      if (!sel) return;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(sel.text).catch(() => {});
      }
      setSel(null);
      say(t.copy);
    },
    cut: () => {
      if (!sel) return;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(sel.text).catch(() => {});
      }
      setSel(null);
      say(t.cut);
    },
    selectAll: () => {
      const readerEl = document.querySelector('.reader');
      if (readerEl) {
        const range = document.createRange();
        range.selectNodeContents(readerEl);
        const selection = window.getSelection();
        if (selection) {
          selection.removeAllRanges();
          selection.addRange(range);
        }
      }
    },
    tr: async () => {
      if (!sel) return;
      const textToTranslate = sel.text;
      setSel(null);
      const res = await translateTextClient(textToTranslate, language);
      say(`${res.targetLabel}: ${res.translatedText}`);
    }
  };

  // Resize grip for desktop Research Browser
  const handleGripMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    const handleMouseMove = (ev: MouseEvent) => {
      setPanelWidth(
        Math.min(
          Math.max(window.innerWidth - ev.clientX, 320),
          window.innerWidth * 0.52
        )
      );
    };
    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  // Filter notes (strips HTML so search matches clean body text)
  const filteredNotes = visibleNotes.filter((n) => {
    if (!noteSearch.trim()) return true;
    const term = noteSearch.toLowerCase();
    return (
      n.title.toLowerCase().includes(term) ||
      htmlToPlainText(n.body).toLowerCase().includes(term) ||
      n.tags.some((tg) => tg.toLowerCase().includes(term)) ||
      n.type.toLowerCase().includes(term)
    );
  });

  // Loading SQLite splash
  if (!dbReady) {
    return (
      <div
        style={{
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--bg)',
          color: 'var(--ink)',
          flexDirection: 'column',
          gap: 14
        }}
      >
        <span style={{ fontFamily: 'var(--ui)', fontWeight: 600, fontSize: 20, letterSpacing: '-0.02em' }}>
          {t.appName}
        </span>
      </div>
    );
  }

  // Standalone Landing Page (outside main app)
  if (appStage === 'landing') {
    return (
      <LandingPage
        language={language}
        onSelectLanguage={setLanguage}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
        hasOnboarded={hasOnboarded}
        onStartResearching={() => setAppStage('onboarding')}
        onOpenNotepad={handleOpenNotepad}
      />
    );
  }

  // Minimal Step-by-Step SQLite Onboarding (outside main app)
  if (appStage === 'onboarding') {
    return (
      <OnboardingFlow
        language={language}
        userProfile={userProfile}
        onComplete={handleOnboardingComplete}
        onBackToLanding={() => setAppStage('landing')}
      />
    );
  }

  // Custom Selection Toolbar for Reader
  const renderSelectionToolbar = () => {
    if (!sel) return null;
    return (
      <CustomSelectionToolbar
        coord={{ x: sel.x, y: sel.y, bottom: sel.bottom, text: sel.text }}
        language={language}
        onClose={() => setSel(null)}
        isEditable={false}
        onCut={act.cut}
        onCopy={act.copy}
        onSelectAll={act.selectAll}
        onTranslate={act.tr}
        onSaveEvidence={() => save('evidence')}
        onApplyHighlight={() => save('highlight')}
        onApplyQuote={() => save('evidence')}
      />
    );
  };

  // Toast
  const renderToast = () => {
    if (!toast) return null;
    return (
      <div className="toast" role="status">
        <span>{toast.msg}</span>
        {toast.openS && (
          <button
            type="button"
            onClick={() => {
              toast.openS?.();
              setToast(null);
            }}
          >
            {t.scrapbook}
          </button>
        )}
        {toast.undo && (
          <button
            type="button"
            onClick={() => {
              toast.undo?.();
              setToast(null);
            }}
          >
            {t.undo}
          </button>
        )}
      </div>
    );
  };

  const unreviewedScrapCount = scrap.filter((s) => !s.rev).length;

  // Desktop Top Segmented Switch (Notes / Scrapbook only)
  const renderSeg = () => (
    <div className="seg">
      <button
        type="button"
        className={view === 'note' ? 'on' : ''}
        onClick={() => setView('note')}
      >
        {t.notes}
      </button>
      <button
        type="button"
        className={view === 'scrap' ? 'on' : ''}
        onClick={() => setView('scrap')}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
      >
        <span>{t.scrapbook}</span>
        {scrap.length > 0 && (
          <span
            className={`scrap-toggle-badge ${unreviewedScrapCount > 0 ? 'has-new' : ''}`}
            aria-label={`${scrap.length} ${t.scrapbook}`}
          >
            {scrap.length}
          </span>
        )}
      </button>
    </div>
  );

  // Floating Action Button: mobile only, single pencil icon, hidden inside editor and settings
  const renderFloatingNewButton = () => {
    if (wide || screen === 'editor' || screen === 'account') return null;

    return (
      <button
        type="button"
        onClick={() => createNewNote()}
        title={t.newNote}
        aria-label={t.newNote}
        style={{
          position: 'fixed',
          bottom: 76,
          right: 24,
          width: 56,
          height: 56,
          borderRadius: 99,
          background: 'var(--btn-pri-bg)',
          color: 'var(--btn-pri-ink)',
          border: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          zIndex: 45,
          transition: 'transform 0.15s ease'
        }}
        onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.06)')}
        onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
      >
        <Icon name="pencil" size={24} />
      </button>
    );
  };

  // Single Unified App Sidebar (shared across Desktop and Mobile)
  const renderAppSidebar = (isMobileSheet = false) => {
    const navItems = [
      {
        key: 'note',
        name: t.notes,
        icon: 'file-text',
        active: wide ? view === 'note' : screen === 'home' || screen === 'editor',
        act: () => {
          setView('note');
          setScreen('home');
          if (isMobileSheet) setIsMobileSidebarOpen(false);
        }
      },
      {
        key: 'scrap',
        name: t.scrapbook,
        icon: 'bookmark',
        count: scrap.length,
        active: wide ? view === 'scrap' : screen === 'scrapbook',
        act: () => {
          setView('scrap');
          setScreen('scrapbook');
          if (isMobileSheet) setIsMobileSidebarOpen(false);
        }
      },
      {
        key: 'archive',
        name: t.archivedNotes,
        icon: 'archive',
        active: wide ? view === 'archive' : screen === 'archive',
        act: () => {
          setView('archive');
          setScreen('archive');
          if (isMobileSheet) setIsMobileSidebarOpen(false);
        }
      },
      {
        key: 'account',
        name: t.settings,
        icon: 'settings',
        active: wide ? view === 'account' : screen === 'account',
        act: () => {
          setView('account');
          setScreen('account');
          if (isMobileSheet) setIsMobileSidebarOpen(false);
        }
      }
    ];

    return (
      <>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingRight: isMobileSheet ? 2 : 4
          }}
        >
          <div
            className="brand cursor-pointer"
            style={{ padding: '4px 10px 16px' }}
            onClick={() => {
              setView('note');
              setScreen('home');
              if (isMobileSheet) setIsMobileSidebarOpen(false);
            }}
          >
            <span>{t.appName}</span>
          </div>
          {isMobileSheet && (
            <button
              type="button"
              className="btn ghost"
              onClick={() => setIsMobileSidebarOpen(false)}
              aria-label="Close sidebar"
              style={{ padding: '4px 6px', marginBottom: 10 }}
            >
              <Icon name="x" size={18} />
            </button>
          )}
        </div>

        {navItems.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`nav ${item.active ? 'on' : ''}`}
            onClick={item.act}
          >
            <Icon name={item.icon} size={17} />
            <span>{item.name}</span>
            {item.count != null && item.count > 0 && (
              <span
                className={
                  item.key === 'scrap' && unreviewedScrapCount > 0
                    ? 'scrap-toggle-badge has-new'
                    : 'count tabular-nums'
                }
                style={item.key === 'scrap' ? { marginLeft: 'auto' } : undefined}
              >
                {item.count}
              </span>
            )}
          </button>
        ))}

        {/* Recent Notes Header with Quick Add & Search */}
        <div className="side-header">
          <h3>{isArchiveView ? t.archivedNotes : t.recentNotes}</h3>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              type="button"
              className="btn ghost"
              onClick={() => setShowNoteSearch(!showNoteSearch)}
              title={t.search}
              aria-label={t.search}
              style={{ padding: '3px 6px' }}
            >
              <Icon name="search" size={13} />
            </button>
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                createNewNote();
                if (isMobileSheet) setIsMobileSidebarOpen(false);
              }}
              title={t.newNote}
              style={{ padding: '3px 6px' }}
            >
              <Icon name="pencil" size={13} />
            </button>
          </div>
        </div>

        {showNoteSearch && (
          <div style={{ padding: '4px 8px 8px' }}>
            <input
              type="text"
              placeholder={t.search}
              value={noteSearch}
              onChange={(e) => setNoteSearch(e.target.value)}
              style={{
                width: '100%',
                padding: '5px 10px',
                fontSize: 12,
                borderRadius: 6,
                border: '1px solid var(--line-strong)',
                background: 'var(--surface)',
                color: 'var(--ink)',
                outline: 'none'
              }}
            />
          </div>
        )}

        {/* Notes list with hold-to-select & hover three-dot menu */}
        <div style={{ flex: 1, overflowY: 'auto', paddingBottom: isMobileSheet ? 16 : 72 }}>
          {filteredNotes.length === 0 ? (
            <div style={{ padding: '16px 12px', fontSize: 13, color: 'var(--mute)', textAlign: 'center' }}>
              {t.noNotes}
            </div>
          ) : (
            filteredNotes.map((n) => {
              const isSelected = selectedNoteIds.includes(n.id);
              const isCurrent =
                n.id === activeNote?.id &&
                (wide ? view === 'note' || view === 'archive' : screen === 'editor');
              const isMenuOpen = openNoteMenuId === n.id;
              return (
                <div key={n.id} className="note-card-wrap">
                  <button
                    type="button"
                    onPointerDown={() => handlePointerDown(n.id)}
                    onPointerUp={handlePointerUpOrLeave}
                    onPointerLeave={handlePointerUpOrLeave}
                    className={`note-item ${isSelected || isCurrent ? 'on' : ''}`}
                    onClick={() => {
                      handleNoteCardClick(n.id);
                      if (isMobileSheet && !isSelectMode) setIsMobileSidebarOpen(false);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingRight: isSelectMode ? 12 : 30,
                      border: isSelected ? '1.5px solid var(--accent)' : undefined
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                      {isSelectMode ? (
                        <span style={{ color: isSelected ? 'var(--accent)' : 'var(--mute)' }}>
                          <Icon name={isSelected ? 'check-square' : 'square'} size={15} />
                        </span>
                      ) : (
                        <Icon name="file-text" size={14} />
                      )}
                      <span>{n.title || t.untitledNote}</span>
                    </div>
                  </button>

                  {!isSelectMode && (
                    <button
                      type="button"
                      className={`note-more-btn ${isMenuOpen ? 'open' : ''}`}
                      style={{ top: '50%', right: 4, transform: 'translateY(-50%)' }}
                      aria-label={t.archiveNote}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenNoteMenuId(isMenuOpen ? null : n.id);
                      }}
                    >
                      <Icon name="more-vertical" size={14} />
                    </button>
                  )}

                  {isMenuOpen && (
                    <div
                      className="note-action-menu"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          toggleArchiveNote(n.id);
                          setOpenNoteMenuId(null);
                        }}
                      >
                        <Icon name="archive" size={14} />
                        <span>{n.archived ? t.restoreNote : t.archiveNote}</span>
                      </button>
                      <button
                        type="button"
                        className="danger"
                        onClick={() => {
                          setOpenNoteMenuId(null);
                          deleteNote(n.id);
                        }}
                      >
                        <Icon name="trash" size={14} />
                        <span>{t.deleteNote}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Theme switcher & Log Out */}
        <div className="theme-btn" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <button
            type="button"
            className="nav"
            onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
          >
            <Icon name={theme === 'light' ? 'moon' : 'sun'} size={17} />
            <span>{theme === 'light' ? t.darkMode : t.lightMode}</span>
          </button>
          <button
            type="button"
            className="nav"
            onClick={handleLogout}
          >
            <Icon name="log-out" size={17} />
            <span>{t.logout}</span>
          </button>
        </div>
      </>
    );
  };

  const renderMobileSidebarOverlay = () => {
    if (!isMobileSidebarOpen) return null;
    return (
      <div
        className="modal-overlay"
        style={{ justifyContent: 'flex-start', padding: 0, zIndex: 110 }}
        onClick={() => setIsMobileSidebarOpen(false)}
      >
        <aside
          className="side"
          style={{
            width: 'min(280px, 84vw)',
            height: '100%',
            animation: 'slideInLeft 0.2s ease'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {renderAppSidebar(true)}
        </aside>
      </div>
    );
  };

  // TABLET & DESKTOP LAYOUT (>= 768px)
  if (wide) {
    return (
      <div className="desk">
        {/* Single Persistent Sidebar */}
        <aside className="side">
          {renderAppSidebar(false)}
        </aside>

        {/* Main Workspace */}
        <main className="main">
          <div className="bar">
            {renderSeg()}

            <span className="sp" />

            <button
              type="button"
              className="btn"
              onClick={() => createNewNote()}
              title={t.newNote}
              aria-label={t.newNote}
            >
              <Icon name="pencil" size={15} />
              <span>{t.newNote}</span>
            </button>

            <button
              type="button"
              className={`btn ${openResearch ? 'ghost' : 'pri'}`}
              onClick={() => setOpenResearch(!openResearch)}
              title={t.researchBrowser}
            >
              <Icon name="browser-search" size={15} />
              <span>{t.researchBrowser}</span>
            </button>
          </div>

          <div className="doc">
            {view === 'account' ? (
              <AccountView
                userProfile={userProfile}
                onUpdateProfile={(p) => setUserProfile((prev) => ({ ...prev, ...p }))}
                notes={notes}
                scrap={scrap}
                dbBytes={dbBytes}
                language={language}
                onSelectLanguage={setLanguage}
                theme={theme}
                onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
                fontSize={fontSize}
                onSelectFontSize={setFontSize}
                onExportZip={handleExportAllZip}
                onExportMarkdown={handleExportMarkdown}
                onLogout={handleLogout}
                onClearData={handleClearData}
              />
            ) : view === 'scrap' ? (
              <div className="page">
                <h2 style={{ marginBottom: 20, fontSize: 26 }}>{t.scrapbook}</h2>
                <Scrapbook
                  scrap={scrap}
                  notes={notes}
                  language={language}
                  toNote={toNote}
                  onAddToNote={handleAddScrapToNote}
                  onOpenNote={(id) => {
                    setNid(id);
                    setView('note');
                  }}
                  onDeleteScrap={requestDeleteScrap}
                  onToggleReview={(id) =>
                    setScrap((prev) =>
                      prev.map((s) => (s.id === id ? { ...s, rev: !s.rev } : s))
                    )
                  }
                />
              </div>
            ) : activeNote ? (
              <NoteView
                note={activeNote}
                language={language}
                theme={theme}
                edit={editNote}
                noteScrap={scrap.filter((s) => s.noteId === activeNote.id)}
                onDeleteScrapItem={requestDeleteScrap}
                onMarkScrapReviewed={(id) =>
                  setScrap((prev) =>
                    prev.map((s) => (s.id === id ? { ...s, rev: true } : s))
                  )
                }
                onDeleteNote={deleteNote}
                onArchiveNote={toggleArchiveNote}
                onDuplicateNote={duplicateNote}
                onNotify={(msg) => say(msg)}
              />
            ) : (
              <div className="page empty">
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 14,
                    background: 'var(--sunk)',
                    border: '1px solid var(--line)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--mute)'
                  }}
                >
                  <Icon name={isArchiveView ? 'archive' : 'file-text'} size={26} />
                </div>
                <div style={{ marginTop: 14, fontSize: 15, fontWeight: 500, color: 'var(--ink)' }}>
                  {t.noNotes}
                </div>
                {isArchiveView ? (
                  <button
                    type="button"
                    className="btn"
                    style={{ marginTop: 14 }}
                    onClick={() => setView('note')}
                  >
                    <Icon name="file-text" size={14} />
                    <span>{t.notes}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn pri"
                    style={{ marginTop: 14 }}
                    onClick={() => createNewNote()}
                  >
                    <Icon name="pencil" size={14} />
                    <span>{t.newNote}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </main>

        {/* Right Research Sidebar */}
        {openResearch && (
          <aside className="research" style={{ width: panelWidth }}>
            <div className="grip" onMouseDown={handleGripMouseDown} />
            <ResearchBrowser
              currentArticle={currentArticle}
              language={language}
              onSelectArticle={setCurrentArticle}
              scrap={scrap}
              onSel={setSel}
              onClose={() => setOpenResearch(false)}
            />
          </aside>
        )}

        {renderFloatingNewButton()}

        <BulkActionBar
          selectedCount={selectedNoteIds.length}
          language={language}
          isArchivedView={view === 'archive'}
          onDelete={handleBulkDelete}
          onArchive={handleBulkArchive}
          onAddTag={handleBulkAddTag}
          onExportZip={handleBulkExportZip}
          onDeselectAll={() => setSelectedNoteIds([])}
        />

        {renderSelectionToolbar()}
        {renderToast()}

        <ConfirmModal
          dialog={confirmDialog}
          defaultCancelLabel={t.cancel}
          onClose={() => setConfirmDialog(null)}
        />
      </div>
    );
  }

  // MOBILE LAYOUT (< 768px)
  const ht =
    drawerHeightPct !== null
      ? `${drawerHeightPct}%`
      : { closed: 0, peek: 120, half: '56%', full: '100%' }[mobileDrawer];

  const isDrawerFullscreen =
    (drawerHeightPct !== null && drawerHeightPct >= 97) ||
    (drawerHeightPct === null && mobileDrawer === 'full');

  const handleDrawerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const startY = e.clientY;
    const currentPx = drawerRef.current?.getBoundingClientRect().height || window.innerHeight * 0.56;
    const startPct = (currentPx / window.innerHeight) * 100;
    let moved = false;

    const handleMove = (ev: PointerEvent) => {
      if (Math.abs(ev.clientY - startY) > 4) moved = true;
      const deltaPct = ((startY - ev.clientY) / window.innerHeight) * 100;
      const nextPct = Math.min(100, Math.max(10, startPct + deltaPct));
      setDrawerHeightPct(nextPct);
    };

    const handleUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);

      if (!moved) {
        setDrawerHeightPct(null);
        setMobileDrawer((prev) =>
          prev === 'full' ? 'half' : prev === 'half' ? 'full' : 'half'
        );
        return;
      }

      const deltaPct = ((startY - ev.clientY) / window.innerHeight) * 100;
      const finalPct = Math.min(100, Math.max(10, startPct + deltaPct));
      setDrawerHeightPct(null);

      if (finalPct < 18) setMobileDrawer('closed');
      else if (finalPct < 36) setMobileDrawer('peek');
      else if (finalPct < 74) setMobileDrawer('half');
      else setMobileDrawer('full');
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
  };

  const renderMobileHome = () => (
    <div className="mob">
      {/* Mobile Top Bar */}
      <div className="mtop">
        <button
          type="button"
          className="btn ghost"
          onClick={() => setIsMobileSidebarOpen(true)}
          aria-label="Open sidebar"
        >
          <Icon name="panel-left" size={20} />
        </button>

        <h1>
          {screen === 'home'
            ? t.notes
            : screen === 'archive'
            ? t.archivedNotes
            : screen === 'library'
            ? t.library
            : screen === 'account'
            ? t.settings
            : t.scrapbook}
        </h1>

        {(screen === 'home' || screen === 'archive') && (
          <button
            type="button"
            className="btn"
            onClick={() => setList(!list)}
            aria-label="Toggle view"
          >
            <Icon name={list ? 'layout-grid' : 'list'} size={15} />
          </button>
        )}
      </div>

      <div className="mscroll">
        {(screen === 'home' || screen === 'archive') &&
          (filteredNotes.length === 0 ? (
            <div className="empty">
              <div
                style={{
                  width: 54,
                  height: 54,
                  borderRadius: 14,
                  background: 'var(--sunk)',
                  border: '1px solid var(--line)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--mute)'
                }}
              >
                <Icon name={screen === 'archive' ? 'archive' : 'file-text'} size={24} />
              </div>
              <div style={{ marginTop: 12, fontSize: 15, fontWeight: 500, color: 'var(--ink)' }}>
                {t.noNotes}
              </div>
              {screen === 'archive' ? (
                <button
                  type="button"
                  className="btn"
                  style={{ marginTop: 14 }}
                  onClick={() => {
                    setView('note');
                    setScreen('home');
                  }}
                >
                  <Icon name="file-text" size={14} />
                  <span>{t.notes}</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="btn pri"
                  style={{ marginTop: 14 }}
                  onClick={() => createNewNote()}
                >
                  <Icon name="pencil" size={14} />
                  <span>{t.newNote}</span>
                </button>
              )}
            </div>
          ) : (
            <div className={list ? 'listv' : 'masonry'}>
              {filteredNotes.map((n) => {
                const isSelected = selectedNoteIds.includes(n.id);
                const previewText = stripHtmlForPreview(n.body);
                const isMenuOpen = openNoteMenuId === n.id;
                return (
                  <div key={n.id} className="note-card-wrap card-wrap">
                    <button
                      type="button"
                      onPointerDown={() => handlePointerDown(n.id)}
                      onPointerUp={handlePointerUpOrLeave}
                      onPointerLeave={handlePointerUpOrLeave}
                      onClick={() => handleNoteCardClick(n.id)}
                      className="card"
                      style={{
                        position: 'relative',
                        paddingRight: 34,
                        borderColor: isSelected ? 'var(--accent)' : undefined
                      }}
                    >
                      {isSelectMode && (
                        <div style={{ position: 'absolute', top: 10, right: 10, color: isSelected ? 'var(--accent)' : 'var(--mute)' }}>
                          <Icon name={isSelected ? 'check-square' : 'square'} size={18} />
                        </div>
                      )}
                      <h3>{n.title || t.untitledNote}</h3>
                      {previewText && <p>{previewText}</p>}
                      <div className="meta" style={{ margin: '10px 0 0' }}>
                        <span className="chip">{n.type}</span>
                        {n.tags.slice(0, 2).map((tg) => (
                          <span className="chip" key={tg}>#{tg}</span>
                        ))}
                        {(n.ev?.length || 0) > 0 && (
                          <span className="chip">{n.ev?.length}</span>
                        )}
                      </div>
                    </button>

                    {!isSelectMode && (
                      <button
                        type="button"
                        className={`note-more-btn ${isMenuOpen ? 'open' : ''}`}
                        style={{ top: 8, right: 8 }}
                        aria-label={t.archiveNote}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenNoteMenuId(isMenuOpen ? null : n.id);
                        }}
                      >
                        <Icon name="more-vertical" size={15} />
                      </button>
                    )}

                    {isMenuOpen && (
                      <div
                        className="note-action-menu"
                        style={{ top: 34, right: 8 }}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            toggleArchiveNote(n.id);
                            setOpenNoteMenuId(null);
                          }}
                        >
                          <Icon name="archive" size={14} />
                          <span>{n.archived ? t.restoreNote : t.archiveNote}</span>
                        </button>
                        <button
                          type="button"
                          className="danger"
                          onClick={() => {
                            deleteNote(n.id);
                            setOpenNoteMenuId(null);
                          }}
                        >
                          <Icon name="trash" size={14} />
                          <span>{t.deleteNote}</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}

        {screen === 'scrapbook' && (
          <Scrapbook
            scrap={scrap}
            notes={notes}
            language={language}
            toNote={toNote}
            onAddToNote={handleAddScrapToNote}
            onOpenNote={(id) => {
              setNid(id);
              setView('note');
              setScreen('editor');
            }}
            onDeleteScrap={requestDeleteScrap}
            onToggleReview={(id) =>
              setScrap((prev) =>
                prev.map((s) => (s.id === id ? { ...s, rev: !s.rev } : s))
              )
            }
          />
        )}

        {screen === 'account' && (
          <AccountView
            userProfile={userProfile}
            onUpdateProfile={(p) => setUserProfile((prev) => ({ ...prev, ...p }))}
            notes={notes}
            scrap={scrap}
            dbBytes={dbBytes}
            language={language}
            onSelectLanguage={setLanguage}
            theme={theme}
            onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
            fontSize={fontSize}
            onSelectFontSize={setFontSize}
            onExportZip={handleExportAllZip}
            onExportMarkdown={handleExportMarkdown}
            onLogout={handleLogout}
            onClearData={handleClearData}
          />
        )}

        {screen === 'library' && (
          <div className="card" onClick={() => setMobileDrawer('half')}>
            {currentArticle?.thumbnail && (
              <img
                src={currentArticle.thumbnail}
                alt={currentArticle.title}
                referrerPolicy="no-referrer"
                style={{
                  width: '100%',
                  maxHeight: 180,
                  objectFit: 'cover',
                  borderRadius: 8,
                  marginBottom: 12
                }}
              />
            )}
            <h3>{currentArticle?.title || t.researchBrowser}</h3>
            <p>
              {currentArticle
                ? `${
                    currentArticle.source === 'archive'
                      ? t.sourceArchive
                      : currentArticle.source === 'openalex'
                      ? t.sourceOpenAlex
                      : t.sourceWikipedia
                  } · ${currentArticle.url}`
                : `${t.sourceWikipedia} · ${t.sourceOpenAlex} · ${t.sourceArchive}`}
            </p>
            <div style={{ marginTop: 12 }}>
              <button type="button" className="btn pri" style={{ width: '100%', justifyContent: 'center' }}>
                <Icon name="browser-search" size={15} />
                <span>{t.researchBrowser}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Tabs (shown only on mobile < 768px) */}
      <nav className="tabs">
        <button
          type="button"
          className={screen === 'home' && mobileDrawer === 'closed' ? 'on' : ''}
          onClick={() => {
            setMobileDrawer('closed');
            setScreen('home');
          }}
        >
          <Icon name="file-text" size={20} />
          <span>{t.notes}</span>
        </button>

        <button
          type="button"
          className={mobileDrawer !== 'closed' ? 'on' : ''}
          onClick={() => setMobileDrawer((prev) => (prev === 'closed' ? 'half' : 'closed'))}
        >
          <Icon name="browser-search" size={20} />
          <span>{t.research}</span>
        </button>

        <button
          type="button"
          className={screen === 'scrapbook' && mobileDrawer === 'closed' ? 'on' : ''}
          onClick={() => {
            setMobileDrawer('closed');
            setScreen('scrapbook');
          }}
          style={{ position: 'relative' }}
        >
          <span style={{ position: 'relative', display: 'inline-flex' }}>
            <Icon name="bookmark" size={20} />
            {scrap.length > 0 && (
              <span
                className={`scrap-toggle-badge ${unreviewedScrapCount > 0 ? 'has-new' : ''}`}
                style={{
                  position: 'absolute',
                  top: -5,
                  right: -11,
                  minWidth: 15,
                  height: 15,
                  fontSize: 9.5,
                  padding: '0 4px'
                }}
              >
                {scrap.length}
              </span>
            )}
          </span>
          <span>{t.scrapbook}</span>
        </button>

        <button
          type="button"
          className={screen === 'account' && mobileDrawer === 'closed' ? 'on' : ''}
          onClick={() => {
            setMobileDrawer('closed');
            setScreen('account');
          }}
        >
          <Icon name="settings" size={20} />
          <span>{t.settings}</span>
        </button>
      </nav>
    </div>
  );

  const renderMobileEditor = () => (
    <div className="mob">
      <div className="mscroll" style={{ padding: '14px 14px 96px' }}>
        {activeNote ? (
          <NoteView
            note={activeNote}
            language={language}
            theme={theme}
            edit={editNote}
            noteScrap={scrap.filter((s) => s.noteId === activeNote.id)}
            onDeleteScrapItem={requestDeleteScrap}
            onMarkScrapReviewed={(id) =>
              setScrap((prev) =>
                prev.map((s) => (s.id === id ? { ...s, rev: true } : s))
              )
            }
            onDeleteNote={(id) => deleteNote(id, true)}
            onArchiveNote={toggleArchiveNote}
            onDuplicateNote={duplicateNote}
            onNotify={(msg) => say(msg)}
            onBack={() => setScreen('home')}
            onOpenResearch={() => setMobileDrawer('half')}
            isMobile
          />
        ) : (
          <div className="page empty">
            <Icon name="file-text" size={36} />
            <div style={{ marginTop: 14 }}>{t.noNotes}</div>
            <button
              type="button"
              className="btn pri"
              style={{ marginTop: 12 }}
              onClick={() => createNewNote()}
            >
              <Icon name="pencil" size={14} />
              <span>{t.newNote}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div style={{ height: '100%', position: 'relative', overflow: 'hidden' }}>
      {screen === 'editor' ? renderMobileEditor() : renderMobileHome()}

      {mobileDrawer === 'closed' && screen !== 'editor' && screen !== 'account' && renderFloatingNewButton()}

      {mobileDrawer !== 'closed' && (
        <div
          ref={drawerRef}
          className={`drawer${drawerHeightPct !== null ? ' dragging' : ''}${isDrawerFullscreen ? ' fullscreen' : ''}`}
          style={{ height: ht }}
        >
          <div
            className="handle-wrap"
            onPointerDown={handleDrawerPointerDown}
            aria-label="Drag research drawer"
          >
            <div className="handle" />
          </div>
          <ResearchBrowser
            currentArticle={currentArticle}
            language={language}
            onSelectArticle={setCurrentArticle}
            scrap={scrap}
            onSel={setSel}
            onClose={() => {
              setDrawerHeightPct(null);
              setMobileDrawer('closed');
            }}
            isMobile
          />
        </div>
      )}

      <BulkActionBar
        selectedCount={selectedNoteIds.length}
        language={language}
        isArchivedView={screen === 'archive'}
        onDelete={handleBulkDelete}
        onArchive={handleBulkArchive}
        onAddTag={handleBulkAddTag}
        onExportZip={handleBulkExportZip}
        onDeselectAll={() => setSelectedNoteIds([])}
      />

      {renderMobileSidebarOverlay()}
      {renderSelectionToolbar()}
      {renderToast()}

      <ConfirmModal
        dialog={confirmDialog}
        defaultCancelLabel={t.cancel}
        onClose={() => setConfirmDialog(null)}
      />
    </div>
  );
}
