import { createContext, useContext, useState } from 'react'

const SearchContext = createContext()

export const useSearch = () => {
	const context = useContext(SearchContext)
	if (!context) {
		throw new Error('useSearch must be used within a SearchProvider')
	}
	return context
}

export const SearchProvider = ({ children }) => {
	const [searchTerm, setSearchTerm] = useState('')
	const [searchType, setSearchType] = useState('cinemas') // 'cinemas', 'movies', 'all'

	const clearSearch = () => {
		setSearchTerm('')
	}

	const value = {
		searchTerm,
		setSearchTerm,
		searchType,
		setSearchType,
		clearSearch
	}

	return (
		<SearchContext.Provider value={value}>
			{children}
		</SearchContext.Provider>
	)
}

export default SearchContext