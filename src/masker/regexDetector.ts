import type { DetectionSpan } from './types';
import { regexRules } from './regexRules';

export function detectByRegex(text: string): DetectionSpan[] {
  const spans: DetectionSpan[] = [];
  
  if (!text) return spans;

  for (const rule of regexRules) {
    // Reset RegExp index to ensure clean start
    rule.pattern.lastIndex = 0;
    
    let match;
    while ((match = rule.pattern.exec(text)) !== null) {
      // Avoid infinite loops for zero-width matches
      if (match.index === rule.pattern.lastIndex) {
        rule.pattern.lastIndex++;
      }

      spans.push({
        start: match.index,
        end: match.index + match[0].length,
        text: match[0],
        label: rule.label,
        source: 'regex'
      });
    }
  }

  return spans;
}
