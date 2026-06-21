export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (err) {
      console.error('Failed to copy text using navigator.clipboard:', err);
    }
  }

  // Fallback for older browsers or custom webview containers
  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    // Keep offscreen
    textArea.style.position = 'fixed';
    textArea.style.top = '-9999px';
    textArea.style.left = '-9999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    const success = document.execCommand('copy');
    document.body.removeChild(textArea);
    return success;
  } catch (err) {
    console.error('Fallback copy method failed:', err);
    return false;
  }
}
