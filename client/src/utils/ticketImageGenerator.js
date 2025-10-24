// Utility function to load images for Canvas
const loadImage = (src) => {
	return new Promise((resolve, reject) => {
		const img = new Image()
		img.crossOrigin = 'anonymous'
		img.onload = () => resolve(img)
		img.onerror = reject
		img.src = src
	})
}

// Create custom ticket image using Canvas API
export const createTicketImage = async (ticket) => {
	const canvas = document.createElement('canvas')
	const ctx = canvas.getContext('2d')
	
	// Calculate dynamic width based on "BOOKING CONFIRMED" text + 15% padding on each side (5% more)
	ctx.font = 'bold 32px Arial'
	const bookingConfirmedWidth = ctx.measureText('BOOKING CONFIRMED').width
	const paddingPercentage = 0.15 // 15% on each side (increased from 10%)
	const totalPadding = bookingConfirmedWidth * (paddingPercentage * 2) // 30% total
	const width = bookingConfirmedWidth + totalPadding
	
	// Adjust height: more space at top, less at bottom
	const estimatedContentHeight = 780 // Reduced from 800 to decrease bottom margin
	const height = estimatedContentHeight
	
	canvas.width = width
	canvas.height = height
	
	// Create gradient background matching ticket details page (cyan-950 via slate-900 to blue-900)
	const gradient = ctx.createLinearGradient(0, 0, width, height)
	gradient.addColorStop(0, '#0e7490') // cyan-700 (darker cyan for gradient start)
	gradient.addColorStop(0.5, '#0f172a') // slate-900
	gradient.addColorStop(1, '#1e3a8a') // blue-900
	ctx.fillStyle = gradient
	ctx.fillRect(0, 0, width, height)
	
	// Add some decorative elements with purple tint
	ctx.fillStyle = 'rgba(255, 255, 255, 0.15)'
	ctx.fillRect(0, 0, width, 8)
	ctx.fillRect(0, height - 8, width, 8)
	
	// Set text properties
	ctx.fillStyle = '#ffffff'
	ctx.textAlign = 'center'
	
	let y = 70 // Increased top margin from 50 to 70
	
	// Title with tick icon on the same line before "BOOKING CONFIRMED"
	const iconSize = 36
	
	// Measure text to position icon correctly
	ctx.font = 'bold 32px Arial'
	const titleText = 'BOOKING CONFIRMED'
	const titleWidth = ctx.measureText(titleText).width
	
	// Calculate positions to center the icon + text together
	const totalWidth = iconSize + 15 + titleWidth // icon + gap + text
	const startX = (width - totalWidth) / 2
	
	// Position icon on the left
	const iconX = startX + iconSize / 2
	const iconY = y - 8 // Align with text baseline
	
	// Draw circle background - bright cyan for better contrast on cyan-blue background
	ctx.fillStyle = '#06b6d4' // cyan-500 (bright cyan for blue background)
	ctx.beginPath()
	ctx.arc(iconX, iconY, iconSize / 2, 0, 2 * Math.PI)
	ctx.fill()
	
	// Draw checkmark path
	ctx.strokeStyle = '#ffffff'
	ctx.lineWidth = 3.5
	ctx.lineCap = 'round'
	ctx.lineJoin = 'round'
	
	// Checkmark (scaled up)
	ctx.beginPath()
	ctx.moveTo(iconX - 8, iconY)
	ctx.lineTo(iconX - 3, iconY + 6)
	ctx.lineTo(iconX + 9, iconY - 6)
	ctx.stroke()
	
	// Position text to the right of icon - bright cyan to match circle
	const textX = startX + iconSize + 15
	ctx.fillStyle = '#06b6d4' // bright cyan to match circle background
	ctx.textAlign = 'left'
	ctx.fillText(titleText, textX, y)
	
	// Reset text alignment and move down
	ctx.textAlign = 'center'
	y += 60
	
	// Movie section - dynamic centering that measures actual content
	const movieSectionStartY = y
	let movieSectionHeight = 0
	
	// Define dimensions - slightly larger poster
	const posterWidth = 90 // Increased from 80 to 90
	const posterHeight = 135 // Increased from 120 to 135 (maintaining aspect ratio)
	const gapBetweenPosterAndText = 20
	
	// Measure all text content to calculate actual widths needed
	const movieName = ticket.showtime?.movie?.name || 'Movie Deleted'
	
	// Measure movie name
	ctx.font = 'bold 24px Arial'
	const movieNameWidth = ctx.measureText(movieName).width
	
	// Measure "SHOW DATE & TIME" heading
	ctx.font = 'bold 14px Arial'
	const headingWidth = ctx.measureText('SHOW DATE & TIME').width
	
	// Measure date and time
	let dateWidth = 0
	let timeWidth = 0
	ctx.font = '16px Arial'
	if (ticket.showtime?.showtime) {
		const showDate = new Date(ticket.showtime.showtime)
		const dateStr = showDate.toLocaleDateString('en-GB', { 
			weekday: 'short', 
			day: 'numeric', 
			month: 'short' 
		})
		const timeStr = `${showDate.getHours().toString().padStart(2, '0')}:${showDate.getMinutes().toString().padStart(2, '0')}`
		dateWidth = ctx.measureText(dateStr).width
		timeWidth = ctx.measureText(timeStr).width
	}
	
	// Find the maximum text width needed
	const maxTextWidth = Math.max(movieNameWidth, headingWidth, dateWidth, timeWidth)
	
	// Calculate total section width: poster + gap + actual text width
	const totalActualWidth = posterWidth + gapBetweenPosterAndText + maxTextWidth
	
	// Calculate starting position to center this actual content
	const canvasCenter = width / 2
	const sectionStartX = canvasCenter - (totalActualWidth / 2)
	
	// Position poster at the calculated start
	const posterX = sectionStartX
	
	// Try to load and draw movie poster
	let posterDrawn = false
	if (ticket.showtime?.movie?.img) {
		try {
			const posterImg = await loadImage(ticket.showtime.movie.img)
			
			// Draw poster with rounded corners effect
			ctx.save()
			ctx.beginPath()
			ctx.roundRect(posterX, y, posterWidth, posterHeight, 8)
			ctx.clip()
			ctx.drawImage(posterImg, posterX, y, posterWidth, posterHeight)
			ctx.restore()
			
			// Add border
			ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)'
			ctx.lineWidth = 2
			ctx.beginPath()
			ctx.roundRect(posterX, y, posterWidth, posterHeight, 8)
			ctx.stroke()
			
			movieSectionHeight = posterHeight
			posterDrawn = true
		} catch (error) {
			console.log('Could not load movie poster:', error)
		}
	}
	
	// Position text exactly after poster + gap
	const textStartX = posterX + posterWidth + gapBetweenPosterAndText
	let textY = y + 20
	
	// Movie name
	ctx.textAlign = 'left'
	ctx.font = 'bold 24px Arial'
	ctx.fillStyle = '#ffffff'
	ctx.fillText(movieName, textStartX, textY)
	textY += 30
	
	// Duration and Rating info below movie name
	ctx.font = '14px Arial'
	ctx.fillStyle = '#ffffff' // white color for runtime and age rating
	const movieLength = ticket.showtime?.movie?.length || null
	const movieRating = ticket.showtime?.movie?.ageRating
	
	let movieInfo = movieRating ? movieRating : 'Rating N/A'
	if (movieLength) {
		movieInfo += ` • ${movieLength} mins`
	}
	ctx.fillText(movieInfo, textStartX, textY)
	textY += 40
	
	// Show Date & Time heading
	ctx.font = 'bold 14px Arial'
	ctx.fillStyle = '#06b6d4' // cyan-500 - brighter cyan for headings on cyan-blue background
	ctx.fillText('SHOW DATE & TIME', textStartX, textY)
	textY += 25
	
	// Date first, then time
	ctx.font = '20px Arial'
	ctx.fillStyle = '#f1f5f9' // slate-100 - very light for better contrast on purple
	if (ticket.showtime?.showtime) {
		const showDate = new Date(ticket.showtime.showtime)
		const dateStr = showDate.toLocaleDateString('en-GB', { 
			weekday: 'short', 
			day: 'numeric', 
			month: 'short' 
		})
		ctx.fillText(dateStr, textStartX, textY)
		textY += 20
		
		const timeStr = `${showDate.getHours().toString().padStart(2, '0')}:${showDate.getMinutes().toString().padStart(2, '0')}`
		ctx.fillText(timeStr, textStartX, textY)
	} else {
		ctx.fillText('Date N/A', textStartX, textY)
		textY += 20
		ctx.fillText('Time N/A', textStartX, textY)
	}
	textY += 20
	
	// Calculate the height needed for the text section
	const textSectionHeight = textY - y
	
	// Move y position to after the larger of poster or text section
	y += Math.max(movieSectionHeight, textSectionHeight) + 40
	
	// Reset text alignment to center for the rest of the content
	ctx.textAlign = 'center'
	
	// Booking Information
	ctx.font = 'bold 18px Arial'
	ctx.fillStyle = '#06b6d4' // cyan-500 for headings
	ctx.fillText('BOOKING DETAILS', width / 2, y)
	y += 35
	
	ctx.font = '16px Arial'
	ctx.fillStyle = '#f1f5f9' // very light for better contrast
	ctx.fillText(`Booking ID: ${ticket.bookingId || 'N/A'}`, width / 2, y)
	y += 25
	ctx.fillText(`Booking Code: ${ticket.bookingCode || 'N/A'}`, width / 2, y)
	y += 25
	
	// Booking date
	if (ticket.bookingDate) {
		const bookingDate = new Date(ticket.bookingDate)
		ctx.fillText(`Booked on: ${bookingDate.toLocaleDateString()} at ${bookingDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, width / 2, y)
	}
	y += 50
	
	// Venue section (Cinema and Screen info)
	ctx.font = 'bold 18px Arial'
	ctx.fillStyle = '#06b6d4' // cyan-500 for headings
	ctx.fillText('VENUE', width / 2, y)
	y += 35
	
	ctx.font = '20px Arial'
	ctx.fillStyle = '#ffffff'
	ctx.fillText(`${ticket.showtime?.screen?.cinema?.name || 'Cinema N/A'}`, width / 2, y)
	y += 30
	
	ctx.font = '16px Arial'
	ctx.fillStyle = '#f1f5f9' // very light for subtitles
	ctx.fillText(`Screen ${ticket.showtime?.screen?.number || 'N/A'}`, width / 2, y)
	y += 50
	
	// Seats
	ctx.font = 'bold 18px Arial'
	ctx.fillStyle = '#06b6d4' // cyan-500 for headings
	ctx.fillText('SEATS', width / 2, y)
	y += 35
	
	ctx.font = '20px Arial'
	ctx.fillStyle = '#ffffff'
	const seatsList = ticket.seats.map(seat => `${seat.row}${seat.number}`).join(', ')
	
	// Handle long seat lists by centering and wrapping
	const maxWidth = width - 120
	const words = seatsList.split(' ')
	let line = ''
	
	for (let word of words) {
		const testLine = line + word + ' '
		const metrics = ctx.measureText(testLine)
		if (metrics.width > maxWidth && line !== '') {
			ctx.fillText(line.trim(), width / 2, y)
			line = word + ' '
			y += 30
		} else {
			line = testLine
		}
	}
	ctx.fillText(line.trim(), width / 2, y)
	y += 35
	
	ctx.font = '14px Arial'
	ctx.fillStyle = '#22d3ee' // cyan-400 for seat count
	ctx.fillText(`${ticket.seats.length} ${ticket.seats.length === 1 ? 'seat' : 'seats'}`, width / 2, y)
	y += 45 // Reduced from 60 to 45 for tighter spacing
	
	// Decorative separator with purple tint
	ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)'
	ctx.setLineDash([10, 5])
	ctx.beginPath()
	ctx.moveTo(60, y)
	ctx.lineTo(width - 60, y)
	ctx.stroke()
	ctx.setLineDash([])
	y += 30
	
	// Footer message
	ctx.font = '12px Arial'
	ctx.fillStyle = '#9ca3af' // gray-400 for footer
	ctx.fillText('Please present this ticket at the cinema', width / 2, y)
	y += 15
	ctx.fillText('Thank you for choosing our cinema!', width / 2, y)
	
	return canvas
}
