import { Globe, Search } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { UserMenu } from '../user/UserMenu';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/movies', label: 'Movies' },
  { to: '/tv-shows', label: 'TV Shows' },
  { to: '/category/trending', label: 'Categories' },
  { to: '/my-list', label: 'My List' },
];

export function Navbar() {
  const { preferredLanguage, setPreferredLanguage } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 bg-[#111319]/95 backdrop-blur-md border-b border-[#292D37]">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 h-14 md:h-[72px] flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <Link
          to="/"
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF5A36]"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="64" height="64" rx="14" fill="#191C24" />
            <path d="M23 19L47 32L23 45V19Z" fill="#FF5A36" />
            <rect x="15" y="19" width="4" height="26" rx="2" fill="#FFFFFF" />
          </svg>
          <span className="font-[family-name:var(--font-display)] text-lg md:text-xl font-bold tracking-tight text-white">
            Cineva
          </span>
        </Link>

        {/* Zone 2: Single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 lg:gap-7">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  isActive
                    ? 'text-white border-[#FF5A36]'
                    : 'text-[#A4A8B5] border-transparent hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Search, language selector, and profile access */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/search')}
            aria-label="Open search"
            className="w-10 h-10 rounded-[10px] flex items-center justify-center text-[#A4A8B5] hover:text-white hover:bg-[#191C24] transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>

          <label className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] bg-[#191C24] border border-[#292D37] text-xs text-[#A4A8B5] cursor-pointer">
            <Globe className="w-3.5 h-3.5 text-[#A4A8B5]" aria-hidden="true" />
            <span className="sr-only">Catalog language filter</span>
            <select
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value)}
              aria-label="Catalog language"
              className="bg-transparent text-white text-xs focus:outline-none cursor-pointer"
            >
              <option value="all" className="bg-[#111319]">All Lang</option>
              <option value="en" className="bg-[#111319]">English</option>
              <option value="hi" className="bg-[#111319]">Hindi</option>
              <option value="ko" className="bg-[#111319]">Korean</option>
              <option value="zh" className="bg-[#111319]">Mandarin</option>
              <option value="ta" className="bg-[#111319]">Tamil</option>
              <option value="pa" className="bg-[#111319]">Punjabi</option>
            </select>
          </label>

          <UserMenu />
        </div>
      </div>
    </header>
  );
}
