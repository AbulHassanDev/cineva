import { useEffect } from 'react';
import { updatePageMeta } from '../utils/seo';

export function PrivacyPage() {
  useEffect(() => {
    updatePageMeta({
      title: 'Privacy Policy – Cineva',
      description: 'How Cineva handles authentication, watchlists, preferences, and user data deletion.',
      canonicalPath: '/privacy',
    });
  }, []);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <h1 className="text-3xl font-bold text-white">Privacy Policy</h1>
      <p className="text-sm text-[#A4A8B5] leading-relaxed">
        Cineva collects only the minimum account information required to authenticate your session
        and persist your personal watchlist and discovery preferences.
      </p>

      <div className="rounded-[12px] bg-[#111319] border border-[#292D37] p-6 space-y-4 text-sm text-[#A4A8B5] leading-relaxed">
        <div>
          <h2 className="text-base font-semibold text-white">1. Data We Store</h2>
          <p className="mt-1">
            When you sign in with Google, Firebase Authentication verifies your identity and
            Cloud Firestore stores your display name, email address, language preference, region
            setting, and saved watchlist titles scoped strictly to your user ID.
          </p>
        </div>
        <div>
          <h2 className="text-base font-semibold text-white">2. Guest Browsing</h2>
          <p className="mt-1">
            Guest visitors can browse the catalog, view detail pages, search titles, and play
            official trailers without creating an account. Recent search terms stay locally in your
            browser storage.
          </p>
        </div>
        <div>
          <h2 className="text-base font-semibold text-white">3. Data Deletion</h2>
          <p className="mt-1">
            Signed-in users can permanently delete their stored profile and watchlist records at any
            time from the Profile & Preferences page.
          </p>
        </div>
      </div>
    </div>
  );
}
