import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Clock, Search, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useSearchCatalog } from '../../hooks/useCatalog';
import { getRecentSearches, saveRecentSearch, useDebounce } from '../../hooks/useDebounce';
import { formatYear, getDetailPath } from '../../utils/media';
import { ArtworkImage } from './ArtworkImage';

interface SearchBarProps {
  initialQuery?: string;
  onQueryCommit?: (q: string) => void;
  autoFocus?: boolean;
  compact?: boolean;
}

export function SearchBar({
  initialQuery = '',
  onQueryCommit,
  autoFocus = false,
  compact = false,
}: SearchBarProps) {
  const navigate = useNavigate();
  const [value, setValue] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState<string[]>(() => getRecentSearches());
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setValue(initialQuery);
  }, [initialQuery]);

  const debounced = useDebounce(value.trim(), 300);

  const suggestionsQuery = useSearchCatalog({
    q: debounced,
    page: 1,
    limit: 6,
  });

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const submitQuery = (q: string) => {
    const trimmed = q.trim();
    if (trimmed) {
      setRecent(saveRecentSearch(trimmed));
    }
    setOpen(false);
    if (onQueryCommit) {
      onQueryCommit(trimmed);
    } else {
      navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitQuery(value);
  };

  const suggestions = debounced.length >= 2 ? suggestionsQuery.data?.items || [] : [];

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={handleSubmit} role="search" aria-label="Search movies and TV series">
        <div className="relative flex items-center">
          <Search
            className="w-4 h-4 text-[#A4A8B5] absolute left-3.5 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={value}
            autoFocus={autoFocus}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setValue(e.target.value);
              setOpen(true);
            }}
            placeholder="Search titles, actors, genres, or years..."
            aria-label="Search titles, actors, genres, or years"
            className={`w-full bg-[#111319] border border-[#292D37] text-white placeholder-[#A4A8B5] rounded-[10px] pl-10 pr-10 focus:border-[#FF5A36] focus:outline-none transition-colors ${
              compact ? 'py-2 text-sm' : 'py-3 text-sm sm:text-base'
            }`}
          />
          {value && (
            <button
              type="button"
              onClick={() => {
                setValue('');
                if (onQueryCommit) onQueryCommit('');
              }}
              aria-label="Clear search"
              className="absolute right-2.5 p-1.5 text-[#A4A8B5] hover:text-white rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </form>

      {open && (debounced.length >= 2 || recent.length > 0) && (
        <div
          role="listbox"
          aria-label="Search suggestions"
          className="absolute left-0 right-0 top-full mt-2 z-50 rounded-[12px] bg-[#111319] border border-[#292D37] shadow-2xl overflow-hidden"
        >
          {debounced.length >= 2 ? (
            suggestionsQuery.isLoading ? (
              <div className="p-4 text-xs text-[#A4A8B5]">Searching catalog...</div>
            ) : suggestions.length > 0 ? (
              <div className="divide-y divide-[#292D37]">
                {suggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setRecent(saveRecentSearch(item.title));
                      setOpen(false);
                      navigate(getDetailPath(item.id, item.type));
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-[#191C24] transition-colors cursor-pointer"
                  >
                    <ArtworkImage
                      src={item.posterPath}
                      fallbackId={item.id}
                      kind="poster"
                      alt={item.title}
                      titleText={item.title}
                      className="w-9 h-13 rounded-[6px] object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-white truncate">{item.title}</p>
                      <p className="text-xs text-[#A4A8B5] truncate">
                        {item.type === 'tv' ? 'TV Series' : 'Movie'} · {formatYear(item.releaseDate)}
                        {item.genres[0] ? ` · ${item.genres[0]}` : ''}
                      </p>
                    </div>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => submitQuery(value)}
                  className="w-full px-4 py-2.5 text-xs font-medium text-[#FF5A36] hover:bg-[#191C24] text-left cursor-pointer"
                >
                  View all results for “{value.trim()}”
                </button>
              </div>
            ) : (
              <div className="p-4 text-xs text-[#A4A8B5]">
                No matches found for “{debounced}”. Press Enter to filter by year or language.
              </div>
            )
          ) : (
            recent.length > 0 && (
              <div className="p-2">
                <p className="px-2 py-1 text-[11px] font-medium text-[#A4A8B5]">Recent searches</p>
                <div className="mt-1 space-y-0.5">
                  {recent.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => {
                        setValue(term);
                        submitQuery(term);
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 text-sm text-white hover:bg-[#191C24] rounded-[8px] text-left cursor-pointer"
                    >
                      <Clock className="w-3.5 h-3.5 text-[#A4A8B5] shrink-0" aria-hidden="true" />
                      <span className="truncate">{term}</span>
                    </button>
                  ))}
                </div>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
