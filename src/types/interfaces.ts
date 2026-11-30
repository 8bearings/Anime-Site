export interface StreamingService {
  name: string
  url: string
}

export interface StreamingResponse {
  status: number | string
  message?: string
  data: StreamingService[]
}
export interface NavBarProps {
  onRefresh: () => void
}

export interface ShowCardProps {
  show: AnimeShow
}

export interface AnimeShow {
  mal_id: number
  url: string
  images: {
    jpg: {
      image_url: string
      small_image_url: string
      large_image_url: string
    }
  }
  title: string
  title_english: string
  type: string
  genre: string
  synopsis: string
  rating: string
  score: number
  genres: [
    {
      mal_id: number
      type: string
      name: string
      url: string
    }
  ]
  streaming?: StreamingService[]
  aired: {
    from: string
    to: string
    prop: {
      from: {
        day: number
        month: number
        year: number
      }
      to: {
        day: number
        month: number
        year: number
      }
    }
  }
  trailer?: {
    youtube_id: string | null
    url: string | null
    embed_url: string | null
  }
  episodes?: number | null
  status?: string
  airing?: boolean
  studios?: { mal_id: number; type: string; name: string; url: string }[]
  season?: string | null
  year?: number | null
  rank?: number | null
  scored_by?: number | null
}

export interface Pagination {
  last_visible_page: number
  has_next_page: boolean
  current_page: number
  items: {
    count: number
    total: number
    per_page: number
  }
}

export interface AnimeListResponse {
  data: AnimeShow[]
  pagination?: Pagination
}

export interface AnimeByIdResponse {
  data: AnimeShow
}

export interface AnimeRecommendationEntry {
  mal_id: number
  url: string
  images: {
    jpg: {
      image_url: string
      small_image_url: string
      large_image_url: string
    }
  }
  title: string
}

export interface AnimeRecommendation {
  entry: AnimeRecommendationEntry
  url: string
  votes: number
}

export interface AnimeRecommendationsResponse {
  data: AnimeRecommendation[]
}

export interface WatchedEntry {
  mal_id: number
  title: string
  image: string
  addedAt: number
}

export interface RecommendationCandidate {
  mal_id: number
  title: string
  image: string
  seedCount: number
  votes: number
}

export interface WatchedContextType {
  watched: WatchedEntry[]
  addToWatched: (show: AnimeShow) => void
  removeFromWatched: (showId: number) => void
  isWatched: (showId: number) => boolean
}

export interface SeasonArchiveEntry {
  year: number
  seasons: string[]
}

export interface SeasonArchiveResponse {
  data: SeasonArchiveEntry[]
}

export interface ShowContextType {
  favorites: AnimeShow[]
  addToFavorites: (show: AnimeShow) => void
  removeFromFavorites: (showId: number) => void
  isFavorite: (showId: number) => boolean
}


/** Filter/sort state propagated from Suggestion up to Home so text search can use them.
 * Field names mirror AnimeQuery so it can be spread straight into buildAnimeQuery. */
export interface ActiveFilters {
  orderBy?: string
  sort?: 'asc' | 'desc'
  status?: string
  type?: string
  genres?: string[]
  minScore?: number
  maxScore?: number
  startDate?: string
  endDate?: string
  rating?: string
  sfw?: boolean
}

export interface SuggestionProps {
  onSuggest: (suggestedShows: AnimeShow[]) => void
  onFiltersChange?: (filters: ActiveFilters) => void
  onAllowExplicitChange?: (allow: boolean) => void
}

/// COMPLETE RESPONSE from API

// export interface AnimeResponse {
//   data:       Datum[];
//   pagination: Pagination;
// }

// export interface Datum {
//   mal_id:          number;
//   url:             string;
//   images:          { [key: string]: Image };
//   trailer:         Trailer;
//   approved:        boolean;
//   titles:          Title[];
//   title:           string;
//   title_english:   string;
//   title_japanese:  string;
//   title_synonyms:  string[];
//   type:            string;
//   source:          string;
//   episodes:        number;
//   status:          string;
//   airing:          boolean;
//   aired:           Aired;
//   duration:        string;
//   rating:          string;
//   score:           number;
//   scored_by:       number;
//   rank:            number;
//   popularity:      number;
//   members:         number;
//   favorites:       number;
//   synopsis:        string;
//   background:      string;
//   season:          string;
//   year:            number;
//   broadcast:       Broadcast;
//   producers:       Demographic[];
//   licensors:       Demographic[];
//   studios:         Demographic[];
//   genres:          Demographic[];
//   explicit_genres: Demographic[];
//   themes:          Demographic[];
//   demographics:    Demographic[];
// }

// export interface Aired {
//   from: string;
//   to:   string;
//   prop: Prop;
// }

// export interface Prop {
//   from:   From;
//   to:     From;
//   string: string;
// }

// export interface From {
//   day:   number;
//   month: number;
//   year:  number;
// }

// export interface Broadcast {
//   day:      string;
//   time:     string;
//   timezone: string;
//   string:   string;
// }

// export interface Demographic {
//   mal_id: number;
//   type:   string;
//   name:   string;
//   url:    string;
// }

// export interface Image {
//   image_url:       string;
//   small_image_url: string;
//   large_image_url: string;
// }

// export interface Title {
//   type:  string;
//   title: string;
// }

// export interface Trailer {
//   youtube_id: string;
//   url:        string;
//   embed_url:  string;
// }

// export interface Pagination {
//   last_visible_page: number;
//   has_next_page:     boolean;
//   items:             Items;
// }

// export interface Items {
//   count:    number;
//   total:    number;
//   per_page: number;
// }
