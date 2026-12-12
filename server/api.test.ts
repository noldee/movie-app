import assert from "node:assert/strict"
import { createServer } from "node:http"
import { test } from "node:test"
import { once } from "node:events"
import { createStats } from "./appwrite.ts"
import { createCatalog } from "./omdb.ts"

const movie = { Title: "Test", Year: "2000", imdbID: "tt1234567", Type: "movie" } as const

test("OMDb merges simultaneous requests and caches successful and empty results", async t => {
  const fetchMock = t.mock.method(globalThis, "fetch", (url: string) => {
    const term = new URL(url).searchParams.get("s")
    return Promise.resolve(Response.json(term === "missing"
      ? { Response: "False", Error: "Movie not found!" }
      : { Response: "True", Search: [movie] }))
  })
  const find = createCatalog("test")
  const { signal } = new AbortController()
  const results = await Promise.all([find("test", signal), find("Test", signal)])
  assert.equal(results[0][0].imdbID, movie.imdbID)
  await find("test", signal)
  assert.deepEqual(await find("missing", signal), [])
  await find("missing", signal)
  assert.equal(fetchMock.mock.callCount(), 2)
})

test("featured movies tolerate one failed lookup and only retry that ID", async t => {
  const fetchMock = t.mock.method(globalThis, "fetch", (url: string) => {
    const imdbID = new URL(url).searchParams.get("i")
    return Promise.resolve(imdbID === "tt0816692"
      ? new Response(null, { status: 503 })
      : Response.json({ ...movie, imdbID, Response: "True" }))
  })
  const find = createCatalog("test")
  const { signal } = new AbortController()
  assert.equal((await find("", signal)).length, 9)
  await find("", signal)
  assert.equal(fetchMock.mock.callCount(), 11)
})

test("TablesDB handles concurrent first searches and requests the top five", async t => {
  let count = 0
  let creates = 0
  let queries = ""
  let row = {}
  const server = createServer(async (req, res) => {
    const url = new URL(req.url!, "http://localhost")
    res.setHeader("content-type", "application/json")
    if (req.method === "GET") {
      queries = decodeURIComponent(url.search)
      return res.end(JSON.stringify({ rows: [{ ...row, count }] }))
    }
    if (url.pathname.endsWith("/tt1234567/count/increment")) {
      if (!count) res.statusCode = 404
      else count++
    } else if (req.method === "POST") {
      let body = ""
      for await (const chunk of req) body += chunk
      creates++
      const data = JSON.parse(body)
      if (count) res.statusCode = 409
      else {
        row = data.data
        count = data.data.count
      }
    } else res.statusCode = 400
    res.end(JSON.stringify({ code: res.statusCode, message: "test" }))
  })
  server.listen(0, "127.0.0.1")
  t.after(() => { server.close() })
  await once(server, "listening")
  const address = server.address()
  assert.ok(address && typeof address !== "string")
  const stats = createStats({
    APPWRITE_ENDPOINT: `http://127.0.0.1:${address.port}/v1`,
    APPWRITE_PROJECT_ID: "project", APPWRITE_DATABASE_ID: "db",
    APPWRITE_TABLE_ID: "movies", APPWRITE_API_KEY: "test",
  })!
  await Promise.all(Array.from({ length: 5 }, () => stats.record("test", movie)))
  assert.ok(creates > 1)
  assert.equal(count, 5)
  assert.deepEqual(await stats.top(), [{ movie_id: movie.imdbID, title: "Test", poster_url: "N/A" }])
  assert.match(queries, /orderDesc.*count/)
  assert.match(queries, /limit.*5/)
})

test("only the last disconnect cancels a shared OMDb request", async t => {
  let upstream: AbortSignal | undefined
  t.mock.method(globalThis, "fetch", (_url: string, options: { signal: AbortSignal }) => {
    upstream = options.signal
    return new Promise((_, reject) => {
      options.signal.addEventListener("abort", () => reject(options.signal.reason))
    })
  })
  const find = createCatalog("test")
  const first = new AbortController()
  const second = new AbortController()
  const requests = [find("test", first.signal), find("test", second.signal)]
  first.abort()
  assert.equal(upstream?.aborted, false)
  second.abort()
  assert.equal(upstream?.aborted, true)
  await Promise.all(requests.map(request => assert.rejects(request, { name: "AbortError" })))
})
