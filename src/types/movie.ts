export interface MovieResponse {
    Search?: Movie[]
    totalResults?: string
    Response: "True" | "False"
    Error?: string
}

export interface Movie {
    Title: string
    Year: string
    imdbID: string
    Type: Type
    Poster: string
}

export type Type = "movie" | "series" | "episode"