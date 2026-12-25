/**
 * Server-side Google Gemini API integration service using the official @google/genai SDK
 * via the Interactions API (ai.interactions.create).
 */
import { GoogleGenAI } from '@google/genai';
import {
  DEFAULT_SYSTEM_INSTRUCTION,
  getModelDefinition,
  getServerConfig,
  type ThinkingLevelOption,
} from '../config.ts';
import { AppError, mapUpstreamError } from '../errors.ts';
import type { ChatRequestPayload } from '../schemas.ts';

export interface TokenUsageResult {
  inputTokens: number | null;
  outputTokens: number | null;
  thoughtTokens: number | null;
  totalTokens: number | null;
  available: boolean;
}

export interface ChatCompletionResult {
  content: string;
  model: string;
  modelName: string;
  usage: TokenUsageResult;
  appliedConfig: {
    model: string;
    maxOutputTokens: number;
    thinkingLevel: ThinkingLevelOption;
    temperatureRequested: number;
    temperatureApplied: boolean;
    temperatureNote: string | null;
  };
  timestamp: string;
}

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey: string | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AppError({
      code: 'MISSING_API_KEY',
      statusCode: 503,
      message:
        'Gemini API is not configured on the server yet. Add GEMINI_API_KEY in the server environment (Settings > Secrets) and retry.',
      retryable: false,
    });
  }

  // Recreate client only if environment key changes between requests
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedApiKey = apiKey;
  }

  return cachedClient;
}

/**
 * Extracts real token counts from the Gemini Interaction usage object.
 * Never invents or estimates token counts if metadata is omitted.
 */
function extractUsage(rawUsage: unknown): TokenUsageResult {
  if (!rawUsage || typeof rawUsage !== 'object') {
    return {
      inputTokens: null,
      outputTokens: null,
      thoughtTokens: null,
      totalTokens: null,
      available: false,
    };
  }

  const u = rawUsage as Record<string, unknown>;
  const inputTokens = typeof u.total_input_tokens === 'number' && Number.isFinite(u.total_input_tokens)
    ? u.total_input_tokens
    : null;
  const outputTokens = typeof u.total_output_tokens === 'number' && Number.isFinite(u.total_output_tokens)
    ? u.total_output_tokens
    : null;
  const thoughtTokens = typeof u.total_thought_tokens === 'number' && Number.isFinite(u.total_thought_tokens)
    ? u.total_thought_tokens
    : null;
  const totalTokens = typeof u.total_tokens === 'number' && Number.isFinite(u.total_tokens)
    ? u.total_tokens
    : null;

  const available =
    inputTokens !== null || outputTokens !== null || totalTokens !== null;

  return {
    inputTokens,
    outputTokens,
    thoughtTokens,
    totalTokens,
    available,
  };
}

/**
 * Converts client chat history into Interactions API turn steps while preserving
 * proper user/model role semantics and full conversation context.
 */
function buildInteractionInput(messages: ChatRequestPayload['messages']) {
  if (messages.length === 1) {
    return messages[0].content;
  }

  return messages.map((msg) => {
    if (msg.role === 'user') {
      return {
        type: 'user_input' as const,
        content: [{ type: 'text' as const, text: msg.content }],
      };
    }
    return {
      type: 'model_output' as const,
      content: [{ type: 'text' as const, text: msg.content }],
    };
  });
}

function isRetryableTransientError(err: unknown): boolean {
  const mapped = mapUpstreamError(err);
  return mapped.code === 'NETWORK_ERROR' || mapped.code === 'API_REQUEST_FAILED';
}

export async function generateChatCompletion(
  payload: ChatRequestPayload
): Promise<ChatCompletionResult> {
  const modelDef = getModelDefinition(payload.config.model);
  if (!modelDef) {
    throw new AppError({
      code: 'UNSUPPORTED_MODEL',
      statusCode: 400,
      message: `The model "${payload.config.model}" is not supported. Please select a valid model in Settings.`,
      retryable: false,
    });
  }

  const ai = getGeminiClient();

  const requestedThinking = payload.config.thinkingLevel;
  const resolvedThinking: ThinkingLevelOption =
    requestedThinking && modelDef.supportedThinkingLevels.includes(requestedThinking)
      ? requestedThinking
      : modelDef.defaultThinkingLevel;

  const systemInstruction =
    payload.systemInstruction && payload.systemInstruction.trim().length > 0
      ? payload.systemInstruction.trim()
      : DEFAULT_SYSTEM_INSTRUCTION;

  const generationConfig: {
    max_output_tokens: number;
    thinking_level: ThinkingLevelOption;
    temperature?: number;
  } = {
    max_output_tokens: payload.config.maxOutputTokens,
    thinking_level: resolvedThinking,
  };

  let temperatureApplied = false;
  let temperatureNote: string | null = null;

  if (modelDef.supportsTemperature) {
    generationConfig.temperature = payload.config.temperature;
    temperatureApplied = true;
  } else {
    temperatureNote = `${modelDef.name} uses adaptive decoding; temperature is saved as a preference while thinking level controls reasoning depth.`;
  }

  const input = buildInteractionInput(payload.messages);

  const maxAttempts = 2;
  let lastError: unknown = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: modelDef.id,
        input,
        system_instruction: systemInstruction,
        generation_config: generationConfig,
        store: false,
      });

      const content = interaction.output_text?.trim();
      if (!content) {
        throw new AppError({
          code: 'EMPTY_RESPONSE',
          statusCode: 502,
          message:
            'The model returned an empty response. Try increasing Maximum Output Tokens in Settings or rephrasing your message.',
          retryable: true,
        });
      }

      const usage = extractUsage(interaction.usage);

      return {
        content,
        model: modelDef.id,
        modelName: modelDef.name,
        usage,
        appliedConfig: {
          model: modelDef.id,
          maxOutputTokens: payload.config.maxOutputTokens,
          thinkingLevel: resolvedThinking,
          temperatureRequested: payload.config.temperature,
          temperatureApplied,
          temperatureNote,
        },
        timestamp: new Date().toISOString(),
      };
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts && isRetryableTransientError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
        continue;
      }
      break;
    }
  }

  const mapped = mapUpstreamError(lastError);
  if (!getServerConfig().isProduction) {
    // Log only non-sensitive error classification in development
    console.error(`[ChatFlow API] Request failed (${mapped.code}, HTTP ${mapped.statusCode})`);
  }
  throw mapped;
}
