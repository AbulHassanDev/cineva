import { useEffect } from 'react';
import { updatePageMeta } from '../utils/seo';

export function AboutPage() {
  useEffect(() => {
    updatePageMeta({
      title: 'About & Attribution – Cineva',
      description: 'About Cineva movie discovery platform, metadata licensing, and contact details.',
      canonicalPath: '/about',
    });
  }, []);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-3">
        <h1 className="text-3xl font-bold text-white">About Cineva</h1>
        <p className="text-sm sm:text-base text-[#A4A8B5] leading-relaxed">
          Cineva is an entertainment discovery platform built for exploring feature films,
          television series, regional cinema, release calendars, and official trailers in one unified
          interface.
        </p>
      </div>

      <section className="rounded-[12px] bg-[#111319] border border-[#292D37] p-6 space-y-3">
        <h2 className="text-lg font-semibold text-white">Metadata & Licensing Attribution</h2>
        <p className="text-sm text-[#A4A8B5] leading-relaxed">
          When TMDB credentials are configured on the server, live film and television metadata,
          release dates, cast credits, and artwork are retrieved through the official TMDB API.
          This product uses the TMDB API but is not endorsed or certified by TMDB.
        </p>
        <p className="text-sm text-[#A4A8B5] leading-relaxed">
          When server-side TMDB credentials are omitted, Cineva presents clearly labeled sample seed
          data so discovery, search, and watchlist workflows remain testable.
        </p>
      </section>

      <section id="contact" className="rounded-[12px] bg-[#111319] border border-[#292D37] p-6 space-y-3">
        <h2 className="text-lg font-semibold text-white">Contact & Rights Inquiries</h2>
        <p className="text-sm text-[#A4A8B5] leading-relaxed">
          For licensing inquiries, catalog updates, or metadata corrections, contact the catalog
          operations team at <span className="text-white">operations@cineva.example</span>.
        </p>
      </section>
    </div>
  );
}
