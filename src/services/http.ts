export const BASE_URL = 'https://api.tenrai.org/v1'

/**
 * Error thrown for any non-2xx API response. Carries the HTTP `status`
 * so callers can branch on it (e.g. 429 rate limiting) without string matching.
 */
export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

// --- In-memory response cache -------------------------------------------------
// Cache API responses by URL for a few minutes so repeat requests feel fast.

const CACHE_TTL = 5 * 60 * 1000 // 5 minutes
const cache = new Map<string, { data: unknown; expires: number }>()

// --- Request throttle ---------------------------------------------------------
// Serialize outgoing requests and add a small delay so a burst in traffic does not
// exceed the public API rate limits.

const MIN_INTERVAL = 350 // ms between outgoing requests
const RATE_WINDOW = 60 * 1000
const MAX_REQUESTS_PER_WINDOW = 55
let lastRequestTime = 0
const requestStartTimes: number[] = []
let chain: Promise<unknown> = Promise.resolve()

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function waitForRequestSlot(): Promise<void> {
  while (true) {
    const now = Date.now()
    while (
      requestStartTimes.length > 0 &&
      now - requestStartTimes[0] >= RATE_WINDOW
    ) {
      requestStartTimes.shift()
    }

    const spacingWait = Math.max(0, lastRequestTime + MIN_INTERVAL - now)
    const windowWait =
      requestStartTimes.length >= MAX_REQUESTS_PER_WINDOW
        ? requestStartTimes[0] + RATE_WINDOW - now
        : 0
    const wait = Math.max(spacingWait, windowWait)

    if (wait <= 0) {
      const startedAt = Date.now()
      requestStartTimes.push(startedAt)
      lastRequestTime = startedAt
      return
    }

    await sleep(wait)
  }
}

function scheduleFetch(url: string): Promise<Response> {
  const run = async () => {
    await waitForRequestSlot()
    return fetch(url)
  }

  const result = chain.then(run)
  // Keep the chain alive even if a request rejects, so one failure doesn't
  // stall every subsequent request.
  chain = result.catch(() => undefined)
  return result
}

/**
 * Fetch a JSON resource from the API with caching + rate-limit throttling.
 * @param path Path appended to BASE_URL, e.g. `/anime/1`.
 * @param options Optional fetch behavior.
 */
export async function apiFetch<T = unknown>(
  path: string,
  options?: { cache?: boolean },
): Promise<T> {
  const url = `${BASE_URL}${path}`
  const useCache = options?.cache ?? true

  if (useCache) {
    const cached = cache.get(url)
    if (cached && cached.expires > Date.now()) {
      return cached.data as T
    }
  }

  const response = await scheduleFetch(url)
  if (!response.ok) {
    const text = await response.text().catch(() => '')
    throw new ApiError(response.status, `${response.status} ${text}`.trim())
  }

  const data = (await response.json()) as T
  cache.set(url, { data, expires: Date.now() + CACHE_TTL })
  return data
}
