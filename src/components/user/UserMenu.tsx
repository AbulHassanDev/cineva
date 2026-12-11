import { useEffect, useRef, useState } from 'react';
import { Bookmark, LogOut, Shield, User as UserIcon } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../common/Button';

export function UserMenu() {
  const { user, profile, authReady, isAdmin, openLoginModal, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  if (!authReady) {
    return <div className="w-20 h-9 rounded-[10px] bg-[#191C24] animate-pulse" />;
  }

  if (!user) {
    return (
      <Button variant="primary" size="sm" onClick={() => openLoginModal()}>
        Sign In
      </Button>
    );
  }

  const displayName = profile?.displayName || user.displayName || 'Account';

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        aria-label="Open account menu"
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-[10px] bg-[#191C24] border border-[#292D37] hover:border-[#3c4252] transition-colors cursor-pointer min-h-[40px]"
      >
        {user.photoURL ? (
          <img
            src={user.photoURL}
            alt={displayName}
            referrerPolicy="no-referrer"
            className="w-6 h-6 rounded-full object-cover"
          />
        ) : (
          <UserIcon className="w-4 h-4 text-[#FF5A36]" aria-hidden="true" />
        )}
        <span className="hidden sm:inline text-xs font-medium text-white max-w-[110px] truncate">
          {displayName}
        </span>
      </button>

      {menuOpen && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-56 rounded-[12px] bg-[#111319] border border-[#292D37] shadow-2xl py-1.5 z-50"
        >
          <div className="px-3.5 py-2 border-b border-[#292D37]">
            <p className="text-sm font-medium text-white truncate">{displayName}</p>
            <p className="text-xs text-[#A4A8B5] truncate">{user.email}</p>
          </div>
          <Link
            to="/my-list"
            role="menuitem"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-[#A4A8B5] hover:text-white hover:bg-[#191C24]"
          >
            <Bookmark className="w-4 h-4" aria-hidden="true" />
            My List
          </Link>
          <Link
            to="/profile"
            role="menuitem"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-[#A4A8B5] hover:text-white hover:bg-[#191C24]"
          >
            <UserIcon className="w-4 h-4" aria-hidden="true" />
            Profile & Preferences
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-[#FF5A36] hover:bg-[#191C24]"
            >
              <Shield className="w-4 h-4" aria-hidden="true" />
              Catalog Admin
            </Link>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              void logout().then(() => navigate('/'));
            }}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-[#A4A8B5] hover:text-white hover:bg-[#191C24] border-t border-[#292D37] mt-1 cursor-pointer text-left"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      )}
    </div>
  );
}
