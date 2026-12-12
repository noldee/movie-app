import type { IncomingMessage, ServerResponse } from "node:http"
import { createStats } from "./appwrite.ts"
import { createCatalog, MovieError } from "./omdb.ts"

// A slow database must not prevent the browser from receiving OMDb results.
async function withDeadline<T>(operation: Promise<T>) {
  let timer: NodeJS.Timeout | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Appwrite timeout")), 4000)
  })
  try {
    return await Promise.race([operation, timeout])
  } finally {
    clearTimeout(timer)
  }
}

export function createApi(env: NodeJS.ProcessEnv) {
  const lookup = createCatalog(env.OMDB_API_KEY)
  const stats = createStats(env)

  return async (req: IncomingMessage, res: ServerResponse) => {
    const controller = new AbortController()
    res.on("close", () => controller.abort())
    const send = (status: number, body: unknown) => {
      if (res.destroyed) return
      res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" })
      res.end(JSON.stringify(body))
    }
    try {
      const url = new URL(req.url || "/", "http://localhost")
      if (url.pathname === "/api/trending" && req.method === "GET") {
        if (!stats) return send(503, { error: "Trending movies are not configured." })
        return send(200, await withDeadline(stats.top()))
      }

      const term = url.searchParams.get("q")?.trim() || ""
      const featured = url.pathname === "/api/featured" && req.method === "GET" && !term
      const search = url.pathname === "/api/search" && req.method === "POST"
        && req.headers["x-movie-search"] === "1" && term.length >= 2 && term.length <= 120
      if (!featured && !search) return send(400, { error: "Invalid request." })

      const movies = await lookup(term, controller.signal)
      if (!search || !movies.length || res.destroyed) return send(200, { movies })
      try {
        if (stats) await withDeadline(stats.record(term, movies[0]))
        send(200, { movies, recorded: Boolean(stats) })
      } catch {
        send(200, { movies, recorded: false })
      }
    } catch (error) {
      send(502, { error: error instanceof MovieError ? error.message : "Service temporarily unavailable." })
    }
  }
}
