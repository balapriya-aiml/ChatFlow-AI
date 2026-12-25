/**
 * Safe Markdown renderer using react-markdown and remark-gfm.
 * Renders headings, lists, tables, and dark slate code blocks with language
 * labels and one-click copy buttons — zero raw HTML injection.
 */
import { useState, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Copy } from 'lucide-react';

interface MarkdownContentProps {
  content: string;
}

function isSafeUrl(url: string | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('#') || trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'http:' ||
      parsed.protocol === 'https:' ||
      parsed.protocol === 'mailto:'
    );
  } catch {
    return false;
  }
}

interface CodeBlockProps {
  language: string;
  code: string;
}

function CodeBlock({ language, code }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  return (
    <div className="my-4 overflow-hidden rounded-lg border border-slate-200 bg-[#0F172A] shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/95 px-3.5 py-2">
        <span className="font-mono text-[11.5px] font-medium text-slate-300">
          {language || 'text'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11.5px] font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap shrink-0"
          aria-label="Copy code block"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy code</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-[1.6] text-slate-100">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function extractTextContent(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractTextContent).join('');
  }
  if (node && typeof node === 'object' && 'props' in node) {
    const props = (node as { props?: { children?: ReactNode } }).props;
    return extractTextContent(props?.children);
  }
  return '';
}

export function MarkdownContent({ content }: MarkdownContentProps) {
  return (
    <div className="cf-prose break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a({ href, children }) {
            if (!isSafeUrl(href)) {
              return <span className="text-slate-700">{children}</span>;
            }
            return (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            );
          },
          pre({ children }) {
            if (children && typeof children === 'object' && 'props' in children) {
              const codeProps = (
                children as { props?: { className?: string; children?: ReactNode } }
              ).props;
              const match = /language-([\w-]+)/.exec(codeProps?.className || '');
              const codeText = extractTextContent(codeProps?.children).replace(/\n$/, '');
              return <CodeBlock language={match?.[1] || ''} code={codeText} />;
            }
            return <pre>{children}</pre>;
          },
          table({ children }) {
            return (
              <div className="my-4 overflow-x-auto rounded-lg border border-slate-200 bg-white">
                <table>{children}</table>
              </div>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
