import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ProfileCard } from '../components/user/ProfileCard';
import { useAuth } from '../hooks/useAuth';
import { useWatchlist } from '../hooks/useWatchlist';
import { profileService } from '../services/profileService';
import { updatePageMeta } from '../utils/seo';

const profileSchema = z.object({
  displayName: z.string().min(2, 'Display name must be at least 2 characters').max(100),
  preferredLanguage: z.string().min(2).max(16),
  preferredRegion: z.string().min(2).max(16),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export function ProfilePage() {
  const {
    user,
    profile,
    authReady,
    isAdmin,
    openLoginModal,
    logout,
    refreshProfile,
    setPreferredLanguage,
  } = useAuth();
  const { items } = useWatchlist();
  const navigate = useNavigate();

  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      displayName: profile?.displayName || user?.displayName || '',
      preferredLanguage: profile?.preferredLanguage || 'en',
      preferredRegion: profile?.preferredRegion || 'US',
    },
  });

  useEffect(() => {
    updatePageMeta({
      title: 'Profile & Preferences – Cineva',
      description: 'Manage your Cineva profile, language preferences, and account data.',
      canonicalPath: '/profile',
      robots: 'noindex, nofollow',
    });
  }, []);

  useEffect(() => {
    if (profile) {
      form.reset({
        displayName: profile.displayName || user?.displayName || '',
        preferredLanguage: profile.preferredLanguage || 'en',
        preferredRegion: profile.preferredRegion || 'US',
      });
    }
  }, [profile, user, form]);

  if (!authReady) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 animate-pulse space-y-4">
        <div className="h-32 rounded-[12px] bg-[#191C24]" />
        <div className="h-64 rounded-[12px] bg-[#111319]" />
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <EmptyState
          title="Sign in to view your profile"
          description="Manage your discovery language, territory preferences, and saved watchlist data."
          action={
            <Button variant="primary" size="md" onClick={() => openLoginModal()}>
              Sign in with Google
            </Button>
          }
        />
      </div>
    );
  }

  const onSubmit = async (values: ProfileFormValues) => {
    setSavedNotice(null);
    setErrorNotice(null);
    try {
      await profileService.updatePreferences(user.uid, values);
      setPreferredLanguage(values.preferredLanguage);
      await refreshProfile();
      setSavedNotice('Preferences saved to your profile.');
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Unable to save preferences.');
    }
  };

  const handleDeleteData = async () => {
    setErrorNotice(null);
    try {
      await profileService.deleteUserData(user.uid);
      await logout();
      navigate('/');
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Unable to delete account data.');
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-bold text-white">Profile & Preferences</h1>
        <div className="flex items-center gap-2.5">
          {isAdmin && (
            <Link to="/admin">
              <Button variant="secondary" size="sm">
                Open Admin
              </Button>
            </Link>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void logout().then(() => navigate('/'))}
          >
            Sign Out
          </Button>
        </div>
      </div>

      <ProfileCard profile={profile} isAdmin={isAdmin} watchlistCount={items.length} />

      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="rounded-[12px] bg-[#111319] border border-[#292D37] p-6 space-y-5"
      >
        <h2 className="text-lg font-semibold text-white">Discovery Preferences</h2>

        <div className="space-y-1.5">
          <label htmlFor="displayName" className="block text-xs font-medium text-[#A4A8B5]">
            Display Name
          </label>
          <input
            id="displayName"
            type="text"
            {...form.register('displayName')}
            className="w-full px-3.5 py-2.5 rounded-[8px] bg-[#191C24] border border-[#292D37] text-sm text-white focus:border-[#FF5A36] focus:outline-none"
          />
          {form.formState.errors.displayName && (
            <p className="text-xs text-red-400">{form.formState.errors.displayName.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="preferredLanguage" className="block text-xs font-medium text-[#A4A8B5]">
              Preferred Language
            </label>
            <select
              id="preferredLanguage"
              {...form.register('preferredLanguage')}
              className="w-full px-3.5 py-2.5 rounded-[8px] bg-[#191C24] border border-[#292D37] text-sm text-white focus:border-[#FF5A36] focus:outline-none"
            >
              <option value="all">All Languages</option>
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="ko">Korean</option>
              <option value="zh">Mandarin</option>
              <option value="ta">Tamil</option>
              <option value="pa">Punjabi</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="preferredRegion" className="block text-xs font-medium text-[#A4A8B5]">
              Rights Territory
            </label>
            <select
              id="preferredRegion"
              {...form.register('preferredRegion')}
              className="w-full px-3.5 py-2.5 rounded-[8px] bg-[#191C24] border border-[#292D37] text-sm text-white focus:border-[#FF5A36] focus:outline-none"
            >
              <option value="US">United States (US)</option>
              <option value="PK">Pakistan (PK)</option>
              <option value="IN">India (IN)</option>
              <option value="GB">United Kingdom (GB)</option>
              <option value="KR">South Korea (KR)</option>
            </select>
          </div>
        </div>

        {savedNotice && (
          <p role="status" className="text-xs text-emerald-400">
            {savedNotice}
          </p>
        )}
        {errorNotice && (
          <p role="alert" className="text-xs text-red-400">
            {errorNotice}
          </p>
        )}

        <Button type="submit" variant="primary" size="md" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Saving...' : 'Save Preferences'}
        </Button>
      </form>

      <div className="rounded-[12px] bg-[#111319] border border-[#292D37] p-6 space-y-3">
        <h2 className="text-base font-semibold text-white">Account Data Management</h2>
        <p className="text-xs text-[#A4A8B5] leading-relaxed">
          You can permanently remove your saved watchlist and profile preferences stored in Firestore
          at any time.
        </p>
        {!confirmDelete ? (
          <Button variant="secondary" size="sm" onClick={() => setConfirmDelete(true)}>
            Delete my stored data
          </Button>
        ) : (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button variant="danger" size="sm" onClick={() => void handleDeleteData()}>
              Confirm permanent deletion
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
