import axios from 'axios'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import 'react-toastify/dist/ReactToastify.css'
import DateSelector from './DateSelector'
import Loading from './Loading'
import MovieCard from './MovieCard'
import ShimmerLoading from './ShimmerLoading'
import ShowtimeGrid from './Showtimes'

const CinemaListsByMovie = ({ 
	movies, 
	selectedMovieIndex, 
	auth, 
	isCinemaSpecific = false,
	forceShowAllCinemas = false 
}) => {
	const navigate = useNavigate()
	const [selectedDate, setSelectedDate] = useState(new Date())
	const [cinemas, setCinemas] = useState([])
	const [isFetchingCinemasDone, setIsFetchingCinemasDone] = useState(false)
	const [selectedCinemaIndex, setSelectedCinemaIndex] = useState(
		parseInt(sessionStorage.getItem('selectedCinemaIndex'))
	)
	const [cinemas_list, setCinemasList] = useState([])
	const [isFetchingCinemasList, setIsFetchingCinemasList] = useState(true)
	
	// Modal state for showtime warnings
	const [showModal, setShowModal] = useState(false)
	const [modalMessage, setModalMessage] = useState('')
	const [selectedShowtime, setSelectedShowtime] = useState(null)
	
	// State to hold all cinemas for date calculation (not filtered)
	const [allCinemas, setAllCinemas] = useState([])
	const [isFetchingAllCinemasDone, setIsFetchingAllCinemasDone] = useState(false)

	const fetchCinemasList = async (data) => {
		try {
			setIsFetchingCinemasList(true)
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
			// Add 500ms delay before setting the data
			setTimeout(() => {
				setCinemasList(response.data.data)
				setIsFetchingCinemasList(false)
			}, 500)
		} catch (error) {
			// Error handled silently
			setIsFetchingCinemasList(false)
		}
	}

	// Fetch all cinemas for the movie (for DateSelector)
	const fetchAllCinemas = async () => {
		if (!movies || !movies[selectedMovieIndex]) return
		
		try {
			setIsFetchingAllCinemasDone(false)
			let response
			if (auth.role === 'admin') {
				response = await axios.get('/api/showtime/unreleased', {
					headers: {
						Authorization: `Bearer ${auth.token}`
					}
				})
			} else {
				response = await axios.get('/api/showtime')
			}
			
			// Filter showtimes by selected movie
			let movieShowtimes = response.data.data.filter(showtime => {
				return showtime.movie._id === movies[selectedMovieIndex]._id || showtime.movie === movies[selectedMovieIndex]._id
			})
			
			// Group showtimes by screen to create cinema structure
			const screenMap = new Map()
			movieShowtimes.forEach(showtime => {
				const screenKey = showtime.screen._id
				if (!screenMap.has(screenKey)) {
					screenMap.set(screenKey, {
						_id: showtime.screen._id,
						number: showtime.screen.number,
						pricePerSeat: showtime.screen.pricePerSeat,
						cinema: showtime.screen.cinema,
						showtimes: []
					})
				}
				screenMap.get(screenKey).showtimes.push(showtime)
			})
			
			const sortedCinemas = Array.from(screenMap.values()).sort((a, b) => {
				if (a.cinema.name > b.cinema.name) return 1
				if (a.cinema.name === b.cinema.name && a.number > b.number) return 1
				return -1
			})
			
			// Add 500ms delay before setting the data
			setTimeout(() => {
				setAllCinemas(sortedCinemas)
				setIsFetchingAllCinemasDone(true)
			}, 500)
		} catch (error) {
			console.error('Error fetching all cinemas:', error)
			setIsFetchingAllCinemasDone(true)
		}
	}

	useEffect(() => {
		fetchCinemasList()
	}, [])

	// Reset cinema filtering when forceShowAllCinemas is true
	useEffect(() => {
		if (forceShowAllCinemas) {
			setSelectedCinemaIndex(null)
			sessionStorage.removeItem('selectedCinemaIndex')
		}
	}, [forceShowAllCinemas])

	const fetchCinemas = async (data) => {
		try {
			setIsFetchingCinemasDone(false)
			let response
			if (auth.role === 'admin') {
				response = await axios.get('/api/showtime/unreleased', {
					headers: {
						Authorization: `Bearer ${auth.token}`
					}
				})
			} else {
				response = await axios.get('/api/showtime')
			}
			
			// Filter showtimes by selected movie and date
			let filteredShowtimes = response.data.data.filter(showtime => {
				// Filter by movie
				const isMovieMatch = showtime.movie._id === movies[selectedMovieIndex]._id || showtime.movie === movies[selectedMovieIndex]._id
				
				// Filter by selected date
				const showtimeDate = new Date(showtime.showtime)
				const selectedDateObj = new Date(selectedDate)
				const showtimeMidnight = new Date(showtimeDate.getFullYear(), showtimeDate.getMonth(), showtimeDate.getDate())
				const selectedMidnight = new Date(selectedDateObj.getFullYear(), selectedDateObj.getMonth(), selectedDateObj.getDate())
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
				
				return isMovieMatch && isDateMatch && isFutureShowtime
			})
			
			// Group showtimes by screen to create cinema structure
			const screenMap = new Map()
			filteredShowtimes.forEach(showtime => {
				const screenKey = showtime.screen._id
				if (!screenMap.has(screenKey)) {
					screenMap.set(screenKey, {
						_id: showtime.screen._id,
						number: showtime.screen.number,
						pricePerSeat: showtime.screen.pricePerSeat,
						cinema: showtime.screen.cinema,
						showtimes: []
					})
				}
				screenMap.get(screenKey).showtimes.push(showtime)
			})
			
			const sortedCinemas = Array.from(screenMap.values()).sort((a, b) => {
				if (a.cinema.name > b.cinema.name) return 1
				if (a.cinema.name === b.cinema.name && a.number > b.number) return 1
				return -1
			})
			
			// Add 500ms delay before setting the data
			setTimeout(() => {
				setCinemas(sortedCinemas)
				// Also update allCinemas if not cinema-specific
				if (!isCinemaSpecific) {
					setAllCinemas(sortedCinemas)
					setIsFetchingAllCinemasDone(true)
				}
				setIsFetchingCinemasDone(true)
			}, 500)
		} catch (error) {
			console.error('Error fetching cinemas:', error)
			setIsFetchingCinemasDone(true)
		}
	}

	useEffect(() => {
		if (movies && movies[selectedMovieIndex]) {
			fetchCinemas()
			// Fetch all cinemas for date calculation if not cinema-specific
			if (!isCinemaSpecific) {
				fetchAllCinemas()
			}
		}
	}, [selectedMovieIndex, selectedDate])

	// Filter cinemas based on selection - only if we're on cinema-specific page
	const filteredCinemas = cinemas.filter((cinema) => {
		// If not cinema-specific or forceShowAllCinemas, show all
		if (!isCinemaSpecific || forceShowAllCinemas) {
			return true
		}
		
		// Apply cinema filter only for cinema-specific pages
		if (selectedCinemaIndex === 0 || !!selectedCinemaIndex) {
			return cinema.cinema?.name === cinemas_list[selectedCinemaIndex]?.name
		}
		return true
	})

	// Handle modal proceed action
	const handleProceedBooking = () => {
		if (selectedShowtime) {
			setShowModal(false)
			navigate(`/showtime/${selectedShowtime._id}?proceeded=true`)
		}
	}

	if (!movies || !movies[selectedMovieIndex]) {
		return (
			<div className="flex justify-center py-12">
				<Loading />
			</div>
		)
	}

	return (
		<div className="w-full">
			{/* Main booking container */}
			<div className="w-full">
				<div className="w-full">
					{/* Movie info section */}
					<MovieCard movie={movies[selectedMovieIndex]} showButton={false} showBorder={false} auth={auth} />

					{/* Date selector */}
					<div className="mb-4">
						<DateSelector 
							selectedDate={selectedDate} 
							setSelectedDate={setSelectedDate}
							cinemas={cinemas} // Current filtered cinemas (for cinema-specific pages)
							isFetchingCinemasDone={isFetchingCinemasDone}
							allCinemas={allCinemas} // All cinemas (for general movie booking)
							isFetchingAllCinemasDone={isFetchingAllCinemasDone}
							isCinemaSpecific={isCinemaSpecific} // Pass the context flag
						/>
					</div>
					
					{/* Cinemas section - Grouped by Cinema */}
					<div className="space-y-6">
						{isFetchingCinemasDone ? (
							<div className="space-y-4">
								{/* Group screens by cinema */}
								{(() => {
									const cinemasMap = new Map()
									
									// Group screens by cinema
									filteredCinemas.forEach((screen) => {
										const cinemaKey = screen.cinema._id || screen.cinema.name
										if (!cinemasMap.has(cinemaKey)) {
											cinemasMap.set(cinemaKey, {
												cinema: screen.cinema,
												screens: []
											})
										}
										cinemasMap.get(cinemaKey).screens.push(screen)
									})
									
									// Convert map to array and sort
									const cinemasArray = Array.from(cinemasMap.values()).sort((a, b) => 
										a.cinema.name.localeCompare(b.cinema.name)
									)
									
									const cinemaResults = cinemasArray.map((cinemaGroup, cinemaIndex) => {
										// Use the showtimes that are already in the screens (already filtered by movie and date)
										const allShowtimes = []
										
										cinemaGroup.screens.forEach((screen) => {
											if (screen.showtimes && screen.showtimes.length > 0) {
												screen.showtimes.forEach((showtime) => {
													// Add screen info to each showtime
													allShowtimes.push({
														...showtime,
														screen: {
															_id: screen._id,
															number: screen.number,
															pricePerSeat: screen.pricePerSeat
														},
														movie: movies[selectedMovieIndex]._id // Ensure movie ID is set
													})
												})
											}
										})
										
										// No need for additional filtering since showtimes are already filtered in fetchCinemas
										const filteredShowtimes = allShowtimes
										
										// Sort showtimes by time
										filteredShowtimes.sort((a, b) => new Date(a.showtime) - new Date(b.showtime))
										
										if (filteredShowtimes.length > 0) {
											return (
												<ShowtimeGrid
													key={cinemaIndex}
													isCinemaSpecific={false}
													cinemaName={cinemaGroup.cinema.name}
													cinemaLocation={cinemaGroup.cinema.location || cinemaGroup.cinema.address}
													showtimes={filteredShowtimes}
													selectedDate={selectedDate}
													movie={movies[selectedMovieIndex]}
													cinemaInfo={cinemaGroup.cinema}
												/>
											)
										} else {
											return null
										}
									})
									
									// Check if any cinemas have showtimes
									const hasAnyShowtimes = cinemaResults.some(result => result !== null)
									
									if (hasAnyShowtimes) {
										return cinemaResults.filter(result => result !== null)
									} else {
										return (
											<div className="bg-gradient-to-br from-gray-700/40 to-slate-700/40 backdrop-blur-md border border-gray-600/30 rounded-xl p-8 w-full max-w-sm mx-auto flex flex-col items-center justify-center min-h-[200px]">
												<div className="w-12 h-12 bg-gradient-to-br from-gray-600 to-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
													<svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
														<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
													</svg>
												</div>
												<h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2 text-center">No Showtimes Available</h3>
												<p className="text-cyan-600/60 dark:text-cyan-100/60 text-sm text-center">Try selecting a different date</p>
											</div>
										)
									}
								})()}
							</div>
						) : (
							<div className="space-y-6">
								{/* Shimmer Loading Cards */}
								{[...Array(5)].map((_, index) => (
									<div key={index} className="w-full min-w-0 -mt-2">
										{/* Cinema Header Shimmer - single line */}
										<div className="flex items-center gap-3 pb-3 border-b border-white/10 min-w-0">
											<div className="flex-shrink-0">
												<div className="w-12 h-12 md:w-16 md:h-16 bg-gray-300 dark:bg-slate-600/40 rounded-2xl shimmer-effect"></div>
											</div>
											<div className="flex-grow">
												{/* Mobile: 2 lines (full + half), Desktop: 1 line */}
												<div className="space-y-2 md:space-y-0">
													{/* First line - full width on mobile, smaller on desktop */}
													<div className="h-5 md:h-6 bg-gray-300 dark:bg-slate-600/40 rounded-lg shimmer-effect w-full md:w-1/3"></div>
													{/* Second line - half width, only on mobile */}
													<div className="h-4 bg-gray-300 dark:bg-slate-600/30 rounded-lg shimmer-effect w-1/2 md:hidden"></div>
												</div>
											</div>
											{/* Heart button shimmer */}
											<div className="w-8 h-8 md:w-10 md:h-10 bg-gray-300 dark:bg-slate-600/30 rounded-lg shimmer-effect"></div>
										</div>
										
										{/* Single Cinema Screen Shimmer */}
										<div className="pt-3 pb-5">
											{/* Mobile Layout Shimmer */}
											<div className="block md:hidden">
												{/* Showtimes Shimmer */}
												<div>
													<ShimmerLoading variant="showtimes" />
												</div>
											</div>

											{/* Desktop Layout Shimmer */}
											<div className="hidden md:block">
												{/* Showtimes Shimmer */}
												<div>
													<ShimmerLoading variant="showtimes" />
												</div>
											</div>
										</div>
									</div>
								))}
							</div>
						)}
					</div>
				</div>
			</div>

			{/* Warning Modal */}
			{showModal && (
				<div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
					<div className="bg-gradient-to-br from-white to-gray-50 dark:from-slate-800 dark:to-slate-900 border border-gray-200 dark:border-slate-600/50 rounded-xl p-6 max-w-md mx-4 shadow-2xl">
						<div className="text-center">
							<div className="w-16 h-16 bg-gradient-to-br from-amber-500 to-orange-600 rounded-full flex items-center justify-center mx-auto mb-4">
								<svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
								</svg>
							</div>
							<h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Warning</h3>
							<p className="text-gray-600 dark:text-slate-300 mb-6 leading-relaxed whitespace-pre-line">
								{modalMessage}
							</p>
							<div className="flex gap-3 justify-center">
								<button
									onClick={() => setShowModal(false)}
									className="px-6 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-slate-600 dark:hover:bg-slate-500 text-gray-900 dark:text-white rounded-lg transition-colors duration-200 font-medium"
								>
									Cancel
								</button>
								<button
									onClick={handleProceedBooking}
									className="px-6 py-2 bg-gradient-to-r from-cyan-500 to-blue-500 text-white rounded-lg transition-all duration-200 font-medium shadow-lg hover:shadow-xl"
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

export default CinemaListsByMovie
