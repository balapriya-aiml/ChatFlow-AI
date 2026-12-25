/**
 * Spacious, editorial conversation message component with clear user/assistant
 * distinction, timestamps, actual token usage metadata, copy, and regenerate controls.
 */
import { useState } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';
import type { ChatMessage } from '../types/chat';
import { formatNumber, formatTime } from '../utils/format';
import { Logo } from './Logo';
import { MarkdownContent } from './MarkdownContent';

interface MessageItemProps {
  message: ChatMessage;
  isLastModelMessage: boolean;
  isLoading: boolean;
  onRegenerate: () => void;
  onCopySuccess: () => void;
}

export function MessageItem({
  message,
  isLastModelMessage,
  isLoading,
  onRegenerate,
  onCopySuccess,
}: MessageItemProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      onCopySuccess();
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore if clipboard blocked
    }
  };

  if (message.role === 'user') {
    return (
      <div className="flex flex-col items-end gap-1.5">
        <div className="max-w-[88%] rounded-xl border border-slate-200/80 bg-[#F3F4F6] px-4 py-3 text-[15px] leading-[1.6] text-slate-900 whitespace-pre-wrap break-words sm:max-w-[76%]">
          {message.content}
        </div>
        <div className="flex items-center gap-1.5 pr-1 text-[11.5px] text-slate-400 tabular-nums">
          <span>You</span>
          <span aria-hidden="true">·</span>
          <span>{formatTime(message.timestamp)}</span>
        </div>
      </div>
    );
  }

  return (
    <article className="group flex items-start gap-3.5">
      <div className="mt-0.5 shrink-0">
        <Logo className="h-7 w-7" />
      </div>

      <div className="min-w-0 flex-1">
        {/* Assistant header metadata */}
        <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
          <span className="font-semibold text-slate-900">ChatFlow AI</span>
          {message.modelName && (
            <>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span>{message.modelName}</span>
            </>
          )}
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="tabular-nums">{formatTime(message.timestamp)}</span>
          {message.usage && message.usage.available && message.usage.totalTokens !== null && (
            <>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span
                className="font-mono text-[11.5px] tabular-nums text-slate-500"
                title={
                  message.usage.inputTokens !== null && message.usage.outputTokens !== null
                    ? `${formatNumber(message.usage.inputTokens)} input · ${formatNumber(message.usage.outputTokens)} output`
                    : 'Total tokens reported by Gemini API'
                }
              >
                {formatNumber(message.usage.totalTokens)} tokens
              </span>
            </>
          )}
        </div>

        <MarkdownContent content={message.content} />

        {/* Message actions */}
        <div className="mt-3 flex items-center gap-1">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md border border-transparent px-2.5 py-1 text-xs font-medium text-slate-500 transition-colors hover:border-slate-200 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
            title="Copy response"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>

          {isLastModelMessage && (
            <button
              type="button"
              onClick={onRegenerate}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 rounded-md border border-transparent px-2.5 py-1 text-xs font-medium text-slate-500 transition-colors hover:border-slate-200 hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
              title="Regenerate response"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Regenerate</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
