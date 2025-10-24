const Movie = require('../models/Movie')
const Showtime = require('../models/Showtime')
const Screen = require('../models/Screen')

//@desc     GET showtimes
//@route    GET /showtime
//@access   Public
exports.getShowtimes = async (req, res, next) => {
	try {
		const showtimes = await Showtime.find({ isRelease: true })
			.populate([
				'movie',
				{ path: 'screen', populate: { path: 'cinema', select: 'name location' }, select: 'number cinema seatPlan pricePerSeat' }
			])
			.select('-seats.user -seats.row -seats.number')

		res.status(200).json({ success: true, count: showtimes.length, data: showtimes })
	} catch (err) {
		console.error('Error getting released showtimes:', err)
		res.status(400).json({ success: false, message: err })
	}
}

//@desc     GET showtimes with all unreleased showtime
//@route    GET /showtime/unreleased
//@access   Private admin
exports.getUnreleasedShowtimes = async (req, res, next) => {
	try {
		const showtimes = await Showtime.find()
			.populate([
				'movie',
				{ path: 'screen', populate: { path: 'cinema', select: 'name location' }, select: 'number cinema seatPlan pricePerSeat' }
			])
			.select('-seats.user -seats.row -seats.number')

		res.status(200).json({ success: true, count: showtimes.length, data: showtimes })
	} catch (err) {
		console.error('Error getting unreleased showtimes:', err)
		res.status(400).json({ success: false, message: err })
	}
}

//@desc     GET single showtime
//@route    GET /showtime/:id
//@access   Public
exports.getShowtime = async (req, res, next) => {
	try {
		const showtime = await Showtime.findById(req.params.id)
			.populate([
				'movie',
				{ path: 'screen', populate: { path: 'cinema', select: 'name location' }, select: 'number cinema seatPlan pricePerSeat' }
			])
			.select('-seats.user')

		if (!showtime) {
			return res.status(400).json({ success: false, message: `Showtime not found with id of ${req.params.id}` })
		}

		if (!showtime.isRelease) {
			return res.status(400).json({ success: false, message: `Showtime is not released` })
		}

		res.status(200).json({ success: true, data: showtime })
	} catch (err) {
		console.error('Error getting single showtime:', err)
		res.status(400).json({ success: false, message: err })
	}
}

//@desc     GET single showtime with user
//@route    GET /showtime/user/:id
//@access   Private Admin
exports.getShowtimeWithUser = async (req, res, next) => {
	try {
		const showtime = await Showtime.findById(req.params.id).populate([
			'movie',
			{ path: 'screen', populate: { path: 'cinema', select: 'name location' }, select: 'number cinema seatPlan' },
			{ path: 'seats', populate: { path: 'user', select: 'name email role' } }
		])

		if (!showtime) {
			return res.status(400).json({ success: false, message: `Showtime not found with id of ${req.params.id}` })
		}

		res.status(200).json({ success: true, data: showtime })
	} catch (err) {
		console.error('Error getting showtime with user:', err)
		res.status(400).json({ success: false, message: err })
	}
}

