import initSqlJs, { Database } from 'sql.js';
import { AppLanguage, Note, ScrapItem, UserProfile } from '../types';
import { NOTES0, SCRAP0 } from '../data/initialData';
import { normalizeTodoBracketsInHtml } from '../utils/textUtils';

const IDB_NAME = 'knowledger_sqlite_store';
const IDB_STORE = 'databases';
const IDB_KEY = 'main_db';

let dbInstance: Database | null = null;
let initPromise: Promise<Database | null> | null = null;

export interface LoadedAppData {
  onboardingDone: boolean;
  loggedOut: boolean;
  language: AppLanguage;
  theme: 'light' | 'dark';
  fontSize: 'standard' | 'comfort' | 'large';
  profile: UserProfile;
  notes: Note[];
  scrap: ScrapItem[];
  dbBytes: number;
}

const DEFAULT_PROFILE: UserProfile = {
  name: 'Unknown User',
  email: '',
  profession: 'Researcher',
  title: 'Researcher',
  joinedDate: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
  themePreference: 'light'
};

function openIndexedDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readDbBufferFromIdb(): Promise<Uint8Array | null> {
  try {
    const idb = await openIndexedDb();
    return await new Promise((resolve, reject) => {
      const tx = idb.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => {
        const res = req.result;
        if (res instanceof Uint8Array) resolve(res);
        else if (res instanceof ArrayBuffer) resolve(new Uint8Array(res));
        else resolve(null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function writeDbBufferToIdb(bytes: Uint8Array): Promise<void> {
  try {
    const idb = await openIndexedDb();
    await new Promise<void>((resolve, reject) => {
      const tx = idb.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      const req = store.put(bytes, IDB_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Ignore IDB quota/availability error cleanly
  }
}

function createSchema(db: Database) {
  db.run(`
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT
    );
    CREATE TABLE IF NOT EXISTS profile (
      id INTEGER PRIMARY KEY,
      data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY,
      data TEXT NOT NULL,
      updated_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS scrap (
      id INTEGER PRIMARY KEY,
      data TEXT NOT NULL,
      at INTEGER
    );
  `);
}

function getMeta(db: Database, key: string): string | null {
  const res = db.exec('SELECT value FROM meta WHERE key = ?', [key]);
  if (res.length > 0 && res[0].values.length > 0) {
    return String(res[0].values[0][0]);
  }
  return null;
}

function setMeta(db: Database, key: string, value: string) {
  db.run('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', [key, value]);
}

async function persistDb(db: Database): Promise<number> {
  const bytes = db.export();
  await writeDbBufferToIdb(bytes);
  return bytes.byteLength;
}

export async function initSqliteDb(): Promise<LoadedAppData> {
  if (!initPromise) {
    initPromise = (async () => {
      try {
        const SQL = await initSqlJs({
          locateFile: () => '/sql-wasm.wasm',
          useOldExtensionFunctions: false
        });
        const existingBytes = await readDbBufferFromIdb();
        const db = existingBytes ? new SQL.Database(existingBytes) : new SQL.Database();
        createSchema(db);

        // Seed or migrate once if empty
        const profRes = db.exec('SELECT data FROM profile WHERE id = 1');
        const notesRes = db.exec('SELECT COUNT(*) FROM notes');
        const noteCount = notesRes.length > 0 ? Number(notesRes[0].values[0][0]) : 0;

        if (profRes.length === 0) {
          let initialProfile = { ...DEFAULT_PROFILE };
          let initialLang: AppLanguage = 'en';
          let initialTheme: 'light' | 'dark' = 'light';
          let initialFontSize: 'standard' | 'comfort' | 'large' = 'standard';
          let initialOnboardingDone = false;

          try {
            const lsProf = localStorage.getItem('knowledger_profile');
            if (lsProf) {
              const parsed = JSON.parse(lsProf);
              initialProfile = {
                ...DEFAULT_PROFILE,
                ...parsed,
                name: (parsed.name && String(parsed.name).trim()) || 'Unknown User',
                profession: parsed.profession || parsed.title || 'Researcher',
                title: parsed.title || parsed.profession || 'Researcher'
              };
            }
            const lsLang = localStorage.getItem('knowledger_lang') as AppLanguage | null;
            if (lsLang) initialLang = lsLang;
            const lsTheme = localStorage.getItem('knowledger_theme') as 'light' | 'dark' | null;
            if (lsTheme) initialTheme = lsTheme;
            const lsFont = localStorage.getItem('knowledger_font_size') as 'standard' | 'comfort' | 'large' | null;
            if (lsFont) initialFontSize = lsFont;
            if (localStorage.getItem('knowledger_onboarding_done') === 'true') {
              initialOnboardingDone = true;
            }
          } catch {}

          db.run('INSERT OR REPLACE INTO profile (id, data) VALUES (1, ?)', [
            JSON.stringify(initialProfile)
          ]);
          setMeta(db, 'onboarding_done', initialOnboardingDone ? 'true' : 'false');
          setMeta(db, 'language', initialLang);
          setMeta(db, 'theme', initialTheme);
          setMeta(db, 'font_size', initialFontSize);
        }

        if (noteCount === 0) {
          let seedNotes: Note[] = NOTES0;
          let seedScrap: ScrapItem[] = SCRAP0;
          try {
            const lsNotes = localStorage.getItem('knowledger_notes');
            if (lsNotes) {
              const parsedNotes = JSON.parse(lsNotes);
              if (Array.isArray(parsedNotes) && parsedNotes.length > 0) seedNotes = parsedNotes;
            }
            const lsScrap = localStorage.getItem('knowledger_scrap');
            if (lsScrap) {
              const parsedScrap = JSON.parse(lsScrap);
              if (Array.isArray(parsedScrap)) seedScrap = parsedScrap;
            }
          } catch {}

          for (const n of seedNotes) {
            db.run('INSERT OR REPLACE INTO notes (id, data, updated_at) VALUES (?, ?, ?)', [
              n.id,
              JSON.stringify(n),
              n.updatedAt || Date.now()
            ]);
          }
          for (const s of seedScrap) {
            db.run('INSERT OR REPLACE INTO scrap (id, data, at) VALUES (?, ?, ?)', [
              s.id,
              JSON.stringify(s),
              s.at || Date.now()
            ]);
          }
        }

        await persistDb(db);
        dbInstance = db;
        return db;
      } catch (err) {
        console.warn('SQLite initialization failed, using local fallback:', err);
        return null;
      }
    })();
  }

  const db = await initPromise;
  if (!db) {
    // Safe fallback reading localStorage if WASM failed
    let notes = NOTES0;
    let scrap = SCRAP0;
    let profile = { ...DEFAULT_PROFILE };
    try {
      const n = localStorage.getItem('knowledger_notes');
      if (n) notes = JSON.parse(n);
      const s = localStorage.getItem('knowledger_scrap');
      if (s) scrap = JSON.parse(s);
      const p = localStorage.getItem('knowledger_profile');
      if (p) {
        const parsed = JSON.parse(p);
        profile = {
          ...profile,
          ...parsed,
          name: (parsed.name && String(parsed.name).trim()) || 'Unknown User',
          profession: parsed.profession || parsed.title || 'Researcher',
          title: parsed.title || parsed.profession || 'Researcher'
        };
      }
    } catch {}
    const normalizedNotes = notes.map((note) => ({
      ...note,
      body: normalizeTodoBracketsInHtml(note.body || '')
    }));
    const estimatedBytes = new Blob([JSON.stringify({ notes: normalizedNotes, scrap, profile })]).size;
    return {
      onboardingDone: localStorage.getItem('knowledger_onboarding_done') === 'true',
      loggedOut: localStorage.getItem('knowledger_logged_out') === 'true',
      language: (localStorage.getItem('knowledger_lang') as AppLanguage) || 'en',
      theme: (localStorage.getItem('knowledger_theme') as 'light' | 'dark') || 'light',
      fontSize: (localStorage.getItem('knowledger_font_size') as 'standard' | 'comfort' | 'large') || 'standard',
      profile,
      notes: normalizedNotes,
      scrap,
      dbBytes: estimatedBytes
    };
  }

  const onboardingDone = getMeta(db, 'onboarding_done') === 'true';
  const loggedOut = getMeta(db, 'logged_out') === 'true';
  const language = (getMeta(db, 'language') as AppLanguage) || 'en';
  const theme = (getMeta(db, 'theme') as 'light' | 'dark') || 'light';
  const fontSize = (getMeta(db, 'font_size') as 'standard' | 'comfort' | 'large') || 'standard';

  let profile: UserProfile = { ...DEFAULT_PROFILE };
  const profRes = db.exec('SELECT data FROM profile WHERE id = 1');
  if (profRes.length > 0 && profRes[0].values.length > 0) {
    try {
      const parsed = JSON.parse(String(profRes[0].values[0][0]));
      profile = {
        ...DEFAULT_PROFILE,
        ...parsed,
        name: (parsed.name && String(parsed.name).trim()) || 'Unknown User',
        profession: parsed.profession || parsed.title || 'Researcher',
        title: parsed.title || parsed.profession || 'Researcher'
      };
    } catch {}
  }

  const notes: Note[] = [];
  const notesRes = db.exec('SELECT data FROM notes ORDER BY updated_at DESC, id DESC');
  if (notesRes.length > 0) {
    for (const row of notesRes[0].values) {
      try {
        notes.push(JSON.parse(String(row[0])));
      } catch {}
    }
  }

  const scrap: ScrapItem[] = [];
  const scrapRes = db.exec('SELECT data FROM scrap ORDER BY at DESC, id DESC');
  if (scrapRes.length > 0) {
    for (const row of scrapRes[0].values) {
      try {
        scrap.push(JSON.parse(String(row[0])));
      } catch {}
    }
  }

  const dbBytes = db.export().byteLength;

  const sourceNotes = notes.length > 0 ? notes : NOTES0;
  const hydratedNotes = sourceNotes.map((note) => ({
    ...note,
    body: normalizeTodoBracketsInHtml(note.body || '')
  }));

  return {
    onboardingDone,
    loggedOut,
    language,
    theme,
    fontSize,
    profile,
    notes: hydratedNotes,
    scrap,
    dbBytes
  };
}

export async function saveProfileToDb(profile: UserProfile): Promise<number> {
  if (!dbInstance) return 0;
  dbInstance.run('INSERT OR REPLACE INTO profile (id, data) VALUES (1, ?)', [
    JSON.stringify(profile)
  ]);
  return persistDb(dbInstance);
}

export async function saveMetaToDb(
  updates: Partial<{
    onboardingDone: boolean;
    loggedOut: boolean;
    language: AppLanguage;
    theme: 'light' | 'dark';
    fontSize: 'standard' | 'comfort' | 'large';
  }>
): Promise<number> {
  if (!dbInstance) return 0;
  if (updates.onboardingDone !== undefined) {
    setMeta(dbInstance, 'onboarding_done', updates.onboardingDone ? 'true' : 'false');
  }
  if (updates.loggedOut !== undefined) {
    setMeta(dbInstance, 'logged_out', updates.loggedOut ? 'true' : 'false');
  }
  if (updates.language !== undefined) {
    setMeta(dbInstance, 'language', updates.language);
  }
  if (updates.theme !== undefined) {
    setMeta(dbInstance, 'theme', updates.theme);
  }
  if (updates.fontSize !== undefined) {
    setMeta(dbInstance, 'font_size', updates.fontSize);
  }
  return persistDb(dbInstance);
}

export async function saveNotesToDb(notes: Note[]): Promise<number> {
  if (!dbInstance) {
    return new Blob([JSON.stringify(notes)]).size;
  }
  dbInstance.run('DELETE FROM notes');
  const stmt = dbInstance.prepare('INSERT INTO notes (id, data, updated_at) VALUES (?, ?, ?)');
  try {
    for (const n of notes) {
      stmt.run([n.id, JSON.stringify(n), n.updatedAt || n.createdAt || Date.now()]);
    }
  } finally {
    stmt.free();
  }
  return persistDb(dbInstance);
}

export async function saveScrapToDb(scrap: ScrapItem[]): Promise<number> {
  if (!dbInstance) {
    return new Blob([JSON.stringify(scrap)]).size;
  }
  dbInstance.run('DELETE FROM scrap');
  const stmt = dbInstance.prepare('INSERT INTO scrap (id, data, at) VALUES (?, ?, ?)');
  try {
    for (const s of scrap) {
      stmt.run([s.id, JSON.stringify(s), s.at || Date.now()]);
    }
  } finally {
    stmt.free();
  }
  return persistDb(dbInstance);
}

export async function resetSqliteDb(): Promise<number> {
  if (!dbInstance) return 0;
  dbInstance.run('DELETE FROM notes');
  dbInstance.run('DELETE FROM scrap');
  for (const n of NOTES0) {
    dbInstance.run('INSERT INTO notes (id, data, updated_at) VALUES (?, ?, ?)', [
      n.id,
      JSON.stringify(n),
      n.updatedAt || Date.now()
    ]);
  }
  return persistDb(dbInstance);
}

export function getDbMemoryBytes(): number {
  if (!dbInstance) return 0;
  return dbInstance.export().byteLength;
}
