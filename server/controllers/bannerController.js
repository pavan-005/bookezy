const Banner = require('../models/Banner')

//@desc     GET all banners
//@route    GET /banner
//@access   Public
exports.getBanners = async (req, res, next) => {
	try {
		const banners = await Banner.find({ active: true }).sort({ order: 1, createdAt: -1 })
		res.status(200).json({ success: true, count: banners.length, data: banners })
	} catch (err) {
		res.status(400).json({ success: false, message: err.message })
	}
}

//@desc     GET all banners (including inactive) - Admin only
//@route    GET /banner/all
//@access   Private/Admin
exports.getAllBanners = async (req, res, next) => {
	try {
		const banners = await Banner.find().sort({ order: 1, createdAt: -1 })
		res.status(200).json({ success: true, count: banners.length, data: banners })
	} catch (err) {
		res.status(400).json({ success: false, message: err.message })
	}
}

//@desc     GET single banner
//@route    GET /banner/:id
//@access   Public
exports.getBanner = async (req, res, next) => {
	try {
		const banner = await Banner.findById(req.params.id)
		if (!banner) {
			return res.status(404).json({ success: false, message: 'Banner not found' })
		}
		res.status(200).json({ success: true, data: banner })
	} catch (err) {
		res.status(400).json({ success: false, message: err.message })
	}
}

//@desc     POST create banner
//@route    POST /banner
//@access   Private/Admin
exports.createBanner = async (req, res, next) => {
	try {
		// Check if creating an active banner would exceed the limit
		if (req.body.active !== false) {
			const activeBannerCount = await Banner.countDocuments({ active: true })
			if (activeBannerCount >= 5) {
				return res.status(400).json({ 
					success: false, 
					message: 'Maximum of 5 active banners allowed. Please deactivate an existing banner first.' 
				})
			}
		}

		// Set order to be last if not provided
		if (!req.body.order) {
			const lastBanner = await Banner.findOne().sort({ order: -1 })
			req.body.order = lastBanner ? lastBanner.order + 1 : 1
		}

		const banner = await Banner.create(req.body)
		res.status(201).json({ success: true, data: banner })
	} catch (err) {
		res.status(400).json({ success: false, message: err.message })
	}
}

//@desc     PUT update banner
//@route    PUT /banner/:id
//@access   Private/Admin
exports.updateBanner = async (req, res, next) => {
	try {
		let banner = await Banner.findById(req.params.id)
		if (!banner) {
			return res.status(404).json({ success: false, message: 'Banner not found' })
		}

		// Check if activating a banner would exceed the limit
		if (req.body.active === true && banner.active === false) {
			const activeBannerCount = await Banner.countDocuments({ active: true })
			if (activeBannerCount >= 5) {
				return res.status(400).json({ 
					success: false, 
					message: 'Maximum of 5 active banners allowed. Please deactivate an existing banner first.' 
				})
			}
		}

		banner = await Banner.findByIdAndUpdate(req.params.id, req.body, {
			new: true,
			runValidators: true
		})

		res.status(200).json({ success: true, data: banner })
	} catch (err) {
		res.status(400).json({ success: false, message: err.message })
	}
}

//@desc     DELETE banner
//@route    DELETE /banner/:id
//@access   Private/Admin
exports.deleteBanner = async (req, res, next) => {
	try {
		const banner = await Banner.findById(req.params.id)
		if (!banner) {
			return res.status(404).json({ success: false, message: 'Banner not found' })
		}

		await Banner.findByIdAndDelete(req.params.id)
		res.status(200).json({ success: true, message: 'Banner deleted successfully' })
	} catch (err) {
		res.status(400).json({ success: false, message: err.message })
	}
}

//@desc     PUT update banner order
//@route    PUT /banner/order
//@access   Private/Admin
exports.updateBannerOrder = async (req, res, next) => {
	try {
		const { bannerIds } = req.body

		if (!bannerIds || !Array.isArray(bannerIds)) {
			return res.status(400).json({ 
				success: false, 
				message: 'Please provide an array of banner IDs in the correct order' 
			})
		}

		// Update the order of each banner
		const updatePromises = bannerIds.map((bannerId, index) => {
			return Banner.findByIdAndUpdate(bannerId, { order: index + 1 }, { new: true })
		})

		const updatedBanners = await Promise.all(updatePromises)
		res.status(200).json({ success: true, data: updatedBanners })
	} catch (err) {
		res.status(400).json({ success: false, message: err.message })
	}
}