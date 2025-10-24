import { TrashIcon, HeartIcon } from '@heroicons/react/24/solid'
import { HeartIcon as HeartOutline } from '@heroicons/react/24/outline'
import { useNavigate } from 'react-router-dom'
import { useState, useEffect, useContext } from 'react'
import ShimmerLoading from './ShimmerLoading'
import { toast } from 'react-toastify'
import { AuthContext } from '../context/AuthContext'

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

const MovieLists = ({ movies, search, handleDelete, canManage = false, isLoading = false, auth }) => {
	const navigate = useNavigate()
	const [hoveredMovie, setHoveredMovie] = useState(null)
	const screenWidth = useScreenWidth()
	const isVerySmallScreen = screenWidth < 450
	const { api } = useContext(AuthContext)
	const moviesList = movies?.filter((movie) => movie.name.toLowerCase().includes(search?.toLowerCase() || ''))

	const handleMovieClick = (movie) => {
		navigate(`/movie/${movie._id}`)
	}

	const formatDuration = (minutes) => {
		if (!minutes) return 'N/A'
		const hrs = Math.floor(minutes / 60)
		const mins = minutes % 60
		return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`
	}

	const formatReleaseYear = (dateString) => {
		if (!dateString) return 'TBA'
		return new Date(dateString).getFullYear()
	}

	const MovieCard = ({ movie, index, isCompact = false }) => {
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

		return (
			<div
				className={`group relative cursor-pointer transform transition-all duration-300 ${
					isCompact 
						? 'min-w-0' // No hover effects for compact
						: 'min-w-0 hover:scale-105' // Hover effects for regular
				}`}
				onClick={() => handleMovieClick(movie)}
			>
				{/* Movie Poster Container */}
				<div className={`relative overflow-hidden transition-all duration-300 aspect-[2/3] ${
					isCompact 
						? 'rounded-md shadow-md' // No hover shadow for compact
						: 'rounded-lg shadow-lg hover:shadow-xl' // Hover shadow for regular
				}`}>
					<img
						src={movie.img}
						alt={movie.name}
						className="w-full h-full object-cover object-center transition-all duration-300"
						onError={(e) => {
							e.target.src = '/api/placeholder/300/400'
						}}
					/>

					{/* Age Rating Badge */}
					{movie.ageRating && (
						<div className="absolute top-2 left-2">
							<span className="px-1.5 py-0.5 bg-orange-500/90 backdrop-blur-sm text-white text-xs font-bold rounded-md">
								{movie.ageRating}
							</span>
						</div>
					)}

					{/* Admin Delete Button */}
					{canManage && (
						<div className="absolute top-2 right-2">
							<button
								className="p-1.5 bg-red-600/90 backdrop-blur-sm text-white rounded-md hover:bg-red-500 transition-colors duration-300"
								onClick={(e) => {
									e.stopPropagation()
									handleDelete(movie)
								}}
							>
								<TrashIcon className="w-4 h-4" />
							</button>
						</div>
					)}

					{/* Favorites Button */}
					<div className={`absolute ${canManage ? 'top-2 right-12' : 'top-2 right-2'}`}>
						<button
							className="p-1.5 bg-black/30 backdrop-blur-sm text-white rounded-md hover:bg-black/50 transition-colors duration-300"
							onClick={handleFavoriteClick}
						>
							{isFavorited ? (
								<HeartIcon className="w-4 h-4 text-red-500" />
							) : (
								<HeartOutline className="w-4 h-4" />
							)}
						</button>
					</div>
				</div>

				{/* Movie Content - Different layout for compact vs regular */}
				<div className={isCompact ? 'mt-1.5 px-0 min-w-0' : 'mt-3 px-1'}>
					{/* Movie Title */}
					<h3 className={`font-bold text-gray-900 dark:text-white leading-tight transition-colors duration-300 overflow-hidden ${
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
								{movie.length && (
									<div className="flex items-center gap-1 sm:gap-2">
										<span className="text-xs">{movie.length} min</span>
									</div>
								)}
								{movie.releaseDate && (
									<div className="flex items-center gap-1 sm:gap-2">
										<span>|</span>
										<span className="text-xs">{formatReleaseYear(movie.releaseDate)}</span>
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

	if (isLoading) {
		return <ShimmerLoading variant="movies" count={12} canManage={canManage} />
	}

	return !!moviesList.length ? (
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
					{moviesList.map((movie, index) => (
						<div key={`compact-${movie._id || index}`} className="min-w-0">
							<MovieCard movie={movie} index={index} isCompact={true} auth={auth} />
						</div>
					))}
				</div>
			) : (
				/* Regular responsive layout */
				<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5 lg:gap-6">
					{moviesList.map((movie, index) => (
						<MovieCard key={movie._id || index} movie={movie} index={index} isCompact={false} auth={auth} />
					))}
				</div>
			)}
		</>
	) : (
		<div className="flex flex-col items-center justify-center py-20 text-center">
			<div className="w-24 h-24 bg-gray-100 dark:bg-gray-800/50 rounded-full flex items-center justify-center mb-6">
				<svg className="w-12 h-12 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
				</svg>
			</div>
			<h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No Movies Found</h3>
			<p className="text-gray-600 dark:text-gray-400 max-w-md">
				{search ? 
					`No movies match "${search}". Try adjusting your search terms.` : 
					'No movies available at the moment. Check back later for updates.'
				}
			</p>
		</div>
	)
}

export default MovieLists
