const Favorite = require('../models/Favorite')
const Movie = require('../models/Movie')
const Screen = require('../models/Screen')
const Cinema = require('../models/Cinema')

//@desc     GET user favorites
//@route    GET /api/favorite
//@access   Private
exports.getUserFavorites = async (req, res, next) => {
	try {
		const favorites = await Favorite.find({ user: req.user.id })
			.populate({
				path: 'itemId',
				select: 'name img description genre ageRating length number location pricePerSeat'
			})
			.sort({ createdAt: -1 })

		// Separate movies, screens, and cinemas
		const movies = favorites
			.filter(fav => fav.itemType === 'movie')
			.map(fav => fav.itemId)

		const screens = favorites
			.filter(fav => fav.itemType === 'screen')
			.map(fav => fav.itemId)

		const cinemas = favorites
			.filter(fav => fav.itemType === 'cinema')
			.map(fav => fav.itemId)

		res.status(200).json({
			success: true,
			data: {
				movies,
				screens,
				cinemas
			}
		})
	} catch (err) {
		res.status(400).json({ success: false, message: err.message })
	}
}

//@desc     Add to favorites
//@route    POST /api/favorite
//@access   Private
exports.addToFavorites = async (req, res, next) => {
	try {
		const { itemType, itemId } = req.body

		// Validate itemType
		if (!['movie', 'screen', 'cinema'].includes(itemType)) {
			return res.status(400).json({
				success: false,
				message: 'Invalid item type. Must be movie, screen, or cinema'
			})
		}

		// Check if item exists
		let itemExists = false
		if (itemType === 'movie') {
			itemExists = await Movie.findById(itemId)
		} else if (itemType === 'screen') {
			itemExists = await Screen.findById(itemId)
		} else if (itemType === 'cinema') {
			itemExists = await Cinema.findById(itemId)
		}

		if (!itemExists) {
			return res.status(404).json({
				success: false,
				message: `${itemType} not found`
			})
		}

		// Check if already favorited
		const existingFavorite = await Favorite.findOne({
			user: req.user.id,
			itemType,
			itemId
		})

		if (existingFavorite) {
			return res.status(400).json({
				success: false,
				message: 'Item already in favorites'
			})
		}

		// Create favorite
		const favorite = await Favorite.create({
			user: req.user.id,
			itemType,
			itemId
		})

		res.status(201).json({
			success: true,
			data: favorite
		})
	} catch (err) {
		res.status(400).json({ success: false, message: err.message })
	}
}

//@desc     Remove from favorites
//@route    DELETE /api/favorite/:itemType/:itemId
//@access   Private
exports.removeFromFavorites = async (req, res, next) => {
	try {
		const { itemType, itemId } = req.params

		// Validate itemType
		if (!['movie', 'screen', 'cinema'].includes(itemType)) {
			return res.status(400).json({
				success: false,
				message: 'Invalid item type. Must be movie, screen, or cinema'
			})
		}

		const favorite = await Favorite.findOneAndDelete({
			user: req.user.id,
			itemType,
			itemId
		})

		if (!favorite) {
			return res.status(404).json({
				success: false,
				message: 'Favorite not found'
			})
		}

		res.status(200).json({
			success: true,
			data: {}
		})
	} catch (err) {
		res.status(400).json({ success: false, message: err.message })
	}
}

//@desc     Check if item is favorited
//@route    GET /api/favorite/check/:itemType/:itemId
//@access   Private
exports.checkFavorite = async (req, res, next) => {
	try {
		const { itemType, itemId } = req.params

		// Validate itemType
		if (!['movie', 'screen', 'cinema'].includes(itemType)) {
			return res.status(400).json({
				success: false,
				message: 'Invalid item type. Must be movie, screen, or cinema'
			})
		}

		const favorite = await Favorite.findOne({
			user: req.user.id,
			itemType,
			itemId
		})

		res.status(200).json({
			success: true,
			data: {
				isFavorited: !!favorite
			}
		})
	} catch (err) {
		res.status(400).json({ success: false, message: err.message })
	}
}