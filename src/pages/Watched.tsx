import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ShowCard } from '../components/ShowCard'
import { useWatchedContext } from '../contexts/WatchedContext'
import { AnimeShow, RecommendationCandidate } from '../types/interfaces'
import { getAnimeById } from '../services/api'
import { buildRecommendations } from '../services/recommendations'
import '../css/Watched.css'

const HYDRATION_BATCH_SIZE = 12
const MIN_RECOMMENDATION_SCORE = 6.5

interface HydratedRecommendation {
  show: AnimeShow
  seedCount: number
}

async function hydrateCandidates(
  candidates: RecommendationCandidate[],
): Promise<HydratedRecommendation[]> {
  const results = await Promise.all(
    candidates.map(async (candidate) => {
      try {
        const response = await getAnimeById(candidate.mal_id)
        return { show: response.data, seedCount: candidate.seedCount }
      } catch (error) {
        console.error(
          `Failed to load recommendation details for anime ${candidate.mal_id}:`,
          error,
        )
        return null
      }
    }),
  )

  return results.filter(
    (result): result is HydratedRecommendation =>
      result !== null && result.show.score >= MIN_RECOMMENDATION_SCORE,
  )
}

export function Watched() {
  const context = useWatchedContext()
  if (!context) {
    throw new Error('Watched must be used within a WatchedProvider')
  }

  const { watched, removeFromWatched } = context
  const generationRef = useRef(0)
  const [recommendations, setRecommendations] = useState<
    RecommendationCandidate[]
  >([])
  const [hydratedShows, setHydratedShows] = useState<
    HydratedRecommendation[]
  >([])
  const [nextCandidateIndex, setNextCandidateIndex] = useState(0)
  const [checking, setChecking] = useState(false)
  const [hydrating, setHydrating] = useState(false)
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [recommendationError, setRecommendationError] = useState<string | null>(
    null,
  )

  useEffect(() => {
    let cancelled = false
    const generation = ++generationRef.current

    setRecommendations([])
    setHydratedShows([])
    setNextCandidateIndex(0)
    setHydrating(false)
    setRecommendationError(null)
    setProgress({ done: 0, total: watched.length })

    if (watched.length === 0) {
      setChecking(false)
      setHydrating(false)
      return () => {
        cancelled = true
      }
    }

    setChecking(true)

    async function loadRecommendations() {
      try {
        const candidates = await buildRecommendations(
          watched,
          (done, total) => {
            if (!cancelled) setProgress({ done, total })
          },
          () => cancelled,
        )
        if (cancelled || generationRef.current !== generation) return

        setRecommendations(candidates)
        if (candidates.length === 0) return

        setHydrating(true)
        const firstBatch = candidates.slice(0, HYDRATION_BATCH_SIZE)
        const hydrated = await hydrateCandidates(firstBatch)
        if (cancelled || generationRef.current !== generation) return

        setHydratedShows(hydrated)
        setNextCandidateIndex(firstBatch.length)
      } catch (error) {
        console.error('Failed to build watched-show recommendations:', error)
        if (!cancelled) {
          setRecommendationError('Unable to load recommendations right now.')
        }
      } finally {
        if (!cancelled && generationRef.current === generation) {
          setChecking(false)
          setHydrating(false)
        }
      }
    }

    void loadRecommendations()
    return () => {
      cancelled = true
    }
  }, [watched])

  async function handleLoadMore() {
    if (hydrating || nextCandidateIndex >= recommendations.length) return

    const generation = generationRef.current
    const batch = recommendations.slice(
      nextCandidateIndex,
      nextCandidateIndex + HYDRATION_BATCH_SIZE,
    )
    setHydrating(true)

    try {
      const hydrated = await hydrateCandidates(batch)
      if (generationRef.current !== generation) return
      setHydratedShows((prev) => [...prev, ...hydrated])
      setNextCandidateIndex((prev) => prev + batch.length)
    } finally {
      if (generationRef.current === generation) setHydrating(false)
    }
  }

  return (
    <div className='watched-page'>
      <section className='watched-section'>
        <h1>Watched Shows</h1>
        {watched.length === 0 ? (
          <p className='watched-empty'>
            Mark shows as watched to build your list and get recommendations.
          </p>
        ) : (
          <ul className='watched-list'>
            {watched.map((entry) => (
              <li className='watched-list-item' key={entry.mal_id}>
                <Link
                  className='watched-list-link'
                  to={`/anime/${entry.mal_id}`}
                >
                  <img src={entry.image} alt='' loading='lazy' />
                  <span>{entry.title}</span>
                </Link>
                <button
                  className='watched-remove'
                  onClick={() => removeFromWatched(entry.mal_id)}
                  aria-label={`Remove ${entry.title} from watched shows`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className='watched-section recommendations-section'>
        <h2>Recommendations Based on Your Watch History</h2>
        {watched.length > 0 && (
          <p className='watched-filter-note'>
            
          </p>
        )}
        {checking && (
          <p className='watched-progress' role='status'>
            Checking {progress.done} of {progress.total} watched shows…
          </p>
        )}
        {recommendationError && (
          <p className='watched-error' role='alert'>
            {recommendationError}
          </p>
        )}
        {!checking &&
          !recommendationError &&
          watched.length > 0 &&
          recommendations.length === 0 && (
            <p className='watched-empty'>
              No recommendations were found for your watched shows.
            </p>
          )}
        {!checking &&
          !hydrating &&
          !recommendationError &&
          watched.length > 0 &&
          recommendations.length > 0 &&
          hydratedShows.length === 0 &&
          nextCandidateIndex >= recommendations.length && (
            <p className='watched-empty'>
              No recommendations rated 6.5 or higher were found.
            </p>
          )}
        {!checking &&
          !hydrating &&
          !recommendationError &&
          watched.length > 0 &&
          recommendations.length > 0 &&
          hydratedShows.length === 0 &&
          nextCandidateIndex < recommendations.length && (
            <p className='watched-empty'>
              No qualifying shows in this batch. Load more to check the
              remaining recommendations.
            </p>
          )}
        {!checking && watched.length === 0 && (
          <p className='watched-empty'>
            Add watched shows to see recommendations here.
          </p>
        )}
        {hydratedShows.length > 0 && (
          <div className='watched-recommendations-grid'>
            {hydratedShows.map(({ show, seedCount }) => (
              <div className='watched-recommendation' key={show.mal_id}>
                <p>Recommended from {seedCount} of your watched shows</p>
                <ShowCard show={show} />
              </div>
            ))}
          </div>
        )}
        {hydrating && (
          <p className='watched-progress' role='status'>
            Loading recommendation details…
          </p>
        )}
        {!checking && nextCandidateIndex < recommendations.length && (
          <button
            className='watched-load-more'
            onClick={handleLoadMore}
            disabled={hydrating}
          >
            {hydrating ? 'Loading…' : 'Load more'}
          </button>
        )}
      </section>
    </div>
  )
}
