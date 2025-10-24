import { 
	CalendarDaysIcon, 
	ClockIcon, 
	HeartIcon, 
	PlayIcon,
	ChevronLeftIcon,
	TicketIcon
} from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolid, StarIcon as StarSolid } from '@heroicons/react/24/solid'
import axios from 'axios'
import { useContext, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import Navbar from '../components/Navbar'
import ShimmerLoading from '../components/ShimmerLoading'
import { AuthContext } from '../context/AuthContext'

const MovieDetails = () => {
	const { auth, api } = useContext(AuthContext)
	const { movieId } = useParams()
	const navigate = useNavigate()
	const [movies, setMovies] = useState([])
	const [selectedMovieIndex, setSelectedMovieIndex] = useState(null)
	const [isFetchingMoviesDone, setIsFetchingMoviesDone] = useState(false)
	const [isLiked, setIsLiked] = useState(false)
	const [showTrailer, setShowTrailer] = useState(false)
	const [hasShowtimes, setHasShowtimes] = useState(false)
	const [showShimmer, setShowShimmer] = useState(true)

	// Check if movie is favorited
	const checkFavoriteStatus = async () => {
		if (!auth.token || !movieId) return
		
		try {
			const response = await api.get(`/api/favorite/check/movie/${movieId}`)
			setIsLiked(response.data.data.isFavorited)
		} catch (error) {
			// Error checking favorite status
		}
	}

	// Toggle favorite status
	const toggleFavorite = async () => {
		if (!auth.token) {
			toast.error('Please login to add favorites', {
				position: 'top-center',
				autoClose: 2000
			})
			return
		}

		try {
			if (isLiked) {
				// Remove from favorites
				await api.delete(`/api/favorite/movie/${movieId}`)
				setIsLiked(false)
				toast.success('Removed from favorites', {
					position: 'top-center',
					autoClose: 2000
				})
			} else {
				// Add to favorites
				await api.post('/api/favorite', {
					itemType: 'movie',
					itemId: movieId
				})
				setIsLiked(true)
				toast.success('Added to favorites', {
					position: 'top-center',
					autoClose: 2000
				})
			}
		} catch (error) {
			console.error('Error toggling favorite:', error)
			toast.error('Failed to update favorites', {
				position: 'top-center',
				autoClose: 2000
			})
		}
	}

	// Helper function to format duration
	const formatDuration = (minutes) => {
		const hrs = Math.floor(minutes / 60)
		const mins = minutes % 60
		return `${hrs}h ${mins}m`
	}

	// Helper function to format release date
	const formatReleaseDate = (dateString) => {
		if (!dateString) return new Date().getFullYear()
		const date = new Date(dateString)
		return date.toLocaleDateString('en-US', { 
			year: 'numeric', 
			month: 'long', 
			day: 'numeric' 
		})
	}

	// Helper function to get YouTube video ID from URL
	const getYouTubeVideoId = (url) => {
		if (!url) return null
		const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/)
		return match ? match[1] : null
	}

	// Function to check if movie has showtimes
	const checkMovieShowtimes = async () => {
		try {
			const response = await axios.get('/api/showtime')
			const showtimes = response.data.data
			const currentTime = new Date()
			
			// Check if any showtime belongs to this movie AND is in the future
			const movieShowtimes = showtimes.filter(showtime => 
				showtime.movie && 
				showtime.movie._id === movieId &&
				new Date(showtime.showtime) > currentTime
			)
			setHasShowtimes(movieShowtimes.length > 0)
		} catch (error) {
			// No showtimes found for this movie
			setHasShowtimes(false)
		}
	}

	const fetchMovies = async () => {
		try {
			setIsFetchingMoviesDone(false)
			
			// First try to get the specific movie by ID
			try {
				const movieResponse = await axios.get(`/api/movie/${movieId}`)
				const specificMovie = movieResponse.data.data
				
				// Set this single movie as the movies array
				setMovies([specificMovie])
				setSelectedMovieIndex(0)
				sessionStorage.setItem('selectedMovieIndex', 0)
			return
		} catch (movieError) {
			// Movie not found by ID, trying showing movies...
		}			// Fallback: get movies from showing endpoint
			let response
			if (auth.role === 'admin') {
				response = await axios.get('/api/movie/unreleased/showing', {
					headers: {
						Authorization: `Bearer ${auth.token}`
					}
				})
			} else {
				response = await axios.get('/api/movie/showing')
			}
			
			const moviesData = response.data.data
			setMovies(moviesData)
			
			// Find the movie index by ID
			const movieIndex = moviesData.findIndex(movie => movie._id === movieId)
			if (movieIndex !== -1) {
				setSelectedMovieIndex(movieIndex)
				sessionStorage.setItem('selectedMovieIndex', movieIndex)
			}
		} catch (error) {
			console.error(error)
		} finally {
			// Ensure minimum loading time of 750ms for better UX
			setTimeout(() => {
				setIsFetchingMoviesDone(true)
				setShowShimmer(false)
			}, 750)
		}
	}

	useEffect(() => {
		// Scroll to top when component mounts
		window.scrollTo(0, 0)
		
		// Show shimmer loading
		setShowShimmer(true)
		
		fetchMovies()
		checkMovieShowtimes()
		checkFavoriteStatus()
	}, [movieId])

	const selectedMovie = movies[selectedMovieIndex]

	const props = {
		movies,
		selectedMovieIndex,
		setSelectedMovieIndex,
		auth,
		isFetchingMoviesDone
	}

	if (showShimmer) {
		return (
			<div className="min-h-screen bg-white dark:bg-gray-900 text-gray-900 dark:text-white">
				<Navbar />
				
				{/* Header with Back Button */}
				<div className="mx-auto max-w-7xl px-6 py-4">
					{/* Back Button */}
					<button
						onClick={() => navigate(-1)}
						className="mb-4 flex items-center gap-2 text-gray-600 dark:text-gray-300 md:hover:text-cyan-600 dark:md:hover:text-cyan-400 transition-colors duration-300"
					>
						<ChevronLeftIcon className="h-5 w-5" />
						<span className="text-sm font-medium">Back</span>
					</button>
				</div>
				
				<ShimmerLoading variant="movie-details" />
			</div>
		)
	}

	return (
		<div className="min-h-screen bg-white dark:bg-gray-900 text-gray-900 dark:text-white">
			<Navbar />
			
			{selectedMovie && (
				<>
					{/* Header */}
					<div className="mx-auto max-w-7xl px-6 py-4">
						{/* Back Button */}
						<button
							onClick={() => navigate(-1)}
							className="mb-4 flex items-center gap-2 text-gray-600 dark:text-gray-300 md:hover:text-cyan-600 dark:md:hover:text-cyan-400 transition-colors duration-300"
						>
							<ChevronLeftIcon className="h-5 w-5" />
							<span className="text-sm font-medium">Back</span>
						</button>
					</div>

					{/* Main Content */}
					<div className="mx-auto max-w-7xl px-6 pb-20">
						<div className="flex flex-col lg:flex-row gap-8 items-start">
							{/* Movie Poster */}
							<div className="flex-shrink-0">
								<div className="relative group">
									<img
										src={selectedMovie.img}
										alt={selectedMovie.name}
										className="w-64 h-96 object-cover rounded-2xl shadow-2xl"
									/>
									{getYouTubeVideoId(selectedMovie.trailerUrl) && (
										<button 
											onClick={() => setShowTrailer(true)}
											className="absolute inset-0 flex items-center justify-center opacity-0 md:group-hover:opacity-100 md:bg-black/50 transition-opacity duration-300 rounded-2xl"
										>
											<div className="bg-white rounded-full p-4">
												<PlayIcon className="h-8 w-8 text-black ml-1" />
											</div>
										</button>
									)}
								</div>
							</div>

							{/* Movie Info */}
							<div className="flex-1">
								<div className="mb-6">
									<h1 className="text-4xl lg:text-5xl font-bold mb-4 leading-tight">
										{selectedMovie.name}
									</h1>
									
									{/* Age Rating */}
									{selectedMovie.ageRating && (
										<div className="mb-4">
											<span className="inline-flex items-center px-3 py-1 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-200 text-sm font-semibold rounded-lg border border-gray-200 dark:border-gray-600">
												{selectedMovie.ageRating}
											</span>
										</div>
									)}
									
									{/* Meta Info */}
									<div className="flex flex-wrap items-center gap-6 mb-6">
										<div className="flex items-center gap-1">
											<ClockIcon className="h-5 w-5 text-gray-500 dark:text-gray-400" />
											<span>{formatDuration(selectedMovie.length)}</span>
										</div>
										<div className="flex items-center gap-1">
											<CalendarDaysIcon className="h-5 w-5 text-gray-500 dark:text-gray-400" />
											<span>{formatReleaseDate(selectedMovie.releaseDate)}</span>
										</div>
									</div>

									{/* Genre Tags */}
									<div className="flex flex-wrap gap-2 mb-6">
										{(selectedMovie.genre || ['Drama']).map((genre) => (
											<span key={genre} className="px-3 py-1 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-200 text-sm font-medium rounded-lg border border-gray-200 dark:border-gray-600">
												{genre}
											</span>
										))}
									</div>

									{/* Description */}
									<p className="text-lg text-gray-700 dark:text-gray-300 leading-relaxed mb-8 max-w-2xl">
										{selectedMovie.description || 'Experience this amazing blockbuster with stunning visuals, captivating storyline, and world-class cinematography that will keep you on the edge of your seat.'}
									</p>

									{/* Action Buttons */}
									<div className="flex flex-wrap gap-4">
										{hasShowtimes && (
											<button 
												onClick={() => navigate(`/movie/${movieId}/book`)}
												className="flex items-center gap-3 bg-cyan-600 hover:bg-cyan-700 text-white px-8 py-4 rounded-xl font-semibold text-lg transition-colors shadow-lg md:flex-initial flex-1 whitespace-nowrap"
											>
												<TicketIcon className="h-6 w-6" />
												Book Tickets
											</button>
										)}
										{getYouTubeVideoId(selectedMovie.trailerUrl) && (
											<button 
												onClick={() => setShowTrailer(true)}
												className="flex items-center gap-3 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white px-8 py-4 rounded-xl font-semibold text-lg transition-colors md:flex-initial flex-1 whitespace-nowrap"
											>
												<PlayIcon className="h-6 w-6" />
												Watch Trailer
											</button>
										)}
										<button 
											onClick={toggleFavorite}
											className="flex items-center justify-center px-6 py-4 bg-gray-200 md:hover:bg-gray-300 dark:bg-gray-700 dark:md:hover:bg-gray-600 border border-gray-300 dark:border-gray-600 rounded-xl transition-colors flex-shrink-0"
										>
											{isLiked ? (
												<HeartSolid className="h-6 w-6 text-red-500" />
											) : (
												<HeartIcon className="h-6 w-6 text-gray-900 dark:text-white" />
											)}
										</button>
									</div>
								</div>
							</div>
						</div>

						{/* Cast and Crew */}
						{(selectedMovie.director || selectedMovie.writer || (selectedMovie.stars && selectedMovie.stars.length > 0)) && (
							<div className="mt-5 mb-8">
								<h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Cast & Crew</h3>
								<div className="grid grid-cols-1 gap-6">
									{(selectedMovie.director && selectedMovie.director.length > 0) && (
										<div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
											<div className="flex items-baseline gap-2">
												<span className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider flex-shrink-0">{selectedMovie.director.length === 1 ? 'Director:' : 'Directors:'}</span>
												<span className="text-gray-900 dark:text-white font-medium">{Array.isArray(selectedMovie.director) ? selectedMovie.director.join(', ') : selectedMovie.director}</span>
											</div>
										</div>
									)}
									{(selectedMovie.writer && selectedMovie.writer.length > 0) && (
										<div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
											<div className="flex items-baseline gap-2">
												<span className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider flex-shrink-0">{selectedMovie.writer.length === 1 ? 'Writer:' : 'Writers:'}</span>
												<span className="text-gray-900 dark:text-white font-medium">{Array.isArray(selectedMovie.writer) ? selectedMovie.writer.join(', ') : selectedMovie.writer}</span>
											</div>
										</div>
									)}
									{selectedMovie.stars && selectedMovie.stars.length > 0 && (
										<div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
											<div className="flex items-baseline gap-2">
												<span className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider flex-shrink-0">Stars:</span>
												<span className="text-gray-900 dark:text-white font-medium">{selectedMovie.stars.join(', ')}</span>
											</div>
										</div>
									)}
								</div>
							</div>
						)}

						{/* Divider */}
						<div className="border-t border-gray-300 dark:border-gray-600 my-8"></div>

						{/* Movie Stats */}
						<div className="mt-12">
							<div className="grid grid-cols-1 md:grid-cols-3 gap-8">
								<div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 text-center">
									<div className="text-2xl font-bold text-gray-900 dark:text-white">{selectedMovie.ageRating || 'PG-13'}</div>
									<div className="text-gray-600 dark:text-gray-400">Age Rating</div>
								</div>
								<div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 text-center">
									<div className="text-2xl font-bold text-gray-900 dark:text-white">{formatDuration(selectedMovie.length)}</div>
									<div className="text-gray-600 dark:text-gray-400">Duration</div>
								</div>
								<div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 text-center">
									<div className="text-2xl font-bold text-gray-900 dark:text-white">{selectedMovie.releaseDate ? new Date(selectedMovie.releaseDate).getFullYear() : new Date().getFullYear()}</div>
									<div className="text-gray-600 dark:text-gray-400">Release Year</div>
								</div>
							</div>
						</div>
					</div>

					{/* Trailer Modal */}
					{showTrailer && (
						<div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
							<div className="relative max-w-4xl w-full">
								<button 
									onClick={() => setShowTrailer(false)}
									className="absolute -top-12 right-0 text-white hover:text-gray-300 text-xl"
								>
									✕
								</button>
								<div className="bg-black rounded-xl overflow-hidden">
									<div className="aspect-video bg-gray-900 flex items-center justify-center">
										{getYouTubeVideoId(selectedMovie.trailerUrl) ? (
											<iframe
												src={`https://www.youtube.com/embed/${getYouTubeVideoId(selectedMovie.trailerUrl)}?autoplay=1`}
												title="Movie Trailer"
												className="w-full h-full"
												frameBorder="0"
												allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
												allowFullScreen
											></iframe>
										) : (
											<div className="text-center text-white">
												<PlayIcon className="h-16 w-16 mx-auto mb-4 opacity-50" />
												<p className="text-lg">Trailer not available</p>
												<p className="text-sm text-gray-400">No trailer URL provided</p>
											</div>
										)}
									</div>
								</div>
							</div>
						</div>
					)}
				</>
			)}
		</div>
	)
}

export default MovieDetails