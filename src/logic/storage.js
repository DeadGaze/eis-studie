// Crash protection in localStorage (SPEC §7). The storage object is passed
// in (localStorage in the browser, a fake in tests).
import { isScoredRow } from './records.js';

export const STORAGE_PREFIX = 'minimap-studie:';

export function storageKey(id, startedAt) {
  return `${STORAGE_PREFIX}P${id}:${startedAt}`;
}

/** Save the whole session. Returns false instead of throwing (quota, private mode). */
export function saveSession(storage, session) {
  try {
    storage.setItem(storageKey(session.id, session.startedAt), JSON.stringify(session));
    return true;
  } catch {
    return false;
  }
}

/** Delete exactly the key of one session. Returns false instead of throwing. */
export function deleteSession(storage, session) {
  try {
    storage.removeItem(storageKey(session.id, session.startedAt));
    return true;
  } catch {
    return false;
  }
}

/** All stored sessions of one participant ID, oldest first. Broken entries are skipped. */
export function listSessions(storage, id) {
  const prefix = `${STORAGE_PREFIX}P${id}:`;
  const sessions = [];
  try {
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (!key || !key.startsWith(prefix)) continue;
      try {
        const s = JSON.parse(storage.getItem(key));
        if (s && s.id === id) sessions.push(s);
      } catch {
        // ignore unreadable entries
      }
    }
  } catch {
    return [];
  }
  return sessions.sort((a, b) => String(a.startedAt).localeCompare(String(b.startedAt)));
}

/** Stored sessions of this ID that did not finish, excluding the current one. */
export function findUnfinished(storage, id, currentStartedAt = null) {
  return listSessions(storage, id)
    .filter((s) => s.status !== 'abgeschlossen' && s.startedAt !== currentStartedAt);
}

/**
 * Restart keys for P<id>_fragebogen.csv (SPEC §2, §7). Counted are aborted
 * sessions of this ID (laufend or abgebrochen_*) with at least one scored
 * clip (hasScoredTrial), not counting the current one.
 * @param {number} unfinishedCount  findUnfinished(...).filter(hasScoredTrial).length at start
 * @param {boolean} confirmed       "Trotzdem neu starten" was clicked
 */
export function restartInfo(unfinishedCount, confirmed) {
  const n = Number.isInteger(unfinishedCount) && unfinishedCount > 0 ? unfinishedCount : 0;
  return { neustart: n > 0 && confirmed ? 'ja' : 'nein', vorherige_sitzungen: n };
}

/**
 * Whether an aborted session counts as a restart reason (SPEC §5): at least
 * one scored clip (trial row that isScoredRow accepts). A loading error before the
 * first scored clip does not.
 */
export function hasScoredTrial(session) {
  return (session?.trials ?? []).some(isScoredRow);
}
