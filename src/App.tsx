import { useEffect, useState } from "react"
import { getMovies } from "./omdb"
import { loadRanking, recordSearch } from "./ranking"
import MovieCard from "./components/MovieCard"
import Search from "./components/Search"
import Spinner from "./components/Spinner"
import Trending from "./components/Trending"
import type { Movie } from "./types/movie"

type State = { query: string } & ({ movies: Movie[] } | { error: string })

export default function App() {
  const [searchTerm, setSearchTerm] = useState("")
  const [state, setState] = useState<State>()
  const [ranking, setRanking] = useState(loadRanking)
  const [featured, setFeatured] = useState<Movie[]>([])
  const query = searchTerm.trim().toLowerCase()

  useEffect(() => {
    if (!ranking.length) return
    try {
      localStorage.setItem("movie-app:ranking", JSON.stringify(ranking))
    } catch {
      // Keep the ranking in memory when browser storage is disabled.
    }
  }, [ranking])

  useEffect(() => {
    if (query.length === 1) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const movies = await getMovies(query, controller.signal)
        if (controller.signal.aborted) return
        setState({ query, movies })
        if (!query) setFeatured(movies)
        else if (movies.length) setRanking(current => recordSearch(current, movies[0]))
      } catch (error) {
        if (controller.signal.aborted) return
        const message = error instanceof Error && error.name === "Error"
          ? error.message : "Unable to load movies. Please try again."
        setState({ query, error: message })
      }
    }, query ? 500 : 0)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  return (
    <main>
      <div className="pattern" />

      <div className="wrapper">
        <header>
          <img src="/hero.png" alt="Hero Banner" />

          <h1>
            Find <span className="text-gradient">Movies</span> You'll
            Enjoy Without the Hassle
          </h1>

          <Search
            searchTerm={searchTerm}
            setSearchTerm={value => {
              if (value.trim().toLowerCase() !== query) setState(undefined)
              setSearchTerm(value)
            }}
          />
        </header>

        <Trending ranking={ranking} featured={featured} />

        <section className="all-movies mt-10" aria-live="polite">
          <h2>{query ? "Search Results" : "Featured Movies"}</h2>
          {query.length === 1 ? (
            <p className="text-light-200">Enter at least two characters.</p>
          ) : state?.query !== query ? (
            <Spinner />
          ) : "error" in state ? (
            <p className="text-red-500">{state.error}</p>
          ) : !state.movies.length ? (
            <div className="text-light-200">
              <p>No movies found.</p>
              <img className="mt-4 w-48 rounded-lg" src="/no-movie.png" alt="No movie found" />
            </div>
          ) : (
            <ul>
              {state.movies.map(movie => <MovieCard key={movie.imdbID} movie={movie} />)}
            </ul>
          )}
        </section>
      </div>
    </main>
  )
}
