/**
 * Usage Analytics page displaying genuine Gemini API token counts,
 * clean interactive Recharts visualizations, per-conversation totals,
 * and recent API usage history. Never invents counts or costs.
 */
import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, MessageSquarePlus, Trash2 } from 'lucide-react';
import type { UsageLogEntry } from '../types/chat';
import { formatDateTime, formatNumber, formatTime } from '../utils/format';

interface UsageAnalyticsViewProps {
  usageLogs: UsageLogEntry[];
  onStartNewChat: () => void;
  onOpenConversation: (id: string) => void;
  onRequestClearUsage: () => void;
  existingConversationIds: Set<string>;
}

interface ConversationAggregate {
  conversationId: string;
  conversationTitle: string;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  hasAnyMetadata: boolean;
}

interface ModelAggregate {
  model: string;
  modelName: string;
  totalTokens: number;
  requests: number;
}

export function UsageAnalyticsView({
  usageLogs,
  onStartNewChat,
  onOpenConversation,
  onRequestClearUsage,
  existingConversationIds,
}: UsageAnalyticsViewProps) {
  const summary = useMemo(() => {
    let inputTokens = 0;
    let outputTokens = 0;
    let totalTokens = 0;
    let requestsWithMetadata = 0;

    for (const log of usageLogs) {
      if (log.available) {
        requestsWithMetadata += 1;
        inputTokens += log.inputTokens ?? 0;
        outputTokens += log.outputTokens ?? 0;
        totalTokens +=
          log.totalTokens ?? (log.inputTokens ?? 0) + (log.outputTokens ?? 0);
      }
    }

    return {
      totalRequests: usageLogs.length,
      requestsWithMetadata,
      inputTokens,
      outputTokens,
      totalTokens,
    };
  }, [usageLogs]);

  // Real token data series for the recent requests chart (chronological order)
  const recentChartData = useMemo(() => {
    return usageLogs
      .filter((log) => log.available)
      .slice(0, 12)
      .reverse()
      .map((log, idx) => ({
        label: `#${idx + 1} · ${formatTime(log.timestamp)}`,
        shortLabel: formatTime(log.timestamp),
        conversation: log.conversationTitle,
        model: log.modelName,
        input: log.inputTokens ?? 0,
        output: log.outputTokens ?? 0,
        total: log.totalTokens ?? (log.inputTokens ?? 0) + (log.outputTokens ?? 0),
      }));
  }, [usageLogs]);

  const byModel = useMemo<ModelAggregate[]>(() => {
    const map = new Map<string, ModelAggregate>();
    for (const log of usageLogs) {
      if (!log.available) continue;
      const total = log.totalTokens ?? (log.inputTokens ?? 0) + (log.outputTokens ?? 0);
      const existing = map.get(log.model);
      if (existing) {
        existing.totalTokens += total;
        existing.requests += 1;
      } else {
        map.set(log.model, {
          model: log.model,
          modelName: log.modelName,
          totalTokens: total,
          requests: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.totalTokens - a.totalTokens);
  }, [usageLogs]);

  const perConversation = useMemo<ConversationAggregate[]>(() => {
    const map = new Map<string, ConversationAggregate>();
    for (const log of usageLogs) {
      const existing = map.get(log.conversationId);
      const addedInput = log.inputTokens ?? 0;
      const addedOutput = log.outputTokens ?? 0;
      const addedTotal = log.totalTokens ?? addedInput + addedOutput;
      if (existing) {
        existing.requests += 1;
        existing.inputTokens += addedInput;
        existing.outputTokens += addedOutput;
        existing.totalTokens += addedTotal;
        existing.hasAnyMetadata = existing.hasAnyMetadata || log.available;
      } else {
        map.set(log.conversationId, {
          conversationId: log.conversationId,
          conversationTitle: log.conversationTitle,
          requests: 1,
          inputTokens: addedInput,
          outputTokens: addedOutput,
          totalTokens: addedTotal,
          hasAnyMetadata: log.available,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.totalTokens - a.totalTokens);
  }, [usageLogs]);

  return (
    <div className="flex-1 overflow-y-auto bg-white px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Usage Analytics
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-500">
              Real token usage metadata reported by the Google Gemini API for requests saved in
              this browser.
            </p>
          </div>
          {usageLogs.length > 0 && (
            <button
              type="button"
              onClick={onRequestClearUsage}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear history</span>
            </button>
          )}
        </header>

        {usageLogs.length === 0 ? (
          <div className="mt-10 rounded-xl border border-slate-200 bg-[#F7F8FA] px-6 py-16 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-white">
              <BarChart3 className="h-5 w-5 text-slate-400" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900">
              No usage data recorded yet
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-500">
              Send a message to Gemini to start tracking real input tokens, output tokens, and
              per-model usage charts.
            </p>
            <button
              type="button"
              onClick={onStartNewChat}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-slate-800 whitespace-nowrap"
            >
              <MessageSquarePlus className="h-4 w-4" />
              <span>Start a conversation</span>
            </button>
          </div>
        ) : (
          <div className="mt-7 space-y-8">
            {/* Summary metrics */}
            <section
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
              aria-label="Usage summary"
            >
              <div className="rounded-xl border border-slate-200/90 bg-white p-4">
                <div className="text-xs font-medium text-slate-500">Total API requests</div>
                <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                  {formatNumber(summary.totalRequests)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200/90 bg-white p-4">
                <div className="text-xs font-medium text-slate-500">Total input tokens</div>
                <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                  {summary.requestsWithMetadata > 0
                    ? formatNumber(summary.inputTokens)
                    : 'Unavailable'}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200/90 bg-white p-4">
                <div className="text-xs font-medium text-slate-500">Total output tokens</div>
                <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                  {summary.requestsWithMetadata > 0
                    ? formatNumber(summary.outputTokens)
                    : 'Unavailable'}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200/90 bg-white p-4">
                <div className="text-xs font-medium text-slate-500">Total tokens used</div>
                <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                  {summary.requestsWithMetadata > 0
                    ? formatNumber(summary.totalTokens)
                    : 'Unavailable'}
                </div>
              </div>
            </section>

            {/* Real token charts (only rendered when metadata exists) */}
            {recentChartData.length > 0 && (
              <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                {/* Stacked bar chart: input vs output tokens per recent request */}
                <div className="rounded-xl border border-slate-200/90 bg-white p-5 lg:col-span-8">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900">
                        Tokens per recent request
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Actual input and output tokens for the last {recentChartData.length}{' '}
                        {recentChartData.length === 1 ? 'request' : 'requests'}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-xs bg-blue-600" aria-hidden="true" />
                        Input
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-xs bg-slate-300" aria-hidden="true" />
                        Output
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={recentChartData}
                        margin={{ top: 4, right: 8, left: -12, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis
                          dataKey="shortLabel"
                          tick={{ fontSize: 11, fill: '#64748B' }}
                          axisLine={{ stroke: '#E2E8F0' }}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: '#64748B' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          cursor={{ fill: '#F8FAFC' }}
                          contentStyle={{
                            backgroundColor: '#FFFFFF',
                            border: '1px solid #E2E8F0',
                            borderRadius: '8px',
                            fontSize: '12px',
                            boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                          }}
                          labelStyle={{ fontWeight: 600, color: '#0F172A', marginBottom: '4px' }}
                        />
                        <Bar
                          dataKey="input"
                          name="Input tokens"
                          stackId="tokens"
                          fill="#2563EB"
                          radius={[0, 0, 3, 3]}
                          maxBarSize={36}
                        />
                        <Bar
                          dataKey="output"
                          name="Output tokens"
                          stackId="tokens"
                          fill="#CBD5E1"
                          radius={[4, 4, 0, 0]}
                          maxBarSize={36}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Usage breakdown by model */}
                <div className="rounded-xl border border-slate-200/90 bg-white p-5 lg:col-span-4">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Usage by model
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Cumulative tokens across active models
                  </p>

                  <div className="mt-5 space-y-4">
                    {byModel.map((item) => {
                      const share =
                        summary.totalTokens > 0
                          ? Math.round((item.totalTokens / summary.totalTokens) * 100)
                          : 0;
                      return (
                        <div key={item.model}>
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="truncate text-[13px] font-medium text-slate-900">
                              {item.modelName}
                            </span>
                            <span className="font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                              {formatNumber(item.totalTokens)}
                            </span>
                          </div>
                          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-blue-600 transition-all duration-300"
                              style={{ width: `${Math.max(4, share)}%` }}
                            />
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                            <span>
                              {item.requests} {item.requests === 1 ? 'request' : 'requests'}
                            </span>
                            <span>{share}% of total</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {/* Token usage per conversation */}
            <section aria-labelledby="usage-by-conv-heading">
              <h2
                id="usage-by-conv-heading"
                className="text-sm font-semibold text-slate-900"
              >
                Token usage per conversation
              </h2>
              <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200/90 bg-white">
                <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F7F8FA] text-xs font-medium text-slate-500">
                      <th className="px-4 py-2.5">Conversation</th>
                      <th className="px-4 py-2.5 text-right">Requests</th>
                      <th className="px-4 py-2.5 text-right">Input tokens</th>
                      <th className="px-4 py-2.5 text-right">Output tokens</th>
                      <th className="px-4 py-2.5 text-right">Total tokens</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {perConversation.map((row) => {
                      const exists = existingConversationIds.has(row.conversationId);
                      return (
                        <tr key={row.conversationId} className="hover:bg-slate-50/80">
                          <td className="max-w-[260px] px-4 py-2.5">
                            {exists ? (
                              <button
                                type="button"
                                onClick={() => onOpenConversation(row.conversationId)}
                                className="block max-w-full truncate text-left font-medium text-blue-700 hover:underline"
                                title={row.conversationTitle}
                              >
                                {row.conversationTitle}
                              </button>
                            ) : (
                              <span
                                className="block truncate text-slate-600"
                                title={`${row.conversationTitle} (deleted)`}
                              >
                                {row.conversationTitle}{' '}
                                <span className="text-xs text-slate-400">· Deleted</span>
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-600 tabular-nums">
                            {formatNumber(row.requests)}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-600 tabular-nums">
                            {row.hasAnyMetadata
                              ? formatNumber(row.inputTokens)
                              : 'Usage information unavailable'}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-600 tabular-nums">
                            {row.hasAnyMetadata ? formatNumber(row.outputTokens) : '—'}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                            {row.hasAnyMetadata ? formatNumber(row.totalTokens) : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Recent API usage history */}
            <section aria-labelledby="recent-usage-heading">
              <h2 id="recent-usage-heading" className="text-sm font-semibold text-slate-900">
                Recent API usage history
              </h2>
              <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200/90 bg-white">
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F7F8FA] text-xs font-medium text-slate-500">
                      <th className="px-4 py-2.5">Timestamp</th>
                      <th className="px-4 py-2.5">Conversation</th>
                      <th className="px-4 py-2.5">Model</th>
                      <th className="px-4 py-2.5 text-right">Input</th>
                      <th className="px-4 py-2.5 text-right">Output</th>
                      <th className="px-4 py-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {usageLogs.slice(0, 50).map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/80">
                        <td className="px-4 py-2.5 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                          {formatDateTime(log.timestamp)}
                        </td>
                        <td className="max-w-[200px] truncate px-4 py-2.5 text-slate-800">
                          {log.conversationTitle}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-600 whitespace-nowrap">
                          {log.modelName}
                        </td>
                        {log.available ? (
                          <>
                            <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-600 tabular-nums">
                              {formatNumber(log.inputTokens)}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-600 tabular-nums">
                              {formatNumber(log.outputTokens)}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                              {formatNumber(log.totalTokens)}
                            </td>
                          </>
                        ) : (
                          <td
                            colSpan={3}
                            className="px-4 py-2.5 text-right text-xs text-slate-500"
                          >
                            Usage information unavailable
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                All figures reflect real usage metadata returned directly by the Gemini API. When
                metadata is absent, rows display &ldquo;Usage information unavailable&rdquo;. No
                invented token counts or estimated costs are shown.
              </p>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
