import { useParams, useNavigate } from 'react-router-dom'
import { useContext, useEffect, useState } from 'react'
import { AuthContext } from '../context/AuthContext'
import { toast } from 'react-toastify'
import { ArrowDownTrayIcon, ShareIcon, ChevronLeftIcon } from '@heroicons/react/24/outline'
import Navbar from '../components/Navbar'
import MovieCard from '../components/MovieCard'
import ShimmerLoading from '../components/ShimmerLoading'
import { createTicketImage } from '../utils/ticketImageGenerator'

const TicketDetails = () => {
	const { ticketId } = useParams()
	const navigate = useNavigate()
	const { auth, api } = useContext(AuthContext)
	const [ticket, setTicket] = useState(null)
	const [loading, setLoading] = useState(true)
	const [copiedStates, setCopiedStates] = useState({
		bookingId: false,
		bookingCode: false,
		transactionId: false
	})

	// Copy to clipboard function
	const copyToClipboard = async (text, label, key) => {
		try {
			await navigator.clipboard.writeText(text)
			toast.success(`${label} copied to clipboard!`, {
				position: 'top-center',
				autoClose: 2000
			})
			if (key) {
				setCopiedStates(prev => ({ ...prev, [key]: true }))
				setTimeout(() => {
					setCopiedStates(prev => ({ ...prev, [key]: false }))
				}, 2000)
			}
		} catch (error) {
			// Fallback for older browsers
			const textArea = document.createElement('textarea')
			textArea.value = text
			document.body.appendChild(textArea)
			textArea.select()
			document.execCommand('copy')
			document.body.removeChild(textArea)
			toast.success(`${label} copied to clipboard!`, {
				position: 'top-center',
				autoClose: 2000
			})
			if (key) {
				setCopiedStates(prev => ({ ...prev, [key]: true }))
				setTimeout(() => {
					setCopiedStates(prev => ({ ...prev, [key]: false }))
				}, 2000)
			}
		}
	}

	// Download ticket function - using same image as sharing
	const downloadTicket = async () => {
		if (!ticket) {
			toast.error('Ticket data not available')
			return
		}

		try {
			const canvas = await createTicketImage(ticket)

			// Convert canvas to blob and download
			canvas.toBlob((blob) => {
				if (!blob) {
					toast.error('Failed to generate ticket image')
					return
				}

				downloadImage(canvas, `ticket_${ticket.bookingId || 'booking'}.png`)
				toast.success('Ticket downloaded successfully!', {
					position: 'top-center',
					autoClose: 2000
				})
			}, 'image/png')
		} catch (error) {
			console.error('Error creating ticket image for download:', error)
			toast.error('Failed to generate ticket image')
		}
	}


	// Share ticket as custom image
	const shareTicket = async () => {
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

	// Helper function to download image
	const downloadImage = (canvas, filename) => {
		const link = document.createElement('a')
		link.download = filename
		// Use maximum quality PNG (quality parameter doesn't apply to PNG, but ensuring best format)
		link.href = canvas.toDataURL('image/png', 1.0)
		document.body.appendChild(link)
		link.click()
		document.body.removeChild(link)
	}

	useEffect(() => {
		// Scroll to top when component mounts
		window.scrollTo(0, 0)
		
		const fetchTicketDetails = async () => {
			const fetchStart = Date.now()
			try {
				setLoading(true)
				const response = await api.get('/auth/tickets')
				
				const userTickets = response.data.data.tickets
				const foundTicket = userTickets.find((t) => t.bookingId === ticketId)
				
				if (foundTicket) {
					setTicket(foundTicket)
				} else {
					navigate('/ticket')
				}
			} catch (error) {
				console.error(error)
				navigate('/ticket')
			} finally {
				const elapsed = Date.now() - fetchStart
				const delay = Math.max(0, 750 - elapsed)
				setTimeout(() => setLoading(false), delay)
			}
		}

		if (auth.token) {
			fetchTicketDetails()
		}
	}, [ticketId, auth.token, navigate])

	if (loading) {
		return (
			<div className="min-h-screen bg-white dark:bg-gray-900 text-gray-900 dark:text-white">
				<Navbar />
				
				{/* Header with Back Button */}
				<div className="mx-auto max-w-7xl px-6 py-4">
					{/* Back Button */}
					<button
						onClick={() => navigate('/ticket')}
						className="mb-4 flex items-center gap-2 text-gray-600 dark:text-gray-300 md:hover:text-cyan-600 dark:md:hover:text-cyan-400 transition-colors duration-300"
					>
						<ChevronLeftIcon className="h-5 w-5" />
						<span className="text-sm font-medium">Back</span>
					</button>

					{/* Shimmer Content */}
					<ShimmerLoading variant="ticket-details" />
				</div>
			</div>
		)
	}

	if (!ticket) {
		return (
			<div className="flex min-h-screen flex-col bg-white dark:bg-gray-900">
				<Navbar />
				<div className="flex-1 flex items-center justify-center">
					<p className="text-gray-900 dark:text-white">Ticket not found</p>
				</div>
			</div>
		)
	}

	const showtimeDate = ticket.showtime?.showtime ? new Date(ticket.showtime.showtime) : null
	const movieLength = ticket.showtime?.movie?.length || null
	const movieEndTime = showtimeDate && movieLength ? new Date(showtimeDate.getTime() + (movieLength + 10) * 60 * 1000) : null
	const currentTime = new Date()
	const hasStarted = showtimeDate ? showtimeDate <= currentTime : false
	const hasFinished = movieEndTime ? movieEndTime < currentTime : false

	let ticketStatus = 'Upcoming'

	if (!ticket.showtime?.showtime) {
		// If showtime is deleted
		ticketStatus = 'Showtime Deleted'
	} else if (hasFinished) {
		ticketStatus = 'Finished'
	} else if (hasStarted) {
		ticketStatus = 'Started'
	}

	// Get payment details from ticket
	const paymentInfo = ticket.payment || {}
	const totalSeats = ticket.seats.length
	const totalAmount = paymentInfo.amount || 0
	const seatPrice = totalSeats > 0 ? totalAmount / totalSeats : 0
	
	// Calculate breakdown (assuming some standard fees if not stored separately)
	const subtotal = seatPrice * totalSeats
	const convenienceFee = totalAmount > subtotal ? (totalAmount - subtotal) * 0.7 : 0
	const taxes = totalAmount > subtotal ? (totalAmount - subtotal) * 0.3 : 0

	return (
		<div className="min-h-screen bg-white dark:bg-gray-900 text-gray-900 dark:text-white">
			<Navbar />
			
			{/* Header */}
			<div className="mx-auto max-w-7xl px-6 py-4">
				{/* Back Button */}
				<button
					onClick={() => navigate('/ticket')}
					className="mb-4 flex items-center gap-2 text-gray-600 dark:text-gray-300 md:hover:text-cyan-600 dark:md:hover:text-cyan-400 transition-colors duration-300"
				>
					<ChevronLeftIcon className="h-5 w-5" />
					<span className="text-sm font-medium">Back</span>
				</button>

				<div className="text-center">
					<div className="relative mb-2">
						<h1 className="text-4xl font-bold text-green-600 dark:text-green-400 flex items-start justify-center gap-3 flex-wrap">
							<div className="flex items-center gap-2 flex-shrink-0">
								<svg className="h-10 w-10 text-green-600 dark:text-green-400" fill="currentColor" viewBox="0 0 20 20">
									<path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
								</svg>
								<span className="whitespace-nowrap">Booking</span>
							</div>
							<span>Confirmed</span>
						</h1>
					</div>
					<p className="text-gray-600 dark:text-gray-400 text-lg">
						Booked on {(ticket.bookingDate && ticket.bookingDate !== null && ticket.bookingDate !== undefined) 
							? `${new Date(ticket.bookingDate).toLocaleDateString()} at ${new Date(ticket.bookingDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` 
							: 'N/A'
						}
					</p>
				</div>
			</div>

			{/* Main Content */}
			<div className="mx-auto max-w-7xl px-6 pb-20">
				<div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
					
					{/* Left Column - Movie & Show Info */}
					<div className="lg:col-span-2 space-y-6">
						
						{/* Movie Details Card - Similar to Booking Page */}
						<div className="rounded-2xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
							<div className="relative p-6 sm:p-8">
								{ticket.showtime?.movie && (
									<MovieCard movie={ticket.showtime.movie} showButton={false} auth={auth} />
								)}
							</div>
						</div>

						{/* Seats Info */}
						<div className="rounded-3xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
							<div className="p-8">

								{/* Venue Info */}
								<div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8 p-6 rounded-2xl bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600">
									<div className="text-center">
										<div className="flex items-center justify-center gap-2 mb-2">
											<svg className="h-5 w-5 text-cyan-600 dark:text-cyan-400" fill="currentColor" viewBox="0 0 20 20">
												<path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
											</svg>
											<span className="text-sm font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Venue</span>
										</div>
										<p className="text-gray-900 dark:text-gray-100 font-bold text-lg">{ticket.showtime?.screen?.cinema?.name || 'Cinema N/A'}, {ticket.showtime?.screen?.cinema?.location || 'N/A'}</p>
										<p className="text-gray-600 dark:text-gray-400 text-sm">Screen {ticket.showtime?.screen?.number || 'N/A'}</p>
									</div>

									<div className="text-center">
										<div className="flex items-center justify-center gap-2 mb-2">
											<svg className="h-5 w-5 text-cyan-600 dark:text-cyan-400" fill="currentColor" viewBox="0 0 20 20">
												<path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
											</svg>
											<span className="text-sm font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Show Date & Time</span>
										</div>
										<p className="text-gray-900 dark:text-gray-100 font-bold text-lg">
											{showtimeDate ? 
												`${showtimeDate.getHours().toString().padStart(2, '0')}:${showtimeDate.getMinutes().toString().padStart(2, '0')}` :
												'Time N/A'
											}
										</p>
										<p className="text-gray-600 dark:text-gray-400 text-sm">
											{showtimeDate ? 
												`${showtimeDate.toLocaleString('default', { weekday: 'short', month: 'short', day: 'numeric' })}` :
												'Date N/A'
											}
										</p>
									</div>

									<div className="text-center">
										<div className="flex items-center justify-center gap-2 mb-2">
											<svg className="h-5 w-5 text-cyan-600 dark:text-cyan-400" fill="currentColor" viewBox="0 0 20 20">
												<path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
											</svg>
											<span className="text-sm font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Duration</span>
										</div>
										<p className="text-gray-900 dark:text-gray-100 font-bold text-lg">{movieLength ? `${movieLength} min` : 'N/A'}</p>
										<p className="text-gray-600 dark:text-gray-400 text-sm">
											{movieEndTime ? 
												`Ends at ${movieEndTime.getHours().toString().padStart(2, '0')}:${movieEndTime.getMinutes().toString().padStart(2, '0')}` :
												'End time N/A'
											}
										</p>
									</div>
								</div>

								{/* Booking Details */}
								<div className="mb-8">
									<h4 className="text-gray-900 dark:text-gray-100 font-semibold mb-4 flex items-center gap-2">
										<svg className="h-5 w-5 text-cyan-600 dark:text-cyan-400" fill="currentColor" viewBox="0 0 20 20">
											<path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
										</svg>
										Booking Information
									</h4>
									<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
										<div className="flex flex-col [@media(min-width:820px)]:flex-row [@media(min-width:820px)]:justify-between [@media(min-width:820px)]:items-center p-4 rounded-xl bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600">
											<div className="flex flex-col [@media(min-width:820px)]:flex-row [@media(min-width:820px)]:items-center">
												<div className="flex items-center justify-between [@media(min-width:820px)]:justify-start">
													<span className="text-gray-600 dark:text-gray-300 text-sm">Booking ID:</span>
													<button 
														onClick={() => copyToClipboard(ticket.bookingId || '', 'Booking ID', 'bookingId')}
														className={`[@media(min-width:820px)]:hidden p-1 rounded transition-colors ${
															copiedStates.bookingId
																? 'text-green-600 dark:text-green-400'
																: 'text-cyan-600 dark:text-cyan-400 hover:text-cyan-700 dark:hover:text-cyan-300'
														} ml-2`}
														title="Copy Booking ID"
													>
														{copiedStates.bookingId ? (
															<svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
																<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
															</svg>
														) : (
															<svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
																<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
															</svg>
														)}
													</button>
												</div>
												<span className="text-gray-900 dark:text-gray-100 font-mono font-bold mt-1 [@media(min-width:820px)]:mt-0 [@media(min-width:820px)]:ml-2">{ticket.bookingId || 'N/A'}</span>
											</div>
											<button 
												onClick={() => copyToClipboard(ticket.bookingId || '', 'Booking ID', 'bookingId')}
												className={`hidden [@media(min-width:820px)]:block p-1 rounded transition-colors ${
													copiedStates.bookingId
														? 'text-green-600 dark:text-green-400'
														: 'text-cyan-600 dark:text-cyan-400 hover:text-cyan-700 dark:hover:text-cyan-300'
												}`}
												title="Copy Booking ID"
											>
												{copiedStates.bookingId ? (
													<svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
														<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
													</svg>
												) : (
													<svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
														<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
													</svg>
												)}
											</button>
										</div>

										<div className="flex justify-between items-center p-4 rounded-xl bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600">
											<div>
												<span className="text-gray-600 dark:text-gray-300 text-sm">Booking Code:</span>
												<span className="text-gray-900 dark:text-gray-100 font-mono font-bold ml-2">{ticket.bookingCode || 'N/A'}</span>
											</div>
											<button 
												onClick={() => copyToClipboard(ticket.bookingCode || '', 'Booking Code', 'bookingCode')}
												className={`p-1 rounded transition-colors ${
													copiedStates.bookingCode
														? 'text-green-600 dark:text-green-400'
														: 'text-cyan-600 dark:text-cyan-400 hover:text-cyan-700 dark:hover:text-cyan-300'
												}`}
												title="Copy Booking Code"
											>
												{copiedStates.bookingCode ? (
													<svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
														<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
													</svg>
												) : (
													<svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
														<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
													</svg>
												)}
											</button>
										</div>
									</div>
								</div>

								{/* Seats Section */}
								<div>
									<p className="text-gray-900 dark:text-gray-100 mb-3">Selected Seats ({totalSeats} {totalSeats === 1 ? 'seat' : 'seats'})</p>
									<div className="flex flex-wrap gap-2">
										{ticket.seats.map((seat, idx) => (
											<div key={idx} className="group relative">
												<div className="px-4 py-3 rounded-xl bg-cyan-100 dark:bg-cyan-900 border border-cyan-300 dark:border-cyan-600 text-cyan-900 dark:text-cyan-100 font-bold">
													{seat.row}{seat.number}
												</div>
											</div>
										))}
									</div>
								</div>
							</div>
						</div>
					</div>

					{/* Right Column - Payment Info */}
					<div className="space-y-6">

						{/* Price Breakdown */}
						<div className="rounded-3xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
							<div className="p-6">
								<h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-6 flex items-center gap-3">
									<svg className="h-5 w-5 text-green-600 dark:text-green-400" fill="currentColor" viewBox="0 0 20 20">
										<path d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zM14 6a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2V8a2 2 0 012-2h6zM4 14a2 2 0 002 2h8a2 2 0 002-2v-2H4v2z" />
									</svg>
									Payment Details
								</h3>
								<div className="space-y-4">
									<div className="flex justify-between items-center py-2">
										<span className="text-gray-600 dark:text-gray-300">Ticket Price × {totalSeats}</span>
										<span className="text-gray-900 dark:text-gray-100 font-semibold">₹{subtotal.toFixed(2)}</span>
									</div>
									{convenienceFee > 0 && (
										<div className="flex justify-between items-center py-2">
											<span className="text-gray-600 dark:text-gray-300">Convenience Fee</span>
											<span className="text-gray-900 dark:text-gray-100 font-semibold">₹{convenienceFee.toFixed(2)}</span>
										</div>
									)}
									{taxes > 0 && (
										<div className="flex justify-between items-center py-2">
											<span className="text-gray-600 dark:text-gray-300">Taxes & Fees</span>
											<span className="text-gray-900 dark:text-gray-100 font-semibold">₹{taxes.toFixed(2)}</span>
										</div>
									)}
									<div className="border-t border-gray-200 dark:border-gray-600 pt-4">
										<div className="flex justify-between items-center">
											<span className="text-gray-900 dark:text-gray-100 font-bold text-lg">Total Paid</span>
											<span className="text-green-600 dark:text-green-400 font-bold text-2xl">₹{totalAmount.toFixed(2)}</span>
										</div>
									</div>
									
									{/* Payment Method & Status */}
									{(paymentInfo.paymentMethod || paymentInfo.provider || paymentInfo.transactionId || paymentInfo.status) && (
										<div className="border-t border-gray-200 dark:border-gray-600 pt-4 space-y-3">
											{(paymentInfo.paymentMethod || paymentInfo.provider) && (
												<div className="flex justify-between items-center">
													<span className="text-gray-600 dark:text-gray-300">Payment Method</span>
													<span className="text-gray-900 dark:text-gray-100 font-semibold capitalize">
														{paymentInfo.paymentMethod || paymentInfo.provider || 'Card'}
													</span>
												</div>
											)}
											{paymentInfo.transactionId && (
												<div className="flex justify-between items-start">
													<span className="text-gray-600 dark:text-gray-300 flex-shrink-0 mr-4">Transaction ID</span>
													<div className="flex items-center justify-end space-x-2 flex-1 min-w-0">
														<span className="text-gray-900 dark:text-gray-100 font-mono text-sm truncate max-w-[120px] sm:max-w-[200px]">
															{paymentInfo.transactionId}
														</span>
														<button
															onClick={() => copyToClipboard(paymentInfo.transactionId, 'Transaction ID', 'transactionId')}
															className={`p-1 rounded transition-colors ${
																copiedStates.transactionId
																	? 'text-green-600 dark:text-green-400'
																	: 'text-cyan-600 dark:text-cyan-400 hover:text-cyan-700 dark:hover:text-cyan-300'
															}`}
															title="Copy Transaction ID"
														>
															{copiedStates.transactionId ? (
																<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
																	<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
																</svg>
															) : (
																<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
																	<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
																</svg>
															)}
														</button>
													</div>
												</div>
											)}
											{paymentInfo.status && (
												<div className="flex justify-between items-center">
													<span className="text-gray-600 dark:text-gray-300 flex-shrink-0 mr-4">Payment Status</span>
													<span className={`font-semibold capitalize flex-shrink-0 ${
														paymentInfo.status === 'successful' ? 'text-green-600 dark:text-green-400' :
														paymentInfo.status === 'pending' ? 'text-yellow-600 dark:text-yellow-400' : 'text-red-600 dark:text-red-400'
													}`}>
														{paymentInfo.status === 'successful' ? 'Successful' : paymentInfo.status}
													</span>
												</div>
											)}
											{paymentInfo.paidAt && (
												<div className="flex justify-between items-start">
													<span className="text-gray-600 dark:text-gray-300 flex-shrink-0 mr-4">Payment Date</span>
													<span className="text-gray-900 dark:text-gray-100 text-sm flex-1 min-w-0 break-words text-right">
														{new Date(paymentInfo.paidAt).toLocaleDateString()} at {new Date(paymentInfo.paidAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
													</span>
												</div>
											)}
										</div>
									)}
								</div>
							</div>
						</div>

						{/* Action Buttons */}
						<div className="space-y-3">
							<button 
								onClick={downloadTicket}
								className="w-full py-4 px-6 rounded-2xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-lg transition-colors flex items-center justify-center gap-2"
							>
								<ArrowDownTrayIcon className="w-5 h-5" />
								Download Ticket
							</button>
							<button 
								onClick={shareTicket}
								className="w-full py-4 px-6 rounded-2xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-900 dark:text-gray-100 font-semibold border border-gray-300 dark:border-gray-600 transition-colors flex items-center justify-center gap-2"
							>
								<ShareIcon className="w-5 h-5" />
								Share Ticket
							</button>
						</div>
					</div>
				</div>
			</div>
		</div>
	)
}

export default TicketDetails
