import React, { useEffect, useRef, useState } from 'react';
import About from './About';
import { ContentProvider, useContentStatus } from '@/content/cms';

const EDITABLE = '[data-cms-document][data-cms-field]';

/**
 * The editor's live draft preview, and the click and type bridge back to it.
 *
 * Selection tells the editor which field a tap refers to. Inline typing commits
 * on blur rather than on every keystroke: the editor echoes the change back as a
 * patch, and echoing mid-word would fight the caret.
 */
function PreviewBridge() {
  const [selected, setSelected] = useState<HTMLElement | null>(null);
  const [inlineEdit, setInlineEdit] = useState(false);
  const { usingFallbacks } = useContentStatus();
  const committed = useRef(new WeakMap<HTMLElement, string>());

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; inlineEdit?: boolean };
      if (data?.type === 'cms:mode' && typeof data.inlineEdit === 'boolean') {
        setInlineEdit(data.inlineEdit);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const editable = target?.closest<HTMLElement>(EDITABLE);
      if (!editable) return;

      // In typing mode the click has to reach the element to place the caret;
      // in selection mode it is swallowed so links do not navigate.
      if (!inlineEdit) {
        event.preventDefault();
        event.stopPropagation();
      }

      selected?.classList.remove('cms-preview-selected');
      editable.classList.add('cms-preview-selected');
      setSelected(editable);

      window.parent.postMessage(
        {
          type: 'cms:select',
          document: editable.dataset.cmsDocument,
          field: editable.dataset.cmsField,
        },
        window.location.origin,
      );
    };

    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [inlineEdit, selected]);

  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>(EDITABLE));

    if (!inlineEdit) {
      for (const node of nodes) node.removeAttribute('contenteditable');
      return;
    }

    for (const node of nodes) {
      // plaintext-only keeps a paste from bringing markup into a text field.
      node.setAttribute('contenteditable', 'plaintext-only');
      node.setAttribute('spellcheck', 'true');
      committed.current.set(node, node.innerText);
    }

    const commit = (node: HTMLElement) => {
      const value = node.innerText.replace(/\s+\n/g, '\n').trim();
      if (value === (committed.current.get(node) ?? '').trim()) return;
      committed.current.set(node, value);
      window.parent.postMessage(
        {
          type: 'cms:edit',
          document: node.dataset.cmsDocument,
          field: node.dataset.cmsField,
          value,
        },
        window.location.origin,
      );
    };

    const handleFocusOut = (event: FocusEvent) => {
      const node = (event.target as HTMLElement | null)?.closest<HTMLElement>(EDITABLE);
      if (node) commit(node);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const node = (event.target as HTMLElement | null)?.closest<HTMLElement>(EDITABLE);
      if (!node) return;
      if (event.key === 'Escape') {
        node.innerText = committed.current.get(node) ?? node.innerText;
        node.blur();
        return;
      }
      // Enter commits rather than adding a line a text field cannot hold.
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        node.blur();
      }
    };

    document.addEventListener('focusout', handleFocusOut, true);
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('focusout', handleFocusOut, true);
      document.removeEventListener('keydown', handleKeyDown, true);
      for (const node of nodes) node.removeAttribute('contenteditable');
    };
  }, [inlineEdit]);

  return usingFallbacks ? (
    <div className="fixed bottom-3 left-3 right-3 z-[100] rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-black shadow-xl">
      CMS drafts are unavailable. The preview is showing checked-in fallback content.
    </div>
  ) : null;
}

export default function AdminPreview() {
  return (
    <ContentProvider draft>
      <style>{`
        [data-cms-document][data-cms-field] { cursor: pointer; }
        [data-cms-document][data-cms-field]:hover {
          outline: 2px dashed rgba(96, 165, 250, .9);
          outline-offset: 3px;
        }
        [contenteditable="plaintext-only"] { cursor: text; }
        [contenteditable="plaintext-only"]:focus {
          outline: 2px solid #22c55e;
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
