const mongoose = require('mongoose')
const Showtime = require('./Showtime')
const Favorite = require('./Favorite')

const movieSchema = new mongoose.Schema(
	{
		name: {
			type: String,
			required: [true, 'Please add a movie name'],
			trim: true
		},
		length: {
			type: Number,
			required: [true, 'Please add a movie length']
		},
		img: {
			type: String,
			required: [true, 'Please add a movie img'],
			trim: true
		},
		description: {
			type: String,
			trim: true,
			default: 'An amazing cinematic experience that will keep you entertained.'
		},
		genre: {
			type: [String],
			default: ['Drama']
		},
		ageRating: {
			type: String,
			default: 'PG-13'
		},
		releaseDate: {
			type: Date,
			default: new Date()
		},
		trailerUrl: {
			type: String,
			trim: true
		},
		director: {
			type: [String],
			default: []
		},
		writer: {
			type: [String],
			default: []
		},
		stars: {
			type: [String],
			default: []
		}
	},
	{ timestamps: true }
)

movieSchema.pre('deleteOne', { document: true, query: true }, async function (next) {
	const movieId = this._id
	
	// Delete all showtimes for this movie
	await Showtime.deleteMany({ movie: movieId })

	// Remove all favorites associated with this movie
	await Favorite.deleteMany({ 
		itemType: 'movie', 
		itemId: movieId 
	})
	
	next()
})

module.exports = mongoose.model('Movie', movieSchema)
