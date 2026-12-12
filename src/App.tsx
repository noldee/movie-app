import { useEffect, useState } from "react"
import { api } from "./api"
import MovieCard from "./components/MovieCard"
import Search from "./components/Search"
import Spinner from "./components/Spinner"
import Trending from "./components/Trending"
import type { Results } from "./types/movie"

type State = { query: string } & (Results | { error: string })

export default function App() {
  const [searchTerm, setSearchTerm] = useState("")
  const [state, setState] = useState<State>()
  const [revision, setRevision] = useState(0)
  const query = searchTerm.trim().toLowerCase()

  useEffect(() => {
    if (query.length === 1) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const path = query ? "/search?q=" + encodeURIComponent(query) : "/featured"
        const results = await api<Results>(path, controller.signal, Boolean(query))
        if (controller.signal.aborted) return
        setState({ query, ...results })
        if (results.recorded) setRevision(value => value + 1)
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

        <Trending revision={revision} />

        <section className="all-movies mt-10" aria-live="polite">
          <h2>{query ? "Search Results" : "Featured Movies"}</h2>
          {query.length === 1 ? (
            <p className="text-light-200">Enter at least two characters.</p>
          ) : state?.query !== query ? (
            <Spinner />
          ) : "error" in state ? (
            <p className="text-red-500">{state.error}</p>
          ) : !state.movies.length ? (
            <p className="text-light-200">No movies found.</p>
          ) : (
            <>
              {state.recorded === false && (
                <p className="text-light-200">The ranking update couldn’t be confirmed.</p>
              )}
              <ul>
                {state.movies.map(movie => <MovieCard key={movie.imdbID} movie={movie} />)}
              </ul>
            </>
          )}
        </section>
      </div>
    </main>
  )
}
