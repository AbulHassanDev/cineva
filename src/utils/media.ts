import type { TitleType } from '../types/catalog';

const LANGUAGE_LABELS: Record<string, string> = {
  en: 'English',
  hi: 'Hindi',
  ko: 'Korean',
  zh: 'Mandarin',
  ta: 'Tamil',
  te: 'Telugu',
  ml: 'Malayalam',
  pa: 'Punjabi',
  es: 'Spanish',
  fr: 'French',
  ja: 'Japanese',
};

export function formatLanguageLabel(code: string): string {
  const lower = (code || 'en').toLowerCase();
  return LANGUAGE_LABELS[lower] || lower.toUpperCase();
}

export function formatYear(releaseDate?: string): string {
  if (!releaseDate) return 'TBA';
  const match = releaseDate.match(/^(\d{4})/);
  return match ? match[1] : 'TBA';
}

export function formatRuntime(minutes?: number | null, type?: TitleType): string {
  if (!minutes || minutes <= 0) return '';
  if (type === 'tv') return `${minutes}m / ep`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function getDetailPath(id: string, type: TitleType): string {
  return type === 'tv' ? `/series/${encodeURIComponent(id)}` : `/title/${encodeURIComponent(id)}`;
}

const SAFE_LOCAL_ARTWORK_REGEX = /^\/api\/artwork\/(poster|backdrop)\/[a-zA-Z0-9_-]{1,128}$/;

export function isSafeMediaUrl(url?: string | null): boolean {
  if (!url) return false;
  if (SAFE_LOCAL_ARTWORK_REGEX.test(url)) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

export function getSafeImageUrl(url: string | undefined, fallbackPath: string): string {
  if (isSafeMediaUrl(url)) return url!;
  return fallbackPath;
}
