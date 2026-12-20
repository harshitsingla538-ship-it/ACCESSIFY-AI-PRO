export interface ApiResult<T> {
  ok: true;
  data: T;
}

export interface ApiFailure {
  ok: false;
  status: number;
  code: string;
  message: string;
}

export async function postJsonWithTimeout<T>(
  url: string,
  payload: unknown,
  timeoutMs = 35000
): Promise<ApiResult<T> | ApiFailure> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }

    if (!response.ok) {
      const errorObj = (body as { error?: { code?: string; message?: string } } | null)?.error;
      return {
        ok: false,
        status: response.status,
        code: errorObj?.code || 'REQUEST_FAILED',
        message:
          errorObj?.message ||
          `The server returned an error (HTTP ${response.status}). Your input has been preserved—please try again.`,
      };
    }

    return { ok: true, data: body as T };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return {
        ok: false,
        status: 408,
        code: 'TIMEOUT',
        message:
          'The request timed out before the server responded. Your input has been preserved—please retry.',
      };
    }
    return {
      ok: false,
      status: 0,
      code: 'NETWORK_ERROR',
      message:
        'Could not reach the server. Check your internet connection and retry—your input has been preserved.',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export const TEXT_FILE_ACCEPT = '.txt,.md,.csv,.json,text/plain,text/markdown,text/csv,application/json';
const MAX_TEXT_FILE_BYTES = 200 * 1024;

export async function readTextDocumentFile(
  file: File
): Promise<{ ok: true; text: string; name: string } | { ok: false; message: string }> {
  const allowedExt = /\.(txt|md|csv|json)$/i.test(file.name);
  const allowedMime =
    file.type.startsWith('text/') || file.type === 'application/json' || file.type === '';

  if (!allowedExt && !allowedMime) {
    return {
      ok: false,
      message: 'Unsupported document format. Upload a plain text (.txt, .md, .csv, or .json) file.',
    };
  }

  if (file.size === 0) {
    return { ok: false, message: 'The selected file is empty.' };
  }

  if (file.size > MAX_TEXT_FILE_BYTES) {
    return {
      ok: false,
      message: 'This text file exceeds 200 KB. Please upload a shorter excerpt or paste the section you need.',
    };
  }

  try {
    const raw = await file.text();
    const normalized = raw.replace(/\r\n/g, '\n').trim();
    if (!normalized) {
      return { ok: false, message: 'No readable text was found inside this file.' };
    }
    return { ok: true, text: normalized, name: file.name };
  } catch {
    return { ok: false, message: 'Could not read the uploaded file.' };
  }
}
