import type { BrowserCapabilities } from '../types/accessibility';

export function detectCapabilities(): BrowserCapabilities {
  if (typeof window === 'undefined') {
    return {
      speechSynthesis: false,
      speechRecognition: false,
      clipboard: false,
      mediaDevices: false,
    };
  }

  const win = window as unknown as Record<string, unknown>;
  return {
    speechSynthesis: 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function',
    speechRecognition: Boolean(win.SpeechRecognition || win.webkitSpeechRecognition),
    clipboard: Boolean(navigator.clipboard && navigator.clipboard.writeText),
    mediaDevices: Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
  };
}

export function splitIntoSentences(text: string): string[] {
  const cleaned = text.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];

  const blocks = cleaned.split(/\n{2,}/);
  const sentences: string[] = [];

  for (const block of blocks) {
    const normalized = block.replace(/\s+/g, ' ').trim();
    if (!normalized) continue;
    const parts = normalized.match(/[^.!?]+[.!?]+|[^.!?]+$/g);
    if (parts) {
      for (const part of parts) {
        const trimmed = part.trim();
        if (trimmed) sentences.push(trimmed);
      }
    }
  }

  return sentences;
}

export function stopGlobalSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakQuickText(text: string, onEnd?: () => void): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  const clean = text.trim();
  if (!clean) return false;

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(clean);
  utterance.rate = 1;
  utterance.pitch = 1;
  if (onEnd) {
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
  }
  window.speechSynthesis.speak(utterance);
  return true;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function estimateReadingMinutes(wordCount: number): string {
  if (wordCount === 0) return '0 min';
  const minutes = Math.max(1, Math.ceil(wordCount / 200));
  return `${minutes} min`;
}

export function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
