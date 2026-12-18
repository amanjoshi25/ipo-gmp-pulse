import { useEffect } from 'react';

interface DocumentMetaOptions {
  title: string;
  description: string;
}

function setMetaTag(attrName: 'name' | 'property', key: string, content: string): void {
  let meta = document.querySelector<HTMLMetaElement>(
    `meta[${attrName}="${key}"]`,
  );
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute(attrName, key);
    document.head.appendChild(meta);
  }
  meta.content = content;
}

/**
 * Updates document title, meta description, and OpenGraph / Twitter preview tags per route.
 */
export function useDocumentMeta({ title, description }: DocumentMetaOptions): void {
  useEffect(() => {
    document.title = title;
    setMetaTag('name', 'description', description);
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('name', 'twitter:title', title);
    setMetaTag('name', 'twitter:description', description);
  }, [title, description]);
}
