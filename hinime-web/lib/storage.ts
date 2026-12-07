export interface Bookmark {
  id: string;
  title: string;
  poster: string | null;
  type: string | null;
  episodes: number | null;
  addedAt: number;
}

export interface HistoryItem {
  id: string;
  title: string;
  poster: string | null;
  episodeNumber: number;
  episodeId: string | null;
  totalEpisodes: number | null;
  updatedAt: number;
}

const BOOKMARKS_KEY = 'hinime:bookmarks';
const HISTORY_KEY = 'hinime:history';
const THEME_KEY = 'hinime:theme';

function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event('hinime:storage'));
  } catch {
    /* storage full or blocked */
  }
}

export function getBookmarks(): Bookmark[] {
  return read<Bookmark[]>(BOOKMARKS_KEY, []);
}

export function isBookmarked(id: string): boolean {
  return getBookmarks().some(item => item.id === id);
}

export function toggleBookmark(bookmark: Bookmark): boolean {
  const list = getBookmarks();
  const exists = list.some(item => item.id === bookmark.id);
  const next = exists
    ? list.filter(item => item.id !== bookmark.id)
    : [{ ...bookmark, addedAt: Date.now() }, ...list];
  write(BOOKMARKS_KEY, next);
  return !exists;
}

export function removeBookmark(id: string) {
  write(
    BOOKMARKS_KEY,
    getBookmarks().filter(item => item.id !== id)
  );
}

export function getHistory(): HistoryItem[] {
  return read<HistoryItem[]>(HISTORY_KEY, []).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getHistoryFor(id: string): HistoryItem | undefined {
  return getHistory().find(item => item.id === id);
}

export function saveHistory(item: HistoryItem) {
  const next = [item, ...getHistory().filter(entry => entry.id !== item.id)].slice(0, 24);
  write(HISTORY_KEY, next);
}

export function removeHistory(id: string) {
  write(
    HISTORY_KEY,
    getHistory().filter(item => item.id !== id)
  );
}

export function getTheme(): 'dark' | 'light' {
  if (typeof window === 'undefined') return 'dark';
  return window.localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
}

export function setTheme(theme: 'dark' | 'light') {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(THEME_KEY, theme);
  document.documentElement.classList.toggle('light', theme === 'light');
}
