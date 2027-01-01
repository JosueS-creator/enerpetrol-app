// Recovery is deliberately narrow: a failed dynamic import is not proof of a
// new deployment. Confirm the current HTML entry differs before reloading.
export const RECOVERY_KEY = 'enerpetrol:chunk-recovery:v1'
const COOLDOWN_MS = 5 * 60 * 1000
const ENTRY_PATTERN = /^\/assets\/index-[A-Za-z0-9_-]{8,}\.js$/
const IMPORT_ERROR = /failed to fetch dynamically imported module|error loading dynamically imported module|importing a module script failed|loading chunk [\w-]+ failed|unable to preload css/i

export function isChunkFailure(error, preloadFailure = false) {
  return preloadFailure || IMPORT_ERROR.test(String(error?.message ?? error ?? ''))
}

export function entryPath(src, origin) {
  try {
    const url = new URL(src, origin)
    return url.origin === origin && !url.search && !url.hash && ENTRY_PATTERN.test(url.pathname) ? url.pathname : null
  } catch { return null }
}

export function readEntry(doc, origin) {
  for (const script of doc.querySelectorAll('script[type="module"][src]')) {
    const entry = entryPath(script.getAttribute('src'), origin)
    if (entry) return entry
  }
  return null
}

// Do not touch authentication data. A sessionStorage marker survives a reload
// in the same tab. Without reliable storage, do not auto-reload.
export async function recoverChunkFailure(error, {
  preloadFailure = false,
  origin, currentEntry, online = true, storage, fetchLatest, reload, now = Date.now,
} = {}) {
  if (!isChunkFailure(error, preloadFailure)) return 'not-chunk'
  if (!online) return 'offline'
  const from = entryPath(currentEntry, origin)
  if (!from || !storage) return 'unavailable'
  try {
    const marker = JSON.parse(storage.getItem(RECOVERY_KEY) || 'null')
    if (marker && Number.isFinite(marker.at) && now() - marker.at < COOLDOWN_MS) return 'guarded'
    const to = entryPath(await fetchLatest(), origin)
    if (!to) return 'unavailable'
    if (to === from) return 'same-version'
    // Check again just before scheduling reload: concurrent failures may share
    // the same tab and could have set the guard while the request was pending.
    const recent = JSON.parse(storage.getItem(RECOVERY_KEY) || 'null')
    if (recent && (recent.from === from && recent.to === to || Number.isFinite(recent.at) && now() - recent.at < COOLDOWN_MS)) return 'guarded'
    const value = JSON.stringify({ from, to, at: now() })
    storage.setItem(RECOVERY_KEY, value)
    if (storage.getItem(RECOVERY_KEY) !== value) return 'unavailable'
    reload()
    return 'reloading'
  } catch { return 'unavailable' }
}

export async function fetchLatestEntry({ origin, fetcher, parseHtml, timeout = 5000, now = Date.now }) {
  const url = new URL('/', origin)
  url.searchParams.set('__enerpetrol_version_check', String(now()))
  const controller = new AbortController()
  let timer
  try {
    // A non-navigation, cache-busted request is not handled by the PWA shell
    // cache; it retrieves the currently deployed entry directly from the host.
    return await Promise.race([
      (async () => {
        const response = await fetcher(url.href, { cache: 'no-store', credentials: 'same-origin', redirect: 'error', signal: controller.signal })
        if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) return null
        return readEntry(parseHtml(await response.text()), origin)
      })(),
      new Promise((_, reject) => { timer = setTimeout(() => { controller.abort(); reject(new Error('timeout')) }, timeout) }),
    ])
  } catch { return null }
  finally { clearTimeout(timer) }
}
