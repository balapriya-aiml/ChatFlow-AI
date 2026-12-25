/**
 * Frontend API client for communicating with the secure Express backend.
 * The Gemini API key is never referenced or stored in browser code.
 */
import type {
  AppSettings,
  ChatApiResponse,
  MessageRole,
  ModelsApiResponse,
} from '../types/chat';

export class ApiClientError extends Error {
  public readonly code: string;
  public readonly status: number;
  public readonly retryable: boolean;

  constructor(options: { message: string; code: string; status: number; retryable: boolean }) {
    super(options.message);
    this.name = 'ApiClientError';
    this.code = options.code;
    this.status = options.status;
    this.retryable = options.retryable;
  }
}

export interface SendChatRequest {
  messages: Array<{ role: MessageRole; content: string }>;
  settings: AppSettings;
  signal?: AbortSignal;
}

export async function fetchModelsCatalog(): Promise<ModelsApiResponse> {
  const response = await fetch('/api/models', {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new ApiClientError({
      code: 'MODELS_FETCH_FAILED',
      status: response.status,
      message: 'Unable to load available Gemini models from the server.',
      retryable: true,
    });
  }

  return (await response.json()) as ModelsApiResponse;
}

export async function sendChatMessage(request: SendChatRequest): Promise<ChatApiResponse> {
  let response: Response;
  try {
    response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        messages: request.messages,
        systemInstruction: request.settings.systemInstruction,
        config: {
          model: request.settings.model,
          temperature: request.settings.temperature,
          maxOutputTokens: request.settings.maxOutputTokens,
          thinkingLevel: request.settings.thinkingLevel,
        },
      }),
      signal: request.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new ApiClientError({
      code: 'NETWORK_ERROR',
      status: 0,
      message: 'Could not reach the ChatFlow AI backend. Check your connection and try again.',
      retryable: true,
    });
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    const apiErr =
      body && typeof body === 'object' && 'error' in body
        ? (body as { error?: { code?: string; message?: string; retryable?: boolean } }).error
        : undefined;

    throw new ApiClientError({
      code: apiErr?.code || 'API_REQUEST_FAILED',
      status: response.status,
      message: apiErr?.message || 'The request failed. Please try again.',
      retryable: apiErr?.retryable ?? response.status >= 500,
    });
  }

  return body as ChatApiResponse;
}
