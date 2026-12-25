/**
 * About page refined to match ChatFlow AI's SaaS design language.
 */
import { Logo } from '../components/Logo';

const CORE_FEATURES = [
  'Real Google Gemini API integration routed securely through the Express backend',
  'Multi-turn conversation context preserving user and assistant message roles',
  'Dedicated Chat History archive with search, sorting, rename, and confirmed deletion',
  'Browser LocalStorage persistence for conversations, settings, and usage logs',
  'Custom system instructions with quick presets and live instruction preview',
  'Model configuration with supported Gemini models, reasoning depth, temperature, and output token limits',
  'Real token usage analytics and interactive charts powered by Gemini API metadata',
  'Comprehensive error handling with friendly messages and retry support',
];

const TECH_STACK = [
  { layer: 'Frontend', tech: 'React 19, TypeScript, HTML5, Tailwind CSS' },
  { layer: 'Data Visualization', tech: 'Recharts (real API metadata only)' },
  { layer: 'Markdown Rendering', tech: 'react-markdown with remark-gfm (safe React AST)' },
  { layer: 'Backend Server', tech: 'Node.js, Express, TypeScript, Zod validation' },
  { layer: 'AI Integration', tech: 'Google Gemini API via official @google/genai SDK' },
  { layer: 'Local Persistence', tech: 'Browser LocalStorage (no external database)' },
];

export function AboutView() {
  return (
    <div className="flex-1 overflow-y-auto bg-white px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <header className="flex items-center gap-4 border-b border-slate-200 pb-6">
          <Logo className="h-11 w-11 shrink-0" />
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              ChatFlow AI
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Intelligent LLM Conversation and Management Platform · Version 1.0.0
            </p>
          </div>
        </header>

        <section className="py-7 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">Project overview</h2>
          <p className="mt-2.5 text-[15px] leading-relaxed text-slate-600">
            ChatFlow AI is an intelligent conversation management platform that provides an
            organized and user-friendly way to interact with Large Language Models. It integrates
            Google&apos;s Gemini API to generate responses while offering conversation history,
            custom instructions, model configuration and token usage monitoring.
          </p>
        </section>

        <section className="py-7 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">Main features</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
            {CORE_FEATURES.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </section>

        <section className="py-7 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">Technology stack</h2>
          <div className="mt-3 overflow-hidden rounded-xl border border-slate-200/90">
            <table className="w-full border-collapse text-left text-sm">
              <tbody className="divide-y divide-slate-100">
                {TECH_STACK.map((row) => (
                  <tr key={row.layer}>
                    <th className="w-44 bg-[#F7F8FA] px-4 py-2.5 text-xs font-medium text-slate-600">
                      {row.layer}
                    </th>
                    <td className="px-4 py-2.5 text-slate-800">{row.tech}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="py-7">
          <h2 className="text-sm font-semibold text-slate-900">Academic project information</h2>
          <dl className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200/90 bg-[#F7F8FA] p-4">
              <dt className="text-xs font-medium text-slate-500">Module</dt>
              <dd className="mt-1 font-medium text-slate-900">
                LLM APIs &amp; Application Development
              </dd>
            </div>
            <div className="rounded-xl border border-slate-200/90 bg-[#F7F8FA] p-4">
              <dt className="text-xs font-medium text-slate-500">Version</dt>
              <dd className="mt-1 font-mono font-medium text-slate-900">1.0.0</dd>
            </div>
          </dl>

          <div className="mt-6 rounded-xl border border-slate-200/90 bg-[#F7F8FA] px-4 py-3 text-xs leading-relaxed text-slate-600">
            <span className="font-semibold text-slate-800">Storage &amp; privacy:</span>{' '}
            ChatFlow AI runs as a single-user local web application with no Firebase, cloud
            database, or user accounts. Conversations stay inside this browser&apos;s LocalStorage
            and do not synchronize across devices. API credentials stay exclusively in server
            environment variables.
          </div>
        </section>
      </div>
    </div>
  );
}
