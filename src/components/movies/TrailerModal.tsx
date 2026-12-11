import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, Film, X } from 'lucide-react';
import type { TitleRecord } from '../../types/catalog';
import { Button } from '../common/Button';

interface TrailerModalProps {
  title: TitleRecord | null;
  onClose: () => void;
}

function getSafeExternalHttpsUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' && !parsed.username && !parsed.password) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function getSafeEmbedUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (
      parsed.protocol === 'https:' &&
      !parsed.username &&
      !parsed.password &&
      (parsed.hostname === 'www.youtube.com' ||
        parsed.hostname === 'youtube.com' ||
        parsed.hostname === 'www.youtube-nocookie.com')
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function TrailerModal({ title, onClose }: TrailerModalProps) {
  useEffect(() => {
    if (!title) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [title, onClose]);

  if (!title) return null;

  const embedUrl = getSafeEmbedUrl(title.trailerUrl);
  const safeExternalUrl = getSafeExternalHttpsUrl(title.trailerUrl);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="trailer-modal-heading"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl rounded-[14px] bg-[#111319] border border-[#292D37] overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[#292D37]">
          <div className="min-w-0">
            <h2 id="trailer-modal-heading" className="text-base sm:text-lg font-semibold text-white truncate">
              {title.title} — Official Trailer
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close trailer modal"
            className="p-2 rounded-[8px] text-[#A4A8B5] hover:text-white hover:bg-[#191C24] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {embedUrl ? (
          <div className="aspect-video w-full bg-black">
            <iframe
              src={embedUrl}
              title={`${title.title} official trailer`}
              className="w-full h-full border-0"
              referrerPolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="p-8 sm:p-12 text-center space-y-4">
            <div className="w-12 h-12 rounded-[10px] bg-[#191C24] border border-[#292D37] flex items-center justify-center mx-auto">
              <Film className="w-6 h-6 text-[#FF5A36]" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-semibold text-white">Official trailer unavailable</h3>
            <p className="text-sm text-[#A4A8B5] max-w-md mx-auto">
              An official trailer stream is not currently attached to this title. Full synopsis and
              release metadata remain available on the title page.
            </p>
            {safeExternalUrl && (
              <a
                href={safeExternalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex"
              >
                <Button variant="primary" size="md">
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  Open Official Destination
                </Button>
              </a>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
