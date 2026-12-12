export interface Movie {
  Title: string
  Year: string
  imdbID: string
  Type: "movie" | "series" | "episode"
  Poster?: string
}

type Failure = { Response: "False"; Error: string }
export type MovieResponse = Failure | { Response: "True"; Search: Movie[]; totalResults: string }
export type DetailResponse = Failure | (Movie & { Response: "True" })

export interface Trend {
  movie_id: string
  title: string
  poster_url: string
}

export interface Results {
  movies: Movie[]
  recorded?: boolean
}
