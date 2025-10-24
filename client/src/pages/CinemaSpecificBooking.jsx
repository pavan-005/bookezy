import axios from 'axios'
import { useContext, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import 'react-toastify/dist/ReactToastify.css'
import Navbar from '../components/Navbar'
import CinemaListsByMovie from '../components/CinemaListsByMovie'
import { AuthContext } from '../context/AuthContext'

const CinemaSpecificBooking = () => {
	const { auth } = useContext(AuthContext)
	const { movieId, cinemaId } = useParams()
	const navigate = useNavigate()
	const [movies, setMovies] = useState([])
	const [selectedMovieIndex, setSelectedMovieIndex] = useState(null)
	const [isFetchingMoviesDone, setIsFetchingMoviesDone] = useState(false)
	const [cinema, setCinema] = useState(null)
	const [isFetchingCinema, setIsFetchingCinema] = useState(false)
	const [error, setError] = useState(null)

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
			setError(`Failed to fetch movies: ${error.response?.data?.message || error.message}`)
		} finally {
			setIsFetchingMoviesDone(true)
		}
	}

	const fetchCinema = async () => {
		try {
			setIsFetchingCinema(true)
			setError(null)
			
			const endpoint = `/api/cinema/${cinemaId}`
			let response

			if (auth.role === 'admin') {
				response = await axios.get(endpoint, {
					headers: {
						Authorization: `Bearer ${auth.token}`
					}
				})
			} else {
				response = await axios.get(endpoint)
			}
			
			setCinema(response.data.data)
			sessionStorage.setItem('selectedCinemaId', cinemaId)
		} catch (error) {
			const errorMessage = error.response?.data?.message || error.message
			const statusCode = error.response?.status
			
			if (statusCode === 404) {
				setError(`Cinema not found. Please check if cinema ID "${cinemaId}" is correct.`)
			} else {
				setError(`Failed to fetch cinema: ${errorMessage}`)
			}
		} finally {
			setIsFetchingCinema(false)
		}
	}


	useEffect(() => {
		// Scroll to top when component mounts
		window.scrollTo(0, 0)
		
		// Set cinema-specific context in session storage
		sessionStorage.setItem('isCinemaSpecific', 'true')
		sessionStorage.setItem('selectedCinemaId', cinemaId)
		
		fetchMovies()
		
		fetchCinema()
		
		// Cleanup function
		return () => {
			sessionStorage.removeItem('isCinemaSpecific')
			sessionStorage.removeItem('selectedCinemaId')
		}
	}, [movieId, cinemaId])

	const selectedMovie = movies[selectedMovieIndex]

	const props = {
		movies,
		selectedMovieIndex,
		setSelectedMovieIndex,
		auth,
		isFetchingMoviesDone,
		isCinemaSpecific: true,
		forceShowAllCinemas: false,
		specificCinemaId: cinemaId
	}

	// Loading state
	if (isFetchingCinema || !isFetchingMoviesDone) {
		return (
			<div className="min-h-screen bg-white dark:bg-gray-900">
				<Navbar />
				<div className="flex items-center justify-center h-96">
					<div className="text-center">
						<div className="animate-spin rounded-full h-32 w-32 border-b-2 border-cyan-400 mx-auto mb-4"></div>
						<p className="text-slate-600 dark:text-slate-300">Loading cinema information...</p>
					</div>
				</div>
			</div>
		)
	}

	// Error state
	if (error) {
		return (
			<div className="min-h-screen bg-white dark:bg-gray-900">
				<Navbar />
				<div className="flex items-center justify-center h-96">
					<div className="text-center max-w-md mx-auto">
						<div className="bg-red-50 dark:bg-red-900/50 border border-red-200 dark:border-red-500/30 backdrop-blur-xl text-red-700 dark:text-red-300 px-4 py-3 rounded mb-4">
							<h2 className="text-xl font-bold mb-2 text-red-800 dark:text-red-200">Error Loading Cinema</h2>
							<p>{error}</p>
						</div>
						<div className="space-x-4">
							<button 
								onClick={() => {
									setError(null)
									fetchCinema().catch(() => fetchCinemaFromList())
								}}
								className="bg-gradient-to-r from-cyan-500 to-blue-500 text-white px-4 py-2 rounded transition-colors duration-200"
							>
								Retry
							</button>
							<button 
								onClick={() => navigate('/')}
								className="text-cyan-400 hover:text-cyan-300 px-4 py-2 transition-colors duration-200"
							>
								← Back to Home
							</button>
						</div>
						<div className="mt-4 text-sm text-slate-400">
							<p>Cinema ID: {cinemaId}</p>
							<p>Movie ID: {movieId}</p>
						</div>
					</div>
				</div>
			</div>
		)
	}

	// Not found state
	if ((!selectedMovie && isFetchingMoviesDone) || (!cinema && !isFetchingCinema)) {
		return (
			<div className="min-h-screen bg-white dark:bg-gray-900">
				<Navbar />
				<div className="flex items-center justify-center h-96">
					<div className="text-center">
						<h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
							{!selectedMovie ? 'Movie not found' : 'Cinema not found'}
						</h2>
						<p className="text-slate-600 dark:text-slate-300 mb-4">
							{!selectedMovie ? 
								`Movie with ID "${movieId}" could not be found.` :
								`Cinema with ID "${cinemaId}" could not be found.`
							}
						</p>
						<button 
							onClick={() => navigate('/')}
							className="text-cyan-400 hover:text-cyan-300 transition-colors duration-200"
						>
							← Back to Home
						</button>
					</div>
				</div>
			</div>
		)
	}

	return (
		<div className="min-h-screen bg-white dark:bg-gray-900">
			<Navbar />
			
			{selectedMovie && cinema && (
				<div className="bg-transparent">
					<div className="max-w-7xl mx-auto px-6 py-4 pb-20">
						{/* Back Navigation */}
						<button 
							onClick={() => navigate(`/movie/${movieId}`)}
							className="flex items-center text-slate-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white mb-6 transition-colors"
						>
							<svg className="h-5 w-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
							</svg>
							Back to {selectedMovie.name}
						</button>

						{/* Cinema Info Header */}
						<div className="bg-gradient-to-r from-cyan-600 to-blue-600 rounded-lg p-6 mb-8 text-white">
							<div className="flex items-center space-x-4">
								<div className="bg-white bg-opacity-20 rounded-full p-3">
									<svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
									</svg>
								</div>
								<div>
									<h1 className="text-2xl font-bold">{cinema.name}</h1>
									<div className="flex items-center gap-x-2">
										<p className="text-cyan-100">
											Showing: {selectedMovie.name}
										</p>
										<button onClick={() => navigate(`/movie/${movieId}`)} className='text-xs font-semibold text-white bg-cyan-500/50 hover:bg-cyan-400/60 rounded-full px-2 py-0.5 transition-colors duration-200'>
											More details
										</button>
									</div>
									{cinema.address && (
										<p className="text-cyan-200 text-sm mt-1">{cinema.address}</p>
									)}
								</div>
							</div>
						</div>

						<CinemaListsByMovie {...props} />
					</div>
				</div>
			)}
		</div>
	)
}

export default CinemaSpecificBooking
