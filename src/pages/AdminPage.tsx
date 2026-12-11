import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ShieldAlert, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '../components/common/Button';
import { ErrorState } from '../components/common/ErrorState';
import { useAuth } from '../hooks/useAuth';
import { adminService, type AdminSummary } from '../services/adminService';
import type { ContentSourceRecord, TitleRecord } from '../types/catalog';
import { updatePageMeta } from '../utils/seo';

const titleFormSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]*$/, 'Letters, numbers, underscores, or dashes only').max(128).optional(),
  type: z.enum(['movie', 'tv']),
  title: z.string().min(1, 'Title is required').max(200),
  overview: z.string().min(5, 'Overview is required').max(2000),
  releaseDate: z.string().min(4).max(32),
  rating: z.coerce.number().min(0).max(10).optional(),
  runtime: z.coerce.number().int().min(1).max(1500).optional(),
  genresText: z.string().min(1, 'Provide at least one genre'),
  originalLanguage: z.string().min(2).max(16),
  categoriesText: z.string().min(1, 'Provide at least one category slug'),
  trailerUrl: z.string().max(500).optional(),
  isFeatured: z.boolean(),
  isPublished: z.boolean(),
  playbackStatus: z.enum(['unavailable', 'trailer_only', 'licensed']),
});

const sourceFormSchema = z.object({
  titleId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
  provider: z.string().min(1).max(100),
  sourceType: z.enum(['hls', 'dash', 'mp4']),
  sourceReference: z.string().min(1).max(500),
  territoriesText: z.string().min(2),
  isLicensed: z.boolean(),
  licenseStatus: z.enum(['active', 'expired', 'revoked', 'pending']),
  expiresAt: z.string().max(64).optional(),
});

type TitleFormValues = z.infer<typeof titleFormSchema>;
type SourceFormValues = z.infer<typeof sourceFormSchema>;

