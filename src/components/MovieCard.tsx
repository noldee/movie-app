import type { Movie } from "../types/movie"
import Poster from "./Poster"

export default function MovieCard({ movie }: { movie: Movie }) {
  return (
    <li className="movie-card">
      <Poster url={movie.Poster} title={movie.Title} />
      <div className="mt-4">
        <h3>{movie.Title}</h3>
        <div className="content">
          <p className="year">{movie.Year}</p>
          <span>•</span>
          <p className="lang">{movie.Type}</p>
        </div>
      </div>
    </li>
  )
}