//@desc     Add Showtime
//@route    POST /showtime
//@access   Private
exports.addShowtime = async (req, res, next) => {
	try {
		const { movie: movieId, showtime: showtimeString, screen: screenId, repeat = 1, isRelease, gap = 30, rounding5, rounding10 } = req.body

		if (repeat > 31 || repeat < 1) {
			return res.status(400).json({ success: false, message: `Repeat is not a valid number between 1 to 31` })
		}

		let showtime = new Date(showtimeString)
		let showtimes = []
		let showtimeIds = []

		const screen = await Screen.findById(screenId)

		if (!screen) {
			return res.status(400).json({ success: false, message: `Screen not found with id of ${req.params.id}` })
		}

		const movie = await Movie.findById(movieId)

		if (!movie) {
			return res.status(400).json({ success: false, message: `Movie not found with id of ${movieId}` })
		}

		// Use the gap provided by the frontend, fallback to 30 minutes if not provided
		const bufferMinutes = gap || 30

		// Check for scheduling conflicts before creating any showtimes
		for (let i = 0; i < repeat; i++) {
			const currentShowtime = new Date(showtime)
			currentShowtime.setDate(currentShowtime.getDate() + i)
			
			// Calculate show end time using movie length + user-defined gap
			const showEndTime = new Date(currentShowtime.getTime() + (movie.length + bufferMinutes) * 60000)
			
			// Apply rounding if specified
			if (rounding5 || rounding10) {
				const totalMinutes = showEndTime.getHours() * 60 + showEndTime.getMinutes()
				const roundedMinutes = rounding5
					? Math.ceil(totalMinutes / 5) * 5
					: Math.ceil(totalMinutes / 10) * 10
				let roundedHours = Math.floor(roundedMinutes / 60)
				const remainderMinutes = roundedMinutes % 60
				if (roundedHours >= 24) {
					showEndTime.setDate(showEndTime.getDate() + Math.floor(roundedHours / 24))
					roundedHours = roundedHours % 24
				}
				showEndTime.setHours(roundedHours, remainderMinutes, 0, 0)
			}
			
			// Check for existing showtimes in this screen that would overlap
			const existingShowtimes = await Showtime.find({
				screen: screenId,
				showtime: {
					$gte: new Date(currentShowtime.getTime() - (movie.length + bufferMinutes) * 60000),
					$lt: showEndTime
				}
			}).populate('movie', 'length')

			// Check if any existing showtime overlaps with our new showtime
			for (const existing of existingShowtimes) {
				const existingGap = existing.gap || 30 // Use stored gap or default to 30
				const existingEndTime = new Date(existing.showtime.getTime() + (existing.movie.length + existingGap) * 60000)
				
				// Apply rounding to existing showtime if it was set
				if (existing.rounding5 || existing.rounding10) {
					const totalMinutes = existingEndTime.getHours() * 60 + existingEndTime.getMinutes()
					const roundedMinutes = existing.rounding5
						? Math.ceil(totalMinutes / 5) * 5
						: Math.ceil(totalMinutes / 10) * 10
					let roundedHours = Math.floor(roundedMinutes / 60)
					const remainderMinutes = roundedMinutes % 60
					if (roundedHours >= 24) {
						existingEndTime.setDate(existingEndTime.getDate() + Math.floor(roundedHours / 24))
						roundedHours = roundedHours % 24
					}
					existingEndTime.setHours(roundedHours, remainderMinutes, 0, 0)
				}
				
				// Check if there's an overlap
				if (currentShowtime < existingEndTime && showEndTime > existing.showtime) {
					const conflictDate = currentShowtime.toLocaleDateString()
					const conflictTime = currentShowtime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
					const existingTime = existing.showtime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
					return res.status(400).json({ 
						success: false, 
						message: `Scheduling conflict on ${conflictDate}: Screen ${screen.number} is occupied from ${existingTime} to ${existingEndTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} (${existingGap}min gap). Cannot schedule show at ${conflictTime}.`
					})
				}
			}
		}

		// If no conflicts, create the showtimes
		for (let i = 0; i < repeat; i++) {
			const showtimeDoc = await Showtime.create({ 
				screen, 
				movie: movie._id, 
				showtime, 
				isRelease, 
				gap: bufferMinutes,
				rounding5: rounding5 || false,
				rounding10: rounding10 || false
			})

			showtimeIds.push(showtimeDoc._id)
			showtimes.push(new Date(showtime))
			showtime.setDate(showtime.getDate() + 1)
		}
		screen.showtimes = screen.showtimes.concat(showtimeIds)

		await screen.save()

		res.status(200).json({
			success: true,
			showtimes: showtimes
		})
	} catch (err) {
		console.error('Error getting showtimes by movie:', err)
		res.status(400).json({ success: false, message: err })
	}
}















