import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { useContext, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import ShimmerLoading from '../components/ShimmerLoading'
import Navbar from '../components/Navbar'
import { AuthContext } from '../context/AuthContext'
import { createTicketImage } from '../utils/ticketImageGenerator'

const Tickets = () => {
	const { auth, api } = useContext(AuthContext)
	const navigate = useNavigate()
	const [tickets, setTickets] = useState([])
	const [isFetchingticketsDone, setIsFetchingticketsDone] = useState(false)
	const [activeTab, setActiveTab] = useState('All')
	const [search, setSearch] = useState('')
	const [deletingTicket, setDeletingTicket] = useState(null)
	const [openDropdown, setOpenDropdown] = useState(null)
	
	// Share ticket function (copied from TicketDetails)
	const shareTicket = async (ticket) => {
		if (!ticket) {
			toast.error('Ticket data not available')
			return
		}

		try {
			const canvas = await createTicketImage(ticket)

			// Convert canvas to blob
			canvas.toBlob(async (blob) => {
				if (!blob) {
					toast.error('Failed to generate ticket image')
					return
				}

				const file = new File([blob], `ticket_${ticket.bookingId || 'booking'}.png`, { 
					type: 'image/png',
					lastModified: Date.now()
				})

				// Try native sharing with image
				if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
					try {
						await navigator.share({
							title: 'Movie Ticket',
							text: `My ticket for ${ticket.showtime?.movie?.name || 'Movie Deleted'}`,
							files: [file]
						})
						toast.success('Ticket generated successfully!', {
							position: 'top-center',
							autoClose: 2000
						})
					} catch (error) {
						if (error.name !== 'AbortError') {
							// Fallback to download if sharing fails
							downloadImage(canvas, `ticket_${ticket.bookingId || 'booking'}.png`)
						}
					}
				} else {
					// Fallback: download the image
					downloadImage(canvas, `ticket_${ticket.bookingId || 'booking'}.png`)
					toast.success('Ticket image downloaded!', {
						position: 'top-center',
						autoClose: 2000
					})
				}
			}, 'image/png')
		} catch (error) {
			console.error('Error creating ticket image:', error)
			toast.error('Failed to create ticket image')
		}
	}

	// Download ticket function
	const downloadTicket = async (ticket) => {
		if (!ticket) {
			toast.error('Ticket data not available')
			return
		}

		try {
			const canvas = await createTicketImage(ticket)
			downloadImage(canvas, `ticket_${ticket.bookingId || 'booking'}.png`)
			toast.success('Ticket downloaded!', {
				position: 'top-center',
				autoClose: 2000
			})
		} catch (error) {
			console.error('Error creating ticket image:', error)
			toast.error('Failed to download ticket')
		}
	}

	// Helper function to download image
	const downloadImage = (canvas, filename) => {
		const link = document.createElement('a')
		link.download = filename
		link.href = canvas.toDataURL('image/png', 1.0)
		document.body.appendChild(link)
		link.click()
		document.body.removeChild(link)
	}

	// Delete ticket function
	const handleDeleteTicket = async (ticketId) => {
		if (!confirm('Are you sure you want to delete this ticket? This action cannot be undone.')) {
			return
		}
		
		try {
			setDeletingTicket(ticketId)
			await api.put(`/auth/delete-ticket/${ticketId}`, {})
			
			// Remove ticket from local state
			setTickets(prevTickets => prevTickets.filter(ticket => ticket.bookingId !== ticketId))
			
			toast.success('Ticket deleted successfully', {
				position: 'top-center',
				autoClose: 3000
			})
		} catch (error) {
			console.error('Error deleting ticket:', error)
			toast.error(error.response?.data?.message || 'Failed to delete ticket', {
				position: 'top-center',
				autoClose: 3000
			})
		} finally {
			setDeletingTicket(null)
		}
	}
	
	const fetchTickets = async () => {
		const fetchStart = Date.now()
		try {
			setIsFetchingticketsDone(false)
			const response = await api.get('/auth/tickets')
			setTickets(
				response.data.data.tickets
					?.slice()
					.sort((a, b) => {
						// Sort by booking date (newest first), fallback to showtime if no booking date
						if (a.bookingDate && b.bookingDate) {
							const bookingDateA = new Date(a.bookingDate)
							const bookingDateB = new Date(b.bookingDate)
							return bookingDateB - bookingDateA
						}
						// If no booking dates, sort by showtime (handle null/undefined showtimes)
						const showtimeA = a.showtime?.showtime ? new Date(a.showtime.showtime) : new Date(0)
						const showtimeB = b.showtime?.showtime ? new Date(b.showtime.showtime) : new Date(0)
						return showtimeB - showtimeA
					})
			)
		} catch (error) {
			console.error(error)
		} finally {
			const elapsed = Date.now() - fetchStart
			const delay = Math.max(0, 750 - elapsed)
			setTimeout(() => setIsFetchingticketsDone(true), delay)
		}
	}

	useEffect(() => {
		// Scroll to top when component mounts
		window.scrollTo(0, 0)
		
		fetchTickets()
	}, [])

	// Close dropdown when clicking outside
	useEffect(() => {
		const handleClickOutside = (event) => {
			if (openDropdown && !event.target.closest('.dropdown-container')) {
				setOpenDropdown(null)
			}
		}

		document.addEventListener('mousedown', handleClickOutside)
		return () => {
			document.removeEventListener('mousedown', handleClickOutside)
		}
	}, [openDropdown])

	const now = useMemo(() => new Date(), [])

	const filtered = useMemo(() => {
		const lower = search.trim().toLowerCase()
		return tickets.filter((t) => {
			// Handle deleted showtimes gracefully
			if (!t.showtime || !t.showtime.showtime) {
				// If showtime is deleted, only show in 'Past' tab or 'All' tab
				if (activeTab === 'Upcoming') return false
			} else {
				const showtimeDate = new Date(t.showtime.showtime)
				const movieLength = t.showtime?.movie?.length || 120 // Default to 120 minutes if no length
				const movieEndTime = new Date(showtimeDate.getTime() + (movieLength + 10) * 60 * 1000) // Movie duration + 10 minutes
				const hasStarted = showtimeDate <= now
				const hasFinished = movieEndTime < now
				
				// Filter based on active tab
				if (activeTab === 'Upcoming' && hasStarted) return false
				if (activeTab === 'Past' && !hasFinished) return false
			}
			
			if (!lower) return true
			const hay = [
				t.showtime?.movie?.name,
				t.showtime?.screen?.cinema?.name,
				t.bookingId,
				t.bookingCode
			]
				.filter(Boolean)
				.join(' ')
				.toLowerCase()
			return hay.includes(lower)
		})
	}, [tickets, activeTab, search, now])

	return (
		<div className="min-h-screen bg-white dark:bg-gray-900">
			<Navbar />
			{/* Main Content */}
			<div className="max-w-7xl mx-auto px-6 py-4 pb-20">
				<div className="flex flex-col items-start justify-between gap-4 lg:flex-row lg:items-center">
					<div>
						<h2 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">My Tickets</h2>
						<p className="mt-1 text-sm text-gray-600 dark:text-gray-300">View your upcoming and past bookings</p>
					</div>
					<div className="flex w-full flex-col gap-4 lg:w-auto lg:flex-row lg:items-center lg:gap-3">
						<div className="inline-flex items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800 p-1 ring-1 ring-gray-200 dark:ring-gray-600 h-10">
							{['All', 'Upcoming', 'Past'].map((tab) => (
								<button
									key={tab}
									onClick={() => setActiveTab(tab)}
									className={`${activeTab === tab ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow' : 'text-gray-600 dark:text-gray-400 md:hover:text-gray-900 dark:md:hover:text-white'} rounded-full px-4 py-1 text-sm font-semibold transition h-8 flex items-center`}
								>
									{tab}
								</button>
							))}
						</div>
						<div className="relative">
							<div className="absolute inset-y-0 left-4 flex items-center z-10">
								<MagnifyingGlassIcon className="h-4 w-4 text-gray-400 dark:text-gray-500" />
							</div>
							<input
								type="search"
								value={search}
								onChange={(e) => setSearch(e.target.value)}
								placeholder="Search by movie, cinema, code"
								className="w-full pl-10 pr-4 py-2 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-gray-200 placeholder-gray-500 dark:placeholder-gray-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all duration-300 text-sm lg:w-72 h-10"
							/>
						</div>
					</div>
				</div>

				{/* Main Content */}
				<div className="mt-8">
			{isFetchingticketsDone ? (
				<>
					{tickets.length === 0 ? (
						<div className="grid grid-cols-1 gap-5">
							<div className="col-span-full mt-6 flex flex-col items-center justify-center gap-4 rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 p-10 text-center">
								<div className="text-6xl">🎟️</div>
								<p className="text-lg font-semibold text-gray-900 dark:text-white">No tickets yet</p>
								<p className="max-w-md text-sm text-gray-600 dark:text-gray-400">You haven't purchased any tickets. <br/>Explore movies and book your first show.</p>
								<Link to="/" className="rounded-xl bg-cyan-600 px-4 py-2 text-sm font-semibold text-white shadow transition md:hover:bg-cyan-700">Browse Movies</Link>
							</div>
						</div>
					) : (
						<div className="grid grid-cols-1 gap-5">
							{filtered.map((ticket, index) => {
								// Handle deleted showtimes for status calculation
								let ticketStatus = 'Upcoming'
								let statusColors = 'bg-green-100 text-green-800 border border-green-200 dark:bg-green-900 dark:text-green-200 dark:border-green-700'
								
								if (ticket.showtime?.showtime) {
									const showtimeDate = new Date(ticket.showtime.showtime)
									const movieLength = ticket.showtime?.movie?.length || 120 // Default to 120 minutes if no length
									const movieEndTime = new Date(showtimeDate.getTime() + (movieLength + 10) * 60 * 1000) // Movie duration + 10 minutes
									const currentTime = new Date()
									const hasStarted = showtimeDate <= currentTime
									const hasFinished = movieEndTime < currentTime
									
									if (hasFinished) {
										ticketStatus = 'Finished'
										statusColors = 'bg-gray-100 text-gray-800 border border-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-600'
									} else if (hasStarted) {
										ticketStatus = 'Started'
										statusColors = 'bg-yellow-100 text-yellow-800 border border-yellow-200 dark:bg-yellow-900 dark:text-yellow-200 dark:border-yellow-700'
									}
								} else {
									// If showtime is deleted, mark as finished/past
									ticketStatus = 'Showtime Deleted'
									statusColors = 'bg-red-100 text-red-800 border border-red-200 dark:bg-red-900 dark:text-red-200 dark:border-red-700'
								}
								
								return (
									<div key={ticket.bookingId || index} className="group relative rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 cursor-pointer transition duration-300 md:hover:bg-gray-100 dark:md:hover:bg-gray-700">
										<div 
											className="relative overflow-hidden rounded-xl"
											onClick={() => navigate(`/ticket/${ticket.bookingId}`)}
										>
											
											{/* Booking Info */}
											<div className="px-4 pt-4 pb-2">
												<div className="flex items-center justify-between">
													<div className="flex items-center gap-x-2">
														<span className="text-xs text-gray-600 dark:text-gray-400">Booked on:</span>
														<span className="text-xs text-gray-900 dark:text-white font-medium">
															{(ticket.bookingDate && ticket.bookingDate !== null && ticket.bookingDate !== undefined) 
																? `${new Date(ticket.bookingDate).toLocaleDateString()} at ${new Date(ticket.bookingDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` 
																: 'N/A'
															}
														</span>
													</div>
													
													{/* 3-Dot Menu */}
													<div className="dropdown-container">
														<div className="relative">
															<button
																onClick={(e) => {
																	e.stopPropagation()
																	setOpenDropdown(openDropdown === ticket.bookingId ? null : ticket.bookingId)
																}}
																className="flex items-center justify-center w-7 h-7 rounded-full bg-gray-200 dark:bg-gray-600 border border-gray-300 dark:border-gray-500 transition-colors md:hover:bg-gray-300 dark:md:hover:bg-gray-500"
															>
																<svg className="w-3.5 h-3.5 text-gray-600 dark:text-gray-300" fill="currentColor" viewBox="0 0 20 20">
																	<path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
																</svg>
															</button>
															
															{/* Dropdown Menu */}
															{openDropdown === ticket.bookingId && (
																<div className="absolute right-0 top-8 w-40 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 shadow-xl z-20">
																	<div className="py-1">
																		<button
																			onClick={(e) => {
																				e.stopPropagation()
																				shareTicket(ticket)
																				setOpenDropdown(null)
																			}}
																			className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
																		>
																			<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
																				<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
																			</svg>
																			Share
																		</button>
																		<button
																			onClick={(e) => {
																				e.stopPropagation()
																				downloadTicket(ticket)
																				setOpenDropdown(null)
																			}}
																			className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
																		>
																			<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
																				<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
																			</svg>
																			Download
																		</button>
																		<button
																			onClick={(e) => {
																				e.stopPropagation()
																				handleDeleteTicket(ticket.bookingId)
																				setOpenDropdown(null)
																			}}
																			disabled={deletingTicket === ticket.bookingId}
																			className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-600 dark:text-red-400 md:hover:bg-red-50 dark:md:hover:bg-red-900/20 transition-colors disabled:opacity-50"
																		>
																			{deletingTicket === ticket.bookingId ? (
																				<>
																					<svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
																						<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
																					</svg>
																					Deleting...
																				</>
																			) : (
																				<>
																					<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
																						<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
																					</svg>
																					Delete
																				</>
																			)}
																		</button>
																	</div>
																</div>
															)}
														</div>
													</div>
												</div>
											</div>
											
											{/* Main Content */}
											<div className="px-4 pb-4">
												{/* Desktop Layout - Side by side */}
												<div className="hidden sm:flex gap-4">
													{/* Left Section - Poster and Info */}
													<div className="flex gap-4">
														<div className="flex-shrink-0">
															<img 
																src={ticket.showtime?.movie?.img || '/placeholder-movie.jpg'} 
																alt={ticket.showtime?.movie?.name || 'Deleted Movie'} 
																className="w-20 h-28 object-cover rounded-lg shadow-lg" 
															/>
														</div>
														<div className="flex flex-col justify-between flex-grow">
															<div>
																<h3 className="truncate text-lg font-semibold text-gray-900 dark:text-white sm:text-xl mb-1">
																	{ticket.showtime?.movie?.name || 'Movie Deleted'}
																</h3>
																<p className="text-xs text-gray-600 dark:text-gray-400 mb-2">
																	{ticket.showtime?.screen?.cinema?.name || 'Cinema N/A'} • Screen {ticket.showtime?.screen?.number || 'N/A'}
																</p>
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

													{/* Right Section - Showtime (Desktop) */}
													<div className="flex-1 flex justify-end">
														<div className="text-right">
															<p className="text-[10px] uppercase tracking-wider text-gray-600 dark:text-gray-400">Showtime</p>
															<p className="text-lg font-bold text-gray-900 dark:text-white sm:text-xl">
																{ticket.showtime?.showtime ? 
																	`${new Date(ticket.showtime.showtime).getHours().toString().padStart(2, '0')}:${new Date(ticket.showtime.showtime).getMinutes().toString().padStart(2, '0')}` :
																	'Time N/A'
																}
															</p>
															<p className="text-xs text-gray-600 dark:text-gray-400 whitespace-nowrap">
																{ticket.showtime?.showtime ? 
																	`${new Date(ticket.showtime.showtime).toLocaleString('default', { weekday: 'short' })}, ${new Date(ticket.showtime.showtime).getDate()} ${new Date(ticket.showtime.showtime).toLocaleString('default', { month: 'short' })}` :
																	'Date N/A'
																}
															</p>
														</div>
													</div>
												</div>

												{/* Mobile Layout - Stacked */}
												<div className="sm:hidden space-y-4">
													{/* Poster and Info */}
													<div className="flex gap-4">
														<div className="flex-shrink-0">
															<img 
																src={ticket.showtime?.movie?.img || '/placeholder-movie.jpg'} 
																alt={ticket.showtime?.movie?.name || 'Deleted Movie'} 
																className="w-20 h-28 object-cover rounded-lg shadow-lg" 
															/>
														</div>
														<div className="flex flex-col justify-between flex-grow">
															<div>
																<h3 className="truncate text-lg font-semibold text-gray-900 dark:text-white mb-1">
																	{ticket.showtime?.movie?.name || 'Movie Deleted'}
																</h3>
																<p className="text-xs text-gray-600 dark:text-gray-400 mb-2">
																	{ticket.showtime?.screen?.cinema?.name || 'Cinema N/A'} • Screen {ticket.showtime?.screen?.number || 'N/A'}
																</p>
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

													{/* Showtime Section (Mobile - Below) */}
													<div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-700">
														<div className="text-center">
															<p className="text-xs text-gray-600 dark:text-gray-400">
																<span className="font-bold text-gray-900 dark:text-white">
																	{ticket.showtime?.showtime ? 
																		`${new Date(ticket.showtime.showtime).getHours().toString().padStart(2, '0')}:${new Date(ticket.showtime.showtime).getMinutes().toString().padStart(2, '0')}` :
																		'Time N/A'
																	}
																</span>
																<span className="mx-2">•</span>
																<span>
																	{ticket.showtime?.showtime ? 
																		`${new Date(ticket.showtime.showtime).toLocaleString('default', { weekday: 'short' })}, ${new Date(ticket.showtime.showtime).getDate()} ${new Date(ticket.showtime.showtime).toLocaleString('default', { month: 'short' })}` :
																		'Date N/A'
																	}
																</span>
															</p>
														</div>
													</div>
												</div>
											</div>

											{/* Separator */}
											<div className="relative mx-4 mb-3 mt-0 h-3">
												<div className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t border-dashed border-gray-300 dark:border-gray-600" />
											</div>

											{/* Bottom Section - Status and Actions */}
											<div className="flex items-center justify-between px-4 pb-4">
												<span className={`px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider ${statusColors}`}>
													{ticketStatus}
												</span>
												<div className="flex items-center gap-3">
													<button 
														onClick={(e) => {
															e.stopPropagation()
															navigate(`/ticket/${ticket.bookingId}`)
														}}
														className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400 md:hover:text-gray-900 dark:md:hover:text-white transition-colors"
													>
														<span>View Details</span>
														<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
															<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
														</svg>
													</button>
												</div>
											</div>
										</div>
									</div>
								)
							})}
							{filtered.length === 0 && (
								<div className="col-span-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 p-6 text-center text-sm text-gray-600 dark:text-gray-400">No results. Try a different filter or search.</div>
							)}
						</div>
					)}
				</>
			) : (
				<div className="grid grid-cols-1 gap-5">
					<ShimmerLoading variant="tickets" count={6} />
				</div>
			)}
				</div>
		</div>
		</div>
	)
}

export default Tickets
