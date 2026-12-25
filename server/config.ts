/**
 * Server configuration and supported Gemini model catalog.
 * Only non-deprecated, currently supported models are exposed here.
 */

export type SupportedModelId =
  | 'gemini-helium'
  | 'gemini-3.5-flash-lite'
  | 'gemini-4-hydrogen';

export type ThinkingLevelOption = 'minimal' | 'low' | 'medium' | 'high';

export interface ServerModelDefinition {
  id: SupportedModelId;
  name: string;
  description: string;
  defaultThinkingLevel: ThinkingLevelOption;
  supportedThinkingLevels: ThinkingLevelOption[];
  supportsTemperature: boolean;
  recommendedFor: string;
  isDefault?: boolean;
}

export const SUPPORTED_MODELS: ServerModelDefinition[] = [
  {
    id: 'gemini-helium',
    name: 'Gemini Helium',
    description: 'Balanced speed, clarity, and reasoning for everyday conversations, study help, and technical explanations.',
    defaultThinkingLevel: 'medium',
    supportedThinkingLevels: ['minimal', 'low', 'medium', 'high'],
    supportsTemperature: false,
    recommendedFor: 'General Q&A, writing & tutoring',
    isDefault: true,
  },
  {
    id: 'gemini-3.5-flash-lite',
    name: 'Gemini 3.5 Flash Lite',
    description: 'Lightweight, low-latency model ideal for quick lookups, concise summaries, and direct answers.',
    defaultThinkingLevel: 'minimal',
    supportedThinkingLevels: ['minimal', 'low', 'medium', 'high'],
    supportsTemperature: true,
    recommendedFor: 'Fast summaries & short replies',
  },
  {
    id: 'gemini-4-hydrogen',
    name: 'Gemini 4 Hydrogen',
    description: 'Capable reasoning model tailored for structured problem solving, debugging, and multi-step explanations.',
    defaultThinkingLevel: 'medium',
    supportedThinkingLevels: ['low', 'medium', 'high'],
    supportsTemperature: false,
    recommendedFor: 'Coding, debugging & analysis',
  },
];

export const DEFAULT_MODEL_ID: SupportedModelId = 'gemini-helium';

export const DEFAULT_SYSTEM_INSTRUCTION =
  'You are ChatFlow AI, a helpful, clear, and thoughtful assistant. Answer accurately using well-structured Markdown when helpful, explain reasoning plainly, and stay grounded in the conversation context.';

export const PARAMETER_LIMITS = {
  temperature: { min: 0, max: 2, default: 0.7 },
  maxOutputTokens: { min: 256, max: 8192, default: 2048 },
  systemInstructionMaxLength: 4000,
  messageMaxLength: 16000,
  maxConversationMessages: 100,
} as const;

export function getModelDefinition(modelId: string): ServerModelDefinition | undefined {
  return SUPPORTED_MODELS.find((m) => m.id === modelId);
}

export function getServerConfig() {
  const port = Number(process.env.PORT) || 3000;
  const isProduction = process.env.NODE_ENV === 'production';
  const hasApiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
  return { port, isProduction, hasApiKey };
}
