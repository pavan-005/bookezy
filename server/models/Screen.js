const mongoose = require('mongoose')
const Showtime = require('./Showtime')
const Favorite = require('./Favorite')

const screenSchema = new mongoose.Schema({
	cinema: { type: mongoose.Schema.ObjectId, ref: 'Cinema' },
	number: { type: Number, required: true },
	seatPlan: {
		row: {
			type: String,
			maxlength: 2,
			required: [true, 'Please add a seatPlan row']
		},
		column: {
			type: Number,
			required: [true, 'Please add a seatPlan column']
		}
	},
	showtimes: [{ type: mongoose.Schema.ObjectId, ref: 'Showtime' }],
	pricePerSeat: { type: Number, required: [true, 'Please add a price per seat'] }
})

screenSchema.pre('deleteOne', { document: true, query: true }, async function (next) {
	const screenId = this._id
	
	// Delete all showtimes for this screen
	await Showtime.deleteMany({ _id: { $in: this.showtimes } })

	// Remove all favorites associated with this screen
	await Favorite.deleteMany({ 
		itemType: 'screen', 
		itemId: screenId 
	})
	
	next()
})

module.exports = mongoose.model('Screen', screenSchema)
