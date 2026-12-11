import { Shield, User as UserIcon } from 'lucide-react';
import type { UserProfileRecord } from '../../types/catalog';

interface ProfileCardProps {
  profile: UserProfileRecord;
  isAdmin: boolean;
  watchlistCount: number;
}

export function ProfileCard({ profile, isAdmin, watchlistCount }: ProfileCardProps) {
  return (
    <div className="rounded-[12px] bg-[#191C24] border border-[#292D37] p-6 flex flex-col sm:flex-row sm:items-center gap-5">
      {profile.photoURL ? (
        <img
          src={profile.photoURL}
          alt={profile.displayName}
          referrerPolicy="no-referrer"
          className="w-16 h-16 rounded-full object-cover border border-[#292D37] shrink-0"
        />
      ) : (
        <div className="w-16 h-16 rounded-full bg-[#111319] border border-[#292D37] flex items-center justify-center shrink-0">
          <UserIcon className="w-7 h-7 text-[#FF5A36]" aria-hidden="true" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-xl font-semibold text-white truncate">{profile.displayName}</h2>
          {isAdmin && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#FF5A36]">
              <Shield className="w-3.5 h-3.5" aria-hidden="true" />
              Administrator
            </span>
          )}
        </div>
        <p className="text-sm text-[#A4A8B5] truncate mt-0.5">{profile.email}</p>
        <p className="text-xs text-[#A4A8B5] mt-2 tabular-nums">
          {watchlistCount} saved {watchlistCount === 1 ? 'title' : 'titles'} · Preferred language:{' '}
          {(profile.preferredLanguage || 'en').toUpperCase()} · Region:{' '}
          {profile.preferredRegion || 'US'}
        </p>
      </div>
    </div>
  );
}
