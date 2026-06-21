import type { DetectionSpan, UserDictionary } from './types';

// Helper to escape special characters for regex matching
function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function detectByUserDictionary(text: string, dictionary: UserDictionary): DetectionSpan[] {
  const spans: DetectionSpan[] = [];
  
  if (!text || !dictionary || dictionary.length === 0) {
    return spans;
  }

  for (const term of dictionary) {
    if (!term.trim()) continue;

    const escapedTerm = escapeRegExp(term);
    const regex = new RegExp(escapedTerm, 'g');
    let match;

    while ((match = regex.exec(text)) !== null) {
      if (match.index === regex.lastIndex) {
        regex.lastIndex++;
      }

      spans.push({
        start: match.index,
        end: match.index + term.length,
        text: match[0],
        label: 'UNKNOWN',
        source: 'user_dict'
      });
    }
  }

  return spans;
}
