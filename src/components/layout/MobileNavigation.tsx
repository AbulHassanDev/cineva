import { Bookmark, Film, Home, Search } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const MOBILE_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/search', label: 'Search', icon: Search },
  { to: '/category/trending', label: 'Categories', icon: Film },
  { to: '/my-list', label: 'My List', icon: Bookmark },
];

export function MobileNavigation() {
  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] bg-[#111319]/95 backdrop-blur-md border-t border-[#292D37]"
    >
      <div className="grid grid-cols-4 h-full">
        {MOBILE_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 min-h-[44px] text-[11px] font-medium transition-colors ${
                  isActive ? 'text-[#FF5A36]' : 'text-[#A4A8B5] hover:text-white'
                }`
              }
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
