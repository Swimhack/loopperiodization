import React from 'react';
import { Check, Sparkles, Undo2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { fieldPathLabel, type FieldEdit } from '@/content/patch';
import type { PatchItem } from './use-agent-chat';

function FieldDiff({ edit }: { edit: FieldEdit }) {
  return (
    <li className="rounded-lg bg-black/30 p-2.5">
      <p className="text-[11px] uppercase tracking-wide text-slate-500">{fieldPathLabel(edit.path)}</p>
      <p className="mt-1.5 break-words text-[12px] leading-snug text-rose-300/70 line-through decoration-rose-400/40">
        {String(edit.before)}
      </p>
      <p className="mt-1 break-words text-[13px] leading-snug text-emerald-200">{String(edit.after)}</p>
    </li>
  );
}

/**
 * A proposed change, shown as a field-by-field diff.
 *
 * The assistant cannot apply this. It is a review step by design: the edits
 * reach the working draft when the administrator taps Apply, and reach the live
 * site only when they separately save and publish.
 */
export function PatchCard({
  item,
  documentLabel,
  onApply,
  onDismiss,
  onUndo,
}: {
  item: PatchItem;
  documentLabel: string;
  onApply: () => void;
  onDismiss: () => void;
  onUndo: () => void;
}) {
  const { patch, state } = item;

  return (
    <div className="overflow-hidden rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06]">
      <div className="flex items-start gap-2.5 px-3 pt-3">
        <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-emerald-500/15 text-emerald-300">
          <Sparkles className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="break-words text-[13px] font-medium text-emerald-100">{patch.summary}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {documentLabel} · {patch.edits.length} field{patch.edits.length === 1 ? '' : 's'} · draft only
          </p>
        </div>
      </div>

      <ul className="mt-2.5 space-y-2 px-3">
        {patch.edits.map(edit => (
          <FieldDiff key={edit.path} edit={edit} />
        ))}
      </ul>

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-emerald-500/15 bg-black/20 px-3 py-2.5">
        {state === 'pending' && (
          <>
            <Button
              size="sm"
              onClick={onApply}
              className="h-9 flex-1 bg-emerald-600 text-white hover:bg-emerald-500 sm:flex-none"
            >
              <Check className="mr-1.5 h-4 w-4" />
              Apply to draft
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={onDismiss}
              className="h-9 text-slate-400 hover:text-white"
            >
              <X className="mr-1.5 h-4 w-4" />
              Dismiss
            </Button>
          </>
        )}

        {state === 'applied' && (
          <>
            <span className="flex items-center gap-1.5 text-[12px] text-emerald-300">
              <Check className="h-3.5 w-3.5" />
              Applied to the draft
              {item.skipped ? ` · ${item.skipped} skipped` : ''}
            </span>
            <Button
              size="sm"
              variant="ghost"
              onClick={onUndo}
              className="ml-auto h-8 text-slate-400 hover:text-white"
            >
              <Undo2 className="mr-1.5 h-3.5 w-3.5" />
              Undo
            </Button>
          </>
        )}

        {state === 'dismissed' && <span className="text-[12px] text-slate-500">Dismissed</span>}
      </div>
    </div>
  );
}
