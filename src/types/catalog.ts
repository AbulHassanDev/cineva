export type TitleType = 'movie' | 'tv';
export type PlaybackStatus = 'unavailable' | 'trailer_only' | 'licensed';

export interface CastMember {
  id: string;
  name: string;
  character: string;
  profilePath?: string;
}

export interface EpisodeItem {
  episodeNumber: number;
  title: string;
  overview: string;
  runtime: number;
  airDate: string;
  stillPath?: string;
}

export interface SeasonItem {
  seasonNumber: number;
  name: string;
  overview: string;
  episodeCount: number;
  airDate: string;
  episodes: EpisodeItem[];
}

export interface TitleRecord {
  id: string;
  tmdbId: number | null;
  type: TitleType;
  title: string;
  tagline?: string;
  overview: string;
  posterPath: string;
  backdropPath: string;
  releaseDate: string;
  rating: number | null;
  runtime: number | null;
  genres: string[];
  originalLanguage: string;
  country?: string;
  categoryIds: string[];
  director?: string;
  cast: CastMember[];
  trailerUrl: string | null;
  trailerSite?: 'youtube' | 'official_link';
  seasons?: SeasonItem[];
  isFeatured: boolean;
  isPublished: boolean;
  playbackStatus: PlaybackStatus;
  dataSource: 'tmdb' | 'demo_seed' | 'firestore';
}

export interface CategoryRecord {
  slug: string;
  name: string;
  description: string;
  displayOrder: number;
  isActive: boolean;
}

export interface HomeSectionRail {
  slug: string;
  name: string;
  description: string;
  items: TitleRecord[];
}

export interface HomeResponse {
  usingDemoData: boolean;
  featured: TitleRecord;
  rails: HomeSectionRail[];
}

export interface PaginatedTitlesResponse {
  usingDemoData: boolean;
  items: TitleRecord[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CategoryResponse extends PaginatedTitlesResponse {
  category: CategoryRecord;
}

export interface PlaybackEntitlementResponse {
  titleId: string;
  authorized: boolean;
  reason: string;
  sourceType: 'hls' | 'dash' | 'mp4' | null;
  streamUrl: string | null;
  provider: string | null;
  territoryChecked: string;
  trailerUrl: string | null;
}

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  preferredLanguage?: string;
  preferredRegion?: string;
  role: 'viewer' | 'admin';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WatchlistItemRecord {
  id: string;
  userId: string;
  titleId: string;
  type: TitleType;
  title: string;
  posterPath?: string;
  releaseDate?: string;
  rating?: number | null;
  originalLanguage?: string;
  addedAt?: unknown;
}

export interface ContentSourceRecord {
  id: string;
  titleId: string;
  provider: string;
  sourceType: 'hls' | 'dash' | 'mp4';
  sourceReference: string;
  territories: string[];
  isLicensed: boolean;
  licenseStatus: 'active' | 'expired' | 'revoked' | 'pending';
  expiresAt: string | null;
  updatedAt?: unknown;
}

export interface ChatRecommendationItem {
  catalogId: string | null;
  title: string;
  type: TitleType;
  year: string;
  reason: string;
  matchedTitle: TitleRecord | null;
}

export interface RecommendationChatResponse {
  reply: string;
  recommendations: ChatRecommendationItem[];
  followUpSuggestions: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  recommendations?: ChatRecommendationItem[];
  followUpSuggestions?: string[];
}

