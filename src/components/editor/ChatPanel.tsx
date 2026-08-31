import React, { useEffect, useRef } from 'react';
import { ArrowUp, FileText, Globe, PencilRuler, Search, Sparkles, Square, X } from 'lucide-react';
import type { AgentToolName } from '@/lib/api-types';
import { ToolCallCard } from './ToolCallCard';
import { fieldLabel } from '@/content/editor-utils';
import type { ChatEntry } from './types';

const TOOL_BLURBS: Record<AgentToolName, { icon: React.ComponentType<{ className?: string }>; text: string }> = {
  web_search: { icon: Search, text: 'Search the live web' },
  fetch_url: { icon: Globe, text: 'Read a page in full' },
  read_cms_document: { icon: FileText, text: 'Read your other sections' },
  propose_cms_patch: { icon: PencilRuler, text: 'Propose draft changes' },
};

const SUGGESTIONS = [
  'Tighten this section without losing anything I actually say.',
  'Check my competition record on the web and correct anything wrong here.',
  'Make the opening paragraph easier to read out loud.',
];

interface ChatPanelProps {
  documentTitle: string;
  entries: ChatEntry[];
  running: boolean;
  configured: boolean;
  tools: AgentToolName[];
  prompt: string;
  selectedFields: string[];
  onPromptChange: (value: string) => void;
  onRemoveField: (path: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  onReviewChanges: () => void;
  pendingChanges: number;
}

export function ChatPanel({
  documentTitle,
  entries,
  running,
  configured,
  tools,
  prompt,
  selectedFields,
  onPromptChange,
  onRemoveField,
  onSubmit,
  onStop,
  onReviewChanges,
  pendingChanges,
}: ChatPanelProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [entries]);

  // The composer grows with the prompt instead of scrolling inside a fixed box,
  // which on a phone is the difference between seeing your sentence and not.
  useEffect(() => {
    const field = inputRef.current;
    if (!field) return;
    field.style.height = 'auto';
    field.style.height = `${Math.min(field.scrollHeight, 160)}px`;
  }, [prompt]);

