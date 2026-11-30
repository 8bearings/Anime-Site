import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ShowCardProps, StreamingService } from '../types/interfaces'
import '../css/ShowCard.css'
import { useShowContext } from '../contexts/ShowContext'
import { useWatchedContext } from '../contexts/WatchedContext'
import { getAnimeStreaming } from '../services/api'
import { getDisplayTitle } from '../services/helper'

export function ShowCard({ show }: ShowCardProps) {
  const context = useShowContext()
  if (!context) {
    throw new Error('ShowCard must be used within a ShowProvider')
  }
  const watchedContext = useWatchedContext()
  if (!watchedContext) {
    throw new Error('ShowCard must be used within a WatchedProvider')
  }

  const showImg = show.images.jpg.large_image_url
  const showFromYear = show.aired.prop.from.year || '?'
  const displayTitle = getDisplayTitle(show)

  const { isFavorite, addToFavorites, removeFromFavorites } = context
  const favorite = isFavorite(show.mal_id)
  const { isWatched, addToWatched, removeFromWatched } = watchedContext
  const watched = isWatched(show.mal_id)

  const [isExpanded, setIsExpanded] = useState<boolean>(false)
  const [isSynopsisExpanded, setIsSynopsisExpanded] = useState<boolean>(false)
  const [copied, setCopied] = useState<boolean>(false)
  const [streamingServices, setStreamingServices] = useState<
    StreamingService[]
  >([])
  const [loadingStreaming, setLoadingStreaming] = useState<boolean>(false)
  const [streamingError, setStreamingError] = useState<boolean>(false)
  const [trailerPlaying, setTrailerPlaying] = useState<boolean>(false)

  useEffect(() => {
    if (isExpanded && streamingServices.length === 0 && !streamingError) {
      fetchStreamingServices()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isExpanded])

  // Reset trailer when card collapses
  useEffect(() => {
    if (!isExpanded) setTrailerPlaying(false)
  }, [isExpanded])

  async function fetchStreamingServices() {
    setLoadingStreaming(true)
    setStreamingError(false)
    try {
      const response = await getAnimeStreaming(show.mal_id)
      if (response.status === 500) {
        setStreamingError(true)
        return
      }
      setStreamingServices(response.data || [])
    } catch (error) {
      console.error('Failed to fetch streaming services:', error)
      setStreamingError(true)
    } finally {
      setLoadingStreaming(false)
    }
  }

  function toggleExpand() {
    setIsExpanded((prev) => !prev)
  }

  function toggleSynopsis() {
    if (!isSynopsisExpanded) setTrailerPlaying(false)
    setIsSynopsisExpanded((prev) => !prev)
  }

  function onFavClick(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault()
    e.stopPropagation()
    if (favorite) removeFromFavorites(show.mal_id)
    else addToFavorites(show)
  }

  function onWatchedClick(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault()
    e.stopPropagation()
    if (watched) removeFromWatched(show.mal_id)
    else addToWatched(show)
  }

  function onShareClick(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault()
    e.stopPropagation()

    const base = window.location.origin + '/Anime-Site'
    const url = `${base}?id=${show.mal_id}&q=${encodeURIComponent(displayTitle)}`

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(url)
        .then(() => {
          setCopied(true)
          setTimeout(() => setCopied(false), 2000)
        })
        .catch(() => window.prompt('Copy this link', url))
    } else {
      window.prompt('Copy this link', url)
    }
  }

  const synopsis = show.synopsis || ''
  const isLongSynopsis = synopsis.length > 100
  const hasTrailer = !!show.trailer?.embed_url
  const trailerId = show.trailer?.embed_url?.split('/embed/')[1]?.split('?')[0]

  const episodeStatusLine = (() => {
    const epPart = show.episodes != null ? `${show.episodes} eps` : '? eps'
    const statusPart = show.status ?? ''
    return statusPart ? `${epPart} · ${statusPart}` : epPart
  })()

  return (
    <div
      className={`show-card ${isExpanded ? 'expanded' : ''}`}
      onClick={toggleExpand}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          toggleExpand()
        }
      }}
      role='button'
      tabIndex={0}
      aria-expanded={isExpanded}
      aria-label={displayTitle}
    >
      <div className='thumbnail-poster'>
        <img src={showImg} alt={displayTitle} loading='lazy' decoding='async' />
      </div>

      <div className='show-overlay'>
        <button
          className='click-to animated-button'
          onClick={(e) => {
            e.stopPropagation()
            toggleExpand()
          }}
          aria-label={isExpanded ? 'Close details' : 'Open details'}
        >
          <span className='text'>
            {isExpanded ? 'Click to Close' : 'Click to Open'}
          </span>
        </button>
        <button
          className={`watched-btn ${watched ? 'active' : ''}`}
          onClick={onWatchedClick}
          onKeyDown={(e) => e.stopPropagation()}
          aria-label={watched ? 'Remove from watched' : 'Mark as watched'}
          aria-pressed={watched}
          title={watched ? 'Remove from watched' : 'Mark as watched'}
        >
          <svg
            viewBox='0 0 24 24'
            fill='none'
            stroke='currentColor'
            strokeWidth='1.8'
            strokeLinecap='round'
            strokeLinejoin='round'
            aria-hidden='true'
          >
            <path d='M2.25 12s3.5-6.75 9.75-6.75S21.75 12 21.75 12s-3.5 6.75-9.75 6.75S2.25 12 2.25 12Z' />
            <circle cx='12' cy='12' r='3' />
          </svg>
        </button>
        <button
          className={`favorite-btn ${favorite ? 'active' : ''}`}
          onClick={onFavClick}
        >
          ♥
        </button>
      </div>

      <button
        className={`share-btn animated-button ${copied ? 'copied' : ''}`}
        onClick={(e) => {
          e.stopPropagation()
          onShareClick(e)
        }}
        title='Copy share link'
        aria-label='Share'
      >
        <span className='text' aria-live='polite'>
          {copied ? 'Copied!' : 'Share'}
        </span>
      </button>

      <div className='show-info'>
        <h3>{displayTitle}</h3>
        <p>{showFromYear}</p>
        <Link
          to={`/anime/${show.mal_id}`}
          className='detail-link'
          onClick={(e) => e.stopPropagation()}
        >
          Details →
        </Link>
      </div>

      <div className='show-details'>
        <div
          className={`show-details-flex${
            isSynopsisExpanded ? ' synopsis-open' : ''
          }`}
        >
          {/* Trailer — click-to-play thumbnail, only when expanded and available */}
          {hasTrailer && !isSynopsisExpanded && (
            <div
              className='trailer-section'
              onClick={(e) => e.stopPropagation()}
            >
              {trailerPlaying ? (
                <div className='trailer-iframe-wrapper'>
                  <iframe
                    src={show.trailer!.embed_url!}
                    allow='autoplay; encrypted-media; fullscreen'
                    allowFullScreen
                    loading='lazy'
                    title={`${displayTitle} trailer`}
                  />
                </div>
              ) : (
                <div
                  className='trailer-thumb'
                  onClick={() => setTrailerPlaying(true)}
                  role='button'
                  tabIndex={0}
                  aria-label={`Play ${displayTitle} trailer`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setTrailerPlaying(true)
                    }
                  }}
                >
                  <img
                    src={`https://img.youtube.com/vi/${trailerId}/hqdefault.jpg`}
                    alt={`${displayTitle} trailer`}
                    loading='lazy'
                    decoding='async'
                  />
                  <span className='trailer-play-icon' aria-hidden='true'>
                    ▶
                  </span>
                </div>
              )}
            </div>
          )}

          <div className={`synopsis ${isSynopsisExpanded ? 'expanded' : ''}`}>
            <strong className='strong-synopsis'>Description: </strong>
            {show.synopsis}
          </div>

          {isLongSynopsis && (
            <button
              className='show-more-toggle'
              onClick={(e) => {
                e.stopPropagation()
                toggleSynopsis()
              }}
            >
              {isSynopsisExpanded ? 'Show Less' : 'Show More'}
            </button>
          )}

          <button
            className={`watched-toggle${watched ? ' active' : ''}`}
            onClick={onWatchedClick}
            onKeyDown={(e) => e.stopPropagation()}
            aria-pressed={watched}
          >
            {watched ? '✓ Watched' : 'Mark watched'}
          </button>

          <div
            className={`not-synopsis-details-wrapper${
              !isSynopsisExpanded ? ' visible' : ''
            }`}
          >
            {!isSynopsisExpanded && (
              <div className='not-synopsis-details'>
                {/* Episode count + airing status */}
                {(show.episodes != null || show.status) && (
                  <p className='episode-status'>
                    {show.airing && (
                      <span className='airing-dot' aria-hidden='true' />
                    )}
                    {episodeStatusLine}
                  </p>
                )}

                <p>
                  <strong>Genres:</strong>{' '}
                  {show.genres.map((genre) => genre.name).join(', ')}
                </p>
                <p>
                  <strong>Rating:</strong> {show.rating}
                </p>
                <p>
                  <strong>Score:</strong> {show.score || '?'}{' '}
                  <strong className='ten'>/ 10</strong>
                </p>

                <div className='streaming-section'>
                  <p>
                    <strong>Available on:</strong>
                  </p>
                  {loadingStreaming ? (
                    <p className='streaming-loading'>
                      Loading streaming services...
                    </p>
                  ) : streamingError ? (
                    <p className='no-streaming'>
                      Unable to load streaming info
                    </p>
                  ) : streamingServices.length > 0 ? (
                    <div className='streaming-services'>
                      {streamingServices.map((service, index) => (
                        <a
                          key={`${service.name}-${index}`}
                          href={service.url}
                          target='_blank'
                          rel='noopener noreferrer'
                          className='streaming-link'
                          onClick={(e) => e.stopPropagation()}
                        >
                          {service.name}
                        </a>
                      ))}
                    </div>
                  ) : (
                    <p className='no-streaming'>
                      No streaming information found
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
