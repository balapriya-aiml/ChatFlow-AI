/**
 * Shared frontend TypeScript interfaces for ChatFlow AI.
 */

export type MessageRole = 'user' | 'model';

export type ThinkingLevel = 'minimal' | 'low' | 'medium' | 'high';

export type ActivePage = 'dashboard' | 'chat' | 'history' | 'settings' | 'analytics' | 'about';

export interface TokenUsage {
  inputTokens: number | null;
  outputTokens: number | null;
  thoughtTokens: number | null;
  totalTokens: number | null;
  available: boolean;
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: string;
  model?: string;
  modelName?: string;
  usage?: TokenUsage;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface ModelDefinition {
  id: string;
  name: string;
  description: string;
  defaultThinkingLevel: ThinkingLevel;
  supportedThinkingLevels: ThinkingLevel[];
  supportsTemperature: boolean;
  recommendedFor: string;
  isDefault?: boolean;
}

export interface ParameterLimits {
  temperature: { min: number; max: number; default: number };
  maxOutputTokens: { min: number; max: number; default: number };
  systemInstructionMaxLength: number;
  messageMaxLength: number;
  maxConversationMessages: number;
}

export interface AppSettings {
  model: string;
  temperature: number;
  maxOutputTokens: number;
  thinkingLevel: ThinkingLevel;
  systemInstruction: string;
}

export interface UsageLogEntry {
  id: string;
  timestamp: string;
  conversationId: string;
  conversationTitle: string;
  model: string;
  modelName: string;
  inputTokens: number | null;
  outputTokens: number | null;
  thoughtTokens: number | null;
  totalTokens: number | null;
  available: boolean;
}

export interface ChatApiResponse {
  content: string;
  model: string;
  modelName: string;
  usage: TokenUsage;
  appliedConfig: {
    model: string;
    maxOutputTokens: number;
    thinkingLevel: ThinkingLevel;
    temperatureRequested: number;
    temperatureApplied: boolean;
    temperatureNote: string | null;
  };
  timestamp: string;
}

export interface ModelsApiResponse {
  models: ModelDefinition[];
  defaultModel: string;
  defaultSystemInstruction: string;
  limits: ParameterLimits;
}

export interface ChatErrorState {
  code: string;
  message: string;
  retryable: boolean;
  conversationId: string;
  action: 'send' | 'regenerate';
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export interface SuggestedPrompt {
  id: string;
  title: string;
  description: string;
  prompt: string;
}

export const DEFAULT_SYSTEM_INSTRUCTION =
  'You are ChatFlow AI, a helpful, clear, and thoughtful assistant. Answer accurately using well-structured Markdown when helpful, explain reasoning plainly, and stay grounded in the conversation context.';

export const FALLBACK_MODELS: ModelDefinition[] = [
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

export const FALLBACK_LIMITS: ParameterLimits = {
  temperature: { min: 0, max: 2, default: 0.7 },
  maxOutputTokens: { min: 256, max: 8192, default: 2048 },
  systemInstructionMaxLength: 4000,
  messageMaxLength: 16000,
  maxConversationMessages: 100,
};

export const DEFAULT_SETTINGS: AppSettings = {
  model: 'gemini-helium',
  temperature: 0.7,
  maxOutputTokens: 2048,
  thinkingLevel: 'medium',
  systemInstruction: DEFAULT_SYSTEM_INSTRUCTION,
};

export const INSTRUCTION_PRESETS: Array<{ label: string; text: string }> = [
  {
    label: 'Simple language',
    text: 'Explain everything in simple, beginner-friendly language. Avoid unnecessary jargon and define any technical term you introduce.',
  },
  {
    label: 'Short & direct',
    text: 'Give short, direct, and well-organized answers. Lead with the key answer immediately and avoid filler.',
  },
  {
    label: 'Professional tone',
    text: 'Respond in a clear, structured, and professional tone suitable for academic or workplace documentation.',
  },
  {
    label: 'Detailed technical',
    text: 'Provide detailed technical explanations covering core concepts, trade-offs, edge cases, and practical implementation notes.',
  },
  {
    label: 'Example-driven',
    text: 'Always use concrete real-world examples or concise code snippets when explaining concepts.',
  },
];

export const SUGGESTED_PROMPTS: SuggestedPrompt[] = [
  {
    id: 'tech-concept',
    title: 'Explain a technical concept',
    description: 'Break down complex ideas into clear steps',
    prompt: 'Explain how REST APIs work, including HTTP methods, status codes, and a simple real-world example.',
  },
  {
    id: 'python-code',
    title: 'Help me write Python code',
    description: 'Draft clean, well-commented Python functions',
    prompt: 'Write a clean Python function that validates email addresses using regular expressions, with clear comments and example test cases.',
  },
  {
    id: 'summarize-topic',
    title: 'Summarize a topic',
    description: 'Distill a broad subject into key takeaways',
    prompt: 'Summarize the core differences between supervised, unsupervised, and reinforcement learning in a concise comparison table.',
  },
  {
    id: 'project-ideas',
    title: 'Generate project ideas',
    description: 'Explore practical software project directions',
    prompt: 'Suggest 5 practical final-year computer science project ideas involving web development and Large Language Model APIs.',
  },
  {
    id: 'explain-error',
    title: 'Explain a programming error',
    description: 'Understand root causes and how to fix bugs',
    prompt: 'Explain what a TypeError: Cannot read properties of undefined error means in JavaScript and show 3 safe ways to prevent it.',
  },
  {
    id: 'interview-prep',
    title: 'Help me prepare for an interview',
    description: 'Practice structured answers and key topics',
    prompt: 'Give me 5 common software engineering interview questions on APIs and databases, along with brief guidance on what strong answers cover.',
  },
];
