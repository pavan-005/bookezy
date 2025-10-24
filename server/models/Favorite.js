const mongoose = require('mongoose')

const favoriteSchema = new mongoose.Schema({
	user: {
		type: mongoose.Schema.ObjectId,
		ref: 'User',
		required: true
	},
	itemType: {
		type: String,
		enum: ['movie', 'screen', 'cinema'],
		required: true
	},
	itemId: {
		type: mongoose.Schema.ObjectId,
		required: true,
		ref: function() {
			// Map itemType to actual model names
			const modelMap = {
				'movie': 'Movie',
				'screen': 'Screen',
				'cinema': 'Cinema'
			}
			return modelMap[this.itemType] || this.itemType
		}
	},
	createdAt: {
		type: Date,
		default: Date.now
	}
})

// Compound index to ensure a user can't favorite the same item twice
favoriteSchema.index({ user: 1, itemType: 1, itemId: 1 }, { unique: true })

module.exports = mongoose.model('Favorite', favoriteSchema)