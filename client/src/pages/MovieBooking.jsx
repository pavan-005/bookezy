import axios from 'axios'
import { useContext, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronLeftIcon } from '@heroicons/react/24/outline'
import 'react-toastify/dist/ReactToastify.css'
import Navbar from '../components/Navbar'
import CinemaListsByMovie from '../components/CinemaListsByMovie'
import { AuthContext } from '../context/AuthContext'

const MovieBooking = () => {
	const { auth } = useContext(AuthContext)
	const { movieId } = useParams()
	const navigate = useNavigate()
	const [movies, setMovies] = useState([])
	const [selectedMovieIndex, setSelectedMovieIndex] = useState(null)
	const [isFetchingMoviesDone, setIsFetchingMoviesDone] = useState(false)

	const fetchMovies = async () => {
		try {
			setIsFetchingMoviesDone(false)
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
			setIsFetchingMoviesDone(true)
		}
	}

	useEffect(() => {
		// Scroll to top when component mounts
		window.scrollTo(0, 0)
		
		// Clear any cinema-specific filters or cached data
		// These might be causing the issue with showing only specific cinema data
		sessionStorage.removeItem('selectedCinemaId')
		sessionStorage.removeItem('cinemaSpecificData')
		sessionStorage.removeItem('filteredCinemas')
		
		// Clear any other cinema-related session storage that might persist
		const keysToRemove = []
		for (let i = 0; i < sessionStorage.length; i++) {
			const key = sessionStorage.key(i)
			if (key && (key.includes('cinema') || key.includes('Cinema'))) {
				keysToRemove.push(key)
			}
		}
		keysToRemove.forEach(key => sessionStorage.removeItem(key))
		
		fetchMovies()
	}, [movieId])

	useEffect(() => {
		// Additional cleanup when component unmounts
		return () => {
			// Clear cinema-specific state when leaving this page
			sessionStorage.removeItem('selectedCinemaId')
			sessionStorage.removeItem('cinemaSpecificData')
			sessionStorage.removeItem('filteredCinemas')
		}
	}, [])

	const selectedMovie = movies[selectedMovieIndex]

	const props = {
		movies,
		selectedMovieIndex,
		setSelectedMovieIndex,
		auth,
		isFetchingMoviesDone,
		// Add this flag to indicate this is NOT a cinema-specific page
		isCinemaSpecific: false,
		// Force reset any cinema filtering
		forceShowAllCinemas: true
	}

	if (!selectedMovie && isFetchingMoviesDone) {
		return (
			<div className="min-h-screen bg-white dark:bg-gray-900 text-gray-900 dark:text-white">
				<Navbar />
				<div className="flex-1 flex items-center justify-center">
					<div className="text-center rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 p-10">
						<h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Movie not found</h2>
						<button 
							onClick={() => navigate('/')}
							className="text-cyan-600 dark:text-cyan-400 hover:text-cyan-500 dark:hover:text-cyan-300 transition-colors"
						>
							← Back to Home
						</button>
					</div>
				</div>
			</div>
		)
	}

	return (
		<div className="min-h-screen bg-white dark:bg-gray-900 text-gray-900 dark:text-white">
			<Navbar />
			
			{selectedMovie && (
				<div className="w-full">
					{/* Header with Back Button */}
					<div className="mx-auto max-w-7xl px-6 py-4">
						<button
							onClick={() => navigate(-1)}
							className="mb-4 flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors duration-300"
						>
							<ChevronLeftIcon className="h-5 w-5" />
							<span className="text-sm font-medium">Back</span>
						</button>
					</div>

					{/* Main Content */}
					<div className="mx-auto max-w-7xl px-6 pb-20">
						<CinemaListsByMovie {...props} />
					</div>
				</div>
			)}
		</div>
	)
}

export default MovieBooking
