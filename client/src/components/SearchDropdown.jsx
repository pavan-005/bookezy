import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HomeModernIcon } from '@heroicons/react/24/outline';
import axios from 'axios';

const SearchDropdown = ({ searchTerm, onClose, auth, onResultSelect, isDark = false }) => {
  const navigate = useNavigate();
  const [searchResults, setSearchResults] = useState({
    cinemas: [],
    movies: [],
  });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!searchTerm.trim()) {
      setSearchResults({ cinemas: [], movies: [] });
      setIsLoading(false);
      return;
    }

    // Set loading state immediately and clear previous results
    setIsLoading(true);
    setSearchResults({ cinemas: [], movies: [] });

    const searchData = async () => {
      try {
        const [cinemasResponse, moviesResponse] = await Promise.all([
          // Search cinemas
          auth.role === 'admin'
            ? axios.get('/api/cinema/unreleased', {
                headers: { Authorization: `Bearer ${auth.token}` },
              })
            : axios.get('/api/cinema'),
          // Search movies - include all movies for both regular users and admins
          axios.get('/api/movie', {
            headers: auth.role === 'admin' ? { Authorization: `Bearer ${auth.token}` } : {},
          }),
        ]);

        const cinemas =
          cinemasResponse.data.data?.filter((cinema) =>
            cinema.name.toLowerCase().includes(searchTerm.toLowerCase())
          ) || [];

        const movies =
          moviesResponse.data.data?.filter(
            (movie) =>
              movie.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
              movie.genre?.some((g) => g.toLowerCase().includes(searchTerm.toLowerCase()))
          ) || [];

        setSearchResults({ cinemas, movies });
      } catch (error) {
        console.error('Search error:', error);
        setSearchResults({ cinemas: [], movies: [] });
      } finally {
        setIsLoading(false);
      }
    };

    const debounceTimer = setTimeout(searchData, 300);
    return () => clearTimeout(debounceTimer);
  }, [searchTerm, auth.role, auth.token]);

  const handleCinemaClick = (cinema) => {
    sessionStorage.setItem('selectedCinemaId', cinema._id);
    sessionStorage.setItem('selectedCinemaName', cinema.name);
    navigate(`/cinema/${cinema._id}/movies`);
    onResultSelect();
    onClose();
  };

  const handleMovieClick = (movie) => {
    navigate(`/movie/${movie._id}`);
    onResultSelect();
    onClose();
  };

  if (!searchTerm.trim() && !isLoading) {
    return (
      <div className={`rounded-xl border max-h-96 overflow-hidden transition-all duration-300 ease-out ${
        isDark
          ? 'bg-gray-900/95 backdrop-blur-xl border-white/10'
          : 'bg-white border-gray-200'
      }`}>
        <div className="p-8 text-center">
          <div className={`w-12 h-12 mx-auto mb-3 rounded-full flex items-center justify-center ${
            isDark ? 'bg-gray-800' : 'bg-gray-100'
          }`}>
            <svg className={`w-6 h-6 ${
              isDark ? 'text-gray-500' : 'text-gray-400'
            }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <p className={`text-sm font-medium mb-1 ${
            isDark ? 'text-gray-300' : 'text-gray-700'
          }`}>
            Start typing to search
          </p>
          <p className={`text-xs ${
            isDark ? 'text-gray-500' : 'text-gray-500'
          }`}>
            Search for movies and cinemas
          </p>
        </div>
      </div>
    );
  }

  const hasResults = searchResults.cinemas.length > 0 || searchResults.movies.length > 0;

  return (
    <div className={`rounded-xl border max-h-96 overflow-hidden transition-all duration-300 ease-out ${
      isDark
        ? 'bg-gray-900/95 backdrop-blur-xl border-white/10'
        : 'bg-white border-gray-200'
    }`}>
      {/* Header */}
      <div className={`px-4 py-3 border-b ${
        isDark ? 'border-white/10' : 'border-gray-100'
      }`}>
        <div className="flex items-center gap-2">
          <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${
            isDark ? 'bg-cyan-500/20' : 'bg-blue-100'
          }`}>
            <svg className={`w-4 h-4 ${
              isDark ? 'text-cyan-400' : 'text-cyan-600'
            }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <span className={`text-sm font-medium ${
            isDark ? 'text-white' : 'text-gray-700'
          }`}>
            Search Results
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="max-h-80 overflow-y-auto">
        {isLoading ? (
          <div className="p-6 text-center">
            <div className={`animate-pulse flex items-center justify-center gap-3 ${
              isDark ? 'text-gray-400' : 'text-gray-500'
            }`}>
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
              <span className="text-sm">Searching...</span>
            </div>
          </div>
        ) : hasResults ? (
          <div className="p-2">
            {searchResults.cinemas.length > 0 && (
              <div className="mb-4">
                <h3 className={`px-3 py-2 text-xs font-bold uppercase tracking-wider ${
                  isDark ? 'text-gray-400' : 'text-gray-500'
                }`}>
                  Cinemas
                </h3>
                <div className="space-y-1">
                  {searchResults.cinemas.slice(0, 5).map((cinema, index) => (
                    <button
                      key={cinema._id}
                      onClick={() => handleCinemaClick(cinema)}
                      className={`w-full flex items-center px-3 py-3 text-left rounded-xl transition-all duration-200 group hover:scale-[1.02] ${
                        isDark
                          ? 'hover:bg-white/10 text-white'
                          : 'hover:bg-gray-50 text-gray-900'
                      }`}
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <div className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 group-hover:scale-110 ${
                        isDark
                          ? 'bg-cyan-500/20 group-hover:bg-cyan-500/30'
                          : 'bg-cyan-100 group-hover:bg-cyan-200'
                      }`}>
                        <HomeModernIcon className={`w-5 h-5 ${
                          isDark ? 'text-cyan-400' : 'text-cyan-600'
                        }`} />
                      </div>
                      <div className="ml-3 flex-1 min-w-0">
                        <p className={`text-sm font-semibold truncate ${
                          isDark ? 'text-white' : 'text-gray-900'
                        }`}>
                          {cinema.name} <span className={`text-sm font-semibold ${
                            isDark ? 'text-gray-400' : 'text-gray-500'
                          }`}>  {cinema.location}</span>
                        </p>
                      </div>
                      <svg className={`w-4 h-4 transition-transform duration-200 group-hover:translate-x-1 ${
                        isDark ? 'text-gray-400' : 'text-gray-400'
                      }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {searchResults.movies.length > 0 && (
              <div>
                <h3 className={`px-3 py-2 text-xs font-bold uppercase tracking-wider ${
                  isDark ? 'text-gray-400' : 'text-gray-500'
                }`}>
                  Movies
                </h3>
                <div className="space-y-1">
                  {searchResults.movies.slice(0, 5).map((movie, index) => (
                    <button
                      key={movie._id}
                      onClick={() => handleMovieClick(movie)}
                      className={`w-full flex items-center px-3 py-3 text-left rounded-xl transition-all duration-200 group hover:scale-[1.02] ${
                        isDark
                          ? 'hover:bg-white/10 text-white'
                          : 'hover:bg-gray-50 text-gray-900'
                      }`}
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <div className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 group-hover:scale-110 ${
                        isDark
                          ? 'bg-cyan-500/20 group-hover:bg-cyan-500/30'
                          : 'bg-cyan-100 group-hover:bg-cyan-200'
                      }`}>
                        <svg className={`w-5 h-5 ${
                          isDark ? 'text-cyan-400' : 'text-cyan-600'
                        }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <div className="ml-3 flex-1 min-w-0">
                        <p className={`text-sm font-semibold truncate ${
                          isDark ? 'text-white' : 'text-gray-900'
                        }`}>
                          {movie.name}
                        </p>
                        <p className={`text-xs truncate ${
                          isDark ? 'text-gray-400' : 'text-gray-500'
                        }`}>
                          {movie.genre?.join(', ')}
                        </p>
                      </div>
                      <svg className={`w-4 h-4 transition-transform duration-200 group-hover:translate-x-1 ${
                        isDark ? 'text-gray-400' : 'text-gray-400'
                      }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="p-8 text-center">
            <div className={`w-12 h-12 mx-auto mb-3 rounded-full flex items-center justify-center ${
              isDark ? 'bg-gray-800' : 'bg-gray-100'
            }`}>
              <svg className={`w-6 h-6 ${
                isDark ? 'text-gray-500' : 'text-gray-400'
              }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <p className={`text-sm font-medium mb-1 ${
              isDark ? 'text-gray-300' : 'text-gray-700'
            }`}>
              No results found
            </p>
            <p className={`text-xs ${
              isDark ? 'text-gray-500' : 'text-gray-500'
            }`}>
              Try searching for movies or cinemas
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchDropdown;