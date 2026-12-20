import { GoogleGenAI } from '@google/genai';

export const AI_MODEL = 'gemini-3.5-flash-lite';

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export type DescriptionMode = 'alt' | 'detailed' | 'ocr' | 'layout';
export type SimplificationLevel = 'plain' | 'summary' | 'beginner' | 'structured';
export type KeyReadingFocus = 'overview' | 'study' | 'actions' | 'structure';

const ALLOWED_DESCRIPTION_MODES: readonly DescriptionMode[] = [
  'alt',
  'detailed',
  'ocr',
  'layout',
];

const ALLOWED_SIMPLIFICATION_LEVELS: readonly SimplificationLevel[] = [
  'plain',
  'summary',
  'beginner',
  'structured',
];

const ALLOWED_KEY_READING_FOCUSES: readonly KeyReadingFocus[] = [
  'overview',
  'study',
  'actions',
  'structure',
];

const ALLOWED_LANGUAGES: Record<string, string> = {
  en: 'English',
  es: 'Spanish',
  fr: 'French',
  hi: 'Hindi',
  de: 'German',
};

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_TEXT_LENGTH = 18000;

export class ServiceError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export interface HealthStatus {
  status: 'ok';
  aiConfigured: boolean;
  provider: string;
  model: string;
  features: {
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

export interface ImageDescriptionInput {
  imageBase64: unknown;
  mimeType: unknown;
  mode?: unknown;
  language?: unknown;
  contextHint?: unknown;
}

export interface ImageDescriptionResult {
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

export interface SimplifyTextInput {
  text: unknown;
  level?: unknown;
  language?: unknown;
}

export interface GlossaryEntry {
  term: string;
  meaning: string;
}

export interface SimplifyTextResult {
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

export interface KeyReadingInput {
  text: unknown;
  focus?: unknown;
  language?: unknown;
}

export interface KeyReadingSection {
  heading: string;
  summary: string;
}

export interface KeyReadingResult {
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

function getApiKey(): string {
  return (process.env.GEMINI_API_KEY || '').trim();
}

export function isAiConfigured(): boolean {
  const key = getApiKey();
  return key.length > 0 && key !== 'MY_GEMINI_API_KEY';
}

function createGeminiClient(): GoogleGenAI {
  const apiKey = getApiKey();
  if (!isAiConfigured()) {
    throw new ServiceError(
      503,
      'AI_NOT_CONFIGURED',
      'AI provider is not configured on the server. Set GEMINI_API_KEY in your server environment to enable live AI analysis.'
    );
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
      timeout: 30000,
    },
  });
}

export function getHealthStatus(): HealthStatus {
  const configured = isAiConfigured();
  return {
    status: 'ok',
    aiConfigured: configured,
    provider: 'Google Gemini (Server-Side)',
    model: AI_MODEL,
    features: {
      imageDescription: configured,
      easyReading: configured,
      keyReading: configured,
    },
    limits: {
      maxImageBytes: MAX_IMAGE_BYTES,
      maxTextLength: MAX_TEXT_LENGTH,
      rateLimitPerMinute: 20,
    },
  };
}

function normalizeLanguage(value: unknown): { code: string; name: string } {
  if (typeof value === 'string' && value in ALLOWED_LANGUAGES) {
    return { code: value, name: ALLOWED_LANGUAGES[value] };
  }
  return { code: 'en', name: 'English' };
}

function stripDataUrlPrefix(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^data:[^;]+;base64,(.+)$/s);
  return match ? match[1].replace(/\s+/g, '') : trimmed.replace(/\s+/g, '');
}

function estimateBase64Bytes(base64: string): number {
  const len = base64.length;
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.floor((len * 3) / 4) - padding;
}

/**
 * Verifies the decoded file header bytes match the declared image MIME type
 * so spoofed extensions or non-image payloads are rejected safely.
 */
function matchesImageSignature(base64: string, mimeType: AllowedImageMimeType): boolean {
  try {
    const header = Buffer.from(base64.slice(0, 32), 'base64');
    if (header.length < 4) return false;
    switch (mimeType) {
      case 'image/jpeg':
        return header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
      case 'image/png':
        return (
          header[0] === 0x89 &&
          header[1] === 0x50 &&
          header[2] === 0x4e &&
          header[3] === 0x47
        );
      case 'image/gif':
        return (
          header[0] === 0x47 &&
          header[1] === 0x49 &&
          header[2] === 0x46 &&
          header[3] === 0x38
        );
      case 'image/webp':
        return (
          header.length >= 12 &&
          header.subarray(0, 4).toString('ascii') === 'RIFF' &&
          header.subarray(8, 12).toString('ascii') === 'WEBP'
        );
      default:
        return false;
    }
  } catch {
    return false;
  }
}

function extractJsonObject(raw: string | undefined): Record<string, unknown> {
  if (!raw) {
    throw new ServiceError(
      502,
      'EMPTY_RESPONSE',
      'The AI provider returned an empty response. Please try again.'
    );
  }
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Fall through to safe error.
  }
  throw new ServiceError(
    502,
    'INVALID_AI_JSON',
    'Could not parse the structured AI response. Please try again.'
  );
}

function cleanStringArray(value: unknown, maxItems: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim())
    .slice(0, maxItems);
}

