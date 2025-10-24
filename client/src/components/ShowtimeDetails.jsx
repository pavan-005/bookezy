import { EyeIcon, EyeSlashIcon, ClockIcon } from '@heroicons/react/24/outline'
import { TrashIcon } from '@heroicons/react/24/solid'
import { useContext, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { AuthContext } from '../context/AuthContext'

const ShowtimeDetails = ({ showDeleteBtn, showtime, fetchShowtime }) => {
	const { auth, api } = useContext(AuthContext)
	const navigate = useNavigate()
	const [isDeletingShowtimes, SetIsDeletingShowtimes] = useState(false)
	const [isReleasingShowtime, setIsReleasingShowtime] = useState(false)
	const [isUnreleasingShowtime, setIsUnreleasingShowtime] = useState(false)

	const handleDelete = () => {
		const confirmed = window.confirm(`Do you want to delete this showtime, including its tickets?`)
		if (confirmed) {
			onDeleteShowtime()
		}
	}

	const onDeleteShowtime = async () => {
		try {
			SetIsDeletingShowtimes(true)
			const response = await api.delete(`/api/showtime/${showtime._id}`)
			// console.log(response.data)
			navigate('/cinema')
			toast.success('Delete showtime successful!', {
				position: 'top-center',
				autoClose: 2000,
				pauseOnHover: false
			})
		} catch (error) {
			console.error(error)
			toast.error('Error', {
				position: 'top-center',
				autoClose: 2000,
				pauseOnHover: false
			})
		} finally {
			SetIsDeletingShowtimes(false)
		}
	}

	const handleReleaseShowtime = () => {
		const confirmed = window.confirm(`Do you want to release this showtime?`)
		if (confirmed) {
			onReleaseShowtime()
		}
	}

	const onReleaseShowtime = async () => {
		setIsReleasingShowtime(true)
		try {
			const response = await api.put(
				`/api/showtime/${showtime._id}`,
				{ isRelease: true }
			)
			await fetchShowtime()
			toast.success(`Release showtime successful!`, {
				position: 'top-center',
				autoClose: 2000,
				pauseOnHover: false
			})
		} catch (error) {
			console.error(error)
			toast.error('Error', {
				position: 'top-center',
				autoClose: 2000,
				pauseOnHover: false
			})
		} finally {
			setIsReleasingShowtime(false)
		}
	}

	const handleUnreleasedShowtime = () => {
		const confirmed = window.confirm(`Do you want to unreleased this showtime?`)
		if (confirmed) {
			onUnreleasedShowtime()
		}
	}

	const onUnreleasedShowtime = async () => {
		setIsUnreleasingShowtime(true)
		try {
			const response = await api.put(
				`/api/showtime/${showtime._id}`,
				{ isRelease: false }
			)
			await fetchShowtime()
			toast.success(`Unreleased showtime successful!`, {
				position: 'top-center',
				autoClose: 2000,
				pauseOnHover: false
			})
		} catch (error) {
			console.error(error)
			toast.error('Error', {
				position: 'top-center',
				autoClose: 2000,
				pauseOnHover: false
			})
		} finally {
			setIsUnreleasingShowtime(false)
		}
	}

	return (
		<>
			{/* Admin Controls */}
			{showDeleteBtn && auth.role === 'admin' && (
				<div className="mb-4 flex justify-end gap-2 animate-in fade-in-0 slide-in-from-top-2 duration-500">
					{!showtime.isRelease && (
						<button
							title="Release this showtime"
							className="group flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white shadow-md transition-all duration-200 hover:bg-emerald-600 hover:scale-105 hover:shadow-lg disabled:opacity-50"
							onClick={() => handleReleaseShowtime(true)}
							disabled={isReleasingShowtime}
						>
							{isReleasingShowtime ? (
								<div className="h-3 w-3 animate-spin rounded-full border border-white/30 border-t-white"></div>
							) : (
								<>
									<EyeIcon className="h-3.5 w-3.5" />
									<span>Release</span>
								</>
							)}
						</button>
					)}
					{showtime.isRelease && (
						<button
							title="Unrelease this showtime"
							className="group flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white shadow-md transition-all duration-200 hover:bg-amber-600 hover:scale-105 hover:shadow-lg disabled:opacity-50"
							onClick={() => handleUnreleasedShowtime(true)}
							disabled={isUnreleasingShowtime}
						>
							{isUnreleasingShowtime ? (
								<div className="h-3 w-3 animate-spin rounded-full border border-white/30 border-t-white"></div>
							) : (
								<>
									<EyeSlashIcon className="h-3.5 w-3.5" />
									<span>Unrelease</span>
								</>
							)}
						</button>
					)}
					<button
						className="group flex items-center gap-1.5 rounded-lg bg-red-500 px-3 py-1.5 text-xs font-semibold text-white shadow-md transition-all duration-200 hover:bg-red-600 hover:scale-105 hover:shadow-lg disabled:opacity-50"
						onClick={() => handleDelete()}
						disabled={isDeletingShowtimes}
					>
						{isDeletingShowtimes ? (
							<div className="h-3 w-3 animate-spin rounded-full border border-white/30 border-t-white"></div>
						) : (
							<>
								<TrashIcon className="h-3.5 w-3.5" />
								<span>Delete</span>
							</>
						)}
					</button>
				</div>
			)}

			{/* Minimal Card Design */}
			<div className="group relative overflow-hidden rounded-2xl bg-gray-100 dark:bg-white/10 backdrop-blur-xl border border-gray-200 dark:border-white/20 shadow-none transition-all duration-300">
				{/* Subtle Background Pattern */}
				<div className="absolute inset-0 opacity-5">
					<div className="absolute inset-0 bg-gradient-to-br from-cyan-50 to-purple-50"></div>
					<div className="absolute inset-0" style={{
						backgroundImage: `radial-gradient(circle at 25% 25%, rgba(99, 102, 241, 0.1) 0%, transparent 50%),
										radial-gradient(circle at 75% 75%, rgba(168, 85, 247, 0.1) 0%, transparent 50%)`
					}}></div>
				</div>

				{/* Header */}
				<div className="relative flex items-center justify-between">
					{/* Empty space for balance */}
					<div></div>
				</div>

				{/* Content */}
				<div className="relative p-4">
					{/* Unreleased Indication - Outside Movie Details Section */}
					{!showtime?.isRelease && (
						<div className="mb-4 flex items-center justify-center">
							<div className="flex items-center gap-2 rounded-lg bg-amber-500/20 border border-amber-400/30 px-3 py-1.5 backdrop-blur-sm">
								<EyeSlashIcon className="h-4 w-4 text-amber-400" />
								<span className="text-sm font-semibold text-amber-300">Unreleased</span>
							</div>
						</div>
					)}

					<div className="flex flex-col sm:flex-row gap-4 sm:gap-6">
						{/* Movie Poster & Details */}
						<div className="flex-shrink-0 w-full sm:w-auto">
							
							<div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
								{/* Movie Poster */}
								<img
									src={showtime?.movie?.img}
									className="w-20 h-28 object-cover rounded-lg shadow-sm transition-transform duration-300 md:group-hover:scale-105"
									alt={showtime?.movie?.name}
								/>

								{/* Movie Details */}
								<div className="min-w-0 flex-1 text-center sm:text-left">
									<h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 leading-tight line-clamp-2">
										{showtime?.movie?.name}
									</h3>

									{/* Movie Meta */}
									<div className="flex items-center justify-center sm:justify-start gap-4 text-base text-gray-900 dark:text-white">
										{showtime?.movie?.ageRating && (
											<div className="flex items-center gap-1">
												<span className="font-medium text-red-500">{showtime.movie.ageRating}</span>
											</div>
										)}
										<div className="flex items-center gap-1">
											<ClockIcon className="w-4 h-4 text-gray-900 dark:text-white" />
											<span>{showtime?.movie?.length || '-'} min</span>
										</div>
									</div>
								</div>
							</div>
						</div>

						{/* Cinema & Showtime Info */}
						<div className="flex-1 min-w-0 sm:text-right">
							{/* Cinema Info */}
							<div className="flex items-center justify-center sm:justify-end gap-3 mb-1">
								<div className="text-center sm:text-right">
									<p className="text-xl font-semibold text-gray-900 dark:text-white">
										{showtime?.screen?.cinema.name}
										{showtime?.screen?.cinema?.location && showtime?.screen?.cinema?.location.trim() && (
											<span className="text-base font-normal text-gray-600 dark:text-white ml-1">
												{showtime.screen.cinema.location}
											</span>
										)}
									</p>
									<p className="text-base font-medium text-gray-900 dark:text-white">Screen {showtime?.screen?.number}</p>
								</div>
							</div>

							{/* Showtime */}
							<div className="flex flex-col items-center sm:items-end">
								<div className="flex items-center gap-2 mb-1">
									<div className="text-sm text-gray-900 dark:text-white uppercase tracking-wide">
										{showtime?.showtime && new Date(showtime?.showtime).toLocaleString('default', { weekday: 'short' })}
									</div>
									<div className="text-2xl font-bold text-gray-900 dark:text-white">
										{showtime?.showtime && `${new Date(showtime?.showtime).getHours().toString().padStart(2, '0')}:${new Date(showtime?.showtime).getMinutes().toString().padStart(2, '0')}`}
									</div>
								</div>
								<div className="text-sm text-gray-600 dark:text-white">
									{showtime?.showtime && `${new Date(showtime?.showtime).getDate()} ${new Date(showtime?.showtime).toLocaleString('default', { month: 'short' })}`}
								</div>
							</div>
						</div>
					</div>
				</div>

				{/* Subtle Bottom Accent */}
				<div className="hidden md:block h-0.5 bg-gradient-to-r from-cyan-500 via-purple-500 to-cyan-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
			</div>
		</>
	)
}

export default ShowtimeDetails
