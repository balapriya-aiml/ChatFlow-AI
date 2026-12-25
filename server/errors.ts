/**
 * Structured error definitions and safe user-facing error mapper.
 * Never exposes API keys, environment variables, or internal stack traces.
 */

export type ApiErrorCode =
  | 'MISSING_API_KEY'
  | 'INVALID_API_KEY'
  | 'RATE_LIMIT'
  | 'UNSUPPORTED_MODEL'
  | 'VALIDATION_ERROR'
  | 'NETWORK_ERROR'
  | 'EMPTY_RESPONSE'
  | 'API_REQUEST_FAILED'
  | 'SERVER_ERROR';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ApiErrorCode;
  public readonly retryable: boolean;

  constructor(options: {
    message: string;
    statusCode: number;
    code: ApiErrorCode;
    retryable?: boolean;
  }) {
    super(options.message);
    this.name = 'AppError';
    this.statusCode = options.statusCode;
    this.code = options.code;
    this.retryable = Boolean(options.retryable);
  }
}

export interface ApiErrorResponse {
  error: {
    code: ApiErrorCode;
    message: string;
    retryable: boolean;
  };
}

export function toErrorResponse(err: AppError): ApiErrorResponse {
  return {
    error: {
      code: err.code,
      message: err.message,
      retryable: err.retryable,
    },
  };
}

/**
 * Converts unknown errors from the Gemini SDK or runtime into safe AppError objects.
 */
export function mapUpstreamError(err: unknown): AppError {
  if (err instanceof AppError) {
    return err;
  }

  const rawStatus =
    typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status: unknown }).status === 'number'
      ? (err as { status: number }).status
      : undefined;

  const rawMessage =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : '';

  const lower = rawMessage.toLowerCase();

  if (
    rawStatus === 401 ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('invalid api key') ||
    (rawStatus === 403 && lower.includes('key'))
  ) {
    return new AppError({
      code: 'INVALID_API_KEY',
      statusCode: 401,
      message: 'The server API credentials were rejected. Please check the configured GEMINI_API_KEY in Settings > Secrets.',
      retryable: false,
    });
  }

  if (rawStatus === 403 || lower.includes('permission_denied')) {
    return new AppError({
      code: 'INVALID_API_KEY',
      statusCode: 403,
      message: 'Access to this Gemini model was denied. Verify that your configured API key has permission to use the selected model.',
      retryable: false,
    });
  }

  if (rawStatus === 429 || lower.includes('resource_exhausted') || lower.includes('rate limit') || lower.includes('quota')) {
    return new AppError({
      code: 'RATE_LIMIT',
      statusCode: 429,
      message: 'The Gemini API rate limit or quota has been reached. Please wait a moment and try again.',
      retryable: true,
    });
  }

  if (rawStatus === 404 || (lower.includes('model') && lower.includes('not found'))) {
    return new AppError({
      code: 'UNSUPPORTED_MODEL',
      statusCode: 400,
      message: 'The selected Gemini model is currently unavailable. Please choose another supported model in Settings.',
      retryable: false,
    });
  }

  if (
    lower.includes('fetch failed') ||
    lower.includes('econnreset') ||
    lower.includes('enotfound') ||
    lower.includes('etimedout') ||
    lower.includes('network')
  ) {
    return new AppError({
      code: 'NETWORK_ERROR',
      statusCode: 503,
      message: 'Unable to reach the Gemini API due to a network issue. Please check connectivity and try again.',
      retryable: true,
    });
  }

  if (rawStatus === 400 || lower.includes('invalid_argument')) {
    return new AppError({
      code: 'VALIDATION_ERROR',
      statusCode: 400,
      message: 'The request could not be processed with the current parameters. Review your message or model settings and try again.',
      retryable: false,
    });
  }

  if (rawStatus && rawStatus >= 500) {
    return new AppError({
      code: 'API_REQUEST_FAILED',
      statusCode: 502,
      message: 'The Gemini service encountered a temporary error. Please retry your message.',
      retryable: true,
    });
  }

  return new AppError({
    code: 'SERVER_ERROR',
    statusCode: 500,
    message: 'An unexpected error occurred while generating the response. Please try again.',
    retryable: true,
  });
}
