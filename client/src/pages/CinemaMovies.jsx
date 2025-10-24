import axios from 'axios'
import { useContext, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import Select from 'react-tailwindcss-select'
import { toast } from 'react-toastify'
import { HomeModernIcon, HeartIcon } from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolid } from '@heroicons/react/24/solid'
import DateSelector from '../components/DateSelector'
import Navbar from '../components/Navbar'
import ShimmerLoading from '../components/ShimmerLoading'
import ShowtimeGrid from '../components/Showtimes'
import { AuthContext } from '../context/AuthContext'
import { useSearch } from '../context/SearchContext'

const CinemaMovies = () => {
	const { auth, api } = useContext(AuthContext)
	const { searchTerm } = useSearch()
	const { cinemaId } = useParams()
	const navigate = useNavigate()
	const [cinemaName, setCinemaName] = useState('')
	const [movies, setMovies] = useState([])
	const [isFetchingMovies, setIsFetchingMovies] = useState(true)
	const [showShimmer, setShowShimmer] = useState(true)
	const [selectedMovieIndex, setSelectedMovieIndex] = useState(0)
	const [cinemaData, setCinemaData] = useState(null)
	const [showCinemaShimmer, setShowCinemaShimmer] = useState(true)
	const [selectedDate, setSelectedDate] = useState(new Date())
	const [adminSelectedDate, setAdminSelectedDate] = useState(new Date())
	const [movieViewDate, setMovieViewDate] = useState(new Date())
	const [allMovies, setAllMovies] = useState([])
	const [isAddingShowtime, setIsAddingShowtime] = useState(false)
	const [selectedMovie, setSelectedMovie] = useState(null)

	// Custom dropdown state for screen selection
	const [isScreenDropdownOpen, setIsScreenDropdownOpen] = useState(false)
	const [selectedScreen, setSelectedScreen] = useState(null)

	// Modal state for showtime warnings
	const [showModal, setShowModal] = useState(false)
	const [modalMessage, setModalMessage] = useState('')
	const [selectedShowtime, setSelectedShowtime] = useState(null)
	const [selectedGapTime, setSelectedGapTime] = useState(null)

	// State for managing show management interface visibility
	const [showManageShows, setShowManageShows] = useState(false)

	// State for managing screen management interface visibility
	const [showManageScreens, setShowManageScreens] = useState(false)

	// State for tracking expanded screens in manage screens interface
	const [expandedScreens, setExpandedScreens] = useState(new Set())

	// Refs for scrolling
	const adminSectionRef = useRef(null)
	const buttonSectionRef = useRef(null)

	// Favorite state
	const [isLiked, setIsLiked] = useState(false)

	// Additional state for DateSelector functionality (like CinemaListsByMovie)
	const [cinemas, setCinemas] = useState([])
	const [isFetchingCinemasDone, setIsFetchingCinemasDone] = useState(false)
	const [allCinemas, setAllCinemas] = useState([])
	const [isFetchingAllCinemasDone, setIsFetchingAllCinemasDone] = useState(false)

	const {
		register,
		handleSubmit,
		reset,
		watch,
		setValue,
		formState: { errors }
	} = useForm({
		defaultValues: {
			cinema: '',
			movie: '',
			showtime: '',
			repeat: '1',
			releaseNow: false,
			autoIncrease: false,
			autoIncreaseDate: false,
			rounding5: false,
			rounding10: false
		}
	})

	// Check if cinema is favorited
	const checkFavoriteStatus = async () => {
		if (!auth.token || !cinemaId || !cinemaData || cinemaData._id === 'unknown') return
		
		try {
			// Use cinemaData._id as the cinema ID
			const itemId = cinemaData._id
			const response = await api.get(`/api/favorite/check/cinema/${itemId}`)
			setIsLiked(response.data.data.isFavorited)
		} catch (error) {
			// Error checking favorite status - silently handle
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

		if (!cinemaId) {
			toast.error('Invalid cinema ID', {
				position: 'top-center',
				autoClose: 2000
			})
			return
		}

		// Don't allow favoriting if cinemaData is not loaded or is the fallback
		if (!cinemaData || cinemaData._id === 'unknown') {
			toast.error('Please wait for page to load', {
				position: 'top-center',
				autoClose: 2000
			})
			return
		}

		try {
			// Always favorite the cinema using cinemaData._id
			const itemId = cinemaData._id
			const itemType = 'cinema'

			if (isLiked) {
				// Remove from favorites
				await api.delete(`/api/favorite/${itemType}/${itemId}`)
				setIsLiked(false)
				toast.success('Removed from favorites', {
					position: 'top-center',
					autoClose: 2000
				})
			} else {
				// Add to favorites
				await api.post('/api/favorite', {
					itemType,
					itemId
				})
				setIsLiked(true)
				toast.success('Added to favorites', {
					position: 'top-center',
					autoClose: 2000
				})
			}
		} catch (error) {
			console.error('Error toggling favorite:', error)
			console.error('Error response:', error.response?.data)
			toast.error(error.response?.data?.message || 'Failed to update favorites', {
				position: 'top-center',
				autoClose: 2000
			})
		}
	}

	useEffect(() => {
		// Scroll to top when component mounts
		window.scrollTo(0, 0)
		
		// Get cinema name from sessionStorage
		const storedCinemaName = sessionStorage.getItem('selectedCinemaName')
		if (storedCinemaName) {
			setCinemaName(storedCinemaName)
		}
	}, [])

	const fetchMoviesByCinema = async () => {
		try {
			setIsFetchingMovies(true)
			setShowShimmer(true)
			
			let response
			// Use appropriate date based on user role and context
			const currentDate = auth.role === 'admin' ? movieViewDate : selectedDate
			
			// Fetch showtimes for the selected cinema and date with backend filtering
			if (auth.role === 'admin') {
				response = await axios.get(
					`/api/showtime/cinema/unreleased/${
						cinemaId
					}/${currentDate.toISOString()}/${new Date().getTimezoneOffset()}`,
					{
						headers: {
							Authorization: `Bearer ${auth.token}`
						}
					}
				)
			} else {
				response = await axios.get(
					`/api/showtime/cinema/${
						cinemaId
					}/${currentDate.toISOString()}/${new Date().getTimezoneOffset()}`
				)
			}
			
			// Filter showtimes by cinema and selected date (simplified client-side filtering)
			const allCinemaShowtimes = response.data.data.filter(showtime => {
				const isCinemaMatch = showtime.screen.cinema?._id === cinemaId || showtime.screen.cinema === cinemaId || showtime.screen._id === cinemaId
				return isCinemaMatch
			})
			
			const cinemaShowtimes = allCinemaShowtimes.filter(showtime => {
				const showtimeDate = new Date(showtime.showtime)
				const selectedDateObj = new Date(currentDate)
				
				// Create dates at the same time of day (midnight) to avoid time comparison issues
				const showtimeMidnight = new Date(showtimeDate.getFullYear(), showtimeDate.getMonth(), showtimeDate.getDate())
				const selectedMidnight = new Date(selectedDateObj.getFullYear(), selectedDateObj.getMonth(), selectedDateObj.getDate())
				
				// Compare dates by converting both to UTC timestamps at midnight
				const isDateMatch = showtimeMidnight.getTime() === selectedMidnight.getTime()
				
				// Filter out past showtimes - more robust check
				let isFutureShowtime = true
				const now = new Date()
				const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate())
				const isToday = selectedMidnight.getTime() === todayMidnight.getTime()
				
				if (isDateMatch && isToday) {
					// For today's showtimes, only show future ones or ones that started within last 30 minutes
					const thirtyMinutesAgo = new Date(now.getTime() - 30 * 60 * 1000)
					isFutureShowtime = showtimeDate > thirtyMinutesAgo
				} else if (isDateMatch && selectedMidnight.getTime() < todayMidnight.getTime()) {
					// For past dates, don't show any showtimes
					isFutureShowtime = false
				}
				// For future dates, show all showtimes (isFutureShowtime remains true)
				
				return isDateMatch && isFutureShowtime
			})
			
			// Group showtimes by movie
			const moviesWithShowtimes = cinemaShowtimes.reduce((acc, showtime) => {
				const movieId = showtime.movie._id
				if (!acc[movieId]) {
					acc[movieId] = {
						...showtime.movie,
						showtimes: []
					}
				}
				acc[movieId].showtimes.push({
					_id: showtime._id,
					showtime: showtime.showtime,
					seats: showtime.seats,
					isRelease: showtime.isRelease,
					screen: showtime.screen
				})
				return acc
			}, {})
			
			// Convert to array and sort showtimes within each movie
			const moviesArray = Object.values(moviesWithShowtimes).map(movie => ({
				...movie,
				showtimes: movie.showtimes.sort((a, b) => new Date(a.showtime) - new Date(b.showtime))
			}))
			
			setMovies(moviesArray)
		} catch (error) {
			setMovies([])
		} finally {
			// Set isFetchingMovies to false immediately so other components aren't delayed
			setIsFetchingMovies(false)
			
			// Add 500ms delay only for shimmer visibility to experience the animation
			setTimeout(() => {
				setShowShimmer(false)
			}, 500)
		}
	}

	useEffect(() => {
		fetchMoviesByCinema()
	}, [cinemaId, selectedDate, movieViewDate, auth.role])

	// Fetch cinema data for admin show management
	const fetchCinemaData = async () => {
		try {
			let response
			// Try the admin endpoint first
			if (auth.role === 'admin') {
				try {
					response = await axios.get('/api/cinema/unreleased', {
						headers: {
							Authorization: `Bearer ${auth.token}`
						}
					})
				} catch (adminError) {
					// Fallback to regular endpoint
					response = await axios.get('/api/cinema')
				}
			} else {
				response = await axios.get('/api/cinema')
			}
			
			// Find the cinema by cinemaId
			let cinema = response.data.data.find(c => c._id === cinemaId)
			
			if (cinema) {
				// Add delay for shimmer effect without affecting data fetch
				Promise.all([
					Promise.resolve(cinema),
					new Promise(resolve => setTimeout(resolve, 500))
				]).then(([cinemaResult]) => {
					setCinemaData(cinemaResult)
					setShowCinemaShimmer(false)
				})
			} else {
				// Create a basic cinema data structure if not found
				const fallbackCinema = {
					_id: 'unknown',
					name: cinemaName || 'Unknown Cinema',
					number: 'Main Screen',
					showtimes: []
				}
				// Add delay for shimmer effect for fallback cinema too
				Promise.all([
					Promise.resolve(fallbackCinema),
					new Promise(resolve => setTimeout(resolve, 500))
				]).then(([cinemaResult]) => {
					setCinemaData(cinemaResult)
					setShowCinemaShimmer(false)
				})
			}
		} catch (error) {
			// Set a fallback cinema data
			const errorFallback = {
				_id: 'fallback',
				name: cinemaName || 'Cinema',
				number: 'Screen 1',
				showtimes: []
			}
			// Add delay for shimmer effect even for error case
			Promise.all([
				Promise.resolve(errorFallback),
				new Promise(resolve => setTimeout(resolve, 500))
			]).then(([cinemaResult]) => {
				setCinemaData(cinemaResult)
				setShowCinemaShimmer(false)
			})
		}
	}

	// Fetch all movies for admin show management
	const fetchAllMovies = async () => {
		try {
			const response = await axios.get('/api/movie')
			setAllMovies(response.data.data || [])
		} catch (error) {
			setAllMovies([]) // Set empty array on error
		}
	}

	// Fetch cinemas list for DateSelector
	const fetchCinemasList = async () => {
		try {
			setIsFetchingCinemasDone(false)
			let response
			if (auth.role === 'admin') {
				response = await axios.get('/api/cinema/unreleased', {
					headers: {
						Authorization: `Bearer ${auth.token}`
					}
				})
			} else {
				response = await axios.get('/api/cinema')
			}
			
			setCinemas(response.data.data || [])
			setIsFetchingCinemasDone(true)
		} catch (error) {
			setCinemas([])
			setIsFetchingCinemasDone(true)
		}
	}

	// Fetch all cinemas for DateSelector (simplified for cinema-specific page)
	const fetchAllCinemas = async () => {
		try {
			setIsFetchingAllCinemasDone(false)
			// For cinema-specific page, just return current cinema or empty array
			// since DateSelector allCinemas functionality is currently commented out
			setAllCinemas(cinemaData ? [cinemaData] : [])
			setIsFetchingAllCinemasDone(true)
		} catch (error) {
			setAllCinemas([])
			setIsFetchingAllCinemasDone(true)
		}
	}

	useEffect(() => {
		fetchCinemaData()
		if (auth.role === 'admin') {
			fetchAllMovies()
		}
		fetchCinemasList()
		fetchAllCinemas()
	}, [auth.role, cinemaId])

	// Check favorite status when cinemaData is loaded
	useEffect(() => {
		if (cinemaData && auth.token) {
			checkFavoriteStatus()
		}
	}, [cinemaData, auth.token])

	useEffect(() => {
		fetchAllCinemas()
	}, [selectedDate, movieViewDate, auth.role])

	useEffect(() => {
		if (auth.role === 'admin') {
			setValue('autoIncrease', true)
			setValue('rounding5', true)
			setValue('gap', '10')
			setSelectedGapTime({ value: '10', label: '10 minutes' })
		}
	}, [auth.role, setValue])

	const onAddShowtime = async (data) => {
		try {
			setIsAddingShowtime(true)
			if (!data.movie) {
				toast.error('Please select a movie', {
					position: 'top-center',
					autoClose: 2000,
					pauseOnHover: false
				})
				return
			}
			let showtime = new Date(adminSelectedDate)
			const [hours, minutes] = data.showtime.split(':')
			showtime.setHours(hours, minutes, 0)
			
			// Calculate gap in minutes for backend validation
			const gapInMinutes = parseInt(data.gap)
			
			const response = await api.post(
				'/api/showtime',
				{ 
					movie: data.movie, 
					showtime, 
					screen: data.screen, 
					repeat: data.repeat, 
					isRelease: data.isRelease,
					gap: gapInMinutes,
					rounding5: data.rounding5,
					rounding10: data.rounding10
				}
			)
			fetchCinemaData()
			fetchMoviesByCinema() // Refresh movies
			if (data.autoIncrease) {
				const movieLength = allMovies.find((movie) => movie._id === data.movie).length
				const gapInMinutes = parseInt(data.gap)
				const nextShowtime = new Date(showtime.getTime() + (movieLength + gapInMinutes) * 60000)
				if (data.rounding5 || data.rounding10) {
					const totalMinutes = nextShowtime.getHours() * 60 + nextShowtime.getMinutes()
					const roundedMinutes = data.rounding5
						? Math.ceil(totalMinutes / 5) * 5
						: Math.ceil(totalMinutes / 10) * 10
					let roundedHours = Math.floor(roundedMinutes / 60)
					const remainderMinutes = roundedMinutes % 60
					if (roundedHours === 24) {
						nextShowtime.setDate(nextShowtime.getDate() + 1)
						roundedHours = 0
					}
					setValue(
						'showtime',
						`${String(roundedHours).padStart(2, '0')}:${String(remainderMinutes).padStart(2, '0')}`
					)
				} else {
					setValue(
						'showtime',
						`${String(nextShowtime.getHours()).padStart(2, '0')}:${String(
							nextShowtime.getMinutes()
						).padStart(2, '0')}`
					)
				}
				if (data.autoIncreaseDate) {
					setSelectedDate(nextShowtime)
				}
			}
			toast.success('Add showtime successful!', {
				position: 'top-center',
				autoClose: 2000,
				pauseOnHover: false
			})
		} catch (error) {
			const errorMessage = error.response?.data?.message || 'Error adding showtime'
			toast.error(errorMessage, {
				position: 'top-center',
				autoClose: 4000,
				pauseOnHover: true
			})
		} finally {
			setIsAddingShowtime(false)
			// Close dropdown after form submission
			setIsScreenDropdownOpen(false)
		}
	}

	// Handle modal proceed action
	const handleProceedBooking = () => {
		if (selectedShowtime) {
			setShowModal(false)
			navigate(`/showtime/${selectedShowtime._id}?proceeded=true`)
		}
	}

	// Handle toggle for show management interface
	const handleToggleManageShows = () => {
		const wasOpen = showManageShows
		const willOpen = !showManageShows
		setShowManageShows(willOpen)
		// Close screens management when opening show management
		if (willOpen) {
			setShowManageScreens(false)
		}

		// Only scroll when opening the form, not when closing
		if (!wasOpen) {
			setTimeout(() => {
				buttonSectionRef.current?.scrollIntoView({
					behavior: 'smooth',
					block: 'start'
				})
			}, 150)
		}
	}

	const handleToggleManageScreens = () => {
		const wasOpen = showManageScreens
		const willOpen = !showManageScreens
		setShowManageScreens(willOpen)
		// Close show management when opening screens management
		if (willOpen) {
			setShowManageShows(false)
		}

		// Only scroll when opening the form, not when closing
		if (!wasOpen) {
			setTimeout(() => {
				buttonSectionRef.current?.scrollIntoView({
					behavior: 'smooth',
					block: 'start'
				})
			}, 150)
		}
	}

	const handleDeleteScreen = async (screen) => {
		const confirmed = window.confirm(
			`Are you sure you want to delete screen "${screen.number}"?\n\nThis will also delete all showtimes and bookings associated with this screen. This action cannot be undone.`
		)
		
		if (!confirmed) return

		try {
			await api.delete(`/api/screen/${screen._id}`)
			toast.success(`Screen "${screen.number}" deleted successfully!`, {
				position: 'top-center',
				autoClose: 3000,
				pauseOnHover: false
			})
			// Refresh the cinema data to reflect the changes
			fetchCinemaData()
		} catch (error) {
			console.error('Error deleting screen:', error)
			toast.error('Failed to delete screen. Please try again.', {
				position: 'top-center',
				autoClose: 3000,
				pauseOnHover: false
			})
		}
	}

	const handleDeleteShowtime = async (showtime) => {
		const confirmed = window.confirm(
			`Are you sure you want to delete this showtime?\n\nMovie: ${showtime.movie?.name || 'Unknown'}\nTime: ${showtime.showtime ? new Date(showtime.showtime).toLocaleString() : 'Invalid Date'}\n\nThis will also cancel all bookings for this showtime. This action cannot be undone.`
		)
		
		if (!confirmed) return

		try {
			await api.delete(`/api/showtime/${showtime._id}`)
			toast.success('Showtime deleted successfully!', {
				position: 'top-center',
				autoClose: 3000,
				pauseOnHover: false
			})
			// Refresh the cinema data to reflect the changes
			fetchCinemaData()
		} catch (error) {
			console.error('Error deleting showtime:', error)
			toast.error('Failed to delete showtime. Please try again.', {
				position: 'top-center',
				autoClose: 3000,
				pauseOnHover: false
			})
		}
	}

	const toggleScreenShowtimes = (screenId) => {
		setExpandedScreens(prev => {
			const newSet = new Set(prev)
			if (newSet.has(screenId)) {
				newSet.delete(screenId)
			} else {
				newSet.add(screenId)
			}
			return newSet
		})
	}

	const props = {
		movies,
		selectedMovieIndex,
		setSelectedMovieIndex,
		auth,
		isFetchingMoviesDone: !isFetchingMovies,
		searchTerm,
		cinemaId
	}

	return (
		<div className="min-h-screen bg-white dark:bg-gray-900 text-gray-900 dark:text-white">
			<Navbar />
			
			{/* Cinema Header */}
			<div className="mx-auto max-w-7xl px-6 py-4">
				<div className="w-full">
					<div>
						{/* Back button always visible */}
						<button
							onClick={() => navigate(-1)}
							className="mb-4 flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors duration-300"
						>
							<svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
							</svg>
							<span className="text-sm font-medium">Back</span>
						</button>
						
						{/* Cinema details - show when loaded */}
						{cinemaData ? (
							<div className="flex items-center gap-3 pb-3 border-b border-gray-300 dark:border-gray-600 min-w-0">
								<div className="flex-shrink-0">
									<div className="w-14 h-14 md:w-20 md:h-20 bg-cyan-600 rounded-xl flex items-center justify-center">
										<HomeModernIcon className="w-7 h-7 md:w-10 md:h-10 text-white" />
									</div>
								</div>
								<div className="flex-1 w-full">
									<h4 className="text-lg md:text-2xl font-bold text-gray-900 dark:text-white break-words hyphens-auto">
										{cinemaData.name}
										{cinemaData.location && (
											<span className="text-gray-600 dark:text-gray-400"> • {cinemaData.location}</span>
										)}
									</h4>
									{cinemaData.address && cinemaData.address !== cinemaData.location && (
										<p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{cinemaData.address}</p>
									)}
									{cinemaData.number && (
										<p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
											Screen: {cinemaData.number}
										</p>
									)}
								</div>
								{/* Like Button */}
								<div className="flex-shrink-0">
									<button 
										onClick={toggleFavorite}
										className="flex items-center justify-center w-10 h-10 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg transition-colors"
									>
										{isLiked ? (
											<HeartSolid className="w-5 h-5 text-red-500" />
										) : (
											<HeartIcon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
										)}
									</button>
								</div>
							</div>
						) : (
							/* Cinema details shimmer */
							<div className="flex items-center gap-3 pb-3 border-b border-gray-300 dark:border-gray-600 min-w-0 animate-pulse">
								<div className="flex-shrink-0">
									<div className="w-14 h-14 md:w-20 md:h-20 bg-gray-300 dark:bg-slate-600/40 rounded-xl shimmer-effect"></div>
								</div>
								<div className="flex-1 w-full space-y-2">
									{/* Cinema name shimmer */}
									<div className="h-5 md:h-7 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect w-2/3"></div>
									{/* Cinema address shimmer */}
									<div className="h-4 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect w-1/2"></div>
									{/* Cinema screen shimmer */}
									<div className="h-4 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect w-1/3"></div>
								</div>
								{/* Heart button shimmer */}
								<div className="flex-shrink-0">
									<div className="w-10 h-10 bg-gray-300 dark:bg-slate-600/30 rounded-lg shimmer-effect"></div>
								</div>
							</div>
						)}
					</div>
				</div>
			</div>			{/* Date Selector for Regular Users */}
			{auth.role !== 'admin' && (
				<div className="mx-auto max-w-7xl px-6 mb-6">
					<DateSelector 
						selectedDate={selectedDate} 
						setSelectedDate={setSelectedDate}
						cinemas={cinemas}
						isFetchingCinemasDone={isFetchingCinemasDone}
						allCinemas={allCinemas}
						isFetchingAllCinemasDone={isFetchingAllCinemasDone}
						isCinemaSpecific={true}
					/>
				</div>
			)}

			{/* Manage Shows and Screens Toggle Buttons for Admin */}
			{auth.role === 'admin' && cinemaData && (
				<div className="mx-auto max-w-7xl px-6 mb-6" ref={buttonSectionRef}>
					<div className="flex flex-col sm:flex-row justify-center space-y-4 sm:space-y-0 sm:space-x-4">
						<button
							type="button"
							onClick={handleToggleManageShows}
							className="flex items-center justify-center space-x-3 px-8 py-4 bg-cyan-600 hover:bg-cyan-700 text-white font-semibold rounded-2xl transform hover:scale-105 hover:shadow-xl transition-all duration-300"
						>
							<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
							</svg>
							<span>Add New Show</span>
							<svg 
								className={`w-5 h-5 transition-transform duration-300 ${showManageShows ? 'rotate-180' : ''}`} 
								fill="none" 
								stroke="currentColor" 
								viewBox="0 0 24 24"
							>
								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
							</svg>
						</button>

						<button
							type="button"
							onClick={handleToggleManageScreens}
							className="flex items-center justify-center space-x-3 px-8 py-4 bg-cyan-600 hover:bg-cyan-700 text-white font-semibold rounded-2xl transform hover:scale-105 hover:shadow-xl transition-all duration-300"
						>
							<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
							</svg>
							<span>Manage Screens</span>
							<svg 
								className={`w-5 h-5 transition-transform duration-300 ${showManageScreens ? 'rotate-180' : ''}`} 
								fill="none" 
								stroke="currentColor" 
								viewBox="0 0 24 24"
							>
								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
							</svg>
						</button>
					</div>
				</div>
			)}

			{/* Modern Admin Show Management Interface - Single Card */}
			{auth.role === 'admin' && cinemaData && showManageShows && (
				<div className="mx-auto max-w-7xl px-6 mb-12" ref={adminSectionRef}>
					{/* Single Enhanced Card */}
					<div className="relative overflow-hidden rounded-2xl bg-gray-50 dark:bg-gray-800 border border-gray-400 dark:border-gray-500">
						<div className="relative">
							{/* Header Section */}
							<div className="p-8 pb-6">
								<div className="flex items-center justify-between mb-6">
									<div className="flex items-center space-x-4">
										<div className="w-12 h-12 bg-cyan-600 rounded-xl flex items-center justify-center shadow-lg">
											<svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
											</svg>
										</div>
										<div>
											<h2 className="text-3xl font-bold text-gray-900 dark:text-white">
												Show Management
											</h2>
											<p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Schedule and manage cinema showtimes</p>
										</div>
									</div>


								</div>

								{/* Date Selector */}
								<div className="flex items-center space-x-3 mb-4">
									<div className="w-8 h-8 bg-cyan-600 rounded-lg flex items-center justify-center">
										<svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
											<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
										</svg>
									</div>
									<h3 className="text-lg font-semibold text-gray-900 dark:text-white">Select Show Date</h3>
								</div>
								<DateSelector
									selectedDate={adminSelectedDate}
									setSelectedDate={setAdminSelectedDate}
									cinemas={cinemas}
									isFetchingCinemasDone={isFetchingCinemasDone}
									allCinemas={allCinemas}
									isFetchingAllCinemasDone={isFetchingAllCinemasDone}
									isCinemaSpecific={true}
								/>
							</div>

							{/* Form Section */}
							<form className="p-8 pt-4" onSubmit={handleSubmit(onAddShowtime)}>
								{/* Form Header */}
								<div className="mb-8">

									{/* Primary Configuration Row */}
									<div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
										{/* Screen Selection */}
										<div className="group">
											<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
												Screen Selection
											</label>
											<div className="relative">
												{/* Hidden input for form validation */}
												<input
													type="hidden"
													{...register('screen', { required: true })}
													value={selectedScreen?.value || ''}
												/>

												{/* Custom Dropdown Button */}
												<button
													type="button"
													onClick={() => setIsScreenDropdownOpen(!isScreenDropdownOpen)}
													className="w-full h-12 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl px-4 py-3 text-left text-gray-900 dark:text-gray-200 transition-all duration-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:border-gray-400 dark:hover:border-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/30 focus:border-cyan-400 group"
												>
													<div className="flex items-center justify-between">
														<div className="flex items-center space-x-3">
															<div className="w-6 h-6 bg-cyan-600 rounded-lg flex items-center justify-center flex-shrink-0">
																<svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
																	<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
																</svg>
															</div>
															<span className={selectedScreen ? 'text-gray-900 dark:text-gray-200' : 'text-gray-500 dark:text-gray-400'}>
																{selectedScreen ? selectedScreen.label : 'Select a screen'}
															</span>
														</div>
														<svg
															className={`w-5 h-5 text-gray-500 dark:text-gray-400 transition-transform duration-200 ${isScreenDropdownOpen ? 'rotate-180' : ''}`}
															fill="none"
															stroke="currentColor"
															viewBox="0 0 24 24"
														>
															<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
														</svg>
													</div>
												</button>

												{/* Dropdown Menu */}
												{isScreenDropdownOpen && (
													<div className="absolute z-50 w-full mt-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl shadow-2xl overflow-hidden animate-in slide-in-from-top-2 duration-200">
														<div className="max-h-48 overflow-y-auto">
															{cinemaData.screens?.map((screen, index) => (
																<button
																	key={index}
																	type="button"
																	onClick={() => {
																		const screenOption = {
																			value: screen._id,
																			label: `Screen ${screen.number}`
																		}
																		setSelectedScreen(screenOption)
																		setValue('screen', screen._id)
																		setIsScreenDropdownOpen(false)
																	}}
																	className="w-full px-4 py-3 text-left text-gray-900 dark:text-gray-200 hover:bg-cyan-50 dark:hover:bg-cyan-900/20 hover:text-cyan-700 dark:hover:text-cyan-300 transition-all duration-200 flex items-center space-x-3 group/item"
																>
																	<div className="w-5 h-5 bg-cyan-600 rounded-md flex items-center justify-center flex-shrink-0 group-hover/item:bg-cyan-700 transition-all duration-200">
																		<svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
																			<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
																		</svg>
																	</div>
																	<span className="font-medium">Screen {screen.number}</span>
																</button>
															))}
														</div>
													</div>
												)}
											</div>

											{/* Click outside to close */}
											{isScreenDropdownOpen && (
												<div
													className="fixed inset-0 z-40"
													onClick={() => setIsScreenDropdownOpen(false)}
												/>
											)}
										</div>

										{/* Showtime Input */}
										<div className="group">
											<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
												Showtime
											</label>
											<div className="relative">
												<div
													className="w-full h-12 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl px-4 py-3 text-gray-900 dark:text-gray-200 transition-all duration-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:border-gray-400 dark:hover:border-gray-500 focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-500/30 cursor-pointer group"
													onClick={(e) => {
														// Find the time input and focus it to open the picker
														const timeInput = e.currentTarget.querySelector('input[type="time"]');
														if (timeInput) timeInput.showPicker?.() || timeInput.focus();
													}}
												>
													<div className="flex items-center space-x-3 h-full">
														<div className="w-6 h-6 bg-green-600 rounded-lg flex items-center justify-center flex-shrink-0">
															<svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
																<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
															</svg>
														</div>
														<input
															type="time"
															className="flex-1 h-full bg-transparent border-none outline-none text-gray-900 dark:text-gray-200 font-medium cursor-pointer [color-scheme:dark] placeholder:text-gray-500 dark:placeholder:text-gray-400"
															style={{ colorScheme: 'dark' }}
															required
															{...register('showtime', { required: true })}
															placeholder="Select time"
														/>
													</div>
												</div>
											</div>
										</div>

										{/* Repeat Days */}
										<div className="group">
											<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
												Repeat (Days)
											</label>
											<div className="relative">
												<div className="w-full h-12 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl px-4 py-3 text-gray-900 dark:text-gray-200 transition-all duration-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:border-gray-400 dark:hover:border-gray-500 focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-500/30 group">
													<div className="flex items-center space-x-3">
														<div className="w-6 h-6 bg-orange-600 rounded-lg flex items-center justify-center flex-shrink-0">
															<svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
																<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
															</svg>
														</div>
														<input
															type="number"
															min={1}
															defaultValue={1}
															max={31}
															className="flex-1 bg-transparent border-none outline-none text-gray-900 dark:text-gray-200 font-medium [color-scheme:dark] appearance-none"
															style={{ colorScheme: 'dark' }}
															required
															{...register('repeat', { required: true })}
														/>
														<span className="text-gray-500 dark:text-gray-400 text-sm font-medium pr-2">days</span>
													</div>
												</div>
											</div>
										</div>
									</div>

									{/* Movie Selection - Full Width */}
									<div className="mb-8">
										<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
											Movie Selection
										</label>
										<div className="relative">
											<div className="absolute left-4 top-1/2 transform -translate-y-1/2 z-10 pointer-events-none">
												<div className="w-6 h-6 bg-purple-600 rounded-lg flex items-center justify-center">
													<svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
														<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
													</svg>
												</div>
											</div>
											<Select
												value={selectedMovie}
												options={allMovies?.map((movie) => ({
													value: movie._id,
													label: `${movie.name} (${movie.length}min)`
												}))}
												onChange={(value) => {
													setValue('movie', value.value)
													setSelectedMovie(value)
												}}
												isSearchable={true}
												primaryColor="cyan"
												classNames={{
													menuButton: (value) =>
														'w-full h-12 flex items-center font-medium text-sm border border-gray-300 dark:border-gray-600 rounded-xl shadow-sm transition-all duration-300 focus:outline-none bg-gray-100 dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 hover:border-gray-400 dark:hover:border-gray-500 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/30 text-gray-900 dark:text-gray-200 pl-14 pr-4',
													menu: 'absolute z-20 w-full bg-white dark:bg-gray-800 shadow-2xl border border-gray-300 dark:border-gray-600 rounded-xl py-2 mt-2 text-sm text-gray-900 dark:text-gray-200',
													listItem: ({ isSelected }) =>
														`block transition duration-300 px-4 py-3 cursor-pointer select-none truncate rounded-lg mx-2 ${
															isSelected
																? 'text-white bg-cyan-600 shadow-lg'
																: 'text-gray-900 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700'
														}`
												}}
											/>
										</div>
									</div>

									{/* Advanced Options */}
									<div className="bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl p-6 mb-8">
										<div className="flex items-center space-x-3 mb-6">
											<div className="w-8 h-8 bg-amber-600 rounded-lg flex items-center justify-center">
												<svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
													<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
												</svg>
											</div>
											<h4 className="text-lg font-semibold text-gray-900 dark:text-white">Advanced Options</h4>
										</div>

										<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
											{/* Auto Increase */}
											<div 
												className="flex items-center space-x-3 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700/50 transition-colors duration-200"
												onClick={() => setValue('autoIncrease', !watch('autoIncrease'))}
											>
												<input
													type="checkbox"
													className="w-5 h-5 text-cyan-600 bg-gray-100 dark:bg-gray-800 border-gray-300 dark:border-gray-600 rounded focus:ring-cyan-500 focus:ring-2"
													{...register('autoIncrease')}
													onChange={(e) => e.stopPropagation()}
												/>
												<div>
													<label className="text-sm font-medium text-gray-900 dark:text-gray-200 cursor-pointer">Auto Increase</label>
													<p className="text-xs text-gray-500 dark:text-gray-400">Auto-adjust next showtime</p>
												</div>
											</div>

											{/* Auto Increase Date */}
											<div 
												className="flex items-center space-x-3 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700/50 transition-colors duration-200 disabled:opacity-50"
												onClick={() => watch('autoIncrease') && setValue('autoIncreaseDate', !watch('autoIncreaseDate'))}
											>
												<input
													type="checkbox"
													className="w-5 h-5 text-cyan-600 bg-gray-100 dark:bg-gray-800 border-gray-300 dark:border-gray-600 rounded focus:ring-cyan-500 focus:ring-2 disabled:opacity-50"
													disabled={!watch('autoIncrease')}
													{...register('autoIncreaseDate')}
													onChange={(e) => e.stopPropagation()}
												/>
												<div>
													<label className="text-sm font-medium text-gray-900 dark:text-gray-200 cursor-pointer">Auto Update Date</label>
													<p className="text-xs text-gray-500 dark:text-gray-400">Auto-adjust date too</p>
												</div>
											</div>

											{/* Gap Time */}
											<div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700">
												<label className="block text-sm font-medium text-gray-900 dark:text-gray-200 mb-2">Gap Between Shows</label>
												<Select
													value={selectedGapTime}
													options={[
														{ value: '10', label: '10 minutes' },
														{ value: '15', label: '15 minutes' },
														{ value: '20', label: '20 minutes' },
														{ value: '25', label: '25 minutes' },
														{ value: '30', label: '30 minutes' }
													]}
													onChange={(value) => {
														setValue('gap', value.value)
														setSelectedGapTime(value)
													}}
													isSearchable={false}
													primaryColor="cyan"
													disabled={!watch('autoIncrease')}
													classNames={{
														menuButton: (value) =>
															'w-full h-10 flex items-center font-medium text-sm border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm transition-all duration-300 focus:outline-none bg-gray-100 dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 hover:border-gray-400 dark:hover:border-gray-500 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 text-gray-900 dark:text-gray-200 px-3 disabled:bg-gray-200 dark:disabled:bg-gray-800 disabled:text-gray-500 dark:disabled:text-gray-500',
														menu: 'absolute z-20 w-full bg-white dark:bg-gray-800 shadow-2xl border border-gray-300 dark:border-gray-600 rounded-xl py-2 mt-2 text-sm text-gray-900 dark:text-gray-200',
														listItem: ({ isSelected }) =>
															`block transition duration-300 px-4 py-3 cursor-pointer select-none truncate rounded-lg mx-2 ${
																isSelected
																	? 'text-white bg-cyan-600 shadow-lg'
																	: 'text-gray-900 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700'
															}`
													}}
												/>
											</div>

											{/* Time Rounding - Compact */}
											<div className="pt-3 pb-6 px-6 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700">
												<div className="text-base font-medium text-gray-900 dark:text-gray-200 mb-4">Time Rounding</div>
												<div className="flex space-x-6">
													<label className="flex items-center space-x-3 cursor-pointer">
														<input
															type="checkbox"
															className="w-5 h-5 text-cyan-600 bg-gray-100 dark:bg-gray-800 border-gray-300 dark:border-gray-600 rounded focus:ring-cyan-500 focus:ring-2"
															disabled={!watch('autoIncrease')}
															{...register('rounding5', {
																onChange: () => setValue('rounding10', false)
															})}
														/>
														<span className="text-sm text-gray-700 dark:text-gray-300">5 min</span>
													</label>
													<label className="flex items-center space-x-3 cursor-pointer">
														<input
															type="checkbox"
															className="w-5 h-5 text-cyan-600 bg-gray-100 dark:bg-gray-800 border-gray-300 dark:border-gray-600 rounded focus:ring-cyan-500 focus:ring-2"
															disabled={!watch('autoIncrease')}
															{...register('rounding10', {
																onChange: () => setValue('rounding5', false)
															})}
														/>
														<span className="text-sm text-gray-700 dark:text-gray-300">10 min</span>
													</label>
												</div>
											</div>
										</div>

										{/* Release Now Card */}
										<div className="mt-4 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
											<div 
												className="flex items-center space-x-3 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700/50 transition-colors duration-200 rounded-lg p-2 -m-2"
												onClick={() => setValue('isRelease', !watch('isRelease'))}
											>
												<input
													type="checkbox"
													className="w-5 h-5 text-cyan-600 bg-gray-100 dark:bg-gray-800 border-gray-300 dark:border-gray-600 rounded focus:ring-cyan-500 focus:ring-2"
													{...register('isRelease')}
													onChange={(e) => e.stopPropagation()}
												/>
												<div>
													<label className="text-sm font-medium text-gray-900 dark:text-gray-200 cursor-pointer">Release Now</label>
													<p className="text-xs text-gray-500 dark:text-gray-400">Make showtime visible immediately</p>
												</div>
											</div>
										</div>
									</div>

									{/* Enhanced Submit Button */}
									<div className="flex justify-end">
										<button
											title="Add showtime"
											disabled={isAddingShowtime}
											className="w-full px-8 py-4 bg-cyan-600 text-white font-semibold rounded-2xl transform hover:bg-cyan-700 hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
											type="submit"
										>
											{isAddingShowtime ? (
												<div className="flex items-center justify-center space-x-2">
													<div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
													<span>Adding Showtime...</span>
												</div>
											) : (
												<div className="flex items-center justify-center space-x-2">
													<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
														<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
													</svg>
													<span>Add Showtime</span>
												</div>
											)}
										</button>
									</div>
								</div>
							</form>
						</div>
					</div>
				</div>
			)}			{/* Modern Admin Screen Management Interface */}
			{auth.role === 'admin' && cinemaData && showManageScreens && (
				<div className="mx-auto max-w-7xl px-6 mb-12">
					{/* Single Enhanced Card */}
					<div className="relative overflow-hidden rounded-2xl bg-gray-50 dark:bg-gray-800 border border-gray-400 dark:border-gray-500">
						<div className="relative">
							{/* Header Section */}
							<div className="p-8 pb-6">
								<div className="flex items-center justify-between mb-6">
									<div className="flex items-center space-x-4">
										<div className="w-12 h-12 bg-cyan-600 rounded-xl flex items-center justify-center shadow-lg">
											<svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
											</svg>
										</div>
										<div>
											<h2 className="text-3xl font-bold text-gray-900 dark:text-white">
												Screen Management
											</h2>
											<p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Manage cinema screens and their showtimes</p>
										</div>
									</div>
								</div>

								{/* Screen List */}
								<div className="space-y-4">
									<h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Cinema Screens</h3>
									{(!cinemaData.screens || cinemaData.screens.length === 0) ? (
										<div className="bg-gray-100 dark:bg-gray-700 rounded-lg p-6 text-center">
											<p className="text-gray-600 dark:text-gray-300">No screens found for this cinema.</p>
										</div>
									) : (
										cinemaData.screens.map((screen) => (
											<div key={screen._id} className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
												<div className="flex items-center justify-between mb-4">
													<div className="flex items-center space-x-4">
														<div className="w-10 h-10 bg-cyan-600 rounded-lg flex items-center justify-center">
															<svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
																<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
															</svg>
														</div>
														<div>
															<h4 className="text-lg font-semibold text-gray-900 dark:text-white">Screen {screen.number}</h4>
															<p className="text-sm text-gray-600 dark:text-gray-300">
																Capacity: {(() => {
																	// seatPlan.row is the last row letter (e.g., "J"), seatPlan.column is seats per row
																	const maxRow = screen.seatPlan?.row;
																	const maxCol = Number(screen.seatPlan?.column);
																	if (maxRow && typeof maxRow === 'string' && isFinite(maxCol) && maxCol > 0) {
																		// Calculate number of rows: A=1, B=2, ..., J=10, etc.
																		const numRows = maxRow.toUpperCase().charCodeAt(0) - 'A'.charCodeAt(0) + 1;
																		return numRows * maxCol;
																	}
																	return 'N/A';
																})()} seats
															</p>
														</div>
													</div>
													<button
														onClick={() => handleDeleteScreen(screen)}
														className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors duration-200 flex items-center space-x-2"
													>
														<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
															<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
														</svg>
														<span>Delete Screen</span>
													</button>
												</div>

												{/* Showtimes for this screen */}
												<div className="mt-4">
													<div className="flex items-center justify-between mb-3">
														<h5 className="text-md font-medium text-gray-900 dark:text-white">Showtimes</h5>
														{screen.showtimes && screen.showtimes.length > 0 && (
															<button
																onClick={() => toggleScreenShowtimes(screen._id)}
																className="flex items-center space-x-2 px-3 py-1 bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-medium rounded-lg transition-colors duration-200"
															>
																<span>{expandedScreens.has(screen._id) ? 'Hide' : 'Show'} ({screen.showtimes.length})</span>
																<svg 
																	className={`w-4 h-4 transition-transform duration-200 ${expandedScreens.has(screen._id) ? 'rotate-180' : ''}`} 
																	fill="none" 
																	stroke="currentColor" 
																	viewBox="0 0 24 24"
																>
																	<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
																</svg>
															</button>
														)}
													</div>
													{screen.showtimes && screen.showtimes.length > 0 ? (
														<div className={`transition-all duration-300 ease-in-out ${expandedScreens.has(screen._id) ? 'max-h-none opacity-100' : 'max-h-0 opacity-0 overflow-hidden'}`}>
															<div className="space-y-4 pt-2">
																{(() => {
																	// Group showtimes by date
																	const groupedShowtimes = screen.showtimes
																		.sort((a, b) => new Date(a.showtime) - new Date(b.showtime))
																		.reduce((groups, showtime) => {
																			const dateKey = showtime.showtime ? new Date(showtime.showtime).toDateString() : 'Invalid Date';
																			if (!groups[dateKey]) {
																				groups[dateKey] = [];
																			}
																			groups[dateKey].push(showtime);
																			return groups;
																		}, {});

																	return Object.entries(groupedShowtimes).map(([date, showtimes]) => (
																		<div key={date} className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
																			<h6 className="text-sm font-semibold text-cyan-600 dark:text-cyan-400 mb-3 flex items-center">
																				<svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
																					<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
																				</svg>
																				{date}
																			</h6>
																			<div className="grid grid-cols-1 md:grid-cols-2 gap-3">
																				{showtimes.map((showtime) => (
																					<div key={showtime._id} className="bg-white dark:bg-gray-600 rounded-lg p-3 flex items-center justify-between">
																						<div>
																							<p className="font-medium text-gray-900 dark:text-white">{showtime.movie?.name || 'Unknown Movie'}</p>
																							<p className="text-sm text-gray-600 dark:text-gray-300">
																								{showtime.showtime ? new Date(showtime.showtime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'Invalid Time'}
																							</p>
																						</div>
																						<button
																							onClick={() => handleDeleteShowtime(showtime)}
																							className="p-1 bg-red-500 hover:bg-red-600 text-white rounded transition-colors duration-200"
																							title="Delete Showtime"
																						>
																							<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
																								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
																							</svg>
																						</button>
																					</div>
																				))}
																			</div>
																		</div>
																	));
																})()}
															</div>
														</div>
													) : (
														<p className="text-sm text-gray-500 dark:text-gray-400">No showtimes scheduled for this screen.</p>
													)}
												</div>
											</div>
										))
									)}
								</div>
							</div>
						</div>
					</div>
				</div>
			)}			{/* Date Selector for Admin - Below Show Management */}
			{auth.role === 'admin' && (
				<div className="mx-auto max-w-7xl px-6 mb-6">
					<DateSelector 
						selectedDate={movieViewDate} 
						setSelectedDate={setMovieViewDate}
						cinemas={cinemas}
						isFetchingCinemasDone={isFetchingCinemasDone}
						allCinemas={allCinemas}
						isFetchingAllCinemasDone={isFetchingAllCinemasDone}
						isCinemaSpecific={true}
					/>
				</div>
			)}

			{/* Movies Section */}
			<div className="mx-auto max-w-7xl px-6 pb-20">
				{/* Loading State */}
				{(isFetchingMovies || showShimmer) && (
					<ShimmerLoading variant="cinema-movies" count={3} />
				)}

				{/* No Movies State */}
				{!isFetchingMovies && !showShimmer && movies.length === 0 && (
					<div className="bg-gray-50 dark:bg-gray-800 border border-gray-400 dark:border-gray-500 rounded-xl p-8 w-full max-w-sm mx-auto flex flex-col items-center justify-center min-h-[200px]">
						<div className="w-12 h-12 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
							<svg className="w-6 h-6 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
							</svg>
						</div>
						<h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2 text-center">No Movies Today</h3>
						<p className="text-gray-500 dark:text-gray-400 text-sm text-center">No movies are scheduled for this cinema on the selected date.</p>
					</div>
				)}

				{/* Movies Display - CinemaListsByMovie Style */}
				{!isFetchingMovies && !showShimmer && movies.length > 0 && (
					<div className="space-y-8">
						{movies.map((movie, index) => (
							<ShowtimeGrid
								key={movie._id}
								isCinemaSpecific={true}
								movie={movie}
								showtimes={movie.showtimes || []}
								selectedDate={auth.role === 'admin' ? movieViewDate : selectedDate}
								cinemaName={cinemaData?.name}
								cinemaLocation={cinemaData?.location}
								cinemaInfo={cinemaData}
							/>
						))}
					</div>
				)}
			</div>

			{/* Warning Modal */}
			{showModal && (
				<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
					<div className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl p-6 max-w-md mx-4 shadow-2xl">
						<div className="text-center">
							<div className="w-16 h-16 bg-amber-600 rounded-full flex items-center justify-center mx-auto mb-4">
								<svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
								</svg>
							</div>
							<h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Warning</h3>
							<p className="text-gray-600 dark:text-gray-300 mb-6 leading-relaxed whitespace-pre-line">
								{modalMessage}
							</p>
							<div className="flex gap-3 justify-center">
								<button
									onClick={() => setShowModal(false)}
									className="px-6 py-2 bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-500 text-gray-900 dark:text-white rounded-lg transition-colors duration-200 font-medium"
								>
									Cancel
								</button>
								<button
									onClick={handleProceedBooking}
									className="px-6 py-2 bg-cyan-600 text-white rounded-lg transition-all duration-200 font-medium shadow-lg hover:bg-cyan-700 hover:shadow-xl"
								>
									Proceed Anyway
								</button>
							</div>
						</div>
					</div>
				</div>
			)}
		</div>
	)
}

export default CinemaMovies
