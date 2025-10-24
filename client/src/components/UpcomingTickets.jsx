import { useContext, useEffect, useMemo, useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline'
import ShimmerLoading from './ShimmerLoading'
import { AuthContext } from '../context/AuthContext'

const UpcomingTickets = () => {
	const { auth, api } = useContext(AuthContext)
	const [tickets, setTickets] = useState([])
	const [isFetching, setIsFetching] = useState(false)
	const scrollContainerRef = useRef(null)
	const [showLeftArrow, setShowLeftArrow] = useState(false)
	const [showRightArrow, setShowRightArrow] = useState(false)

	const fetchUpcomingTickets = async () => {
		try {
			setIsFetching(true)
			const response = await api.get('/auth/tickets')
			
			// Filter for upcoming/started tickets (not yet finished)
			const now = new Date()
			const upcomingTickets = response.data.data.tickets?.filter(ticket => {
				if (!ticket.showtime || !ticket.showtime.showtime) return false
				
				const showtimeDate = new Date(ticket.showtime.showtime)
				const movieLength = ticket.showtime?.movie?.length || 120
				const movieEndTime = new Date(showtimeDate.getTime() + (movieLength + 10) * 60 * 1000)
				
				// Show if movie hasn't finished yet
				return movieEndTime >= now
			}).sort((a, b) => {
				// Sort by showtime (earliest first)
				const dateA = new Date(a.showtime.showtime)
				const dateB = new Date(b.showtime.showtime)
				return dateA - dateB
			})
			
			setTickets(upcomingTickets || [])
		} catch (error) {
			console.error('Error fetching upcoming tickets:', error)
		} finally {
			setIsFetching(false)
		}
	}

	useEffect(() => {
		if (auth.token) {
			fetchUpcomingTickets()
		}
	}, [auth.token])

	// Check scroll position to show/hide arrows
	const checkScrollPosition = () => {
		if (scrollContainerRef.current) {
			const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current
			setShowLeftArrow(scrollLeft > 0)
			setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 10)
		}
	}

	useEffect(() => {
		checkScrollPosition()
		const container = scrollContainerRef.current
		if (container) {
			container.addEventListener('scroll', checkScrollPosition)
			window.addEventListener('resize', checkScrollPosition)
			return () => {
				container.removeEventListener('scroll', checkScrollPosition)
				window.removeEventListener('resize', checkScrollPosition)
			}
		}
	}, [tickets])

	const scroll = (direction) => {
		if (scrollContainerRef.current) {
			const scrollAmount = scrollContainerRef.current.clientWidth * 0.8
			scrollContainerRef.current.scrollBy({
				left: direction === 'left' ? -scrollAmount : scrollAmount,
				behavior: 'smooth'
			})
		}
	}

	// Format date
	const formatDate = (dateString) => {
		const date = new Date(dateString)
		return date.toLocaleDateString('en-US', { 
			weekday: 'short', 
			month: 'short', 
			day: 'numeric',
			year: 'numeric'
		})
	}

	// Format time
	const formatTime = (dateString) => {
		const date = new Date(dateString)
		return date.toLocaleTimeString('en-US', { 
			hour: 'numeric', 
			minute: '2-digit',
			hour12: true 
		})
	}

	// Get status badge
	const getStatusBadge = (ticket) => {
		const now = new Date()
		const showtimeDate = new Date(ticket.showtime.showtime)
		const movieLength = ticket.showtime?.movie?.length || 120
		const movieEndTime = new Date(showtimeDate.getTime() + (movieLength + 10) * 60 * 1000)
		
		if (now >= showtimeDate && now < movieEndTime) {
			return (
				<span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[12px] font-medium uppercase bg-yellow-100 text-yellow-800 border border-yellow-200 dark:bg-yellow-900 dark:text-yellow-200 dark:border-yellow-700">
					Started
				</span>
			)
		} else if (showtimeDate > now) {
			return (
				<span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[12px] font-medium uppercase bg-green-100 text-green-800 border border-green-200 dark:bg-green-900 dark:text-green-200 dark:border-green-700">
					Upcoming
				</span>
			)
		}
		return null
	}

	if (!auth.token || tickets.length === 0) {
		return null
	}

	if (isFetching) {
		return (
			<div className="mb-8">
				<h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Your Upcoming Bookings</h2>
				<div className="flex gap-4 overflow-x-auto pb-4">
					<ShimmerLoading height="200px" width="100%" />
					<ShimmerLoading height="200px" width="100%" />
					<ShimmerLoading height="200px" width="100%" />
				</div>
			</div>
		)
	}

	return (
		<div className="mb-8">
			<div className="mb-4">
				<h2 className="text-2xl font-bold text-gray-900 dark:text-white">Your Upcoming Bookings</h2>
			</div>
			
			{/* Horizontal Scrollable Slider */}
			<div className="relative group">
				{/* Left Arrow */}
				{showLeftArrow && (
					<button
						onClick={() => scroll('left')}
						className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white dark:bg-gray-800 rounded-full p-2 shadow-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700 transition opacity-0 group-hover:opacity-100"
					>
						<ChevronLeftIcon className="w-6 h-6 text-gray-900 dark:text-white" />
					</button>
				)}
				
				{/* Right Arrow */}
				{showRightArrow && (
					<button
						onClick={() => scroll('right')}
						className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white dark:bg-gray-800 rounded-full p-2 shadow-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700 transition opacity-0 group-hover:opacity-100"
					>
						<ChevronRightIcon className="w-6 h-6 text-gray-900 dark:text-white" />
					</button>
				)}
				
				<div 
					ref={scrollContainerRef}
					className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory scroll-smooth"
					style={{ 
						scrollbarWidth: 'thin',
						scrollbarColor: 'rgba(156, 163, 175, 0.5) transparent'
					}}
				>
					{tickets.map((ticket) => (
						<Link
							key={ticket.bookingId}
							to={`/ticket/${ticket.bookingId}`}
							className="flex-shrink-0 w-full sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.67rem)] snap-start bg-gray-50 dark:bg-gray-800 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700"
						>
							<div className="flex gap-4 p-4">
								{/* Movie Poster and Status */}
								<div className="flex-shrink-0 flex flex-col gap-2">
									{/* Status Badge Above Poster */}
									{getStatusBadge(ticket)}
									<img 
										src={ticket.showtime?.movie?.img || '/placeholder-movie.jpg'} 
										alt={ticket.showtime?.movie?.name || 'Deleted Movie'} 
										className="w-20 h-28 object-cover rounded-lg shadow-lg" 
									/>
								</div>

								{/* Ticket Details */}
								<div className="flex flex-col justify-between flex-grow min-w-0">
									<div>
										<h3 className="truncate text-lg font-semibold text-gray-900 dark:text-white mb-1">
											{ticket.showtime?.movie?.name || 'Movie Deleted'}
										</h3>
										<p className="text-sm font-medium text-gray-900 dark:text-white mb-2">
											{ticket.showtime?.cinema?.cinema?.name || 'Cinema N/A'} • Screen {ticket.showtime?.cinema?.number || 'N/A'}
										</p>
										
										{/* Showtime */}
										<div className="mb-2">
											<p className="text-sm font-bold text-gray-900 dark:text-white">
												{formatTime(ticket.showtime.showtime)}
											</p>
											<p className="text-sm font-medium text-gray-900 dark:text-white">
												{formatDate(ticket.showtime.showtime)}
											</p>
										</div>
										
										{/* Seats */}
										<div className="mt-2">
											<div className="flex flex-wrap items-center gap-2">
												<span className="text-xs text-gray-700 dark:text-gray-300">Seats:</span>
												<div className="flex flex-wrap gap-1">
													{ticket.seats.map((seat, idx) => (
														<span key={idx} className="rounded-md bg-gray-200 dark:bg-gray-600 px-2 py-1 text-xs font-semibold text-gray-900 dark:text-white">
															{seat.row}{seat.number}
														</span>
													))}
												</div>
												<span className="text-xs text-gray-600 dark:text-gray-400">({ticket.seats.length} {ticket.seats.length === 1 ? 'seat' : 'seats'})</span>
											</div>
										</div>
									</div>
								</div>
							</div>
						</Link>
					))}
				</div>
			</div>
		</div>
	)
}

export default UpcomingTickets