function mapProviderError(error: unknown): ServiceError {
  if (error instanceof ServiceError) {
    return error;
  }

  const errObj = error as { status?: number; statusCode?: number; message?: string } | null;
  const status = errObj?.status || errObj?.statusCode || 500;
  const msg = typeof errObj?.message === 'string' ? errObj.message : '';
  const upper = msg.toUpperCase();

  if (status === 401 || status === 403 || upper.includes('PERMISSION_DENIED')) {
    return new ServiceError(
      403,
      'AI_PERMISSION_DENIED',
      'The configured AI provider rejected the request credentials. Please verify the server GEMINI_API_KEY configuration.'
    );
  }
  if (status === 400 && upper.includes('API_KEY_INVALID')) {
    return new ServiceError(
      400,
      'AI_KEY_INVALID',
      'The server GEMINI_API_KEY appears invalid. Check your environment configuration and retry.'
    );
  }
  if (status === 429 || upper.includes('RESOURCE_EXHAUSTED') || upper.includes('QUOTA')) {
    return new ServiceError(
      429,
      'AI_RATE_LIMITED',
      'The AI provider usage quota or rate limit was reached. Please wait a moment and try again.'
    );
  }
  if (status === 404 || upper.includes('NOT_FOUND')) {
    return new ServiceError(
      404,
      'AI_MODEL_NOT_FOUND',
      'The configured AI model is unavailable right now. Please check server configuration.'
    );
  }

  return new ServiceError(
    502,
    'AI_UPSTREAM_ERROR',
    'The AI service encountered an unexpected error while processing your request. Your input has been preserved—please try again.'
  );
}

function validateTextInput(raw: unknown, minChars = 15): string {
  if (typeof raw !== 'string') {
    throw new ServiceError(400, 'INVALID_TEXT', 'Please enter or paste text before submitting.');
  }

  const trimmed = raw.trim();
  if (trimmed.length < minChars) {
    throw new ServiceError(
      400,
      'TEXT_TOO_SHORT',
      `Please enter at least ${minChars} characters of text so it can be analyzed accurately.`
    );
  }

  if (trimmed.length > MAX_TEXT_LENGTH) {
    throw new ServiceError(
      413,
      'TEXT_TOO_LONG',
      `Input text exceeds the ${MAX_TEXT_LENGTH.toLocaleString()} character limit. Please split it into smaller sections.`
    );
  }

  return trimmed;
}

