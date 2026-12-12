import { useEffect, useState } from "react"
import { api } from "../api"
import type { Trend } from "../types/movie"
import Poster from "./Poster"
import Spinner from "./Spinner"

export default function Trending({ revision }: { revision: number }) {
  const [movies, setMovies] = useState<Trend[]>()
  const [error, setError] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const rows = await api<Trend[]>("/trending", controller.signal)
        if (!controller.signal.aborted) {
          setMovies(rows)
          setError(false)
        }
      } catch {
        if (!controller.signal.aborted) setError(true)
      }
    }, 0)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [revision])

  return (
    <section className="trending" aria-live="polite">
      <h2>Trending Movies</h2>
      {error ? (
        <p className="text-light-200">Trending movies are currently unavailable.</p>
      ) : !movies ? (
        <Spinner />
      ) : movies.length === 0 ? (
        <p className="text-light-200">Search for movies to start this app’s ranking.</p>
      ) : (
        <ul aria-label="Most searched movies in this app">
          {movies.map((movie, index) => (
            <li key={movie.movie_id}>
              <p>{index + 1}</p>
              <Poster url={movie.poster_url} title={movie.title} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
