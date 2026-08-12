import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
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
 * Public pages read published CMS documents. The admin preview reads drafts.
 * Checked-in defaults are always rendered first and remain the fallback if the
 * CMS migration has not been applied or Supabase is temporarily unavailable.
 */
export function ContentProvider({ children, draft = false }: ContentProviderProps) {
  const [content, setContent] = useState<ContentMap>(DEFAULT_CONTENT);
  const [loading, setLoading] = useState(true);
  const [usingFallbacks, setUsingFallbacks] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const field = draft ? 'draft_content' : 'published_content';
    const query = draft
      ? supabase.from('cms_documents').select('key,draft_content')
      : supabase.from('cms_published_documents').select('key,published_content');
    const { data, error } = await query;

    if (!error && data) {
      const next: ContentMap = { ...DEFAULT_CONTENT };
      for (const row of data as unknown as Array<Record<string, unknown>>) {
        const key = row.key as CmsDocumentKey;
        const value = row[field];
        if (key in DEFAULT_CONTENT && isObject(value)) next[key] = value;
      }
      setContent(next);
      setUsingFallbacks(data.length === 0);
    } else {
      // A missing CMS must never blank or break the public site.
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