export async function describeImage(input: ImageDescriptionInput): Promise<ImageDescriptionResult> {
  if (typeof input.imageBase64 !== 'string' || !input.imageBase64.trim()) {
    throw new ServiceError(
      400,
      'INVALID_IMAGE',
      'Please upload a valid image file before requesting a description.'
    );
  }

  if (
    typeof input.mimeType !== 'string' ||
    !ALLOWED_IMAGE_MIME_TYPES.includes(input.mimeType as AllowedImageMimeType)
  ) {
    throw new ServiceError(
      400,
      'UNSUPPORTED_IMAGE_FORMAT',
      'Unsupported image format. Upload a JPEG, PNG, WebP, or GIF image.'
    );
  }

  const mimeType = input.mimeType as AllowedImageMimeType;
  const cleanBase64 = stripDataUrlPrefix(input.imageBase64);
  if (!/^[A-Za-z0-9+/=]+$/.test(cleanBase64)) {
    throw new ServiceError(400, 'INVALID_BASE64', 'The uploaded image data could not be decoded.');
  }

  const byteSize = estimateBase64Bytes(cleanBase64);
  if (byteSize <= 0 || byteSize > MAX_IMAGE_BYTES) {
    throw new ServiceError(
      413,
      'IMAGE_TOO_LARGE',
      'Image exceeds the 5 MB upload limit. Please select a smaller image.'
    );
  }

  if (!matchesImageSignature(cleanBase64, mimeType)) {
    throw new ServiceError(
      400,
      'INVALID_IMAGE_SIGNATURE',
      'The uploaded file content does not match a valid JPEG, PNG, WebP, or GIF image.'
    );
  }

  const mode: DescriptionMode =
    typeof input.mode === 'string' && ALLOWED_DESCRIPTION_MODES.includes(input.mode as DescriptionMode)
      ? (input.mode as DescriptionMode)
      : 'detailed';

  const lang = normalizeLanguage(input.language);
  const contextHint =
    typeof input.contextHint === 'string' ? input.contextHint.trim().slice(0, 300) : '';

  const modeGuidance: Record<DescriptionMode, string> = {
    alt: 'Focus on a crisp, screen-reader-ready alt text under 160 characters in altText, plus a helpful 1–2 sentence description.',
    detailed:
      'Provide a thorough, objective description covering subjects, setting, lighting, actions, and any readable text.',
    ocr: 'Prioritize accurately transcribing all visible text, signs, labels, or numbers into visibleText while keeping reading order.',
    layout:
      'Describe spatial arrangement clearly (foreground, background, left, right, center, top, bottom) to help blind and low-vision users orient themselves.',
  };

  const ai = createGeminiClient();

  try {
    const interaction = await ai.interactions.create({
      model: AI_MODEL,
      system_instruction: [
        'You are an accessibility image description specialist following W3C WAI alt-text guidance.',
        'Describe ONLY what is genuinely visible in the image. Never fabricate hidden details, guess people’s identities, or invent illegible words.',
        'If any text is blurry, cropped, tiny, or partially obscured, state that honestly inside confidenceNote.',
        `Respond in ${lang.name}.`,
        modeGuidance[mode],
      ].join(' '),
      input: [
        {
          type: 'image',
          mime_type: mimeType,
          data: cleanBase64,
        },
        {
          type: 'text',
          text: contextHint
            ? `Analyze this image for accessibility. Optional user context: ${contextHint}`
            : 'Analyze this image for accessibility and provide clear, accurate information for screen-reader users.',
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            altText: {
              type: 'string',
              description: 'Concise screen-reader alt text (ideally under 160 characters).',
            },
            description: {
              type: 'string',
              description: 'Clear, objective natural-language description in readable paragraphs.',
            },
            contextualExplanation: {
              type: 'string',
              description: 'Brief practical explanation of what the image communicates or helps a viewer understand (e.g., wayfinding directions, label purpose, slide takeaway), strictly grounded in visible content.',
            },
            visibleText: {
              type: 'string',
              description: 'Exact text visible in the image, or empty string if no text appears. Mark unclear characters as [unclear].',
            },
            keyElements: {
              type: 'array',
              items: { type: 'string' },
              description: 'Up to 8 notable objects, signs, or visual features visible in the image.',
            },
            confidenceNote: {
              type: 'string',
              description: 'Honest note about image clarity, small/blurry text, or limits on what can be verified from this image.',
            },
          },
          required: ['altText', 'description', 'contextualExplanation', 'visibleText', 'keyElements', 'confidenceNote'],
        },
      },
      generation_config: {
        thinking_level: 'minimal',
      },
      store: false,
    });

    const data = extractJsonObject(interaction.output_text);

    return {
      altText: typeof data.altText === 'string' ? data.altText.trim() : '',
      description: typeof data.description === 'string' ? data.description.trim() : '',
      contextualExplanation:
        typeof data.contextualExplanation === 'string' ? data.contextualExplanation.trim() : '',
      visibleText: typeof data.visibleText === 'string' ? data.visibleText.trim() : '',
      keyElements: cleanStringArray(data.keyElements, 8),
      confidenceNote: typeof data.confidenceNote === 'string' ? data.confidenceNote.trim() : '',
      mode,
      language: lang.code,
      provider: 'Google Gemini',
      model: AI_MODEL,
    };
  } catch (error) {
    throw mapProviderError(error);
  }
}

