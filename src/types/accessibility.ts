export type AppRoute =
  | '/'
  | '/dashboard'
  | '/read'
  | '/captions'
  | '/images'
  | '/simplify'
  | '/key-reading'
  | '/settings'
  | '/about'
  | '/privacy';

export type ThemeMode = 'light' | 'dark';

export type FontScale = 90 | 100 | 112.5 | 125 | 140;

export type TextSpacingMode = 'normal' | 'relaxed' | 'wide';

export type UiLanguage = 'en' | 'es' | 'fr' | 'hi';

export interface AccessibilitySettings {
  theme: ThemeMode;
  fontScale: FontScale;
  textSpacing: TextSpacingMode;
  highContrast: boolean;
  readableFont: boolean;
  reducedMotion: boolean;
  enhancedFocus: boolean;
  language: UiLanguage;
}

export interface ActivityItem {
  id: string;
  tool: 'read' | 'captions' | 'images' | 'simplify' | 'key-reading';
  title: string;
  preview: string;
  timestamp: string;
  route: AppRoute;
}

export interface HealthResponse {
  status: 'ok';
  aiConfigured: boolean;
  provider: string;
  model: string;
  features?: {
    imageDescription: boolean;
    easyReading: boolean;
    keyReading: boolean;
  };
  limits: {
    maxImageBytes: number;
    maxTextLength: number;
    rateLimitPerMinute: number;
  };
}

export type DescriptionMode = 'alt' | 'detailed' | 'ocr' | 'layout';

export interface ImageDescriptionResponse {
  altText: string;
  description: string;
  contextualExplanation: string;
  visibleText: string;
  keyElements: string[];
  confidenceNote: string;
  mode: DescriptionMode;
  language: string;
  provider: string;
  model: string;
}

export type SimplificationLevel = 'plain' | 'summary' | 'beginner' | 'structured';

export interface GlossaryEntry {
  term: string;
  meaning: string;
}

export interface SimplifyTextResponse {
  title: string;
  summary: string;
  paragraphs: string[];
  highlights: string[];
  keyPoints: string[];
  glossary: GlossaryEntry[];
  limitationsNote: string;
  level: SimplificationLevel;
  language: string;
  provider: string;
  model: string;
}

export type KeyReadingFocus = 'overview' | 'study' | 'actions' | 'structure';

export interface KeyReadingSection {
  heading: string;
  summary: string;
}

export interface KeyReadingResponse {
  title: string;
  overview: string;
  headings: KeyReadingSection[];
  keyPoints: string[];
  importantSentences: string[];
  factsAndDates: string[];
  actionItems: string[];
  uncertaintyNote: string;
  focus: KeyReadingFocus;
  language: string;
  provider: string;
  model: string;
}

export interface BrowserCapabilities {
  speechSynthesis: boolean;
  speechRecognition: boolean;
  clipboard: boolean;
  mediaDevices: boolean;
}
