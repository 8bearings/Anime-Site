import { createContext, useContext, useEffect, useState } from 'react'
import { AnimeShow, WatchedContextType, WatchedEntry } from '../types/interfaces'

const WatchedContext = createContext<WatchedContextType | undefined>(undefined)

function isWatchedEntry(value: unknown): value is WatchedEntry {
  return (
    typeof value === 'object' &&
    value !== null &&
    'mal_id' in value &&
    typeof value.mal_id === 'number' &&
    Number.isInteger(value.mal_id) &&
    'title' in value &&
    typeof value.title === 'string' &&
    'image' in value &&
    typeof value.image === 'string' &&
    'addedAt' in value &&
    typeof value.addedAt === 'number' &&
    Number.isFinite(value.addedAt)
  )
}

function readWatched(): WatchedEntry[] {
  try {
    const stored = localStorage.getItem('watched')
    if (!stored) return []

    const parsed: unknown = JSON.parse(stored)
    if (!Array.isArray(parsed)) return []

    return parsed.filter(isWatchedEntry).filter(
      (entry, index, entries) =>
        entries.findIndex((candidate) => candidate.mal_id === entry.mal_id) ===
        index,
    )
  } catch (error) {
    console.error('Failed to read watched shows from localStorage:', error)
    return []
  }
}

export const useWatchedContext = () => useContext(WatchedContext)

export const WatchedProvider = ({
  children,
}: {
  children: React.ReactNode
}) => {
  const [watched, setWatched] = useState<WatchedEntry[]>(readWatched)

  useEffect(() => {
    try {
      localStorage.setItem('watched', JSON.stringify(watched))
    } catch (error) {
      console.error('Failed to save watched shows to localStorage:', error)
    }
  }, [watched])

  const addToWatched = (show: AnimeShow) => {
    setWatched((prev) => {
      if (prev.some((entry) => entry.mal_id === show.mal_id)) return prev
      return [
        ...prev,
        {
          mal_id: show.mal_id,
          title: show.title_english || show.title,
          image:
            show.images.jpg.small_image_url || show.images.jpg.image_url,
          addedAt: Date.now(),
        },
      ]
    })
  }

  const removeFromWatched = (showId: number) => {
    setWatched((prev) => prev.filter((entry) => entry.mal_id !== showId))
  }

  const isWatched = (showId: number) =>
    watched.some((entry) => entry.mal_id === showId)

  return (
    <WatchedContext.Provider
      value={{ watched, addToWatched, removeFromWatched, isWatched }}
    >
      {children}
    </WatchedContext.Provider>
  )
}
