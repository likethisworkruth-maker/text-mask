import type { IpadicFeatures } from 'kuromoji';
import type { UserDictionary } from './masker/types';

interface ElectronAPI {
  readonly isElectron: true;
  toggleAlwaysOnTop(flag: boolean): Promise<boolean>;
  getAlwaysOnTop(): Promise<boolean>;
  minimize(): void;
  hide(): void;
  close(): void;
  readUserDict(): Promise<unknown>;
  writeUserDict(dictionary: UserDictionary): Promise<boolean>;
  kuromojiTokenize(text: string): Promise<IpadicFeatures[]>;
  setDebugMode(flag: boolean): Promise<boolean>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export {};
