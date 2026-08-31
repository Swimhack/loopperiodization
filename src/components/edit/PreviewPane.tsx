import React, { useEffect, useRef, useState } from 'react';
import { Monitor, MousePointerClick, RefreshCw, Smartphone, Tablet, TextCursorInput } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CmsValue } from '@/content/default-content';

type Device = 'phone' | 'tablet' | 'desktop';

const DEVICES: Array<{ id: Device; label: string; icon: typeof Smartphone; width: number | null }> = [
  { id: 'phone', label: 'Phone', icon: Smartphone, width: 390 },
  { id: 'tablet', label: 'Tablet', icon: Tablet, width: 834 },
  { id: 'desktop', label: 'Desktop', icon: Monitor, width: null },
];

export interface PreviewPaneProps {
  src: string;
  /** Unsaved changes, as `document -> { path: value }`, mirrored into the frame. */
  overlay: Record<string, Record<string, CmsValue>>;
  refreshToken: number;
  inlineEdit: boolean;
  onToggleInlineEdit: (next: boolean) => void;
}

/**
 * The draft preview.
 *
 * Unsaved edits are pushed into the frame as a patch rather than saved and
 * reloaded, so what you see is the draft in front of you, including changes an
 * assistant patch just made, without anything reaching the database first.
 */
export function PreviewPane({
  src,
  overlay,
  refreshToken,
  inlineEdit,
  onToggleInlineEdit,
}: PreviewPaneProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [device, setDevice] = useState<Device>('desktop');
  const [ready, setReady] = useState(false);

  const post = (message: Record<string, unknown>) => {
    frame.current?.contentWindow?.postMessage(message, window.location.origin);
  };

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => post({ type: 'cms:patch', documents: overlay }), 120);
    return () => window.clearTimeout(timer);
  }, [overlay, ready]);

  useEffect(() => {
    if (ready) post({ type: 'cms:mode', inlineEdit });
  }, [inlineEdit, ready]);

  useEffect(() => {
    if (refreshToken > 0 && ready) post({ type: 'cms:refresh' });
  }, [refreshToken, ready]);

  const width = DEVICES.find(entry => entry.id === device)?.width ?? null;

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-[#05080d]">
      <div className="flex h-11 shrink-0 items-center gap-1 border-b border-white/10 px-2">
        <div className="flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5">
          {DEVICES.map(entry => {
            const Icon = entry.icon;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => setDevice(entry.id)}
                aria-label={`${entry.label} preview`}
                aria-pressed={device === entry.id}
                className={cn(
                  'grid h-8 w-9 place-items-center rounded-md text-slate-500',
                  device === entry.id && 'bg-white/10 text-white',
                )}
              >
                <Icon className="h-4 w-4" />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onToggleInlineEdit(!inlineEdit)}
          aria-pressed={inlineEdit}
          className={cn(
            'ml-1 flex h-8 items-center gap-1.5 rounded-lg px-2 text-[12px]',
            inlineEdit ? 'bg-[#FF1A1A]/15 text-[#FF8080]' : 'text-slate-500 hover:text-slate-300',
          )}
        >
          {inlineEdit ? (
            <TextCursorInput className="h-3.5 w-3.5" />
          ) : (
            <MousePointerClick className="h-3.5 w-3.5" />
          )}
          <span>{inlineEdit ? 'Typing' : 'Select'}</span>
        </button>

        <p className="ml-auto hidden min-w-0 truncate pr-1 text-[11px] text-slate-500 sm:block">
          {inlineEdit ? 'Tap text to type, tap away to keep' : 'Tap text to select its field'}
        </p>
        <button
          type="button"
          onClick={() => post({ type: 'cms:refresh' })}
          aria-label="Reload the preview"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-500 hover:text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        <div
          className="mx-auto h-full transition-[width]"
          style={width ? { width, maxWidth: '100%' } : undefined}
        >
          <iframe
            ref={frame}
            src={src}
            title="Draft preview"
            onLoad={() => setReady(true)}
            className="h-full min-h-[420px] w-full border-0 bg-[#0D0D0D]"
          />
        </div>
      </div>
    </div>
  );
}
