const STORAGE_KEY = 'mudayhub_recent_searches'
const MAX_ITEMS = 6

export function getRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, MAX_ITEMS) : []
  } catch {
    return []
  }
}

export function saveRecentSearch(query: string): string[] {
  const clean = query.trim()
  if (clean.length < 2) return getRecentSearches()
  const existing = getRecentSearches().filter(item => item.toLowerCase() !== clean.toLowerCase())
  const updated = [clean, ...existing].slice(0, MAX_ITEMS)
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
  } catch {}
  return updated
}

export function removeRecentSearch(query: string): string[] {
  const updated = getRecentSearches().filter(item => item !== query)
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
  } catch {}
  return updated
}

export function clearRecentSearches(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {}
}
