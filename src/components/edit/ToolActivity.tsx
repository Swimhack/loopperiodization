import React, { useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  FileText,
  Globe,
  Loader2,
  PencilRuler,
  Search,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ActivityItem } from './use-agent-chat';

const TOOL_META: Record<string, { icon: typeof Search; verb: string; done: string }> = {
  web_search: { icon: Search, verb: 'Searching the web', done: 'Searched the web' },
  fetch_url: { icon: Globe, verb: 'Reading a page', done: 'Read a page' },
  read_cms_document: { icon: FileText, verb: 'Reading your content', done: 'Read your content' },
  propose_cms_patch: { icon: PencilRuler, verb: 'Drafting a change', done: 'Drafted a change' },
};

function detail(item: ActivityItem): string {
  if (item.name === 'web_search') return String(item.args.query ?? '');
  if (item.name === 'fetch_url') return String(item.url ?? item.args.url ?? '');
  if (item.name === 'read_cms_document') return String(item.args.key ?? '');
  if (item.name === 'propose_cms_patch') return String(item.args.document ?? '');
  return '';
}

/**
 * One tool call, shown while it runs and left in place afterwards.
 *
 * Sources are expandable rather than always open: the point on a phone is that
 * you can see it searched and check what it read, not that a transcript pushes
 * the conversation off screen.
 */
export function ToolActivity({ item }: { item: ActivityItem }) {
  const [open, setOpen] = useState(false);
  const meta = TOOL_META[item.name] ?? { icon: PencilRuler, verb: item.name, done: item.name };
  const Icon = meta.icon;
  const running = item.state === 'running';
  const failed = item.state === 'failed';
  const sources = item.results ?? [];
  const expandable = sources.length > 0 || Boolean(item.answer);

  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
      <button
        type="button"
        onClick={() => expandable && setOpen(value => !value)}
        aria-expanded={expandable ? open : undefined}
        className={cn(
          'flex w-full items-start gap-2.5 text-left',
          expandable ? 'cursor-pointer' : 'cursor-default',
        )}
      >
        <span
          className={cn(
            'mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg',
            failed ? 'bg-amber-500/15 text-amber-300' : 'bg-sky-500/15 text-sky-300',
          )}
        >
          {running ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : failed ? (
            <AlertTriangle className="h-3.5 w-3.5" />
          ) : (
            <Icon className="h-3.5 w-3.5" />
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-[13px] font-medium text-slate-200">
              {running ? meta.verb : meta.done}
            </span>
            {item.summary && !failed && (
              <span className="text-[11px] text-slate-500">{item.summary}</span>
            )}
          </span>
          {detail(item) && (
            <span className="mt-0.5 block break-words text-[12px] leading-snug text-slate-400">
              {detail(item)}
            </span>
          )}
          {failed && item.error && (
            <span className="mt-1 block break-words text-[12px] leading-snug text-amber-300/90">
              {item.error}
            </span>
          )}
        </span>

        {expandable && (
          <ChevronDown
            className={cn('mt-1 h-4 w-4 shrink-0 text-slate-500 transition-transform', open && 'rotate-180')}
          />
        )}
      </button>

      {open && expandable && (
        <div className="mt-2.5 space-y-2 border-t border-white/10 pt-2.5">
          {item.answer && (
            <p className="whitespace-pre-wrap break-words text-[12px] leading-relaxed text-slate-400">
              {item.answer}
            </p>
          )}
          {sources.map((source, index) => (
            <a
              key={`${source.url}-${index}`}
              href={source.url}
              target="_blank"
              rel="noreferrer noopener"
              className="block rounded-lg bg-black/30 px-2.5 py-2 hover:bg-black/50"
            >
              <span className="block truncate text-[12px] font-medium text-sky-300">{source.title}</span>
              <span className="block truncate text-[11px] text-slate-500">{source.url}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
