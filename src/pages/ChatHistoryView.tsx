/**
 * Dedicated Chat History archive page with live search, sorting,
 * message previews, and inline open, rename, and delete actions.
 */
import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { Conversation } from '../types/chat';
import { formatDateTime, formatNumber } from '../utils/format';

interface ChatHistoryViewProps {
  conversations: Conversation[];
  onOpenConversation: (id: string) => void;
  onNewChat: () => void;
  onRequestRename: (conv: Conversation) => void;
  onRequestDelete: (conv: Conversation) => void;
}

type SortOption = 'updated' | 'oldest' | 'messages' | 'title';

export function ChatHistoryView({
  conversations,
  onOpenConversation,
  onNewChat,
  onRequestRename,
  onRequestDelete,
}: ChatHistoryViewProps) {
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('updated');

  const totalMessages = useMemo(
    () => conversations.reduce((sum, conv) => sum + conv.messages.length, 0),
    [conversations]
  );

  const visibleConversations = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? conversations.filter(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            c.messages.some((m) => m.content.toLowerCase().includes(q))
        )
      : [...conversations];

    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
        case 'messages':
          return b.messages.length - a.messages.length;
        case 'title':
          return a.title.localeCompare(b.title);
        case 'updated':
        default:
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      }
    });

    return filtered;
  }, [conversations, query, sortBy]);

  return (
    <div className="flex-1 overflow-y-auto bg-white px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl">
        {/* Page header */}
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Chat History
            </h1>
            <p className="mt-1.5 text-sm text-slate-500 tabular-nums">
              {formatNumber(conversations.length)}{' '}
              {conversations.length === 1 ? 'conversation' : 'conversations'}
              <span className="mx-2 text-slate-300" aria-hidden="true">
                ·
              </span>
              {formatNumber(totalMessages)}{' '}
              {totalMessages === 1 ? 'message' : 'messages'}
              <span className="mx-2 text-slate-300" aria-hidden="true">
                ·
              </span>
              Saved locally in this browser
            </p>
          </div>
          <button
            type="button"
            onClick={onNewChat}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-slate-800 whitespace-nowrap"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>New Chat</span>
          </button>
        </header>

        {conversations.length === 0 ? (
          <div className="mt-10 rounded-xl border border-slate-200 bg-[#F7F8FA] px-6 py-16 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-white">
              <MessageSquare className="h-5 w-5 text-slate-400" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900">
              Your chat history is empty
            </h2>
            <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500">
              Conversations you start with Gemini are automatically saved here so you can revisit,
              search, rename, or remove them anytime.
            </p>
            <button
              type="button"
              onClick={onNewChat}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Start your first chat</span>
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {/* Search and sort toolbar */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 sm:max-w-sm">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter by title or message content…"
                  aria-label="Filter chat history"
                  className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-8 pl-9 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
                    aria-label="Clear filter"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="history-sort" className="text-xs font-medium text-slate-500">
                  Sort by
                </label>
                <select
                  id="history-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                >
                  <option value="updated">Recently updated</option>
                  <option value="oldest">Oldest first</option>
                  <option value="messages">Most messages</option>
                  <option value="title">Title (A–Z)</option>
                </select>
              </div>
            </div>

            {/* Archive table */}
            {visibleConversations.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] px-6 py-12 text-center">
                <p className="text-sm font-medium text-slate-700">
                  No conversations match &ldquo;{query.trim()}&rdquo;
                </p>
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="mt-2 text-xs font-medium text-blue-600 hover:underline"
                >
                  Clear filter
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F7F8FA] text-xs font-medium text-slate-500">
                      <th className="px-4 py-3">Conversation</th>
                      <th className="px-4 py-3 text-right">Messages</th>
                      <th className="px-4 py-3">Last updated</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleConversations.map((conv) => {
                      const preview =
                        conv.messages.find((m) => m.role === 'user')?.content ||
                        conv.messages[0]?.content ||
                        'Empty conversation';
                      return (
                        <tr
                          key={conv.id}
                          className="group transition-colors hover:bg-slate-50/80"
                        >
                          <td className="max-w-[380px] px-4 py-3">
                            <button
                              type="button"
                              onClick={() => onOpenConversation(conv.id)}
                              className="block w-full text-left"
                            >
                              <div className="flex items-center gap-1.5 font-medium text-slate-900 group-hover:text-blue-700">
                                <span className="truncate">{conv.title}</span>
                                <ArrowUpRight
                                  className="h-3.5 w-3.5 shrink-0 text-slate-300 transition-colors group-hover:text-blue-500"
                                  aria-hidden="true"
                                />
                              </div>
                              <p className="mt-0.5 truncate text-xs text-slate-500">
                                {preview}
                              </p>
                            </button>
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs text-slate-600 tabular-nums">
                            {formatNumber(conv.messages.length)}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                            {formatDateTime(conv.updatedAt)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => onRequestRename(conv)}
                                className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-800"
                                aria-label={`Rename ${conv.title}`}
                                title="Rename"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onRequestDelete(conv)}
                                className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                                aria-label={`Delete ${conv.title}`}
                                title="Delete"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
