import { get, set, del, keys } from 'idb-keyval';

/**
 * Personal, local-only study state (notes, bookmarks). Lives in IndexedDB so it
 * survives reloads and never leaves the device. Phase 5 (Study) builds SRS and
 * quizzes on top of this; Phase 1 wires notes + bookmarks to prove the path.
 */

const NOTE = (id: string) => `note:${id}`;
const BOOKMARK = (id: string) => `bookmark:${id}`;

export async function getNote(id: string): Promise<string> {
  return (await get<string>(NOTE(id))) ?? '';
}

export async function setNote(id: string, text: string): Promise<void> {
  if (text.trim() === '') await del(NOTE(id));
  else await set(NOTE(id), text);
}

export async function isBookmarked(id: string): Promise<boolean> {
  return (await get<boolean>(BOOKMARK(id))) === true;
}

export async function toggleBookmark(id: string): Promise<boolean> {
  const next = !(await isBookmarked(id));
  if (next) await set(BOOKMARK(id), true);
  else await del(BOOKMARK(id));
  return next;
}

export async function listBookmarks(): Promise<string[]> {
  const all = await keys();
  return all
    .filter((k): k is string => typeof k === 'string' && k.startsWith('bookmark:'))
    .map((k) => k.slice('bookmark:'.length));
}
