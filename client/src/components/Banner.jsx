import { useState, useEffect, useContext, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, PencilIcon, TrashIcon, EyeSlashIcon } from '@heroicons/react/24/outline'
import { PlayIcon as PlayIconSolid, EyeIcon } from '@heroicons/react/24/solid'
import { AuthContext } from '../context/AuthContext'
import axios from 'axios'
import { toast } from 'react-toastify'
import ShimmerLoading from './ShimmerLoading'

const Banner = () => {
	const { auth, api } = useContext(AuthContext)
	const navigate = useNavigate()

	// Default generic banners used when no custom banners exist or API fails
	const defaultBanners = [
		{
			_id: '1',
			title: 'Welcome to Bookezy',
			subtitle: 'Book your favorite movies with ease',
			image: 'https://images.unsplash.com/photo-1542204165-65bf26472b9b?w=1200&h=400&fit=crop&auto=format&q=80',
			link: '',
			active: true
		},
		{
			_id: '2',
			title: 'Now Showing',
			subtitle: 'Experience the latest blockbusters',
			image: 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=1200&h=400&fit=crop&auto=format&q=80',
			link: '',
			active: true
		},
		{
			_id: '3',
			title: 'Book Your Seats Now',
			subtitle: 'Easy online booking with instant confirmation',
			image: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=1200&h=400&fit=crop&auto=format&q=80',
			link: '',
			active: true
		}
	]

	const [banners, setBanners] = useState([])
	const [currentBanner, setCurrentBanner] = useState(0)
	const [isEditing, setIsEditing] = useState(false)
	const [editingBanner, setEditingBanner] = useState(null)
	const [isAutoPlay, setIsAutoPlay] = useState(true)
	const [isTransitioning, setIsTransitioning] = useState(false)
	const [isHovered, setIsHovered] = useState(false)
	const [showManagement, setShowManagement] = useState(false) // Control management interface visibility
	const [activeTab, setActiveTab] = useState('active') // 'active', 'inactive', 'add'
	
	// Touch/swipe handling state
	const [touchStart, setTouchStart] = useState(null)
	const [touchEnd, setTouchEnd] = useState(null)
	const [newBanner, setNewBanner] = useState({
		title: '',
		subtitle: '',
		image: '',
		link: '',
		active: true
	})
	const manageBannerRef = useRef(null)
	const tabNavigationRef = useRef(null)
	const addBannerButtonRef = useRef(null)
	const [isAddButtonClicked, setIsAddButtonClicked] = useState(false)
	const [isLoading, setIsLoading] = useState(true)

	// Auto-scroll banners with pause on hover
	useEffect(() => {
		const activeBanners = banners.filter(banner => banner.active)
		if (activeBanners.length <= 1 || !isAutoPlay || isHovered) return
		
		const timer = setInterval(() => {
			setIsTransitioning(true)
			setTimeout(() => {
				setCurrentBanner((prev) => (prev + 1) % activeBanners.length)
				setIsTransitioning(false)
			}, 150)
		}, 6000) // Change banner every 6 seconds

		return () => clearInterval(timer)
	}, [banners.length, isAutoPlay, isHovered])

	// Reset currentBanner if it's out of bounds for active banners
	useEffect(() => {
		const activeBanners = banners.filter(banner => banner.active)
		if (currentBanner >= activeBanners.length && activeBanners.length > 0) {
			setCurrentBanner(0)
		}
	}, [banners, currentBanner])

	// Touch/swipe handlers for mobile
	const handleTouchStart = (e) => {
		setTouchEnd(null) // Reset touchEnd
		setTouchStart(e.targetTouches[0].clientX)
	}

	const handleTouchMove = (e) => {
		setTouchEnd(e.targetTouches[0].clientX)
	}

	const handleTouchEnd = () => {
		if (!touchStart || !touchEnd) return
		
		const distance = touchStart - touchEnd
		const isLeftSwipe = distance > 50
		const isRightSwipe = distance < -50
		
		const activeBanners = banners.filter(banner => banner.active)
		if (activeBanners.length <= 1) return
		
		if (isLeftSwipe) {
			// Swipe left - next banner
			setIsTransitioning(true)
			setTimeout(() => {
				setCurrentBanner((prev) => (prev + 1) % activeBanners.length)
				setIsTransitioning(false)
			}, 150)
		}
		
		if (isRightSwipe) {
			// Swipe right - previous banner
			setIsTransitioning(true)
			setTimeout(() => {
				setCurrentBanner((prev) => (prev - 1 + activeBanners.length) % activeBanners.length)
				setIsTransitioning(false)
			}, 150)
		}
	}

	// Fetch banners from API
	const fetchBanners = async () => {
		try {
			setIsLoading(true)
			const endpoint = auth.role === 'admin' ? '/banner/all' : '/banner'
			
			const response = await (auth.role === 'admin' ? api.get(endpoint) : axios.get(endpoint))
			const bannerData = response.data.data
			
			// If no banners exist (empty array), use default banners for non-admin users
			if (!bannerData || bannerData.length === 0) {
				if (auth.role === 'admin') {
					// For admins, show empty array so they see the admin interface
					setBanners([])
				} else {
					// For regular users, show default banners
					setBanners(defaultBanners)
				}
			} else {
				setBanners(bannerData)
			}
		} catch (error) {
			console.error('Error fetching banners:', error)
			// Fallback to default banners if API fails (only for non-admin users)
			if (auth.role !== 'admin') {
				setBanners(defaultBanners)
			} else {
				// For admins, show empty array so they see the admin interface
				setBanners([])
			}
		} finally {
			// Add delay to experience shimmer effect
			setTimeout(() => {
				setIsLoading(false)
			}, 750)
		}
	}

	useEffect(() => {
		fetchBanners()
	}, [])

	// Get count of active banners
	const activeBannerCount = banners.filter(banner => banner.active).length
	const canAddActiveBanner = activeBannerCount < 5

	const handlePrevious = () => {
		const activeBanners = banners.filter(banner => banner.active)
		setIsTransitioning(true)
		setTimeout(() => {
			setCurrentBanner((prev) => (prev - 1 + activeBanners.length) % activeBanners.length)
			setIsTransitioning(false)
		}, 150)
	}

	const handleNext = () => {
		const activeBanners = banners.filter(banner => banner.active)
		setIsTransitioning(true)
		setTimeout(() => {
			setCurrentBanner((prev) => (prev + 1) % activeBanners.length)
			setIsTransitioning(false)
		}, 150)
	}

	const handleDotClick = (index) => {
		if (index !== currentBanner) {
			setIsTransitioning(true)
			setTimeout(() => {
				setCurrentBanner(index)
				setIsTransitioning(false)
			}, 150)
		}
	}

	const handleBannerClick = (banner) => {
		if (banner.link && banner.link.trim()) {
			// Check if it's an external link
			if (banner.link.startsWith('http://') || banner.link.startsWith('https://')) {
				window.open(banner.link, '_blank', 'noopener,noreferrer')
			} else {
				// Internal link, use navigate
				navigate(banner.link)
			}
		}
	}

	const handleAddBanner = async () => {
		try {
			// If active limit reached, force new banner to be inactive
			const bannerToCreate = { ...newBanner }
			if (!canAddActiveBanner && newBanner.active) {
				bannerToCreate.active = false
			}

			const response = await api.post('/banner', bannerToCreate)
			
			setBanners([...banners, response.data.data])
			setNewBanner({ title: '', subtitle: '', image: '', link: '', active: true })
			setActiveTab(bannerToCreate.active ? 'active' : 'inactive') // Switch to appropriate tab
			
			// Scroll to manage banner button after successful add
			setTimeout(() => {
				document.getElementById('manage-banner-button')?.scrollIntoView({ 
					behavior: 'smooth', 
					block: 'start' 
				})
			}, 100)
			
			const message = !canAddActiveBanner && newBanner.active 
				? 'Banner added as inactive (active limit reached)!'
				: 'Banner added successfully!'
			
			toast.success(message, {
				position: 'top-center',
				autoClose: 3000
			})
		} catch (error) {
			console.error('Error adding banner:', error)
			toast.error(error.response?.data?.message || 'Error adding banner', {
				position: 'top-center',
				autoClose: 2000
			})
		}
	}

	const handleEditBanner = async () => {
		try {
			const response = await api.put(`/banner/${editingBanner._id}`, editingBanner)
			
			setBanners(banners.map(banner => 
				banner._id === editingBanner._id ? response.data.data : banner
			))
			setEditingBanner(null)
			setActiveTab(response.data.data.active ? 'active' : 'inactive') // Switch to appropriate tab
			
			// Scroll to manage banner button after successful update
			setTimeout(() => {
				document.getElementById('manage-banner-button')?.scrollIntoView({ 
					behavior: 'smooth', 
					block: 'start' 
				})
			}, 100)
			
			toast.success('Banner updated successfully!', {
				position: 'top-center',
				autoClose: 2000
			})
		} catch (error) {
			console.error('Error updating banner:', error)
			toast.error(error.response?.data?.message || 'Error updating banner', {
				position: 'top-center',
				autoClose: 2000
			})
		}
	}

	const handleDeleteBanner = async (bannerId) => {
		try {
			await api.delete(`/banner/${bannerId}`)
			
			setBanners(banners.filter(banner => banner._id !== bannerId))
			
			toast.success('Banner deleted successfully!', {
				position: 'top-center',
				autoClose: 2000
			})
		} catch (error) {
			console.error('Error deleting banner:', error)
			toast.error(error.response?.data?.message || 'Error deleting banner', {
				position: 'top-center',
				autoClose: 2000
			})
		}
	}

	const handleToggleActive = async (bannerId, currentActiveStatus) => {
		try {
			const response = await api.put(`/banner/${bannerId}`, 
				{ active: !currentActiveStatus })
			
			setBanners(banners.map(banner => 
				banner._id === bannerId ? response.data.data : banner
			))
			
			toast.success(`Banner ${!currentActiveStatus ? 'activated' : 'deactivated'} successfully!`, {
				position: 'top-center',
				autoClose: 2000
			})
		} catch (error) {
			console.error('Error toggling banner status:', error)
			toast.error(error.response?.data?.message || 'Error updating banner status', {
				position: 'top-center',
				autoClose: 2000
			})
		}
	}

	const handleDeactivateOldest = async () => {
		try {
			// Find the oldest active banner
			const activeBanners = banners.filter(banner => banner.active)
			if (activeBanners.length === 0) return

			const oldestBanner = activeBanners.reduce((oldest, current) => 
				new Date(current.createdAt) < new Date(oldest.createdAt) ? current : oldest
			)

			const response = await api.put(`/banner/${oldestBanner._id}`, 
				{ ...oldestBanner, active: false })

			setBanners(banners.map(banner => 
				banner._id === oldestBanner._id ? response.data.data : banner
			))

			toast.success(`Deactivated "${oldestBanner.title}"`, {
				position: 'top-center',
				autoClose: 2000
			})
		} catch (error) {
			console.error('Error deactivating banner:', error)
			toast.error('Error deactivating banner', {
				position: 'top-center',
				autoClose: 2000
			})
		}
	}

	const renderBannerForm = (banner, isEdit = false) => (
		<div className="relative">
			{/* Header */}
			<div className="flex items-center gap-3 mb-6">
				<div className="p-2 bg-cyan-600 rounded-xl">
					<svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={isEdit ? "M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" : "M12 6v6m0 0v6m0-6h6m-6 0H6"} />
					</svg>
				</div>
				<h3 className="text-2xl font-bold text-gray-900 dark:text-white">
					{isEdit ? 'Edit Banner' : 'Create New Banner'}
				</h3>
			</div>

			<div className="space-y-6">
				{/* Title Input */}
				<div className="group">
					<label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-2">Banner Title</label>
					<div className="relative">
						<input
							type="text"
							placeholder="Enter compelling banner title..."
							value={isEdit ? (editingBanner?.title || '') : (newBanner?.title || '')}
							onChange={(e) => isEdit 
								? setEditingBanner({...editingBanner, title: e.target.value})
								: setNewBanner({...newBanner, title: e.target.value})
							}
							className="w-full px-4 py-3 bg-gray-50 dark:bg-white/10 border border-gray-300 dark:border-white/20 rounded-xl text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-slate-400 focus:border-cyan-600 dark:focus:border-cyan-400 focus:ring-2 focus:ring-cyan-600/20 dark:focus:ring-cyan-400/20 transition-all duration-300"
						/>
					</div>
				</div>

				{/* Subtitle Input */}
				<div className="group">
					<label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-2">Banner Subtitle</label>
					<div className="relative">
						<input
							type="text"
							placeholder="Add descriptive subtitle..."
							value={isEdit ? (editingBanner?.subtitle || '') : (newBanner?.subtitle || '')}
							onChange={(e) => isEdit 
								? setEditingBanner({...editingBanner, subtitle: e.target.value})
								: setNewBanner({...newBanner, subtitle: e.target.value})
							}
							className="w-full px-4 py-3 bg-gray-50 dark:bg-white/10 border border-gray-300 dark:border-white/20 rounded-xl text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-slate-400 focus:border-cyan-600 dark:focus:border-cyan-400 focus:ring-2 focus:ring-cyan-600/20 dark:focus:ring-cyan-400/20 transition-all duration-300"
						/>
					</div>
				</div>

				{/* URL Fields - Side by side on desktop */}
				<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
					{/* Image URL Input */}
					<div className="group">
						<label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-2">Banner Image URL</label>
						<div className="relative">
							<input
								type="url"
								placeholder="https://example.com/banner-image.jpg"
								value={isEdit ? (editingBanner?.image || '') : (newBanner?.image || '')}
								onChange={(e) => isEdit 
									? setEditingBanner({...editingBanner, image: e.target.value})
									: setNewBanner({...newBanner, image: e.target.value})
								}
								className="w-full px-4 py-3 bg-gray-50 dark:bg-white/10 border border-gray-300 dark:border-white/20 rounded-xl text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-slate-400 focus:border-cyan-600 dark:focus:border-cyan-400 focus:ring-2 focus:ring-cyan-600/20 dark:focus:ring-cyan-400/20 transition-all duration-300"
							/>
							<div className="absolute right-3 top-1/2 -translate-y-1/2">
								<svg className="w-5 h-5 text-gray-400 dark:text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
								</svg>
							</div>
						</div>
					</div>

					{/* Link Input */}
					<div className="group">
						<label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-2">Redirect Link (Optional)</label>
						<div className="relative">
							<input
								type="url"
								placeholder="https://example.com/destination (optional)"
								value={isEdit ? (editingBanner?.link || '') : (newBanner?.link || '')}
								onChange={(e) => isEdit 
									? setEditingBanner({...editingBanner, link: e.target.value})
									: setNewBanner({...newBanner, link: e.target.value})
								}
								className="w-full px-4 py-3 bg-gray-50 dark:bg-white/10 border border-gray-300 dark:border-white/20 rounded-xl text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-slate-400 focus:border-cyan-600 dark:focus:border-cyan-400 focus:ring-2 focus:ring-cyan-600/20 dark:focus:ring-cyan-400/20 transition-all duration-300"
							/>
							<div className="absolute right-3 top-1/2 -translate-y-1/2">
								<svg className="w-5 h-5 text-gray-400 dark:text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
								</svg>
							</div>
						</div>
					</div>
				</div>

				{/* Active Status */}
				<div className="space-y-3">
					<div 
						className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl cursor-pointer md:hover:bg-gray-100 dark:md:hover:bg-white/10 transition-all duration-300"
						onClick={() => {
							const currentActive = isEdit ? (editingBanner?.active || false) : (newBanner?.active || false)
							const canToggle = canAddActiveBanner || currentActive || isEdit
							
							if (canToggle) {
								if (isEdit) {
									setEditingBanner({...editingBanner, active: !currentActive})
								} else {
									setNewBanner({...newBanner, active: !currentActive})
								}
							}
						}}
					>
						<div className="flex items-center">
							<input
								type="checkbox"
								id="active"
								checked={isEdit ? (editingBanner?.active || false) : (newBanner?.active || false)}
								onChange={() => {}} // Controlled by card click
								disabled={!canAddActiveBanner && (isEdit ? editingBanner?.active === false : newBanner?.active === false) && !isEdit}
								className="w-5 h-5 text-cyan-600 rounded-lg focus:ring-2 focus:ring-cyan-500 transition-all duration-300 pointer-events-none"
							/>
						</div>
						<div className="flex-1 ml-1">
							<div className="text-sm font-semibold text-gray-700 dark:text-slate-300 select-none">
								Make this banner active
							</div>
						</div>
						<div className={`px-3 py-1 rounded-lg text-xs font-medium ${
							(isEdit ? editingBanner?.active : newBanner?.active) ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200' : 'bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-300'
						}`}>
							{(isEdit ? editingBanner?.active : newBanner?.active) ? '● Active' : '● Inactive'}
						</div>
					</div>
					
					{!canAddActiveBanner && (isEdit ? editingBanner?.active : newBanner?.active) && !isEdit && (
						<div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
							<div className="p-1 bg-amber-100 rounded-lg">
								<svg className="w-4 h-4 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
								</svg>
							</div>
							<p className="text-sm text-amber-700 font-medium">
								This banner will be created as inactive due to the 5 active banner limit.
							</p>
						</div>
					)}
				</div>

				{/* Action Buttons */}
				<div className="flex gap-4 pt-4">
					<button
						onClick={isEdit ? handleEditBanner : handleAddBanner}
						className="flex-1 bg-cyan-600 md:hover:bg-cyan-700 text-white font-semibold py-3 px-6 rounded-xl transition-colors"
					>
						{isEdit ? '✨ Update Banner' : '🚀 Create Banner'}
					</button>
					<button
						onClick={() => {
							setEditingBanner(null)
							setNewBanner({ title: '', subtitle: '', image: '', link: '', active: true })
							setActiveTab('active') // Navigate back to active tab
						}}
						className="px-6 py-3 bg-gray-200 dark:bg-slate-700 md:hover:bg-gray-300 dark:md:hover:bg-slate-600 text-gray-700 dark:text-slate-200 font-semibold rounded-xl transition-colors"
					>
						Cancel
					</button>
				</div>
			</div>
		</div>
	)

	// Filter active banners for main display
	const activeBanners = banners.filter(banner => banner.active)

	return (
		<div className="relative">
			{/* Main Banner Display */}
			{isLoading ? (
				<ShimmerLoading variant="banners" count={1} />
			) : activeBanners.length > 0 ? (
				<div 
					className="relative h-48 sm:h-64 lg:h-80 xl:h-96 overflow-hidden rounded-xl shadow-lg cursor-pointer select-none touch-manipulation"
					style={{ WebkitTapHighlightColor: 'transparent' }}
					onMouseEnter={() => setIsHovered(true)}
					onMouseLeave={() => setIsHovered(false)}
					onTouchStart={handleTouchStart}
					onTouchMove={handleTouchMove}
					onTouchEnd={handleTouchEnd}
				>
					{/* Background */}
					<div className="absolute inset-0">
						{activeBanners.map((banner, index) => (
							<div
								key={banner._id}
								className={`absolute inset-0 transition-all duration-1000 ease-out ${
									index === currentBanner 
										? 'opacity-100 scale-100' 
										: 'opacity-0 scale-105'
								} ${isTransitioning ? 'blur-sm' : 'blur-0'}`}
							>
								<img
									src={banner.image}
									alt={banner.title}
									className="w-full h-full object-cover"
									loading={index === 0 ? 'eager' : 'lazy'}
								/>
								
								{/* Simple overlay */}
								<div className="absolute inset-0 bg-black/40" />
							</div>
						))}
					</div>

					{/* Content */}
					<div className="relative h-full flex items-center justify-between p-6 sm:p-8 lg:p-12">
						<div className="flex-1 max-w-2xl">
							{activeBanners.map((banner, index) => (
								<div
									key={banner._id}
									className={`transition-all duration-700 ease-out ${
										index === currentBanner 
											? 'opacity-100 translate-y-0' 
											: 'opacity-0 translate-y-8'
									}`}
									style={{ display: index === currentBanner ? 'block' : 'none' }}
									onClick={() => handleBannerClick(banner)}
								>
									{/* Title */}
									<h2 className="text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-bold mb-4 text-white leading-tight">
										{banner.title}
									</h2>

									{/* Subtitle */}
									<p className="text-lg sm:text-xl lg:text-2xl text-gray-200 mb-8 leading-relaxed max-w-lg">
										{banner.subtitle}
									</p>

									{/* Action buttons */}
									<div className="flex flex-col sm:flex-row gap-4">
										{banner.link && banner.link.trim() && (
											<button
												onClick={(e) => {
													e.stopPropagation()
													handleBannerClick(banner)
												}}
												className="inline-flex items-center gap-3 bg-cyan-600 hover:bg-cyan-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
											>
												<PlayIconSolid className="h-5 w-5" />
												<span>Explore Now</span>
											</button>
										)}
									</div>
								</div>
							))}
						</div>
					</div>

					{/* Enhanced Navigation */}
					{activeBanners.length > 1 && (
						<>
							{/* Clickable Navigation Strips - Always Active */}
							<button
								onClick={(e) => {
									e.stopPropagation()
									handlePrevious()
								}}
								className="absolute left-0 top-0 bottom-0 w-16 sm:w-20 z-30 group/strip"
							>
								{/* Previous Arrow - Hidden on Mobile */}
								<div className="hidden sm:block absolute left-1 sm:left-1 top-1/2 -translate-y-1/2 text-white p-1.5 transition-opacity duration-300">
									<ChevronLeftIcon className="w-4 h-4 sm:w-5 sm:h-5 drop-shadow-lg" />
								</div>
							</button>
							
							<button
								onClick={(e) => {
									e.stopPropagation()
									handleNext()
								}}
								className="absolute right-0 top-0 bottom-0 w-16 sm:w-20 z-30 group/strip"
							>
								{/* Next Arrow - Hidden on Mobile */}
								<div className="hidden sm:block absolute right-1 sm:right-1 top-1/2 -translate-y-1/2 text-white p-1.5 transition-opacity duration-300">
									<ChevronRightIcon className="w-4 h-4 sm:w-5 sm:h-5 drop-shadow-lg" />
								</div>
							</button>

							{/* Dots Indicator - Inside Banner */}
							<div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 z-20">
								<div className="flex items-center gap-3">
									{activeBanners.map((_, index) => (
										<button
											key={index}
											onClick={(e) => {
												e.stopPropagation()
												handleDotClick(index)
											}}
											className={`transition-all duration-300 ${
												index === currentBanner 
													? 'w-8 h-3 bg-white rounded-full' 
													: 'w-3 h-3 bg-white/50 hover:bg-white/75 rounded-full'
											}`}
										/>
									))}
								</div>
							</div>
						</>
					)}
				</div>
			) : auth.role === 'admin' ? (
				<div className="relative h-48 sm:h-64 lg:h-80 xl:h-96 flex items-center justify-center rounded-xl border-2 border-dashed border-gray-500 bg-gray-700">
					<div className="text-center px-4 sm:px-6">
						<div className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-3 sm:mb-4 rounded-full bg-gray-800 flex items-center justify-center">
							<svg className="w-6 h-6 sm:w-8 sm:h-8 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
							</svg>
						</div>
						<h3 className="text-lg sm:text-xl font-semibold text-white mb-2">No banners yet</h3>
						<p className="text-sm sm:text-base text-white/80 mb-3 sm:mb-4">Create your first banner to get started</p>
						<button
							onClick={() => {
								setShowManagement(true)
								setActiveTab('add')
								setIsEditing(true)
								// Scroll to the Add Banner button
								setTimeout(() => {
									addBannerButtonRef.current?.scrollIntoView({ 
										behavior: 'smooth', 
										block: 'start' 
									})
								}, 100)
							}}
							className="bg-cyan-600 hover:bg-cyan-700 text-white px-6 py-2 sm:px-8 sm:py-3 rounded-lg transition-colors text-sm sm:text-base font-medium"
						>
							Add Your First Banner
						</button>
					</div>
				</div>
			) : null}

			{/* Manage Banner Button - Always show for admin */}
			{auth.role === 'admin' && (
				<div className="mt-6 flex justify-center" id="manage-banner-button">
					<button
						onClick={() => {
							setShowManagement(!showManagement)
							// Auto-scroll to button when opening management interface
							if (!showManagement) {
								setTimeout(() => {
									document.getElementById('manage-banner-button')?.scrollIntoView({ 
										behavior: 'smooth', 
										block: 'start' 
									})
								}, 100)
							}
						}}
						className="flex items-center gap-4 bg-cyan-600 hover:bg-cyan-700 text-white font-semibold py-4 px-8 rounded-xl transition-colors text-lg"
					>
						<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
						</svg>
						Manage Banners
						<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={
								showManagement 
									? "M5 15l7-7 7 7"
									: "M19 9l-7 7-7-7"
							} />
						</svg>
					</button>
				</div>
			)}

			{/* Admin Controls */}
			{auth.role === 'admin' && showManagement && (
				<div ref={manageBannerRef} className="mt-4 sm:mt-8 space-y-4 sm:space-y-6 banner-management-interface">
					{/* Modern Header - Mobile Responsive */}
					<div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl sm:rounded-2xl">
						{/* Header Content */}
						<div className="p-4 sm:p-6">
							<div className="flex justify-between items-start mb-4 sm:mb-6">
								<div className="flex-1">
									<div className="flex items-center gap-2 sm:gap-3 mb-3">
										<div className="p-1.5 sm:p-2 bg-cyan-500/20 rounded-lg sm:rounded-xl">
											<svg className="w-4 h-4 sm:w-6 sm:h-6 text-cyan-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
											</svg>
										</div>
										<h3 className="text-lg sm:text-2xl font-bold text-gray-900 dark:text-gray-100">Banner Management</h3>
									</div>
									
									{/* Stats Cards - Mobile Responsive */}
									<div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4">
										<div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg sm:rounded-xl px-3 sm:px-4 py-1.5 sm:py-2">
											<div className="w-2 h-2 bg-green-500 rounded-full" />
											<span className="text-gray-600 dark:text-gray-300 text-xs sm:text-sm font-medium">Active</span>
											<span className={`font-bold text-sm sm:text-lg ${activeBannerCount >= 5 ? 'text-red-600 dark:text-red-400' : 'text-cyan-600 dark:text-cyan-400'}`}>
												{activeBannerCount}/5
											</span>
										</div>
										<div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg sm:rounded-xl px-3 sm:px-4 py-1.5 sm:py-2">
											<div className="w-2 h-2 bg-cyan-500 rounded-full" />
											<span className="text-gray-600 dark:text-gray-300 text-xs sm:text-sm font-medium">Total</span>
											<span className="font-bold text-sm sm:text-lg text-cyan-600 dark:text-cyan-400">{banners.length}</span>
										</div>
										{/* Add Banner Button - Mobile Responsive */}
										<button
											ref={addBannerButtonRef}
											onClick={() => {
												setActiveTab('add')
												setIsAddButtonClicked(true)
												// Reset animation after duration
												setTimeout(() => setIsAddButtonClicked(false), 300)
												// Scroll to this button
												setTimeout(() => {
													addBannerButtonRef.current?.scrollIntoView({ 
														behavior: 'smooth',
														block: 'start'
													})
												}, 100)
											}}
											className="flex items-center gap-1.5 sm:gap-2 bg-cyan-600 hover:bg-cyan-700 text-white font-medium px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg sm:rounded-xl transition-colors text-sm sm:text-base"
										>
											<PlusIcon className={`w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-300 ${isAddButtonClicked ? 'rotate-180' : ''}`} />
											<span className="hidden sm:inline">Add Banner</span>
											<span className="sm:hidden">Add</span>
										</button>
									</div>
									
									{/* Warning Alert - Mobile Responsive */}
									{activeBannerCount >= 5 && (
										<div className="mt-3 sm:mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-lg sm:rounded-xl px-3 sm:px-4 py-2 sm:py-3">
											<div className="flex items-center gap-2 sm:gap-3">
												<div className="p-1 bg-amber-100 dark:bg-amber-800 rounded-lg">
													<svg className="w-3 h-3 sm:w-4 sm:h-4 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
														<path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
													</svg>
												</div>
												<span className="text-amber-800 dark:text-amber-200 text-xs sm:text-sm font-medium">Maximum active banners reached</span>
											</div>
											<button
												onClick={handleDeactivateOldest}
												className="bg-amber-600 md:hover:bg-amber-700 text-white text-xs sm:text-sm font-medium px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg transition-colors w-full sm:w-auto"
											>
												Deactivate Oldest
											</button>
										</div>
									)}
								</div>
							</div>

							{/* Tab Navigation - Mobile Responsive */}
							<div className="flex justify-center mt-4 sm:mt-0">
								<div ref={tabNavigationRef} className="inline-flex items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-1 overflow-x-auto w-full sm:w-auto">
									<button
										onClick={() => setActiveTab('active')}
										className={`${activeTab === 'active' ? 'bg-cyan-600 text-white shadow-sm' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'} rounded-full px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 sm:gap-2 flex-shrink-0`}
									>
										<div className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${activeTab === 'active' ? 'bg-white' : 'bg-gray-400 dark:bg-gray-500'}`} />
										<span className="hidden sm:inline">Active</span>
										<span className="sm:hidden">Act</span>
										<span className="text-xs">({banners.filter(b => b.active).length})</span>
									</button>
									<button
										onClick={() => setActiveTab('inactive')}
										className={`${activeTab === 'inactive' ? 'bg-cyan-600 text-white shadow-sm' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'} rounded-full px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 sm:gap-2 flex-shrink-0`}
									>
										<div className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${activeTab === 'inactive' ? 'bg-white' : 'bg-gray-400 dark:bg-gray-500'}`} />
										<span className="hidden sm:inline">Inactive</span>
										<span className="sm:hidden">Inact</span>
										<span className="text-xs">({banners.filter(b => !b.active).length})</span>
									</button>
									<button
										onClick={() => {
											setActiveTab('add')
											// Scroll to the Add Banner button at the top
											setTimeout(() => {
												addBannerButtonRef.current?.scrollIntoView({ 
													behavior: 'smooth',
													block: 'start'
												})
											}, 100)
										}}
										className={`${activeTab === 'add' ? 'bg-cyan-600 text-white shadow-sm' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'} rounded-full px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 sm:gap-2 flex-shrink-0`}
									>
										<PlusIcon className={`w-3 h-3 sm:w-4 sm:h-4 ${activeTab === 'add' ? 'text-white' : 'text-gray-600 dark:text-gray-400'}`} />
										<span className="hidden sm:inline">Add Banner</span>
										<span className="sm:hidden">Add</span>
									</button>
								</div>
							</div>
						</div>

						{/* Tab Content */}
						<div className="p-6 pt-0">
							{/* Active Banners Tab */}
							{activeTab === 'active' && (
								<div className="space-y-3 sm:space-y-4">
									{banners.filter(banner => banner.active).length > 0 ? (
										banners.filter(banner => banner.active).map((banner, index) => (
											<div key={banner._id} className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg sm:rounded-xl p-3 sm:p-4 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
												<div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
													{/* Banner Image */}
													<div className="flex-shrink-0">
														<div 
															className="relative w-full sm:w-28 h-20 sm:h-20 rounded-lg overflow-hidden bg-white/10 cursor-pointer hover:opacity-80 transition-opacity"
															onClick={() => window.open(banner.image, '_blank', 'noopener,noreferrer')}
														>
															<img
																src={banner.image}
																alt={banner.title}
																className="w-full h-full object-cover"
																onError={(e) => {
																	e.target.src = '/api/placeholder/64/48'
																}}
															/>
														</div>
													</div>

													{/* Banner Details */}
													<div className="flex-1 min-w-0">
														<div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
															<div className="flex-1 min-w-0">
																<h3 className="text-gray-900 dark:text-gray-100 font-semibold text-sm sm:text-base truncate">{banner.title}</h3>
																{banner.subtitle && (
																	<p className="text-gray-600 dark:text-gray-400 text-xs sm:text-sm line-clamp-2 mt-1">{banner.subtitle}</p>
																)}
																<div className="mt-2">
																	{banner.link ? (
																		<button
																			onClick={() => handleBannerClick(banner)}
																			className="text-cyan-600 dark:text-cyan-400 hover:text-cyan-700 dark:hover:text-cyan-300 text-xs underline cursor-pointer"
																		>
																			Redirect Link
																		</button>
																	) : (
																		<span className="text-gray-500 dark:text-gray-400 text-xs">
																			No Redirect link
																		</span>
																	)}
																</div>
															</div>

															{/* Action Buttons */}
															<div className="flex items-center gap-2 flex-shrink-0">
																<span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200">
																	Active
																</span>
																<button
																	onClick={() => {
																		setEditingBanner(banner)
																		setActiveTab('add')
																	}}
																	className="p-1.5 sm:p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
																	title="Edit banner"
																>
																	<PencilIcon className="w-4 h-4" />
																</button>
																<button
																	onClick={() => handleToggleActive(banner._id, banner.active)}
																	className="p-1.5 sm:p-2 text-amber-600 md:hover:text-amber-700 md:hover:bg-amber-50 dark:md:hover:bg-amber-900/20 rounded-lg transition-colors"
																	title="Deactivate banner"
																>
																	<EyeSlashIcon className="w-4 h-4" />
																</button>
																<button
																	onClick={() => handleDeleteBanner(banner._id)}
																	className="p-1.5 sm:p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
																	title="Delete banner"
																>
																	<TrashIcon className="w-4 h-4" />
																</button>
															</div>
														</div>
													</div>
												</div>
											</div>
										))
									) : (
										<div className="text-center py-8 sm:py-12">
											<div className="text-gray-500 dark:text-slate-400 text-sm sm:text-base">
												No active banners
											</div>
										</div>
									)}
								</div>
							)}

							{/* Inactive Banners Tab */}
							{activeTab === 'inactive' && (
								<div className="space-y-3 sm:space-y-4">
									{banners.filter(banner => !banner.active).length > 0 ? (
										banners.filter(banner => !banner.active).map((banner, index) => (
											<div key={banner._id} className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg sm:rounded-xl p-3 sm:p-4 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
												<div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
													{/* Banner Image */}
													<div className="flex-shrink-0">
														<div 
															className="relative w-full sm:w-28 h-20 sm:h-20 rounded-lg overflow-hidden bg-white/10 cursor-pointer hover:opacity-80 transition-opacity"
															onClick={() => window.open(banner.image, '_blank', 'noopener,noreferrer')}
														>
															<img
																src={banner.image}
																alt={banner.title}
																className="w-full h-full object-cover"
																onError={(e) => {
																	e.target.src = '/api/placeholder/64/48'
																}}
															/>
														</div>
													</div>

													{/* Banner Details */}
													<div className="flex-1 min-w-0">
														<div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
															<div className="flex-1 min-w-0">
																<h3 className="text-gray-900 dark:text-gray-100 font-semibold text-sm sm:text-base truncate">{banner.title}</h3>
																{banner.subtitle && (
																	<p className="text-gray-600 dark:text-gray-400 text-xs sm:text-sm line-clamp-2 mt-1">{banner.subtitle}</p>
																)}
																<div className="mt-2">
																	{banner.link ? (
																		<button
																			onClick={() => handleBannerClick(banner)}
																			className="text-cyan-600 dark:text-cyan-400 hover:text-cyan-700 dark:hover:text-cyan-300 text-xs underline cursor-pointer"
																		>
																			Redirect Link
																		</button>
																	) : (
																		<span className="text-gray-500 dark:text-gray-400 text-xs">
																			No Redirect link
																		</span>
																	)}
																</div>
															</div>

															{/* Action Buttons */}
															<div className="flex items-center gap-2 flex-shrink-0">
																<span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200">
																	Inactive
																</span>
																<button
																	onClick={() => {
																		setEditingBanner(banner)
																		setActiveTab('add')
																	}}
																	className="p-1.5 sm:p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
																	title="Edit banner"
																>
																	<PencilIcon className="w-4 h-4" />
																</button>
																<button
																	onClick={() => handleToggleActive(banner._id, banner.active)}
																	className="p-1.5 sm:p-2 text-green-600 hover:text-green-700 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg transition-colors"
																	title="Activate banner"
																>
																	<EyeIcon className="w-4 h-4" />
																</button>
																<button
																	onClick={() => handleDeleteBanner(banner._id)}
																	className="p-1.5 sm:p-2 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
																	title="Delete banner"
																>
																	<TrashIcon className="w-4 h-4" />
																</button>
															</div>
														</div>
													</div>
												</div>
											</div>
										))
									) : (
										<div className="text-center py-8 sm:py-12">
											<div className="text-gray-500 dark:text-slate-400 text-sm sm:text-base">
												No inactive banners
											</div>
										</div>
									)}
								</div>
							)}

							{/* Add Banner Tab */}
							{activeTab === 'add' && (
								<div className="space-y-4">
									{renderBannerForm(editingBanner || newBanner, !!editingBanner)}
								</div>
							)}
						</div>
					</div>
				</div>
			)}
		</div>
	)
}

export default Banner
