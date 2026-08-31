import React, { forwardRef } from 'react';
import { RefreshCw } from 'lucide-react';

interface PreviewPanelProps {
  src: string;
  saved: boolean;
  onRefresh: () => void;
}

/**
 * The draft preview. It renders the real site against draft content, and a tap
 * inside it selects the field behind whatever was tapped — which is how a field
 * gets into the AI instruction without hunting for it in a list.
 */
export const PreviewPanel = forwardRef<HTMLIFrameElement, PreviewPanelProps>(
  ({ src, saved, onRefresh }, ref) => (
    <div className="flex min-h-0 flex-1 flex-col bg-[#05080d]">
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-white/10 px-3 text-[11px] text-slate-500">
        <span className="truncate">
          {saved ? 'Draft preview — tap any text to select its field' : 'Save the draft to see your latest changes here'}
        </span>
        <button
          type="button"
          onClick={onRefresh}
          aria-label="Refresh the preview"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg hover:text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      </div>
      <iframe ref={ref} src={src} title="Draft preview" className="min-h-0 w-full flex-1 border-0 bg-[#0D0D0D]" />
    </div>
  ),
);

PreviewPanel.displayName = 'PreviewPanel';
