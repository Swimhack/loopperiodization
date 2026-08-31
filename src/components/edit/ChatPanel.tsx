import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, KeyRound, Loader2, Sparkles, Square, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { fieldPathLabel } from '@/content/patch';
import type { AiStatus } from '@/lib/api-types';
import { PatchCard } from './PatchCard';
import { ToolActivity } from './ToolActivity';
import type { ChatItem, PatchItem } from './use-agent-chat';

const SUGGESTIONS = [
  "Tighten the coaching bio using what's public about Taylor Gohn",
  'Make the homepage intro shorter and more direct',
  'Rewrite the massage copy so a non-athlete feels welcome',
  'Check the values section reads consistently',
];

function EmptyState({ onPick, disabled }: { onPick: (prompt: string) => void; disabled: boolean }) {
  return (
    <div className="px-4 py-8 sm:py-12">
      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#FF1A1A]/15 text-[#FF6B6B]">
        <Sparkles className="h-6 w-6" />
      </div>
      <h2 className="mt-4 font-oswald text-2xl uppercase leading-tight text-white">Edit with AI</h2>
      <p className="mt-2 max-w-md text-[13px] leading-relaxed text-slate-400">
        Describe the change you want in your own words. I can search the web, read your pages, and
        come back with a change for you to review. Nothing goes live until you publish it.
      </p>

      <p className="mt-6 text-[11px] uppercase tracking-[0.16em] text-slate-500">Try</p>
      <div className="mt-2.5 flex flex-col gap-2">
        {SUGGESTIONS.map(suggestion => (
          <button
            key={suggestion}
            type="button"
            disabled={disabled}
            onClick={() => onPick(suggestion)}
            className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 text-left text-[13px] leading-snug text-slate-300 transition-colors hover:border-white/20 hover:bg-white/[0.06] disabled:opacity-50"
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}

function Unavailable({ onUseOwnKey }: { onUseOwnKey?: () => void }) {
  return (
    <div className="m-4 rounded-xl border border-amber-500/25 bg-amber-500/[0.07] p-4">
      <h3 className="flex items-center gap-2 text-[13px] font-semibold text-amber-200">
        <KeyRound className="h-4 w-4" />
        AI editing is not switched on yet
      </h3>
      <p className="mt-2 text-[12px] leading-relaxed text-slate-300">
        The site's own assistant runs on the server, so you never have to hold an API key in your
        browser. It needs <code className="rounded bg-black/40 px-1 py-0.5 text-[11px]">GROQ_API_KEY</code> set
        in the API's environment. Until then you can still edit every field by hand in the Fields tab.
      </p>
      {onUseOwnKey && (
        <button
          type="button"
          onClick={onUseOwnKey}
          className="mt-3 text-[12px] font-medium text-amber-300 underline underline-offset-2"
        >
          Use my own Anthropic key instead
        </button>
      )}
    </div>
  );
}

interface ChatPanelProps {
  items: ChatItem[];
  running: boolean;
  status: string;
  aiStatus: AiStatus | null;
  documentTitle: string;
  documentTitles: Record<string, string>;
  selectedField: string;
  onClearField: () => void;
  onSend: (prompt: string) => void;
  onStop: () => void;
  onClear: () => void;
  onApplyPatch: (item: PatchItem) => void;
  onDismissPatch: (item: PatchItem) => void;
  onUndoPatch: (item: PatchItem) => void;
  onPickDocument: () => void;
}

/**
 * The primary surface of the editor: a conversation, with the tool calls and the
 * proposed changes rendered inline.
 *
 * The composer sits at the bottom of the panel rather than the bottom of the
 * viewport, directly above the tab bar, so it stays inside thumb reach on a
 * phone without covering the last message.
 */
export function ChatPanel({
  items,
  running,
  status,
  aiStatus,
  documentTitle,
  documentTitles,
  selectedField,
  onClearField,
  onSend,
  onStop,
  onClear,
  onApplyPatch,
  onDismissPatch,
  onUndoPatch,
  onPickDocument,
}: ChatPanelProps) {
  const [prompt, setPrompt] = useState('');
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const isMobile = useIsMobile();
  const available = aiStatus?.available !== false;
  const blocked = !available || running;

  useEffect(() => {
    const node = scroller.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [items, status]);

  useEffect(() => {
    const node = input.current;
    if (!node) return;
    node.style.height = 'auto';
    node.style.height = `${Math.min(160, node.scrollHeight)}px`;
  }, [prompt]);

  function submit(text = prompt) {
    if (!text.trim() || blocked) return;
    onSend(text);
    setPrompt('');
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        {!available && <Unavailable />}

        {items.length === 0 ? (
          <EmptyState onPick={submit} disabled={blocked} />
        ) : (
          <div className="space-y-3 p-3 sm:p-4">
            {items.map(item => {
              if (item.kind === 'user') {
                return (
                  <div key={item.id} className="flex justify-end">
                    <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-[#FF1A1A]/90 px-3.5 py-2.5 text-[13px] leading-relaxed text-white">
                      {item.text}
                    </p>
                  </div>
                );
              }
              if (item.kind === 'assistant') {
                return (
                  <p
                    key={item.id}
                    className="whitespace-pre-wrap break-words text-[13px] leading-relaxed text-slate-200"
                  >
                    {item.text}
                  </p>
                );
              }
              if (item.kind === 'error') {
                return (
                  <p
                    key={item.id}
                    role="alert"
                    className="break-words rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2.5 text-[12px] leading-relaxed text-red-200"
                  >
                    {item.text}
                  </p>
                );
              }
              if (item.kind === 'activity') return <ToolActivity key={item.id} item={item} />;
              return (
                <PatchCard
                  key={item.id}
                  item={item}
                  documentLabel={documentTitles[item.patch.documentKey] ?? item.patch.documentKey}
                  onApply={() => onApplyPatch(item)}
                  onDismiss={() => onDismissPatch(item)}
                  onUndo={() => onUndoPatch(item)}
                />
              );
            })}

            {running && status && (
              <p className="flex items-center gap-2 text-[12px] text-slate-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {status}…
              </p>
            )}
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-white/10 bg-[#0a1018] p-2.5 sm:p-3">
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onPickDocument}
            className="max-w-full truncate rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[11px] text-slate-300 hover:border-white/25"
          >
            {documentTitle || 'No page'}
          </button>
          {selectedField && (
            <button
              type="button"
              onClick={onClearField}
              title="Stop focusing on this field"
              className="max-w-full truncate rounded-full border border-[#FF1A1A]/40 bg-[#FF1A1A]/10 px-2.5 py-1 text-[11px] text-[#FF8080] hover:border-[#FF1A1A]/70"
            >
              {fieldPathLabel(selectedField)} ×
            </button>
          )}
          {items.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="ml-auto flex items-center gap-1 rounded-full px-2 py-1 text-[11px] text-slate-500 hover:text-slate-300"
            >
              <Trash2 className="h-3 w-3" />
              Clear
            </button>
          )}
        </div>

        <div className="flex items-end gap-2">
          <textarea
            ref={input}
            value={prompt}
            onChange={event => setPrompt(event.target.value)}
            onKeyDown={event => {
              // Return inserts a newline on a phone, where it is the only
              // newline the keyboard offers.
              if (event.key === 'Enter' && !event.shiftKey && !isMobile) {
                event.preventDefault();
                submit();
              }
            }}
            rows={1}
            disabled={!available}
            placeholder={
              available ? 'Describe the change you want…' : 'AI editing is not configured'
            }
            aria-label="Ask the AI editor"
            className="max-h-40 min-h-[44px] w-full flex-1 resize-none rounded-2xl border border-white/15 bg-black/40 px-3.5 py-3 text-base leading-snug text-slate-100 placeholder:text-slate-500 focus:border-white/30 focus:outline-none disabled:opacity-50 sm:text-[13px]"
          />
          {running ? (
            <Button
              type="button"
              onClick={onStop}
              aria-label="Stop"
              className="h-11 w-11 shrink-0 rounded-full bg-white/10 p-0 hover:bg-white/20"
            >
              <Square className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => submit()}
              disabled={!prompt.trim() || !available}
              aria-label="Send"
              className={cn(
                'h-11 w-11 shrink-0 rounded-full bg-[#FF1A1A] p-0 hover:bg-red-600',
                'disabled:bg-white/10 disabled:text-slate-500',
              )}
            >
              <ArrowUp className="h-5 w-5" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
