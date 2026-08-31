import React from 'react';
import {
  Clock3,
  ExternalLink,
  Loader2,
  LogOut,
  RotateCcw,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import type { CmsDocument, CmsRevision } from '@/lib/api-types';

const PANEL =
  'max-h-[85dvh] overflow-y-auto overflow-x-hidden border-white/10 bg-[#0d131d] px-4 pb-8 pt-5 text-slate-100 sm:rounded-t-2xl';

export function DocumentSheet({
  open,
  onOpenChange,
  documents,
  selectedKey,
  dirtyKeys,
  onSelect,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documents: CmsDocument[];
  selectedKey: string;
  dirtyKeys: string[];
  onSelect: (key: string) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className={PANEL}>
        <SheetHeader className="text-left">
          <SheetTitle className="font-oswald text-lg uppercase text-white">Pages</SheetTitle>
          <SheetDescription className="sr-only">
            Choose which part of the site to edit. A dot marks unsaved changes.
          </SheetDescription>
        </SheetHeader>
        <div className="mt-4 space-y-1.5">
          {documents.map(document => {
            const dirty = dirtyKeys.includes(document.key);
            return (
              <button
                key={document.id}
                type="button"
                onClick={() => {
                  onSelect(document.key);
                  onOpenChange(false);
                }}
                className={cn(
                  'flex min-h-[52px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left',
                  selectedKey === document.key
                    ? 'bg-[#FF1A1A]/15 text-[#FF8080]'
                    : 'text-slate-300 hover:bg-white/5',
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium">{document.title}</span>
                  <span className="block truncate text-[11px] text-slate-500">{document.description}</span>
                </span>
                {dirty && (
                  <span
                    title="Unsaved changes"
                    className="h-2 w-2 shrink-0 rounded-full bg-amber-400"
                  />
                )}
              </button>
            );
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function ActionsSheet({
  open,
  onOpenChange,
  documentTitle,
  version,
  dirty,
  busy,
  email,
  revisions,
  onPublish,
  onDiscard,
  onRestore,
  onSignOut,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documentTitle: string;
  version: number;
  dirty: boolean;
  busy: string;
  email: string;
  revisions: CmsRevision[];
  onPublish: () => void;
  onDiscard: () => void;
  onRestore: (revision: CmsRevision) => void;
  onSignOut: () => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className={PANEL}>
        <SheetHeader className="text-left">
          <SheetTitle className="font-oswald text-lg uppercase text-white">
            {documentTitle || 'Editor'}
          </SheetTitle>
          <SheetDescription className="sr-only">
            Publish this page, discard unsaved changes, restore an earlier version, or sign out.
          </SheetDescription>
        </SheetHeader>
        <p className="mt-1 text-[12px] text-slate-500">
          Version {version} · signed in as <span className="break-all">{email}</span>
        </p>

        <div className="mt-5 space-y-2">
          <Button
            onClick={onPublish}
            disabled={Boolean(busy)}
            className="h-12 w-full justify-start bg-[#FF1A1A] text-base hover:bg-red-600"
          >
            {busy === 'publish' ? (
              <Loader2 className="mr-2.5 h-4 w-4 animate-spin" />
            ) : (
              <UploadCloud className="mr-2.5 h-4 w-4" />
            )}
            Publish this page live
          </Button>
          <p className="px-1 pb-1 text-[11px] leading-relaxed text-slate-500">
            Publishing saves the draft first, then replaces what visitors see.
          </p>

          {dirty && (
            <Button
              variant="outline"
              onClick={onDiscard}
              disabled={Boolean(busy)}
              className="h-12 w-full justify-start border-white/15 text-base hover:bg-white/5"
            >
              <Trash2 className="mr-2.5 h-4 w-4" />
              Discard unsaved changes
            </Button>
          )}

          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="flex h-12 w-full items-center rounded-md px-4 text-base text-slate-300 hover:bg-white/5"
          >
            <ExternalLink className="mr-2.5 h-4 w-4" />
            Open the live site
          </a>

          <button
            type="button"
            onClick={onSignOut}
            className="flex h-12 w-full items-center rounded-md px-4 text-base text-slate-300 hover:bg-white/5"
          >
            <LogOut className="mr-2.5 h-4 w-4" />
            Sign out
          </button>
        </div>

        {revisions.length > 0 && (
          <div className="mt-6 border-t border-white/10 pt-5">
            <h3 className="flex items-center gap-2 text-[13px] font-semibold text-slate-200">
              <Clock3 className="h-4 w-4 text-sky-400" />
              Published history
            </h3>
            <p className="mt-1 text-[11px] text-slate-500">
              Restoring puts a version back into the draft. It goes live only when you publish.
            </p>
            <div className="mt-3 space-y-2">
              {revisions.map(revision => (
                <div
                  key={revision.id}
                  className="flex items-center gap-3 rounded-lg border border-white/10 bg-black/30 p-3"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12px] font-medium text-slate-200">
                      Version {revision.version}
                    </span>
                    <span className="block truncate text-[11px] text-slate-500">
                      {new Date(revision.created_at).toLocaleString()}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onRestore(revision)}
                    disabled={Boolean(busy)}
                    className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-[12px] text-sky-400 hover:bg-white/5"
                  >
                    {busy === `restore-${revision.id}` ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RotateCcw className="h-3.5 w-3.5" />
                    )}
                    Restore
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
