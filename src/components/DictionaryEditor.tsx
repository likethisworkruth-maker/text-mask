import React, { useState } from 'react';
import { normalizeUserDictionary } from '../masker/userDictionary';
import type { UserDictionary } from '../masker/types';

interface DictionaryEditorProps {
  dictionary: UserDictionary;
  onUpdate: (newDict: UserDictionary) => void;
  onShowToast: (message: string) => void;
}

export const DictionaryEditor: React.FC<DictionaryEditorProps> = ({
  dictionary,
  onUpdate,
  onShowToast
}) => {
  const [newTerm, setNewTerm] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  
  const visibleTerms = [...dictionary]
    .filter(term => term.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((left, right) => left.localeCompare(right, 'ja'));

  const handleAddTerm = (event: React.FormEvent) => {
    event.preventDefault();
    const term = newTerm.trim();
    if (!term) return;

    if (dictionary.includes(term)) {
      onShowToast('この単語はすでに登録されています。');
      return;
    }

    onUpdate([...dictionary, term]);
    setNewTerm('');
    onShowToast(`「${term}」を追加しました。`);
  };

  const handleRemoveTerm = (term: string) => {
    onUpdate(dictionary.filter(item => item !== term));
    onShowToast(`「${term}」を削除しました。`);
  };

  const handleExport = () => {
    try {
      const csvContent = dictionary.map(term => `"${term.replace(/"/g, '""')}"`).join('\n');
      const data = encodeURIComponent(csvContent);
      const downloadAnchor = document.createElement('a');
      downloadAnchor.href = `data:text/csv;charset=utf-8,\uFEFF${data}`;
      downloadAnchor.download = 'text_mask_user_dict.csv';
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      onShowToast('ユーザー辞書をCSVファイルで書き出しました。');
    } catch {
      onShowToast('書き出しに失敗しました。');
    }
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = loadEvent => {
      try {
        const text = loadEvent.target?.result as string;
        if (!text) {
          throw new Error('Empty file');
        }

        const importedTerms: string[] = [];
        const lines = text.split(/\r?\n/);

        for (const line of lines) {
          if (!line.trim()) continue;

          const matches = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || [line];

          for (const match of matches) {
            let term = match.trim();
            if (term.startsWith('"') && term.endsWith('"')) {
              term = term.slice(1, -1).replace(/""/g, '"');
            }
            term = term.trim();

            const lowerTerm = term.toLowerCase();
            if (lowerTerm === 'word' || lowerTerm === 'term' || lowerTerm === '単語' || lowerTerm === 'text') {
              continue;
            }

            if (term.length > 0) {
              importedTerms.push(term);
            }
          }
        }

        if (importedTerms.length === 0) {
          throw new Error('No valid terms found');
        }

        const importedTermsList = normalizeUserDictionary(importedTerms);
        onUpdate([...new Set([...dictionary, ...importedTermsList])]);
        onShowToast(`ユーザー辞書から ${importedTermsList.length} 件の単語を読み込みました。`);
      } catch (err) {
        console.error('Import failed:', err);
        onShowToast('読み込みに失敗しました。CSVファイルの形式を確認してください。');
      }
    };
    reader.readAsText(file, 'UTF-8');
    event.target.value = '';
  };

  return (
    <div className="editor-container dictionary-editor">
      <form onSubmit={handleAddTerm} className="editor-section dictionary-add-section">
        <div className="dictionary-add-heading">
          <div>
            <div className="section-header">単語を追加</div>
            <p className="dictionary-helper-text">マスク対象にしたい単語を登録します。</p>
          </div>
        </div>

        <div className="dictionary-add-controls">
          <input
            type="text"
            className="input-field dictionary-term-input"
            value={newTerm}
            onChange={event => setNewTerm(event.target.value)}
            placeholder="例：株式会社サンプル、山田太郎"
            autoComplete="off"
          />
          <button
            type="submit"
            className="btn-primary dictionary-add-button"
            disabled={!newTerm.trim()}
          >
            追加
          </button>
        </div>
      </form>

      <section className="editor-section dictionary-list-section">
        <div className="dictionary-list-header">
          <div className="dictionary-list-title">
            <span>置き換え単語一覧</span>
            <span className="dictionary-count">{dictionary.length}</span>
            <input
              type="text"
              className="input-field dictionary-search-input"
              value={searchQuery}
              onChange={event => setSearchQuery(event.target.value)}
              placeholder="検索..."
              autoComplete="off"
              style={{
                marginLeft: '12px',
                padding: '4px 10px',
                fontSize: '13.5px',
                width: '130px',
                height: '30px',
                borderRadius: '6px',
                border: '1px solid var(--border)',
                background: 'var(--bg-input)',
                color: 'var(--text-main)',
                outline: 'none'
              }}
            />
          </div>

          <div className="dictionary-file-actions">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImport}
              accept=".csv,text/csv"
              hidden
            />
            <button
              type="button"
              className="dictionary-file-button"
              onClick={() => fileInputRef.current?.click()}
              title="CSVファイルから読み込む"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3v12" />
                <path d="m7 10 5 5 5-5" />
                <path d="M5 21h14" />
              </svg>
              読み込む
            </button>
            <button
              type="button"
              className="dictionary-file-button"
              onClick={handleExport}
              title="CSVファイルへ書き出す"
              disabled={dictionary.length === 0}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 15V3" />
                <path d="m7 8 5-5 5 5" />
                <path d="M5 21h14" />
              </svg>
              書き出す
            </button>
          </div>
        </div>

        <div className="dictionary-list-content">
          {visibleTerms.length === 0 ? (
            <div className="dictionary-empty-state">
              <span>登録されている単語はありません。</span>
              <span>上の入力欄から追加できます。</span>
            </div>
          ) : (
            <div className="dictionary-rows">
              {visibleTerms.map(term => (
                <div className="dictionary-row" key={term}>
                  <span className="dictionary-row-term">{term}</span>
                  <button
                    type="button"
                    className="dictionary-row-delete"
                    onClick={() => handleRemoveTerm(term)}
                    aria-label={`${term}を削除`}
                    title="削除"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                      <path d="M6 6l12 12M18 6 6 18" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
