import { useState, useEffect, useCallback, useRef } from 'react';
import { Header } from './components/Header';
import { TextInputPanel } from './components/TextInputPanel';
import { MaskedOutputPanel } from './components/MaskedOutputPanel';
import { DetectionList } from './components/DetectionList';
import { DictionaryEditor } from './components/DictionaryEditor';
import { maskText } from './masker/maskText';
import type { UserDictionary, MaskResult, MaskedEntity } from './masker/types';
import { userDictionaryStorage } from './masker/userDictionary';
import { initKuromoji, isKuromojiReady } from './masker/kuromojiDetector';
import { PlaceholderManager } from './masker/placeholders';

type ActiveTab = 'masker' | 'settings';
type SettingsSubTab = 'menu' | 'app' | 'dictionary' | 'about';

const createEmptyMaskResult = (): MaskResult => ({
  maskedText: '',
  entities: [],
  spans: []
});

const parseUrlToState = (): { activeTab: ActiveTab; subTab: SettingsSubTab } => {
  if (window.location.protocol === 'file:') {
    return { activeTab: 'masker', subTab: 'menu' };
  }
  const relativePath = window.location.pathname.replace(/^\/text-mask/, '');

  if (relativePath === '/settings/app') {
    return { activeTab: 'settings', subTab: 'app' };
  }
  if (relativePath === '/settings/dictionary') {
    return { activeTab: 'settings', subTab: 'dictionary' };
  }
  if (relativePath === '/settings/about') {
    return { activeTab: 'settings', subTab: 'about' };
  }
  if (relativePath.startsWith('/settings')) {
    return { activeTab: 'settings', subTab: 'dictionary' };
  }
  return { activeTab: 'masker', subTab: 'menu' };
};

const getInitialTheme = (): 'light' | 'dark' =>
  localStorage.getItem('text_mask_theme') === 'dark' ? 'dark' : 'light';

const SAFETY_NOTICE_STORAGE_KEY = 'text_mask_safety_notice_acknowledged_v1';

const shouldShowSafetyNotice = (): boolean =>
  localStorage.getItem(SAFETY_NOTICE_STORAGE_KEY) !== 'true';