//@desc     Update showtime
//@route    PUT /showtime/:id
//@access   Private Admin
exports.updateShowtime = async (req, res, next) => {
	try {
		const { movie: movieId, showtime: showtimeString, screen: screenId, gap = 30, rounding5, rounding10 } = req.body
		const showtimeId = req.params.id

		// Get the existing showtime
		const existingShowtime = await Showtime.findById(showtimeId)
		if (!existingShowtime) {
			return res.status(400).json({ success: false, message: `Showtime not found with id of ${showtimeId}` })
		}

		// If updating showtime or screen, check for conflicts
		if (showtimeString || screenId || movieId) {
			const newShowtime = showtimeString ? new Date(showtimeString) : existingShowtime.showtime
			const newScreenId = screenId || existingShowtime.screen
			const newMovieId = movieId || existingShowtime.movie

			const screen = await Screen.findById(newScreenId)
			if (!screen) {
				return res.status(400).json({ success: false, message: `Screen not found with id of ${newScreenId}` })
			}

			const movie = await Movie.findById(newMovieId)
			if (!movie) {
				return res.status(400).json({ success: false, message: `Movie not found with id of ${newMovieId}` })
			}

			// Use the gap provided by the frontend, fallback to 30 minutes if not provided
			const bufferMinutes = gap || 30

			// Calculate show end time using movie length + user-defined gap
			const showEndTime = new Date(newShowtime.getTime() + (movie.length + bufferMinutes) * 60000)
			
			// Apply rounding if specified
			if (rounding5 || rounding10) {
				const totalMinutes = showEndTime.getHours() * 60 + showEndTime.getMinutes()
				const roundedMinutes = rounding5
					? Math.ceil(totalMinutes / 5) * 5
					: Math.ceil(totalMinutes / 10) * 10
				let roundedHours = Math.floor(roundedMinutes / 60)
				const remainderMinutes = roundedMinutes % 60
				if (roundedHours >= 24) {
					showEndTime.setDate(showEndTime.getDate() + Math.floor(roundedHours / 24))
					roundedHours = roundedHours % 24
				}
				showEndTime.setHours(roundedHours, remainderMinutes, 0, 0)
			}
			
			// Check for existing showtimes in this screen that would overlap (excluding the current showtime)
			const conflictingShowtimes = await Showtime.find({
				_id: { $ne: showtimeId }, // Exclude the showtime being updated
				screen: newScreenId,
				showtime: {
					$gte: new Date(newShowtime.getTime() - (movie.length + bufferMinutes) * 60000),
					$lt: showEndTime
				}
			}).populate('movie', 'length')

			// Check if any existing showtime overlaps with our updated showtime
			for (const existing of conflictingShowtimes) {
				const existingGap = existing.gap || 30 // Use stored gap or default to 30
				const existingEndTime = new Date(existing.showtime.getTime() + (existing.movie.length + existingGap) * 60000)
				
				// Apply rounding to existing showtime if it was set
				if (existing.rounding5 || existing.rounding10) {
					const totalMinutes = existingEndTime.getHours() * 60 + existingEndTime.getMinutes()
					const roundedMinutes = existing.rounding5
						? Math.ceil(totalMinutes / 5) * 5
						: Math.ceil(totalMinutes / 10) * 10
					let roundedHours = Math.floor(roundedMinutes / 60)
					const remainderMinutes = roundedMinutes % 60
					if (roundedHours >= 24) {
						existingEndTime.setDate(existingEndTime.getDate() + Math.floor(roundedHours / 24))
						roundedHours = roundedHours % 24
					}
					existingEndTime.setHours(roundedHours, remainderMinutes, 0, 0)
				}
				
				// Check if there's an overlap
				if (newShowtime < existingEndTime && showEndTime > existing.showtime) {
					const conflictDate = newShowtime.toLocaleDateString()
					const conflictTime = newShowtime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
					const existingTime = existing.showtime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
					return res.status(400).json({ 
						success: false, 
						message: `Scheduling conflict on ${conflictDate}: Screen ${screen.number} is occupied from ${existingTime} to ${existingEndTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} (${existingGap}min gap). Cannot schedule show at ${conflictTime}.`
					})
				}
			}
		}

		const showtime = await Showtime.findByIdAndUpdate(req.params.id, req.body, {
			new: true,
			runValidators: true
		})

		if (!showtime) {
			return res.status(400).json({ success: false, message: `Showtime not found with id of ${req.params.id}` })
		}
		res.status(200).json({ success: true, data: showtime })
	} catch (err) {
		res.status(400).json({ success: false, message: err })
	}
}

//@desc     Check screen availability for a specific time
//@route    GET /showtime/availability/:screenId
//@access   Public
exports.checkScreenAvailability = async (req, res, next) => {
	try {
		const { screenId } = req.params
		const { showtime: showtimeString, movieId } = req.query

		if (!showtimeString || !movieId) {
			return res.status(400).json({ 
				success: false, 
				message: 'Showtime and movieId are required' 
			})
		}

		const screen = await Screen.findById(screenId)
		if (!screen) {
			return res.status(400).json({ success: false, message: `Screen not found with id of ${screenId}` })
		}

		const movie = await Movie.findById(movieId)
		if (!movie) {
			return res.status(400).json({ success: false, message: `Movie not found with id of ${movieId}` })
		}

		const showtime = new Date(showtimeString)
		const showEndTime = new Date(showtime.getTime() + (movie.length + 30) * 60000)
		
		// Check for existing showtimes that would conflict
		const conflictingShowtimes = await Showtime.find({
			screen: screenId,
			showtime: {
				$gte: new Date(showtime.getTime() - (movie.length + 30) * 60000),
				$lt: showEndTime
			}
		}).populate('movie', 'length name')

		const conflicts = []
		for (const existing of conflictingShowtimes) {
			const existingEndTime = new Date(existing.showtime.getTime() + (existing.movie.length + 30) * 60000)
			
			if (showtime < existingEndTime && showEndTime > existing.showtime) {
				conflicts.push({
					movieName: existing.movie.name,
					startTime: existing.showtime,
					endTime: existingEndTime
				})
			}
		}

		res.status(200).json({ 
			success: true, 
			available: conflicts.length === 0,
			conflicts: conflicts,
			requestedSlot: {
				startTime: showtime,
				endTime: showEndTime,
				movieName: movie.name
			}
		})
	} catch (err) {
		res.status(400).json({ success: false, message: err })
	}
}

