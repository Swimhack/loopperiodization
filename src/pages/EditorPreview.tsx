import React, { useEffect, useState } from 'react';
import About from './About';
import { ContentProvider, useContentStatus } from '@/content/cms';

function PreviewBridge() {
  const [selected, setSelected] = useState<HTMLElement | null>(null);
  const { usingFallbacks } = useContentStatus();

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const editable = target?.closest<HTMLElement>('[data-cms-document][data-cms-field]');
      if (!editable) return;
      event.preventDefault();
      event.stopPropagation();
      selected?.classList.remove('cms-preview-selected');
      editable.classList.add('cms-preview-selected');
      setSelected(editable);
      window.parent.postMessage({
        type: 'cms:select',
        document: editable.dataset.cmsDocument,
        field: editable.dataset.cmsField,
      }, window.location.origin);
    };
    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [selected]);

  return usingFallbacks ? (
    <div className="fixed left-3 right-3 bottom-3 z-[100] bg-amber-500 text-black rounded-lg px-4 py-2 text-xs font-semibold shadow-xl">
      CMS drafts are unavailable. The preview is showing checked-in fallback content.
    </div>
  ) : null;
}

export default function EditorPreview() {
  return (
    <ContentProvider draft>
      <style>{`
        [data-cms-document][data-cms-field] { cursor: pointer; }
        [data-cms-document][data-cms-field]:hover {
          outline: 2px dashed rgba(96, 165, 250, .9);
          outline-offset: 3px;
        }
        .cms-preview-selected {
          outline: 3px solid #3b82f6 !important;
          outline-offset: 3px !important;
        }
      `}</style>
      <PreviewBridge />
      <About />
    </ContentProvider>
  );
}
