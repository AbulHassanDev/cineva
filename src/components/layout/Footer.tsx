import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-[#292D37] bg-[#111319] pb-20 md:pb-8">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <Link to="/" className="font-[family-name:var(--font-display)] text-lg font-bold text-white">
              Cineva
            </Link>
            <p className="mt-2 text-xs text-[#A4A8B5] max-w-md leading-relaxed">
              Independent movie and TV discovery platform. Playback is enabled only for verified
              licensed sources; unverified titles display metadata and official trailers.
            </p>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5 text-sm text-[#A4A8B5]">
            <Link to="/about" className="hover:text-white transition-colors">
              About
            </Link>
            <Link to="/about#contact" className="hover:text-white transition-colors">
              Contact
            </Link>
            <Link to="/privacy" className="hover:text-white transition-colors">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-white transition-colors">
              Terms
            </Link>
          </nav>
        </div>

        <div className="mt-8 pt-6 border-t border-[#292D37] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#A4A8B5]">
          <p>
            This product uses the TMDB API when configured, but is not endorsed or certified by TMDB.
          </p>
          <p>© {new Date().getFullYear()} Cineva Discovery</p>
        </div>
      </div>
    </footer>
  );
}
