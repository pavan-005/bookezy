const express = require('express')
const {
	getBanners,
	getAllBanners,
	getBanner,
	createBanner,
	updateBanner,
	deleteBanner,
	updateBannerOrder
} = require('../controllers/bannerController')
const router = express.Router()

const { protect, authorize } = require('../middleware/auth')

router.route('/').get(getBanners).post(protect, authorize('admin'), createBanner)
router.route('/all').get(protect, authorize('admin'), getAllBanners)
router.route('/order').put(protect, authorize('admin'), updateBannerOrder)
router
	.route('/:id')
	.get(getBanner)
	.put(protect, authorize('admin'), updateBanner)
	.delete(protect, authorize('admin'), deleteBanner)

module.exports = router