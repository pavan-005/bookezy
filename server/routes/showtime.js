const express = require('express')
const router = express.Router()

const { protect, authorize } = require('../middleware/auth')
const {
	addShowtime,
	getShowtime,
	deleteShowtime,
	deletePreviousShowtime,
	getShowtimes,
	deleteShowtimes,
	getShowtimeWithUser,
	getUnreleasedShowtimes,
	updateShowtime,
	checkScreenAvailability,
	getShowtimesByScreen,
	getUnreleasedShowtimesByScreen,
	getShowtimesByCinema,
	getUnreleasedShowtimesByCinema
} = require('../controllers/showtimeController')

router
	.route('/')
	.get(getShowtimes)
	.post(protect, authorize('admin'), addShowtime)
	.delete(protect, authorize('admin'), deleteShowtimes)
router.route('/unreleased').get(protect, authorize('admin'), getUnreleasedShowtimes)
router.route('/previous').delete(protect, authorize('admin'), deletePreviousShowtime)
router.route('/screen/unreleased/:screenId/:date/:timezone').get(protect, authorize('admin'), getUnreleasedShowtimesByScreen)
router.route('/screen/:screenId/:date/:timezone').get(getShowtimesByScreen)
router.route('/cinema/unreleased/:cinemaId/:date/:timezone').get(protect, authorize('admin'), getUnreleasedShowtimesByCinema)
router.route('/cinema/:cinemaId/:date/:timezone').get(getShowtimesByCinema)
router.route('/user/:id').get(protect, authorize('admin'), getShowtimeWithUser)
router.route('/availability/:screenId').get(checkScreenAvailability)
router
	.route('/:id')
	.get(getShowtime)
	.put(protect, authorize('admin'), updateShowtime)
	.delete(protect, authorize('admin'), deleteShowtime)

module.exports = router
