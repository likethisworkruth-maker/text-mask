import type { MaskResult, UserDictionary } from './types';
import { detectByRegex } from './regexDetector';
import { detectByUserDictionary } from './dictionaryDetector';
import { detectByKuromoji } from './kuromojiDetector';
import { mergeSpans } from './mergeSpans';
import { PlaceholderManager } from './placeholders';

export type MaskOptions = {
  userDictionary: UserDictionary;
  excludedWords?: string[];
};

export async function maskText(
  text: string,
  options: MaskOptions,
  manager: PlaceholderManager
): Promise<MaskResult> {
  if (!text) {
    return {
      maskedText: '',
      entities: [],
      spans: []
    };
  }

  // 1. Run Regex detection
  const regexSpans = detectByRegex(text);

  // 2. Run User Dictionary detection
  const dictSpans = detectByUserDictionary(text, options.userDictionary);

  // 3. Run Kuromoji morphological analysis detection (always enabled)
  const kuromojiSpans = await detectByKuromoji(text);

  // 4. Merge overlapping spans
  // Collect all spans
  let allSpans = [...regexSpans, ...dictSpans, ...kuromojiSpans];

  if (options.excludedWords && options.excludedWords.length > 0) {
    const excludedSet = new Set(options.excludedWords.map(w => w.trim()));
    allSpans = allSpans.filter(span => !excludedSet.has(span.text.trim()));
  }

  const mergedSpans = mergeSpans(allSpans);
  const replacements = mergedSpans.map(span => ({
    span,
    placeholder: manager.getOrCreatePlaceholder(span.text, span.label, span.source)
  }));

  let maskedText = text;

  // Process in reverse order of start index to keep indices correct
  for (let i = replacements.length - 1; i >= 0; i--) {
    const { span, placeholder } = replacements[i];
    
    maskedText = 
      maskedText.substring(0, span.start) + 
      placeholder + 
      maskedText.substring(span.end);
  }

  // Filter only entities that are actually replaced in this run
  const activeOriginals = new Set(replacements.map(r => r.span.text));
  const entities = manager.getEntities().filter(e => activeOriginals.has(e.original));

  return {
    maskedText,
    entities,
    spans: mergedSpans
  };
}
