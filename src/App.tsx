/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useMemo, useState } from 'react';
import { Eraser, PanelLeftOpen, Plus } from 'lucide-react';
import { ConfirmDialog } from './components/ConfirmDialog';
import { RenameModal } from './components/RenameModal';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/ToastContainer';
import { useChatFlow } from './hooks/useChatFlow';
import { AboutView } from './pages/AboutView';
import { ChatHistoryView } from './pages/ChatHistoryView';
import { ChatView } from './pages/ChatView';
import { DashboardView } from './pages/DashboardView';
import { SettingsView } from './pages/SettingsView';
import { UsageAnalyticsView } from './pages/UsageAnalyticsView';
import type { Conversation } from './types/chat';

export default function App() {
  const flow = useChatFlow();

  const [renameTarget, setRenameTarget] = useState<Conversation | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Conversation | null>(null);
  const [clearChatTarget, setClearChatTarget] = useState<Conversation | null>(null);
  const [confirmClearUsage, setConfirmClearUsage] = useState(false);

  const existingConversationIds = useMemo(
    () => new Set(flow.conversations.map((c) => c.id)),
    [flow.conversations]
  );

  const headerTitle = useMemo(() => {
    switch (flow.activePage) {
      case 'dashboard':
        return 'Dashboard';
      case 'chat':
        return flow.activeConversation?.title || 'New conversation';
      case 'history':
        return 'Chat History';
      case 'settings':
        return 'Settings';
      case 'analytics':
        return 'Usage Analytics';
      case 'about':
        return 'About';
    }
  }, [flow.activePage, flow.activeConversation]);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-white text-slate-900">
      <Sidebar
        isOpen={flow.isSidebarOpen}
        onClose={() => flow.setIsSidebarOpen(false)}
        activePage={flow.activePage}
        onNavigate={flow.navigateTo}
        onNewChat={flow.startNewChat}
        conversations={flow.filteredConversations}
        totalConversationCount={flow.conversations.length}
        activeConversationId={flow.activeConversationId}
        onSelectConversation={flow.openConversation}
        searchQuery={flow.searchQuery}
        onSearchChange={flow.setSearchQuery}
        onRequestRename={(conv) => setRenameTarget(conv)}
        onRequestDelete={(conv) => setDeleteTarget(conv)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean contextual workspace top bar */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-200/90 bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            {!flow.isSidebarOpen && (
              <button
                type="button"
                onClick={() => flow.setIsSidebarOpen(true)}
                className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 shrink-0"
                aria-label="Open sidebar"
                title="Open sidebar"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            )}
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-slate-400 sm:inline whitespace-nowrap shrink-0">
                ChatFlow AI
              </span>
              <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
                /
              </span>
              <h2 className="truncate font-semibold text-slate-900">
                {headerTitle}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {flow.activePage === 'chat' &&
              flow.activeConversation &&
              flow.activeConversation.messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setClearChatTarget(flow.activeConversation)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
                  title="Clear messages in this conversation"
                >
                  <Eraser className="h-3.5 w-3.5 text-slate-400" />
                  <span className="hidden sm:inline">Clear chat</span>
                </button>
              )}

            {flow.activePage === 'chat' && (
              <button
                type="button"
                onClick={flow.startNewChat}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5 text-slate-500" />
                <span>New Chat</span>
              </button>
            )}
          </div>
        </header>

        {/* Active view */}
        <main className="flex min-h-0 flex-1 flex-col">
          {flow.activePage === 'dashboard' && (
            <DashboardView
              recentConversations={flow.conversations}
              composerValue={flow.composerDraft}
              onComposerChange={flow.setComposerDraft}
              onSendMessage={flow.sendMessage}
              onStopGeneration={flow.stopGeneration}
              onNewChat={flow.startNewChat}
              onOpenConversation={flow.openConversation}
              onViewAllHistory={() => flow.navigateTo('history')}
              isLoading={flow.isLoading}
              modelName={flow.activeModel.name}
              maxLength={flow.limits.messageMaxLength}
            />
          )}

          {flow.activePage === 'chat' && (
            <ChatView
              conversation={flow.activeConversation}
              composerValue={flow.composerDraft}
              onComposerChange={flow.setComposerDraft}
              onSendMessage={flow.sendMessage}
              onRegenerate={flow.regenerateLastResponse}
              onRetry={flow.retryFailedRequest}
              onStopGeneration={flow.stopGeneration}
              onDismissError={() => flow.setErrorState(null)}
              onCopySuccess={() => flow.pushToast('success', 'Response copied to clipboard.')}
              isLoading={flow.isLoading}
              errorState={flow.errorState}
              modelName={flow.activeModel.name}
              maxLength={flow.limits.messageMaxLength}
            />
          )}

          {flow.activePage === 'history' && (
            <ChatHistoryView
              conversations={flow.conversations}
              onOpenConversation={flow.openConversation}
              onNewChat={flow.startNewChat}
              onRequestRename={(conv) => setRenameTarget(conv)}
              onRequestDelete={(conv) => setDeleteTarget(conv)}
            />
          )}

          {flow.activePage === 'settings' && (
            <SettingsView
              settings={flow.settings}
              models={flow.models}
              limits={flow.limits}
              defaultSystemInstruction={flow.defaultSystemInstruction}
              onSaveSettings={flow.saveModelSettings}
              onResetModelSettings={flow.resetModelSettings}
              onResetInstructions={flow.resetInstructions}
            />
          )}

          {flow.activePage === 'analytics' && (
            <UsageAnalyticsView
              usageLogs={flow.usageLogs}
              onStartNewChat={flow.startNewChat}
              onOpenConversation={flow.openConversation}
              onRequestClearUsage={() => setConfirmClearUsage(true)}
              existingConversationIds={existingConversationIds}
            />
          )}

          {flow.activePage === 'about' && <AboutView />}
        </main>
      </div>

      {/* Rename conversation modal */}
      <RenameModal
        isOpen={Boolean(renameTarget)}
        currentTitle={renameTarget?.title ?? ''}
        onCancel={() => setRenameTarget(null)}
        onSubmit={(newTitle) => {
          if (renameTarget) {
            const ok = flow.renameConversation(renameTarget.id, newTitle);
            if (ok) setRenameTarget(null);
          }
        }}
      />

      {/* Delete conversation confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete conversation?"
        description={`This will permanently remove "${deleteTarget?.title ?? ''}" and its message history from your browser storage.`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            flow.deleteConversation(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />

      {/* Clear conversation confirmation */}
      <ConfirmDialog
        isOpen={Boolean(clearChatTarget)}
        title="Clear conversation messages?"
        description="All messages in this conversation will be removed. The conversation entry itself will remain in your history."
        confirmLabel="Clear messages"
        destructive
        onCancel={() => setClearChatTarget(null)}
        onConfirm={() => {
          if (clearChatTarget) {
            flow.clearConversationMessages(clearChatTarget.id);
            setClearChatTarget(null);
          }
        }}
      />

      {/* Clear usage history confirmation */}
      <ConfirmDialog
        isOpen={confirmClearUsage}
        title="Clear usage history?"
        description="All locally recorded API token usage logs will be removed from this browser. Your saved conversations will not be affected."
        confirmLabel="Clear history"
        destructive
        onCancel={() => setConfirmClearUsage(false)}
        onConfirm={() => {
          flow.clearUsageHistory();
          setConfirmClearUsage(false);
        }}
      />

      <ToastContainer toasts={flow.toasts} onDismiss={flow.dismissToast} />
    </div>
  );
}
