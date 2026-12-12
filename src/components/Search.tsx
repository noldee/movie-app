interface SearchProps {
  searchTerm: string
  setSearchTerm: (value: string) => void
}

export default function Search({ searchTerm, setSearchTerm }: SearchProps) {
  return (
    <div className="search">
      <div>
        <img src="/search.svg" alt="" />
        <input
          type="search"
          aria-label="Search movies"
          maxLength={120}
          placeholder="Search thousands of movies"
          value={searchTerm}
          onChange={event => setSearchTerm(event.target.value)}
        />
      </div>
    </div>
  )
}
