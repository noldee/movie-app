import type { DetailResponse, Movie, MovieResponse } from "../src/types/movie.ts"

const FEATURED_MOVIES = [
  "tt0816692", // Interstellar
  "tt1375666", // Inception
  "tt0468569", // The Dark Knight
  "tt15398776", // Oppenheimer
  "tt15239678", // Dune: Part Two
  "tt4154796", // Avengers: Endgame
  "tt0133093", // The Matrix
  "tt0137523", // Fight Club
  "tt10872600", // Spider-Man: No Way Home
  "tt0499549", // Avatar
]

export class MovieError extends Error {}

function summary(movie: Movie): Movie {
  const { Title, Year, Type, Poster, imdbID } = movie
  if (!Title || !Year || Type !== "movie" || !/^tt\d+$/.test(imdbID)) {
    throw new MovieError("Invalid movie data from OMDb.")
  }
  return { Title, Year, Type, Poster, imdbID }
}

async function request(key: string, params: Record<string, string>, signal: AbortSignal) {
  const query = new URLSearchParams({ apikey: key, ...params })
  const response = await fetch(`https://www.omdbapi.com/?${query}`, {
    signal,
  })
  if (!response.ok) throw new MovieError(`OMDb request failed (${response.status}).`)
  const data = await response.json() as MovieResponse | DetailResponse
  if (data.Response === "False") {
    if (data.Error === "Movie not found!") return []
    throw new MovieError(data.Error || "OMDb request failed.")
  }
  if (data.Response !== "True") throw new MovieError("Invalid response from OMDb.")
  return ("Search" in data ? data.Search : [data]).map(summary)
}

export function createCatalog(key?: string) {
  const cache = new Map<string, { expires: number; movies: Movie[] }>()
  const pending = new Map<string, {
    promise: Promise<Movie[]>
    controller: AbortController
    readers: number
  }>()

  async function cached(params: Record<string, string>, signal: AbortSignal) {
    signal.throwIfAborted()
    if (!key) throw new MovieError("OMDb is not configured.")
    const id = JSON.stringify(params).toLowerCase()
    const hit = cache.get(id)
    if (hit && hit.expires > Date.now()) return hit.movies
    // Shared lookups continue for other visitors even if one browser disconnects.
    let task = pending.get(id)
    if (!task) {
      const controller = new AbortController()
      const timeout = AbortSignal.any([controller.signal, AbortSignal.timeout(8000)])
      const promise = request(key, params, timeout).then(movies => {
        if (cache.size >= 500) cache.delete(cache.keys().next().value!)
        cache.set(id, { movies, expires: Date.now() + (params.i ? 86400000 : 900000) })
        return movies
      }).finally(() => {
        if (pending.get(id)?.controller === controller) pending.delete(id)
      })
      task = { promise, controller, readers: 0 }
      pending.set(id, task)
    }
    task.readers++
    const disconnect = () => {
      if (--task.readers === 0) {
        pending.delete(id)
        task.controller.abort()
      }
    }
    signal.addEventListener("abort", disconnect, { once: true })
    try {
      const movies = await task.promise
      signal.throwIfAborted()
      return movies
    } finally {
      signal.removeEventListener("abort", disconnect)
    }
  }

  return async (term: string, signal: AbortSignal) => {
    if (term) return cached({ s: term, type: "movie" }, signal)
    const results = await Promise.allSettled(FEATURED_MOVIES.map(i => cached({ i }, signal)))
    const movies = results.flatMap(result => result.status === "fulfilled" ? result.value : [])
    const failure = results.find(result => result.status === "rejected")
    if (!movies.length && failure) throw failure.reason
    return movies
  }
}
