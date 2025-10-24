const express = require('express')
const {
	getUserFavorites,
	addToFavorites,
	removeFromFavorites,
	checkFavorite
} = require('../controllers/favoriteController')
const router = express.Router()

const { protect } = require('../middleware/auth')

router.route('/')
	.get(protect, getUserFavorites)
	.post(protect, addToFavorites)

router.route('/check/:itemType/:itemId')
	.get(protect, checkFavorite)

router.route('/:itemType/:itemId')
	.delete(protect, removeFromFavorites)

module.exports = router