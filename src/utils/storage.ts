/**
 * Safe browser LocalStorage persistence helpers with schema validation
 * and graceful fallback when storage is disabled, invalid, or full.
 */
import {
  DEFAULT_SETTINGS,
  FALLBACK_LIMITS,
  type AppSettings,
  type Conversation,
  type ThinkingLevel,
  type UsageLogEntry,
} from '../types/chat';

export const STORAGE_KEYS = {
  conversations: 'chatflow_conversations_v1',
  settings: 'chatflow_settings_v1',
  usage: 'chatflow_usage_v1',
  sidebarOpen: 'chatflow_sidebar_open_v1',
} as const;

const MAX_USAGE_LOGS = 500;
const VALID_THINKING_LEVELS: ThinkingLevel[] = ['minimal', 'low', 'medium', 'high'];

export interface StorageReadResult<T> {
  data: T;
  available: boolean;
  error?: string;
}

export function isLocalStorageAvailable(): boolean {
  try {
    const testKey = '__chatflow_storage_probe__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

function safeReadJson<T>(key: string, fallback: T): StorageReadResult<T> {
  if (typeof window === 'undefined' || !isLocalStorageAvailable()) {
    return { data: fallback, available: false, error: 'Browser LocalStorage is unavailable.' };
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return { data: fallback, available: true };
    const parsed = JSON.parse(raw) as T;
    return { data: parsed, available: true };
  } catch {
    return {
      data: fallback,
      available: true,
      error: `Stored data for "${key}" could not be read and was safely reset.`,
    };
  }
}

export function safeWriteJson<T>(key: string, value: T): { ok: boolean; error?: string } {
  if (typeof window === 'undefined' || !isLocalStorageAvailable()) {
    return { ok: false, error: 'Browser LocalStorage is unavailable in this session.' };
  }
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Unable to save to browser storage. Storage quota may be full.',
    };
  }
}

function isValidMessage(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const m = value as Record<string, unknown>;
  return (
    typeof m.id === 'string' &&
    (m.role === 'user' || m.role === 'model') &&
    typeof m.content === 'string' &&
    typeof m.timestamp === 'string'
  );
}

function isValidConversation(value: unknown): value is Conversation {
  if (!value || typeof value !== 'object') return false;
  const c = value as Record<string, unknown>;
  return (
    typeof c.id === 'string' &&
    typeof c.title === 'string' &&
    typeof c.createdAt === 'string' &&
    typeof c.updatedAt === 'string' &&
    Array.isArray(c.messages) &&
    c.messages.every(isValidMessage)
  );
}

export function loadConversations(): StorageReadResult<Conversation[]> {
  const result = safeReadJson<unknown>(STORAGE_KEYS.conversations, []);
  if (!Array.isArray(result.data)) {
    return { data: [], available: result.available, error: result.error };
  }
  const valid = result.data.filter(isValidConversation);
  valid.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  return { data: valid, available: result.available, error: result.error };
}

export function saveConversations(conversations: Conversation[]) {
  return safeWriteJson(STORAGE_KEYS.conversations, conversations);
}

export function loadSettings(): StorageReadResult<AppSettings> {
  const result = safeReadJson<unknown>(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
  if (!result.data || typeof result.data !== 'object') {
    return { data: { ...DEFAULT_SETTINGS }, available: result.available, error: result.error };
  }
  const raw = result.data as Record<string, unknown>;
  const temperature =
    typeof raw.temperature === 'number' && Number.isFinite(raw.temperature)
      ? Math.min(FALLBACK_LIMITS.temperature.max, Math.max(FALLBACK_LIMITS.temperature.min, raw.temperature))
      : DEFAULT_SETTINGS.temperature;
  const maxOutputTokens =
    typeof raw.maxOutputTokens === 'number' && Number.isFinite(raw.maxOutputTokens)
      ? Math.round(
          Math.min(
            FALLBACK_LIMITS.maxOutputTokens.max,
            Math.max(FALLBACK_LIMITS.maxOutputTokens.min, raw.maxOutputTokens)
          )
        )
      : DEFAULT_SETTINGS.maxOutputTokens;
  const thinkingLevel: ThinkingLevel =
    typeof raw.thinkingLevel === 'string' &&
    VALID_THINKING_LEVELS.includes(raw.thinkingLevel as ThinkingLevel)
      ? (raw.thinkingLevel as ThinkingLevel)
      : DEFAULT_SETTINGS.thinkingLevel;

  return {
    available: result.available,
    error: result.error,
    data: {
      model: typeof raw.model === 'string' && raw.model.trim() ? raw.model : DEFAULT_SETTINGS.model,
      temperature,
      maxOutputTokens,
      thinkingLevel,
      systemInstruction:
        typeof raw.systemInstruction === 'string'
          ? raw.systemInstruction
          : DEFAULT_SETTINGS.systemInstruction,
    },
  };
}

export function saveSettings(settings: AppSettings) {
  return safeWriteJson(STORAGE_KEYS.settings, settings);
}

function isValidUsageEntry(value: unknown): value is UsageLogEntry {
  if (!value || typeof value !== 'object') return false;
  const u = value as Record<string, unknown>;
  return (
    typeof u.id === 'string' &&
    typeof u.timestamp === 'string' &&
    typeof u.conversationId === 'string' &&
    typeof u.conversationTitle === 'string' &&
    typeof u.model === 'string' &&
    typeof u.available === 'boolean'
  );
}

export function loadUsageLogs(): StorageReadResult<UsageLogEntry[]> {
  const result = safeReadJson<unknown>(STORAGE_KEYS.usage, []);
  if (!Array.isArray(result.data)) {
    return { data: [], available: result.available, error: result.error };
  }
  const valid = result.data.filter(isValidUsageEntry);
  return { data: valid.slice(0, MAX_USAGE_LOGS), available: result.available, error: result.error };
}

export function saveUsageLogs(entries: UsageLogEntry[]) {
  return safeWriteJson(STORAGE_KEYS.usage, entries.slice(0, MAX_USAGE_LOGS));
}

export function loadSidebarPreference(): boolean {
  const result = safeReadJson<unknown>(STORAGE_KEYS.sidebarOpen, true);
  return typeof result.data === 'boolean' ? result.data : true;
}

export function saveSidebarPreference(isOpen: boolean) {
  return safeWriteJson(STORAGE_KEYS.sidebarOpen, isOpen);
}
