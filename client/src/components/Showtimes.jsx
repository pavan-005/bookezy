import { EyeSlashIcon } from '@heroicons/react/24/outline'
import { useContext, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import MovieCard from './MovieCard'
import CinemaCard from './CinemaCard'

const ShowtimeGrid = ({
	showtimes,
	selectedDate,
	filterMovie,
	cinemaInfo,
	movie,
	isCinemaSpecific = false,
}) => {
	const { auth } = useContext(AuthContext)
	const navigate = useNavigate()

	// Modal state for showtime warnings
	const [showModal, setShowModal] = useState(false)
	const [modalMessage, setModalMessage] = useState('')
	const [selectedShowtime, setSelectedShowtime] = useState(null)

	// Handle showtime booking with warning for already started shows
	const handleShowtimeClick = (showtime) => {
		const showtimeDate = new Date(showtime.showtime)
		const now = new Date()
		const thirtyMinutesAgo = new Date(now.getTime() - 30 * 60 * 1000)

		// Check if showtime has already started more than 30 minutes ago
		if (showtimeDate < thirtyMinutesAgo) {
			setModalMessage('This show has already started and is no longer available for booking.')
			setSelectedShowtime(showtime)
			setShowModal(true)
			return
		}

		// Check if showtime has started within the last 30 minutes
		if (showtimeDate < now && showtimeDate >= thirtyMinutesAgo) {
			setModalMessage('This show has already started.\nBooking is allowed until 30 minutes after the show begins.')
			setSelectedShowtime(showtime)
			setShowModal(true)
			return
		}

		// Navigate to showtime booking page
		navigate(`/showtime/${showtime._id}`)
	}

	// Handle modal proceed action
	const handleProceedBooking = () => {
		if (selectedShowtime) {
			setShowModal(false)
			navigate(`/showtime/${selectedShowtime._id}?proceeded=true`)
		}
	}

	// Filter showtimes based on criteria
	const filteredShowtimes = showtimes?.filter((showtime) => {
		// Filter by movie if specified
		if (filterMovie && filterMovie._id !== showtime.movie) {
			return false
		}

		// Filter by selected date
		const showtimeDate = new Date(showtime.showtime)
		const selectedDateMidnight = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate())
		const showtimeMidnight = new Date(showtimeDate.getFullYear(), showtimeDate.getMonth(), showtimeDate.getDate())

		if (showtimeMidnight.getTime() !== selectedDateMidnight.getTime()) {
			return false
		}

		return true
	}) || []

	return (
		<>
			<div className="w-full min-w-0 -mt-2">
				{/* Header Section - Different based on context */}
				{isCinemaSpecific ? (
					// CinemaMovies style - Movie header
					<MovieCard movie={movie} showButton={false} auth={auth} />
				) : (
					// CinemaListsByMovie style - Use CinemaCard for cinema header
					<div className="pb-3">
						<CinemaCard
							cinema={cinemaInfo}
							showButton={true}
							showBorder={false}
							isAnimating={false}
							index={0}
							auth={auth}
							disableHover={true}
							noPadding={true}
							noCard={true}
							onCinemaClick={() => navigate(`/cinema/${cinemaInfo?._id}/movies`)}
						/>
					</div>
				)}

				{/* Showtimes Section */}
				<div className="pt-3">
					{filteredShowtimes.length > 0 ? (
						<div className="flex flex-wrap gap-2 sm:gap-3">
							{filteredShowtimes.map((showtime) => {
								const startTime = new Date(showtime.showtime)
								const now = new Date()
								const thirtyMinutesAgo = new Date(now.getTime() - 30 * 60 * 1000)
								const isExpired = startTime < thirtyMinutesAgo

								return (
									<div key={showtime._id} className="relative group flex-shrink-0 w-[calc((100%-16px)/3)] sm:w-[calc((100%-36px)/4)] lg:w-[calc((100%-48px)/5)]">
										<button
											onClick={() => handleShowtimeClick(showtime)}
											disabled={isExpired}
											className={`w-full min-w-[70px] min-h-[3.5rem] sm:min-h-[4rem] md:min-h-[4.5rem] px-2 py-2 md:px-3 md:py-3 rounded-lg text-sm sm:text-base lg:text-base font-medium transition-all duration-200 transform hover:scale-105 ${isExpired
													? 'bg-gray-100 dark:bg-gray-800 border border-gray-400 dark:border-gray-500 text-gray-400 dark:text-gray-500 cursor-not-allowed opacity-60'
													: 'bg-white dark:bg-gray-800 hover:bg-cyan-50 dark:hover:bg-cyan-900/20 border border-gray-400 dark:border-gray-500 hover:border-cyan-400 text-gray-900 dark:text-white hover:text-cyan-600 dark:hover:text-cyan-300 hover:shadow-lg hover:shadow-cyan-500/20'
												} flex flex-col items-center justify-center`}
										>
											{/* Time and Unreleased Indicator */}
											<div className="flex items-center justify-center gap-1 mb-0.5">
												{!showtime.isRelease && auth.role === 'admin' && (
													<EyeSlashIcon className="w-3 h-3 sm:w-5 sm:h-5 text-amber-400 flex-shrink-0" />
												)}
												<div className="font-semibold leading-tight text-center break-words hyphens-auto max-w-full">
													{startTime.toLocaleTimeString('en-US', {
														hour: '2-digit',
														minute: '2-digit',
														hour12: true
													})}
												</div>
											</div>
											<div className="text-xs sm:text-sm lg:text-sm text-gray-500 dark:text-gray-400 mt-0.5 text-center break-words max-w-full">
												Screen {showtime.screen?.number || 'N/A'}
											</div>
										</button>

										{/* Custom Tooltip */}
										<div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-4 py-3 bg-white dark:bg-gray-800 backdrop-blur-sm border border-gray-400 dark:border-gray-500 rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-all duration-300 ease-out z-20 w-[140px] md:w-[240px] pointer-events-none">
											<div className="text-center">
												<div className="text-lg font-medium text-gray-900 dark:text-white leading-tight">
													₹{showtime.screen?.pricePerSeat || 'N/A'}
												</div>
												<div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
													per ticket
												</div>
											</div>
											{/* Arrow */}
											<div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-white dark:border-t-gray-800"></div>
										</div>
									</div>
								)
							})}
						</div>
					) : (
						<div className="text-center py-6 md:py-8">
							<div className="bg-gray-50 dark:bg-gray-800 border border-gray-400 dark:border-gray-500 rounded-xl p-6 w-full max-w-sm mx-auto">
								<div className="w-12 h-12 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
									<svg className="w-6 h-6 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
									</svg>
								</div>
								<h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Showtimes Available</h4>
								<p className="text-gray-500 dark:text-gray-400 text-sm">No showtimes available for this movie on the selected date.</p>
							</div>
						</div>
					)}
				</div>
			</div>

			{/* Warning Modal */}
			{showModal && (
				<div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
					<div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-600/50 rounded-xl p-4 md:p-6 w-full max-w-md shadow-2xl">
						<div className="text-center">
							<div className="w-12 h-12 md:w-16 md:h-16 bg-gradient-to-br from-amber-500 to-orange-600 rounded-full flex items-center justify-center mx-auto mb-4">
								<svg className="w-6 h-6 md:w-8 md:h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
								</svg>
							</div>
							<h3 className="text-lg md:text-xl font-semibold text-white mb-2">Warning</h3>
							<p className="text-slate-300 mb-4 md:mb-6 leading-relaxed whitespace-pre-line text-sm md:text-base">
								{modalMessage}
							</p>
							<div className="flex gap-2 md:gap-3 justify-center">
								<button
									onClick={() => setShowModal(false)}
									className="flex-1 px-4 py-2 md:px-6 md:py-2 bg-slate-600 hover:bg-slate-500 text-white rounded-lg transition-colors duration-200 font-medium text-sm md:text-base"
								>
									Cancel
								</button>
								<button
									onClick={handleProceedBooking}
									className="flex-1 px-4 py-2 md:px-6 md:py-2 bg-gradient-to-r from-cyan-500 to-blue-500 text-white rounded-lg transition-all duration-200 font-medium shadow-lg hover:shadow-xl text-sm md:text-base"
								>
									Proceed Anyway
								</button>
							</div>
						</div>
					</div>
				</div>)}
		</>
	)
}

export default ShowtimeGrid
