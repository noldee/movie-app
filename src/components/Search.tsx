import type { Dispatch, SetStateAction } from "react";

interface SearchProps {
    searchTerm: string;
    setSearchTerm: Dispatch<SetStateAction<string>>;
}
const Search = ({ searchTerm, setSearchTerm }: SearchProps) => {
    return (
        <div className="search">
            <div>
                <img src="./search.svg" alt="search" />
                <input type="text" placeholder="Search thousands of movies" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
            </div>
        </div>
    )
}

export default Search