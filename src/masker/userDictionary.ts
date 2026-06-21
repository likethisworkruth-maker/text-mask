import type { UserDictionary, DictionaryStorage } from './types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

export function normalizeUserDictionary(value: unknown): UserDictionary {
  if (!Array.isArray(value)) return [];

  const terms = value.flatMap(item => {
    if (typeof item === 'string') return [item];

    // Migrate the previous category-based format: { label, terms[] }[].
    if (isRecord(item) && Array.isArray(item.terms)) {
      return item.terms.filter((term): term is string => typeof term === 'string');
    }

    return [];
  });

  return [...new Set(terms.map(term => term.trim()).filter(Boolean))];
}

class LocalStorageDictionaryStorage implements DictionaryStorage {
  async load(): Promise<UserDictionary> {
    try {
      const data = localStorage.getItem('text_mask_user_dict');
      if (data) {
        const dictionary = normalizeUserDictionary(JSON.parse(data));
        localStorage.setItem('text_mask_user_dict', JSON.stringify(dictionary));
        return dictionary;
      }
    } catch (err) {
      console.error('Failed to load user dictionary from localStorage', err);
    }
    return [];
  }

  async save(dict: UserDictionary): Promise<boolean> {
    try {
      localStorage.setItem('text_mask_user_dict', JSON.stringify(dict));
      return true;
    } catch (err) {
      console.error('Failed to save user dictionary to localStorage', err);
      return false;
    }
  }
}

class ElectronDictionaryStorage implements DictionaryStorage {
  async load(): Promise<UserDictionary> {
    try {
      const api = window.electronAPI;
      if (api) {
        const dictionary = normalizeUserDictionary(await api.readUserDict());
        await api.writeUserDict(dictionary);
        return dictionary;
      }
    } catch (err) {
      console.error('Failed to load user dictionary via Electron IPC', err);
    }
    return [];
  }

  async save(dict: UserDictionary): Promise<boolean> {
    try {
      const api = window.electronAPI;
      if (api) {
        return await api.writeUserDict(dict);
      }
    } catch (err) {
      console.error('Failed to save user dictionary via Electron IPC', err);
    }
    return false;
  }
}

// Instantiate storage based on runtime environment
export const userDictionaryStorage: DictionaryStorage =
  window.electronAPI?.isElectron
    ? new ElectronDictionaryStorage()
    : new LocalStorageDictionaryStorage();