//@desc     Delete single showtime
//@route    DELETE /showtime/:id
//@access   Private Admin
exports.deleteShowtime = async (req, res, next) => {
	try {
		const showtime = await Showtime.findById(req.params.id)

		if (!showtime) {
			return res.status(400).json({ success: false, message: `Showtime not found with id of ${req.params.id}` })
		}

		await showtime.deleteOne()

		res.status(200).json({ success: true })
	} catch (err) {
		console.error('Error deleting showtime:', err)
		res.status(400).json({ success: false, message: err })
	}
}

//@desc     Delete showtimes
//@route    DELETE /showtime
//@access   Private Admin
exports.deleteShowtimes = async (req, res, next) => {
	try {
		const { ids } = req.body

		let showtimesIds

		if (!ids) {
			// Delete all showtimes
			showtimesIds = await Showtime.find({}, '_id')
		} else {
			// Find showtimes based on the provided IDs
			showtimesIds = await Showtime.find({ _id: { $in: ids } }, '_id')
		}

		for (const showtimeId of showtimesIds) {
			await showtimeId.deleteOne()
		}

		res.status(200).json({ success: true, count: showtimesIds.length })
	} catch (err) {
		console.error('Error deleting showtimes:', err)
		res.status(400).json({ success: false, message: err })
	}
}

//@desc     Delete previous day showtime
//@route    DELETE /showtime/previous
//@access   Private Admin
exports.deletePreviousShowtime = async (req, res, next) => {
	try {
		const currentDate = new Date()
		currentDate.setHours(0, 0, 0, 0)

		const showtimesIds = await Showtime.find({ showtime: { $lt: currentDate } }, '_id')

		for (const showtimeId of showtimesIds) {
			await showtimeId.deleteOne()
		}

		res.status(200).json({ success: true, count: showtimesIds.length })
	} catch (err) {
		console.error('Error deleting previous day showtimes:', err)
		res.status(400).json({ success: false, message: err })
	}
}

//@desc     GET showtimes by screen and date
//@route    GET /showtime/screen/:screenId/:date/:timezone
//@access   Public
exports.getShowtimesByScreen = async (req, res, next) => {
	try {
		const { screenId, date, timezone } = req.params
		
		let showtimes = await Showtime.find({ isRelease: true })
			.populate([
				'movie',
				{ path: 'screen', populate: { path: 'cinema', select: 'name location' }, select: 'number cinema seatPlan pricePerSeat' }
			])
			.select('-seats.user -seats.row -seats.number')

		// Filter by screen and date
		showtimes = showtimes.filter((showtime) => {
			const isScreenMatch = showtime.screen.cinema?._id.toString() === screenId || 
								 showtime.screen.cinema?.toString() === screenId || 
								 showtime.screen._id.toString() === screenId
			
			if (!isScreenMatch) return false
			
			// Date filtering
			const d1 = new Date(showtime.showtime)
			const d2 = new Date(date)
			d1.setTime(d1.getTime() - timezone * 60 * 1000)
			d2.setTime(d2.getTime() - timezone * 60 * 1000)
			
			return (
				d1.getUTCFullYear() === d2.getUTCFullYear() &&
				d1.getUTCMonth() === d2.getUTCMonth() &&
				d1.getUTCDate() === d2.getUTCDate()
			)
		})

		res.status(200).json({ success: true, count: showtimes.length, data: showtimes })
	} catch (err) {
		console.error('Error getting showtimes by screen and date:', err)
		res.status(400).json({ success: false, message: err })
	}
}

