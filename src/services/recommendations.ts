import {
  AnimeRecommendationsResponse,
  RecommendationCandidate,
  WatchedEntry,
} from '../types/interfaces'
import { getAnimeRecommendations } from './api'
import { getCached, setCached } from './persistentCache'

const RECOMMENDATION_CACHE_TTL = 24 * 60 * 60 * 1000
const MAX_SEEDS = 15
const inFlightRecommendations = new Map<
  number,
  Promise<AnimeRecommendationsResponse>
>()

interface AggregatedCandidate {
  candidate: RecommendationCandidate
  seedIds: Set<number>
}

async function loadSeedRecommendations(
  seedId: number,
): Promise<AnimeRecommendationsResponse> {
  const cacheKey = `recommendations:${seedId}`
  const cached = getCached<AnimeRecommendationsResponse>(cacheKey)
  if (cached) return cached

  const pending = inFlightRecommendations.get(seedId)
  if (pending) return pending

  const request = getAnimeRecommendations(seedId)
  inFlightRecommendations.set(seedId, request)

  try {
    const response = await request
    if (!Array.isArray(response.data)) {
      throw new Error(`Invalid recommendations response for ${seedId}`)
    }
    setCached(cacheKey, response, RECOMMENDATION_CACHE_TTL)
    return response
  } finally {
    if (inFlightRecommendations.get(seedId) === request) {
      inFlightRecommendations.delete(seedId)
    }
  }
}

export async function buildRecommendations(
  seeds: WatchedEntry[],
  onProgress: (done: number, total: number) => void,
  isCancelled: () => boolean = () => false,
): Promise<RecommendationCandidate[]> {
  const watchedIds = new Set(seeds.map((seed) => seed.mal_id))
  const recentSeeds = [...seeds]
    .sort((a, b) => b.addedAt - a.addedAt)
    .slice(0, MAX_SEEDS)
  const candidates = new Map<number, AggregatedCandidate>()

  for (const [index, seed] of recentSeeds.entries()) {
    if (isCancelled()) break

    try {
      const response = await loadSeedRecommendations(seed.mal_id)

      const seenForSeed = new Set<number>()
      for (const recommendation of response.data) {
        const entry = recommendation.entry
        if (
          !entry ||
          !Number.isInteger(entry.mal_id) ||
          watchedIds.has(entry.mal_id) ||
          seenForSeed.has(entry.mal_id)
        ) {
          continue
        }

        seenForSeed.add(entry.mal_id)
        let aggregate = candidates.get(entry.mal_id)
        if (!aggregate) {
          aggregate = {
            candidate: {
              mal_id: entry.mal_id,
              title: entry.title,
              image:
                entry.images.jpg.large_image_url ||
                entry.images.jpg.image_url,
              seedCount: 0,
              votes: 0,
            },
            seedIds: new Set<number>(),
          }
          candidates.set(entry.mal_id, aggregate)
        }

        if (!aggregate.seedIds.has(seed.mal_id)) {
          aggregate.seedIds.add(seed.mal_id)
          aggregate.candidate.seedCount += 1
          aggregate.candidate.votes += Number.isFinite(recommendation.votes)
            ? recommendation.votes
            : 0
        }
      }
    } catch (error) {
      console.error(
        `Failed to load recommendations for watched anime ${seed.mal_id}:`,
        error,
      )
    } finally {
      if (!isCancelled()) onProgress(index + 1, recentSeeds.length)
    }
  }

  return [...candidates.values()]
    .map(({ candidate }) => candidate)
    .sort((a, b) => b.seedCount - a.seedCount || b.votes - a.votes)
}
