/**
 * Minimal, SaaS-grade Welcome Dashboard inspired by ChatGPT and Linear.
 */
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Briefcase,
  Bug,
  Code2,
  FileText,
  Lightbulb,
  MessageSquare,
} from 'lucide-react';
import { ChatInput } from '../components/ChatInput';
import { Logo } from '../components/Logo';
import { SUGGESTED_PROMPTS, type Conversation } from '../types/chat';
import { formatRelativeDate } from '../utils/format';

interface DashboardViewProps {
  recentConversations: Conversation[];
  composerValue: string;
  onComposerChange: (val: string) => void;
  onSendMessage: (text: string) => void;
  onStopGeneration: () => void;
  onNewChat: () => void;
  onOpenConversation: (id: string) => void;
  onViewAllHistory: () => void;
  isLoading: boolean;
  modelName: string;
  maxLength: number;
}

const PROMPT_ICONS: Record<string, typeof BookOpen> = {
  'tech-concept': BookOpen,
  'python-code': Code2,
  'summarize-topic': FileText,
  'project-ideas': Lightbulb,
  'explain-error': Bug,
  'interview-prep': Briefcase,
};

export function DashboardView({
  recentConversations,
  composerValue,
  onComposerChange,
  onSendMessage,
  onStopGeneration,
  onOpenConversation,
  onViewAllHistory,
  isLoading,
  modelName,
  maxLength,
}: DashboardViewProps) {
  const topRecent = recentConversations.slice(0, 5);

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-white">
      <div className="flex-1 overflow-y-auto px-4 py-10 sm:px-8 sm:py-14">
        <div className="mx-auto max-w-[780px]">
          {/* Centered calm welcome hero */}
          <div className="flex flex-col items-center text-center">
            <Logo className="h-10 w-10" />
            <h1 className="mt-5 text-balance text-2xl font-semibold tracking-[-0.025em] text-slate-900 sm:text-[34px] sm:leading-[1.18]">
              What would you like to explore today?
            </h1>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-slate-500">
              ChatFlow AI pairs Google Gemini with organized conversation history, custom
              instructions, configurable model settings, and real token tracking.
            </p>
          </div>

          {/* Elegant suggested prompt cards */}
          <section className="mt-10" aria-labelledby="suggested-prompts-heading">
            <div className="mb-3 flex items-center justify-between">
              <h2
                id="suggested-prompts-heading"
                className="text-xs font-semibold text-slate-500"
              >
                Suggested prompts
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {SUGGESTED_PROMPTS.map((item) => {
                const Icon = PROMPT_ICONS[item.id] ?? MessageSquare;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSendMessage(item.prompt)}
                    disabled={isLoading}
                    className="group flex h-full flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-4 text-left transition-all duration-150 hover:border-slate-300 hover:bg-[#FAFBFD] hover:shadow-[0_2px_8px_rgba(15,23,42,0.04)] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <div>
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/80 bg-[#F7F8FA] text-slate-600 transition-colors group-hover:border-blue-200 group-hover:bg-blue-50 group-hover:text-blue-600">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="mt-3 text-[13.5px] font-semibold text-slate-900">
                        {item.title}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        {item.description}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center gap-1 text-xs font-medium text-slate-400 transition-colors group-hover:text-blue-600">
                      <span>Try prompt</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Recent conversations */}
          <section className="mt-10" aria-labelledby="recent-conversations-heading">
            <div className="mb-3 flex items-center justify-between">
              <h2
                id="recent-conversations-heading"
                className="text-xs font-semibold text-slate-500"
              >
                Recent conversations
              </h2>
              {recentConversations.length > 0 && (
                <button
                  type="button"
                  onClick={onViewAllHistory}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline"
                >
                  View all history
                </button>
              )}
            </div>

            {topRecent.length === 0 ? (
              <div className="rounded-xl border border-slate-200/90 bg-[#F7F8FA] px-5 py-7 text-center">
                <p className="text-sm font-medium text-slate-700">No recent conversations</p>
                <p className="mt-1 text-xs text-slate-500">
                  Select a prompt above or enter a message below to get started. Conversations are
                  saved locally in this browser.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200/90 bg-white">
                {topRecent.map((conv) => (
                  <li key={conv.id}>
                    <button
                      type="button"
                      onClick={() => onOpenConversation(conv.id)}
                      className="group flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-[#FAFBFD]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13.5px] font-medium text-slate-900 group-hover:text-blue-700">
                          {conv.title}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400 tabular-nums">
                          <span>
                            {conv.messages.length}{' '}
                            {conv.messages.length === 1 ? 'message' : 'messages'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatRelativeDate(conv.updatedAt)}</span>
                        </div>
                      </div>
                      <ArrowUpRight
                        className="h-4 w-4 shrink-0 text-slate-300 transition-colors group-hover:text-blue-600"
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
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
