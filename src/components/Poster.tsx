const fallback = "/no-movie.png"

export default function Poster({ url, title }: { url?: string; title: string }) {
  return (
    <img
      src={url?.startsWith("https://") ? url : fallback}
      alt={title}
      loading="lazy"
      onError={({ currentTarget }) => {
        if (currentTarget.getAttribute("src") !== fallback) currentTarget.src = fallback
      }}
    />
  )
}
