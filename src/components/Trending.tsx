import type { Movie } from "../types/movie"
import type { RankedMovie } from "../ranking"
import Poster from "./Poster"

export default function Trending({ ranking, featured }: { ranking: RankedMovie[]; featured: Movie[] }) {
  const movies = ranking.length ? ranking : featured
    .filter(movie => Number(movie.imdbRating) > 0)
    .sort((a, b) => Number(b.imdbRating) - Number(a.imdbRating))

  if (!movies.length) return null

  return (
    <section className="trending">
      <h2>Trending Movies</h2>
      <p className="text-light-200">
        {ranking.length ? "Most searched in this browser" : "Top IMDb ratings among featured movies"}
      </p>
      <ul>
        {movies.slice(0, 5).map((movie, index) => (
          <li key={movie.imdbID}>
            <p>{index + 1}</p>
            <Poster url={movie.Poster} title={movie.Title} />
          </li>
        ))}
      </ul>
    </section>
  )
}
