/**
 * Linear/ChatGPT-inspired collapsible sidebar with branding, New Chat button,
 * primary navigation (Dashboard, Chat History, Usage Analytics, Settings),
 * live conversation search, recent history with Rename/Delete actions,
 * and local workspace profile footer.
 */
import { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Clock,
  Info,
  LayoutDashboard,
  MessageSquare,
  MoreHorizontal,
  PanelLeftClose,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import type { ActivePage, Conversation } from '../types/chat';
import { formatRelativeDate } from '../utils/format';
import { Logo } from './Logo';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  onNewChat: () => void;
  conversations: Conversation[];
  totalConversationCount: number;
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onRequestRename: (conv: Conversation) => void;
  onRequestDelete: (conv: Conversation) => void;
}

export function Sidebar({
  isOpen,
  onClose,
  activePage,
  onNavigate,
  onNewChat,
  conversations,
  totalConversationCount,
  activeConversationId,
  onSelectConversation,
  searchQuery,
  onSearchChange,
  onRequestRename,
  onRequestDelete,
}: SidebarProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!openMenuId) return;
    const handleClickOutside = () => setOpenMenuId(null);
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, [openMenuId]);

  // Real keyboard shortcut: Ctrl/Cmd+K focuses conversation search
  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const primaryNav: Array<{ id: ActivePage; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'history', label: 'Chat History', icon: Clock },
    { id: 'analytics', label: 'Usage Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const recentList = searchQuery.trim() ? conversations : conversations.slice(0, 20);

  return (
    <>
      {/* Mobile drawer backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/30 transition-opacity lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[268px] shrink-0 flex-col border-r border-slate-200/90 bg-[#F7F8FA] transition-transform duration-200 ease-out lg:static lg:z-auto ${
          isOpen ? 'translate-x-0 lg:flex' : '-translate-x-full lg:hidden'
        }`}
        aria-label="Primary navigation"
      >
        {/* Top brand bar */}
        <div className="flex h-14 shrink-0 items-center justify-between px-4">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-2.5 rounded-md py-1 text-left transition-opacity hover:opacity-85 whitespace-nowrap shrink-0"
          >
            <Logo className="h-7 w-7 shrink-0" />
            <span className="text-[15px] font-semibold tracking-tight text-slate-900">
              ChatFlow AI
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700"
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
          >
            <PanelLeftClose className="hidden h-4 w-4 lg:block" />
            <X className="h-4 w-4 lg:hidden" />
          </button>
        </div>

        {/* Prominent New Chat CTA */}
        <div className="px-3 pb-3">
          <button
            type="button"
            onClick={onNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-slate-800 whitespace-nowrap"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>New Chat</span>
          </button>
        </div>

        {/* Primary workspace navigation */}
        <nav className="px-3 pb-3" aria-label="Workspace navigation">
          <ul className="space-y-0.5">
            {primaryNav.map(({ id, label, icon: Icon }) => {
              const isActive = activePage === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(id)}
                    className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-[13.5px] font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/90'
                        : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? 'text-blue-600' : 'text-slate-400'
                        }`}
                      />
                      <span>{label}</span>
                    </span>
                    {id === 'history' && totalConversationCount > 0 && (
                      <span className="font-mono text-[11px] font-normal text-slate-400 tabular-nums">
                        {totalConversationCount}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mx-3 border-t border-slate-200/80" />

        {/* Search input */}
        <div className="px-3 pt-3 pb-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search chats…"
              aria-label="Search conversations"
              className="w-full rounded-md border border-slate-200/90 bg-white py-1.5 pr-8 pl-8 text-[13px] text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 font-mono text-[10px] text-slate-400 sm:inline">
                ⌘K
              </kbd>
            )}
          </div>
        </div>

        {/* Recent conversations list */}
        <div className="flex-1 overflow-y-auto px-3 py-1">
          <div className="mb-1 flex items-center justify-between px-2 pt-1">
            <span className="text-[11.5px] font-medium text-slate-500">
              {searchQuery.trim() ? 'Search results' : 'Recent'}
            </span>
            {!searchQuery.trim() && totalConversationCount > 20 && (
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-[11px] font-medium text-blue-600 hover:underline"
              >
                View all
              </button>
            )}
          </div>

          {recentList.length === 0 ? (
            <div className="px-2 py-7 text-center">
              <MessageSquare className="mx-auto mb-2 h-4 w-4 text-slate-300" aria-hidden="true" />
              <p className="text-xs font-medium text-slate-500">
                {totalConversationCount === 0
                  ? 'No conversations yet'
                  : 'No matches found'}
              </p>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-slate-400">
                {totalConversationCount === 0
                  ? 'Start a chat to build your local history.'
                  : 'Try another search term.'}
              </p>
            </div>
          ) : (
            <ul className="space-y-0.5 pb-2" role="list">
              {recentList.map((conv) => {
                const isSelected =
                  activePage === 'chat' && activeConversationId === conv.id;
                const isMenuOpen = openMenuId === conv.id;

                return (
                  <li key={conv.id} className="group relative">
                    <div
                      className={`flex items-center rounded-md transition-colors ${
                        isSelected
                          ? 'bg-blue-50/90 text-blue-950 ring-1 ring-blue-100'
                          : 'text-slate-700 hover:bg-slate-200/55'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectConversation(conv.id)}
                        className="min-w-0 flex-1 px-2.5 py-1.5 text-left"
                        title={conv.title}
                      >
                        <div
                          className={`truncate text-[13px] ${
                            isSelected ? 'font-medium text-blue-950' : 'text-slate-700 group-hover:text-slate-900'
                          }`}
                        >
                          {conv.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                          {formatRelativeDate(conv.updatedAt)}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuId(isMenuOpen ? null : conv.id);
                        }}
                        className={`mr-1 rounded p-1 text-slate-400 transition-colors hover:bg-slate-300/60 hover:text-slate-800 ${
                          isSelected || isMenuOpen
                            ? 'opacity-100'
                            : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100'
                        }`}
                        aria-label={`Options for ${conv.title}`}
                        aria-haspopup="menu"
                        aria-expanded={isMenuOpen}
                      >
                        <MoreHorizontal className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {isMenuOpen && (
                      <div
                        role="menu"
                        className="absolute top-9 right-1 z-20 w-36 rounded-lg border border-slate-200 bg-white py-1 shadow-md"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenMenuId(null);
                            onRequestRename(conv);
                          }}
                          className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Pencil className="h-3.5 w-3.5 text-slate-400" />
                          <span>Rename</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenMenuId(null);
                            onRequestDelete(conv);
                          }}
                          className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs font-medium text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Bottom local workspace profile area */}
        <div className="border-t border-slate-200/80 p-3">
          <div className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-xs font-semibold text-slate-700"
                aria-hidden="true"
              >
                LW
              </div>
              <div className="min-w-0">
                <div className="truncate text-[13px] font-medium text-slate-900">
                  Local Workspace
                </div>
                <div className="truncate text-[11px] text-slate-500">
                  Browser storage
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('about')}
              className={`rounded-md p-1.5 transition-colors shrink-0 ${
                activePage === 'about'
                  ? 'bg-white text-blue-600 ring-1 ring-slate-200'
                  : 'text-slate-400 hover:bg-slate-200/60 hover:text-slate-800'
              }`}
              aria-label="About ChatFlow AI"
              title="About ChatFlow AI"
            >
              <Info className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
