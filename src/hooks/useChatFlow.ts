/**
 * Central state management hook for ChatFlow AI.
 * Coordinates conversations, LocalStorage persistence, model settings,
 * custom instructions, real token usage logging, and error handling.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiClientError, fetchModelsCatalog, sendChatMessage } from '../services/apiClient';
import {
  DEFAULT_SETTINGS,
  DEFAULT_SYSTEM_INSTRUCTION,
  FALLBACK_LIMITS,
  FALLBACK_MODELS,
  type ActivePage,
  type AppSettings,
  type ChatErrorState,
  type ChatMessage,
  type Conversation,
  type ModelDefinition,
  type ParameterLimits,
  type ToastMessage,
  type UsageLogEntry,
} from '../types/chat';
import { createId, generateConversationTitle } from '../utils/format';
import {
  loadConversations,
  loadSidebarPreference,
  loadSettings,
  loadUsageLogs,
  saveConversations,
  saveSidebarPreference,
  saveSettings,
  saveUsageLogs,
} from '../utils/storage';

export function useChatFlow() {
  const initialConversations = useMemo(() => loadConversations(), []);
  const initialSettings = useMemo(() => loadSettings(), []);
  const initialUsage = useMemo(() => loadUsageLogs(), []);

  const [conversations, setConversations] = useState<Conversation[]>(initialConversations.data);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<ActivePage>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');

  const [models, setModels] = useState<ModelDefinition[]>(FALLBACK_MODELS);
  const [limits, setLimits] = useState<ParameterLimits>(FALLBACK_LIMITS);
  const [defaultSystemInstruction, setDefaultSystemInstruction] = useState(DEFAULT_SYSTEM_INSTRUCTION);
  const [settings, setSettings] = useState<AppSettings>(initialSettings.data);
  const [usageLogs, setUsageLogs] = useState<UsageLogEntry[]>(initialUsage.data);

  const [storageAvailable] = useState<boolean>(
    initialConversations.available && initialSettings.available && initialUsage.available
  );

  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) return false;
    return loadSidebarPreference();
  });

  const [isLoading, setIsLoading] = useState(false);
  const [errorState, setErrorState] = useState<ChatErrorState | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [composerDraft, setComposerDraft] = useState('');

  const abortControllerRef = useRef<AbortController | null>(null);

  const pushToast = useCallback((type: ToastMessage['type'], text: string) => {
    const id = createId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Load supported models from backend catalog so UI always matches server validation
  useEffect(() => {
    let active = true;
    fetchModelsCatalog()
      .then((catalog) => {
        if (!active) return;
        if (catalog.models.length > 0) {
          setModels(catalog.models);
          setSettings((prev) => {
            const exists = catalog.models.some((m) => m.id === prev.model);
            if (exists) return prev;
            const fallbackModel = catalog.models.find((m) => m.id === catalog.defaultModel) ?? catalog.models[0];
            return {
              ...prev,
              model: fallbackModel.id,
              thinkingLevel: fallbackModel.defaultThinkingLevel,
            };
          });
        }
        setLimits(catalog.limits);
        setDefaultSystemInstruction(catalog.defaultSystemInstruction);
      })
      .catch(() => {
        // Keep safe fallback catalog matching server defaults
      });

    return () => {
      active = false;
    };
  }, []);

  // Warn once if stored data was unreadable or unavailable
  useEffect(() => {
    if (!storageAvailable) {
      pushToast('info', 'LocalStorage is unavailable. Conversations will only stay for this session.');
    }
  }, [storageAvailable, pushToast]);

  // Persist changes to LocalStorage
  useEffect(() => {
    if (storageAvailable) {
      saveConversations(conversations);
    }
  }, [conversations, storageAvailable]);

  useEffect(() => {
    if (storageAvailable) {
      saveSettings(settings);
    }
  }, [settings, storageAvailable]);

  useEffect(() => {
    if (storageAvailable) {
      saveUsageLogs(usageLogs);
    }
  }, [usageLogs, storageAvailable]);

  useEffect(() => {
    if (storageAvailable && typeof window !== 'undefined' && window.innerWidth >= 1024) {
      saveSidebarPreference(isSidebarOpen);
    }
  }, [isSidebarOpen, storageAvailable]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId]
  );

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const sorted = [...conversations].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
    if (!q) return sorted;
    return sorted.filter((c) => c.title.toLowerCase().includes(q));
  }, [conversations, searchQuery]);

  const activeModel = useMemo(
    () => models.find((m) => m.id === settings.model) ?? models[0],
    [models, settings.model]
  );

  const appendUsageLog = useCallback(
    (entry: Omit<UsageLogEntry, 'id'>) => {
      setUsageLogs((prev) => [{ ...entry, id: createId('usage') }, ...prev].slice(0, 500));
    },
    []
  );

  const startNewChat = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
    setErrorState(null);
    setActiveConversationId(null);
    setComposerDraft('');
    setActivePage('chat');
  }, []);

  const openConversation = useCallback((conversationId: string) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
    setErrorState(null);
    setActiveConversationId(conversationId);
    setActivePage('chat');
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setIsSidebarOpen(false);
    }
  }, []);

  const navigateTo = useCallback((page: ActivePage) => {
    setActivePage(page);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setIsSidebarOpen(false);
    }
  }, []);

  const executeCompletion = useCallback(
    async (options: {
      conversationId: string;
      conversationTitle: string;
      historyForApi: ChatMessage[];
      action: 'send' | 'regenerate';
      replaceMessageId?: string;
    }) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsLoading(true);
      setErrorState(null);

      try {
        const response = await sendChatMessage({
          messages: options.historyForApi.map((m) => ({ role: m.role, content: m.content })),
          settings,
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        const aiMessage: ChatMessage = {
          id: options.replaceMessageId ?? createId('msg'),
          role: 'model',
          content: response.content,
          timestamp: response.timestamp,
          model: response.model,
          modelName: response.modelName,
          usage: response.usage,
        };

        setConversations((prev) =>
          prev.map((conv) => {
            if (conv.id !== options.conversationId) return conv;
            const updatedMessages = options.replaceMessageId
              ? conv.messages.map((m) => (m.id === options.replaceMessageId ? aiMessage : m))
              : [...conv.messages, aiMessage];
            return {
              ...conv,
              messages: updatedMessages,
              updatedAt: response.timestamp,
            };
          })
        );

        // Log real token metadata from Gemini API response
        appendUsageLog({
          timestamp: response.timestamp,
          conversationId: options.conversationId,
          conversationTitle: options.conversationTitle,
          model: response.model,
          modelName: response.modelName,
          inputTokens: response.usage.inputTokens,
          outputTokens: response.usage.outputTokens,
          thoughtTokens: response.usage.thoughtTokens,
          totalTokens: response.usage.totalTokens,
          available: response.usage.available,
        });

        if (options.action === 'regenerate') {
          pushToast('success', 'Response regenerated.');
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        const message =
          err instanceof ApiClientError
            ? err.message
            : 'Unable to generate a response right now. Please try again.';
        const code = err instanceof ApiClientError ? err.code : 'UNKNOWN_ERROR';
        const retryable = err instanceof ApiClientError ? err.retryable : true;

        setErrorState({
          code,
          message,
          retryable,
          conversationId: options.conversationId,
          action: options.action,
        });
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
          setIsLoading(false);
        }
      }
    },
    [appendUsageLog, pushToast, settings]
  );

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text) {
        pushToast('error', 'Please enter a message before sending.');
        return;
      }
      if (text.length > limits.messageMaxLength) {
        pushToast(
          'error',
          `Message exceeds ${limits.messageMaxLength.toLocaleString()} characters.`
        );
        return;
      }
      if (isLoading) return;

      const now = new Date().toISOString();
      const userMessage: ChatMessage = {
        id: createId('msg'),
        role: 'user',
        content: text,
        timestamp: now,
      };

      let targetId = activeConversationId;
      let targetTitle = '';
      let historyForApi: ChatMessage[] = [];

      const existing = targetId ? conversations.find((c) => c.id === targetId) : undefined;

      if (existing) {
        targetId = existing.id;
        targetTitle = existing.title;
        historyForApi = [...existing.messages, userMessage];

        setConversations((prev) =>
          prev.map((conv) =>
            conv.id === existing.id
              ? {
                  ...conv,
                  messages: [...conv.messages, userMessage],
                  updatedAt: now,
                }
              : conv
          )
        );
      } else {
        const newId = createId('conv');
        targetId = newId;
        targetTitle = generateConversationTitle(text);
        historyForApi = [userMessage];

        const newConversation: Conversation = {
          id: newId,
          title: targetTitle,
          createdAt: now,
          updatedAt: now,
          messages: [userMessage],
        };

        setConversations((prev) => [newConversation, ...prev]);
        setActiveConversationId(newId);
      }

      setActivePage('chat');
      setComposerDraft('');

      await executeCompletion({
        conversationId: targetId,
        conversationTitle: targetTitle,
        historyForApi,
        action: 'send',
      });
    },
    [activeConversationId, conversations, executeCompletion, isLoading, limits.messageMaxLength, pushToast]
  );

  const regenerateLastResponse = useCallback(async () => {
    if (!activeConversation || isLoading) return;
    const msgs = activeConversation.messages;
    if (msgs.length === 0) return;

    const lastMessage = msgs[msgs.length - 1];
    if (lastMessage.role === 'model') {
      const historyWithoutLast = msgs.slice(0, -1);
      if (
        historyWithoutLast.length === 0 ||
        historyWithoutLast[historyWithoutLast.length - 1].role !== 'user'
      ) {
        return;
      }
      await executeCompletion({
        conversationId: activeConversation.id,
        conversationTitle: activeConversation.title,
        historyForApi: historyWithoutLast,
        action: 'regenerate',
        replaceMessageId: lastMessage.id,
      });
    } else if (lastMessage.role === 'user') {
      await executeCompletion({
        conversationId: activeConversation.id,
        conversationTitle: activeConversation.title,
        historyForApi: msgs,
        action: 'send',
      });
    }
  }, [activeConversation, executeCompletion, isLoading]);

  const retryFailedRequest = useCallback(async () => {
    if (!activeConversation || isLoading) return;
    await regenerateLastResponse();
  }, [activeConversation, isLoading, regenerateLastResponse]);

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsLoading(false);
      pushToast('info', 'Request cancelled.');
    }
  }, [pushToast]);

  const renameConversation = useCallback(
    (id: string, newTitle: string) => {
      const cleaned = newTitle.trim();
      if (!cleaned) {
        pushToast('error', 'Conversation title cannot be empty.');
        return false;
      }
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, title: cleaned } : c))
      );
      setUsageLogs((prev) =>
        prev.map((log) => (log.conversationId === id ? { ...log, conversationTitle: cleaned } : log))
      );
      pushToast('success', 'Conversation renamed.');
      return true;
    },
    [pushToast]
  );

  const deleteConversation = useCallback(
    (id: string) => {
      if (activeConversationId === id) {
        if (abortControllerRef.current) {
          abortControllerRef.current.abort();
          abortControllerRef.current = null;
        }
        setIsLoading(false);
        setErrorState(null);
        setActiveConversationId(null);
        setActivePage('dashboard');
      }
      setConversations((prev) => prev.filter((c) => c.id !== id));
      pushToast('success', 'Conversation deleted.');
    },
    [activeConversationId, pushToast]
  );

  const clearConversationMessages = useCallback(
    (id: string) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      setIsLoading(false);
      setErrorState(null);
      const now = new Date().toISOString();
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, messages: [], updatedAt: now } : c))
      );
      pushToast('success', 'Conversation cleared.');
    },
    [pushToast]
  );

  const saveModelSettings = useCallback(
    (next: Partial<AppSettings>) => {
      setSettings((prev) => {
        const merged = { ...prev, ...next };
        const modelDef = models.find((m) => m.id === merged.model) ?? models[0];
        const validThinking = modelDef.supportedThinkingLevels.includes(merged.thinkingLevel)
          ? merged.thinkingLevel
          : modelDef.defaultThinkingLevel;
        return {
          ...merged,
          model: modelDef.id,
          thinkingLevel: validThinking,
          temperature: Math.min(limits.temperature.max, Math.max(limits.temperature.min, merged.temperature)),
          maxOutputTokens: Math.round(
            Math.min(
              limits.maxOutputTokens.max,
              Math.max(limits.maxOutputTokens.min, merged.maxOutputTokens)
            )
          ),
        };
      });
      pushToast('success', 'Settings saved to browser storage.');
    },
    [limits, models, pushToast]
  );

  const resetModelSettings = useCallback(() => {
    const defaultModel = models.find((m) => m.isDefault) ?? models[0];
    setSettings((prev) => ({
      ...prev,
      model: defaultModel.id,
      temperature: limits.temperature.default,
      maxOutputTokens: limits.maxOutputTokens.default,
      thinkingLevel: defaultModel.defaultThinkingLevel,
    }));
    pushToast('info', 'Model settings reset to defaults.');
  }, [limits, models, pushToast]);

  const resetInstructions = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      systemInstruction: defaultSystemInstruction,
    }));
    pushToast('info', 'Instructions reset to default.');
  }, [defaultSystemInstruction, pushToast]);

  const clearUsageHistory = useCallback(() => {
    setUsageLogs([]);
    pushToast('success', 'Usage history cleared.');
  }, [pushToast]);

  return {
    conversations,
    filteredConversations,
    activeConversation,
    activeConversationId,
    activePage,
    searchQuery,
    setSearchQuery,
    models,
    activeModel,
    limits,
    defaultSystemInstruction,
    settings,
    usageLogs,
    storageAvailable,
    isSidebarOpen,
    setIsSidebarOpen,
    isLoading,
    errorState,
    setErrorState,
    toasts,
    pushToast,
    dismissToast,
    composerDraft,
    setComposerDraft,
    startNewChat,
    openConversation,
    navigateTo,
    sendMessage,
    regenerateLastResponse,
    retryFailedRequest,
    stopGeneration,
    renameConversation,
    deleteConversation,
    clearConversationMessages,
    saveModelSettings,
    resetModelSettings,
    resetInstructions,
    clearUsageHistory,
  };
}
