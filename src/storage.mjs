import { change, seed } from './workflow.mjs';

const recordsKey = 'nada-karya-records-v1';
const sessionKey = 'nada-karya-demo';
const languageKey = 'nada-karya-language';
const draftKey = (record) => `nada-note:${record.id}:${record.history.at(-1).at}`;

export const hasSession = () => sessionStorage.getItem(sessionKey) === '1';
export const clearSession = () => sessionStorage.removeItem(sessionKey);
export const readLanguage = () => localStorage.getItem(languageKey) === 'en' ? 'en' : 'kn';
export const writeLanguage = (language) => localStorage.setItem(languageKey, language);
export const readDraft = (record) => localStorage.getItem(draftKey(record)) ?? '';
export const writeDraft = (record, note) => localStorage.setItem(draftKey(record), note);

export function readRecords() {
  const raw = localStorage.getItem(recordsKey);
  return raw ? JSON.parse(raw) : seed();
}

export function startSession() {
  const records = readRecords();
  if (!localStorage.getItem(recordsKey)) localStorage.setItem(recordsKey, JSON.stringify(records));
  sessionStorage.setItem(sessionKey, '1');
  return records;
}

export async function saveAction(record, request) {
  const apply = () => {
    const latest = readRecords();
    const current = latest.find((entry) => entry.id === record.id);
    if (!current || JSON.stringify(current.history) !== JSON.stringify(record.history)) {
      return { records: latest, stale: true };
    }

    const updated = change(current, request);
    const records = latest.map((entry) => entry.id === record.id ? updated : entry);
    localStorage.setItem(recordsKey, JSON.stringify(records));
    localStorage.removeItem(draftKey(record));
    return { records, stale: false };
  };
  return navigator.locks ? navigator.locks.request(recordsKey, apply) : apply();
}
