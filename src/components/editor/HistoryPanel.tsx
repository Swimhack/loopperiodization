import React from 'react';
import { Clock3, RotateCcw } from 'lucide-react';
import type { CmsRevision } from '@/lib/api-types';

interface HistoryPanelProps {
  revisions: CmsRevision[];
  busy: string;
  onRestore: (revision: CmsRevision) => void;
}

export function HistoryPanel({ revisions, busy, onRestore }: HistoryPanelProps) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
      <div className="mx-auto w-full max-w-2xl pb-12">
        <p className="mb-3 flex items-center gap-2 text-xs text-slate-500">
          <Clock3 className="h-3.5 w-3.5" />
          Restoring loads a published version back into the draft. It does not publish it.
        </p>

        {revisions.length === 0 ? (
          <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-6 text-center text-sm text-slate-500">
            Nothing published yet.
          </p>
        ) : (
          <ul className="space-y-2">
            {revisions.map(revision => (
              <li
                key={revision.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-200">Version {revision.version}</p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500">
                    {new Date(revision.created_at).toLocaleString()}
                    {revision.note ? ` · ${revision.note}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={() => onRestore(revision)}
                  className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-white/10 px-3 text-[11px] text-blue-300 disabled:opacity-50"
                >
                  <RotateCcw className="h-3 w-3" />
                  Restore
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