//@desc     GET showtimes by screen and date with unreleased
//@desc     GET showtimes by screen and date (unreleased)
//@route    GET /showtime/screen/unreleased/:screenId/:date/:timezone
//@access   Private Admin
exports.getUnreleasedShowtimesByScreen = async (req, res, next) => {
	try {
		const { screenId, date, timezone } = req.params
		
		let showtimes = await Showtime.find()
			.populate([
				'movie',
				{ path: 'screen', populate: { path: 'cinema', select: 'name location' }, select: 'number cinema seatPlan pricePerSeat' }
			])
			.select('-seats.user -seats.row -seats.number')

		// Filter by screen and date
		showtimes = showtimes.filter((showtime) => {
			const isScreenMatch = showtime.screen.cinema?._id.toString() === screenId || 
								 showtime.screen.cinema?.toString() === screenId || 
								 showtime.screen._id.toString() === screenId
			
			if (!isScreenMatch) return false
			
			// Date filtering
			const d1 = new Date(showtime.showtime)
			const d2 = new Date(date)
			d1.setTime(d1.getTime() - timezone * 60 * 1000)
			d2.setTime(d2.getTime() - timezone * 60 * 1000)
			
			return (
				d1.getUTCFullYear() === d2.getUTCFullYear() &&
				d1.getUTCMonth() === d2.getUTCMonth() &&
				d1.getUTCDate() === d2.getUTCDate()
			)
		})

		res.status(200).json({ success: true, count: showtimes.length, data: showtimes })
	} catch (err) {
		console.error('Error getting unreleased showtimes by screen and date:', err)
		res.status(400).json({ success: false, message: err })
	}
}

//@desc     GET showtimes by cinema and date
//@route    GET /showtime/cinema/:cinemaId/:date/:timezone
//@access   Public
exports.getShowtimesByCinema = async (req, res, next) => {
	try {
		const { cinemaId, date, timezone } = req.params
		
		let showtimes = await Showtime.find({ isRelease: true })
			.populate([
				'movie',
				{ path: 'screen', populate: { path: 'cinema', select: 'name location' }, select: 'number cinema seatPlan pricePerSeat' }
			])
			.select('-seats.user -seats.row -seats.number')

		// Filter by cinema and date
		showtimes = showtimes.filter((showtime) => {
			const isCinemaMatch = showtime.screen.cinema?._id.toString() === cinemaId || 
								 showtime.screen.cinema?.toString() === cinemaId
			
			if (!isCinemaMatch) return false
			
			// Date filtering
			const d1 = new Date(showtime.showtime)
			const d2 = new Date(date)
			d1.setTime(d1.getTime() - timezone * 60 * 1000)
			d2.setTime(d2.getTime() - timezone * 60 * 1000)
			
			return (
				d1.getUTCFullYear() === d2.getUTCFullYear() &&
				d1.getUTCMonth() === d2.getUTCMonth() &&
				d1.getUTCDate() === d2.getUTCDate()
			)
		})

		res.status(200).json({ success: true, count: showtimes.length, data: showtimes })
	} catch (err) {
		console.error('Error getting showtimes by cinema and date:', err)
		res.status(400).json({ success: false, message: err })
	}
}

//@desc     GET showtimes by cinema and date (unreleased)
//@route    GET /showtime/cinema/unreleased/:cinemaId/:date/:timezone
//@access   Private Admin
exports.getUnreleasedShowtimesByCinema = async (req, res, next) => {
	try {
		const { cinemaId, date, timezone } = req.params
		
		let showtimes = await Showtime.find()
			.populate([
				'movie',
				{ path: 'screen', populate: { path: 'cinema', select: 'name location' }, select: 'number cinema seatPlan pricePerSeat' }
			])
			.select('-seats.user -seats.row -seats.number')

		// Filter by cinema and date
		showtimes = showtimes.filter((showtime) => {
			const isCinemaMatch = showtime.screen.cinema?._id.toString() === cinemaId || 
								 showtime.screen.cinema?.toString() === cinemaId
			
			if (!isCinemaMatch) return false
			
			// Date filtering
			const d1 = new Date(showtime.showtime)
			const d2 = new Date(date)
			d1.setTime(d1.getTime() - timezone * 60 * 1000)
			d2.setTime(d2.getTime() - timezone * 60 * 1000)
			
			return (
				d1.getUTCFullYear() === d2.getUTCFullYear() &&
				d1.getUTCMonth() === d2.getUTCMonth() &&
				d1.getUTCDate() === d2.getUTCDate()
			)
		})

		res.status(200).json({ success: true, count: showtimes.length, data: showtimes })
	} catch (err) {
		console.error('Error getting unreleased showtimes by cinema and date:', err)
		res.status(400).json({ success: false, message: err })
	}
}
