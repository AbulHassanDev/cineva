export function updatePageMeta(opts: {
  title: string;
  description: string;
  canonicalPath?: string;
}): void {
  const fullTitle = opts.title.includes('Cineva') ? opts.title : `${opts.title} – Cineva`;
  document.title = fullTitle;

  const setMeta = (selector: string, content: string) => {
    const el = document.querySelector(selector);
    if (el) {
      el.setAttribute('content', content);
    }
  };

  setMeta('meta[name="description"]', opts.description);
  setMeta('meta[property="og:title"]', fullTitle);
  setMeta('meta[property="og:description"]', opts.description);
  setMeta('meta[name="twitter:title"]', fullTitle);
  setMeta('meta[name="twitter:description"]', opts.description);

  const canonicalHref =
    window.location.origin + (opts.canonicalPath || window.location.pathname);
  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', canonicalHref);
}
