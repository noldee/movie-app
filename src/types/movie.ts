export interface Movie {
  Title: string
  Year: string
  imdbID: string
  Type: "movie" | "series" | "episode"
  Poster?: string
  imdbRating?: string
}

type Failure = { Response: "False"; Error: string }
export type MovieResponse = Failure | { Response: "True"; Search: Movie[]; totalResults: string }
export type DetailResponse = Failure | (Movie & { Response: "True" })
