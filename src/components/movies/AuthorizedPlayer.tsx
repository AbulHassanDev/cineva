import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { Lock, Play } from 'lucide-react';
import type { PlaybackEntitlementResponse, TitleRecord } from '../../types/catalog';
import { Button } from '../common/Button';

interface AuthorizedPlayerProps {
  title: TitleRecord;
  entitlement: PlaybackEntitlementResponse;
  onOpenTrailer: () => void;
}

function isSafeStreamUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

export function AuthorizedPlayer({
  title,
  entitlement,
  onOpenTrailer,
}: AuthorizedPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playerError, setPlayerError] = useState<string | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !entitlement.authorized || !entitlement.streamUrl) return;

    if (!isSafeStreamUrl(entitlement.streamUrl)) {
      setPlayerError('Stream URL rejected by client transport policy.');
      return undefined;
    }

    setPlayerError(null);

    if (entitlement.sourceType === 'hls') {
      if (Hls.isSupported()) {
        const hls = new Hls({ enableWorker: true });
        hls.loadSource(entitlement.streamUrl);
        hls.attachMedia(video);
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) {
            setPlayerError('Authorized stream encountered a network or decoding error.');
          }
        });
        return () => hls.destroy();
      }
      if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = entitlement.streamUrl;
      }
    } else {
      video.src = entitlement.streamUrl;
    }
    return undefined;
  }, [entitlement]);

  if (!entitlement.authorized || !entitlement.streamUrl) {
    return (
      <div className="rounded-[14px] bg-[#111319] border border-[#292D37] p-8 sm:p-12 text-center space-y-4">
        <div className="w-12 h-12 rounded-[10px] bg-[#191C24] border border-[#292D37] flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6 text-[#FF5A36]" aria-hidden="true" />
        </div>
        <h2 className="text-xl font-semibold text-white">
          Full playback is disabled for {title.title}
        </h2>
        <p className="text-sm text-[#A4A8B5] max-w-lg mx-auto leading-relaxed">
          {entitlement.reason}
        </p>
        <p className="text-xs font-mono text-[#A4A8B5]">
          Territory checked: {entitlement.territoryChecked}
        </p>
        {title.trailerUrl && (
          <div className="pt-2">
            <Button variant="primary" size="md" onClick={onOpenTrailer}>
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              Watch Official Trailer
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="aspect-video w-full rounded-[14px] overflow-hidden bg-black border border-[#292D37]">
        <video
          ref={videoRef}
          controls
          playsInline
          className="w-full h-full"
          aria-label={`Authorized playback for ${title.title}`}
        />
      </div>
      {playerError && (
        <p role="alert" className="text-xs text-red-400">
          {playerError}
        </p>
      )}
      <p className="text-xs text-[#A4A8B5]">
        Licensed provider: {entitlement.provider} · Territory: {entitlement.territoryChecked}
      </p>
    </div>
  );
}
