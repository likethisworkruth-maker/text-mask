import React, { useRef, useEffect, useState } from 'react';
import { copyToClipboard } from '../utils/clipboard';

interface MaskedOutputPanelProps {
  value: string;
  onChange: (val: string) => void;
  onShowToast: (message: string) => void;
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

export const MaskedOutputPanel: React.FC<MaskedOutputPanelProps> = ({
  value,
  onChange,
  onShowToast
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  // Sync scroll between textarea and backdrop div
  const handleScroll = () => {
    if (textareaRef.current && backdropRef.current) {
      backdropRef.current.scrollTop = textareaRef.current.scrollTop;
      backdropRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  };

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

  const handleCopy = async () => {
    if (!value) return;
    const success = await copyToClipboard(value);
    if (success) {
      setCopied(true);
      onShowToast('クリップボードにコピーしました！');
      setTimeout(() => setCopied(false), 2000);
    } else {
      onShowToast('コピーに失敗しました。');
    }
  };

  // Convert masked text into highlighted HTML by matching category-neutral placeholders.
  const getHighlightedHtml = (): string => {
    if (!value) return '';
    let escaped = escapeHtml(value);

    const regex = /&lt;MASK_\d{3}&gt;/g;
    
    escaped = escaped.replace(regex, (match) => {
      return `<mark>${match}</mark>`;
    });

    if (escaped.endsWith('\n')) {
      escaped += '\n';
    }

    return escaped;
  };

  return (
    <div className="text-panel-wrapper" style={{ position: 'relative' }}>
      <div className="pane-title">マスク済み出力</div>
      
      <div className="overlay-textarea-container">
        {/* Backdrop Highlight Layer */}
        <div 
          ref={backdropRef}
          className="highlight-backdrop"
          dangerouslySetInnerHTML={{ __html: getHighlightedHtml() }}
          aria-hidden="true"
        />
        
        {/* ReadOnly Textarea Layer */}
        <textarea
          ref={textareaRef}
          className="highlight-textarea"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          placeholder="マスクされたテキストがここに自動出力されます..."
          spellCheck="false"
        />

        {/* Floating Copy Button */}
        {value && (
          <button 
            className="copy-overlay-btn" 
            onClick={handleCopy}
            title="マスク済みテキストをコピー"
          >
            {copied ? (
              <>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                <span>コピー完了</span>
              </>
            ) : (
              <>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
                <span>コピー</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
};
