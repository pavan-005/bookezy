import { useNavigate } from 'react-router-dom'
import { HeartIcon } from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolid } from '@heroicons/react/24/solid'
import { useState, useEffect, useContext } from 'react'
import { toast } from 'react-toastify'
import { AuthContext } from '../context/AuthContext'

const MovieCard = ({
  movie,
  className = "",
  onMovieClick,
  showBorder = true,
  onFavoriteChange
}) => {
  const navigate = useNavigate()
  const { auth, api } = useContext(AuthContext)
  const [isFavorited, setIsFavorited] = useState(false)

  // Check favorite status when component mounts or movie/auth changes
  useEffect(() => {
    const checkFavoriteStatus = async () => {
      if (!auth?.token || !movie?._id) return

      try {
        const response = await api.get(`/api/favorite/check/movie/${movie._id}`)
        setIsFavorited(response.data.data.isFavorited)
      } catch (error) {
        // Silently handle error
      }
    }

    checkFavoriteStatus()
  }, [auth?.token, movie?._id, api])

  // Toggle favorite status
  const handleFavoriteClick = async (e) => {
    e.stopPropagation() // Prevent triggering movie click

    if (!auth.token) {
      toast.error('Please login to add favorites', {
        position: 'top-center',
        autoClose: 2000
      })
      return
    }

    try {
      if (isFavorited) {
        // Remove from favorites
        await api.delete(`/api/favorite/movie/${movie._id}`)
        setIsFavorited(false)
      } else {
        // Add to favorites
        await api.post('/api/favorite', {
          itemType: 'movie',
          itemId: movie._id
        })
        setIsFavorited(true)
      }

      // Call optional callback for parent components
      if (onFavoriteChange) {
        onFavoriteChange(movie, !isFavorited)
      }

      toast.success(isFavorited ? 'Removed from favorites' : 'Added to favorites', {
        position: 'top-center',
        autoClose: 2000
      })
    } catch (error) {
      console.error('Error toggling favorite:', error)
      toast.error('Failed to update favorites', {
        position: 'top-center',
        autoClose: 3000
      })
    }
  }

  const handleMovieClick = () => {
    if (onMovieClick) {
      onMovieClick(movie)
    } else {
      navigate(`/movie/${movie._id}`)
    }
  }

  return (
    <div className={`flex items-stretch gap-3 pb-3 ${showBorder ? 'border-b border-gray-400 dark:border-gray-500' : ''} min-w-0 ${className}`}>
      <div className="flex-shrink-0 w-16 md:w-20 lg:w-24">
        <img
          src={movie.img}
          className="w-full h-full object-cover rounded-lg shadow-lg cursor-pointer hover:opacity-80 transition-opacity duration-200"
          alt={movie.name}
          onClick={handleMovieClick}
          onError={(e) => {
            e.target.src = '/api/placeholder/300/400'
          }}
        />
      </div>
      <div className="flex-1 min-w-0">
        <div className="w-full h-full flex flex-col justify-start">
          <div className="flex flex-col gap-1 text-xs md:text-sm text-gray-600 dark:text-cyan-100/70 cursor-pointer hover:text-cyan-500 dark:hover:text-cyan-200 transition-colors duration-200" onClick={handleMovieClick}>
            <h3 className="text-lg md:text-2xl font-bold text-gray-900 dark:text-white break-words hyphens-auto cursor-pointer hover:text-cyan-600 dark:hover:text-cyan-200 transition-colors duration-200">{movie.name}</h3>
            {movie.ageRating && (
              <div className="flex items-center justify-between gap-4 w-full">
                <span className="inline-flex items-center justify-center px-2 md:px-3 py-1 bg-gray-100 dark:bg-red-600/20 text-gray-900 dark:text-red-200 text-xs md:text-sm font-semibold rounded-lg border border-gray-400 dark:border-red-500/40 shadow-sm">
                  {movie.ageRating}
                </span>
                {/* Favorites button - at end of age rating section */}
                <button
                  onClick={handleFavoriteClick}
                  className="flex items-center justify-center w-8 h-8 md:w-9 md:h-9 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg transition-colors"
                >
                  {isFavorited ? (
                    <HeartSolid className="w-4 h-4 md:w-5 md:h-5 text-red-500" />
                  ) : (
                    <HeartIcon className="w-4 h-4 md:w-5 md:h-5 text-gray-600 dark:text-gray-400" />
                  )}
                </button>
              </div>
            )}
            {movie.length && (
              <div className="flex items-center gap-1 font-medium">
                <svg className="w-3 h-3 md:w-4 md:h-4 text-gray-600 dark:text-cyan-300 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>{movie.length} mins</span>
              </div>
            )}
            {movie.genre && movie.genre.length > 0 && (
              <div className="font-medium">
                <span className="text-gray-600 dark:text-cyan-200">Genre:</span>
                <span className="ml-1 break-words">{movie.genre.slice(0, 2).join(', ')}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default MovieCard