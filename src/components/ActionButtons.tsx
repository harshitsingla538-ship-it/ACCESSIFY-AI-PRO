import { useState } from 'react';
import { Check, Copy, Square, Volume2 } from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import { speakQuickText, stopGlobalSpeech } from '../lib/speech';

interface CopyButtonProps {
  text: string;
  label?: string;
  className?: string;
  disabled?: boolean;
}

export function CopyButton({ text, label, className = '', disabled = false }: CopyButtonProps) {
  const { t, announce } = useAccessibility();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!text.trim() || disabled) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      announce('Copied text to clipboard.');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback textarea selection for restricted clipboard contexts.
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'absolute';
      area.style.left = '-9999px';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      setCopied(true);
      announce('Copied text to clipboard.');
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      disabled={disabled || !text.trim()}
      className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer ${className}`}
      aria-label={copied ? t.common.copied : label || t.common.copy}
    >
      {copied ? <Check className="w-4 h-4 shrink-0" aria-hidden="true" /> : <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />}
      <span>{copied ? t.common.copied : label || t.common.copy}</span>
    </button>
  );
}

interface SpeakButtonProps {
  text: string;
  label?: string;
  className?: string;
  disabled?: boolean;
}

export function SpeakButton({ text, label, className = '', disabled = false }: SpeakButtonProps) {
  const { t, capabilities, announce } = useAccessibility();
  const [speaking, setSpeaking] = useState(false);

  if (!capabilities.speechSynthesis) {
    return null;
  }

  const handleToggle = () => {
    if (speaking) {
      stopGlobalSpeech();
      setSpeaking(false);
      announce('Stopped reading aloud.');
      return;
    }
    const ok = speakQuickText(text, () => setSpeaking(false));
    if (ok) {
      setSpeaking(true);
      announce('Reading text aloud.');
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={disabled || !text.trim()}
      className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer ${className}`}
      aria-pressed={speaking}
      aria-label={speaking ? t.common.stopAudio : label || t.common.listen}
    >
      {speaking ? <Square className="w-4 h-4 shrink-0" aria-hidden="true" /> : <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />}
      <span>{speaking ? t.common.stopAudio : label || t.common.listen}</span>
    </button>
  );
}
