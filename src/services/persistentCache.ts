const CACHE_PREFIX = 'af:v1:'

interface CacheEntry {
  value: unknown
  expiresAt: number
}

function storageKey(key: string): string {
  return `${CACHE_PREFIX}${key}`
}

function removeCacheEntry(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch (error) {
    console.error('Failed to remove persistent cache entry:', error)
  }
}

export function getCached<T>(key: string): T | null {
  const fullKey = storageKey(key)
  let serialized: string | null

  try {
    serialized = localStorage.getItem(fullKey)
  } catch (error) {
    console.error('Failed to read persistent cache entry:', error)
    return null
  }

  if (serialized === null) return null

  let entry: unknown
  try {
    entry = JSON.parse(serialized)
  } catch (error) {
    console.error('Failed to parse persistent cache entry:', error)
    removeCacheEntry(fullKey)
    return null
  }

  if (
    typeof entry !== 'object' ||
    entry === null ||
    !('expiresAt' in entry) ||
    typeof entry.expiresAt !== 'number' ||
    !Number.isFinite(entry.expiresAt) ||
    !('value' in entry)
  ) {
    removeCacheEntry(fullKey)
    return null
  }

  if (entry.expiresAt <= Date.now()) {
    removeCacheEntry(fullKey)
    return null
  }

  return entry.value as T
}

export function setCached<T>(key: string, value: T, ttlMs: number): void {
  try {
    if (!Number.isFinite(ttlMs) || ttlMs <= 0) {
      console.error('Persistent cache TTL must be a positive finite number.')
      return
    }

    const entry: CacheEntry = {
      value,
      expiresAt: Date.now() + ttlMs,
    }
    localStorage.setItem(storageKey(key), JSON.stringify(entry))
  } catch (error) {
    console.error('Failed to write persistent cache entry:', error)
  }
}
