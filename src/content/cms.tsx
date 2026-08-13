import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, fetchPublishedContent } from '@/lib/api';
import {
  DEFAULT_CONTENT,
  type CmsDocumentContent,
  type CmsDocumentKey,
} from './default-content';

type ContentMap = Record<CmsDocumentKey, CmsDocumentContent>;

interface ContentContextValue {
  content: ContentMap;
  loading: boolean;
  usingFallbacks: boolean;
  refresh: () => Promise<void>;
}

const ContentContext = createContext<ContentContextValue>({
  content: DEFAULT_CONTENT,
  loading: false,
  usingFallbacks: true,
  refresh: async () => undefined,
});

function isObject(value: unknown): value is CmsDocumentContent {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

interface ContentProviderProps {
  children: React.ReactNode;
  draft?: boolean;
}

/**
 * Public pages read the content file written at publish time, so they depend on
 * neither the API nor the database. The admin preview reads drafts through the
 * API instead. Checked-in defaults render first and remain the fallback if
 * nothing has been published yet or the file cannot be fetched.
 */
export function ContentProvider({ children, draft = false }: ContentProviderProps) {
  const [content, setContent] = useState<ContentMap>(DEFAULT_CONTENT);
  const [loading, setLoading] = useState(true);
  const [usingFallbacks, setUsingFallbacks] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const documents = draft
        ? Object.fromEntries((await api.documents()).map(row => [row.key, row.draft_content]))
        : await fetchPublishedContent();

      const next: ContentMap = { ...DEFAULT_CONTENT };
      let applied = 0;
      for (const [key, value] of Object.entries(documents)) {
        if (key in DEFAULT_CONTENT && isObject(value)) {
          next[key as CmsDocumentKey] = value;
          applied += 1;
        }
      }
      setContent(next);
      setUsingFallbacks(applied === 0);
    } catch {
      // A missing or unreachable CMS must never blank or break the public site.
      setContent(DEFAULT_CONTENT);
      setUsingFallbacks(true);
    }
    setLoading(false);
  }, [draft]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!draft) return;
    const handleMessage = (event: MessageEvent) => {
      if (event.origin === window.location.origin && event.data?.type === 'cms:refresh') {
        void refresh();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [draft, refresh]);

  const value = useMemo(
    () => ({ content, loading, usingFallbacks, refresh }),
    [content, loading, usingFallbacks, refresh],
  );

  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}

export function useContent<T = CmsDocumentContent>(key: CmsDocumentKey): T {
  return useContext(ContentContext).content[key] as T;
}

export function useContentStatus() {
  const { loading, usingFallbacks, refresh } = useContext(ContentContext);
  return { loading, usingFallbacks, refresh };
}

export function cmsField(document: CmsDocumentKey, field: string) {
  return {
    'data-cms-document': document,
    'data-cms-field': field,
  };
}