export async function simplifyText(input: SimplifyTextInput): Promise<SimplifyTextResult> {
  const trimmed = validateTextInput(input.text, 15);

  const level: SimplificationLevel =
    typeof input.level === 'string' &&
    ALLOWED_SIMPLIFICATION_LEVELS.includes(input.level as SimplificationLevel)
      ? (input.level as SimplificationLevel)
      : 'plain';

  const lang = normalizeLanguage(input.language);

  const levelGuidance: Record<SimplificationLevel, string> = {
    plain:
      'Rewrite in clear, everyday plain language suitable for a general adult reader. Use short active sentences while preserving every important fact, condition, date, and number.',
    summary:
      'Condense the text into a brief, accurate summary plus essential takeaways without losing critical caveats, deadlines, or numbers.',
    beginner:
      'Explain the content so someone completely unfamiliar with the topic can understand it comfortably. Avoid jargon and define specialized terms in the glossary.',
    structured:
      'Organize the meaning into clear, digestible step-by-step or topic-based paragraphs, highlighting deadlines, rules, and required actions.',
  };

  const ai = createGeminiClient();

  try {
    const interaction = await ai.interactions.create({
      model: AI_MODEL,
      system_instruction: [
        'You are an expert plain-language accessibility editor.',
        'Preserve the exact original meaning, facts, conditions, warnings, dates, and numbers—never invent claims or omit critical caveats.',
        'Extract crucial warnings, deadlines, eligibility rules, or numbers into highlights so readers can spot what matters most.',
        'If the text is ambiguous, incomplete, or involves medical/legal decisions requiring verification, state that clearly in limitationsNote.',
        `Write all output in ${lang.name}.`,
        levelGuidance[level],
      ].join(' '),
      input: `Simplify the following text without changing its meaning:\n\n${trimmed}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: {
              type: 'string',
              description: 'Short, clear heading summarizing the passage.',
            },
            summary: {
              type: 'string',
              description: 'One or two plain-language sentences stating the core message.',
            },
            paragraphs: {
              type: 'array',
              items: { type: 'string' },
              description: 'Well-organized readable paragraphs preserving the full meaning.',
            },
            highlights: {
              type: 'array',
              items: { type: 'string' },
              description: 'Up to 4 critical facts, deadlines, warnings, or numbers from the source that readers should not miss.',
            },
            keyPoints: {
              type: 'array',
              items: { type: 'string' },
              description: 'Up to 6 clear takeaway points.',
            },
            glossary: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  term: { type: 'string' },
                  meaning: { type: 'string' },
                },
                required: ['term', 'meaning'],
              },
              description: 'Complex terms from the source explained simply (empty array if none).',
            },
            limitationsNote: {
              type: 'string',
              description: 'Short honest note flagging any unclear wording or advising verification against the original source where appropriate.',
            },
          },
          required: ['title', 'summary', 'paragraphs', 'highlights', 'keyPoints', 'glossary', 'limitationsNote'],
        },
      },
      generation_config: {
        thinking_level: 'minimal',
      },
      store: false,
    });

    const data = extractJsonObject(interaction.output_text);

    return {
      title: typeof data.title === 'string' ? data.title.trim() : 'Simplified Reading',
      summary: typeof data.summary === 'string' ? data.summary.trim() : '',
      paragraphs: cleanStringArray(data.paragraphs, 12),
      highlights: cleanStringArray(data.highlights, 6),
      keyPoints: cleanStringArray(data.keyPoints, 8),
      glossary: Array.isArray(data.glossary)
        ? data.glossary
            .filter(
              (entry): entry is GlossaryEntry =>
                Boolean(entry) &&
                typeof entry === 'object' &&
                typeof (entry as GlossaryEntry).term === 'string' &&
                typeof (entry as GlossaryEntry).meaning === 'string'
            )
            .slice(0, 12)
        : [],
      limitationsNote:
        typeof data.limitationsNote === 'string' ? data.limitationsNote.trim() : '',
      level,
      language: lang.code,
      provider: 'Google Gemini',
      model: AI_MODEL,
    };
  } catch (error) {
    throw mapProviderError(error);
  }
}

export async function extractKeyReading(input: KeyReadingInput): Promise<KeyReadingResult> {
  const trimmed = validateTextInput(input.text, 30);

  const focus: KeyReadingFocus =
    typeof input.focus === 'string' && ALLOWED_KEY_READING_FOCUSES.includes(input.focus as KeyReadingFocus)
      ? (input.focus as KeyReadingFocus)
      : 'overview';

  const lang = normalizeLanguage(input.language);

  const focusGuidance: Record<KeyReadingFocus, string> = {
    overview:
      'Extract a balanced outline: main overview, logical section headings, core points, exact notable sentences, dates/numbers, and action items if present.',
    study:
      'Focus on helping a learner review the source: identify topic headings, definitions, core claims, and exact key sentences to remember.',
    actions:
      'Prioritize practical obligations, deadlines, requirements, numbers, and next steps stated in the source.',
    structure:
      'Organize the document hierarchy clearly into sequential headings and concise summaries so readers can skim quickly.',
  };

  const ai = createGeminiClient();

  try {
    const interaction = await ai.interactions.create({
      model: AI_MODEL,
      system_instruction: [
        'You are an objective document extraction assistant for accessibility.',
        'STRICT GROUNDING RULE: Extract ONLY information explicitly stated in the provided source text. NEVER invent dates, names, action items, or conclusions that are not present in the source.',
        'For importantSentences, copy exact or near-verbatim sentences directly from the source text.',
        'If a category (such as actionItems or factsAndDates) does not appear in the source, return an empty array [] rather than guessing.',
        'If the source is very brief, fragmented, or ambiguous, explain that honestly in uncertaintyNote.',
        `Respond in ${lang.name} (keep verbatim quotes in their original source language when helpful).`,
        focusGuidance[focus],
      ].join(' '),
      input: `Extract structured key reading information strictly from this source text:\n\n${trimmed}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: {
              type: 'string',
              description: 'Concise title derived strictly from the document.',
            },
            overview: {
              type: 'string',
              description: 'One or two factual sentences summarizing only what the source states.',
            },
            headings: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  heading: { type: 'string' },
                  summary: { type: 'string' },
                },
                required: ['heading', 'summary'],
              },
              description: 'Logical sections/headings found or implied by paragraphs in the source (up to 6).',
            },
            keyPoints: {
              type: 'array',
              items: { type: 'string' },
              description: 'Up to 8 distinct key points stated in the source.',
            },
            importantSentences: {
              type: 'array',
              items: { type: 'string' },
              description: 'Up to 5 exact important sentences quoted from the source text.',
            },
            factsAndDates: {
              type: 'array',
              items: { type: 'string' },
              description: 'Explicit dates, numbers, percentages, amounts, or named deadlines from the source (empty array if none).',
            },
            actionItems: {
              type: 'array',
              items: { type: 'string' },
              description: 'Explicit instructions, tasks, or requirements stated in the source (empty array if none).',
            },
            uncertaintyNote: {
              type: 'string',
              description: 'Honest note about missing context, ambiguities, or limits of extracting from this text (empty string if clear and complete).',
            },
          },
          required: [
            'title',
            'overview',
            'headings',
            'keyPoints',
            'importantSentences',
            'factsAndDates',
            'actionItems',
            'uncertaintyNote',
          ],
        },
      },
      generation_config: {
        thinking_level: 'minimal',
      },
      store: false,
    });

    const data = extractJsonObject(interaction.output_text);

    return {
      title: typeof data.title === 'string' ? data.title.trim() : 'Key Reading Outline',
      overview: typeof data.overview === 'string' ? data.overview.trim() : '',
      headings: Array.isArray(data.headings)
        ? data.headings
            .filter(
              (entry): entry is KeyReadingSection =>
                Boolean(entry) &&
                typeof entry === 'object' &&
                typeof (entry as KeyReadingSection).heading === 'string' &&
                typeof (entry as KeyReadingSection).summary === 'string'
            )
            .slice(0, 8)
        : [],
      keyPoints: cleanStringArray(data.keyPoints, 10),
      importantSentences: cleanStringArray(data.importantSentences, 6),
      factsAndDates: cleanStringArray(data.factsAndDates, 10),
      actionItems: cleanStringArray(data.actionItems, 8),
      uncertaintyNote: typeof data.uncertaintyNote === 'string' ? data.uncertaintyNote.trim() : '',
      focus,
      language: lang.code,
      provider: 'Google Gemini',
      model: AI_MODEL,
    };
  } catch (error) {
    throw mapProviderError(error);
  }
}
