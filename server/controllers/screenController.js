const Cinema = require('../models/Cinema')
const Screen = require('../models/Screen')
const { removeFavoritesByItem } = require('../services/favoriteCleanup')

//@desc     GET all screens
//@route    GET /screen
//@access   Public
exports.getScreens = async (req, res, next) => {
	try {
		const screens = await Screen.find()
			.populate([
				{ path: 'showtimes', select: 'movie showtime isRelease' },
				{ path: 'cinema', select: 'name location address' }
			])
			.then((screens) => {
				screens.forEach((screen) => {
					screen.showtimes = screen.showtimes.filter((showtime) => showtime.isRelease)
				})
				return screens
			})

		res.status(200).json({ success: true, count: screens.length, data: screens })
	} catch (err) {
		res.status(400).json({ success: false, message: err.message })
	}
}

//@desc     GET single screen
//@route    GET /screen/:id
//@access   Public
exports.getScreen = async (req, res, next) => {
	try {
		const screen = await Screen.findById(req.params.id)
			.populate([
				{ path: 'showtimes', select: 'movie showtime isRelease' },
				{ path: 'cinema', select: 'name location address' }
			])
			.then((screen) => {
				if (!screen) {
					return res.status(400).json({ success: false, message: `Screen not found with id of ${req.params.id}` })
				}
				screen.showtimes = screen.showtimes.filter((showtime) => showtime.isRelease)
				return screen
			})

		res.status(200).json({ success: true, data: screen })
	} catch (err) {
		res.status(400).json({ success: false, message: err.message })
	}
}

//@desc     GET single screen with all unreleased showtime
//@route    GET /screen/unreleased/:id
//@access   Private admin
exports.getUnreleasedScreen = async (req, res, next) => {
	try {
		const screen = await Screen.findById(req.params.id).populate([
			{ path: 'showtimes', select: 'movie showtime isRelease' },
			{ path: 'cinema', select: 'name location address' }
		])

		if (!screen) {
			return res.status(400).json({ success: false, message: `Screen not found with id of ${req.params.id}` })
		}

		res.status(200).json({ success: true, data: screen })
	} catch (err) {
		res.status(400).json({ success: false, message: err.message })
	}
}

//@desc     GET screens by movie and date
//@route    GET /screen/movie/:mid/:date/:timezone
//@access   Public
exports.getScreenByMovie = async (req, res, next) => {
	try {
		const { mid, date, timezone } = req.params
		let screens = await Screen.find()
			.populate([
				{
					path: 'showtimes',
					populate: { path: 'movie', select: 'name _id' },
					select: 'movie showtime isRelease'
				},
				{ path: 'cinema', select: 'name location address' }
			])
			.then((screens) => {
				screens.forEach((screen) => {
					screen.showtimes = screen.showtimes.filter((showtime) => showtime.isRelease)
				})
				return screens
			})

		screens = screens.filter((screen) => {
			return screen.showtimes.some((showtime) => {
				const d1 = new Date(showtime.showtime)
				const d2 = new Date(date)
				d1.setTime(d1.getTime() - timezone * 60 * 1000)
				d2.setTime(d2.getTime() - timezone * 60 * 1000)
				return (
					showtime.movie._id.equals(mid) &&
					d1.getUTCFullYear() === d2.getUTCFullYear() &&
					d1.getUTCMonth() === d2.getUTCMonth() &&
					d1.getUTCDate() === d2.getUTCDate()
				)
			})
		})
		res.status(200).json({ success: true, data: screens })
	} catch (err) {
		res.status(400).json({ success: false, message: err.message })
	}
}

//@desc     GET screens by movie and date with all unreleased showtime
//@route    GET /screen/movie/unreleased/:mid/:date/:timezone
//@access   Private admin
exports.getUnreleasedScreenByMovie = async (req, res, next) => {
	try {
		const { mid, date, timezone } = req.params
		let screens = await Screen.find().populate([
			{
				path: 'showtimes',
				populate: { path: 'movie', select: 'name _id' },
				select: 'movie showtime isRelease'
			},
			{ path: 'cinema', select: 'name location address' }
		])

		screens = screens.filter((screen) => {
			return screen.showtimes.some((showtime) => {
				const d1 = new Date(showtime.showtime)
				const d2 = new Date(date)
				d1.setTime(d1.getTime() - timezone * 60 * 1000)
				d2.setTime(d2.getTime() - timezone * 60 * 1000)
				return (
					showtime.movie._id.equals(mid) &&
					d1.getUTCFullYear() === d2.getUTCFullYear() &&
					d1.getUTCMonth() === d2.getUTCMonth() &&
					d1.getUTCDate() === d2.getUTCDate()
				)
			})
		})
		res.status(200).json({ success: true, data: screens })
	} catch (err) {
		res.status(400).json({ success: false, message: err.message })
	}
}

//@desc     Create screen
//@route    POST /screen
//@access   Private
exports.createScreen = async (req, res, next) => {
	try {
		const { cinema: cinemaId, row, column, pricePerSeat } = req.body
		const rowRegex = /^([A-D][A-Z]|[A-Z])$/
		if (!rowRegex.test(row)) {
			return res.status(400).json({ success: false, message: `Row is not a valid letter between A to CZ` })
		}

		if (column < 1 || column > 120) {
			return res.status(400).json({ success: false, message: `Column is not a valid number between 1 to 250` })
		}

		const cinema = await Cinema.findById(cinemaId)

		if (!cinema) {
			return res.status(400).json({ success: false, message: `Cinema not found with id of ${cinemaId}` })
		}

		// Count existing screens for this cinema to get the next number
		const existingScreensCount = await Screen.countDocuments({ cinema: cinemaId })
		const screenNumber = existingScreensCount + 1

		const screen = await Screen.create({ cinema: cinemaId, number: screenNumber, seatPlan: { row, column }, pricePerSeat })

		cinema.screens.push(screen._id)

		await cinema.save()

		res.status(201).json({
			success: true,
			data: screen
		})
	} catch (err) {
		res.status(400).json({ success: false, message: err.message })
	}
}

//@desc     Update screens
//@route    PUT /screen/:id
//@access   Private Admin
exports.updateScreen = async (req, res, next) => {
	try {
		const { pricePerSeat, ...updateFields } = req.body;
		const screen = await Screen.findByIdAndUpdate(req.params.id, { ...updateFields, pricePerSeat }, {
			new: true,
			runValidators: true
		})

		if (!screen) {
			return res.status(400).json({ success: false, message: `Screen not found with id of ${req.params.id}` })
		}
		res.status(200).json({ success: true, data: screen })
	} catch (err) {
		res.status(400).json({ success: false, message: err.message })
	}
}

//@desc     Delete single screens
//@route    DELETE /screen/:id
//@access   Private Admin
exports.deleteScreen = async (req, res, next) => {
	try {
		const screen = await Screen.findById(req.params.id)

		if (!screen) {
			return res.status(400).json({ success: false, message: `Screen not found with id of ${req.params.id}` })
		}

		// Delete the screen (this will trigger the pre-delete hook which removes favorites and showtimes)
		await screen.deleteOne()

		await Cinema.updateMany({ screens: screen._id }, { $pull: { screens: screen._id } })

		// As a backup, explicitly remove favorites in case the hook fails
		try {
			await removeFavoritesByItem('screen', req.params.id)
		} catch (favoriteError) {
			console.error('Error removing favorites after screen deletion:', favoriteError)
			// Don't fail the entire operation if favorite cleanup fails
		}

		res.status(200).json({ success: true })
	} catch (err) {
		res.status(400).json({ success: false, message: err.message })
	}
}
