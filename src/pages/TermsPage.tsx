import { useEffect } from 'react';
import { updatePageMeta } from '../utils/seo';

export function TermsPage() {
  useEffect(() => {
    updatePageMeta({
      title: 'Terms of Use – Cineva',
      description: 'Cineva discovery platform terms of use and authorized media distribution policy.',
      canonicalPath: '/terms',
    });
  }, []);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <h1 className="text-3xl font-bold text-white">Terms of Use</h1>
      <div className="rounded-[12px] bg-[#111319] border border-[#292D37] p-6 space-y-4 text-sm text-[#A4A8B5] leading-relaxed">
        <div>
          <h2 className="text-base font-semibold text-white">1. Discovery & Metadata Scope</h2>
          <p className="mt-1">
            Cineva provides film and television metadata, schedules, cast details, and links to
            official trailers for informational discovery.
          </p>
        </div>
        <div>
          <h2 className="text-base font-semibold text-white">2. Authorized Playback Policy</h2>
          <p className="mt-1">
            Full media playback is strictly disabled unless an active, licensed distribution source
            and territory entitlement are verified on the server. Cineva does not host, index, or
            distribute unlicensed streams.
          </p>
        </div>
        <div>
          <h2 className="text-base font-semibold text-white">3. Attribution</h2>
          <p className="mt-1">
            This product uses the TMDB API when configured but is not endorsed or certified by TMDB.
          </p>
        </div>
      </div>
    </div>
  );
}
