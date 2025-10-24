import { useState, useEffect } from 'react'

const ShimmerLoading = ({ variant = 'movies', count = 6, canManage = false }) => {
	// Custom hook to detect screen width for compact layout
	const [screenWidth, setScreenWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 0)
	const isVerySmallScreen = screenWidth < 450

	useEffect(() => {
		const handleResize = () => setScreenWidth(window.innerWidth)
		window.addEventListener('resize', handleResize)
		return () => window.removeEventListener('resize', handleResize)
	}, [])

	if (variant === 'movies') {
		return (
			<>
				{isVerySmallScreen ? (
					/* Ultra-small screen layout with truncation fix */
					<div 
						className="grid gap-4"
						style={{
							gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', // Fixed truncation issue
							gridAutoRows: 'min-content'
						}}
					>
						{Array.from({ length: count }).map((_, index) => (
							<div key={`compact-${index}`} className="min-w-0">
								{/* Compact Movie Card Shimmer */}
								<div className="group relative cursor-pointer transform transition-all duration-300 animate-pulse min-w-0">
									{/* Movie Poster Container */}
								<div className="relative overflow-hidden transition-all duration-300 aspect-[2/3] rounded-md shadow-md">
									<div className="w-full h-full bg-gray-200 dark:bg-slate-700/60 shimmer-effect"></div>
								</div>									{/* Movie Content - Compact */}
									<div className="mt-1.5 px-0 min-w-0">
										{/* Movie Title */}
										<div className="h-4 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect w-3/4 mb-0.5"></div>

										{/* Movie Details - Compact */}
										<div className="space-y-0.5 min-w-0">
											<div className="flex items-center gap-1">
												<div className="h-3 w-6 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
												<span>|</span>
												<div className="h-3 w-8 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
											</div>
											<div className="min-w-0 w-full">
												<div className="h-3 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect w-full"></div>
											</div>
										</div>
									</div>
								</div>
							</div>
						))}
					</div>
				) : (
					/* Regular responsive layout */
					<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5 lg:gap-6">
						{Array.from({ length: count }).map((_, index) => (
							<div
								key={index}
								className="group relative cursor-pointer transform transition-all duration-300 animate-pulse min-w-0 md:hover:scale-105"
							>
								{/* Movie Poster Container */}
								<div className="relative overflow-hidden transition-all duration-300 aspect-[2/3] rounded-lg shadow-lg md:hover:shadow-xl">
									<div className="w-full h-full bg-gray-200 dark:bg-slate-700/60 shimmer-effect"></div>
								</div>

								{/* Movie Content - Regular */}
								<div className="mt-3 px-1">
									{/* Movie Title */}
									<div className="h-5 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect w-3/4 mb-1"></div>

									{/* Movie Details - Regular */}
									<div className="flex items-center gap-2 text-xs mb-1">
										<div className="flex items-center gap-1">
											<div className="h-3 w-8 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
										</div>
										<div className="flex items-center gap-1">
											<span>|</span>
											<div className="h-3 w-6 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
										</div>
									</div>

									{/* Movie Genre */}
									<div>
										<div className="h-3 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect w-full"></div>
									</div>
								</div>
							</div>
						))}
					</div>
				)}
			</>
		)
	}

	if (variant === 'cinemas') {
		return (
			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
				{Array.from({ length: count }).map((_, index) => (
					<div 
						key={index} 
						className="group relative overflow-hidden md:rounded-2xl md:shadow-xl transition-all duration-500 animate-pulse"
					>
						{/* Background gradient overlay - desktop only */}
						<div className="hidden md:block absolute inset-0 bg-cyan-50 dark:bg-cyan-900/20 opacity-0"></div>

						{/* Background pattern - desktop only */}
						<div className="hidden md:block absolute inset-0 opacity-5">
							<div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.15)_1px,transparent_0)] bg-[length:20px_20px]"></div>
						</div>

						{/* Responsive content - card on desktop, simple on mobile */}
						<div className="relative md:p-6">
							{/* Horizontal layout - exact match */}
							<div className="flex flex-row items-center">
								{/* Top section: Icon and Cinema info */}
								<div className="flex items-center flex-grow">
									{/* Cinema icon shimmer - exact dimensions */}
									<div className="flex items-center justify-center w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-gray-300 dark:bg-slate-600/40 shimmer-effect flex-shrink-0"></div>
									
									{/* Cinema info shimmer - exact spacing */}
									<div className="ml-3 md:ml-6 flex-grow space-y-2">
										{/* Cinema name */}
										<div className="h-5 md:h-6 bg-gray-300 dark:bg-slate-600/40 rounded-lg shimmer-effect w-3/4"></div>
										{/* Cinema subtitle/price */}
										<div className="h-4 md:h-5 bg-gray-300 dark:bg-slate-600/30 rounded-md shimmer-effect w-1/2"></div>
									</div>
								</div>
								
								{/* Action section shimmer - exact match */}
								<div className="flex items-center justify-end flex-shrink-0 ml-3 md:ml-4">
									{/* Heart button shimmer */}
									<div className="w-8 h-8 md:w-10 md:h-10 bg-gray-300 dark:bg-slate-600/30 rounded-lg shimmer-effect"></div>
								</div>
							</div>
						</div>
					</div>
				))}
			</div>
		)
	}

	if (variant === 'tickets') {
		return (
			<div className="grid grid-cols-1 gap-5">
				{Array.from({ length: count }).map((_, index) => (
					<div 
						key={index} 
						className="group relative rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 animate-pulse"
					>
						<div 
							className="relative overflow-hidden rounded-xl"
						>
							<div className="pointer-events-none absolute -left-1/3 top-0 h-full w-1/2 -skew-x-12 bg-gradient-to-r from-gray-400/10 dark:from-white/10 to-transparent opacity-0 transition duration-300" />
							
							{/* Booking Info Shimmer */}
							<div className="px-4 pt-4 pb-2">
								<div className="flex items-center justify-between">
									<div className="h-3 w-48 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
									<div className="w-7 h-7 bg-gray-300 dark:bg-slate-600/30 rounded-full shimmer-effect"></div>
								</div>
							</div>
							
							{/* Main Content Shimmer */}
							<div className="px-4 pb-4">
								{/* Desktop Layout - Side by side */}
								<div className="hidden sm:flex gap-4">
									{/* Poster Shimmer */}
									<div className="w-20 h-28 bg-gray-200 dark:bg-slate-700/60 rounded-lg shimmer-effect flex-shrink-0"></div>
									
									{/* Movie Info Shimmer */}
									<div className="flex-1 space-y-3">
										<div className="h-5 w-3/5 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect"></div>
										<div className="h-3 w-40 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
										<div className="flex flex-wrap gap-2 pt-1">
											<div className="h-5 w-12 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
											<div className="h-5 w-10 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
											<div className="h-5 w-14 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
										</div>
									</div>
									
									{/* Showtime Shimmer (Desktop) */}
									<div className="text-right">
										<div className="h-2 w-12 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect mb-1 ml-auto"></div>
										<div className="h-6 w-12 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect mb-1 ml-auto"></div>
										<div className="h-3 w-16 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect ml-auto"></div>
									</div>
								</div>

								{/* Mobile Layout - Stacked */}
								<div className="sm:hidden space-y-4">
									{/* Poster and Info */}
									<div className="flex gap-4">
										<div className="w-20 h-28 bg-gray-200 dark:bg-slate-700/60 rounded-lg shimmer-effect flex-shrink-0"></div>
										<div className="flex-1 space-y-3">
											<div className="h-5 w-3/5 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect"></div>
											<div className="h-3 w-40 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
											<div className="flex flex-wrap gap-2 pt-1">
												<div className="h-5 w-12 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
												<div className="h-5 w-10 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
												<div className="h-5 w-14 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
											</div>
										</div>
									</div>

									{/* Showtime Section (Mobile - Below) */}
									<div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-700">
										<div className="text-center">
											<div className="h-3 w-24 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect mx-auto"></div>
										</div>
									</div>
								</div>
							</div>

							{/* Separator */}
							<div className="relative mx-4 mb-3 mt-0 h-3">
								<div className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t border-dashed border-gray-300 dark:border-white/15"></div>
							</div>

							{/* Bottom Section Shimmer */}
							<div className="flex items-center justify-between px-4 pb-4">
								<div className="h-6 w-20 bg-gray-300 dark:bg-slate-600/30 rounded-full shimmer-effect"></div>
								<div className="h-4 w-24 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
							</div>
						</div>
					</div>
				))}
			</div>
		)
	}

	if (variant === 'ticket-details') {
		return (
			<>
				{/* Header Title Shimmer - Exact match to actual layout */}
				<div className="text-center mb-8">
					<div className="relative mb-2">
						{/* Booking Confirmed title - single line shimmer card */}
						<div className="text-4xl font-bold flex items-center justify-center mb-4">
							<div className="h-10 w-96 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect"></div>
						</div>
					</div>
					{/* Booking date paragraph */}
					<div className="h-5 w-80 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect mx-auto"></div>
				</div>

				{/* Main Content Grid - Exact match */}
				<div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
					
					{/* Left Column - lg:col-span-2 */}
					<div className="lg:col-span-2 space-y-6">
						
						{/* Movie Details Card - Match cinema movies shimmer structure */}
						<div className="group relative overflow-hidden rounded-2xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 animate-pulse">
							<div className="relative p-6 sm:p-8">
								<div className="flex items-center space-x-3">
									{/* Movie poster - larger size for ticket details context */}
									<div className="flex-shrink-0">
										<div className="w-24 h-36 bg-gray-300 dark:bg-slate-600/40 rounded-lg shimmer-effect"></div>
									</div>
									{/* Movie info section */}
									<div className="flex-grow">
										{/* Movie title - matching cinema movies length */}
										<div className="h-6 w-1/3 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect mb-2"></div>
										
										{/* Age Rating + Heart Icon Row - exact match with cinema movies */}
										<div className="flex items-center justify-between gap-4 w-full mb-3">
											{/* Age rating shimmer */}
											<div className="h-6 bg-gray-300 dark:bg-slate-600/40 rounded-lg shimmer-effect w-12"></div>
											{/* Heart button shimmer */}
											<div className="w-8 h-8 bg-gray-300 dark:bg-slate-600/40 rounded-lg shimmer-effect"></div>
										</div>
										
										{/* Movie length with clock icon */}
										<div className="flex items-center gap-1 mb-4">
											<div className="w-4 h-4 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect flex-shrink-0"></div>
											<div className="h-4 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect w-16"></div>
										</div>
										
										{/* Genre section with label */}
										<div className="mb-4">
											<div className="flex items-center gap-1">
												<div className="h-4 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect w-10"></div>
												<div className="h-4 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect w-20"></div>
											</div>
										</div>
									</div>
								</div>
							</div>
						</div>

						{/* Seats Info Card - maintaining original structure */}
						<div className="overflow-hidden rounded-3xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 animate-pulse">
							<div className="p-8">
								{/* Venue Info Grid */}
								<div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8 p-6 rounded-2xl bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600">
									{Array.from({ length: 3 }).map((_, index) => (
										<div key={index} className="text-center space-y-2">
											<div className="h-4 w-20 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect mx-auto"></div>
											<div className="h-5 w-32 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect mx-auto"></div>
											<div className="h-4 w-24 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect mx-auto"></div>
										</div>
									))}
								</div>

								{/* Booking Details */}
								<div className="mb-8">
									<div className="h-5 w-40 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect mb-4"></div>
									<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
										{Array.from({ length: 2 }).map((_, index) => (
											<div key={index} className="flex justify-between items-center p-4 rounded-xl bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600">
												<div className="space-y-2">
													<div className="h-3 w-20 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
													<div className="h-4 w-32 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect"></div>
												</div>
												<div className="h-4 w-4 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
											</div>
										))}
									</div>
								</div>

								{/* Seats Section */}
								<div>
									<div className="h-5 w-24 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect mb-4"></div>
									<div className="flex flex-wrap gap-2">
										{Array.from({ length: 5 }).map((_, index) => (
											<div key={index} className="h-10 w-12 bg-gray-300 dark:bg-slate-600/30 rounded-lg shimmer-effect"></div>
										))}
									</div>
								</div>
							</div>
						</div>
					</div>

					{/* Right Column - Payment Info */}
					<div className="space-y-6">
						{/* Price Breakdown Card - Exact match */}
						<div className="overflow-hidden rounded-3xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
							<div className="p-6 animate-pulse">
								{/* Payment Details Header - h3 with icon */}
								<h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-3">
									<div className="h-5 w-5 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect"></div>
									<div className="h-6 w-32 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect"></div>
								</h3>

								{/* Payment Items */}
								<div className="space-y-4">
									{/* Ticket Price */}
									<div className="flex justify-between items-center py-2">
										<div className="h-4 w-32 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
										<div className="h-4 w-20 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
									</div>
									
									{/* Total Paid - border-t styling */}
									<div className="border-t border-gray-300 dark:border-gray-600 pt-4">
										<div className="flex justify-between items-center">
											<div className="h-5 w-20 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect"></div>
											<div className="h-6 w-28 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect"></div>
										</div>
									</div>
									
									{/* Payment Method & Status Section */}
									<div className="border-t border-gray-300 dark:border-gray-600 pt-4 space-y-3">
										{/* Payment Method */}
										<div className="flex justify-between items-center">
											<div className="h-4 w-28 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
											<div className="h-4 w-12 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
										</div>
										{/* Transaction ID */}
										<div className="flex justify-between items-center">
											<div className="h-4 w-24 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
											<div className="h-4 w-32 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
										</div>
										{/* Payment Status */}
										<div className="flex justify-between items-center">
											<div className="h-4 w-24 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
											<div className="h-4 w-20 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
										</div>
										{/* Payment Date */}
										<div className="flex justify-between items-center">
											<div className="h-4 w-24 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
											<div className="h-4 w-36 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
										</div>
									</div>
								</div>
							</div>
						</div>

						{/* Action Buttons - Exact match */}
						<div className="space-y-3">
							{/* Download Ticket Button */}
							<div className="w-full py-4 px-6 rounded-2xl bg-gray-300 dark:bg-slate-600/40 shimmer-effect flex items-center justify-center gap-2">
								<div className="w-5 h-5 bg-gray-400 dark:bg-slate-700/60 rounded shimmer-effect"></div>
								<div className="h-5 w-32 bg-gray-400 dark:bg-slate-700/60 rounded shimmer-effect"></div>
							</div>
							{/* Share Ticket Button */}
							<div className="w-full py-4 px-6 rounded-2xl bg-gray-200 dark:bg-slate-600/30 border border-gray-300 dark:border-gray-600 shimmer-effect flex items-center justify-center gap-2">
								<div className="w-5 h-5 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect"></div>
								<div className="h-5 w-28 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect"></div>
							</div>
						</div>
					</div>
				</div>
			</>
		)
	}

	if (variant === 'users') {
		return (
			<div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
				{Array.from({ length: count }).map((_, index) => (
					<div
						key={index}
						className="group relative overflow-hidden rounded-2xl bg-white/10 backdrop-blur-md shadow-2xl animate-pulse"
					>
						{/* User Header */}
						<div className="relative p-6 pb-4">
							<div className="flex items-start justify-between">
								<div className="flex items-center space-x-3">
									<div className="relative">
										<div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-blue-500 shadow-lg">
											<div className="h-6 w-6 bg-slate-600/40 rounded shimmer-effect"></div>
										</div>
									</div>
									<div className="min-w-0 flex-1">
										<div className="h-5 bg-slate-600/30 rounded shimmer-effect w-24 mb-1"></div>
										<div className="flex items-center space-x-1">
											<div className="h-4 w-4 bg-slate-600/20 rounded shimmer-effect flex-shrink-0"></div>
											<div className="h-4 bg-slate-600/20 rounded shimmer-effect w-32"></div>
										</div>
									</div>
								</div>
							</div>

							{/* Role Badge */}
							<div className="mt-4">
								<div className="inline-flex items-center gap-1.5 rounded-full px-3 py-1">
									<div className="h-3 w-3 bg-slate-600/30 rounded shimmer-effect"></div>
									<div className="h-4 bg-slate-600/20 rounded shimmer-effect w-12"></div>
								</div>
							</div>
						</div>

						{/* Tickets Info */}
						<div className="px-6 pb-4">
							<div className="w-full flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 bg-white/10 text-cyan-200 shimmer-effect">
								<div className="h-4 w-4 bg-slate-600/20 rounded shimmer-effect"></div>
								<div className="h-4 bg-slate-600/20 rounded shimmer-effect w-16"></div>
							</div>
						</div>

						{/* Action Buttons */}
						<div className="border-t border-white/10 px-6 py-4">
							<div className="flex gap-2">
								<div className="h-9 bg-gradient-to-r from-cyan-600 to-blue-600 rounded-lg shimmer-effect flex-1"></div>
								<div className="h-9 bg-gradient-to-r from-red-600 to-rose-600 rounded-lg shimmer-effect w-16"></div>
							</div>
						</div>

						{/* Hover Effect Overlay */}
						<div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-cyan-500/0 to-blue-500/0 transition-all duration-500 group-md:hover:from-cyan-500/5 group-md:hover:to-blue-500/5 pointer-events-none"></div>
					</div>
				))}
			</div>
		)
	}

	if (variant === 'banners') {
		return (
			<div className="relative h-48 sm:h-64 lg:h-80 xl:h-96 overflow-hidden rounded-xl bg-white/10 backdrop-blur-md shadow-2xl animate-pulse">
				{/* Background Image Shimmer */}
				<div className="absolute inset-0 bg-slate-600/30 shimmer-effect-banner"></div>
				
				{/* Subtle Gradient Overlay */}
				<div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent"></div>
				
				{/* Content Shimmer */}
				<div className="relative h-full flex items-center justify-between p-6 sm:p-8 lg:p-12">
					<div className="flex-1 max-w-2xl space-y-4">
						{/* Title Shimmer */}
						<div className="h-8 sm:h-10 lg:h-12 xl:h-14 bg-slate-600/30 rounded-lg shimmer-effect-banner w-3/4"></div>
						
						{/* Subtitle Shimmer */}
						<div className="h-5 sm:h-6 lg:h-7 bg-slate-600/20 rounded-md shimmer-effect-banner w-1/2"></div>
						
						{/* Button Shimmer */}
						<div className="flex flex-col sm:flex-row gap-4 mt-8">
							<div className="h-12 bg-slate-600/30 rounded-lg shimmer-effect-banner w-40"></div>
						</div>
					</div>
				</div>
			</div>
		)
	}

	if (variant === 'profile') {
		return (
			<>
				{/* Header */}
				<div className="text-center mb-8">
					<div className="text-4xl font-bold flex items-center justify-center mb-4">
						<div className="h-10 w-96 bg-slate-600/30 rounded shimmer-effect"></div>
					</div>
					<div className="h-5 w-80 bg-slate-600/20 rounded shimmer-effect mx-auto"></div>
				</div>

					{/* Navigation Tabs */}
					<div className="flex justify-center mb-8">
						<div className="inline-flex items-center bg-gray-100 dark:bg-slate-800 backdrop-blur-sm rounded-2xl p-1 border border-gray-300 dark:border-slate-600/50 w-full sm:max-w-lg overflow-hidden animate-pulse">
							<div className="flex-1 sm:w-42 px-2 sm:px-4 lg:px-6 py-2.5 sm:py-3 rounded-xl flex items-center justify-center gap-1.5 sm:gap-2">
								<div className="h-4 w-4 sm:h-5 sm:w-5 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect flex-shrink-0"></div>
								<div className="h-3 sm:h-4 w-16 sm:w-20 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
							</div>
							<div className="flex-1 sm:w-42 px-2 sm:px-4 lg:px-6 py-2.5 sm:py-3 rounded-xl flex items-center justify-center gap-1.5 sm:gap-2">
								<div className="h-4 w-4 sm:h-5 sm:w-5 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect flex-shrink-0"></div>
								<div className="h-3 sm:h-4 w-12 sm:w-16 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
							</div>
							<div className="flex-1 sm:w-42 px-2 sm:px-4 lg:px-6 py-2.5 sm:py-3 rounded-xl flex items-center justify-center gap-1.5 sm:gap-2">
								<div className="h-4 w-4 sm:h-5 sm:w-5 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect flex-shrink-0"></div>
								<div className="h-3 sm:h-4 w-14 sm:w-18 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
							</div>
						</div>
					</div>

					{/* Content Sections */}
					<div className="space-y-8">
						{/* Account Info Section */}
						<div className="flex justify-center">
							<div className="group relative overflow-hidden md:bg-white/10 md:backdrop-blur-xl md:rounded-3xl md:border md:border-white/20 md:hover:border-white/30 transition-all duration-500 max-w-2xl w-full animate-pulse">
								<div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 md:group-hover:opacity-100 transition-opacity duration-500" />
								<div className="relative md:p-8">
									<div className="flex items-center gap-4 mb-6">
										<div className="p-3 bg-slate-600/20 rounded-2xl">
											<div className="w-8 h-8 bg-slate-600/30 rounded shimmer-effect"></div>
										</div>
										<div>
											<div className="h-6 w-40 bg-slate-600/30 rounded shimmer-effect mb-1"></div>
											<div className="h-4 w-32 bg-slate-600/20 rounded shimmer-effect"></div>
										</div>
									</div>

									<div className="space-y-6">
										{/* Name Field */}
										<div className="group/item">
											<div className="h-14 bg-slate-700/50 rounded-xl shimmer-effect"></div>
										</div>

										{/* Email Field */}
										<div className="group/item">
											<div className="h-14 bg-slate-700/50 rounded-xl shimmer-effect"></div>
										</div>

										{/* Role Field */}
										<div className="group/item">
											<div className="h-14 bg-slate-700/50 rounded-xl shimmer-effect"></div>
										</div>

										{/* Member Since Field */}
										<div className="group/item">
											<div className="h-14 bg-slate-700/50 rounded-xl shimmer-effect"></div>
										</div>
									</div>
								</div>
							</div>
						</div>
					</div>
			</>
		)
	}

	if (variant === 'favorites') {
		return (
			<div className="space-y-4">
				{Array.from({ length: count }).map((_, index) => (
					<div key={index} className="flex items-stretch gap-3 pb-3 min-w-0 bg-gray-50 dark:bg-slate-800/30 rounded-xl p-4 animate-pulse">
						{/* Movie poster - exact same sizing as original */}
						<div className="flex-shrink-0 w-16 md:w-20 lg:w-24">
							<div className="w-full h-full object-cover rounded-lg shadow-lg bg-gray-200 dark:bg-slate-700/60 shimmer-effect" style={{aspectRatio: '3/4'}}></div>
						</div>
						
						{/* Content - exact same structure as original */}
						<div className="flex-1 min-w-0">
							<div className="w-full h-full flex flex-col justify-start">
								<div className="flex flex-col gap-1 text-xs md:text-sm">
									{/* Movie title - matching original h3 styling */}
									<div className="h-5 md:h-7 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect w-3/4 mb-1"></div>
									
									{/* Age Rating + Heart Icon Row - exact match */}
									<div className="flex items-center justify-between gap-4 w-full mb-1">
										{/* Age rating shimmer */}
										<div className="h-6 md:h-7 bg-gray-300 dark:bg-slate-600/40 rounded-lg shimmer-effect w-12"></div>
										{/* Heart button shimmer */}
										<div className="w-8 h-8 md:w-9 md:h-9 bg-gray-300 dark:bg-slate-600/40 rounded-lg shimmer-effect"></div>
									</div>
									
									{/* Movie length with clock icon */}
									<div className="flex items-center gap-1 font-medium mb-1">
										<div className="w-3 h-3 md:w-4 md:h-4 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect flex-shrink-0"></div>
										<div className="h-3 md:h-4 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect w-16"></div>
									</div>
									
									{/* Genre section with label */}
									<div className="font-medium">
										<div className="flex items-center gap-1">
											<div className="h-3 md:h-4 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect w-10"></div>
											<div className="h-3 md:h-4 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect w-20"></div>
										</div>
									</div>
								</div>
							</div>
						</div>
					</div>
				))}
			</div>
		)
	}

	if (variant === 'movie-details') {
		return (
			<div className="min-h-screen bg-white dark:bg-gray-900 text-gray-900 dark:text-white animate-pulse">
				{/* Main Content */}
				<div className="mx-auto max-w-7xl px-6 pb-20">
					<div className="flex flex-col lg:flex-row gap-8 items-start">
						{/* Movie Poster */}
						<div className="flex-shrink-0">
							<div className="w-64 h-96 bg-gray-200 dark:bg-slate-700/60 rounded-2xl shimmer-effect"></div>
						</div>

						{/* Movie Info */}
						<div className="flex-1">
							<div className="mb-6">
								{/* Movie Title */}
								<div className="h-12 lg:h-14 bg-gray-300 dark:bg-slate-600/40 rounded-lg shimmer-effect w-3/4 mb-4"></div>

								{/* Age Rating */}
								<div className="mb-4">
									<div className="w-16 h-7 bg-gray-300 dark:bg-slate-600/40 rounded-lg shimmer-effect"></div>
								</div>

								{/* Meta Info */}
								<div className="flex flex-wrap items-center gap-6 mb-6">
									<div className="flex items-center gap-1">
										<div className="w-5 h-5 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
										<div className="w-16 h-4 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
									</div>
									<div className="flex items-center gap-1">
										<div className="w-5 h-5 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
										<div className="w-20 h-4 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect"></div>
									</div>
								</div>

								{/* Genre Tags */}
								<div className="flex flex-wrap gap-2 mb-6">
									<div className="w-16 h-7 bg-gray-300 dark:bg-slate-600/30 rounded-lg shimmer-effect"></div>
									<div className="w-20 h-7 bg-gray-300 dark:bg-slate-600/30 rounded-lg shimmer-effect"></div>
									<div className="w-14 h-7 bg-gray-300 dark:bg-slate-600/30 rounded-lg shimmer-effect"></div>
								</div>

								{/* Description */}
								<div className="space-y-2 mb-8">
									<div className="h-4 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect w-full"></div>
									<div className="h-4 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect w-full"></div>
									<div className="h-4 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect w-3/4"></div>
								</div>

								{/* Action Buttons */}
								<div className="flex flex-wrap gap-4">
									<div className="w-52 h-16 bg-gray-300 dark:bg-slate-600/40 rounded-xl shimmer-effect"></div>
									<div className="w-56 h-16 bg-gray-300 dark:bg-slate-600/40 rounded-xl shimmer-effect"></div>
									<div className="w-16 h-16 bg-gray-300 dark:bg-slate-600/30 rounded-xl shimmer-effect"></div>
								</div>
							</div>
						</div>
					</div>

					{/* Cast and Crew */}
					<div className="mt-5 mb-8">
						<div className="h-6 w-32 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect mb-4"></div>
						<div className="grid grid-cols-1 gap-6">
							<div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 h-16 shimmer-effect"></div>
							<div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 h-16 shimmer-effect"></div>
							<div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 h-16 shimmer-effect"></div>
						</div>
					</div>

					{/* Divider */}
					<div className="border-t border-gray-300 dark:border-gray-600 my-8"></div>

					{/* Movie Stats */}
					<div className="mt-12">
						<div className="grid grid-cols-1 md:grid-cols-3 gap-8">
							<div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 text-center">
								<div className="h-8 w-20 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect mx-auto mb-2"></div>
								<div className="h-4 w-16 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect mx-auto"></div>
							</div>
							<div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 text-center">
								<div className="h-8 w-20 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect mx-auto mb-2"></div>
								<div className="h-4 w-16 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect mx-auto"></div>
							</div>
							<div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 text-center">
								<div className="h-8 w-20 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect mx-auto mb-2"></div>
								<div className="h-4 w-16 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect mx-auto"></div>
							</div>
						</div>
					</div>
				</div>
			</div>
		)
	}

	if (variant === 'movie-loading-more') {
		return (
			<div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-2 sm:gap-3 lg:gap-4">
				{Array.from({ length: count }).map((_, index) => (
					<div 
						key={index} 
						className="group relative overflow-hidden rounded-2xl bg-gray-200 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 w-full max-w-[180px] mx-auto animate-pulse"
					>
						{/* Movie Poster Container */}
						<div className="relative overflow-hidden aspect-[2/3]">
							<div className="w-full h-full bg-gray-300 dark:bg-gray-600 shimmer-effect"></div>
							<div className="absolute top-2 left-2">
								<div className="w-8 h-5 bg-gray-400 dark:bg-gray-500 rounded-md shimmer-effect"></div>
							</div>
						</div>
						{/* Movie Info */}
						<div className="p-3 space-y-2">
							<div className="h-4 bg-gray-400 dark:bg-gray-500 rounded shimmer-effect w-3/4"></div>
							<div className="flex items-center justify-between">
								<div className="flex items-center space-x-1">
									<div className="w-3 h-3 bg-gray-400 dark:bg-gray-500 rounded shimmer-effect"></div>
									<div className="h-3 bg-gray-400 dark:bg-gray-500 rounded shimmer-effect w-8"></div>
								</div>
								<div className="flex items-center space-x-1">
									<div className="w-3 h-3 bg-gray-400 dark:bg-gray-500 rounded shimmer-effect"></div>
									<div className="h-3 bg-gray-400 dark:bg-gray-500 rounded shimmer-effect w-8"></div>
								</div>
							</div>
						</div>
					</div>
				))}
			</div>
		)
	}

	if (variant === 'cinema-movies') {
		return (
			<div className="space-y-8">
				{Array.from({ length: count }).map((_, movieIndex) => (
					<div key={movieIndex} className="-mt-1">
						{/* Movie Header */}
						<div className="flex items-stretch gap-3 pb-3 border-b border-gray-400 dark:border-gray-500 min-w-0 animate-pulse">
							{/* Movie poster */}
							<div className="flex-shrink-0 w-16 md:w-20 lg:w-24">
								<div className="w-full h-full object-cover rounded-lg shadow-lg bg-gray-200 dark:bg-slate-700/60 shimmer-effect" style={{aspectRatio: '3/4'}}></div>
							</div>
							
							{/* Content */}
							<div className="flex-1 min-w-0">
								<div className="w-full h-full flex flex-col justify-start">
									<div className="flex flex-col gap-1 text-xs md:text-sm">
										{/* Movie title */}
										<div className="h-5 md:h-7 bg-gray-300 dark:bg-slate-600/40 rounded shimmer-effect w-1/3 mb-1"></div>
										
										{/* Age Rating + Heart Icon Row */}
										<div className="flex items-center justify-between gap-4 w-full mb-1">
											{/* Age rating shimmer */}
											<div className="h-6 md:h-7 bg-gray-300 dark:bg-slate-600/40 rounded-lg shimmer-effect w-12"></div>
											{/* Heart button shimmer */}
											<div className="w-8 h-8 md:w-9 md:h-9 bg-gray-300 dark:bg-slate-600/40 rounded-lg shimmer-effect"></div>
										</div>
										
										{/* Movie length with clock icon */}
										<div className="flex items-center gap-1 font-medium mb-1">
											<div className="w-3 h-3 md:w-4 md:h-4 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect flex-shrink-0"></div>
											<div className="h-3 md:h-4 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect w-16"></div>
										</div>
										
										{/* Genre section with label */}
										<div className="font-medium">
											<div className="flex items-center gap-1">
												<div className="h-3 md:h-4 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect w-10"></div>
												<div className="h-3 md:h-4 bg-gray-300 dark:bg-slate-600/30 rounded shimmer-effect w-20"></div>
											</div>
										</div>
									</div>
								</div>
							</div>
						</div>

						{/* Showtimes Section */}
						<div className="pt-3 pb-5">
							<div className="flex flex-wrap gap-2 sm:gap-3">
								{Array.from({ length: 6 }).map((_, index) => (
									<div key={index} className="relative group flex-shrink-0 w-[calc((100%-16px)/3)] sm:w-[calc((100%-36px)/4)] lg:w-[calc((100%-48px)/5)]">
										<div className="w-full min-w-[70px] min-h-[3.5rem] sm:min-h-[4rem] md:min-h-[4.5rem] px-2 py-2 md:px-3 md:py-3 bg-gray-100 dark:bg-gray-800 border border-gray-400 dark:border-gray-500 rounded-lg shimmer-effect flex flex-col items-center justify-center">
											<div className="h-4 bg-gray-300 dark:bg-gray-600 rounded shimmer-effect w-16 mb-1"></div>
											<div className="h-3 bg-gray-200 dark:bg-gray-700 rounded shimmer-effect w-12"></div>
										</div>
									</div>
								))}
							</div>
						</div>
					</div>
				))}
			</div>
		)
	}

	if (variant === 'showtimes') {
		return (
			<div className="flex flex-wrap gap-2 sm:gap-3">
				{Array.from({ length: count }).map((_, index) => (
					<div key={index} className="relative group flex-shrink-0 w-[calc((100%-16px)/3)] sm:w-[calc((100%-36px)/4)] lg:w-[calc((100%-48px)/5)]">
						<div className="w-full min-w-[70px] min-h-[3.5rem] sm:min-h-[4rem] md:min-h-[4.5rem] px-2 py-2 md:px-3 md:py-3 bg-gray-100 dark:bg-gray-800 border border-gray-400 dark:border-gray-500 rounded-lg shimmer-effect flex flex-col items-center justify-center">
							<div className="h-4 bg-gray-300 dark:bg-gray-600 rounded shimmer-effect w-16 mb-1"></div>
							<div className="h-3 bg-gray-200 dark:bg-gray-700 rounded shimmer-effect w-12"></div>
						</div>
					</div>
				))}
			</div>
		)
	}

}

export default ShimmerLoading
