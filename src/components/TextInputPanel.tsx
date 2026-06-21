import React, { useRef, useEffect } from 'react';
import type { DetectionSpan } from '../masker/types';

interface TextInputPanelProps {
  value: string;
  onChange: (val: string) => void;
  spans: DetectionSpan[];
  onBlur?: () => void;
  placeholder?: string;
}

// Utility to escape unsafe HTML characters safely
function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export const TextInputPanel: React.FC<TextInputPanelProps> = ({
  value,
  onChange,
  spans,
  onBlur,
  placeholder = "ここに日本語テキストを貼り付けてください..."
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);

  // Sync scroll between textarea and backdrop div
  const handleScroll = () => {
    if (textareaRef.current && backdropRef.current) {
      backdropRef.current.scrollTop = textareaRef.current.scrollTop;
      backdropRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  };

  // Re-sync scroll on component update or size change
  useEffect(() => {
    handleScroll();
  });

  // Auto-resize textarea height to fit content
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.max(textarea.scrollHeight, 120)}px`;
    }
  }, [value]);

  // Convert raw text and spans into safely escaped highlighted HTML
  const getHighlightedHtml = (): string => {
    if (!value) return '';
    if (!spans || spans.length === 0) {
      let escaped = escapeHtml(value);
      // Heights sync: trailing newline requires an extra newline in backdrop
      if (escaped.endsWith('\n')) {
        escaped += '\n';
      }
      return escaped;
    }

    let html = '';
    let lastIndex = 0;

    // Spans are assumed to be merged and sorted by start index ascending
    for (const span of spans) {
      // Add unhighlighted text before the span
      if (span.start > lastIndex) {
        html += escapeHtml(value.substring(lastIndex, span.start));
      }
      
      // Add highlighted span text wrapped in <mark>
      const spanText = value.substring(span.start, span.end);
      html += `<mark>${escapeHtml(spanText)}</mark>`;
      
      lastIndex = span.end;
    }

    // Add remaining unhighlighted text
    if (lastIndex < value.length) {
      html += escapeHtml(value.substring(lastIndex));
    }

    // Height sync check for trailing newline
    if (html.endsWith('\n')) {
      html += '\n';
    }

    return html;
  };

  return (
    <div className="text-panel-wrapper">
      <div className="pane-title">入力テキスト (日本語)</div>
      <div className="overlay-textarea-container">
        {/* Backdrop Highlight Layer (Hidden text, visible background marks) */}
        <div 
          ref={backdropRef}
          className="highlight-backdrop"
          dangerouslySetInnerHTML={{ __html: getHighlightedHtml() }}
          aria-hidden="true"
        />
        
        {/* Transparent Textarea Layer (User interacts here) */}
        <textarea
          ref={textareaRef}
          className="highlight-textarea"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          onBlur={onBlur}
          placeholder={placeholder}
          spellCheck="false"
        />
      </div>
    </div>
  );
};
