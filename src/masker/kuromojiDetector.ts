import type { DetectionSpan, MaskLabel } from './types';
import * as kuromoji from 'kuromoji/build/kuromoji';
import type { IpadicFeatures, Tokenizer } from 'kuromoji';

let browserTokenizer: Tokenizer<IpadicFeatures> | null = null;
let initPromise: Promise<Tokenizer<IpadicFeatures>> | null = null;

// Helper to determine the dictionary directory path
const getBrowserDictPath = (): string => {
  // Use CDN automatically in development mode, or if VITE_USE_CDN env is true
  if (import.meta.env.DEV || import.meta.env.VITE_USE_CDN === 'true') {
    console.warn('Loading Kuromoji dictionary from public CDN.');
    return 'https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/dict/';
  }
  const baseUrl = import.meta.env.BASE_URL || '/';
  return `${baseUrl.endsWith('/') ? baseUrl : baseUrl + '/'}dict/`;
};

// Check if Kuromoji is initialized or currently loading
export function isKuromojiReady(): boolean {
  if (window.electronAPI) {
    return true; // Electron loads main process side, consider ready
  }
  return browserTokenizer !== null;
}

// Initialize the tokenizer (only runs in browser mode)
export function initKuromoji(): Promise<Tokenizer<IpadicFeatures> | null> {
  if (window.electronAPI) {
    // In Electron, we execute this in the main process, so no initialization needed in renderer
    return Promise.resolve(null);
  }

  if (browserTokenizer) return Promise.resolve(browserTokenizer);
  if (initPromise) return initPromise;

  initPromise = new Promise((resolve, reject) => {
    const dicPath = getBrowserDictPath();
    console.log('Initializing Kuromoji in browser with dicPath:', dicPath);
    
    kuromoji.builder({ dicPath }).build((err, tokenizer) => {
      if (err) {
        console.error('Failed to load Kuromoji dictionary in browser:', err);
        initPromise = null;
        reject(err);
      } else {
        console.log('Successfully initialized Kuromoji tokenizer');
        browserTokenizer = tokenizer;
        resolve(tokenizer);
      }
    });
  });

  return initPromise;
}

export async function detectByKuromoji(text: string): Promise<DetectionSpan[]> {
  const spans: DetectionSpan[] = [];
  if (!text) return spans;

  const api = window.electronAPI;
  let tokens: IpadicFeatures[] = [];

  if (api) {
    // Run tokenization via Electron IPC to bypass file:// scheme CORS fetch errors
    try {
      tokens = await api.kuromojiTokenize(text);
    } catch (err) {
      console.error('Failed to tokenize via Electron IPC:', err);
      return [];
    }
  } else {
    // Run tokenization in Browser
    if (!browserTokenizer) {
      try {
        await initKuromoji();
      } catch (e) {
        console.error('Kuromoji is not initialized yet:', e);
        return [];
      }
    }
    if (browserTokenizer) {
      tokens = browserTokenizer.tokenize(text);
    }
  }

  if (!tokens || tokens.length === 0) return spans;

  // Scan tokens and extract proper nouns
  for (const token of tokens) {
    // pos: 品詞 (Part of speech)
    // pos_detail_1: 品詞細分類1 (Proper noun marker)
    // pos_detail_2: 品詞細分類2 (Subcategory: Person, Organization, Location, etc.)
    if (token.pos === '名詞' && token.pos_detail_1 === '固有名詞') {
      let label: MaskLabel = 'PROPER_NOUN';
      
      if (token.pos_detail_2 === '人名') {
        label = 'PERSON';
      } else if (token.pos_detail_2 === '組織') {
        label = 'ORG';
      } else if (token.pos_detail_2 === '地域') {
        label = 'LOC';
      }

      // word_position is 1-indexed in the source string
      const start = token.word_position - 1;
      const surface = token.surface_form;
      
      // Filter out single character locations or nouns that might lead to excessive false positives
      if (surface.length <= 1 && (label === 'PROPER_NOUN' || label === 'LOC')) {
        continue;
      }

      spans.push({
        start,
        end: start + surface.length,
        text: surface,
        label,
        source: 'kuromoji'
      });
    }
  }

  return spans;
}
