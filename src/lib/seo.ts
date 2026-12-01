import { useEffect } from 'react';

interface PageSEOProps {
  title: string;
  description: string;
  image?: string;
  type?: 'website' | 'article';
  jsonLd?: Record<string, unknown>;
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function usePageSEO({ title, description, image, type = 'website', jsonLd }: PageSEOProps) {
  useEffect(() => {
    const fullTitle = title.includes('Silver Health Awareness Initiative')
      ? title
      : `${title} | Silver Health Awareness Initiative`;

    document.title = fullTitle;

    const currentUrl = window.location.origin + window.location.pathname;
    const absoluteImage = image
      ? image.startsWith('http')
        ? image
        : `${window.location.origin}${image}`
      : undefined;

    setMetaTag('name', 'description', description);
    setMetaTag('property', 'og:title', fullTitle);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:type', type);
    setMetaTag('property', 'og:url', currentUrl);
    setMetaTag('name', 'twitter:title', fullTitle);
    setMetaTag('name', 'twitter:description', description);

    if (absoluteImage) {
      setMetaTag('property', 'og:image', absoluteImage);
      setMetaTag('name', 'twitter:image', absoluteImage);
    }

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', currentUrl);

    const scriptId = 'dynamic-page-jsonld';
    const existingScript = document.getElementById(scriptId);
    if (jsonLd) {
      const script = existingScript || document.createElement('script');
      script.id = scriptId;
      script.setAttribute('type', 'application/ld+json');
      script.textContent = JSON.stringify(jsonLd);
      if (!existingScript) {
        document.head.appendChild(script);
      }
    } else if (existingScript) {
      existingScript.remove();
    }

    return () => {
      const cleanup = document.getElementById(scriptId);
      if (cleanup) cleanup.remove();
    };
  }, [title, description, image, type, jsonLd]);
}
