/**
 * Modern elevated multiline message composer with keyboard shortcuts,
 * clear send/stop buttons, active model indicator, and Gemini disclosure note.
 */
import { useEffect, useRef, type KeyboardEvent } from 'react';
import { ArrowUp, Square } from 'lucide-react';

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  isLoading: boolean;
  modelName: string;
  maxLength: number;
  placeholder?: string;
}

export function ChatInput({
  value,
  onChange,
  onSend,
  onStop,
  isLoading,
  modelName,
  maxLength,
  placeholder = 'Message ChatFlow AI…',
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [value]);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isLoading && value.trim()) {
        onSend();
      }
    }
  };

  const canSend = value.trim().length > 0 && !isLoading;

  return (
    <div className="bg-white px-4 pt-2 pb-4 sm:px-6">
      <div className="mx-auto max-w-[780px]">
        <div className="rounded-xl border border-slate-200/95 bg-white shadow-[0_2px_12px_rgba(15,23,42,0.06)] transition-all focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600/15">
          <div className="flex items-end gap-2 px-3.5 py-2.5">
            <textarea
              ref={textareaRef}
              rows={1}
              value={value}
              maxLength={maxLength}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              aria-label="Message input"
              className="max-h-[180px] min-h-[28px] flex-1 resize-none bg-transparent py-1 text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />

            {isLoading ? (
              <button
                type="button"
                onClick={onStop}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white shadow-xs transition-colors hover:bg-slate-800"
                aria-label="Stop generating"
                title="Stop generating"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onSend}
                disabled={!canSend}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 disabled:shadow-none"
                aria-label="Send message"
                title="Send message (Enter)"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-3.5 py-2 text-[11.5px] text-slate-400">
            <span>
              <span className="font-medium text-slate-500">{modelName}</span>
              <span className="mx-1.5 text-slate-300" aria-hidden="true">
                ·
              </span>
              Enter to send, Shift + Enter for new line
            </span>
            {value.length > 0 && (
              <span className="font-mono tabular-nums text-slate-400">
                {value.length.toLocaleString()} / {maxLength.toLocaleString()}
              </span>
            )}
          </div>
        </div>

        <p className="mt-2 text-center text-[11.5px] text-slate-400">
          ChatFlow AI uses Google Gemini. Check important responses for accuracy.
        </p>
      </div>
    </div>
  );
}
