import { useEffect } from 'react';

interface DocumentMetaOptions {
  title: string;
  description: string;
}

/**
 * Updates document title and meta description per route for clean browser tabs and SEO.
 */
export function useDocumentMeta({ title, description }: DocumentMetaOptions): void {
  useEffect(() => {
    document.title = title;
    let meta = document.querySelector<HTMLMetaElement>(
      'meta[name="description"]',
    );
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    meta.content = description;
  }, [title, description]);
}
