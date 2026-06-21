import React from 'react';

export const PrivacyNotice: React.FC = () => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '4px 0' }}>
      {/* Risk Warning Disclaimer */}
      <div className="privacy-disclaimer">
        <span className="disclaimer-icon">⚠️</span>
        <div className="disclaimer-text">
          <strong>【重要】ご利用にあたっての注意事項:</strong><br />
          このツールは機密情報の完全な除去を保証するものではありません。AI送信前の補助ツールです。重要な文書では、マスク結果を必ず人間が確認してください。
        </div>
      </div>

      {/* Security Promises */}
      <div style={{ 
        fontSize: '14.5px', 
        color: 'var(--text-muted)', 
        lineHeight: '1.4', 
        background: 'rgba(255,255,255,0.02)', 
        border: '1px solid var(--glass-border)', 
        borderRadius: '8px',
        padding: '8px'
      }}>
        🔒 <strong>プライバシー保証:</strong> 入力されたテキストは外部のサーバーに一切送信されません。処理はすべてお使いのブラウザ（またはローカルアプリ）内で完結します。広告・アクセス解析・外部APIは一切使用していません。
      </div>
    </div>
  );
};