export default function App() {

  const electronAPI = window.electronAPI;
  const isElectron = electronAPI?.isElectron === true;

  const initialState = parseUrlToState();
  const [activeTab, setActiveTab] = useState<ActiveTab>(initialState.activeTab);
  const [settingsSubTab, setSettingsSubTab] = useState<SettingsSubTab>(initialState.subTab);
  
  // Theme State
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [showSafetyNotice, setShowSafetyNotice] = useState(shouldShowSafetyNotice);
  
  // Debug Mode State (Electron only)
  const [debugMode, setDebugMode] = useState<boolean>(() => {
    return localStorage.getItem('text_mask_debug_mode') === 'true';
  });
  
  // Input/Output Text States
  const [inputText, setInputText] = useState('');
  const [maskResult, setMaskResult] = useState<MaskResult>(createEmptyMaskResult);
  
  // Session-persistent PlaceholderManager
  const managerRef = useRef(new PlaceholderManager());
  
  // User Dictionary State
  const [userDictionary, setUserDictionary] = useState<UserDictionary>([]);
  // Quick Add Input State
  const [quickAddTerm, setQuickAddTerm] = useState('');
  // Excluded Words State (Temporary exclusion for current input)
  const [excludedWords, setExcludedWords] = useState<string[]>([]);
  
  const [isMasking, setIsMasking] = useState(false);
  
  // Screen width monitoring for responsive settings layout
  const [isLargeScreen, setIsLargeScreen] = useState(window.innerWidth > 768);
  const visibleSettingsSubTab = isLargeScreen && settingsSubTab === 'menu'
    ? 'dictionary'
    : settingsSubTab;

  useEffect(() => {
    const handleResize = () => {
      setIsLargeScreen(window.innerWidth > 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // 状態遷移とURL更新を同期する関数
  const navigateTo = useCallback((tab: ActiveTab, subTab?: SettingsSubTab) => {
    setActiveTab(tab);
    
    let targetSub = subTab;
    if (tab === 'settings' && !targetSub) {
      targetSub = 'dictionary';
    }
    
    if (targetSub) {
      setSettingsSubTab(targetSub);
    }

    if (window.location.protocol !== 'file:') {
      let targetPath = '/';
      if (tab === 'settings') {
        const actualSub = targetSub || 'menu';
        if (actualSub === 'app') targetPath = '/settings/app';
        else if (actualSub === 'dictionary') targetPath = '/settings/dictionary';
        else if (actualSub === 'about') targetPath = '/settings/about';
        else targetPath = '/settings';
      }
      
      const basePath = window.location.pathname.startsWith('/text-mask') ? '/text-mask' : '';
      window.history.pushState({}, '', basePath + targetPath);
    }
  }, []);

  // ブラウザの戻る・進むボタンの同期
  useEffect(() => {
    const handlePopState = () => {
      const state = parseUrlToState();
      setActiveTab(state.activeTab);
      setSettingsSubTab(state.subTab);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Toast Alert State
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Helper to show brief toast notifications
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    const timer = setTimeout(() => {
      setToastMessage(null);
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (theme === 'light') {
      document.documentElement.classList.add('light-theme');
    } else {
      document.documentElement.classList.remove('light-theme');
    }
    localStorage.setItem('text_mask_theme', theme);
  }, [theme]);

  useEffect(() => {
    if (window.electronAPI) {
      void window.electronAPI.setDebugMode(debugMode);
    }
    localStorage.setItem('text_mask_debug_mode', String(debugMode));
  }, [debugMode]);

  // 1. Initial Load: Read dictionary and trigger kuromoji loading
  useEffect(() => {
    let cancelled = false;

    // Add is-electron class to body if running in Electron
    if (window.electronAPI) {
      document.body.classList.add('is-electron');
    }

    // Load User Dictionary
    userDictionaryStorage.load().then((dict) => {
      if (!cancelled) setUserDictionary(dict);
    });

    // Preload Kuromoji. Automatic Japanese detection is always enabled.
    if (!isKuromojiReady()) {
      initKuromoji()
        .then(() => {
          if (cancelled) return;
          showToast('辞書データのロード完了');
        })
        .catch((err) => {
          console.error('Failed to load Kuromoji dict:', err);
          if (cancelled) return;
          showToast('辞書のロードに失敗しました。オフラインの可能性があります。');
        });
    }

    return () => {
      cancelled = true;
    };
  }, [showToast]);

  // 1.5. Auto registration function for detected entities
  const autoRegisterEntities = useCallback(
    async (entities: MaskedEntity[], currentDict: UserDictionary, excluded: string[]) => {
      const allowedLabels = new Set([
        'PERSON',
        'ORG',
        'LOC',
        'FAC',
        'PROJECT',
        'PRODUCT',
        'PROPER_NOUN',
        'ID',
        'UNKNOWN',
      ]);
      const excludedSet = new Set(excluded.map(w => w.trim()));

      const wordsToAdd = Array.from(
        new Set(
          entities
            .filter((entity) => {
              const original = entity.original.trim();
              if (original.length <= 1) return false;
              if (!allowedLabels.has(entity.label)) return false;
              if (currentDict.includes(original)) return false;
              if (excludedSet.has(original)) return false;
              return true;
            })
            .map((entity) => entity.original.trim())
        )
      );

      if (wordsToAdd.length === 0) {
        return;
      }

      const newDict = [...currentDict, ...wordsToAdd];
      setUserDictionary(newDict);
      await userDictionaryStorage.save(newDict);

      showToast(`新しく見つかった単語「${wordsToAdd.join(', ')}」を登録済みの単語に追加しました`);
    },
    [showToast]
  );

  // 2. Masking execution function
  const triggerMasking = useCallback(
    async (text: string, dict: UserDictionary, options?: { autoRegister?: boolean; excludedWords?: string[] }) => {
      if (!text.trim()) {
        setMaskResult(createEmptyMaskResult());
        return;
      }
      setIsMasking(true);
      try {
        const activeExcluded = options?.excludedWords ?? excludedWords;
        const result = await maskText(text, {
          userDictionary: dict,
          excludedWords: activeExcluded
        }, managerRef.current);
        setMaskResult(result);

        const autoRegister = options?.autoRegister ?? false;
        if (autoRegister && result.entities.length > 0) {
          await autoRegisterEntities(result.entities, dict, activeExcluded);
        }
      } catch (err) {
        console.error('Masking failed:', err);
      } finally {
        setIsMasking(false);
      }
    },
    [autoRegisterEntities, excludedWords]
  );

  const remaskIfNeeded = useCallback((dict: UserDictionary) => {
    if (inputText.trim() && maskResult.maskedText) {
      void triggerMasking(inputText, dict, { autoRegister: false });
    }
  }, [inputText, maskResult.maskedText, triggerMasking]);

  // Quick Add Word Handler
  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const term = quickAddTerm.trim();
    if (!term) return;

    if (userDictionary.includes(term)) {
      showToast(`「${term}」は既に登録されています`);
      return;
    }

    const newDict = [...userDictionary, term];
    setUserDictionary(newDict);
    await userDictionaryStorage.save(newDict);
    setQuickAddTerm('');
    showToast(`「${term}」を登録済みの単語に追加しました`);

    remaskIfNeeded(newDict);
  };

  // Save dictionary changes and refresh an existing result with the new dictionary.
  const handleUpdateDictionary = async (newDict: UserDictionary) => {
    setUserDictionary(newDict);
    if (inputText.trim() && maskResult.maskedText) {
      void triggerMasking(inputText, newDict, { autoRegister: false });
    }
    await userDictionaryStorage.save(newDict);
  };

  // Execute Masking on Blur or Force Button Click
  const handleMask = () => {
    void triggerMasking(inputText, userDictionary, { autoRegister: true });
  };

  const handleInputChange = (value: string) => {
    setInputText(value);
    if (!value.trim()) {
      setMaskResult(createEmptyMaskResult());
      setExcludedWords([]);
    }
  };

  // Demasking (Restore) function: from Bottom Output to Top Input
  const handleDeMask = () => {
    const outputText = maskResult.maskedText;
    if (!outputText.trim()) {
      return;
    }
    
    // Reverse replacement using the session placeholder manager
    const restoredText = managerRef.current.deMaskText(outputText);
    setInputText(restoredText);
    showToast('プレースホルダーを元の文字列に復元しました！');
    
    // Automatically re-trigger masking to calculate spans for highlighting on top panel
    void triggerMasking(restoredText, userDictionary, { autoRegister: true });
  };

  // Toggle temporary exclusion of a word for the current text
  const handleExcludeToggle = useCallback((word: string) => {
    const trimmed = word.trim();
    let newExcluded: string[];
    if (excludedWords.includes(trimmed)) {
      newExcluded = excludedWords.filter(w => w !== trimmed);
    } else {
      newExcluded = [...excludedWords, trimmed];
    }
    setExcludedWords(newExcluded);

    void triggerMasking(inputText, userDictionary, {
      autoRegister: false,
      excludedWords: newExcluded
    });
  }, [excludedWords, inputText, userDictionary, triggerMasking]);

  const handleAlwaysOnTopChange = (active: boolean) => {
    console.log('AlwaysOnTop changed to:', active);
  };

  // Callback to handle user editing the masked output area
  const handleOutputChange = (val: string) => {
    setMaskResult(prev => ({
      ...prev,
      maskedText: val
    }));
  };

  const handleAcknowledgeSafetyNotice = () => {
    localStorage.setItem(SAFETY_NOTICE_STORAGE_KEY, 'true');
    setShowSafetyNotice(false);
  };

  // Helper rendering functions for settings panels (to avoid duplicate JSX)
  const renderAppSettings = () => (
    <div className="editor-section">
      {/* Theme Selector */}
      <div className="settings-option-row">
        <div>
          <div style={{ fontWeight: 600 }}>テーマ</div>
          <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
            配色テーマをダークまたはライトに変更します。
          </div>
        </div>
        <select 
          className="select-field"
          value={theme}
          onChange={(e) => setTheme(e.target.value as 'dark' | 'light')}
        >
          <option value="dark">ダーク (黒背景)</option>
          <option value="light">ライト (白背景)</option>
        </select>
      </div>

      {/* Debug Mode Selector (Electron only) */}
      {isElectron && (
        <div className="settings-option-row" style={{ marginTop: '16px', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
          <div>
            <div style={{ fontWeight: 600 }}>デバッグモード</div>
          </div>
          <select 
            className="select-field"
            value={debugMode ? 'on' : 'off'}
            onChange={(e) => setDebugMode(e.target.value === 'on')}
          >
            <option value="off">無効</option>
            <option value="on">有効</option>
          </select>
        </div>
      )}

    </div>
  );

  const renderDictionaryEditor = () => (
    <DictionaryEditor 
      dictionary={userDictionary}
      onUpdate={handleUpdateDictionary}
      onShowToast={showToast}
    />
  );

  const renderAboutNotice = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '15px' }}>
      {/* Terms of Service Section */}
      <div className="editor-section">
        <div className="section-header" style={{ fontSize: '17px', fontWeight: 'bold' }}>利用規約・免責事項</div>
        <div style={{ fontSize: '15px', color: 'var(--text-main)', lineHeight: '1.6', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div>
            <strong>1. 本ツールの目的</strong><br />
            本ソフトウェアは、AIなどの外部サービスへ送信する前に、個人情報や特定の固有名詞を置換・マスクし、プライバシーと機密情報を保護するための支援ツールです。
          </div>
          <div>
            <strong>2. 免責事項</strong><br />
            マスキング結果の完全性・正確性を保証するものではありません。マスキングおよび復元結果が意図通りになっているか、送信前に必ずユーザーご自身が目で見て確認を行ってください。本ソフトウェアの使用に関連して生じた損害について、開発者及び配布元は一切の責任を負いません。
          </div>
          <div>
            <strong>3. データの取り扱い（プライバシー保証）</strong><br />
            入力したテキストや登録されたユーザー辞書データはすべてお使いのブラウザ内（ローカル環境）でのみ処理・保存され、外部のサーバーへ送信されることはありません。また、本ツールでは広告・アクセス解析・外部APIは一切使用しておらず、完全にオフライン/ローカル完結で動作します。
          </div>
        </div>
      </div>
      
      {/* Licenses List Section */}
      <div className="editor-section">
        <div className="section-header" style={{ fontSize: '17px', fontWeight: 'bold' }}>サードパーティ・ライセンス</div>
        <div style={{ fontSize: '15px', color: 'var(--text-muted)', lineHeight: '1.5', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ fontSize: '13.5px', marginBottom: '4px' }}>
            日本語の自動検出処理のために、以下のOSSおよび辞書データを使用しています。
          </div>

          {/* kuromoji.js */}
          <details style={{ background: 'var(--bg-input)', border: '1px solid var(--glass-border)', borderRadius: '6px', padding: '8px 12px' }}>
            <summary style={{ fontWeight: 600, color: 'var(--text-main)', cursor: 'pointer', outline: 'none', userSelect: 'none', fontSize: '14.5px' }}>
              kuromoji.js (Apache-2.0)
            </summary>
            <div style={{ fontSize: '12.5px', marginTop: '6px', whiteSpace: 'pre-wrap', fontFamily: 'monospace', maxHeight: '120px', overflowY: 'auto', borderTop: '1px solid var(--glass-border)', paddingTop: '6px', color: 'var(--text-muted)' }}>
              Copyright 2014 Takuya Asano (atilika.com). All rights reserved.

              Licensed under the Apache License, Version 2.0 (the "License");
              you may not use this file except in compliance with the License.
              You may obtain a copy of the License at

                  http://www.apache.org/licenses/LICENSE-2.0

              Unless required by applicable law or agreed to in writing, software
              distributed under the License is distributed on an "AS IS" BASIS,
              WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
              See the License for the specific language governing permissions and
              limitations under the License.
            </div>
          </details>

          {/* IPADIC */}
          <details style={{ background: 'var(--bg-input)', border: '1px solid var(--glass-border)', borderRadius: '6px', padding: '8px 12px' }}>
            <summary style={{ fontWeight: 600, color: 'var(--text-main)', cursor: 'pointer', outline: 'none', userSelect: 'none', fontSize: '14.5px' }}>
              IPA 形態素解析辞書 IPADIC (IPA License)
            </summary>
            <div style={{ fontSize: '12.5px', marginTop: '6px', whiteSpace: 'pre-wrap', fontFamily: 'monospace', maxHeight: '120px', overflowY: 'auto', borderTop: '1px solid var(--glass-border)', paddingTop: '6px', color: 'var(--text-muted)' }}>
              Copyright 1999-2007 Information-technology Promotion Agency, Japan. All rights reserved.

              本製品は、日本語形態素解析の精度向上のために IPA 形態素解析辞書 (IPADIC) を同梱・使用しています。本データは、IPA Source Code License Agreement v1.0 に基づき配布・利用されています。

              【IPA Source Code License Agreement v1.0 概要】
              1. 本ソフトウェアの利用、複製、改変、再配布は無償で許諾されます。
              2. 再配布時には、この著作権表示、許諾条件、及び免責事項をそのまま含める必要があります。
              3. 本ソフトウェアは「現状のまま」提供され、明示的または黙示的であるかを問わず、一切の保証はありません。著作権者及びIPAは、本ソフトウェアの使用または使用不能から生じるいかなる損害に対しても一切の責任を負いません。
            </div>
          </details>
        </div>
      </div>
    </div>
  );

  return (
    <div className="web-body-wrapper">
      <div className="app-window">
        {/* Top Header Section */}
        <Header onAlwaysOnTopChange={handleAlwaysOnTopChange} />

        {showSafetyNotice && (
          <div className="safety-notice-backdrop" role="presentation">
            <section
              className="safety-notice-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="safety-notice-title"
              aria-describedby="safety-notice-description"
            >
              <div className="safety-notice-header">
                <div className="safety-notice-icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
                    <path d="M12 8v4" />
                    <path d="M12 16h.01" />
                  </svg>
                </div>
                <h2 id="safety-notice-title">ご利用前にご確認ください</h2>
              </div>

              <div id="safety-notice-description" className="safety-notice-items">
                <div className="safety-notice-item">
                  <strong>検出結果は必ずご自身で確認してください</strong>
                  <p>本ツールは、すべての固有名詞や機密情報を完全に検出・除外できることを保証するものではありません。外部サービスへ送信する前に、マスク結果を必ず目視で確認してください。</p>
                </div>
                <div className="safety-notice-item">
                  <strong>入力内容が外部へ送信されることはありません</strong>
                  <p>入力したテキストとユーザー辞書は、お使いのブラウザまたはローカルアプリ内でのみ処理され、外部サーバーへ送信されません。</p>
                </div>
              </div>

              <div className="safety-notice-footer">
                <button
                  type="button"
                  className="btn-primary safety-notice-button"
                  onClick={handleAcknowledgeSafetyNotice}
                  autoFocus
                >
                  確認しました
                </button>
              </div>
            </section>
          </div>
        )}
        
        {/* Toast Notification */}
        {toastMessage && (
          <div className="toast-alert">
            {toastMessage}
          </div>
        )}

        {/* View Switcher based on Active Tab */}
        <main className="view-viewport">
          {activeTab === 'masker' ? (
            <div className="tab-pane masker-tab-pane">
              <div className="masker-panels-row">
                {/* Top half: Text input */}
                <TextInputPanel 
                  value={inputText}
                  onChange={handleInputChange}
                  spans={maskResult.spans}
                />
                
                {/* Action Buttons between panels */}
                <div className="masker-actions-column">
                  <button 
                    className="btn-primary action-btn-mask" 
                    onClick={handleMask}
                    title="テキストをマスクして出力"
                    disabled={isMasking}
                    aria-busy={isMasking}
                  >
                    <svg className="arrow-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="12" y1="5" x2="12" y2="19"></line>
                      <polyline points="19 12 12 19 5 12"></polyline>
                    </svg>
                    <span>{isMasking ? '変換中…' : 'マスク変換'}</span>
                  </button>
                  
                  <button 
                    className="btn-outline action-btn-demask" 
                    onClick={handleDeMask}
                    title="プレースホルダーを元の名前に復元して出力"
                  >
                    <svg className="arrow-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="12" y1="19" x2="12" y2="5"></line>
                      <polyline points="5 12 12 5 19 12"></polyline>
                    </svg>
                    <span>元に戻す</span>
                  </button>
                </div>
                
                {/* Bottom half: Masked output */}
                <MaskedOutputPanel 
                  value={maskResult.maskedText}
                  onChange={handleOutputChange}
                  onShowToast={showToast}
                />
              </div>
              
              {/* Quick Add Dictionary Form */}
              <form onSubmit={handleQuickAdd} style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  className="input-field"
                  style={{
                    flex: 1,
                    minHeight: '38px',
                    height: '38px',
                    padding: '6px 12px',
                    fontSize: '14px',
                    borderRadius: 'var(--radius)',
                    border: '1px solid var(--border)',
                    background: 'var(--bg-input)',
                    color: 'var(--text-main)',
                  }}
                  placeholder="マスクしたい単語を入力（例: 山田太郎）..."
                  value={quickAddTerm}
                  onChange={(e) => setQuickAddTerm(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn-primary"
                  style={{
                    minHeight: '38px',
                    height: '38px',
                    padding: '0 16px',
                    fontSize: '13px',
                    fontWeight: 600,
                    borderRadius: 'var(--radius)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer'
                  }}
                >
                  追加
                </button>
              </form>

              {/* Identified Entities List */}
              {(maskResult.entities.length > 0 || excludedWords.length > 0) && (
                <DetectionList 
                  entities={maskResult.entities} 
                  excludedWords={excludedWords}
                  onExcludeToggle={handleExcludeToggle}
                />
              )}
            </div>
          ) : (
            <div className="tab-pane settings-tab-pane" style={{ padding: 0 }}>
              {isLargeScreen ? (
                /* 大画面用：左右2ペインの横展開レイアウト */
                <div className="settings-split-layout">
                  {/* 左側：設定項目リスト */}
                  <div className="settings-left-pane">
                    <button 
                      className={`settings-menu-item-horizontal ${visibleSettingsSubTab === 'dictionary' ? 'active' : ''}`}
                      onClick={() => navigateTo('settings', 'dictionary')}
                      aria-current={visibleSettingsSubTab === 'dictionary' ? 'page' : undefined}
                    >
                      <span className="menu-item-text">置き換え単語一覧</span>
                    </button>

                    <button 
                      className={`settings-menu-item-horizontal ${visibleSettingsSubTab === 'app' ? 'active' : ''}`}
                      onClick={() => navigateTo('settings', 'app')}
                      aria-current={visibleSettingsSubTab === 'app' ? 'page' : undefined}
                    >
                      <span className="menu-item-text">アプリ設定</span>
                    </button>

                    <button 
                      className={`settings-menu-item-horizontal ${visibleSettingsSubTab === 'about' ? 'active' : ''}`}
                      onClick={() => navigateTo('settings', 'about')}
                      aria-current={visibleSettingsSubTab === 'about' ? 'page' : undefined}
                    >
                      <span className="menu-item-text">概要・規約</span>
                    </button>
                  </div>

                  {/* 右側：詳細表示ペイン */}
                  <div className="settings-right-pane">
                    <div className="settings-detail-header-horizontal">
                      <span className="settings-detail-title">
                        {visibleSettingsSubTab === 'app' && 'アプリ設定'}
                        {visibleSettingsSubTab === 'dictionary' && '置き換え単語一覧'}
                        {visibleSettingsSubTab === 'about' && '概要・規約'}
                      </span>
                    </div>
                    <div className="settings-detail-content">
                      {visibleSettingsSubTab === 'app' && renderAppSettings()}
                      {visibleSettingsSubTab === 'dictionary' && renderDictionaryEditor()}
                      {visibleSettingsSubTab === 'about' && renderAboutNotice()}
                    </div>
                  </div>
                </div>
              ) : (
                /* 小画面用：シングル表示 (メニュー or 詳細) */
                settingsSubTab === 'menu' ? (
                  <div className="settings-menu-list">
                    <button className="settings-menu-item" onClick={() => navigateTo('settings', 'dictionary')}>
                      <span className="menu-item-text">置き換え単語一覧</span>
                    </button>

                    <button className="settings-menu-item" onClick={() => navigateTo('settings', 'app')}>
                      <span className="menu-item-text">アプリ設定</span>
                    </button>

                    <button className="settings-menu-item" onClick={() => navigateTo('settings', 'about')}>
                      <span className="menu-item-text">概要・規約（ライセンス）</span>
                    </button>
                  </div>
                ) : (
                  <div className="settings-detail-view">
                    <div className="settings-detail-header">
                      <button className="settings-back-btn" onClick={() => navigateTo('settings', 'menu')} title="設定メニューに戻る">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="19" y1="12" x2="5" y2="12"></line>
                          <polyline points="12 19 5 12 12 5"></polyline>
                        </svg>
                      </button>
                      <span className="settings-detail-title">
                        {settingsSubTab === 'app' && 'アプリ設定'}
                        {settingsSubTab === 'dictionary' && '置き換え単語一覧'}
                        {settingsSubTab === 'about' && '概要・規約'}
                      </span>
                    </div>

                    <div className="settings-detail-content">
                      {settingsSubTab === 'app' && renderAppSettings()}
                      {settingsSubTab === 'dictionary' && renderDictionaryEditor()}
                      {settingsSubTab === 'about' && renderAboutNotice()}
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </main>

        {/* Footer Navigation Bar */}
        <footer className="app-footer">
          {/* Masquer (Home) Icon Button */}
          <button 
            className={`footer-tab-btn ${activeTab === 'masker' ? 'active' : ''}`}
            onClick={() => navigateTo('masker')}
            title="ホーム (Masker)"
            aria-current={activeTab === 'masker' ? 'page' : undefined}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
              <polyline points="9 22 9 12 15 12 15 22"></polyline>
            </svg>
            <span>マスク</span>
          </button>

          {/* Settings (Gear) Icon Button */}
          <button 
            className={`footer-tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => navigateTo('settings')}
            title="設定とユーザー辞書"
            aria-current={activeTab === 'settings' ? 'page' : undefined}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3"></circle>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1-2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
            </svg>
            <span>設定</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
