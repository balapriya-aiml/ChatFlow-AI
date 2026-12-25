/**
 * Spacious, distraction-free AI conversation interface with smooth auto-scrolling,
 * clean typing indicator, retryable error banner, and elevated bottom composer.
 */
import { useEffect, useRef } from 'react';
import { AlertCircle, RefreshCw, X } from 'lucide-react';
import { ChatInput } from '../components/ChatInput';
import { Logo } from '../components/Logo';
import { MessageItem } from '../components/MessageItem';
import {
  SUGGESTED_PROMPTS,
  type ChatErrorState,
  type Conversation,
} from '../types/chat';

interface ChatViewProps {
  conversation: Conversation | null;
  composerValue: string;
  onComposerChange: (val: string) => void;
  onSendMessage: (text: string) => void;
  onRegenerate: () => void;
  onRetry: () => void;
  onStopGeneration: () => void;
  onDismissError: () => void;
  onCopySuccess: () => void;
  isLoading: boolean;
  errorState: ChatErrorState | null;
  modelName: string;
  maxLength: number;
}

export function ChatView({
  conversation,
  composerValue,
  onComposerChange,
  onSendMessage,
  onRegenerate,
  onRetry,
  onStopGeneration,
  onDismissError,
  onCopySuccess,
  isLoading,
  errorState,
  modelName,
  maxLength,
}: ChatViewProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const messages = conversation?.messages ?? [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isLoading, errorState]);

  let lastModelIndex = -1;
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === 'model') {
      lastModelIndex = i;
      break;
    }
  }

  const relevantError =
    errorState && (!conversation || errorState.conversationId === conversation.id)
      ? errorState
      : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-white">
      <div className="flex-1 overflow-y-auto px-4 py-7 sm:px-6 sm:py-10">
        <div className="mx-auto max-w-[780px]">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center sm:py-20">
              <Logo className="h-10 w-10" />
              <h2 className="mt-4 text-xl font-semibold tracking-tight text-slate-900">
                Start a new conversation
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
                Ask anything below. This conversation maintains its own independent history and
                uses your active model and custom instructions.
              </p>

              <div className="mt-8 grid w-full max-w-2xl grid-cols-1 gap-2.5 sm:grid-cols-2">
                {SUGGESTED_PROMPTS.slice(0, 4).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSendMessage(item.prompt)}
                    disabled={isLoading}
                    className="rounded-xl border border-slate-200/90 bg-white px-4 py-3.5 text-left transition-all hover:border-slate-300 hover:bg-[#FAFBFD] disabled:opacity-50"
                  >
                    <div className="text-[13.5px] font-medium text-slate-900">{item.title}</div>
                    <div className="mt-0.5 text-xs text-slate-500">{item.description}</div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              {messages.map((msg, idx) => (
                <MessageItem
                  key={msg.id}
                  message={msg}
                  isLastModelMessage={idx === lastModelIndex}
                  isLoading={isLoading}
                  onRegenerate={onRegenerate}
                  onCopySuccess={onCopySuccess}
                />
              ))}

              {/* Subtle typing indicator while Gemini generates response */}
              {isLoading && (
                <div className="flex items-start gap-3.5" role="status" aria-live="polite">
                  <div className="mt-0.5 shrink-0">
                    <Logo className="h-7 w-7" />
                  </div>
                  <div className="pt-0.5">
                    <div className="mb-1.5 flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-900">ChatFlow AI</span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span>{modelName}</span>
                    </div>
                    <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200/80 bg-[#F7F8FA] px-3.5 py-2.5">
                      <span className="flex items-center gap-1" aria-hidden="true">
                        <span className="cf-typing-dot h-1.5 w-1.5 rounded-full bg-blue-600" />
                        <span className="cf-typing-dot h-1.5 w-1.5 rounded-full bg-blue-600" />
                        <span className="cf-typing-dot h-1.5 w-1.5 rounded-full bg-blue-600" />
                      </span>
                      <span className="text-xs font-medium text-slate-600">
                        Generating response…
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Friendly error state with Retry */}
              {relevantError && !isLoading && (
                <div
                  className="rounded-xl border border-red-200 bg-red-50/60 p-4"
                  role="alert"
                >
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-red-900">
                        Unable to generate response
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-red-800">
                        {relevantError.message}
                      </p>
                      <p className="mt-1.5 text-xs text-red-700">
                        Your message has been preserved so you can retry whenever ready.
                      </p>
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={onRetry}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-red-700 whitespace-nowrap"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>Retry</span>
                        </button>
                        <button
                          type="button"
                          onClick={onDismissError}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-800 transition-colors hover:bg-red-50 whitespace-nowrap"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Dismiss</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Dangling user message recovery notice */}
              {!isLoading &&
                !relevantError &&
                messages.length > 0 &&
                messages[messages.length - 1].role === 'user' && (
                  <div className="flex items-center justify-end gap-2 text-xs text-slate-500">
                    <span>No response received for the last message.</span>
                    <button
                      type="button"
                      onClick={onRetry}
                      className="inline-flex items-center gap-1 font-medium text-blue-600 hover:text-blue-700 hover:underline"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>Send again</span>
                    </button>
                  </div>
                )}
            </div>
          )}

          <div ref={bottomRef} className="h-2" />
        </div>
      </div>

      <ChatInput
        value={composerValue}
        onChange={onComposerChange}
        onSend={() => onSendMessage(composerValue)}
        onStop={onStopGeneration}
        isLoading={isLoading}
        modelName={modelName}
        maxLength={maxLength}
      />
    </div>
  );
}