export function AdminPage() {
  const { user, authReady, openLoginModal } = useAuth();
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [titles, setTitles] = useState<TitleRecord[]>([]);
  const [sources, setSources] = useState<ContentSourceRecord[]>([]);
  const [verifying, setVerifying] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    updatePageMeta({
      title: 'Catalog Administration – Cineva',
      description: 'Protected catalog management and verified distribution source registry.',
      canonicalPath: '/admin',
      robots: 'noindex, nofollow',
    });
  }, []);

  const titleForm = useForm<TitleFormValues>({
    resolver: zodResolver(titleFormSchema) as never,
    defaultValues: {
      id: '',
      type: 'movie',
      title: '',
      overview: '',
      releaseDate: '2026-12-01',
      rating: 8.0,
      runtime: 120,
      genresText: 'Drama, Thriller',
      originalLanguage: 'en',
      categoriesText: 'trending, hollywood',
      trailerUrl: '',
      isFeatured: false,
      isPublished: true,
      playbackStatus: 'trailer_only',
    },
  });

  const sourceForm = useForm<SourceFormValues>({
    resolver: zodResolver(sourceFormSchema) as never,
    defaultValues: {
      titleId: 'movie_001',
      provider: 'licensed-partner',
      sourceType: 'hls',
      sourceReference: '',
      territoriesText: 'US, PK',
      isLicensed: false,
      licenseStatus: 'pending',
      expiresAt: '',
    },
  });

  const loadAdminData = async () => {
    setVerifying(true);
    setAccessDenied(false);
    setErrorMsg(null);
    try {
      const serverSummary = await adminService.verifyAndGetSummary();
      setSummary(serverSummary);
      const [fsTitles, fsSources] = await Promise.all([
        adminService.listFirestoreTitles().catch(() => []),
        adminService.listContentSources().catch(() => []),
      ]);
      setTitles(fsTitles);
      setSources(fsSources);
    } catch {
      setAccessDenied(true);
    } finally {
      setVerifying(false);
    }
  };

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setVerifying(false);
      setAccessDenied(true);
      return;
    }
    void loadAdminData();
  }, [authReady, user]);

  if (!authReady || verifying) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 animate-pulse space-y-6">
        <div className="h-8 w-64 rounded bg-[#191C24]" />
        <div className="h-48 rounded-[12px] bg-[#111319] border border-[#292D37]" />
      </div>
    );
  }

  if (!user || accessDenied) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16">
        <div
          role="alert"
          className="rounded-[14px] bg-[#111319] border border-[#292D37] p-8 text-center space-y-4"
        >
          <div className="w-12 h-12 rounded-[10px] bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6 text-red-400" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-white">Administrator Access Denied</h1>
          <p className="text-sm text-[#A4A8B5]">
            {user
              ? 'Your account does not have server-verified administrator privileges.'
              : 'Sign in with a verified administrator account to access catalog controls.'}
          </p>
          {!user && (
            <Button variant="primary" size="md" onClick={() => openLoginModal()}>
              Sign In
            </Button>
          )}
        </div>
      </div>
    );
  }

  const onSaveTitle = async (values: TitleFormValues) => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminService.saveTitle({
        id: values.id?.trim() || undefined,
        type: values.type,
        title: values.title,
        overview: values.overview,
        releaseDate: values.releaseDate,
        rating: values.rating ?? null,
        runtime: values.runtime ?? null,
        genres: values.genresText.split(',').map((s) => s.trim()).filter(Boolean),
        originalLanguage: values.originalLanguage,
        categoryIds: values.categoriesText.split(',').map((s) => s.trim()).filter(Boolean),
        trailerUrl: values.trailerUrl?.trim() || null,
        isFeatured: values.isFeatured,
        isPublished: values.isPublished,
        playbackStatus: values.playbackStatus,
      });
      titleForm.reset();
      setFeedback('Catalog title saved and synchronized.');
      await loadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save catalog title.');
    }
  };

  const onSaveSource = async (values: SourceFormValues) => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminService.saveContentSource({
        titleId: values.titleId,
        provider: values.provider,
        sourceType: values.sourceType,
        sourceReference: values.sourceReference,
        territories: values.territoriesText.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean),
        isLicensed: values.isLicensed,
        licenseStatus: values.licenseStatus,
        expiresAt: values.expiresAt?.trim() || null,
      });
      setFeedback('Playback source rights record saved.');
      await loadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save content source.');
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-8 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white">Catalog Administration</h1>
        <p className="mt-1 text-sm text-[#A4A8B5]">
          Manage curated titles, featured selections, and verified distribution rights.
        </p>
      </div>

      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="p-4 rounded-[12px] bg-[#191C24] border border-[#292D37]">
            <p className="text-xs text-[#A4A8B5]">Base Catalog</p>
            <p className="mt-1 text-2xl font-bold text-white tabular-nums">{summary.totalTitles}</p>
          </div>
          <div className="p-4 rounded-[12px] bg-[#191C24] border border-[#292D37]">
            <p className="text-xs text-[#A4A8B5]">Firestore Custom</p>
            <p className="mt-1 text-2xl font-bold text-white tabular-nums">{titles.length}</p>
          </div>
          <div className="p-4 rounded-[12px] bg-[#191C24] border border-[#292D37]">
            <p className="text-xs text-[#A4A8B5]">Collections</p>
            <p className="mt-1 text-2xl font-bold text-white tabular-nums">{summary.categoriesCount}</p>
          </div>
          <div className="p-4 rounded-[12px] bg-[#191C24] border border-[#292D37]">
            <p className="text-xs text-[#A4A8B5]">Rights Records</p>
            <p className="mt-1 text-2xl font-bold text-white tabular-nums">
              {Math.max(summary.contentSourcesCount, sources.length)}
            </p>
          </div>
          <div className="p-4 rounded-[12px] bg-[#191C24] border border-[#292D37]">
            <p className="text-xs text-[#A4A8B5]">TMDB Feed</p>
            <p className="mt-1 text-sm font-semibold text-white">
              {summary.tmdbConnected ? 'Connected' : 'Demo Seed Mode'}
            </p>
          </div>
        </div>
      )}

      {feedback && (
        <div role="status" className="p-3.5 rounded-[10px] bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-300">
          {feedback}
        </div>
      )}
      {errorMsg && <ErrorState message={errorMsg} />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Create / Update Title Form */}
        <form
          onSubmit={titleForm.handleSubmit(onSaveTitle)}
          className="rounded-[12px] bg-[#111319] border border-[#292D37] p-6 space-y-4"
        >
          <h2 className="text-lg font-semibold text-white">Add or Update Catalog Title</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="adm-id" className="block text-xs text-[#A4A8B5] mb-1">
                Custom ID (optional)
              </label>
              <input
                id="adm-id"
                type="text"
                placeholder="e.g. movie_custom_1"
                {...titleForm.register('id')}
                className="w-full px-3 py-2 rounded-[8px] bg-[#191C24] border border-[#292D37] text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="adm-type" className="block text-xs text-[#A4A8B5] mb-1">
                Type
              </label>
              <select
                id="adm-type"
                {...titleForm.register('type')}
                className="w-full px-3 py-2 rounded-[8px] bg-[#191C24] border border-[#292D37] text-sm text-white"
              >
                <option value="movie">Movie</option>
                <option value="tv">TV Series</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="adm-title" className="block text-xs text-[#A4A8B5] mb-1">
              Title
            </label>
            <input
              id="adm-title"
              type="text"
              {...titleForm.register('title')}
              className="w-full px-3 py-2 rounded-[8px] bg-[#191C24] border border-[#292D37] text-sm text-white"
            />
          </div>

          <div>
            <label htmlFor="adm-overview" className="block text-xs text-[#A4A8B5] mb-1">
              Synopsis
            </label>
            <textarea
              id="adm-overview"
              rows={3}
              {...titleForm.register('overview')}
              className="w-full px-3 py-2 rounded-[8px] bg-[#191C24] border border-[#292D37] text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="adm-release" className="block text-xs text-[#A4A8B5] mb-1">
                Release Date
              </label>
              <input
                id="adm-release"
                type="text"
                {...titleForm.register('releaseDate')}
                className="w-full px-3 py-2 rounded-[8px] bg-[#191C24] border border-[#292D37] text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="adm-lang" className="block text-xs text-[#A4A8B5] mb-1">
                Language Code
              </label>
              <input
                id="adm-lang"
                type="text"
                {...titleForm.register('originalLanguage')}
                className="w-full px-3 py-2 rounded-[8px] bg-[#191C24] border border-[#292D37] text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="adm-rating" className="block text-xs text-[#A4A8B5] mb-1">
                Rating (0–10)
              </label>
              <input
                id="adm-rating"
                type="number"
                step="0.1"
                {...titleForm.register('rating')}
                className="w-full px-3 py-2 rounded-[8px] bg-[#191C24] border border-[#292D37] text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="adm-genres" className="block text-xs text-[#A4A8B5] mb-1">
                Genres (comma-separated)
              </label>
              <input
                id="adm-genres"
                type="text"
                {...titleForm.register('genresText')}
                className="w-full px-3 py-2 rounded-[8px] bg-[#191C24] border border-[#292D37] text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="adm-cats" className="block text-xs text-[#A4A8B5] mb-1">
                Category Slugs
              </label>
              <input
                id="adm-cats"
                type="text"
                {...titleForm.register('categoriesText')}
                className="w-full px-3 py-2 rounded-[8px] bg-[#191C24] border border-[#292D37] text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="adm-trailer" className="block text-xs text-[#A4A8B5] mb-1">
              Official Trailer URL (YouTube embed)
            </label>
            <input
              id="adm-trailer"
              type="text"
              placeholder="https://www.youtube.com/embed/..."
              {...titleForm.register('trailerUrl')}
              className="w-full px-3 py-2 rounded-[8px] bg-[#191C24] border border-[#292D37] text-sm text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-1 text-sm text-[#A4A8B5]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" {...titleForm.register('isPublished')} />
              Published
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" {...titleForm.register('isFeatured')} />
              Featured in Hero
            </label>
          </div>

          <Button type="submit" variant="primary" size="md" disabled={titleForm.formState.isSubmitting}>
            {titleForm.formState.isSubmitting ? 'Saving...' : 'Save Catalog Entry'}
          </Button>
        </form>

        {/* Verified Content Source Rights Form */}
        <form
          onSubmit={sourceForm.handleSubmit(onSaveSource)}
          className="rounded-[12px] bg-[#111319] border border-[#292D37] p-6 space-y-4"
        >
          <h2 className="text-lg font-semibold text-white">Verified Playback Rights Record</h2>
          <p className="text-xs text-[#A4A8B5]">
            Playback remains blocked unless a valid HTTPS licensed source, active status, territory,
            and non-expired window are verified server-side.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="src-titleId" className="block text-xs text-[#A4A8B5] mb-1">
                Title ID
              </label>
              <input
                id="src-titleId"
                type="text"
                {...sourceForm.register('titleId')}
                className="w-full px-3 py-2 rounded-[8px] bg-[#191C24] border border-[#292D37] text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="src-provider" className="block text-xs text-[#A4A8B5] mb-1">
                Licensed Provider
              </label>
              <input
                id="src-provider"
                type="text"
                {...sourceForm.register('provider')}
                className="w-full px-3 py-2 rounded-[8px] bg-[#191C24] border border-[#292D37] text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="src-type" className="block text-xs text-[#A4A8B5] mb-1">
                Stream Format
              </label>
              <select
                id="src-type"
                {...sourceForm.register('sourceType')}
                className="w-full px-3 py-2 rounded-[8px] bg-[#191C24] border border-[#292D37] text-sm text-white"
              >
                <option value="hls">HLS (.m3u8)</option>
                <option value="dash">DASH (.mpd)</option>
                <option value="mp4">MP4</option>
              </select>
            </div>
            <div>
              <label htmlFor="src-status" className="block text-xs text-[#A4A8B5] mb-1">
                License Status
              </label>
              <select
                id="src-status"
                {...sourceForm.register('licenseStatus')}
                className="w-full px-3 py-2 rounded-[8px] bg-[#191C24] border border-[#292D37] text-sm text-white"
              >
                <option value="pending">Pending</option>
                <option value="active">Active</option>
                <option value="expired">Expired</option>
                <option value="revoked">Revoked</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="src-ref" className="block text-xs text-[#A4A8B5] mb-1">
              Authorized HTTPS Stream Reference
            </label>
            <input
              id="src-ref"
              type="text"
              placeholder="https://..."
              {...sourceForm.register('sourceReference')}
              className="w-full px-3 py-2 rounded-[8px] bg-[#191C24] border border-[#292D37] text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="src-terr" className="block text-xs text-[#A4A8B5] mb-1">
                Territories (comma-separated)
              </label>
              <input
                id="src-terr"
                type="text"
                {...sourceForm.register('territoriesText')}
                className="w-full px-3 py-2 rounded-[8px] bg-[#191C24] border border-[#292D37] text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="src-exp" className="block text-xs text-[#A4A8B5] mb-1">
                Expiry ISO Date (optional)
              </label>
              <input
                id="src-exp"
                type="text"
                placeholder="2027-12-31T00:00:00Z"
                {...sourceForm.register('expiresAt')}
                className="w-full px-3 py-2 rounded-[8px] bg-[#191C24] border border-[#292D37] text-sm text-white"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-[#A4A8B5] cursor-pointer">
            <input type="checkbox" {...sourceForm.register('isLicensed')} />
            Rights verified and licensed for distribution
          </label>

          <div>
            <Button type="submit" variant="secondary" size="md" disabled={sourceForm.formState.isSubmitting}>
              Save Rights Record
            </Button>
          </div>
        </form>
      </div>

      {/* Firestore Custom Titles Management Table */}
      <section className="rounded-[12px] bg-[#111319] border border-[#292D37] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#292D37]">
          <h2 className="text-lg font-semibold text-white">Firestore Catalog Entries</h2>
        </div>
        {titles.length === 0 ? (
          <div className="p-6 text-sm text-[#A4A8B5]">
            No custom Firestore catalog entries created yet. Add one using the form above.
          </div>
        ) : (
          <div className="divide-y divide-[#292D37]">
            {titles.map((item) => (
              <div
                key={item.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{item.title}</p>
                  <p className="text-xs text-[#A4A8B5] mt-0.5 tabular-nums">
                    {item.id} · {item.type.toUpperCase()} · {item.isPublished ? 'Published' : 'Unpublished'} ·{' '}
                    {item.isFeatured ? 'Featured' : 'Standard'}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void adminService.togglePublished(item).then(loadAdminData)}
                  >
                    {item.isPublished ? 'Unpublish' : 'Publish'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Delete ${item.title}`}
                    onClick={() => void adminService.deleteTitle(item.id).then(loadAdminData)}
                  >
                    <Trash2 className="w-4 h-4 text-red-400" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
