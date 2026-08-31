import React, { useState } from 'react';
import { AlertTriangle, Check, ChevronDown, FileText, Globe, Loader2, PencilRuler, Search } from 'lucide-react';
import { TOOL_LABELS, TOOL_LABELS_DONE, toolSubject, type ChatEntry } from './types';

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  web_search: Search,
  fetch_url: Globe,
  read_cms_document: FileText,
  propose_cms_patch: PencilRuler,
};

/**
 * A tool call, as the administrator sees it happen. Collapsed it is a chip
 * naming the tool and what it was pointed at; expanded it shows what came back,
 * so the sources behind a rewrite can be checked rather than taken on trust.
 */
export function ToolCallCard({ entry }: { entry: Extract<ChatEntry, { kind: 'tool' }> }) {
  const [open, setOpen] = useState(false);
  const Icon = ICONS[entry.name] ?? PencilRuler;
  const running = entry.status === 'running';
  const failed = entry.status === 'error';

  const label = running
    ? TOOL_LABELS[entry.name] ?? entry.name
    : TOOL_LABELS_DONE[entry.name] ?? entry.name;
  const subject = toolSubject(entry.name, entry.args);
  const sources = entry.name === 'web_search' ? readSources(entry.detail) : [];

  return (
    <div
      className={`rounded-xl border text-xs ${
        failed ? 'border-amber-500/30 bg-amber-500/5' : 'border-white/10 bg-white/[0.03]'
      }`}
    >
      <button
        type="button"
        onClick={() => setOpen(current => !current)}
        disabled={running}
        aria-expanded={open}
        className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left disabled:cursor-default"
      >
        <span
          className={`grid h-6 w-6 shrink-0 place-items-center rounded-lg ${
            failed ? 'bg-amber-500/15 text-amber-300' : 'bg-[#FF1A1A]/15 text-[#FF6B6B]'
          }`}
        >
          {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Icon className="h-3.5 w-3.5" />}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block font-medium text-slate-200">{label}</span>
          {subject && <span className="block truncate text-[11px] text-slate-500">{subject}</span>}
        </span>

        {!running &&
          (failed ? (
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          ) : (
            <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
          ))}
        {!running && (
          <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} />
        )}
      </button>

      {open && (
        <div className="border-t border-white/10 px-3 py-2.5">
          <p className="whitespace-pre-wrap break-words text-[11px] leading-relaxed text-slate-400">
            {entry.summary || 'No output.'}
          </p>
          {sources.length > 0 && (
            <ul className="mt-2 space-y-1">
              {sources.map(source => (
                <li key={source.url}>
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="break-all text-[11px] text-blue-400 underline-offset-2 hover:underline"
                  >
                    {source.title || source.url}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function readSources(detail: unknown): Array<{ title: string; url: string }> {
  const results = (detail as { results?: unknown })?.results;
  if (!Array.isArray(results)) return [];
  return results
    .filter((result): result is { title?: string; url: string } => typeof (result as { url?: unknown })?.url === 'string')
    .map(result => ({ title: String(result.title ?? ''), url: result.url }));
}
