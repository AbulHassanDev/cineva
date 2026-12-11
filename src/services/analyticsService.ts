import { track } from '@vercel/analytics';
import { onCLS, onFCP, onINP, onLCP, onTTFB, type Metric } from 'web-vitals';
import type { TitleType } from '../types/catalog';

type AnalyticsProps = Record<string, string | number | boolean>;

let webVitalsInitialized = false;

export function isAnalyticsEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  if ((import.meta.env.VITE_ANALYTICS_ENABLED as string | undefined) === 'false') {
    return false;
  }
  const win = window as Window & { doNotTrack?: string };
  if (navigator.doNotTrack === '1' || win.doNotTrack === '1') {
    return false;
  }
  return true;
}

function safeTrack(eventName: string, props?: AnalyticsProps): void {
  if (!isAnalyticsEnabled()) return;
  try {
    track(eventName, props);
  } catch {
    // Non-blocking analytics failure should never disrupt UX
  }
}

function handleVital(metric: Metric): void {
  safeTrack('web_vital', {
    metric: metric.name,
    rating: metric.rating,
    value: Math.round(metric.name === 'CLS' ? metric.value * 1000 : metric.value),
  });
}

export function initWebVitals(): void {
  if (webVitalsInitialized || !isAnalyticsEnabled()) return;
  webVitalsInitialized = true;

  const start = () => {
    try {
      onCLS(handleVital);
      onINP(handleVital);
      onLCP(handleVital);
      onFCP(handleVital);
      onTTFB(handleVital);
    } catch {
      // Ignore Web Vitals observer errors in restricted browsers
    }
  };

  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  };
  if (typeof win.requestIdleCallback === 'function') {
    win.requestIdleCallback(start, { timeout: 2000 });
  } else {
    window.setTimeout(start, 1200);
  }
}

export function trackPageView(pathname: string): void {
  const cleanPath = pathname.split('?')[0] || '/';
  safeTrack('page_view', { path: cleanPath });
}

export function trackSearch(params: {
  queryLength: number;
  resultsCount: number;
  type?: string;
  hasFilters: boolean;
}): void {
  safeTrack('catalog_search', {
    queryLength: params.queryLength,
    resultsCount: params.resultsCount,
    type: params.type || 'all',
    hasFilters: params.hasFilters,
  });
}

export function trackTitleView(params: {
  titleId: string;
  type: TitleType;
  language: string;
}): void {
  safeTrack('title_detail_view', {
    titleId: params.titleId,
    type: params.type,
    language: params.language,
  });
}

export function trackTrailerPlay(params: {
  titleId: string;
  type: TitleType;
  source: 'hero' | 'details' | 'watch';
}): void {
  safeTrack('trailer_play', {
    titleId: params.titleId,
    type: params.type,
    source: params.source,
  });
}

export function trackWatchlistAction(params: {
  action: 'add' | 'remove';
  titleId: string;
  type: TitleType;
}): void {
  safeTrack('watchlist_action', {
    action: params.action,
    titleId: params.titleId,
    type: params.type,
  });
}

export function trackConciergeEvent(params: {
  action: 'open' | 'prompt_sent' | 'recommendation_click';
  recommendationsCount?: number;
}): void {
  const payload: AnalyticsProps = { action: params.action };
  if (typeof params.recommendationsCount === 'number') {
    payload.recommendationsCount = params.recommendationsCount;
  }
  safeTrack('mood_concierge', payload);
}
