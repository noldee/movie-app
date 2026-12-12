import { AppwriteException, Client, Query, TablesDB } from "node-appwrite"
import type { Models } from "node-appwrite"
import type { Movie, Trend } from "../src/types/movie.ts"

type SearchRow = Models.Row & Trend & { searchTerm: string; count: number }

export function createStats(env: NodeJS.ProcessEnv) {
  const { APPWRITE_ENDPOINT: endpoint, APPWRITE_PROJECT_ID: project,
    APPWRITE_API_KEY: key, APPWRITE_DATABASE_ID: databaseId, APPWRITE_TABLE_ID: tableId } = env
  if (!endpoint || !project || !key || !databaseId || !tableId) return
  const db = new TablesDB(new Client().setEndpoint(endpoint).setProject(project).setKey(key))
  const table = { databaseId, tableId }

  return {
    async record(searchTerm: string, movie: Movie) {
      const row = { ...table, rowId: movie.imdbID }
      const increment = () => db.incrementRowColumn({ ...row, column: "count", value: 1 })
      try {
        await increment()
        return
      } catch (error) {
        if (!(error instanceof AppwriteException && error.code === 404)) throw error
      }
      try {
        await db.createRow<SearchRow>({
          ...row, permissions: [],
          data: { searchTerm, movie_id: movie.imdbID, title: movie.Title,
            poster_url: movie.Poster || "N/A", count: 1 },
        })
      } catch (error) {
        // Another request may have created the same IMDb row since the 404.
        if (!(error instanceof AppwriteException && error.code === 409)) throw error
        await increment()
      }
    },
    async top(): Promise<Trend[]> {
      const { rows } = await db.listRows<SearchRow>({
        ...table, total: false, ttl: 0,
        queries: [Query.orderDesc("count"), Query.limit(5)],
      })
      return rows.map(({ movie_id, title, poster_url }) => ({ movie_id, title, poster_url }))
    },
  }
}
