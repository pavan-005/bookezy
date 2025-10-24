import { useNavigate } from 'react-router-dom'
import { PlayIcon, HeartIcon } from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolid } from '@heroicons/react/24/solid'
import 'react-toastify/dist/ReactToastify.css'
import ShimmerLoading from './ShimmerLoading'
import { useEffect, useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'

// Custom hook to detect screen width
const useScreenWidth = () => {
    const [screenWidth, setScreenWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 0)

    useEffect(() => {
        const handleResize = () => setScreenWidth(window.innerWidth)
        window.addEventListener('resize', handleResize)
        return () => window.removeEventListener('resize', handleResize)
    }, [])

    return screenWidth
}

const NowShowing = ({ movies, selectedMovieIndex, setSelectedMovieIndex, auth, isFetchingMoviesDone, searchTerm = '', cinemaId }) => {
    const navigate = useNavigate()
    const [showShimmer, setShowShimmer] = useState(true)
    const screenWidth = useScreenWidth()
    const isVerySmallScreen = screenWidth < 450
    
    // Add shimmer delay for better user experience
    useEffect(() => {
        if (isFetchingMoviesDone) {
            const timer = setTimeout(() => {
                setShowShimmer(false)
            }, 750)
            return () => clearTimeout(timer)
        } else {
            // Delay shimmer start by 250ms to show header first
            const timer = setTimeout(() => {
                setShowShimmer(true)
            }, 250)
            return () => clearTimeout(timer)
        }
    }, [isFetchingMoviesDone])
    
    // Use all movies since search is now handled by dropdown in navbar
    const filteredMovies = movies || []
    
    const MovieCard = ({ movie, index, isCompact = false }) => {
        const [isFavorited, setIsFavorited] = useState(false)

        // Check favorite status when component mounts or movie/auth changes
        useEffect(() => {
            const checkFavoriteStatus = async () => {
                if (!auth?.token || !movie?._id) return

                try {
                    const response = await axios.get(`/api/favorite/check/movie/${movie._id}`, {
                        headers: {
                            Authorization: `Bearer ${auth.token}`
                        }
                    })
                    setIsFavorited(response.data.data.isFavorited)
                } catch (error) {
                    // Silently handle error
                }
            }

            checkFavoriteStatus()
        }, [auth?.token, movie?._id])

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
                    await axios.delete(`/api/favorite/movie/${movie._id}`, {
                        headers: {
                            Authorization: `Bearer ${auth.token}`
                        }
                    })
                    setIsFavorited(false)
                } else {
                    // Add to favorites
                    await axios.post('/api/favorite', {
                        itemType: 'movie',
                        itemId: movie._id
                    }, {
                        headers: {
                            Authorization: `Bearer ${auth.token}`
                        }
                    })
                    setIsFavorited(true)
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

        const handleClick = () => {
            if (cinemaId) {
                navigate(`/cinema/${cinemaId}/movie/${movie._id}`)
            } else {
                navigate(`/movie/${movie._id}`)
            }
        }

        return (
            <div
                className={`group relative cursor-pointer transition-all duration-300 ease-out ${isCompact ? 'min-w-0' : 'min-w-0 hover:scale-105'}`}
                onClick={handleClick}
            >
                {/* Movie Poster Container */}
                <div className={`relative overflow-hidden aspect-[2/3] ${isCompact ? 'rounded-md shadow-md' : 'rounded-lg shadow-lg group-hover:shadow-xl transition-all duration-300'}`}>
                    <img
                        src={movie.img}
                        alt={movie.name}
                        className="w-full h-full object-cover object-center group-hover:brightness-110 transition-all duration-300"
                        onError={(e) => {
                            e.target.src = '/api/placeholder/300/400'
                        }}
                    />

                    {/* Favorites Button Overlay */}
                    <div className="absolute top-2 right-2">
                        <button
                            onClick={handleFavoriteClick}
                            className="p-1.5 bg-black/30 backdrop-blur-sm text-white rounded-md hover:bg-black/50 transition-colors duration-300"
                        >
                            {isFavorited ? (
                                <HeartSolid className="w-4 h-4 text-red-500" />
                            ) : (
                                <HeartIcon className="w-4 h-4" />
                            )}
                        </button>
                    </div>
                </div>

                {/* Movie Content - Different layout for compact vs regular */}
                <div className={isCompact ? 'mt-1.5 px-0 min-w-0' : 'mt-3 px-1'}>
                    {/* Movie Title */}
                    <h3 className={`font-bold text-gray-900 dark:text-white leading-tight overflow-hidden ${
                        isCompact 
                            ? 'text-xs mb-0.5' 
                            : 'text-sm mb-1 sm:text-base lg:text-sm'
                    }`} style={{
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical'
                    }}>
                        {movie.name}
                    </h3>

                    {/* Movie Details - Full layout for regular, minimal for compact */}
                    {isCompact ? (
                        /* Compact layout details */
                        <div className="space-y-0.5 min-w-0">
                            {/* Rating for compact layout */}
                            {(movie.ageRating || movie.rating) && movie.length && (
                                <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400 font-medium">
                                    <span className="text-xs">{movie.ageRating || movie.rating || 'PG'}</span>
                                    <span>|</span>
                                    <span className="text-xs">{movie.length} min</span>
                                </div>
                            )}
                            
                            {/* Genre for compact layout with proper truncation */}
                            {movie.genre && movie.genre.length > 0 && (
                                <div className="min-w-0 w-full">
                                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium truncate w-full">
                                        {movie.genre.join(', ')}
                                    </p>
                                </div>
                            )}
                        </div>
                    ) : (
                        /* Regular layout details */
                        <>
                            <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mb-1 font-semibold sm:gap-3">
                                {(movie.ageRating || movie.rating) && movie.length && (
                                    <div className="flex items-center gap-1 sm:gap-2">
                                        <span className="text-xs">{movie.ageRating || movie.rating || 'PG'}</span>
                                        <span>|</span>
                                        <span className="text-xs">{movie.length} min</span>
                                    </div>
                                )}
                                {((movie.ageRating || movie.rating) && !movie.length) && (
                                    <div className="flex items-center">
                                        <span className="text-xs">{movie.ageRating || movie.rating || 'PG'}</span>
                                    </div>
                                )}
                                {(!movie.ageRating && !movie.rating && movie.length) && (
                                    <div className="flex items-center">
                                        <span className="text-xs">{movie.length} min</span>
                                    </div>
                                )}
                            </div>

                            {/* Movie Genre for regular layout - Now shows all genres with truncation */}
                            {movie.genre && movie.genre.length > 0 && (
                                <div>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium truncate">
                                        {movie.genre.join(', ')}
                                    </p>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        )
    }
    
    return (
        <div className="mt-6">
            {/* Header Section - No padding for compact layout */}
            <div className={`text-center ${isVerySmallScreen ? 'mb-4' : 'mb-6 sm:mb-8'}`}>
                <h2 className={`font-bold text-gray-900 dark:text-white ${isVerySmallScreen ? 'text-xl' : 'text-2xl sm:text-3xl lg:text-4xl'}`}>
                    Now Showing
                </h2>
                <p className={`text-gray-600 dark:text-gray-400 max-w-2xl mx-auto ${isVerySmallScreen ? 'text-sm' : 'text-base sm:text-lg px-4'}`}>
                    Discover the latest movies playing in cinemas near you
                </p>
            </div>
            
            {/* Movies Grid - No outer padding for compact layout */}
            {showShimmer ? (
                <ShimmerLoading variant="movies" count={5} />
            ) : filteredMovies.length ? (
                <>
                    {isVerySmallScreen ? (
                        /* Ultra-small screen layout with truncation fix */
                        <div 
                            className="grid gap-4"
                            style={{
                                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', // Fixed truncation issue
                                gridAutoRows: 'min-content'
                            }}
                        >
                            {filteredMovies.map((movie, index) => (
                                <div key={`compact-${movie._id || index}`} className="min-w-0">
                                    <MovieCard movie={movie} index={index} isCompact={true} auth={auth} />
                                </div>
                            ))}
                        </div>
                    ) : (
                        /* Regular responsive layout */
                        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5 lg:gap-6">
                            {filteredMovies.map((movie, index) => (
                                <MovieCard key={movie._id || index} movie={movie} index={index} isCompact={false} auth={auth} />
                            ))}
                        </div>
                    )}
                </>
            ) : (
                /* Empty State - No outer padding for compact layout */
                <div className={`text-center ${isVerySmallScreen ? 'py-8' : 'py-12 sm:py-16'}`}>
                    <div className={`mx-auto mb-6 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center ${
                        isVerySmallScreen ? 'h-16 w-16 mb-4' : 'h-20 w-20 sm:h-24 sm:w-24'
                    }`}>
                        <PlayIcon className={isVerySmallScreen ? 'h-8 w-8 text-gray-600 dark:text-gray-400' : 'h-10 w-10 sm:h-12 sm:w-12 text-gray-600 dark:text-gray-400'} />
                    </div>
                    <h3 className={`font-bold text-gray-900 dark:text-white mb-2 ${
                        isVerySmallScreen ? 'text-lg' : 'text-xl sm:text-2xl'
                    }`}>No Movies Available</h3>
                    <p className={`text-gray-600 dark:text-gray-400 max-w-md mx-auto ${
                        isVerySmallScreen ? 'text-sm' : 'px-4'
                    }`}>
                        There are currently no movies showing. Check back later for upcoming releases.
                    </p>
                </div>
            )}
        </div>
    )
}

export default NowShowing
