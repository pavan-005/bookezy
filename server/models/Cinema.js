const mongoose = require('mongoose')
const Screen = require('./Screen')
const Favorite = require('./Favorite')

const cinemaSchema = new mongoose.Schema(
	{
		name: {
			type: String,
			trim: true,
			unique: true,
			required: [true, 'Please add a name']
		},
		location: {
			type: String,
			trim: true,
			required: [true, 'Please add a location']
		},
		address: {
			type: String,
			trim: true,
			required: [true, 'Please add an address']
		},
		screens: [{ type: mongoose.Schema.ObjectId, ref: 'Screen' }]
	},
	{ timestamps: true }
)

cinemaSchema.pre('deleteOne', { document: true, query: true }, async function (next) {
	const cinemaId = this._id
	// Remove screens associated with the cinema being deleted
	const screens = await Screen.find({ _id: { $in: this.screens } })

	for (const screen of screens) {
		await screen.deleteOne()
	}

	// Remove all favorites associated with this cinema
	await Favorite.deleteMany({ 
		itemType: 'cinema', 
		itemId: cinemaId 
	})
	
	next()
})

module.exports = mongoose.model('Cinema', cinemaSchema)
