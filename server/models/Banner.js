const mongoose = require('mongoose')

const bannerSchema = new mongoose.Schema(
	{
		title: {
			type: String,
			required: [true, 'Please add a banner title'],
			trim: true,
			maxLength: [100, 'Title cannot be more than 100 characters']
		},
		subtitle: {
			type: String,
			required: [true, 'Please add a banner subtitle'],
			trim: true,
			maxLength: [200, 'Subtitle cannot be more than 200 characters']
		},
		image: {
			type: String,
			required: [true, 'Please add a banner image URL'],
			trim: true
		},
		link: {
			type: String,
			trim: true,
			default: ''
		},
		active: {
			type: Boolean,
			default: true
		},
		order: {
			type: Number,
			default: 0
		}
	},
	{ timestamps: true }
)

// Index for sorting by order
bannerSchema.index({ order: 1, createdAt: 1 })

module.exports = mongoose.model('Banner', bannerSchema)