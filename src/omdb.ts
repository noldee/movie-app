import type { DetailResponse, Movie, MovieResponse } from "./types/movie"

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

class MovieError extends Error {}

function summary(movie: Movie): Movie {
  const { Title, Year, Type, Poster, imdbID, imdbRating } = movie
  if (!Title || !Year || Type !== "movie" || !/^tt\d+$/.test(imdbID)) {
    throw new MovieError("Invalid movie data from OMDb.")
  }
  return { Title, Year, Type, Poster, imdbID, imdbRating }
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

const cache = new Map<string, { expires: number; movies: Movie[] }>()

async function cached(params: Record<string, string>, signal: AbortSignal) {
  const id = JSON.stringify(params)
  const hit = cache.get(id)
  if (hit && hit.expires > Date.now()) return hit.movies

  const key = import.meta.env.VITE_OMDB_API_KEY?.trim()
  if (!key) throw new MovieError("Missing VITE_OMDB_API_KEY.")
  const movies = await request(key, params, AbortSignal.any([signal, AbortSignal.timeout(10000)]))
  signal.throwIfAborted()
  if (cache.size >= 100) cache.delete(cache.keys().next().value!)
  cache.set(id, { movies, expires: Date.now() + (params.i ? 86400000 : 900000) })
  return movies
}

export async function getMovies(term: string, signal: AbortSignal) {
  if (term) return cached({ s: term, type: "movie" }, signal)

  const results = await Promise.allSettled(FEATURED_MOVIES.map(i => cached({ i }, signal)))
  signal.throwIfAborted()
  const movies = results.flatMap(result => result.status === "fulfilled" ? result.value : [])
  const failure = results.find(result => result.status === "rejected")
  if (!movies.length && failure) throw failure.reason
  return movies
}
