import type { MaskLabel, MaskedEntity, DetectionSource } from './types';

export function generatePlaceholder(index: number): string {
  const paddedIndex = String(index).padStart(3, '0');
  return `<MASK_${paddedIndex}>`;
}

export class PlaceholderManager {
  // Key: original text, Value: category-neutral placeholder (e.g., "<MASK_001>")
  private mappings: Map<string, string> = new Map();
  private counter = 0;
  // List of unique masked entities
  private entities: MaskedEntity[] = [];

  /**
   * Resolves or allocates a placeholder for a given term and label category.
   */
  getOrCreatePlaceholder(original: string, label: MaskLabel, source: DetectionSource): string {
    // Normalizing text slightly to group exact matches (e.g. whitespace trim)
    const key = original;
    
    if (this.mappings.has(key)) {
      return this.mappings.get(key)!;
    }

    this.counter += 1;

    const placeholder = generatePlaceholder(this.counter);
    this.mappings.set(key, placeholder);

    this.entities.push({
      original,
      placeholder,
      label,
      source
    });

    return placeholder;
  }

  /**
   * Returns a list of all unique masked entities generated.
   */
  getEntities(): MaskedEntity[] {
    return this.entities;
  }

  /**
   * Replaces placeholders in the text back into their original words.
   */
  deMaskText(text: string): string {
    if (!text) return '';
    let result = text;
    
    // Sort entities by placeholder length descending (just in case, though placeholders are generally unique format)
    for (const entity of this.entities) {
      const escapedPlaceholder = entity.placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escapedPlaceholder, 'g');
      result = result.replace(regex, entity.original);
    }
    
    return result;
  }
}
