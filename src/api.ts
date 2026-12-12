const base = import.meta.env.VITE_API_BASE || "/api"

export async function api<T>(path: string, signal: AbortSignal, search = false): Promise<T> {
  const response = await fetch(base + path, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
    ...(search && { method: "POST", headers: { "X-Movie-Search": "1" } }),
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || "Request failed.")
  return data
}