  const canSend = configured && !running && prompt.trim().length > 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
        {entries.length === 0 ? (
          <EmptyState
            documentTitle={documentTitle}
            configured={configured}
            tools={tools}
            onPick={value => {
              onPromptChange(value);
              inputRef.current?.focus();
            }}
          />
        ) : (
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
            {entries.map(entry => (
              <Entry key={entry.id} entry={entry} onReviewChanges={onReviewChanges} />
            ))}
            {running && <Thinking />}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="shrink-0 border-t border-white/10 bg-[#0b111a] px-3 pt-2.5 pb-[max(env(safe-area-inset-bottom),0.625rem)]">
        <div className="mx-auto w-full max-w-2xl">
          {selectedFields.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {selectedFields.map(path => (
                <button
                  key={path}
                  type="button"
                  onClick={() => onRemoveField(path)}
                  className="flex max-w-full items-center gap-1.5 rounded-full border border-[#FF1A1A]/40 bg-[#FF1A1A]/10 py-1 pl-2.5 pr-1.5 text-[11px] text-red-200"
                >
                  <span className="truncate">{fieldLabel(path)}</span>
                  <X className="h-3 w-3 shrink-0 opacity-70" />
                  <span className="sr-only">Remove {path} from this instruction</span>
                </button>
              ))}
            </div>
          )}

          {pendingChanges > 0 && (
            <button
              type="button"
              onClick={onReviewChanges}
              className="mb-2 w-full rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-left text-[11px] text-emerald-200"
            >
              {pendingChanges} unsaved change{pendingChanges === 1 ? '' : 's'} in this draft — review and save
            </button>
          )}

          <div className="flex items-end gap-2 rounded-2xl border border-white/10 bg-[#131b27] p-1.5 focus-within:border-[#FF1A1A]/50">
            <textarea
              ref={inputRef}
              rows={1}
              value={prompt}
              disabled={!configured}
              onChange={event => onPromptChange(event.target.value)}
              onKeyDown={event => {
                // Enter sends on a keyboard; on a phone the on-screen return key
                // inserts a newline, which is what a thumb expects.
                if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                  event.preventDefault();
                  if (canSend) onSubmit();
                }
              }}
              placeholder={
                configured
                  ? selectedFields.length
                    ? `Change ${fieldLabel(selectedFields[0])}${selectedFields.length > 1 ? ' and the rest' : ''}…`
                    : `Ask for a change to ${documentTitle}…`
                  : 'AI editing is not configured on this server'
              }
              className="max-h-40 min-w-0 flex-1 resize-none bg-transparent px-2.5 py-2 text-[15px] leading-snug text-slate-100 outline-none placeholder:text-slate-500 disabled:opacity-60"
            />
            <button
              type="button"
              onClick={running ? onStop : onSubmit}
              disabled={!running && !canSend}
              aria-label={running ? 'Stop' : 'Send'}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#FF1A1A] text-white transition-colors disabled:bg-slate-700 disabled:text-slate-500"
            >
              {running ? <Square className="h-4 w-4 fill-current" /> : <ArrowUp className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Entry({ entry, onReviewChanges }: { entry: ChatEntry; onReviewChanges: () => void }) {
  if (entry.kind === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-[#FF1A1A] px-3.5 py-2.5 text-[15px] leading-snug text-white">
          {entry.fields.length > 0 && (
            <p className="mb-1 text-[11px] text-white/70">{entry.fields.map(fieldLabel).join(' · ')}</p>
          )}
          <p className="whitespace-pre-wrap break-words">{entry.text}</p>
        </div>
      </div>
    );
  }

  if (entry.kind === 'assistant') {
    return (
      <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-slate-200">{entry.text}</p>
    );
  }

  if (entry.kind === 'tool') return <ToolCallCard entry={entry} />;

  if (entry.kind === 'heard') {
    return (
      <p className="text-[12px] leading-relaxed text-slate-500">
        <span className="mr-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#FF6B6B]">Heard</span>
        {entry.text}
      </p>
    );
  }

  if (entry.kind === 'error') {
    return (
      <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-xs text-red-300">
        {entry.text}
      </p>
    );
  }

  return (
    <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.07] p-3">
      <p className="text-xs font-medium text-emerald-300">
        {entry.applied.length} field{entry.applied.length === 1 ? '' : 's'} rewritten in the draft
      </p>
      {entry.note && <p className="mt-1 text-[11px] text-slate-400">{entry.note}</p>}
      <ul className="mt-2 space-y-2">
        {entry.applied.map(change => (
          <li key={change.path} className="text-[11px]">
            <p className="text-slate-400">{fieldLabel(change.path)}</p>
            <p className="break-words text-slate-500 line-through">{String(change.before)}</p>
            <p className="break-words text-slate-200">{String(change.after)}</p>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onReviewChanges}
        className="mt-2.5 text-[11px] font-medium text-emerald-300 underline-offset-2 hover:underline"
      >
        Open in Fields
      </button>
    </div>
  );
}

function Thinking() {
  return (
    <p className="flex items-center gap-2 text-xs text-slate-500">
      <span className="flex gap-1">
        {[0, 150, 300].map(delay => (
          <span
            key={delay}
            className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-500"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </span>
      Thinking
    </p>
  );
}

function EmptyState({
  documentTitle,
  configured,
  tools,
  onPick,
}: {
  documentTitle: string;
  configured: boolean;
  tools: AgentToolName[];
  onPick: (value: string) => void;
}) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center px-1 py-6 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#FF1A1A]/15 text-[#FF6B6B]">
        <Sparkles className="h-6 w-6" />
      </span>
      <h2 className="mt-4 font-oswald text-2xl uppercase">Edit with AI</h2>
      <p className="mt-1.5 max-w-md text-sm text-slate-400">
        {configured
          ? `Call the silent listen line and keep talking to the customer. This panel picks up the conversation and drafts site changes. You can still type an instruction here.`
          : 'This server has no GROQ_API_KEY set, so the assistant is switched off. Fields, preview, and publishing all still work.'}
      </p>

      {configured && (
        <>
          <div className="mt-5 flex w-full flex-wrap justify-center gap-1.5">
            {tools.map(tool => {
              const blurb = TOOL_BLURBS[tool];
              if (!blurb) return null;
              const Icon = blurb.icon;
              return (
                <span
                  key={tool}
                  className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-slate-400"
                >
                  <Icon className="h-3 w-3" />
                  {blurb.text}
                </span>
              );
            })}
          </div>

          <div className="mt-6 w-full space-y-2 text-left">
            {SUGGESTIONS.map(suggestion => (
              <button
                key={suggestion}
                type="button"
                onClick={() => onPick(suggestion)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 text-sm text-slate-300 transition-colors hover:border-[#FF1A1A]/40 hover:text-white"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
