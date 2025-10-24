const Favorite = require('../models/Favorite')

/**
 * Remove all favorites associated with a specific item
 * @param {string} itemType - The type of item ('movie', 'screen', 'cinema')
 * @param {string|ObjectId} itemId - The ID of the item
 * @returns {Promise<Object>} - Deletion result
 */
const removeFavoritesByItem = async (itemType, itemId) => {
	try {
		const result = await Favorite.deleteMany({
			itemType: itemType,
			itemId: itemId
		})
		
		// Removed favorites for item
		return result
	} catch (error) {
		console.error(`Error removing favorites for ${itemType} with ID ${itemId}:`, error)
		throw error
	}
}

/**
 * Remove all favorites associated with multiple items of the same type
 * @param {string} itemType - The type of item ('movie', 'screen', 'cinema')
 * @param {Array} itemIds - Array of item IDs
 * @returns {Promise<Object>} - Deletion result
 */
const removeFavoritesByItems = async (itemType, itemIds) => {
	try {
		const result = await Favorite.deleteMany({
			itemType: itemType,
			itemId: { $in: itemIds }
		})
		
		// Removed favorites for items
		return result
	} catch (error) {
		console.error(`Error removing favorites for ${itemType}s with IDs ${itemIds.join(', ')}:`, error)
		throw error
	}
}

/**
 * Clean up orphaned favorites (favorites that reference non-existent items)
 * @returns {Promise<Object>} - Cleanup results
 */
const cleanupOrphanedFavorites = async () => {
	try {
		const Movie = require('../models/Movie')
		const Screen = require('../models/Screen')
		const Cinema = require('../models/Cinema')
		
		const results = {
			movies: 0,
			screens: 0,
			cinemas: 0
		}

		// Get all favorites grouped by type
		const movieFavorites = await Favorite.find({ itemType: 'movie' }).distinct('itemId')
		const screenFavorites = await Favorite.find({ itemType: 'screen' }).distinct('itemId')
		const cinemaFavorites = await Favorite.find({ itemType: 'cinema' }).distinct('itemId')

		// Check for orphaned movie favorites
		if (movieFavorites.length > 0) {
			const existingMovies = await Movie.find({ _id: { $in: movieFavorites } }).distinct('_id')
			const orphanedMovieIds = movieFavorites.filter(id => !existingMovies.some(existingId => existingId.toString() === id.toString()))
			
			if (orphanedMovieIds.length > 0) {
				const movieResult = await Favorite.deleteMany({
					itemType: 'movie',
					itemId: { $in: orphanedMovieIds }
				})
				results.movies = movieResult.deletedCount
			}
		}

		// Check for orphaned screen favorites
		if (screenFavorites.length > 0) {
			const existingScreens = await Screen.find({ _id: { $in: screenFavorites } }).distinct('_id')
			const orphanedScreenIds = screenFavorites.filter(id => !existingScreens.some(existingId => existingId.toString() === id.toString()))
			
			if (orphanedScreenIds.length > 0) {
				const screenResult = await Favorite.deleteMany({
					itemType: 'screen',
					itemId: { $in: orphanedScreenIds }
				})
				results.screens = screenResult.deletedCount
			}
		}

		// Check for orphaned cinema favorites
		if (cinemaFavorites.length > 0) {
			const existingCinemas = await Cinema.find({ _id: { $in: cinemaFavorites } }).distinct('_id')
			const orphanedCinemaIds = cinemaFavorites.filter(id => !existingCinemas.some(existingId => existingId.toString() === id.toString()))
			
			if (orphanedCinemaIds.length > 0) {
				const cinemaResult = await Favorite.deleteMany({
					itemType: 'cinema',
					itemId: { $in: orphanedCinemaIds }
				})
				results.cinemas = cinemaResult.deletedCount
			}
		}

		const totalCleaned = results.movies + results.screens + results.cinemas
		// Cleaned up orphaned favorites
		
		return results
	} catch (error) {
		console.error('Error cleaning up orphaned favorites:', error)
		throw error
	}
}

module.exports = {
	removeFavoritesByItem,
	removeFavoritesByItems,
	cleanupOrphanedFavorites
}
