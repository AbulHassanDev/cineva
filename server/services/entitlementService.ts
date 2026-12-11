import { SEED_CONTENT_SOURCES } from '../data/seedCatalog.ts';
import type { ContentSourceRecord, PlaybackEntitlementResponse } from '../types.ts';
import { isSafeExternalHttpsUrl } from '../utils/security.ts';
import { getTitleById } from './tmdbService.ts';

const sourceRegistry = new Map<string, ContentSourceRecord>(
  SEED_CONTENT_SOURCES.map((s) => [s.titleId, s])
);

export function upsertContentSource(source: ContentSourceRecord): void {
  sourceRegistry.set(source.titleId, source);
}

export function getRegisteredContentSources(): ContentSourceRecord[] {
  return Array.from(sourceRegistry.values());
}

export async function verifyPlaybackEntitlement(
  titleId: string,
  territory: string
): Promise<PlaybackEntitlementResponse> {
  const title = await getTitleById(titleId);
  if (!title) {
    return {
      titleId,
      authorized: false,
      reason: 'Title not found in catalog.',
      sourceType: null,
      streamUrl: null,
      provider: null,
      territoryChecked: territory,
      trailerUrl: null,
    };
  }

  const safeTrailerUrl = isSafeExternalHttpsUrl(title.trailerUrl) ? title.trailerUrl : null;
  const source = sourceRegistry.get(titleId);
  if (!source) {
    return {
      titleId,
      authorized: false,
      reason: 'No licensed streaming source is configured for this title. Official trailer and metadata remain available.',
      sourceType: null,
      streamUrl: null,
      provider: null,
      territoryChecked: territory,
      trailerUrl: safeTrailerUrl,
    };
  }

  if (!source.isLicensed || source.licenseStatus !== 'active') {
    return {
      titleId,
      authorized: false,
      reason: `Playback unavailable: license status is "${source.licenseStatus}".`,
      sourceType: null,
      streamUrl: null,
      provider: source.provider,
      territoryChecked: territory,
      trailerUrl: safeTrailerUrl,
    };
  }

  if (source.expiresAt) {
    const expiryTime = Date.parse(source.expiresAt);
    if (!Number.isNaN(expiryTime) && expiryTime <= Date.now()) {
      return {
        titleId,
        authorized: false,
        reason: 'Playback unavailable: distribution license window has expired.',
        sourceType: null,
        streamUrl: null,
        provider: source.provider,
        territoryChecked: territory,
        trailerUrl: safeTrailerUrl,
      };
    }
  }

  const normalizedTerritory = territory.toUpperCase();
  const hasTerritory =
    source.territories.includes('*') ||
    source.territories.map((t) => t.toUpperCase()).includes(normalizedTerritory);

  if (!hasTerritory) {
    return {
      titleId,
      authorized: false,
      reason: `Playback restricted in territory (${normalizedTerritory}).`,
      sourceType: null,
      streamUrl: null,
      provider: source.provider,
      territoryChecked: normalizedTerritory,
      trailerUrl: safeTrailerUrl,
    };
  }

  // Only allow verified public HTTPS URLs as authorized stream URLs
  if (!isSafeExternalHttpsUrl(source.sourceReference)) {
    return {
      titleId,
      authorized: false,
      reason: 'Playback source reference is not an active HTTPS distribution stream.',
      sourceType: null,
      streamUrl: null,
      provider: source.provider,
      territoryChecked: normalizedTerritory,
      trailerUrl: safeTrailerUrl,
    };
  }

  return {
    titleId,
    authorized: true,
    reason: 'Authorized licensed playback verified.',
    sourceType: source.sourceType,
    streamUrl: source.sourceReference.trim(),
    provider: source.provider,
    territoryChecked: normalizedTerritory,
    trailerUrl: safeTrailerUrl,
  };
}
