import React from 'react';
import type { MaskedEntity } from '../masker/types';

interface DetectionListProps {
  entities: MaskedEntity[];
  excludedWords: string[];
  onExcludeToggle: (word: string) => void;
}

export const DetectionList: React.FC<DetectionListProps> = ({
  entities,
  excludedWords,
  onExcludeToggle
}) => {
  const hasItems = entities.length > 0 || excludedWords.length > 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <div className="pane-title">置き換え単語一覧 ({entities.length + excludedWords.length})</div>
      
      {!hasItems ? (
        <div style={{ 
          fontSize: '12px', 
          color: 'var(--text-muted)', 
          textAlign: 'center', 
          padding: '16px',
          border: '1px dashed var(--glass-border)',
          borderRadius: '8px',
          background: 'transparent'
        }}>
          検出された情報はありません。
        </div>
      ) : (
        <div className="detections-container">
          {/* Excluded entities (Placed on top) */}
          {excludedWords.map((word, idx) => (
            <div className="detection-row" key={`excluded-${word}-${idx}`} style={{ opacity: 0.6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', overflow: 'hidden', flex: 1 }}>
                <span className="detect-original" title={word} style={{ textDecoration: 'line-through' }}>{word}</span>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginLeft: '8px' }}>（置き換えない）</span>
              </div>
              <button
                type="button"
                className="icon-btn"
                style={{
                  width: '28px',
                  height: '28px',
                  padding: 0,
                  border: 0,
                  borderRadius: 'var(--radius-sm)',
                  background: 'transparent',
                  color: 'var(--success)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                onClick={() => onExcludeToggle(word)}
                title="マスク対象に戻す"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
              </button>
            </div>
          ))}

          {/* Active masked entities */}
          {entities.map((entity, idx) => (
            <div className="detection-row" key={`${entity.original}-${entity.placeholder}-${idx}`}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', overflow: 'hidden', flex: 1 }}>
                <span className="detect-original" title={entity.original}>{entity.original}</span>
                <span className="detect-arrow">→</span>
                <span className="detect-placeholder">{entity.placeholder}</span>
              </div>
              <button
                type="button"
                className="icon-btn"
                style={{
                  width: '28px',
                  height: '28px',
                  padding: 0,
                  border: 0,
                  borderRadius: 'var(--radius-sm)',
                  background: 'transparent',
                  color: 'var(--text-subtle)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                onClick={() => onExcludeToggle(entity.original)}
                title="今回に限り置き換えない"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
