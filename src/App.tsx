
import { useState, useEffect } from "react"
import Search from "./components/Search"
import type { Movie, MovieResponse } from "./types/movie"
import Spinner from "./components/Spinner"

const API_BASE_URL = "https://www.omdbapi.com"
const API_KEY = import.meta.env.VITE_OMDB_API_KEY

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

const App = () => {
  const [searchTerm, setSearchTerm] = useState("")
  const [errorMessage, setErrorMessage] = useState("")
  const [movieList, setMovieList] = useState<Movie[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()

    const fetchMovies = async (query: string) => {
      setIsLoading(true)
      setErrorMessage("")

      try {
        if (query.trim()) {
          const endpoint = `${API_BASE_URL}/?apikey=${API_KEY}&s=${encodeURIComponent(query.trim())}&type=movie`

          const response = await fetch(endpoint, {
            signal: controller.signal,
          })

          const data: MovieResponse = await response.json()

          if (!response.ok || data.Response === "False") {
            throw new Error(data.Error || "Failed to fetch movies")
          }

          setMovieList(data.Search || [])
        } else {
          const movies = await Promise.all(
            FEATURED_MOVIES.map(async (id) => {
              const endpoint = `${API_BASE_URL}/?apikey=${API_KEY}&i=${id}`

              const response = await fetch(endpoint, {
                signal: controller.signal,
              })

              const data = await response.json()

              if (!response.ok || data.Response === "False") {
                throw new Error(data.Error || "Failed to fetch movie")
              }

              return data as Movie
            })
          )

          setMovieList(movies)
        }
      } catch (error) {
        if (controller.signal.aborted) return

        console.error("Error fetching movies:", error)

        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Error fetching movies. Please try again later."
        )

        setMovieList([])
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    const timeout = setTimeout(() => {
      fetchMovies(searchTerm)
    }, 500)

    return () => {
      clearTimeout(timeout)
      controller.abort()
    }
  }, [searchTerm])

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
            setSearchTerm={setSearchTerm}
          />
        </header>

        <section className="all-movies">
          <h2>
            {searchTerm.trim() ? "Search Results" : "Featured Movies"}
          </h2>

          {isLoading ? (
            <Spinner />
          ) : errorMessage ? (
            <p className="text-red-500">{errorMessage}</p>
          ) : (
            <ul>
              {movieList.map((movie) => (
                <li key={movie.imdbID} className="movie-card">
                  <img
                    src={
                      movie.Poster !== "N/A"
                        ? movie.Poster
                        : "/no-poster.png"
                    }
                    alt={movie.Title}
                    loading="lazy"
                  />

                  <div className="mt-4">
                    <h3>{movie.Title}</h3>

                    <div className="content">
                      <p className="year">{movie.Year}</p>

                      <span>•</span>

                      <p className="lang capitalize">{movie.Type}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  )
}

export default App
