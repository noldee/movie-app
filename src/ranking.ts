import type { Movie } from "./types/movie"

export type RankedMovie = Movie & { count: number }

export function loadRanking(): RankedMovie[] {
  try {
    const saved = JSON.parse(localStorage.getItem("movie-app:ranking") ?? "[]")
    if (Array.isArray(saved)) {
      return saved.filter(item => typeof item?.Title === "string"
        && typeof item.imdbID === "string" && Number.isSafeInteger(item.count)
        && item.count > 0 && (item.Poster == null || typeof item.Poster === "string"))
    }
  } catch {
    return []
  }
  return []
}

export function recordSearch(current: RankedMovie[], movie: Movie): RankedMovie[] {
  const prior = current.find(item => item.imdbID === movie.imdbID)
  const updated = { ...movie, count: (prior?.count ?? 0) + 1 }
  return [updated, ...current.filter(item => item.imdbID !== movie.imdbID)]
    .sort((a, b) => b.count - a.count)
    .slice(0, 100)
}
