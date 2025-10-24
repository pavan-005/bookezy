import { TicketIcon } from '@heroicons/react/24/solid'
import { Fragment, useContext, useEffect, useState } from 'react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import Select from 'react-tailwindcss-select'
import { toast } from 'react-toastify'
import Loading from '../components/Loading'
import Navbar from '../components/Navbar'
import Seat from '../components/Seat'
import ShowtimeDetails from '../components/ShowtimeDetails'
import { AuthContext } from '../context/AuthContext'

const Showtime = () => {
	const { auth, api } = useContext(AuthContext)
	const { id } = useParams()
	const navigate = useNavigate()
	const location = useLocation()
	const [showtime, setShowtime] = useState({})
	const [selectedSeats, setSelectedSeats] = useState([])
	const [filterRow, setFilterRow] = useState(null)
	const [filterColumn, setFilterColumn] = useState(null)
	const [allowBooking, setAllowBooking] = useState(false)
	const [showPurchaseModal, setShowPurchaseModal] = useState(false)
	const [isLockingSeats, setIsLockingSeats] = useState(false)
	const [reservedSeats, setReservedSeats] = useState([])
	
	// Pinch-to-zoom state
	const [zoom, setZoom] = useState(1)
	const [initialDistance, setInitialDistance] = useState(0)
	const [isPinching, setIsPinching] = useState(false)
	const [lastZoom, setLastZoom] = useState(1)

	// Pinch-to-zoom functions
	const getDistance = (touches) => {
		const dx = touches[0].clientX - touches[1].clientX
		const dy = touches[0].clientY - touches[1].clientY
		return Math.sqrt(dx * dx + dy * dy)
	}

	const handleTouchStart = (e) => {
		if (e.touches.length === 2) {
			e.preventDefault()
			setIsPinching(true)
			setInitialDistance(getDistance(e.touches))
			setLastZoom(zoom)
		}
	}

	const handleTouchMove = (e) => {
		if (isPinching && e.touches.length === 2) {
			e.preventDefault()
			const currentDistance = getDistance(e.touches)
			const scale = currentDistance / initialDistance
			const newZoom = lastZoom * scale
			// Limit zoom between 0.5x and 2.5x for better control
			const clampedZoom = Math.min(Math.max(newZoom, 0.5), 2.5)
			setZoom(clampedZoom)
		}
	}

	const handleTouchEnd = (e) => {
		if (e.touches.length < 2) {
			setIsPinching(false)
			setLastZoom(zoom)
		}
	}

	// Double tap to reset zoom
	const handleDoubleClick = () => {
		setZoom(1)
		setLastZoom(1)
	}
	const sortedSelectedSeat = selectedSeats.sort((a, b) => {
		const [rowA, numberA] = a.match(/([A-Za-z]+)(\d+)/).slice(1)
		const [rowB, numberB] = b.match(/([A-Za-z]+)(\d+)/).slice(1)
		if (rowA === rowB) {
			if (parseInt(numberA) > parseInt(numberB)) {
				return 1
			} else {
				return -1
			}
		} else if (rowA.length > rowB.length) {
			return 1
		} else if (rowA.length < rowB.length) {
			return -1
		} else if (rowA > rowB) {
			return 1
		}
		return -1
	})

	const handlePurchaseClick = async () => {
		if (!auth.role) {
			navigate('/login')
			return
		}

		setIsLockingSeats(true)
		try {
			// Lock the selected seats
			const response = await api.post('/api/booking/lock', {
				showtimeId: id,
				seats: sortedSelectedSeat
			})

			if (response.data.success) {
				// Save data to sessionStorage for reload recovery
				sessionStorage.setItem('selectedSeats', JSON.stringify(sortedSelectedSeat));
				sessionStorage.setItem('showtimeData', JSON.stringify(showtime));
				// Navigate to purchase page with locked seats
				navigate(`/purchase/${id}`, {
					state: {
						selectedSeats: sortedSelectedSeat,
						showtime
					}
				})
			} else {
				toast.error(response.data.message || 'Failed to lock seats', {
					position: 'top-center',
					autoClose: 2000,
					pauseOnHover: false
				})
				// Refresh showtime data to get updated seat availability
				fetchShowtime()
			}
		} catch (error) {
			console.error('Error locking seats:', error)
			toast.error(error.response?.data?.message || 'Failed to lock seats. Please try again.', {
				position: 'top-center',
				autoClose: 2000,
				pauseOnHover: false
			})
			// Refresh showtime data to get updated seat availability
			fetchShowtime()
		} finally {
			setIsLockingSeats(false)
		}
	}

	const fetchShowtime = async (data) => {
		try {
			let response
			if (auth.role === 'admin') {
				response = await api.get(`/api/showtime/user/${id}`)
			} else {
				response = await api.get(`/api/showtime/${id}`)
			}
			// console.log(response.data.data)
			setShowtime(response.data.data)

			// Also fetch reserved seats
			try {
				const reservedResponse = await api.get(`/api/booking/showtime/${id}/seats`)
				if (reservedResponse.data.success) {
					setReservedSeats(reservedResponse.data.data.lockedSeats || [])
				}
			} catch (reservedError) {
				setReservedSeats([])
			}
		} catch (error) {
			console.error(error)
			toast.error(error.response.data.message || 'Error', {
				position: 'top-center',
				autoClose: 2000,
				pauseOnHover: false
			})
		}
	}

	useEffect(() => {
		// Scroll to top when component mounts
		window.scrollTo(0, 0)
		
		// Check if user has proceeded despite warning
		const urlParams = new URLSearchParams(window.location.search)
		const proceeded = urlParams.get('proceeded') === 'true'
		if (proceeded) {
			setAllowBooking(true)
		}
		
		fetchShowtime()
	}, [])

	// Refresh data when navigating back to this page
	useEffect(() => {
		fetchShowtime()
	}, [location.pathname])

	useEffect(() => {
		if (selectedSeats.length > 0) {
			setShowPurchaseModal(true)
		} else {
			setShowPurchaseModal(false)
		}
	}, [selectedSeats])

	useEffect(() => {
		// Showtime data loaded - no auto-selection
	}, [showtime.seats])

	const row = showtime?.screen?.seatPlan?.row
	let rowLetters = []
	if (row) {
		for (let k = 64; k <= (row.length === 2 ? row.charCodeAt(0) : 64); k++) {
			for (
				let i = 65;
				i <= (k === row.charCodeAt(0) || row.length === 1 ? row.charCodeAt(row.length - 1) : 90);
				i++
			) {
				const letter = k === 64 ? String.fromCharCode(i) : String.fromCharCode(k) + String.fromCharCode(i)
				rowLetters.push(letter)
			}
		}
	}

	const column = showtime?.screen?.seatPlan.column
	let colNumber = []
	for (let k = 1; k <= column; k++) {
		colNumber.push(k)
	}

	const isPast = new Date(showtime.showtime) < new Date()
	const canSelectSeats = !isPast || allowBooking
	const filteredSeats = showtime?.seats?.filter((seat) => {
		return (
			(!filterRow || filterRow.map((row) => row.value).includes(seat.row)) &&
			(!filterColumn || filterColumn.map((column) => column.value).includes(String(seat.number)))
		)
	})

	return (
		<div className="min-h-screen bg-white dark:bg-gray-900">
			<Navbar />
			
			{/* Header with Back Button */}
			<div className="mx-auto max-w-7xl px-6 py-4">
				<button
					onClick={() => {
						// Check if navigate(-1) would go to purchase page
						const referrer = document.referrer;
						const isFromPurchase = referrer.includes('/purchase/') || window.location.href.includes('?from=purchase');

						if (isFromPurchase && showtime?.movie?._id) {
							// If coming from purchase page, go to movie details instead
							navigate(`/movie/${showtime.movie._id}`);
						} else {
							// Otherwise, use normal back navigation
							navigate(-1);
						}
					}}
					className="group mb-2 flex items-center gap-2 text-cyan-600 dark:text-cyan-200 transition-all duration-300 md:hover:text-cyan-700 dark:md:hover:text-white md:hover:translate-x-1"
				>
					<svg className="h-5 w-5 transition-transform group-md:hover:-translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
					</svg>
					<span className="text-sm font-medium">Back</span>
				</button>
			</div>

			{/* Main Content */}
			<div className="mx-auto max-w-7xl px-6 pb-20">
				{showtime.showtime ? (
					<>
						<ShowtimeDetails showtime={showtime} showDeleteBtn={true} fetchShowtime={fetchShowtime} />

						{/* Seat Legend - Moved to Top */}
						<div className="mt-8">
							<div className="flex flex-wrap items-center justify-center gap-6 rounded-xl bg-gray-100/80 dark:bg-white/10 backdrop-blur-md p-6 border border-gray-300/50 dark:border-white/20 mb-0">
								<div className="flex items-center gap-3">
									<div className="relative h-5 w-5 rounded bg-transparent shadow ring-1 ring-gray-200 flex items-center justify-center">
										<span className="text-xs text-gray-700 dark:text-gray-300 font-medium">1</span>
									</div>
									<span className="text-gray-900 dark:text-white font-medium">Available</span>
								</div>
								<div className="flex items-center gap-3">
									<div className="h-5 w-5 rounded bg-gradient-to-br from-cyan-500 to-cyan-600 shadow ring-2 ring-cyan-400"></div>
									<span className="text-gray-900 dark:text-white font-medium">Selected</span>
								</div>
								<div className="flex items-center gap-3">
									<div className="relative h-5 w-5 rounded bg-orange-100 dark:bg-orange-900/30 shadow ring-1 ring-orange-400/50 flex items-center justify-center">
										<span className="text-lg text-orange-600 dark:text-orange-400 font-medium">R</span>
									</div>
									<span className="text-gray-900 dark:text-white font-medium">Reserved</span>
								</div>
								<div className="flex items-center gap-3">
									<div className="relative h-5 w-5 rounded bg-transparent shadow ring-1 ring-gray-200 flex items-center justify-center">
										<span className="text-lg text-gray-400 dark:text-gray-200 font-light">×</span>
									</div>
									<span className="text-gray-900 dark:text-white font-medium">Booked</span>
								</div>
							</div>
						</div>

						{/* Selected Seats & Purchase - Now in Modal */}
						{/* Modal will appear when seats are selected */}

						<div className="mx-auto max-w-6xl">
							{/* Seat Layout */}
							<div className="relative w-full overflow-x-auto overflow-y-hidden md:flex md:justify-center" style={{ scrollbarWidth: 'thin' }}>
								<div className="my-4 animate-in fade-in-0 slide-in-from-bottom-4 duration-700" style={{ width: 'fit-content' }}>
									<div className="flex flex-col gap-2">
										{/* Seat Layout Container */}
										<div className="relative inline-flex items-start">
											{/* Left Row Letters - Fixed outside zoom */}
							<div 
								className="flex flex-col bg-white dark:bg-gray-900 pr-2 select-none"
								style={{
									position: 'sticky',
									left: 0,
									zIndex: 10,
									gap: `${8 * zoom}px`,
									transition: isPinching ? 'none' : 'gap 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
									willChange: 'gap'
								}}
							>
								{rowLetters.map((rowLetter, index) => (
									<div 
										key={`left-${index}`} 
										className="flex items-center justify-center"
										style={{
											height: `${40 * zoom}px`,
											width: '40px',
											minHeight: `${40 * zoom}px`,
											transition: isPinching ? 'none' : 'height 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
											willChange: 'height'
										}}
									>
										<p className="text-lg font-bold text-gray-900 dark:text-white">{rowLetter}</p>
									</div>
								))}
							</div>
											
											{/* Seat Grid with Zoom */}
											<div 
												className="touch-manipulation select-none"
												onTouchStart={handleTouchStart}
												onTouchMove={handleTouchMove}
												onTouchEnd={handleTouchEnd}
												onDoubleClick={handleDoubleClick}
												style={{ 
													transform: `scale(${zoom})`,
													transformOrigin: 'left top',
													transition: isPinching ? 'none' : 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
													willChange: 'transform'
												}}
											>
												{/* Seats Grid */}
												<div className="flex flex-col gap-2">
													{/* Seats Grid */}
													{rowLetters.map((rowLetter, index) => (
														<div key={index} className="flex">
															{colNumber.map((col, seatIndex) => (
																<Seat
																	key={seatIndex}
																	seat={{ row: rowLetter, number: col }}
																	setSelectedSeats={setSelectedSeats}
																	selectable={canSelectSeats}
																	isAvailable={
																		!showtime.seats.find(
																			(seat) =>
																				seat.row === rowLetter &&
																				seat.number === col
																		)
																	}
																	isReserved={
																		reservedSeats.some(
																			(reserved) => reserved.seat === `${rowLetter}${col}`
																		)
																	}
																/>
															))}
														</div>
													))}
													
													{/* Screen - Bar matching seats length dynamically - Now inside scrollable area */}
													<div className="relative w-full mt-8 flex justify-center">
														<div
															className="h-3 bg-gradient-to-r from-gray-400 via-gray-300 to-gray-400 dark:from-gray-600 dark:via-gray-500 dark:to-gray-600 shadow-lg rounded-full border border-gray-300/50 dark:border-gray-400/50"
															style={{ width: `${colNumber.length * 40}px` }}
														></div>
													</div>
													<div className="relative mt-2 mb-4 flex justify-center">
														<p className="text-white dark:text-white/90 text-base font-semibold tracking-wider bg-slate-700/90 dark:bg-slate-800/80 px-4 py-1 rounded-full border border-slate-500/30 dark:border-white/20">SCREEN</p>
													</div>
												</div>
											</div>
										</div>
									</div>
								</div>
							</div>
						</div>
						{auth.role === 'admin' && (
							<>
								<h2 className="mt-8 text-2xl font-bold text-gray-900 dark:text-white text-center">Booked Seats</h2>
								<div className="mt-4 flex gap-4 rounded-xl bg-gray-100/80 dark:bg-white/10 backdrop-blur-md p-6 border border-gray-300/50 dark:border-white/20">
									<div className="flex grow flex-col">
										<h4 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Row</h4>
										<Select
											value={filterRow}
											options={Array.from(new Set(showtime?.seats.map((seat) => seat.row)))
												.sort((a, b) => {
													const rowA = a.row
													const rowB = b.row
													if (rowA === rowB) {
														return 0
													} else if (rowA.length > rowB.length) {
														return 1
													} else if (rowA.length < rowB.length) {
														return -1
													} else if (rowA > rowB) {
														return 1
													}
													return -1
												})
												.map((value) => ({
													value,
													label: value
												}))}
											onChange={(value) => {
												setFilterRow(value)
											}}
											isClearable={true}
											isMultiple={true}
											isSearchable={true}
											primaryColor="indigo"
										/>
									</div>
									<div className="flex grow flex-col">
										<h4 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Number</h4>
										<Select
											value={filterColumn}
											options={Array.from(new Set(showtime?.seats.map((seat) => seat.number)))
												.sort((a, b) => {
													return a - b
												})
												.map((value) => ({
													value: String(value),
													label: String(value)
												}))}
											onChange={(value) => {
												setFilterColumn(value)
											}}
											isClearable={true}
											isMultiple={true}
											isSearchable={true}
											primaryColor="indigo"
										/>
									</div>
								</div>
								<div
									className={`mt-4 grid max-h-screen w-full overflow-auto rounded-md bg-gradient-to-br from-cyan-100 to-white dark:from-cyan-100 dark:to-white`}
									style={{
										gridTemplateColumns: 'repeat(4, minmax(max-content, 1fr))'
									}}
								>
									<p className="sticky top-0 bg-gradient-to-br from-gray-800 to-gray-700 px-2 py-1 text-center text-xl font-semibold text-white">
										Seat
									</p>
									<p className="sticky top-0 bg-gradient-to-br from-gray-800 to-gray-700 px-2 py-1 text-center text-xl font-semibold text-white">
										Name
									</p>
									<p className="sticky top-0 bg-gradient-to-br from-gray-800 to-gray-700 px-2 py-1 text-center text-xl font-semibold text-white">
										Email
									</p>
									<p className="sticky top-0 bg-gradient-to-br from-gray-800 to-gray-700 px-2 py-1 text-center text-xl font-semibold text-white">
										Role
									</p>
									{filteredSeats
										.sort((a, b) => {
											const rowA = a.row
											const numberA = a.number
											const rowB = b.row
											const numberB = b.number
											if (rowA === rowB) {
												if (parseInt(numberA) > parseInt(numberB)) {
													return 1
												} else {
													return -1
												}
											} else if (rowA.length > rowB.length) {
												return 1
											} else if (rowA.length < rowB.length) {
												return -1
											} else if (rowA > rowB) {
												return 1
											}
											return -1
										})
										.map((seat, index) => {
											return (
												<Fragment key={index}>
													<div className="border-t-2 border-cyan-200 px-2 py-1">
														{`${seat.row}${seat.number}`}
													</div>
													<div className="border-t-2 border-cyan-200 px-2 py-1">
														{seat.user.name}
													</div>
													<div className="border-t-2 border-cyan-200 px-2 py-1">
														{seat.user.email}
													</div>
													<div className="border-t-2 border-cyan-200 px-2 py-1">
														{seat.user.role}
													</div>
												</Fragment>
											)
										})}
								</div>
							</>
						)}
					</>
				) : (
					<Loading />
				)}
			</div>

			{/* Purchase Bottom Popup */}
			{showPurchaseModal && (
				<div className="fixed bottom-0 left-1/2 z-40 w-full max-w-sm sm:max-w-md md:max-w-2xl lg:max-w-4xl xl:max-w-6xl -translate-x-1/2 animate-in slide-in-from-bottom-4 duration-300">
					<div className="relative mx-4 mb-20 sm:mb-20 md:mb-20 lg:mb-8 xl:mb-6 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 p-5 shadow-2xl border border-emerald-200/50">
						{/* Close Button */}
						<button
							onClick={() => setShowPurchaseModal(false)}
							className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-gray-800 text-white shadow-lg md:hover:bg-gray-700 transition-colors text-base z-10"
						>
							×
						</button>

						{/* Modal Content */}
						<div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-4">
							<div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
								<div className="flex items-center gap-2">
									<div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 shadow-lg">
										<TicketIcon className="h-4 w-4 text-white" />
									</div>
									<div className="sm:hidden">
										<p className="text-base font-bold text-gray-800">Selected Seats ({selectedSeats.length})</p>
									</div>
								</div>
								<div className="flex flex-col gap-1 sm:items-start">
									<p className="hidden sm:block text-base font-bold text-gray-800">Selected Seats ({selectedSeats.length})</p>
									<div className="flex flex-wrap items-center gap-1.5">
										{sortedSelectedSeat.map((seat, index) => (
											<span key={index} className="rounded-lg bg-emerald-100 px-2.5 py-1 text-sm font-semibold text-emerald-800 shadow-sm">
												{seat}
											</span>
										))}
									</div>
								</div>
							</div>
							<button
								onClick={handlePurchaseClick}
								disabled={isLockingSeats}
								className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-6 py-3 font-bold text-white shadow-lg transition-all duration-300 md:hover:from-emerald-600 md:hover:to-teal-600 md:hover:shadow-xl md:hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 text-base"
							>
								{isLockingSeats ? (
									<>
										<div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
										<span>Locking Seats...</span>
									</>
								) : (
									<>
										<TicketIcon className="h-5 w-5" />
										Purchase
									</>
								)}
							</button>
						</div>
					</div>
				</div>
			)}
		</div>
	)
}

export default Showtime
