import type { DetectionSpan } from './types';

// Numeric mapping of sources for priority sorting (lower is higher priority)
const sourcePriority: Record<string, number> = {
  user_dict: 0,
  regex: 1,
  kuromoji: 2
};

export function mergeSpans(spans: DetectionSpan[]): DetectionSpan[] {
  if (spans.length <= 1) return spans;

  // 1. Sort spans based on:
  //    - Source Priority (user_dict > regex > kuromoji)
  //    - Match Length (longer matches prioritized)
  //    - Start Index (earlier matches prioritized)
  const sortedSpans = [...spans].sort((a, b) => {
    const priorityA = sourcePriority[a.source] ?? 99;
    const priorityB = sourcePriority[b.source] ?? 99;
    
    if (priorityA !== priorityB) {
      return priorityA - priorityB;
    }
    
    const lengthA = a.end - a.start;
    const lengthB = b.end - b.start;
    if (lengthA !== lengthB) {
      return lengthB - lengthA; // Descending order of length
    }
    
    return a.start - b.start; // Ascending order of start index
  });

  const merged: DetectionSpan[] = [];

  // Helper to check if two spans overlap
  const overlaps = (spanA: DetectionSpan, spanB: DetectionSpan): boolean => {
    return spanA.start < spanB.end && spanB.start < spanA.end;
  };

  // 2. Iterate and accept non-overlapping spans
  for (const candidate of sortedSpans) {
    let hasConflict = false;
    for (const accepted of merged) {
      if (overlaps(candidate, accepted)) {
        hasConflict = true;
        break;
      }
    }
    if (!hasConflict) {
      merged.push(candidate);
    }
  }

  // 3. Finally, sort the merged spans by start index (ascending) to facilitate back-to-front replacement
  return merged.sort((a, b) => a.start - b.start);
}
