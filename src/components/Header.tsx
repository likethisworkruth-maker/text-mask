import React, { useEffect, useState } from 'react';

interface HeaderProps {
  onAlwaysOnTopChange?: (active: boolean) => void;
}

export const Header: React.FC<HeaderProps> = ({ onAlwaysOnTopChange }) => {
  const [isAlwaysOnTop, setIsAlwaysOnTop] = useState(true);
  const electronAPI = window.electronAPI;
  const isElectron = electronAPI?.isElectron === true;

  useEffect(() => {
    if (electronAPI) {
      // Fetch initial alwaysOnTop status from Electron main process
      electronAPI.getAlwaysOnTop().then((status) => {
        setIsAlwaysOnTop(status);
        if (onAlwaysOnTopChange) onAlwaysOnTopChange(status);
      });
    }
  }, [electronAPI, onAlwaysOnTopChange]);

  const handleToggleAlwaysOnTop = async () => {
    const nextState = !isAlwaysOnTop;
    setIsAlwaysOnTop(nextState);
    
    if (onAlwaysOnTopChange) {
      onAlwaysOnTopChange(nextState);
    }

    if (electronAPI) {
      const result = await electronAPI.toggleAlwaysOnTop(nextState);
      setIsAlwaysOnTop(result);
    }
  };

  const handleMinimize = () => {
    electronAPI?.minimize();
  };

  const handleClose = () => {
    electronAPI?.close();
  };

  return (
    <header className="app-header">
      <div className="header-title">
        <span className="header-logo" aria-hidden="true">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
        </span>
        <span>テキストマスク</span>
      </div>
      
      <div className="header-controls">
        {/* Electron Window Controls */}
        {isElectron && (
          <>
            {/* Always on Top Pin Button */}
            <button 
              className={`icon-btn ${isAlwaysOnTop ? 'active' : ''}`}
              onClick={handleToggleAlwaysOnTop}
              title={isAlwaysOnTop ? "最前面表示を解除" : "最前面に固定"}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="21" y1="10" x2="14" y2="3"></line>
                <line x1="14" y1="3" x2="5" y2="12"></line>
                <line x1="5" y1="12" x2="13" y2="20"></line>
                <line x1="13" y1="20" x2="21" y2="10"></line>
                <line x1="9" y1="15" x2="3" y2="21"></line>
                <line x1="15" y1="9" x2="10" y2="14"></line>
              </svg>
            </button>

            <button 
              className="icon-btn" 
              onClick={handleMinimize}
              title="最小化"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
            </button>
            <button 
              className="icon-btn" 
              onClick={handleClose}
              title="閉じる"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </>
        )}
      </div>
    </header>
  );
};
