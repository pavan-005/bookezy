const mongoose = require('mongoose')

const showtimeSchema = new mongoose.Schema({
	screen: { type: mongoose.Schema.ObjectId, ref: 'Screen' },
	movie: { type: mongoose.Schema.ObjectId, ref: 'Movie' },
	showtime: Date,
	seats: [
		{
			row: { type: String, required: [true, 'Please add a seat row'] },
			number: { type: Number, required: [true, 'Please add a seat number'] },
			user: { type: mongoose.Schema.ObjectId, ref: 'User' }
		}
	],
	isRelease: Boolean,
	gap: { type: Number, default: 30 }, // Gap/buffer time in minutes
	rounding5: { type: Boolean, default: false },
	rounding10: { type: Boolean, default: false }
})

showtimeSchema.pre('deleteOne', { document: true, query: true }, async function (next) {
	// Don't remove tickets/bookings - preserve them as historical records
	// When showtime is deleted, bookings will still exist but showtime references will be invalid
	next()
})

module.exports = mongoose.model('Showtime', showtimeSchema)
